# Crodyto Chats — test status

Automated Node tests verify validations, security-rule structure, mocked Resend OTP send/verify/expiry/replay, status expiry, etc. The separate GitHub Action `Real browser UI smoke tests` exercises compiled Vite in Chromium (desktop/mobile) with demo data; this is not a two-device Firebase test.

**Unverified integration blockers:** Real Firebase Cloud Functions invocation, Auth providers/authorized domains, Firebase RTDB/Storage/Firestore rules, Resend verified sending domain/API key as private Functions secrets, physical-device WebRTC across NAT with TURN, native APK. GitHub Pages/Vercel host the frontend only, and are not substitutes for deploying Firebase Functions.

**No owned sending domain**: use Firebase Google or email-link sign-in after enabling provider. Six-digit OTP through Resend cannot send arbitrary recipients without a verified domain. No domain was assumed.

**Live release gate**: Run on two real accounts after configuring the Firebase project; confirm sending/receiving, uploads, privacy, incoming/outgoing calls, friend block and status view in production.
