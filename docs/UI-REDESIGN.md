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
