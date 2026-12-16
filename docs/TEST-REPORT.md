# Crodyto Chats 2.0 — Testing / audit report

**Build type:** source ZIP / developer preview. Testing performed in the authoring environment, not on a production Firebase project.

## Passed checks

- **45/45** tests using built-in Node test runner (`npm test`). Validation, XSS escaping, usernames, OTP digest helpers, file types/sizes, read-only rule defaults, manifest icon pixel dimensions, native config and `node --check` on JavaScript modules.
- **Chromium UI demo smoke test:** desktop viewport 1280×850 and mobile layout. Loaded demo with realistic sample data. Verified friend search/request/accept, creating a group, opening a conversation, sending text, HTML escaping on hostile message input, emoji reaction, text edit, settings theme, blocked-list modal, profile change, sign-out and sample OTP login `123456`. No page error after fixing an earlier demo notification issue.
- **Basic ZIP integrity:** tested after final archive creation.
- UI preview screenshots are at `docs/desktop-preview.png` and `docs/mobile-preview.png`.

**Scope note:** Browser testing used a temporary local bundling harness for the app's UI, demo service and styles, not a real `vite build` artifact. The included optional script `tools/browser_preview.py` reproduces this approach where Python Playwright + Chromium are installed.

## Not tested / blocked in this environment

| Area | State / blocker |
|---|---|
| `npm install`, npm audit | npm registry not reachable from this authoring environment; the user's machine/GitHub CI must install and audit |
| `npm run build` (Vite production compilation) | Not completed without dependencies; automatic CI workflow provided |
| Real Firebase phone/email login | Needs active Firebase project, deployed Functions and Resend Email API secrets; no real account testing performed |
| Real Firebase data integration | Needs deployed rules, credentials, running authenticated accounts; **not verified** |
| Firestore/RTDB/Storage authorization emulator tests | Not performed; static structure tests cannot prove runtime behavior |
| Image/video/audio uploads to Storage | Client and backend implementation present but real remote tests pending |
| Cross-network WebRTC calls | STUN-only beta; no real 2-device test or TURN |
| Browser push | Requires VAPID + HTTPS + browser permission; not tested live |
| Native Android APK | Not built/signed/tested |
| iOS app | Not built/signed/tested (requires Mac/Xcode) |
| Accessibility, privacy, load and security penetration tests | Not completed |

## Commands to run after extracting ZIP

```powershell
npm install
npm test
npm run build
npm audit --audit-level=high
npm install --prefix functions
npm audit --prefix functions --audit-level=high
npm run dev
```

If `npm audit` flags high vulnerabilities, inspect exact dependencies, choose compatible upgrades and rerun **test + build + browser checks** before shipping. Do not blindly run `npm audit fix --force`.

## Browser smoke test (optional)

With Python Playwright, Chromium installed, and the project extracted:

```powershell
pip install playwright
python -m playwright install chromium
python tools/browser_preview.py
```

Requires a working Python/Playwright environment and a browser. This optional smoke test does **not** test cloud/real-time integration.

## Honest acceptance criteria

A production launch should be considered **blocked** until: clean dependency audit and production build, successful Functions deployment, real email OTP receipt, real two-account chat/media tests, emulator-based security rules tests, actual Android/iOS tests, email deliverability checks, reliable TURN deployment if offering calls, and privacy/moderation processes.

## 2026-12-16 email OTP regression coverage

Added 10 backend OTP/error-handling tests using mocked Firebase Cloud Functions, Realtime Database, Authentication, and Resend Email API (no secret values or real email sent). Covers missing secrets, valid send, wrong code, successful sign-in, replay prevention, Resend Email API failure cleanup, RTDB failure, invalid Resend Email API configuration, failed-precondition client messaging, URL connectivity classification, expired code and lockout. All checks are local/mock; live Resend Email API/Secret Manager deploy remains unverified without access.
