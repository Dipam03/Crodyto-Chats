# Crodyto Chats — Firebase Realtime Database Edition

**Database:** Firebase Realtime Database (RTDB). **Authentication:** Firebase Auth. **No MongoDB Atlas.** The live app imports `src/services/realtime.js`. The old Firestore implementation remains in `src/services/firebase.js` as a read-only code reference and is **not** used by the live application.

Production website: https://dipam03.github.io/Crodyto-Chats/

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
