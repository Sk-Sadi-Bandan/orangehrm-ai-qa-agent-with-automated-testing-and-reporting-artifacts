---
name: qa-regression-impact
description: Use when choosing which earlier scenarios to run again for a feature or a new app version, or when a question comes up about how an earlier feature worked.
---

# Choose the regression set

Regression means that something which worked before is now broken.

## Steps

1. List the screens, roles and figures the feature or the new version touches.
2. Look each one up in `baseline/impact-map.md` and `baseline/features-index.md`. Take the `P0` scenarios of every feature listed there.
3. Always consider the chain between our features: a login change touches everything, an employee record is used by leave and attendance, and leave must match on both layers.
4. Add the chosen checks to `features/<KEY>/scenarios/` with new ids and a title that starts with `Regression:`. Point `ac` at the criterion they protect.
5. Tell the QA what you chose, what you left out and why.
6. If a link between two areas is missing from the impact map, log it with `qa-knowledge-update` and add it at the end of the scenario.
7. For a question about earlier behavior, use the lookup order in `CLAUDE.md` and answer with the fact's tag and source. Say so plainly when the answer is only `inferred`.

## Output

- Regression scenarios, and a short list of what was left out.

## Stop and ask when

- The impact map has no entry for the touched area.
- The set is too large for the time available: propose the P0 checks and ask.
