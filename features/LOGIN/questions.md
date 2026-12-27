# LOGIN questions

## Q-1 (answered)
- Asked: If a user is signed in and the Admin disables the account or changes the password, must the open session end?
- Why it matters: This was a published fault in versions 5.0 to 5.7, [fixed in 5.8](https://nvd.nist.gov/vuln/detail/CVE-2025-66289). It could be checked with a `QA_` account only, but it is close to security testing, so the QA decides.
- Answer: Not tested, out of scope (D-10, qa1, 2026-12-27)

## Q-2 (answered)
- Asked: When the app is reopened, should the user still be signed in?
- Why it matters: S-3 says reopening leads to the server URL page, but not whether that is before or after sign-in.
- Answer: Yes, until the user logs out (D-11, qa1, 2026-12-27)

## Q-3 (answered)
- Asked: What should happen on Android after logout?
- Why it matters: S-2 describes only the website.
- Answer: The server URL screen opens, and nothing inside can be seen without signing in again (D-12, qa1, 2026-12-27)
