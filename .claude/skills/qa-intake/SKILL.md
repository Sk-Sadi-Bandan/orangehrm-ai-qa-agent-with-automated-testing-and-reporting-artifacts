---
name: qa-intake
description: Use when a feature is new and you must turn help pages, release notes and QA decisions into numbered acceptance criteria and a clear scope before any testing.
---

# Intake a feature

An acceptance criterion is one statement that can be tested as true or false.

## Steps

1. Read the feature's row and the confirmed rules in `APP.md`, then `baseline/decisions.md`.
2. Collect requirements from OrangeHRM's public help and release notes. Note the link, the product version it describes and the date you read it. A page about another version is a lead to confirm, not a requirement.
3. Write criteria as `- AC-1: ...`, `- AC-2: ...`, one testable statement each, in your own words. Name the source of each one: a rule id from `APP.md`, a help page or a decision.
4. What the app does today is never a source. If a criterion has no source, it is a question.
5. Look up the touched screens in `baseline/impact-map.md` and `baseline/features-index.md`.
6. Fill in `features/<KEY>/intake.md` (shape: `templates/intake.md`): sources, summary, criteria, layers, roles, the `QA_` data needed, and what is out of scope.
7. Set `STATE.json` `phase` to `review` and `nextAction` to `run the qa-prd-review skill`.

## Output

- `features/<KEY>/intake.md` with numbered, sourced criteria.

## Stop and ask when

- No source exists for a main part of the feature.
- Two sources disagree.
- The feature needs a module, role or shared setting that `APP.md` puts out of scope.
