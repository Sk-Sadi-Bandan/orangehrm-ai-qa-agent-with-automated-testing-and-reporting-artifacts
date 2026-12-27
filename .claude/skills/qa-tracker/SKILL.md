---
name: qa-tracker
description: Use when a scenario or bug status changes, when a new app version may contain a fix, or when the local tracker page must be rebuilt.
---

# Keep the tracker true

The tracker is a local page that lists every scenario and bug of a feature. There is no external tracker.

## Steps

1. Work only as the feature's owner.
2. Change a bug only with the command, which refuses invalid moves and keeps the history: `node tools/qa.mjs bug <BUG-ID> --by <name> --status <status> --note "<why>"`.
3. When a new app version appears, propose the open bugs to retest. Mark each one: `node tools/qa.mjs bug <BUG-ID> --by <name> --status ready-for-retest --version <version>`.
4. Retest by running the bug's scenario again with fresh `QA_` data. With evidence that it is fixed, move it to `verified-fixed`; if it still happens, move it to `reopened`. Update the scenario too.
5. `not-a-bug`, `wont-fix` and `duplicate` are the QA's decision. Record the reason in `--note`.
6. After any change run `node tools/qa.mjs build-tracker <KEY>`, `node tools/qa.mjs report <KEY>` and `node tools/qa.mjs validate`.
7. Tell the QA what changed in one or two lines.

## Output

- Updated bug and scenario files, with a rebuilt `tracker.html` and `report.html`.

## Stop and ask when

- A bug should be closed without a retest.
- `validate` reports a problem you did not cause.
- The app version cannot be confirmed.
