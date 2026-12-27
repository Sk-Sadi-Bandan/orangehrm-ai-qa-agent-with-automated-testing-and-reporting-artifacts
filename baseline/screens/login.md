---
id: login
title: Login page and user menu
confidence: observed
source: LOGIN SC-005
appVersion: 5.9.1
lastSeen: 2026-12-27
---

- [observed] The user menu at the top right has About, Support, Change Password and Logout (src: LOGIN SC-005 @ 5.9.1 2026-12-27)
- [observed] After logout, an inner address leads to the login page, both by Back and when opened directly (src: LOGIN SC-006 @ 5.9.1 2026-12-27)
- [observed] An empty Username or Password field shows "Required" under it when Login is pressed (src: LOGIN SC-003 @ 5.9.1 2026-12-27)
- [observed] Signing in leads back to the inner address that was asked for before signing in (src: LOGIN SC-001 @ 5.9.1 2026-12-27)
- [observed] A wrong username and a wrong password both show "Invalid credentials" above the form, and both fields are emptied (src: LOGIN SC-002 @ 5.9.1 2026-12-27)
- [observed] A disabled user who signs in with the right password sees "Account disabled" above the form (src: LOGIN SC-004 @ 5.9.1 2026-12-27)
- [observed] In the app, a wrong username and a wrong password both show "Invalid credentials" on the login page (src: LOGIN SC-008 @ 3.2.1 2026-12-27)
