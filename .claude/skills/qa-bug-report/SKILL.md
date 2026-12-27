---
name: qa-bug-report
description: Use when a scenario fails or the app conflicts with a requirement or decision, to file a complete bug with severity, layer and evidence and to draft a report for people.
---

# Report a bug

## Steps

1. Repeat the exact steps with fresh `QA_` data. If it does not happen again, keep the `suspected-bug` line in `learned.jsonl`, say it was not repeatable, and do not file it.
2. Name the requirement, rule or decision it breaks. If there is none, it is a question: use `qa-prd-review`.
3. Look for a duplicate in `features/*/bugs/`. If it exists, add a note: `node tools/qa.mjs bug <BUG-ID> --by <name> --note "<text>"`.
4. Check the same data on the other layer and set `layer`: web only is `web`, Android only is `android`, both is `server` or `unknown`. Keep `attribution` as `inferred` until there is evidence. Ask the QA before a read-only API look.
5. Set the severity from the table in `APP.md` (S1 to S4) and explain the choice to the QA in one line.
6. Create `features/<KEY>/bugs/BUG-001.json`, or the next free number, from `templates/bug.json`. Fill `reproduced` with how it was repeated, `build` with the app version, and `evidence` with files in `runs/`.
7. Set the scenario to `fail` with the bug id in `bug`, and add `bug` to the learned line so the report does not list it twice.
8. Draft a readable report in `outbox/<KEY>-<BUG-ID>.md`: title, severity, steps, expected, actual, version, evidence. No credentials and no one else's data. It stays a draft until the QA has read it and says where it goes.
9. Run `node tools/qa.mjs validate`, `node tools/qa.mjs build-tracker <KEY>` and `node tools/qa.mjs report <KEY>`.

## Output

- A bug file that passes `validate`, and a draft in `outbox/`.

## Stop and ask when

- You cannot tell a bug from an intended change.
- It looks like a security problem or shows someone's data to the wrong person: stop testing it and tell the QA at once. Do not probe further.
- The evidence contains other people's data that you cannot mask.
