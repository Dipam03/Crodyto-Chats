# Crodyto Chats — Launch Readiness and Release Gates

Updated: 2026-12-17 | Product: Crodyto Chats | Current decision: **NO-GO for unrestricted public launch**.

This is the source-of-truth release checklist. Passing a demo UI test or deploying GitHub Pages **does not** prove the production Firebase backend is configured. Never report the app as fully tested based only on frontend CI.

## Launch chart

| Area | Code / automated evidence | Live proof | Public release gate |
|---|---|---|---|
| Vite build, unit tests, dependency audit | GitHub Action: `Quality checks` | Published Pages is separately checked | Must be green |
| Mobile / desktop / Status Activity | Demo Chromium on 320px–desktop, swipe, status comments | Physical Android/iPhone not tested | Accessibility and real-device pass |
| Firebase login / verified signup | Production login screen smoke; local Auth emulator E2E | Real authorized domain/providers not verified | Two real accounts can sign in and re-authenticate |
| Find friend / request / withdraw / accept | RTDB Rules Emulator; local three-account Firebase E2E | Actual deployed RTDB rules not confirmed | Real two-user acceptance and retry pass |
| Direct/group/memo chat | Browser demo + local emulator E2E | Two physical devices/production network not verified | Bidirectional messages, offline recovery, no missing inbox |
| Status/privacy/views/likes/replies | Browser demo + local emulator E2E | Actual live permissions not verified | Viewer isolation, blocks/unfriends, expiry tested |
| Media upload | Compressed small RTDB media in demo/browser | Storage/video CDN not provisioned | Check 245 KB limit; don't promise unlimited media |
| Audio/video calls | WebRTC signaling + call-state tests | No cross-NAT/cellular real-device TURN verification | Either ship clearly labeled beta, or require reliable TURN |
| Background push / notification reply | **Not implemented reliably** | No native FCM sender/receiver E2E | Do not advertise background push or inline reply |
| Firebase RTDB Security Rules | Default-deny + emulator authorization regression | Not known whether current live rules match repo | Backup, compare, publish and validate production rules |
| App Check / abuse controls | No enforced App Check, limited rate controls | Not tested against scripted abusive clients | App Check, quota monitoring and abuse review |
| Encryption and privacy | HTTPS / Firebase Auth, no E2EE | Legal notices, retention, deletion workflow incomplete | No E2EE claim; publish reviewed privacy, deletion and retention processes |
| Android | CI debug APK, Capacitor wrapper | Physical testing and release signing pending | Signed AAB, package ID, permissions, crash and device test |
| iOS | Source wrapper only | No Xcode build or store tests | Not an iOS launch |
| Support / reporting | In-app report submission | Admin review/escalation process missing | Working review process and support contact |

### CI test sources

- [Quality checks](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/quality.yml): Node unit tests, production build, package audit.
- [Realtime Database security emulator](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/rtdb-security.yml): denied anonymous/stranger access, friendship acceptance, messaging, status privacy, signaling.
- [Real browser UI smoke tests](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/browser-smoke.yml): demo desktop/mobile, media, requests, Status Activity.
- [Real Firebase Auth + RTDB emulator E2E](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/live-firebase-emulator-e2e.yml): three signed-in *local* Firebase accounts, send/accept, messages, status privacy. **Never production.**
- [GitHub Pages deployment](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/pages.yml) and [Production website availability](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/production-website-smoke.yml): public assets and demo checks, **not** production backend proof.
- [Android debug APK](https://github.com/Dipam03/Crodyto-Chats/actions/workflows/android-apk.yml): internal-testing debug build, **not** Play Store-ready release.

## Rollout stages (do not confuse them)

**Stage 1: local engineering checks** — Node, browser demo, rules emulator and real client emulator E2E all green. Safe to call this a *tested developer preview*.

**Stage 2: limited, invited beta** — Requires a secured, approved backup and actual production RTDB rules; Auth/email verification on published domain; actual two-account RTDB messaging, requests, status, block/withdraw, reconnection; an explicit user-facing limitation notice for calling, 245 KB media, and missing background push; error reporting and support workflow. Do not enable a public signup campaign until these pass.

**Stage 3: public launch** — Stage 2 plus measured availability/load/abuse checks, App Check enforcement for supported clients, backend risk controls, TURN / background notification delivery where advertised, legally reviewed privacy/retention/deletion policy, user-data deletion tools, moderation escalation, repeatable production rollbacks, and physically tested release-signed Android builds. iOS requires separate validation.

## Production evidence still missing (critical)

1. **Deployed Firebase database rules:** GitHub Pages cannot change Firebase RTDB rules. Repo `database.rules.json` is a proposed policy only. Verify live config against it with an authorized project owner, review shared database use and take a backup before applying.
2. **Production two-account integration:** No service-account credentials or owned real test accounts have been supplied to this test environment. Local emulators simulate permission/auth behavior; they do not validate live Firebase provider setup or live rules.
3. **Real-device calls and notifications:** STUN-only WebRTC will fail on some networks; killed-app push and quick replies are not fully implemented. Do not claim WhatsApp/LINE-level reliability.
4. **Operational safety:** No automatic privacy deletion/export, trusted admin moderation, App Check enforcement, production load/latency telemetry or verified incident response. Must be addressed before public release.

## Safe production verification, not a data reset

Verify with two newly-created test accounts, without editing existing user data: sign in, send/withdraw/resend/accept, check both friend lists, exchange messages, create a private status and verify only permitted viewers, like/reply, block and verify access disappears, test logout/reconnect, test an actual mobile device and multiple networks. Keep a written backup of the current RTDB rules and user data before any authorization changes.

**Do not copy a Firebase service-account JSON or TURN secret into GitHub code or chat.** Firebase Web API keys/project IDs are public identifiers, not admin credentials. The source repo intentionally does not assume Cloud Functions, paid Storage or a working FCM sender.

## Go / no-go accountability

A CI green badge proves only the named check. The public-launch flag remains **NO-GO** until the live blockers above have explicit test evidence. A working frontend is still valuable and can be shown as an alpha preview, but not advertised as a security-audited, end-to-end-encrypted or always-online chat platform.
