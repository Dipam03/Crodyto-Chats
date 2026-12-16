# Crodyto Chats — Spark / Firestore Edition

**Domain-free messaging that uses the same Firebase project and collections as the original [Crodyto Vercel app](https://crodyto-chats.vercel.app/).** This release removes the requirement for Firebase Cloud Functions from the default web app. The website remains at https://dipam03.github.io/Crodyto-Chats/.

## What changed

- **Sign in:** Email + password (existing accounts), new password registration, password reset. Optional Google and Firebase Email Link sign-in. **No 6-digit email OTP** unless a separately configured OTP service is added later.
- **Data:** Directly uses Firebase **Cloud Firestore** instead of the newer Cloud Functions + Realtime Database service. Existing documents at `users/{uid}`, `chatRooms/{id}`, `chatRooms/{id}/messages/{id}` are recognized, so old profiles, direct chats, group chats and text messages are not intentionally migrated or overwritten.
- **Friends/status/calls:** New Firestore collections for friend requests, user blocks, status/stories, media, and WebRTC call signaling. These require matching Firestore rules.
- **Media:** On Spark, Firebase Cloud Storage cannot be used. New small media attachments are stored in restricted Firestore documents (440 KiB source-file cap; photos auto-compressed). **Normal large videos, high-quality media and full voice-note delivery are not supported on this free-plan fallback.** A paid/third-party object storage service is required for larger files.
- **Notifications:** Browser-local notifications when the site is open and permission granted; **not background push**. WebRTC uses STUN unless you configure an external TURN relay, so cross-network calls are not guaranteed.

**Important:** This is not an end-to-end encrypted messenger. Automated local/demo tests pass but live two-account Firebase integration, real calls, media delivery, and production rules have **not** been verified against your project. Do not market it as production-ready until tested.

## Start locally (Windows / VS Code)

Install **Node.js 22 LTS**, extract the project to a new folder, then run:

```powershell
npm install
npm test
npm run dev
```

Open the local URL printed by Vite. Use `?demo=1` for an offline sample-data preview, or normal `/` for the real Firestore app. The HTML/CSS and live service use the same UI.

## Mandatory one-time Firebase setup

Read **[Spark Free Plan Setup](docs/FIREBASE-SPARK-SETUP.md)**. In the Firebase Console for project `crodytolaunchingsoon`:

1. Authentication → Sign-in method → enable **Email/Password**. Existing passwords from the old app are preserved because this is the same Auth project.
2. Verify that Firestore database is initialized and old collections still exist.
3. **Back up and review your current Firestore Security Rules.** The proposed `firestore.rules` is intended for the new app but replaces the project's entire ruleset if published. Merge with rules for any other apps using this project.
4. Only after review, publish rules in Firebase Console → Firestore Database → Rules (or deploy `firestore.rules` from your authenticated local CLI after backup).
5. Test with two real accounts and verify chat access, friend requests, status privacy, media, audio/video call permissions and blocked-user behavior.

**No need to run `tools/deploy-core.ps1` or upgrade to Blaze** for the basic Firestore-based app. GitHub Pages hosting does not require Vercel. Do not deploy the old `functions/` or `database.rules.json` for this edition.

## Features and known limits

| Feature | Implementation | Real-world validation |
|---|---|---|
| Existing email/password users | Firebase Auth | Requires provider enabled; two-account test pending |
| Friends, old direct chats, group conversations | Firestore `chatRooms`, new `friendRequests` | Local model tests; backend test pending |
| Text, emoji, reactions, edit/delete/read status | Firestore messages | Local model tests; backend test pending |
| Text/photo Status (24h display), viewers | Firestore statuses and views | Requires security rules; old expired status docs can persist until cleaned |
| Audio/video calling | WebRTC + Firestore signaling | Browser permission / TURN network testing pending |
| Small images, short audio/video | Firestore restricted media docs | 440 KiB limit, not a full storage service |
| PWA and responsive layout | Vite + manifest/service worker | CI desktop/mobile demo smoke test |

## Key files

- `src/services/firebase.js`: Firestore-only client service (no Cloud Functions calls).
- `src/services/firestore-model.js`: conversion for original Firestore users/chats/messages.
- `firestore.rules`: restrictive proposed rules. **Do not blindly overwrite your existing project rules.**
- `docs/FIREBASE-SPARK-SETUP.md`: exact setup and risks.
- `test/firestore-spark.test.js`: migration regression tests.
- `functions/`, `database.rules.json`, `storage.rules`: **legacy optional server backend**; not used by this release's frontend, do not deploy on Spark.

**No new domain is used or requested.**
