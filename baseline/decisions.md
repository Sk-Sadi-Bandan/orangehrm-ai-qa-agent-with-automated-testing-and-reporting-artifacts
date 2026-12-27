# Decisions

<!-- Answers recorded by the QA: date, name, question, decision. These may be used as expected results. -->

All decided by qa1 on 2026-12-27. The code was read only as evidence of the defaults: https://github.com/orangehrm/orangehrm/tree/v5.9.1

- D-1, when does the leave balance change? Balance = Entitlement - Pending Approval - Scheduled - Taken, so it drops on apply. Evidence: `orangehrmLeavePlugin/Entitlement/LeaveBalance.php`; setting `leave.include_pending_leave_in_balance`, default 1.
- D-2, what may ESS do? The list in `APP.md`, Roles. Evidence: the default role and leave status tables in `installer/Migration/V3_3_3/dbscript-2.sql` and `V5_0_0/permission/screen.yaml`.
- D-3, is the supervisor role tested? Not now. Its default permissions are noted in `APP.md` and still need confirming.
- D-4, who owns features and signs them off? qa1 does both.

Decided by qa1 on 2026-12-27 for LOGIN, because the public help does not cover these:

- D-5, what happens on a wrong username or password? Sign-in is refused, with the same general error for both.
- D-6, what happens when a field is empty? Sign-in is refused and each empty field is marked as required.
- D-7, what happens after logout with the Back button or an old link? The login page opens and no inside data is shown.
- D-8, is password reset tested? No. It needs a real mailbox, and we do not know whether the shared demo sends e-mail.
- D-9, which modules are tested? Only LOGIN. PIM, LEAVE and ATT are not tested.
- D-10, must an open session end when the Admin disables the account or changes the password? Not tested: it is close to security testing.
- D-11, is the user still signed in when the app is closed and opened again? Yes, until the user logs out.
- D-12, what happens on logout in the app? The server URL screen opens, and nothing inside can be seen without signing in again.
- D-13, is LOGIN signed off? Yes, by qa1, with BUG-001 (S3) open as a known risk. Tested on web 5.9.1 and Android 3.2.1.
