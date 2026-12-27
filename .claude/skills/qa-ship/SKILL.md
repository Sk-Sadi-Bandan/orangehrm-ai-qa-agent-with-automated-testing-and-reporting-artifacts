---
name: qa-ship
description: Use when the QA says commit, push, ship, open a pull request or merge. Checks every gate first and does only the steps the QA asked for.
---

# Ship the work

A commit saves work in Git on this machine, a push copies it to the remote, and a pull request asks to merge a branch into `main`.

## Steps

1. Do only what the QA asked for: a yes to commit is not a yes to push, and a yes to push is not a yes to merge.
2. Check the branch and the owner. Feature work ships from `qa/<KEY>`. Setup work on `main` needs the QA to name it.
3. Read `git status --short` and the full diff. Look for secrets, other people's data, unexplained files, and edits to `CLAUDE.md`, agents or skills that the QA did not ask for.
4. Run the gates and read the output: `node tools/qa.mjs validate`, `node tools/qa.mjs lint --require-all`, `node --test "tools/test/*.test.mjs"`, and for a feature `node tools/qa.mjs report <KEY>`.
5. If a gate fails, stop. Fix it only when the fix is in our own files and changes no decision, then run every gate again.
6. Show the QA the file list and the gate results. On a feature branch commit with `node tools/qa.mjs sync --commit`. For setup work on `main`, stage the reviewed files by name and commit with a message that says what changed.
7. Before the first push, compare `git remote -v` with the remote in `APP.md`, and tell the QA whether that repository is public. Share a feature branch with `node tools/qa.mjs sync --push`. Never force-push and never skip hooks.
8. Pull request: if the `gh` tool is missing, give the QA the compare link and a drafted description in `outbox/`. Otherwise create it with what changed, results per layer, bugs, and what was not verified.
9. Review the pull request's diff again with fresh eyes. Merge only when every gate passes, nothing is open and the QA said to merge.

## Output

- What was committed, pushed or merged, with the commit id or link, the gate results, and what was not verified.

## Stop and ask when

- A gate fails, or a secret or personal data appears anywhere in the diff or the history.
- The remote is missing or differs from `APP.md`.
- There is a merge conflict, or the step would need a force-push or a bypass.
