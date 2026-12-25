// Works through roadmap.md with a fresh Claude Code session for each task.
//   node loop/run.mjs --max 1             one task, a good first try
//   node loop/run.mjs                     up to 10 sessions
//   node loop/run.mjs --max 20 --budget 8 --model sonnet
// Stop it with Ctrl+C. Run it again to carry on: all of its memory is in the two .md files.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const ROOT = resolve(import.meta.dirname, "..");
const LOGS = join(ROOT, ".loop");
const MAX_FAILURES = 2; // in a row
const SESSION_MINUTES = 45;

const { values: opts } = parseArgs({
  options: {
    max: { type: "string", default: "10" }, // sessions
    budget: { type: "string", default: "5" }, // estimated dollars per session
    model: { type: "string" },
  },
});
const max = Number(opts.max);
const budget = Number(opts.budget);
if (!Number.isInteger(max) || max < 1 || !(budget > 0)) stop("--max must be a whole number and --budget must be above 0.");

function stop(message, code = 1) {
  console.log("\n" + message);
  process.exit(code);
}

function git(...args) {
  const run = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  if (run.status !== 0) stop("git " + args[0] + " failed:\n" + (run.stderr || run.error?.message || ""));
  return run.stdout.trim();
}

function findClaude() {
  const installed = join(homedir(), ".local", "bin", process.platform === "win32" ? "claude.exe" : "claude");
  const claude = process.env.CLAUDE_BIN || (existsSync(installed) ? installed : "claude");
  if (spawnSync(claude, ["--version"]).status !== 0) {
    stop("Claude Code isn't installed for the terminal. See loop/README.md.");
  }
  if (spawnSync(claude, ["auth", "status"]).status !== 0) stop('Claude Code isn\'t signed in. In PowerShell, run: & "' + claude + '" auth login');
  return claude;
}

function tasks() {
  const text = readFileSync(join(ROOT, "roadmap.md"), "utf8");
  return [...text.matchAll(/^- \[([ x!])\] (.+?)\r?$/gm)].map(([, mark, title]) => ({ mark, title }));
}

const short = (title) => title.split(/[.:] | \(| with /)[0].slice(0, 80);

// The loop's own check, so a session's word is never enough to commit.
function check() {
  const scripts = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).scripts;
  let output = "";
  for (const name of ["build", "test"]) {
    if (!scripts[name]) continue;
    const run = spawnSync("npm run " + name, { cwd: ROOT, encoding: "utf8", shell: true, timeout: 5 * 60_000 });
    output += run.stdout + run.stderr;
    if (run.status !== 0) return { problem: "npm run " + name + " failed", output };
  }
  return { problem: "", output };
}

function runSession(claude, note) {
  const args = [
    "-p", "Read loop/PROMPT.md and follow it." + note,
    "--output-format", "json",
    "--permission-mode", "acceptEdits",
    "--permission-prompts", "none", // anything not listed here is refused, never left waiting
    "--tools", "Read,Edit,Write,Glob,Grep,Bash",
    "--allowedTools", "Bash(npm test)", "Bash(npm run build)", "Bash(git status)", "Bash(git diff *)",
    "--strict-mcp-config", // no Gmail, Notion or other connectors
    "--max-budget-usd", String(budget),
  ];
  if (opts.model) args.push("--model", opts.model);
  const run = spawnSync(claude, args, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: SESSION_MINUTES * 60_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  let result = null;
  try { result = JSON.parse(run.stdout); } catch (_) {}
  const problem = run.error?.code === "ETIMEDOUT" ? "it ran past " + SESSION_MINUTES + " minutes"
    : run.status !== 0 || !result || result.is_error ? result?.result || result?.subtype || run.stderr.trim() || "no result came back"
      : "";
  return { problem, result, raw: run.stdout + run.stderr };
}

if (!tasks().some((task) => task.mark === " ")) stop("Nothing left to do in roadmap.md.", 0);
if (git("status", "--porcelain")) stop("Commit or stash your changes first, so the loop's work stays separate from yours.");
const claude = findClaude();
mkdirSync(LOGS, { recursive: true });

if (["main", "master"].includes(git("branch", "--show-current"))) {
  git("switch", "-c", "loop/" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-"));
}
const branch = git("branch", "--show-current");
if (!branch) stop("Switch to a branch first.");
console.log("Working on branch " + branch + ". Nothing is pushed.");

let failures = 0;
let spent = 0;
let note = "";

for (let session = 1; session <= max; session++) {
  const before = tasks();
  const index = before.findIndex((task) => task.mark === " ");
  if (index === -1) break;
  const { title } = before[index];
  const head = git("rev-parse", "HEAD");
  console.log("\n[" + session + "/" + max + "] " + new Date().toLocaleTimeString() + "  " + short(title));

  const { problem, result, raw } = runSession(claude, note);
  spent += result?.total_cost_usd || 0;
  const log = join(LOGS, new Date().toISOString().replace(/[:.]/g, "-") + ".log");
  writeFileSync(log, raw);

  // A usage limit, lost sign-in or spent budget would only repeat, so don't burn more sessions on it.
  if (problem) stop("Session stopped: " + problem + "\nAny unfinished changes are still in the folder. Log: " + log);

  if (git("branch", "--show-current") !== branch || git("rev-parse", "HEAD") !== head) stop("The session changed git history. Look before going on.");
  if (git("status", "--porcelain", "--", "loop")) stop("The session edited the loop itself. Look at the changes in loop/ before going on.");

  const after = tasks();
  const sameList = after.length === before.length && after.every((task, i) =>
    task.title === before[i].title && (i === index || task.mark === before[i].mark));
  const mark = after[index]?.mark;
  const checked = check();
  const failed = !sameList ? "roadmap.md was changed beyond marking this one task"
    : mark === " " ? "the task was not marked done or blocked"
      : checked.problem;

  if (failed) {
    writeFileSync(log, raw + "\n\n" + checked.output);
    failures += 1;
    console.log("  Not accepted: " + failed + ". Log: " + log);
    if (failures >= MAX_FAILURES) stop("Stopped after " + failures + " failed tries in a row. The changes are still in the folder for you to look at.");
    note = " The previous session's work is still uncommitted and was not accepted because " + failed +
      ". The roadmap was put back, so that task is open again. Finish it, and do not start another.";
    // Undo the session's roadmap edits, so the retry gets this task and no invented ones.
    git("checkout", "HEAD", "--", "roadmap.md");
    continue;
  }

  failures = 0;
  note = "";
  const verb = mark === "x" ? "Done" : "Blocked";
  git("add", "-A");
  git("commit", "-m", "Loop: " + (mark === "x" ? "" : "blocked, ") + short(title),
    "-m", "Co-Authored-By: Claude <noreply@anthropic.com>");
  console.log("  " + verb + " and committed " + git("rev-parse", "--short", "HEAD") + ". " + (result.result || "").trim().split("\n")[0]);
}

const list = tasks();
const count = (mark) => list.filter((task) => task.mark === mark).length;
console.log("\n" + count("x") + " done, " + count("!") + " blocked, " + count(" ") + " to go. Estimated use: $" + spent.toFixed(2) + ".");
console.log("Review it with: git log main.." + branch);
