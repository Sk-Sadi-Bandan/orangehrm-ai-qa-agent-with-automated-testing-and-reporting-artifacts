# LOGIN intake

Sources, all read on 2026-12-27:

- S-1: [How to Add a User Account](https://starterhelp.orangehrm.com/hc/en-us/articles/360018588480-How-to-Add-a-User-Account) (updated 2026-06-05, names no version)
- S-2: [How to log out](https://starterhelp.orangehrm.com/hc/en-us/articles/4417191955474-How-to-log-out-from-OrangeHRM-System) (updated 2023-10-02, names no version)
- S-3: [Configure URL and Login to the app, 5x users](https://starterhelp.orangehrm.com/hc/en-us/articles/8506432453020-How-to-Configure-URL-and-Login-to-the-app-For-OrangeHRM-5x-users) (updated 2023-05-04, app 3.0 and later with web 5.4 and later; ours are 3.2.1 and 5.9.1)
- Rule R4 in `APP.md`, and decisions D-5 to D-12 in `baseline/decisions.md`

## Summary
A user with an enabled account signs in with a username and password, on the website or through the Android app, and gets only what the role allows. Anyone else is kept out. Signing out ends access.

## Acceptance criteria
- AC-1: A user whose account is Enabled signs in with the correct username and password. (S-1, S-3; web and android)
- AC-2: A wrong username and a wrong password are both refused with the same general error, which does not say which one was wrong. (D-5; web and android)
- AC-3: Signing in with an empty username or password is refused, and each empty field is marked as required. (D-6; web)
- AC-4: A user whose account is Disabled cannot sign in. (S-1; web)
- AC-5: Logout in the menu at the top right returns the user to the login page. (S-2; web)
- AC-6: After logout, the Back button and a saved link to an inner page both lead to the login page, with no inside data shown. (D-7; web)
- AC-7: After sign-in, an ESS user is offered no function that R4 denies to ESS. (R4; web and android)
- AC-8: The app opens the login page after a valid server URL, and shows an "Invalid URL" message for a wrong one. (S-3; android)
- AC-9: A signed-in user who closes the app and opens it again is still signed in. (D-11; android)
- AC-10: Logout in the app opens the server URL screen, and nothing inside can be seen without signing in again. (D-12; android)

## Layers touched
- web: the login page, the user menu and one inner page
- android: the server URL screen, the login page (it opens in the phone's browser) and the first screen after sign-in

## Roles and data needed
- Admin: the shared demo account, signed in by the QA. Use it for correct sign-in and logout only.
- ESS: one `QA_` employee with an Enabled user account and one with a Disabled account. The QA sets and types the passwords.
- Wrong-password checks use the `QA_` account, never the shared Admin.
- The phone was not connected on 2026-12-27.

## Out of scope
- Password reset (D-8).
- What happens to an open session when the account is disabled or its password changes (D-10).
- LDAP and social media sign-in: they need changes to shared settings.
- Repeated guessing, lockout and any other load or security testing.

## Test data created
- `QA_EmpA T261227A`: employee ID 0388, username `QA_EmpA`, role ESS, Enabled. Created on 2026-12-27 on the shared demo and found in the Employee List and System Users. The password is known only to the QA.
- `QA_EmpB T261227B`: employee ID 0391, username `QA_EmpB`, role ESS, Enabled. Created and found the same way on 2026-12-27. The password is known only to the QA.
- `QA_EmpC T261227C`: employee ID 0417, username `QA_EmpC`, role ESS, **Disabled**. Created on 2026-12-27 and found in System Users. The password is known only to the QA.
