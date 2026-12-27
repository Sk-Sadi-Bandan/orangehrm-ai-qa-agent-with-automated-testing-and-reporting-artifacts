# OrangeHRM app card

Do not guess a value. If it is missing it stays `TODO` and becomes a question. Never write credentials here.
"Confirmed" means the QA accepted it in the setup interview on 2026-12-27.

## Application

- Name: OrangeHRM (open-source Starter), an HR system for employees, leave and attendance.
- Purpose of this project: learning QA, with test data only.
- Business goal (confirmed): correct leave and attendance records. A defect can give a wrong leave balance or wrong working hours, or show data to the wrong person.
- Highest-risk area (confirmed): leave balance and leave status.

## Environment

- Test environment: https://opensource-demo.orangehrmlive.com, the public demo. There is no other environment.
- The demo is shared. Other people change its data and settings, and we cannot reset it.
- Web version: OrangeHRM OS 5.9.1 (shown on the login page, 2026-12-27). Check it at every session start.
- Android package id: `com.orangehrm.opensource` (confirmed on the device, 2026-12-27).
- Android app version: 3.2.1 (2026-12-27). Check it at every session start.
- Phone: OnePlus CPH2719, Android 16.
- Secrets: `.env.qa` (git-ignored). It needs `QA_ENV=demo`. Any value a flow needs uses a name that starts with `MAESTRO_`, because Maestro only reads those.
- Machine: Windows, PowerShell (confirmed).

## Layers

| Layer | How | Notes |
|---|---|---|
| `web` | Claude's built-in browser (confirmed) | The QA signs in |
| `android` | Maestro CLI, real phone over USB | The QA signs in |

The API is not a test layer. Read-only use to diagnose a problem is allowed after asking the QA.

## Scope

Only LOGIN is tested (decided by qa1, 2026-12-27).

| Key | Feature | Layers |
|---|---|---|
| LOGIN | Login | web, android |

Out of scope: every other module, including PIM, LEAVE and ATT, which were planned earlier. Do not start them unless the QA puts them back in scope. The Add Employee and System Users screens may be used only to prepare `QA_` accounts for LOGIN.
The leave and attendance rules below stay as reference for the case that those modules come back.

## Roles

- Admin: manages users and employees, leave setup and approvals. The account is shared with everyone who uses the demo, so its display name can change at any time: never identify it by name. On 2026-12-27 it had no leave entitlement, so Apply Leave was not usable with it.
- ESS (employee), in scope, used with a `QA_` employee's own login (confirmed by qa1, 2026-12-27):
  - Can: apply for own leave, see it, and cancel it while it is Pending Approval or Scheduled; see own balance; punch in and out; see own attendance.
  - Cannot: see other people's leave or attendance; approve, reject or assign leave; change entitlements or leave types; cancel leave that is Taken.
- Supervisor: not tested yet, planned for later (decided by qa1, 2026-12-27). By the 5.9.1 default code this role sees its own team's leave and attendance, can approve, reject, cancel and assign their leave, and cannot change entitlements or leave types. Confirm this before using it as an expected result.

## Rules that must never be broken

Confirmed as expected results:

- R1: Balance changes match the leave applied, approved, rejected or cancelled.
- R2: The same leave shows the same dates, days and status on web and Android.
- R3: Attendance duration matches the punch in and punch out times.
- R4: A user sees and changes only what the role allows.

R1 in detail (confirmed by qa1, 2026-12-27): Balance = Entitlement - Pending Approval - Scheduled - Taken.

| Event | Balance |
|---|---|
| Apply (becomes Pending Approval) | goes down by the leave days |
| Assign (becomes Scheduled) | goes down by the leave days |
| Approve (becomes Scheduled) | stays the same |
| The leave day passes (becomes Taken) | stays the same |
| Reject or cancel | goes back up by the leave days |

A server setting decides whether Pending Approval counts. It counts by default. If the balance does not drop on apply, first consider that this setting was changed on the shared demo.
R4 uses the ESS permissions above. Supervisor checks wait until that role is in scope.

## Test data

- Create our own records, named `QA_` plus a unique suffix.
- Leave: create our own `QA_` leave types and entitlements. Never change the shared leave period (confirmed).
- Assign leave to `QA_` employees and check their balances, not the shared Admin's (confirmed).
- Evidence shows only `QA_` records; anything else is masked (confirmed).

## Bug severity (confirmed)

- S1: data loss, a security problem, or the app is unusable.
- S2: wrong balance, hours or status, or a main flow is blocked.
- S3: wrong behavior with a workaround.
- S4: cosmetic.

## Requirements, tracking and team

- Requirement sources: OrangeHRM's public help and release notes, plus decisions recorded by the QA. There is no PRD and no design source.
- Tracker: none. Drafts stay in `outbox/`.
- Report: a local HTML report in the repo, for the QA.
- Facts are marked `verified` or `retracted` by the QA only (confirmed). They become stale after 14 days (confirmed).
- Final sign-off (QA PASSED): qa1 (decided 2026-12-27). The agent never sets it.
- Owner while testing: qa1, used as `--by qa1`. One owner at a time.
- Git remote: https://github.com/Sk-Sadi-Bandan/orangehrm-ai-qa-agent-with-automated-testing-and-reporting-artifacts.git (approved by qa1, 2026-12-27). It is public, so everything pushed can be read by anyone.
