# Crodyto Chats 2.0 — Web + PWA + Capacitor mobile source

**A responsive, Firebase-powered social messenger** built for Crodyto. This ZIP contains complete editable source, backend Cloud Functions, Realtime Database/Storage/Firestore security rules, a working **offline sample-data preview**, browser/PWA UI, native Android/iOS scaffolding commands, and automated checks.

> **Release status: Developer preview / integration candidate. NOT a verified production release.** The sample-data UI has been browser-tested and 45 automated Node checks passed in the provided environment. The real production build, live OTP delivery, Firebase integration, security-rules emulator tests, native Android/iOS binaries and cross-device calls have **not** been verified. See [TEST-REPORT.md](docs/TEST-REPORT.md).

![Desktop UI preview](docs/desktop-preview.png)

**Email OTP error?** See [OTP Troubleshooting](docs/OTP-TROUBLESHOOTING.md) for required server secrets, a read-only endpoint checker, and Cloud Functions logs. A successful GitHub Pages deployment alone cannot send email codes.

## প্রথমে কী করবে / Quick start (Windows PowerShell)

Requires **Node.js 22+**, npm, Chrome/Edge, and a Firebase account if you want real chats.

```powershell
# Extract the ZIP; open the extracted Crodyto-Chats-Pro folder in VS Code
npm install
npm test
npm run build
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

- **Try interface without Firebase:** `http://localhost:5173/?demo=1` — local example data only. The preview OTP is `123456`. This is **not** a real email login and sends no messages to other people.
- **Real app:** `http://localhost:5173/` — requires the deployed Firebase backend, Resend secrets and security rules. The provided config connects to Firebase project **`crodytolaunchingsoon`**.
- `npm test` runs built-in static/validation tests; `npm run build` verifies an actual Vite compilation **on your machine**.

If you have an old Crodyto Chats directory, **extract this ZIP into a new folder**. Do not mix the old `node_modules`, Android Gradle files or dependencies with this release.

## Features in this source

| Feature | Source | Known limits |
|---|---|---|
| Passwordless **numeric email OTP** (6 digits) | Cloud Functions + Resend REST email + Firebase custom-token sign-in | Requires verified Resend sender + Functions (Blaze billing); no built-in Firebase numeric-email-OTP provider |
| Profiles and unique `@username` | Functions + Realtime Database | Username currently cannot be changed after signup |
| Username friend search, requests, accept/decline | Functions | Search requires the exact username |
| Direct chats, group chats (max 30), invite/remove/leave/rename | Firebase Realtime Database | Admin is group creator or transferred when they leave |
| Real-time text, emoji, reactions, 15-minute edit and delete | Firebase Realtime Database | Latest 120 messages are shown per conversation; no pagination yet |
| Share image, video, audio files; voice recordings | Firebase Storage + membership checks | Up to 25 MB per media file; browsers have different codec support |
| Read receipts, typing, online state | Realtime Database | Presence depends on the user's connection and may be delayed |
| Block, unblock, report user | Functions | Reports are stored; moderator dashboard is **not** included |
| Web push notifications | Firebase Cloud Messaging opt-in | Requires VAPID key, supported browser, HTTPS and permission; native push is not configured |
| 1-to-1 voice/video calls | WebRTC + Firebase signaling | **Beta**: STUN only, no TURN/SFU. Connections fail on some networks; no ringing push when offline |
| Mobile, tablet, desktop responsive interface | CSS and vanilla JavaScript | Browser preview tested, not a formal accessibility/device certification |
| Installable Progressive Web App | manifest + service worker | PWA installation is **not** APK installation |
| Android/iOS source build | Capacitor 8 configuration and scripts | Native project not prebuilt, no signed APK/IPA in ZIP |
| Light/dark mode | Browser local preference | Saved on each device |

**Not included:** end-to-end encrypted messaging, moments/stories, payments, QR login, contact import, message search across full history, file/voice transcoding, moderation console, multi-device sync tests, dedicated TURN infrastructure, complete native app-store deployment, production data-retention/privacy compliance. These would require additional engineering and verification.

