---
name: qa-resume
description: Use when a session starts, when the QA says resume, or when you pick up a feature someone else was testing. Restores the state from the repo and checks the environment before acting.
---

# Resume a feature

The repo is the only memory. Do not rely on an earlier chat.

## Steps

1. Read `CLAUDE.md` and `APP.md`. If the QA gave no key, list `features/` and ask which one. For a new key, check that it is in the scope of `APP.md`, then run `node tools/qa.mjs new-feature <KEY>`.
2. Run `git status`. If there are changes you cannot explain, tell the QA before going on. Check that the branch is `qa/<KEY>`.
3. Run `node tools/qa.mjs status <KEY>`. Then read `HANDOFF.md`, `STATE.json` and the newest log in `runs/`.
4. Run `node tools/qa.mjs claim <KEY> --by <name>`. If someone else owns the feature, stop. Use `--force` only when the QA says to take over.
5. Check the environment yourself:
   - Web: open the URL in `APP.md`, read the version on the login page, and ask the QA to sign in.
   - Android: `adb devices -l` lists the phone as `device`, the app opens, and `adb shell dumpsys package <package id>` gives its version. Ask the QA to sign in if needed.
   - Compare both versions with `STATE.json` `build`. If one changed, record it and plan a short smoke run first.
6. Challenge pass: run `node tools/qa.mjs stale --only <screen> --list` for the screens this feature touches, and re-check those facts with `qa-knowledge-update`.
7. Tell the QA in two lines where the feature stands, then continue at `nextAction`. Do not repeat passed scenarios unless a version changed or the QA asks.

## Output

- A two-line status in simple Banglish.
- An updated `STATE.json` with the owner and the app versions.

## Stop and ask when

- `STATE.json` is missing, unreadable or fails `node tools/qa.mjs validate`.
- Someone else owns the feature.
- The site, the phone or the login cannot be confirmed.
