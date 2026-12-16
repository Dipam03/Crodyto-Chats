# Firebase OTP setup for Crodyto Chats. Run locally in PowerShell, never in GitHub Actions.
# Secrets are entered interactively into Firebase Secret Manager, not echoed or committed.
$ErrorActionPreference = 'Stop'
$project = 'crodytolaunchingsoon'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "Firebase project: $project" -ForegroundColor Cyan
Write-Host 'This deploys ONLY requestOtp and verifyOtp; it will not replace database, Storage or Firestore rules.'
$confirmed = Read-Host "To continue, type the exact project ID ($project)"
if ($confirmed -ne $project) { throw 'Project ID confirmation did not match; nothing was changed.' }

if (-not (Get-Command firebase -ErrorAction SilentlyContinue)) {
  throw 'Firebase CLI is missing. Run: npm install -g firebase-tools   (then run this script again)'
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js is missing. Install Node.js 22 or newer first.'
}

Write-Host 'Checking Firebase login...' -ForegroundColor Cyan
& firebase login
if ($LASTEXITCODE -ne 0) { throw 'Firebase login failed.' }

Write-Host 'Installing Firebase Functions dependencies...' -ForegroundColor Cyan
& npm install --prefix functions --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Functions npm install failed.' }

$update = Read-Host 'Do you need to CREATE or UPDATE Firebase secrets now? Type YES, otherwise type NO'
if ($update -eq 'YES') {
  Write-Host 'Secret 1/3: Generating a random OTP_SECRET locally; value will not be printed.'
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $randomBytes = New-Object byte[] 48
  try { $rng.GetBytes($randomBytes) } finally { $rng.Dispose() }
  $randomSecret = [BitConverter]::ToString($randomBytes).Replace('-', '').ToLowerInvariant()
  $secretFile = [System.IO.Path]::GetTempFileName()
  try {
    [System.IO.File]::WriteAllText($secretFile, $randomSecret, (New-Object System.Text.UTF8Encoding($false)))
    & firebase functions:secrets:set OTP_SECRET --data-file $secretFile --project $project
    if ($LASTEXITCODE -ne 0) { throw 'Failed to set OTP_SECRET.' }
  } finally {
    Remove-Item -LiteralPath $secretFile -Force -ErrorAction SilentlyContinue
    $randomSecret = $null
  }

  Write-Host 'Secret 2/3: RESEND_API_KEY — paste your Resend key directly into the secure prompt.'
  & firebase functions:secrets:set RESEND_API_KEY --project $project
  if ($LASTEXITCODE -ne 0) { throw 'Failed to set RESEND_API_KEY.' }

  Write-Host 'Secret 3/3: RESEND_FROM — enter a sender address on your VERIFIED Resend domain.'
  & firebase functions:secrets:set RESEND_FROM --project $project
  if ($LASTEXITCODE -ne 0) { throw 'Failed to set RESEND_FROM.' }
} else {
  Write-Host 'Using existing Firebase secrets. If they are not set, deployment may fail.'
}

Write-Host 'Deploying only the two OTP callable functions...' -ForegroundColor Cyan
& firebase deploy --only functions:requestOtp,functions:verifyOtp --project $project
if ($LASTEXITCODE -ne 0) { throw 'Functions deployment failed. Review errors above.' }

Write-Host 'Checking the deployed function without sending email...' -ForegroundColor Cyan
& node tools/diagnose-otp.mjs
if ($LASTEXITCODE -ne 0) { throw 'Function did not pass read-only endpoint diagnostic. Check Firebase logs.' }
Write-Host 'OTP backend is deployed. Request an OTP using your own email to confirm Resend delivery.' -ForegroundColor Green
