# Crodyto Chats: deploy non-OTP Firebase backend without buying an email domain.
# Run from a Windows PowerShell terminal in this repository after backing up the
# existing Firebase Realtime Database, Firestore, and Storage rules.
$ErrorActionPreference = 'Stop'
$project = 'crodytolaunchingsoon'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host 'Crodyto Chats backend setup (NO custom email domain required)' -ForegroundColor Cyan
Write-Host 'Target Firebase project: crodytolaunchingsoon'
Write-Host 'This deploys Cloud Functions for profiles, chat, friends, calls and status.'
Write-Host 'It excludes numeric OTP functions, which require a verified Resend sender.'
$confirm = Read-Host 'Type exactly crodytolaunchingsoon to confirm your deployment target'
if ($confirm -cne $project) { throw 'Project confirmation failed. No changes made.' }

if (-not (Get-Command firebase -ErrorAction SilentlyContinue)) {
  throw 'Firebase CLI missing. Run npm install -g firebase-tools and retry.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw 'npm is missing. Install Node.js 22 or newer.'
}

& firebase login
if ($LASTEXITCODE -ne 0) { throw 'Firebase login failed.' }
& npm install --prefix functions --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Cloud Functions dependency install failed.' }

$names = @(
 'createProfile','updateProfile','findUser','friendRequest',
 'respondFriendRequest','removeFriend','blockUser','reportUser',
 'createStatus','viewStatus','deleteStatus',
 'createGroup','addGroupMembers','leaveGroup','removeGroupMember','renameGroup',
 'sendMessage','markRead','editMessage','deleteMessage','reactToMessage',
 'registerPushToken','unregisterPushToken',
 'startCall','answerCall','addCallCandidate','endCall'
)
$only = ($names | ForEach-Object { 'functions:' + $_ }) -join ','
Write-Host 'Deploying core Firebase Cloud Functions without OTP secrets...' -ForegroundColor Cyan
& firebase deploy --project $project --only $only
if ($LASTEXITCODE -ne 0) { throw 'Core Functions deployment failed. Check Firebase billing and permissions.' }
Write-Host 'Core Cloud Functions deployed.' -ForegroundColor Green

Write-Warning 'The next step may REPLACE shared Realtime Database, Storage and Firestore security rules.'
Write-Host 'Before continuing, export and save all current rules from Firebase Console.'
$ack = Read-Host 'If backups are saved and this Firebase project is approved for Crodyto Chats rules, type BACKED-UP; otherwise press Enter to skip'
if ($ack -cne 'BACKED-UP') {
  Write-Warning 'Rules deployment skipped. Chat/media/status access may not work until rules are installed.'
  exit 0
}
& firebase deploy --project $project --only 'database,storage,firestore'
if ($LASTEXITCODE -ne 0) { throw 'Security rules deployment failed. Read Firebase CLI output.' }

Write-Host 'Core functions and security rules installed.' -ForegroundColor Green
Write-Host 'In Firebase Console > Authentication, enable Google or Email Link sign-in.'
Write-Host 'In Authentication > Settings > Authorized domains, add dipam03.github.io.'
Write-Host 'Test two real users on https://dipam03.github.io/Crodyto-Chats/'
Write-Host 'Numeric 6-digit email OTP remains unavailable until an email sending domain is verified.'
