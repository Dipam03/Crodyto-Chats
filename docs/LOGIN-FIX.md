# Live login checklist — Crodyto Chats

1. Website is `https://dipam03.github.io/Crodyto-Chats/`. Never use an assumed private email domain.
2. Console → `crodytolaunchingsoon` → Authentication → Sign-in method → enable **Google** or **Email link (passwordless)**.
3. Authentication → Settings → Authorized domains → add `dipam03.github.io`; for local testing add `localhost` if needed.
4. Website → **Continue with Google** (provider popup) or **Send secure email sign-in link** (requires entering email first). This is domain-free and bypasses the custom OTP provider.
5. For numeric 6-digit OTP, server must deploy Cloud Functions with `OTP_SECRET`, `RESEND_API_KEY`, `RESEND_FROM`; the last must be a domain verified in Resend. Without a verified sending domain, Resend cannot email arbitrary recipients, even if the Resend connector works.
6. Backend for messages/profile/calls/status: Cloud Functions, Realtime Database rules, Firestore mirrors, Storage rules and billing; GitHub Pages is frontend hosting only.
7. Backup existing Firebase project data and security rules **before** deploying.

Not yet verified: your Firebase billing, provider settings, project rules, Resend sender and live two-device function calls. Do not claim app production-ready until these are confirmed with real-device tests.
