# GitHub hosting, PWA installation and APK/iOS builds

## GitHub Pages (website)

1. Extract the ZIP into a new folder.
2. In VS Code PowerShell, run `npm install`, `npm test`, `npm run build` locally.
3. Create a **GitHub repository** (e.g. `Crodyto-Chats`) and upload/push the **project source** including `.github/workflows/` (not `node_modules/`, `dist/`, `.env`, or any Firebase secrets).
4. In repository **Settings → Pages → Build and deployment**, select **GitHub Actions**.
5. Push to the `main` branch. `.github/workflows/pages.yml` builds Vite into `dist/` and publishes it to GitHub Pages.
6. The relative Vite base and relative PWA URLs support project-repository subpaths (`https://USERNAME.github.io/REPOSITORY/`). Make sure Firebase App Check and push domain settings permit your final HTTPS domain.
7. **Important:** GitHub Pages only hosts the **frontend**; Firebase Functions must be separately deployed for live OTP and messaging actions. The site works in demo mode with `?demo=1` even before Firebase setup.

From PowerShell in your extracted project folder:

```powershell
git init
git add .
git commit -m "Initial Crodyto Chats 2.0 source"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/Crodyto-Chats.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your own GitHub handle. If Git requests login, complete GitHub authentication in your browser or credential manager. On a nonempty existing remote repository, do not force-push; inspect its history first.

## Firebase Hosting alternative

Use Firebase Hosting for the frontend after the backend/rules are deployed:

```powershell
npm run build
firebase deploy --only hosting
```

`firebase.json` serves `dist/` with an SPA fallback. The Firebase Hosting domain is HTTPS, suitable for PWA and browser notifications (with their other prerequisites).

## Install app → download Android APK

In Settings, **Install app** downloads the real Android **debug testing APK** directly from GitHub Releases:

https://github.com/Dipam03/Crodyto-Chats/releases/download/android-debug-latest/Crodyto-Chats-debug.apk

The APK is built by `.github/workflows/android-apk.yml` from the current Vite app using Capacitor 8 and Android Gradle, uploaded as a GitHub Actions artifact and published to the `android-debug-latest` release. A new build updates the download asset when web code changes.

**Important:** This is a *debug-signed testing build*, not a production-signed Android Play Store release. Android requires the user to approve sideload installation. If upgrading a previous build fails with a signature mismatch, uninstall the previous **testing app** before installing the updated debug APK; preserve any local app-only data first. A stable production signature requires a protected release signing key and device testing. iPhones cannot install an Android APK.

The GitHub Pages website stays `https://dipam03.github.io/Crodyto-Chats/`. The APK embeds the same frontend, connected to the same Firebase project. Real sign-in, microphone/camera access, push notifications, and WebRTC calls must be tested on physical devices before public release. APK packaging does not override Firebase security rules or enable a paid Firebase plan.

To override the APK link for your *own properly signed production build*, set `VITE_ANDROID_APK_URL` to the verified HTTPS APK URL at build time.

## Android project and APK (on Windows)

Prerequisites: Node.js 22+, Android Studio with installed SDK/platform tools, Android SDK path correctly configured, JDK compatible with your Android Gradle Plugin, and a connected device or emulator.

```powershell
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Android Studio opens the generated `android/` project. Run an emulator first. For a debug APK, use Android Studio **Build → Build APK(s)** or `cd android; .\gradlew assembleDebug`. Debug APKs are for testing; release/public distribution requires a **signed release APK or AAB** (Android Studio → Generate Signed Bundle / APK) and safe keystore management. Test microphone, camera, uploads, login persistence and deep links in the native Android WebView before release.

**Do not paste an old React Native Android folder into this Capacitor project.** It is a different native architecture. The optional `.gitignore` excludes generated `android/` and `ios/`; if you plan to maintain native projects in Git, explicitly decide to track the generated files.

## iOS source build

Requires a **Mac with Xcode**, Apple development/signing tools and appropriate Apple account:

```bash
npm install
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Create and sign your iOS app in Xcode. You cannot compile a signed native iOS release just by uploading this project to GitHub Pages. Calls/push/background permissions require additional iOS-native work and device verification.

## Notes for Capacitor

The app is a web frontend wrapped in a native WebView. Features depending on browser permissions, especially media capture, native background notifications and WebRTC, are **not guaranteed** to work identically in a native WebView. Capacitor configuration is a starting point rather than a tested native release.

See https://capacitorjs.com/docs/android and https://capacitorjs.com/docs/ios for current environment requirements.
