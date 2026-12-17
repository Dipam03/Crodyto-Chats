# Crodyto Chats — Firebase Realtime Database Edition

**Database:** Firebase Realtime Database (RTDB). **Authentication:** Firebase Auth. **No MongoDB Atlas.** The live app imports `src/services/realtime.js`. The old Firestore implementation remains in `src/services/firebase.js` as a read-only code reference and is **not** used by the live application.

Production website: https://dipam03.github.io/Crodyto-Chats/

**Release decision (2026-12-17): Internal engineering preview / public launch NO-GO until the production backend and device checks pass.** See [Launch Readiness Chart](docs/LAUNCH-READINESS.md), [Current Test Status](docs/TEST-STATUS.md), and [Security Limitations](docs/SECURITY.md). A green GitHub Pages or demo browser workflow does not certify live Firebase friend acceptance or real calls.

**Live setup:** [Firebase rules publication, signed-in connection check, and two-account verification](docs/LIVE-SITE-SETUP.md). New production health checks verify the published GitHub Pages login and demo flows; they do not substitute for real Firebase account tests.

## IMPORTANT: activate correct RTDB permissions

Publishing the frontend alone cannot make login, chats and status work if your live Realtime Database permissions still have writes denied. `database.rules.json` now contains least-privilege rules for profile, friend requests, chat membership, messages, status and calls. These **have not been applied automatically to your Firebase project**.

To activate the live app, **first export your Realtime Database data and make a full backup of your current live rules** in the [Firebase Console](https://console.firebase.google.com/project/crodytolaunchingsoon/database). Compare the live rules with `database.rules.json`, carefully merge any rules used by other apps, and publish the reviewed rules. Do **not** blindly replace the entire shared database ruleset or use public `".read":true` / `".write":true`.

Firebase project: `crodytolaunchingsoon`. Database URL: `https://crodytolaunchingsoon-default-rtdb.asia-southeast1.firebasedatabase.app`.

## Run locally

```powershell
npm install
npm test
npm run dev
```

Open the Vite URL in your browser. `?demo=1` runs a sample-only preview; without that flag, the app uses Firebase Auth + **Realtime Database**.

## Firebase Auth setup

- Enable Email/Password in Firebase Authentication for existing accounts.
- For new accounts, enable Email Link under Email/Password, and authorize `dipam03.github.io` in Firebase Authentication → Settings → Authorized domains.
- Google popup login works on supported browsers if the Google provider is enabled and the domain is authorized. Native Android WebView Google popup needs a dedicated native auth integration and has **not** been verified.
- Numeric six-digit OTP is not configured and cannot send mail without an email sender backend. The app uses Email Link instead.

## RTDB data layout

Existing RTDB paths are reused: `profiles`, `usernames`, `friends`, `requests`, `blocked`, `userChats`, `members`, `chats`, `messages`, `readReceipts`, `typing`, `presence`, `calls`, `userCalls`, `stories`, `statusViews`. New related paths: `statusPrivacy`, `statusFeeds`, `statusLikes`, `statusComments`, `crodytoMedia`.

The client **does not delete or migrate Firestore data**. Previous records stored only in Firestore will **not automatically appear** in the RTDB app; those records require a separate reviewed export/import migration before they can be used here. Previous RTDB chats remain in place.

The free-plan fallback stores only **small media (245 KB maximum before encoding)** in RTDB. Larger photos are compressed. Full videos, reliable background push, and cross-network WebRTC calling require additional infrastructure or billing; do not assume these features work without device tests. RTDB isn't a production file-storage service.

## Android

The main branch build workflow publishes a **debug APK**, not a Play Store release. New native code only appears after installing the latest APK.

## Release checks

Test with **two real accounts** after publishing *reviewed* RTDB rules:
1. Existing user login, profile and old RTDB chats.
2. New user Email Link verification → password setup → username profile creation.
3. Find user → request → accept → send messages in both directions.
4. Group chat, typing, read receipts, reactions and file attachment below 245 KB.
5. Status privacy (all / close / selected) with one excluded friend.
6. Incoming/outgoing calls, declined and ended calls on different networks, Android system Back and full-screen image/video return.

Automated tests build and validate code, but do not establish that *your live Firebase rules* are deployed or that camera/microphone and push work on two physical devices.

## LINE-inspired Crodyto experience (original UI)

This design references common messenger workflows, but uses **Crodyto** branding and only original Unicode emoji-based stickers (no LINE artwork or logos).

Implemented on the RTDB feature branch:
- New **Home** with profile summary, shortcuts, friends, groups and Status access.
- **Keep Memo**, a private self-chat for notes, photos and short messages.
- Expressive emoji-based **sticker message** tray (24 original choices).
- **Pinned chats**, sorted first in the list (device-local preferences).
- In-conversation **Photos & Videos gallery** showing the latest loaded attachments.
- User-selectable Mint green or Crodyto blue chat theme, plus existing light/dark setting.
- Mobile and desktop layouts, Android Back to chats, and viewer Back to conversation.

**Not yet equivalent to LINE's full product:** paid sticker marketplace, native QR friend discovery, group calls, interactive polls, linked chat notes, multi-device E2EE, reliable background push/calling, mini-apps, international payments and native screen-sharing. These are separate product features requiring data models, services, consent/security review and real-device QA. No completed implementation is claimed for them.

Browser test: `python tools/line_smoke.py` against a running `?demo=1` preview. RTDB emulator tests also verify Keep Memo ownership and sticker access controls.
