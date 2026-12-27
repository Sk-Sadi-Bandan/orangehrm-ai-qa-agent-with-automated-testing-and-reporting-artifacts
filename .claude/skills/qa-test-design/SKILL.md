---
name: qa-test-design
description: Use when the acceptance criteria are clear and scenarios must be written, so that every criterion is covered and each expected result is fixed before testing.
---

# Design the scenarios

A scenario is one test case: its preconditions, steps and expected result.

## Steps

1. Read `intake.md` and `questions.md`. List the blocked criteria and leave them out for now.
2. Invite the QA to draft scenarios first: explain one criterion and the technique that fits it, and let them try. Then review the draft kindly and concretely: what is good, what is missing, why it matters. If the QA prefers, write them yourself.
3. Use the techniques that fit each criterion: boundary values (just below, at and above a limit), state changes (allowed and forbidden), roles, wrong or missing input, interrupted use, and zero, one or many records.
4. Choose the layer, `web` or `android`. For a rule that spans both, write one scenario per layer with the same data so the results can be compared.
5. Write one file per scenario, `features/<KEY>/scenarios/SC-001.json` and so on, from `templates/scenario.json`. Take `expected` only from a requirement, an `APP.md` rule or a recorded decision. `P0` means the feature cannot be released if it fails.
6. For leave balance, leave status and attendance time, fill `audit` now with every `item` and `expected` value, worked out by hand. Leave `actual` empty.
7. Put the `QA_` data to create in `preconditions`, never someone else's record.
8. Add regression scenarios from `qa-regression-impact`.
9. Set `phase` to `execution` and `currentScenario` to the first P0 scenario. Run `node tools/qa.mjs validate` and `node tools/qa.mjs build-tracker <KEY>`.

## Output

- Scenario files that pass `validate`, with every unblocked criterion covered.

## Stop and ask when

- A criterion is too vague for an expected result.
- A role, login or data the scenario needs does not exist yet.
- `validate` says a criterion has no scenario because its question is still open: ask whether to wait or move it out of scope.