## Setup overview

1. Read [Firebase setup, secrets and rule-deployment instructions](docs/FIREBASE-SETUP.md). **Back up rules from the existing Firebase project before deploying.**
2. Read [hosting and Android/iOS build guide](docs/HOSTING-AND-APK.md) for GitHub Pages, Firebase Hosting and Capacitor.
3. Review [security review](docs/SECURITY.md), [feature coverage](docs/FEATURES.md) and [testing report](docs/TEST-REPORT.md).
4. Configure `.env` only when needed, using `.env.example` (frontend variables beginning `VITE_` are public, **never** store OTP/Resend secrets there).
5. After deploying backend and rules, test two real accounts, real OTP mail, friend requests, sending images/videos, notifications and calls on separate devices **before** allowing the public to join.

## Repo tree

```text
Crodyto-Chats-Pro/
├── src/                          # SPA, responsive styles, live service, demo service, calls
├── functions/                    # OTP, messaging, social graphs, calls, notifications (Admin SDK)
├── public/                       # PWA manifest, service worker, FCM worker, icons
├── test/                         # 35 Node tests
├── tools/                        # Optional browser UI smoke script
├── docs/                         # Screenshots, setup, security, feature and test reports
├── database.rules.json           # RTDB default-deny rules
├── storage.rules                 # Membership-based files
├── firestore.rules               # Admin-only membership mirror
├── .github/workflows/            # CI checks and GitHub Pages static deploy
├── capacitor.config.json         # Android and iOS native wrapper setup
├── firebase.json                 # Firebase CLI configuration
└── package.json                  # Vite / Firebase / Capacitor dependencies
```

## Useful commands

```powershell
npm install                    # dependencies
npm test                       # 35 Node checks
npm run build                  # Vite production assets -> dist/
npm run dev                    # local dev server
npm audit --audit-level=high   # security audit; review output
npm install --prefix functions # backend dependencies
npx firebase-tools --version   # Firebase CLI
```

Avoid `npm audit fix --force` without checking the changes. Our GitHub CI runs test, build and separate frontend/backend npm audits after each push.

## Firebase configuration

The **public** Firebase web app config is in `src/services/firebase.js` and points to project `crodytolaunchingsoon` / Realtime Database `asia-southeast1`. This is the config previously supplied for Crodyto; it contains **no service-account keys**. Firebase Functions require three private, separate runtime secrets: `OTP_SECRET`, `RESEND_API_KEY`, `RESEND_FROM`.

**Security:** Do not commit Resend API keys, Firebase service account keys, personal verification codes, or downloaded admin JSON into GitHub. Configure DNS SPF/DKIM/DMARC with your email provider before sending production OTPs. Set allowed domains, App Check, limits and billing alerts as appropriate.

**License / ownership:** Project source delivered for your use; no third-party app branding or copyrighted WeChat/WhatsApp assets are included. Validate user-facing business terms, data-processing disclosures and production compliance before launch.

## Domain-free login alternative (2026-12)
Without any owned email-sending domain, use **Google sign-in** or **Firebase Authentication email sign-in link**. Enable Google and/or Email Link under Firebase Console → Authentication → Sign-in method, and add `dipam03.github.io` in Authentication → Settings → Authorized domains. A Firebase-generated email sign-in link is **not** a 6-digit OTP. The numeric-code path requires deployed Cloud Functions, `OTP_SECRET`, `RESEND_API_KEY`, a verified `RESEND_FROM` sender, and billing enabled; otherwise it will show a setup error instead of silently succeeding. Google/email-link sign-in avoids the external Resend sender requirement but chats still require deployed Functions and database rules. No separate website domain is required for GitHub Pages.

**Release status:** These changes are code and mocked-test verified. Real production OTP delivery, Firebase rules on the actual project, two-device calls, media transfer and native APK remain unverified until the live Firebase environment is configured.
