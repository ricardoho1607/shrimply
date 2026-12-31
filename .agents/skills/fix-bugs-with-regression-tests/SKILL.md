---
name: fix-bugs-with-regression-tests
description: "Diagnose software defects and fix their causes with regression protection proportional to the risk."
---

# Fix bugs with regression tests

Reproduce the failure when safe and practical, or establish the strongest available evidence and state the limitation. Identify the cause before patching; do not hide symptoms or weaken assertions to make checks pass.

Make the narrowest reliable correction. Check related implementations when evidence indicates they share the defect.

Add a behavioral regression test when it protects consequential behavior, data, access controls, or a recurring failure. Confirm it fails on the original defect and passes after the fix when practical. Direct inspection may suffice for a minor visual correction.

Verify the original scenario and affected surrounding behavior. Run required checks proportional to the change. Repeat or broaden passing checks only when new evidence warrants it.

Report the cause, correction, verification, and material gaps. Do not claim recurrence is prevented without effective regression protection.

Keep incident details in tests. Propose durable guidance only for repeated failures or reusable constraints. Edit guidance when user authorization covers it; do not request the same approval again.
