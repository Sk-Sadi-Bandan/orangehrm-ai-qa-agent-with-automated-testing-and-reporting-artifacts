---
name: qa-prd-review
description: Use when intake.md exists and test design has not started, to find gaps and unclear requirements and turn them into questions instead of assumptions.
---

# Review the requirements for gaps

There is no PRD here, so this review covers the criteria in `intake.md` and their sources.

## Steps

1. Check each criterion for what is missing: states (empty, loading, error, success), roles, required fields and limits, error wording, dates (weekends, holidays, half days, time zones), interrupted use (back button, lost network, closed app), and what the other layer should show.
2. For leave and attendance, also ask: which figure changes, by how much, at which moment, and where else it is shown.
3. Look for the answer in the order given in `CLAUDE.md`. The live app can show what happens, but it cannot settle what should happen.
4. Write each open question in `features/<KEY>/questions.md` (shape: `templates/questions.md`): what is asked, why it matters, and which criterion it blocks. Add its id to `STATE.json` `openQuestions`.
5. Show the QA all questions in one batch, in simple Banglish, each with a proposed answer where a source supports one.
6. Record each answer in `baseline/decisions.md` with the date, the person's name, the question and the decision. Remove it from `openQuestions`.
7. Set `phase` to `design` and `nextAction` to `run the qa-test-design skill`. Criteria without open questions can go ahead.

## Output

- `features/<KEY>/questions.md` and new lines in `baseline/decisions.md`.

## Stop and ask when

- A question blocks a P0 criterion: ask whether to wait or to test the rest.
- Two sources contradict each other: record the pair in `baseline/contradictions.md` and ask.
