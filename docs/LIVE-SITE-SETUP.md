# Activate Crodyto Chats on the real Firebase database

Live app: https://dipam03.github.io/Crodyto-Chats/

Firebase project: `crodytolaunchingsoon`  
Database instance: `crodytolaunchingsoon-default-rtdb` in Asia Southeast 1

## What the website can and cannot deploy

GitHub Pages publishes the frontend and the Android workflow publishes a debug APK.
**Neither action publishes Firebase Realtime Database rules.**
The live app uses **Firebase Authentication + Firebase Realtime Database**, not Firestore or MongoDB.

## 1. Back up before applying security rules

1. In [Firebase Console](https://console.firebase.google.com/project/crodytolaunchingsoon/database), choose **Realtime Database**, verify the correct database instance, and use **Data → Export JSON**. Save this backup privately.
2. In the **Rules** tab, copy all currently published JSON rules to a local backup.
3. Compare the published rules with this repository's [database.rules.json](../database.rules.json). **Preserve rules required by other apps using this same database**. Do not paste a completely new ruleset into a shared database unless you have reviewed every path.
4. Never set the database root to `".read": true` or `".write": true`.

## 2. Publish the reviewed rules

Choose **one** approach:

- Firebase Console → Realtime Database → **Rules** → merge the reviewed Crodyto paths into the live rules → **Publish**.
- If this is a dedicated Crodyto database with no additional rules you need to preserve, from the repository root in a terminal (after making the backups):

  ```powershell
  npm install
  npx firebase-tools login
  npx firebase-tools deploy --only database --project crodytolaunchingsoon
  ```

**Important:** The CLI command overwrites the published RTDB rules with `database.rules.json`. Use it only after a complete manual review and with the correct database target. It does not delete your existing messages or accounts, but incorrect rules can block applications.

## 3. Test the signed-in website

1. Sign into the live website with your own account.
2. Open **Settings → Test Firebase connection**. Check that My profile, My chat list, My friends, Friend requests and Database writes all say OK.
3. With **two real authenticated accounts**, send and accept a friend request and exchange messages in both directions.
4. If a diagnostic fails, open Firebase Console → Realtime Database → Rules, check the **published** rules, and repeat the test.
5. If the app is installed as a PWA or Android APK, reload it or install the latest APK to load new frontend code.

The GitHub workflow **Production website availability** tests that the published page loads and that the *demo-only* friend request flow works on phones and desktops. It cannot verify real-account write permissions because it has no private Firebase credentials. **Only the signed-in connection test and real two-user test can confirm production permissions.**

## 4. Auth provider checklist

In Firebase Authentication → Sign-in method: ensure Email/Password is enabled for password login. Enable Email Link if registration and email-link login are desired; enable Google only if you plan to use it. Add `dipam03.github.io` to **Authentication → Settings → Authorized domains**.

The current free-plan edition does not configure 6-digit email OTP, full native background calling, or unrestricted image/video storage. Those features require additional infrastructure rather than a GitHub Pages change.
