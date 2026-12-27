---
name: qa-baseline-crawl
description: Use when the baseline has no facts about an in-scope screen, to walk the login, PIM, leave and attendance screens read-only and record what is there.
---

# Crawl the in-scope screens

A crawl is a read-only walk through screens to record what exists. It does not judge whether it is right.

## Steps

1. Crawl only Login, PIM, Leave and Attendance, and the leave setup screens. Skip every other module.
2. Agree with the QA on one role, one layer and one module for this pass. Stop after 15 screens.
3. Look, do not change: open menus, lists and empty forms. Never press save, submit, punch, approve, cancel or delete.
4. Read text, not screenshots. Do not copy other people's names, ids or records. Describe the columns and fields instead.
5. Write `baseline/screens/<layer>-<id>.md` from `templates/screen.md`: how the screen is reached, fields, buttons, states and role differences. Write each fact as `- [observed] <fact> (src: crawl @ <version> <YYYY-MM-DD>)`.
6. Save the path as a flow in `maestro/common/` or as a card in `web/flow-cards/`.
7. If something looks wrong, tell the QA and test it later in a scenario. It does not go into the baseline.
8. Run `node tools/qa.mjs validate`, then list the screens done and the ones left.

## Output

- Screen files with observed facts, saved paths, and a list of what is left.

## Stop and ask when

- A screen cannot be read without changing something.
- The role has no login yet.
- A screen shows what looks like a real person's private data.
