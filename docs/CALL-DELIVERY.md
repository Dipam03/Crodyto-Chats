# Crodyto Chats: Calling, Ringing, Declined, Busy and No answer

The app uses Firebase Cloud Firestore foreground signaling, not Cloud Functions:

- **Calling…**: caller created the invite; the other app has not yet confirmed delivery.
- **Ringing…**: recipient's signed-in, running app received the invite and wrote a Firebase server timestamp to `deliveredAt`. Only the callee may send that acknowledgement.
- **Connected**: recipient answered and WebRTC completed remote SDP setup. Network quality can still vary.
- **No answer**: caller closes an unanswered invite after 85 seconds.
- **Call declined / Already on another call / Call cancelled**: distinct end reasons are saved to Firestore and shown on both devices.
- Ending a call changes its Firestore status to `ended`; both open call UIs close automatically.

**Important:** Internet being ON does not itself prove the app can receive the incoming call. An Android app that's force-stopped, closed, or suspended can miss the invitation. Background notifications, system calls and notification quick replies require native FCM integration and a trusted sending backend. These have NOT been implemented or physically validated here. See Firebase Android receive-messages docs: https://firebase.google.com/docs/cloud-messaging/android/receive-messages.

The updated security rules must be **backed up, merged with the old Vercel app rules, and published in Firebase Console** before this call feature works in production. GitHub Pages deploy alone does not publish Firestore rules. Do not blindly overwrite the old shared project rules.

For reliable cellular call media, a TURN relay is still necessary on some NAT/network paths.
