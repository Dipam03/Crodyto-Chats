# Crodyto Chats on the Spark free plan — actual setup

Website: **https://dipam03.github.io/Crodyto-Chats/**

Firebase project: **`crodytolaunchingsoon`**. This is the same account/project as the original `crodyto-chats.vercel.app` app. No new domain, Blaze billing, Firebase Cloud Functions, Resend sender, private API key, or additional Firebase project is required for *basic text messaging*.

## 1. Keep the original Firebase accounts and data

Open https://console.firebase.google.com/project/crodytolaunchingsoon/authentication/providers and make sure **Email/Password** is enabled. The app now uses Firebase's native `signInWithEmailAndPassword` and will recognize existing email-password accounts from the earlier Vercel app.

Open https://console.firebase.google.com/project/crodytolaunchingsoon/firestore/databases/-default-/data and verify `users` and `chatRooms` still exist. The new UI reads existing `users/{uid}` and `chatRooms/{id}/messages/{msgId}` directly. It does not copy or delete existing data.

## 2. Security rules — do NOT skip

**WARNING: Publishing `firestore.rules` will replace the rules for the entire Firestore database.** Your old Vercel app or other Crodyto products sharing the project may depend on different permissions.

1. In Firebase Console → Firestore Database → Rules, **copy the current full rules file to a safe location** before editing.
2. Compare the existing rules to `firestore.rules` in this repository. Merge rules for other collections and old app call paths instead of blindly replacing the entire file.
3. Publish the reviewed result in Firebase Console. No Firebase CLI or Blaze plan is needed for this manual Firestore Rules publication.
4. If the app shows `Missing or insufficient permissions`, it means the Firestore rules have not been installed/merged or your account cannot access the requested document. **Do not change rules to `allow read, write: if true`.**

The new rules restrict reading chat messages to `chatRooms/{chatId}.participants`, protect user profiles by Auth UID, limit story visibility to the owner's `visibleTo` list, and scope calls and media to their parent chat. Review them with a Firebase Rules emulator before production: not all rule paths have been live tested.

### Fixing `Missing or insufficient permissions`

The GitHub website and Firebase Rules are deployed separately. **Pushing source code does not update the live Firebase rules.** In Settings → **Check Firebase permissions**, the signed-in app now shows exactly which Firestore collection reads pass or fail.

The rules in this repository fix two client-side causes of this error: the app no longer reads another user's private block list, and a missing friend-request document returns 'not found' rather than an access-denied error. Existing requests stay private; the rules reject new requests if either person has blocked the other. These fixes require the reviewed rules to be published in Firebase Console.

**Do not blindly run `firebase deploy --only firestore:rules`** while the same Firestore project serves the old Vercel app or other Crodyto products: the deployed rules overwrite the existing rules for the database. Back up existing rules, merge carefully, and publish the combined rules in Console. Never temporarily change Firestore rules to `allow read, write: if true`.

## 3. Login

Normal app `/`: sign in with the **same email and password** as in the old Vercel version. For new users, select **Create an account**. For forgotten passwords use the reset link. You can also enable Google and Email Link in Authentication → Sign-in method and add `dipam03.github.io` under Authentication → Settings → Authorized domains.

The old six-digit numeric OTP button has been removed from the real sign-in screen because the OTP Cloud Function is not deployed and requires Blaze. The `?demo=1` sample mode still uses a fake code **123456** and must never be confused with real authentication.

## 4. What works free and what doesn't

- **Firestore:** profile, username search, direct/group text chat, notifications while the website is open, friend requests, status updates and WebRTC signaling through Firestore. Subject to Firestore free-tier quotas and security rules.
- **Small media:** images are compressed and saved as restricted documents, up to approximately **440 KiB raw** each; tiny audio or video clips may fit, but full-size 25 MB uploads **do not work** on Spark. Because media is in Firestore, frequent usage can be costly in quota terms. Upgrade to an object storage provider for real production media.
- **Calling:** WebRTC does not inherently require Blaze, but STUN-only calls can fail across NAT and mobile carriers; reliable calls require a TURN relay. Accept camera/mic permissions on both devices and use HTTPS.
- **Push:** persistent/background push notification delivery needs a separate trusted sender/backend. The current free version only offers browser notifications while the app is running.
- **Expired Status:** the UI hides statuses older than 24 hours, but old Firestore documents are not automatically deleted by a server-side worker on Spark.

Source: https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024 — Cloud Storage now requires Blaze, including existing default buckets.

## 5. Exact test checklist (two accounts, different devices)

- Sign in with an old account and confirm previous chats and usernames display.
- Register another account, make a profile, find their `@username`, send and accept a friend request.
- Send messages both directions and check Firestore timestamp/read receipt.
- Create a group, add members, send a group message, then leave.
- Post a text Status; verify only listed friends can read it and a stranger is denied.
- Send a small photo and confirm recipient opens it. Try a large video and verify the app warns instead of pretending it was sent.
- Try audio/video calls on two devices; test call decline, answering, hangup and camera/mic controls.
- Block/unblock a test user; verify expected privacy and messaging behavior. Try with a signed-out browser to confirm access denied.

**Deployment status:** The Github Pages site can be built and published without Firebase credentials. Firebase Auth providers and Firestore rules must be configured in the user's own Firebase Console. No credential to the user's Firebase project is available in this chat; production Firestore rules have not been published automatically.
