# Crodyto Chats — Firebase live backend setup

## What is already configured

- Project: `crodytolaunchingsoon`
- Auth domain: `crodytolaunchingsoon.firebaseapp.com`
- Realtime Database: `https://crodytolaunchingsoon-default-rtdb.asia-southeast1.firebasedatabase.app`
- Storage bucket: `crodytolaunchingsoon.firebasestorage.app`
- Cloud Functions deploy region: `asia-southeast1`
- Client Firebase web config is in `src/services/firebase.js`.

The web config alone **does not** provide numeric-email-OTP service. Real OTP is implemented by Firebase Functions + Resend Email API + Firebase custom auth tokens. You must deploy and configure those pieces yourself. The demo mode `?demo=1` does not use Firebase.

## 1. Check Firebase Console

Visit https://console.firebase.google.com/ and select **crodytolaunchingsoon**.

- **Authentication:** set up Firebase Authentication for the project. Users are created by the Admin SDK with verified email after custom OTP. **Email/Password provider is not required** for this passwordless custom-token flow.
- **Realtime Database:** your existing database should be active. **Back up its data and current rules** before installing the new rules: Crodyto's rule files target the entire database and could disrupt an unrelated existing app using the same project.
- **Firestore:** create the default database if missing. The Admin SDK will store chat-membership mirrors there for Cloud Storage authorization; it does **not** store chat messages.
- **Storage:** enable Cloud Storage and check bucket name and billing. The bucket is used for images, videos, audio and avatars.
- **Functions:** check Blaze billing eligibility. Functions, Storage and SMS/email delivery can incur costs.
- **Cloud Messaging** (optional): get your web push VAPID public key under Cloud Messaging → Web configuration.
- **App Check** (recommended for production): register the web app with reCAPTCHA (v3 for this source). Enforce only after a two-account production-style test.

## 2. Install Firebase CLI and login (VS Code PowerShell)

```powershell
npm install
npm install --prefix functions
npm install --global firebase-tools
firebase login
firebase use crodytolaunchingsoon
```

> If `firebase` is not recognized, close/reopen VS Code terminal or use `npx firebase-tools` instead of `firebase`.

**Important:** `.firebaserc` is already configured to deploy to `crodytolaunchingsoon`. Be absolutely sure this is the intended destination before making changes. Do not deploy to production until you have exported the old rules and data.

## 3. Create the 3 private secrets for Functions

```powershell
firebase functions:secrets:set OTP_SECRET
firebase functions:secrets:set RESEND_API_KEY
firebase functions:secrets:set RESEND_FROM
```

When prompted, provide:

- `OTP_SECRET`: long cryptographically random string; generate using PowerShell e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and paste output into the **secret prompt**, not into source files.
- `RESEND_API_KEY`: a **Send emails** API key from https://resend.com/api-keys. Enter it only in the Firebase secret prompt.
- `RESEND_FROM`: a sender identity on a **verified** domain, such as `Crodyto Chats <noreply@crodyto.in>` (only after verifying that domain).

**Resend setup:** Create a Resend account and verify a domain you own in https://resend.com/domains. Add the exact DNS records Resend gives you, including SPF/DKIM, and check that verification is complete. The onboarding sender can only be used for limited test sending, not arbitrary production recipients. No SMTP credentials or Gmail app password are needed. Never commit the Resend API key or `OTP_SECRET` to GitHub.

The backend: sends 6-digit codes, expires them after 5 minutes, limits repeated requests, permits 5 guesses per code, hashes codes with HMAC, marks a successful code as used, and returns a Firebase custom sign-in token. App Check and spam monitoring should supplement these controls; they are **not** proof against all abuse.

## 4. Deploy Cloud Functions (only)

```powershell
firebase deploy --only functions
```

After deployment, verify `requestOtp` and `verifyOtp` are listed under Functions in Firebase Console. Check Firebase Functions logs if email cannot be delivered. Cloud Functions often require Blaze billing and enabled Google Cloud APIs.

## 5. Deploy database, storage and Firestore rules — CAREFULLY

**Do not skip this precaution:** The existing `crodytolaunchingsoon` Firebase project may contain other app data. These are restrictive replacement rules. Before changing them, copy your existing Database, Firestore and Storage rule text to dated local backup files, and export/backup important database records. Take note of authorized users on the old app.

