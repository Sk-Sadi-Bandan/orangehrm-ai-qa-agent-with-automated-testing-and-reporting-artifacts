---
name: qa-knowledge-update
description: Use when you see something new or different in the app during a scenario, and again at the end of each scenario to merge what was learned into the baseline.
---

# Learn and unlearn

## Steps

1. Before the next test step, append one line to `features/<KEY>/learned.jsonl`: `{"id":"L-001","at":"<ISO time>","type":"<type>","text":"<what you saw>","where":"<screen>","scenario":"SC-001","appVersion":"<version>"}`. Types: `new-screen`, `new-element`, `new-state`, `rule`, `validation`, `role-difference`, `changed-behavior`, `suspected-bug`. Never include secrets or other people's data.
2. At the end of the scenario, merge the lines into the file they belong to: `baseline/screens/<id>.md` (shape: `templates/screen.md`), `rules.md`, `roles.md` or `glossary.md`. Write each as `- [observed] <fact> (src: <KEY> SC-001 @ <version> <YYYY-MM-DD>)`. A `suspected-bug` is never merged.
3. Set the scenario's `learned` field to the ids, or to `none`.
4. A known fact seen again: add `; confirmed: <YYYY-MM-DD> @ <version>` inside its brackets.
5. New behavior that differs from a known fact: keep the old line, tag it `[conflicting]`, log the new one as `changed-behavior`, and put both with their sources in `baseline/contradictions.md`.
6. Stale facts: `node tools/qa.mjs stale --list` shows facts not confirmed for 14 days. Re-check those on the screens you are about to test.
7. Promoting and retracting belong to the QA. Propose it with the evidence. Only after the QA agrees, write `[verified]` with `; verified: <YYYY-MM-DD> by <name>`, or `[retracted]` with `; retracted: <YYYY-MM-DD> by <name>, reason: <why>`. Never delete a retracted line.
8. Run `node tools/qa.mjs validate`.

## Output

- New lines in `learned.jsonl`, updated baseline files, and the scenario's `learned` field.

## Stop and ask when

- The app contradicts a `verified` fact.
- You cannot tell a bug from a deliberate change.
- A fact should be promoted or retracted.
