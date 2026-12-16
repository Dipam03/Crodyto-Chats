# Security review and production readiness

**Security posture: developer preview, not a penetration-tested product.** This document is not a guarantee of confidentiality, availability or error-free behavior.

## Implemented safeguards

- Firebase Auth only after a one-time **email code** verified on Cloud Functions; email address normalized before lookup; no password form.
- OTP values are generated with cryptographic randomness and stored as **HMAC digest** using an `OTP_SECRET` stored in Firebase Secrets, not as plaintext code. Five-minute expiry, one-minute resend cooldown, up to five guesses per code, separate per-email/IP rate limiting.
- Firebase custom token generated **server-side only** after OTP verification. Resend Email API credentials and HMAC secret are not in client code.
- RTDB default-deny rules; membership checks for chats, messages, typing, calls and read receipts. Private owner-only inbox, friend and request reads. Messages, friendships, members, groups and OTP nodes are not directly writable by clients.
- Cloud Functions authorize chat membership, sender, direct-chat blocking, friend status, group admin/member changes, media path/content metadata, edit/delete ownership, report limits and calling participants.
- File uploads are restricted by Firebase Storage rules with chat membership checked against an **Admin-maintained Firestore mirror**, and a 25 MB MIME allowlist. Avatars limited to authenticated owner upload, up to 5 MB.
- UI escapes dynamic HTML text, with no use of untrusted profile content as raw JavaScript/HTML.
- `.gitignore` excludes `.env`, native builds and common private artifacts; GitHub CI runs npm audit after installing dependencies.

## Important residual risks / not implemented

1. **No end-to-end encryption (E2EE).** Firebase and privileged backend administrators can potentially access chat content and media. Do **not** market it as equivalent to the E2EE security model of WhatsApp/Signal.
2. **Attachment URLs:** Firebase Storage download URLs are bearer-style URLs; anyone obtaining a valid URL may be able to use it until revoked. User removal and server authorization do not guarantee that a previously disclosed download URL becomes unusable. Restrict sharing, rotate/revoke tokens when necessary, and design a stricter media delivery model before sensitive usage.
3. **No complete App Check deployment:** App Check is optional/configurable; deploy and enforce after confirming all clients. Per-IP limits are best-effort and not a substitute for abuse protection and monitoring. Email enumeration, Resend Email API cost abuse and IP spoofing/forwarded identity require real-world testing and protections.
4. **Cloud Functions race conditions:** Cross-service membership mirror and RTDB writes are not atomic across Firestore/RTDB. Under simultaneous removals or outages, short-lived inconsistencies are possible. Requires integration testing and idempotent compensation before high-volume use.
5. **No emulator-based rule authorization tests in this ZIP.** The rule tests included are static syntax/structure checks, not proofs that real Firebase rules are fully secure. Test unauthorized reads and Storage access in emulator and staging.
6. **WebRTC media:** The direct-calling preview only has public STUN and no TURN; it is not suitable for reliable production calls across all networks. WebRTC media is encrypted in transit by the protocol, but the app itself has not implemented a verified end-to-end identity/key trust scheme.
7. **Limited moderation:** users can submit reports, but no admin review UI, escalation or automated enforcement is included.
8. **No comprehensive user deletion/retention workflow** for messages, user profiles, uploaded media, OTP metadata, push tokens and backups. Build privacy/data retention/delete-account tools before public launch.
9. **No tested Android/iOS native permissions, background execution or app-store disclosures.** App signing keys, package certificates and trusted release automation must be managed separately.
10. **No dependency audit or actual production bundle compilation** has been completed in this build environment due npm registry access limitations. CI is configured to run those checks after upload. A clean audit on current dependencies is required before release.

## Checklist before a real public launch

- Create a **separate Firebase project for Crodyto Chats** if the existing project is shared with other apps; back up original rules and production data before replacing any rules.
- Run staging account tests across at least two devices and one malicious third-party account; test member removal with existing Storage URLs.
- Configure email delivery domain SPF/DKIM/DMARC; set up OTP abuse alerts and service billing quotas.
- Implement reliable TURN server/credentials if claiming robust calls.
- Run emulator Security Rules tests, static code scanning, dependency audits, production builds, accessibility audits and human security review.
- Establish moderation, privacy policy, backup/restore, data deletion and incident response.
