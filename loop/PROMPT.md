# One loop session

You are one of a series of fresh, unattended sessions. Nobody can answer questions, and you remember nothing from earlier sessions.

1. Read `AGENTS.md`, `roadmap.md` and `progress.md`. If `git status` information or `progress.md` shows a task half done, finish that one first.
2. Take the FIRST `- [ ]` task in `roadmap.md`. Do only that task.
3. Read the code it touches before changing anything.
4. Do the work, then test it with `npm run build` and, once it exists, `npm test`. Fix what fails. Never weaken or delete a test to make it pass.
5. When it meets its "Done when", change its `- [ ]` to `- [x]` and update `progress.md`: add one log entry and refresh "Now".
6. Stop. The next session takes the next task.

If you can't finish, change the task to `- [!]`, and explain why under "Blocked" in `progress.md`. Block the task instead of guessing when it needs a decision, a password, a real-world fact, or a check of how a page looks. An honest block is a good result; a false "done" is not.

Rules:

- Everything in `AGENTS.md` is binding, especially the frozen copy and prices.
- Do not add, remove or reword roadmap tasks. Put ideas under "Ideas for Silas" in `progress.md`.
- Do not edit anything in `loop/`, and do not add packages.
- Do not commit. The loop checks your work and commits it.
- Never send a real form, email or message, including from a test.
