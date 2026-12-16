# Crodyto Chats — Fix “Get Email OTP → internal (0)”

## What the message means

`functions/internal` means a callable function failed without returning a handled Firebase `HttpsError`. The existing project previously accessed `OTP_SECRET.value()` **before checking whether that secret was installed**, which could produce a generic internal error. v2.1 now checks configuration before requesting a code and logs actionable errors without exposing secrets. An `internal` response can also indicate RTDB Admin SDK permission/runtime issues or an outdated deployed Function.

**IMPORTANT:** GitHub Pages builds only the website. It does **not** deploy Cloud Functions, configure an email provider, create the Firebase Authentication service or update your database rules. `firebaseConfig` does not supply an OTP-sending service.

## Check backend from your computer (read-only)

In VS Code PowerShell, inside the cloned project:

```powershell
npm install
npm run diagnose:otp
```

This performs a non-destructive CORS/OPTIONS connectivity request; it does not send an OTP. A successful response only checks endpoint reachability and does **not** prove that Resend will deliver email.

## Configure private secrets and deploy *only* email login functions

In VS Code PowerShell:

```powershell
npm install --prefix functions
npm install --global firebase-tools
firebase login
firebase use crodytolaunchingsoon
firebase functions:secrets:set OTP_SECRET --project crodytolaunchingsoon
firebase functions:secrets:set RESEND_API_KEY --project crodytolaunchingsoon
firebase functions:secrets:set RESEND_FROM --project crodytolaunchingsoon
firebase deploy --only functions:requestOtp,functions:verifyOtp --project crodytolaunchingsoon
```

- `OTP_SECRET`: a random secret at least 32 characters. Generate locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`; paste the value **only into Firebase secret prompt**.
- `RESEND_API_KEY`: an Resend sending API key; keep it secret.
- `RESEND_FROM`: a sender identity using a domain you own and verified in Resend.

Do not share these secrets in chat, add them to GitHub or put them in Vite `.env`. You may need Firebase's Blaze billing plan for Cloud Functions and a configured sender domain. Secret creation/deployment can incur costs. Deploying to a shared Firebase project changes live backend functions, so first confirm `crodytolaunchingsoon` is the intended project.

## Diagnose an actual server error

```powershell
firebase functions:list --project crodytolaunchingsoon
firebase functions:log --only requestOtp --project crodytolaunchingsoon
firebase functions:log --only verifyOtp --project crodytolaunchingsoon
```

Possible causes:

1. **Missing/unreadable secret:** logs say `[OTP configuration]` and the browser shows a failed-precondition. Set secrets, then redeploy both functions.
2. **Resend email sender not verified:** logs say `[OTP email delivery failed]`; the browser shows unavailable. Check provider, allowed sender, verified sending domain and Resend API key permissions.
3. **Function missing/wrong region:** `npm run diagnose:otp` reports 404; deploy the Functions in `asia-southeast1`, which the frontend explicitly uses.
4. **Database Admin access not working:** logs show a backend database error; confirm Realtime Database exists and service account has permission.
5. **Invocations forbidden:** check callable invoker permissions or App Check enforcement. Don't disable security without understanding the cause.

## Live verification checklist (requires Firebase and two real email inboxes)

1. In the live website (no `?demo=1`), request a code to your own email. Check inbox/spam; verify it arrives.
2. Enter a wrong code: rejected. Enter the real code before five minutes: sign-in succeeds. Enter the same code again: rejected.
3. Confirm rate limits, Resend delivery failures, profile creation, a second account, friend request, realtime messages and attachments.
4. Check Firebase Functions logs and usage. Validate rules in Emulator Suite before switching any shared Firebase project's database/storage rules.

Browser/UI tests and mocked-backend tests **cannot** replace live Gmail/Resend, Cloud Secret Manager, Firebase Database and real device testing.

## No custom sender domain yet
The GitHub Pages URL is your website and **does not** give you an email-sending domain. Without a verified sender, 6-digit OTP delivery through Resend is not production-ready. You can enable **Google** or **Firebase Email Link** provider on the Authentication console and authorize `dipam03.github.io` to offer domain-free sign-in. Firebase Email Link is a clickable link, not a 6-digit code.
