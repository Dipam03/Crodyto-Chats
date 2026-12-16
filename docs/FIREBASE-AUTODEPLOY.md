# Firebase backend: secure GitHub Actions deploy

**Target project:** `crodytolaunchingsoon` (region `asia-southeast1`). **Website remains** https://dipam03.github.io/Crodyto-Chats/.

This project is deployed as two **separate components**: GitHub Pages hosts the website, while Firebase Cloud Functions power chat, friends, groups, status and calls. Vercel cannot replace this backend.

## One-time access required

This GitHub repository cannot deploy Firebase without credentials that belong to your Google/Firebase project. **Never paste a Firebase service-account private key into ChatGPT or commit it to the repository.**

**Preferred security:** Configure Google Cloud Workload Identity Federation for GitHub Actions with GitHub repository `Dipam03/Crodyto-Chats` and a dedicated minimum-privilege deployment service account. Save the WIF provider resource name as an Actions secret `FIREBASE_WIF_PROVIDER` and that service account's email as `FIREBASE_WIF_SERVICE_ACCOUNT`. Use the Google Cloud IAM documentation for role design.

**Alternative setup:** On the correct Firebase project, go to Project settings → Service accounts; use a *dedicated deployment service account with necessary permissions*, not a personal Google login or a publicly committed key. Save the **entire JSON** as the repository Actions secret named `FIREBASE_SERVICE_ACCOUNT_CRODYTOLAUNCHINGSOON` at https://github.com/Dipam03/Crodyto-Chats/settings/secrets/actions. Limit and rotate access; a long-lived JSON key is less secure than WIF.

Cloud Functions 2nd gen requires Firebase Blaze billing and the appropriate Cloud Functions, Cloud Build, Artifact Registry, Cloud Run, Secret Manager and IAM permissions. If a key is missing or permissions/billing are insufficient, GitHub Actions shows a clear error and does not modify the project.

Once credentials are configured, open https://github.com/Dipam03/Crodyto-Chats/actions/workflows/firebase-core-deploy.yml → **Run workflow** → main. The workflow deploys the 27 named **core Cloud Functions only** to the Firebase project and does NOT deploy Firebase rules, replace any database data or set email OTP secrets.

## Follow-up: privacy and login

1. Export/back up the **existing** Realtime Database, Cloud Storage and Firestore rules from Firebase Console. These may be shared with another app. The new rules must be reviewed for compatibility before deploying.
2. In Firebase Authentication → Sign-in method enable Google or Email Link, and under Authorized domains allow `dipam03.github.io` where supported.
3. Test with two distinct real accounts: sign-in, create profile, friend request, message, media, status (including blocked/unfriended access), voice/video call and reconnect. These **have not been live verified** by the automated browser demo tests.
4. Numeric six-digit email OTP via Resend remains unavailable without both deployed OTP Functions, Firebase secrets (`OTP_SECRET`, `RESEND_API_KEY`, `RESEND_FROM`) and an authorized verified sender domain. The GitHub Pages domain is NOT an email-sending domain. Use Google or Email Link in the meantime.

To deploy from your own Windows VS Code instead, run `firebase login` followed by `powershell -ExecutionPolicy Bypass -File .\tools\deploy-core.ps1`; this script also stops before replacing security rules until you explicitly acknowledge your backup.
