# Requested features vs delivery

The original request asked for: WeChat-style features, email OTP instead of passwords, add friends, Firebase **Realtime Database** and Authentication, sharing images/videos, an installable website usable on Android/iOS/Windows/Linux and desktop/mobile browsers, and an Android APK download route. This is a new Vite/Capacitor project, not an update to the old React Native Gradle project.

| Requested capability | Delivered in code? | Deployment / caveat |
|---|---|---|
| Email OTP sign-in instead of password | Yes | Functions + SMTP secrets + Firebase Authentication, **not demo OTP** |
| Username registration/search | Yes | Username unique, exact-match search |
| Add friend, accept/reject | Yes | Callable Functions |
| Chat in realtime | Yes | Realtime Database RTDB, not Firestore |
| Group messaging | Yes | Up to 30 people; group admin controls |
| Emoji and reactions | Yes | Limited fixed reactions |
| Image/video sharing | Yes | Firebase Storage, allowlisted MIME, max 25 MB |
| Voice notes/audio sharing | Yes | Permission/browser support required |
| Last seen / online, typing and read | Yes | Connection-dependent |
| Edit/delete messages | Yes | Edit within 15 minutes |
| Friend block/report | Yes | Reporting review tooling not yet provided |
| Audio/video calls | Beta | 1-to-1 WebRTC STUN only; needs TURN and device validation |
| Web push notification | Conditional | FCM web VAPID + HTTPS + permission; native notifications absent |
| Light/dark mode | Yes | Device-local preference |
| Android/iOS/desktop/mobile friendly | Yes (web layout) | Native build/runtime testing pending |
| Installable via browser | Yes (PWA) | Browser/platform-dependent PWA install UX |
| APK from Install Now | Download link can be configured | **No compiled signed APK yet**; APK installation requires confirmation |
| GitHub Pages hosting | Automated workflow | Functions run separately on Firebase |
| Encrypted messaging | No E2EE | Requires separate security design |
| QR friend codes / Moments / mini apps / WeChat Pay | No | Deliberately out of v2.0 scope; no claim made |
| End-to-end tested production release | No | Requires Firebase + SMTP + actual devices + npm build/security audit |

The UI contains sample people and demo-only conversations under `?demo=1`. Sample content is **not** seeded into your live Firebase project. The live app creates new user profiles only after real OTP sign-in succeeds.
