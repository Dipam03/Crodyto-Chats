# Crodyto Chats — App Check web integration (not enabled yet)

Firebase public Web API keys and project IDs cannot be hidden from the browser. Restricting traffic requires actual Firebase Security Rules and optionally Firebase App Check; neither substitutes for authenticated authorization.

## Deployment prerequisites

1. In the **existing** Firebase project, register the **web** app in App Check and configure reCAPTCHA Enterprise for `dipam03.github.io`. This requires project-owner console access; do not put a private service-account key in the repository.
2. Set the **public** reCAPTCHA Enterprise site key as `VITE_FIREBASE_APPCHECK_SITE_KEY` when building the web frontend. It is a site key, **not** an Admin credential.
3. Check App Check request metrics before enabling enforcement for Realtime Database. Test genuine sign-ins, friend acceptance, status posts and mobile browsers; enforcement can otherwise block legitimate users.
4. Configure a **separate native Android attestation solution** for the APK. A browser reCAPTCHA site key alone is not evidence that native Android App Check is ready.
5. Enable server-side enforcement only after both supported clients are verified and you have a rollback path. Keep RTDB default-deny permissions and anti-abuse monitoring regardless.

## Current release status

**Optional App Check web SDK integration is present**, but it remains **disabled by default and unenforced in production**: the site key and Firebase Console provider registration are not accessible to this chat. Until deployment is confirmed, report this as a blocker for public-scale launch, not a completed protection.

Official references: https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider and https://firebase.google.com/docs/app-check/enable-enforcement .

See [Launch Readiness](LAUNCH-READINESS.md) for the wider launch gate.
