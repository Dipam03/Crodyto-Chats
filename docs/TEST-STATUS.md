# Crodyto Chats — current test status (2026-12-17)

**The public-launch decision is NO-GO until live Firebase, physical-device, privacy and operations gates are met.** See [Launch Readiness](LAUNCH-READINESS.md).

The active app imports `src/services/realtime.js`: Firebase Auth + Firebase **Realtime Database** (RTDB). The old Firestore and Cloud Functions files are not the active backend.

| Test | Tool / evidence | Scope |
|---|---|---|
| Unit, build, dependency audit | `Quality checks` GitHub Action | Production bundle and local tests |
| Desktop/mobile layout & Status Activity | `Real browser UI smoke tests` | Demo data, real Chromium |
| Security/privacy authorization | `Realtime Database security emulator` | Actual RTDB emulator rules, no production credentials |
| Three-account Auth + direct message + Status | `Real Firebase two-account E2E (Auth + RTDB emulators)` | Full Firebase client + local Auth/RTDB emulators |
| Deployed website availability | `Production website availability` | Public static hosting, auth screen, demo |
| Native Android | `Build installable Crodyto Chats Android APK` | Debug APK only, no device/Play Store validation |

Real production Auth provider settings, RTDB rules publication, two-account messaging/status, FCM background push, mobile device compatibility, TURN relay calls, App Check, moderation, user-data deletion and release signing **remain unverified/incomplete**. Do not conflate a green local CI test with proof of launch readiness.

Links to every current workflow and an actionable release chart: [Launch Readiness](LAUNCH-READINESS.md).