Deploy **one service at a time** after review:

```powershell
firebase deploy --only database
firebase deploy --only firestore:rules
firebase deploy --only storage
```

The intent: frontend reads only authorized private nodes from **Realtime Database**. Authentication, sending messages, friend requests, groups, blocks, call signaling and read receipts are validated through Cloud Functions with Admin SDK. Storage rules look up Firestore `chatMembers/{chatId}` docs written by Admin SDK, so your Firestore database and rules need to be active **before media sharing works**.

**Before going public**, run Firebase Emulator Suite security-rules tests against read/write edge cases and test member removal, block, friend accept, group leave and old image links. The included 35 basic Node tests **are not** full emulator tests and cannot certify real Firebase data security.

## 6. Optional: App Check, web push and notification links

Copy `.env.example` to `.env` in the project root; set only public browser values:

```env
VITE_RECAPTCHA_SITE_KEY=YOUR_PUBLIC_RECAPTCHA_SITE_KEY
VITE_FCM_VAPID_KEY=YOUR_PUBLIC_FCM_VAPID_KEY
VITE_ANDROID_APK_URL=
```

Enable App Check in Firebase Console first; configure allowed sites, including localhost for development if appropriate. When ready, turn on enforcement for HTTPS callable functions by setting the **backend** environment variable `ENFORCE_APP_CHECK=true` for Functions deployment (not a browser variable). Read https://firebase.google.com/docs/app-check/cloud-functions before enforcement. **Do not enable enforcement until App Check works in the actual deployed site**, or legitimate users will be locked out.

Optionally configure backend `PUBLIC_APP_URL=https://your-https-site.example/` so push notifications open your web app. The web push worker runs under the app's public path; HTTPS and browser notification permission are required. Native Android/iOS push needs separate integration; this bundle only implements opt-in web push.

## 7. Two-account live smoke checklist

1. Open non-demo `/` in two browsers or two profiles; request OTP using two **different** email accounts.
2. Check actual email receipt, expiry, wrong-code limit and account creation; never use `123456` as a real code.
3. Register two unique usernames, send/accept a friend request, and send text/emoji.
4. Upload JPEG/PNG, MP4/WebM and supported audio under 25MB; ensure recipients can play them.
5. Check unauthorized third user **cannot** read a private chat or media object under rules.
6. Check edit/delete/reaction/read/typing/presence, block/remove friend, group member removal, group leave, and reconnect behavior.
7. Grant push permission on an HTTPS browser with VAPID configured and test notifications.
8. Check WebRTC call between two networks; a dedicated TURN relay will usually be required for consistent calls.

## Operational safety

- Schedule backups and monitor Functions/RTDB/Storage usage, authentication abuse and Resend delivery complaints.
- `reports` contains user-submitted complaints, but this bundle has no moderation dashboard. Establish a private admin-only workflow.
- Email addresses, usernames, messages and uploaded files are personal data; publish an appropriate privacy policy and retention process before a public launch.

## 8. Check the live OTP endpoint without sending an email

Run `npm run diagnose:otp` after installing Node dependencies. This calls `requestOtp` with an intentionally invalid email (so no OTP is sent) and checks whether Firebase Cloud Functions responds with the expected validation error. It cannot verify Resend itself, the Firebase runtime secrets, or real inbox delivery. The GitHub **Quality checks** workflow also runs this as a non-blocking diagnostic.

A deployed frontend does **not** deploy this function. To activate passwordless email OTP, configure `OTP_SECRET`, `RESEND_API_KEY` and `RESEND_FROM` in **Firebase Secret Manager** using the commands above, then run:

```powershell
firebase deploy --only functions:requestOtp,functions:verifyOtp --project crodytolaunchingsoon
firebase functions:log --only requestOtp --project crodytolaunchingsoon
```

Use a **verified Resend sender domain**. A Resend integration connected to ChatGPT or your browser does not automatically configure Firebase Functions secrets. If Firebase backend deployment is not accessible through this chat, run these commands locally while authenticated to your own Firebase project. Do not paste API keys into the chat or repository.
