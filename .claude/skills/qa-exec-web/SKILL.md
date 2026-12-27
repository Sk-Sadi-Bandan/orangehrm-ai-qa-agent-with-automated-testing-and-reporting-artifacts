---
name: qa-exec-web
description: Use when running a scenario on the OrangeHRM website in the browser, to follow saved flow cards, read page text cheaply, audit figures and save evidence.
---

# Run a web scenario

A flow card is a saved list of numbered steps for a path that worked before.

## Steps

1. Check that the address is the test environment in `APP.md` and that the QA is signed in with the role the scenario needs. Never type a password yourself.
2. Say in simple Banglish what you will do and why. Read the expected result, and the `audit` table for leave or attendance, before the first step.
3. Follow the card in `web/flow-cards/` if there is one. Otherwise go through the menu and note each step for a new card.
4. Read page text to drive the steps. Take a screenshot only for evidence, a failure or a visual check.
5. Before any save, approve, cancel or delete, check that the record is ours: a `QA_` name with our suffix.
6. Run the audit when a balance, status or time is shown: write every `actual` value, compare it with `expected`, then with every other place that shows the same figure. A mismatch is a `suspected-bug` line at once.
7. On a mismatch, repeat with fresh `QA_` data. If it happens again, use `qa-bug-report`. If another user changed the data or a setting, set the scenario to `blocked` and say why in `notes`.
8. Save evidence in `features/<KEY>/runs/` as `<date>-<SC id>.log` (steps, page text, the audit table), with screenshots in `runs/screens/`. Mask everyone else's data.
9. Log anything new with `qa-knowledge-update` before the next step.
10. Close the scenario: set `status`, `evidence`, `audit`, `bug` and `learned`, update `STATE.json`, then run `node tools/qa.mjs build-tracker <KEY>`, `node tools/qa.mjs report <KEY>` and `node tools/qa.mjs validate`.
11. Save or update the flow card for a path that worked: start page, role, numbered steps and the text to expect.

## Output

- A closed scenario with evidence, a current report, and a new or updated flow card.

## Stop and ask when

- The page asks for a login, a code or a captcha.
- A step would change a shared setting or a record we did not create.
- The same step fails twice for a reason you cannot explain.
