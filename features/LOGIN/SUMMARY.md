# LOGIN summary

Tested on 2026-12-27 on the public demo: web OrangeHRM OS 5.9.1; Android app 3.2.1 on a OnePlus CPH2719 with Android 16. Owner: qa1. Sign-off: given by qa1 on 2026-12-27, with BUG-001 as a known risk.

## Results

| Layer | Scenarios | Pass | Fail | Blocked | Not run |
|---|---|---|---|---|---|
| Web | 6 | 6 | 0 | 0 | 0 |
| Android | 5 | 4 | 1 | 0 | 0 |

All ten acceptance criteria were tested. All P0 scenarios passed.

- Web: correct sign-in, wrong username, wrong password, empty fields, disabled user, logout, Back and old links after logout, ESS menus.
- Android: correct and wrong server URL, wrong username, wrong password, ESS menu, reopening the app, logout.

## Bugs

- BUG-001 (S3, P1, open, Android): the app refuses a correct server URL that starts with a capital H, and the field puts that capital in by itself. Workaround: change it to a small h. Draft: `outbox/LOGIN-BUG-001.md`.

## Recommendation

The tool says `blocked`, because one scenario (SC-009) failed. That failure is BUG-001 only; it has a workaround, and no S1 or S2 bug is open. qa1 accepted it as a known risk on 2026-12-27 (D-13). The tool keeps saying `blocked` until SC-009 passes.

## Risks and what was not tested

- An open session after the account is disabled or its password changes (D-10), password reset (D-8), LDAP and social sign-in, lockout and repeated guessing.
- Pages that are not offered to an ESS user were not opened by typing their address, except another employee's profile.
- The disabled account and the empty fields were tested on the web only.
- Reopening the app was tested after about a minute, not after hours or a phone restart.
- What the QA typed (names in wrong sign-ins, the capital H by hand) is known from the QA only, because the pages empty the fields.
- One phone, one browser. The demo is shared and can change at any time.

## Lessons

- The red "Invalid URL." box in the app disappears quickly. Capture frames right after the tap; the agent first missed it and reported a wrong finding.
- The URL field turns the first typed letter into a capital.
- After logout the app keeps the server address, but not the sign-in.

## Test data left on the demo

`QA_EmpA` and `QA_EmpB` (Enabled), `QA_EmpC` (Disabled), all ESS.
