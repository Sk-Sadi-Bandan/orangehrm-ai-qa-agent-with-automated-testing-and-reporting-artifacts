---
id: android-server-url
title: Server URL screen in the Android app
confidence: observed
source: LOGIN SC-009
appVersion: 3.2.1
lastSeen: 2026-12-27
---

- [observed] The address of a site that is not OrangeHRM shows "Invalid URL." in a red box at the bottom for a short time, then a help link (src: LOGIN SC-009 @ 3.2.1 2026-12-27)
- [observed] Logout in the app opens this screen with the last address filled in (src: LOGIN SC-009 @ 3.2.1 2026-12-27)
- [observed] A correct address opens the login page in a Chrome tab (src: LOGIN SC-009 @ 3.2.1 2026-12-27)
- [observed] After the app is closed completely and opened again, a signed-in user is still signed in (src: LOGIN SC-010 @ 3.2.1 2026-12-27)
- [observed] After logout in the app, Back, reopening and Continue show only the server URL screen and the login page; the login page asks for a username and password again (src: LOGIN SC-011 @ 3.2.1 2026-12-27)
