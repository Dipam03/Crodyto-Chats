# Crodyto Chats — security model and limitations

Updated 2026-12-17. **This is a Realtime Database product**, not the earlier Firestore/Cloud Functions/OTP prototype. Current website source: `src/services/realtime.js`. See [Launch Readiness](LAUNCH-READINESS.md).

## Current controls

- Firebase Authentication signs users in. Profile creation requires a verified email or eligible identity provider.
- Firebase Realtime Database security rules in `database.rules.json` default to `".read": false`, `".write": false`, with explicit path-specific grants.
- Private friend lists, requests, calls, direct messages and statuses are subject to authenticated, membership/ownership and intended audience controls.
- Rules-emulator tests cover impersonation, outsider reads/writes, friend acceptance, blocked users, status likes/views, forged call alerts and group membership. These tests do not prove live Firebase has the same deployed rules.
- User-supplied text is escaped before rendering into the app UI. Browser auth and RTDB credentials are governed by Firebase, not a secret JavaScript API key.
- Public web app configuration—including Firebase Web API key, project ID and app ID—**can be inspected** by users. Such IDs are not administrator credentials. Never put service-account JSON, API secrets, permanent TURN passwords or Firebase Admin tokens into the browser bundle.

## Risks and mandatory launch controls

1. **No E2EE**: Chats and stored RTDB media are not end-to-end encrypted. Do not advertise WhatsApp/Signal-style confidentiality.
2. **Not verified in production**: GitHub Pages deployment does not deploy RTDB rules. Back up the database and rules, review compatibility, publish appropriate rules through an authorized project account, and test two production accounts.
3. **App Check not enforced**: Valid Firebase sign-in and RTDB rules are necessary but do not fully prevent automated spam, bulk abuse, storage quota exhaustion or compromised accounts.
4. **Limited media**: Attachments are stored as small encoded blobs inside RTDB (approximately 245 KB); no production CDN, media lifecycle policy, unlimited video hosting or retention cleanup.
5. **No native background push**: An FCM service-worker stub exists, but a complete trusted push sender and Android background receiver/quick reply workflow are not implemented or validated.
6. **No guaranteed calls**: WebRTC uses STUN unless ephemeral TURN credentials are supplied. Calling can fail on carrier-grade NAT and mobile networks; two-device tests required.
7. **Data handling**: No audited self-service account deletion, message retention/disposal, moderation queue, export rights workflow, incident notification process or reviewed privacy policy yet.
8. **Deploy protection**: Use least-privilege deployment identity, restrict production Firebase roles, require approvals and avoid committing credentials. Do not blindly overwrite rules on a Firebase database shared by multiple products.
9. **Monitoring & audit**: No penetration test, ongoing abuse telemetry, crash monitoring, load test, or formal SLA/availability audit has been completed.

## Release policy

The app can be described as a tested developer preview **only where the named CI workflow passes**. Public launch is a **NO-GO** until the live Firebase, privacy, access control, notifications/calls (if advertised) and operations gates in [Launch Readiness](LAUNCH-READINESS.md) are satisfied.
