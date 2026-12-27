---
name: qa-exec-android
description: Use when running a scenario in the OrangeHRM Android app on the connected phone with Maestro, to replay saved flows, read screen text, audit figures and save evidence.
---

# Run an Android scenario

Maestro is a tool that taps and reads the phone by following a flow, a small YAML file.

## Steps

1. Check that `adb devices -l` shows the phone as `device`, and that the QA is signed in with the role the scenario needs. Never type a password yourself, and never clear the app's data: that signs the QA out.
2. Say in simple Banglish what you will do and why. Read the expected result, and the `audit` table for leave or attendance, before the first step.
3. Look for a saved flow in `maestro/features/<KEY>/`, then `maestro/common/`. Replay it with `node tools/qa.mjs run-flow <flow.yaml>`.
4. For a new step, read the screen's text hierarchy and copy the text exactly into the flow. Maestro treats `text` as a full-match regular expression, so escape `.`, `(`, `)`, `?` and `+`. Tap by position only when an element has no text or id, and say so in a comment.
5. Wait for a visible text instead of a fixed time.
6. A flow that needs a value reads it as `${MAESTRO_...}`. Never write a credential in a flow.
7. Before a flow submits, approves or cancels anything, check that the record is ours: a `QA_` name with our suffix. A punch in or out counts for the signed-in employee, so do it only with a `QA_` employee's login.
8. Run the audit when a balance, status or time is shown: write every `actual` value, compare it with `expected`, then with the same figure on other screens and on the web. Check the time zone before comparing times. A mismatch is a `suspected-bug` line at once.
9. On a mismatch, repeat with fresh `QA_` data. If it happens again, use `qa-bug-report`. If another user changed the data or a setting, set the scenario to `blocked` and say why in `notes`.
10. Save evidence in `features/<KEY>/runs/` as `<date>-<SC id>.log` (flow output, screen text, the audit table), with screenshots in `runs/screens/`. Mask everyone else's data and any phone notification.
11. Log anything new with `qa-knowledge-update` before the next step.
12. Close the scenario: set `status`, `evidence`, `audit`, `bug` and `learned`, update `STATE.json`, then run `node tools/qa.mjs build-tracker <KEY>`, `node tools/qa.mjs report <KEY>` and `node tools/qa.mjs validate`.
13. Save a flow that worked in `maestro/features/<KEY>/`, or in `maestro/common/` if other features can use it.

## Output

- A closed scenario with evidence, a current report, and a new or updated flow.

## Stop and ask when

- The app asks for a login or a code, or the phone shows a permission or install prompt.
- The phone is locked or disconnected.
- A step would change a record we did not create.
- The same step fails twice for a reason you cannot explain.
