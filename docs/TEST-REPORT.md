# Crodyto Chats — testing and audit evidence

Updated 2026-12-17. This file supersedes the older source-ZIP test report, which described an earlier Firestore/OTP prototype and did not apply to today's Realtime Database application.

## Active verification

- **Unit, build, dependency audits:** [Quality checks](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/quality.yml).
- **Real Chromium, desktop/mobile demo:** [Browser smoke](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/browser-smoke.yml), including login layout, friend request UI, media draft, Status Activity, dark/light theme, responsiveness.
- **RTDB authorization:** [RTDB rules emulator](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/rtdb-security.yml). Tests privacy, denied access, verified acceptance writes, chats, calls and private status rules with arbitrary local auth UIDs.
- **Actual Firebase SDK E2E (new):** [Local Firebase emulator workflow](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/live-firebase-emulator-e2e.yml). Uses separate emulated Firebase Auth users and RTDB clients. Unlike demos, it exercises actual app service calls; unlike production, it has no live credentials.
- **Live website frontend:** [Production website smoke](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/production-website-smoke.yml). Checks published static site/login and demo behavior.

Each workflow's green/red result is authoritative for its own scope, not for all features. Failures must be fixed before calling the matching area tested.

## Not established by CI

1. Production Firebase Auth providers/authorized domains or deployed RTDB rules match.
2. Two **real** accounts accepting requests and exchanging messages over production RTDB.
3. Killed-app push notifications and inline notification replies on Android.
4. Cross-network WebRTC calls with working TURN relays.
5. Physical-device camera/microphone, permission and APK reliability.
6. High-volume load/security audits, App Check, E2EE, reviewed privacy/retention/deletion and moderation.

## Result

Engineering-alpha functionality and emulated tests can be verified by Actions. **Unrestricted public launch remains blocked**. For priority, checklist, tests and staging-to-production rollout, read [Launch Readiness](LAUNCH-READINESS.md).
