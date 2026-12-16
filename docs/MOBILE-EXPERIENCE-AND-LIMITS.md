# Crodyto Chats mobile experience (Spark-compatible)

## Working in this version

- **Calls:** Cloud Firestore tracks a direct call's `ringing`, `answered`, and `ended` states. When either participant ends the call, the other party receives the end state while the app is running and their WebRTC session is cleaned up. An incoming call now appears as a small, non-blocking banner; chat navigation and message composing remain available before answering. Both users must have the app active for call signaling.
- **Cached conversations:** Cloud Firestore has persistent IndexedDB cache enabled, so previously accessed messages and chat lists can display more promptly across launches. It does not eliminate the need for network authentication or fresh synchronization. On shared devices, sign out and use Android's **Clear storage** if you must remove local cache. This is **not end-to-end encryption**.
- **Photo viewing and Back:** Tap a photo to open an overlay, use Android's system Back, browser Back, Esc, or Close to return to the prior chat/status view. Video and audio players work in their message bubbles.
- **Save received media:** The Download/Save actions use `@capgo/capacitor-file-sharer` to save to Android public Pictures, Movies and Music collections or browser Downloads. Files must first be available in the user's authorized Firestore view. Because Spark Firestore documents are limited, uploads remain capped at about 440 KB. Large video uploads need another compliant storage system.
- **Find people:** Mutual friends are suggested only when those friends **explicitly turn on discovery** and publish connections. This preserves private contact lists. Toggle this in Settings. Old accounts and old chats are not migrated or deleted.
- **Registration:** New accounts use a Firebase Authentication **email verification link** before Firebase creates the user and before password/profile setup. This is not a 6-digit numeric OTP. Enable Email Link and Email/Password providers in Firebase Authentication, and authorize `dipam03.github.io` as a domain. Do not need a paid Cloud Function or purchased domain.

## Not implemented: background push / inline reply / killed-app calling

**When the APK is closed or killed, this Spark-only webview does not continuously run Firestore listeners.** Browser alerts while the app is open are not Android system FCM push. For WhatsApp-style killed-app incoming calls, notifications and **Reply in notification**:

1. Configure Android Firebase Messaging with a valid **`google-services.json` for Android package `in.crodyto.chats`** and add a native notification integration.
2. Host **trusted server-side FCM sending** (e.g. an authenticated, securely hosted messaging service). Never embed FCM server credentials in the APK or frontend JavaScript.
3. Implement Android native notification actions using `RemoteInput` + a protected background receiver to authenticate and submit replies; implement call full-screen/heads-up policies, Android notification channels and call foreground services according to Android OS requirements.
4. Test permission prompts, background restrictions, network state, Doze mode and device-specific battery optimization on actual devices.

None of these steps can be replaced by CSS or by putting a service-account key in the public repository. In this repository, GitHub Pages does not host a private push sender and Firestore rules alone cannot send FCM notifications. The app does **not** claim killed-app push or inline replies are ready.

## Android signing

The public release in GitHub Releases is a **debug-signed testing APK**. Device camera/microphone/background behavior has not been verified on two physical Android devices. Before production release, set up a private long-lived signing key, verify Android version compatibility and test two accounts and actual calls. Do not publicly upload the signing key.
