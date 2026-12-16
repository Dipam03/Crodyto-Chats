# Crodyto Chats — refreshed UI

The UI is a visual redesign on top of the existing working app, with no Firebase schema or security changes.

- Navy Crodyto navigation and blue primary actions
- Cleaner chat list, circular avatars, search and filter pills
- Improved bubbles, read indicators, message spacing and mobile composer
- Updated friends/status/settings, dialogs and full-screen photo viewer
- Native-feeling bottom navigation, safe-area support, small-screen CSS down to 320px
- Dedicated dark-mode palette with readable buttons
- One maintainable stylesheet, `src/redesign.css`, imported after `src/style.css`

Maintain accessibility, keyboard focus indicators and semantic button labels.
Test with `npm test` and the existing GitHub Actions Playwright browser suite, and verify on real Android devices before claiming device-perfect presentation.

## Back navigation and media return (Android, web)

- Capacitor's App Back listener is registered so Android system Back does not exit Crodyto Chats from an open chat.
- Back priority: close fullscreen photo/video > close dialog > return to the chat list > return from another tab to Chats > remain at home.
- Chat selection and its listeners are cleaned up when leaving a conversation or switching tabs.
- Browser history and Android Back share the same navigation rules; closing a media viewer consumes only its own history entry.
- Photos and videos in chats (including status videos) can be expanded fullscreen, then return to the originating chat/status.
- The mobile chat UI keeps the 44px minimum touch targets and safe-area aware media controls.
- Native changes require a new APK: run `npm install && npm run android:sync` or use the Android APK workflow.
- Test manually with two accounts on Android: chat → photo → Back → chat → Back → Chats; chat → video → Back → chat; status → video → Back → status; a non-chat tab → Back → Chats; Back at Chats home should not close the app.
