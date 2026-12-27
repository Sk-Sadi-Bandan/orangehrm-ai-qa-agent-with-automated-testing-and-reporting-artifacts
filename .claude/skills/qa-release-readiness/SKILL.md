---
name: qa-release-readiness
description: Use when the QA asks for a report, status or summary, or when a feature is finished and needs a recommendation for the person who signs off.
---

# Report and recommend

## Steps

1. Run `node tools/qa.mjs validate`, `node tools/qa.mjs build-tracker <KEY>` and `node tools/qa.mjs report <KEY>`. The report is local and has one section per layer.
2. Give the QA a link to `features/<KEY>/report.html` and the totals per layer: passed, failed, blocked, not run, open bugs. For a status request, stop here.
3. For a finished feature, start from the tool's recommendation: `blocked` with an open S1 or S2 bug, a failed scenario or a blocked P0; `ready` only when everything passed and no bug is open; otherwise `at-risk`.
4. Add the risks that numbers hide: blocked and unrun scenarios, regression left out, open questions, conflicting facts, a version that changed during testing, and results that other demo users may have affected.
5. Recommend go, go with named risks, or no-go, with the reasons in simple words.
6. Write `features/<KEY>/SUMMARY.md`: what was tested and on which versions, results per layer, bugs, risks and lessons. Add a line to `baseline/features-index.md` and the links to `baseline/impact-map.md`.
7. Propose which heavy evidence of passed scenarios can go. `validate` needs the evidence a scenario names, so keep at least its log. Delete only after the QA agrees.
8. Set `STATE.json` `phase` to `signoff`. The person named in `APP.md` signs off. Write `signOff` and `done` only with the name and time that person gives you.

## Output

- A current `report.html`, and for a finished feature a `SUMMARY.md` and a recommendation.

## Stop and ask when

- The QA wants a go while the recommendation is `blocked`.
- The tested version is no longer the version on the demo.
- Someone asks you to set the final sign-off yourself, or to share the report outside the repo.
