# Crodyto Chats — active feature inventory

Updated 2026-12-17. Active backend is **Firebase Auth + Realtime Database** via `src/services/realtime.js`. No MongoDB. Old Firestore and Cloud Functions source files remain unused legacy code.

| Feature | Current state | Limit / evidence |
|---|---|---|
| Email/password and Email Link sign-in | Implemented | Real Firebase provider setup must be checked; no live-account certification |
| Usernames, profiles, friend requests/withdrawal/acceptance | Implemented | Rules emulator and local 3-account E2E tests; production rules not confirmed |
| Direct messages, emoji, stickers, receipts, group chats, personal memo | Implemented | Demo browser + local backend emulator; needs real-device test |
| Photos, clips, audio attachments | Restricted | Small <=245 KB RTDB objects, images auto-compressed |
| Status and audiences | Implemented | Friends/close/selected, 24h, private likes/views/replies; demo + local emulator |
| Status activity swipe-up | Implemented | Owner-only handle below own status; mobile/desktop Chromium |
| Communities, chat notes, polls, albums, export | Implemented | Browser demo tests, limited security tests |
| Audio/video calls | Beta only | WebRTC signaling and STUN; TURN, network and two-device tests missing |
| Browser notifications | Foreground-only | Not reliable native background push |
| Android APK | Debug testing only | Capacitor; device / production signing not verified |
| True end-to-end encryption | **Not implemented** | Do not advertise E2EE |
| App Check, spam controls, account deletion and moderated support | **Not release-ready** | Critical public release work |

The live deploy on GitHub Pages hosts static assets only. Firebase project configuration, rules and background service provisioning require their own administrative access.

For a launch chart and proof-based exit criteria, see [Launch Readiness](LAUNCH-READINESS.md).
