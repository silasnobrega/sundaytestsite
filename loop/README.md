# The loop

`run.mjs` opens a fresh Claude Code session for the next task in `roadmap.md`, checks the result, commits it to a separate branch, and repeats. `progress.md` carries notes from one session to the next.

## Once

The loop needs the terminal version of Claude Code, which is separate from the desktop app. In PowerShell:

```powershell
irm https://claude.ai/install.ps1 | iex
```

Open a new terminal, then sign in:

```powershell
claude auth login
```

## Each time

Commit your own work, then try one task:

```powershell
node loop/run.mjs --max 1
```

If you like the result, let it keep going (up to 10 sessions, or add `--max 20`):

```powershell
node loop/run.mjs
```

Ctrl+C stops it, and running it again carries on with the next open task. If it stopped in the middle of a task, commit or discard the half-done changes first. The computer has to stay awake.

## What keeps it in bounds

- Started from `main`, it makes its own `loop/...` branch. Started from any other branch, it commits there. It never pushes.
- It commits only if the build and tests pass when the script runs them itself.
- Sessions can edit files here and run the build and tests. Other commands that need permission, web tools and connectors are off. Tests are code, though, so read the branch before merging it.
- It stops after two failed tries in a row, or when a session hits a usage limit, 45 minutes, or about $5 of estimated use (`--budget`). On a Claude subscription that dollar figure is an estimate, not a bill.
- Full output from each session is in `.loop/`.
