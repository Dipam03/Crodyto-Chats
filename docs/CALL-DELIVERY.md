# Crodyto Chats — call delivery (active RTDB implementation)

Updated 2026-12-17. The active call implementation uses `src/calling.js` WebRTC and `src/services/realtime.js` **Firebase Realtime Database** nodes: `calls/{chatId}/{callId}`, `userCalls/{uid}/{callId}`. Old references to Firestore signaling describe an inactive prototype.

- **Calling…** means the caller created an invite; the other running client has not acknowledged it.
- **Ringing…** requires the receiver's running, signed-in client to write `deliveredAt` to the call record. It does not follow merely from "internet online".
- **Connected** means WebRTC established the peer connection; microphone/camera permissions and a network route must be available.
- **Answered / ended / declined / missed** are signaled in RTDB. When one side hangs up, the other **running** app listens to the updated record and closes its call UI.
- **Unanswered timeout** occurs after the configured client timeout while the caller is still active.

**Known limitations:** WebRTC currently has free public STUN defaults and optional, public-browser-configured TURN credentials; a secure short-lived TURN-credential service is not shipped. Calling can fail across mobile carrier NATs. No trusted Android FCM push sender, reliable killed-app incoming call alert, native quick-reply action or guaranteed background call handling is implemented. Do not present this as WhatsApp-like background calling in production.

These states are covered by some unit/emulator tests, **not** by real two-device WebRTC/Android tests. See [Launch Readiness](LAUNCH-READINESS.md) for release gates.
