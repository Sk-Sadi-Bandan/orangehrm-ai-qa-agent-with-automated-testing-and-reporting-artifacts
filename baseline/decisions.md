# Decisions

<!-- Answers recorded by the QA: date, name, question, decision. These may be used as expected results. -->

All decided by qa1 on 2026-12-27. The code was read only as evidence of the defaults: https://github.com/orangehrm/orangehrm/tree/v5.9.1

- D-1, when does the leave balance change? Balance = Entitlement - Pending Approval - Scheduled - Taken, so it drops on apply. Evidence: `orangehrmLeavePlugin/Entitlement/LeaveBalance.php`; setting `leave.include_pending_leave_in_balance`, default 1.
- D-2, what may ESS do? The list in `APP.md`, Roles. Evidence: the default role and leave status tables in `installer/Migration/V3_3_3/dbscript-2.sql` and `V5_0_0/permission/screen.yaml`.
- D-3, is the supervisor role tested? Not now. Its default permissions are noted in `APP.md` and still need confirming.
- D-4, who owns features and signs them off? qa1 does both.
