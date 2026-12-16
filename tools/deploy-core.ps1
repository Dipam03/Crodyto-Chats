# Informational shim: the original Functions deployment is not required for the
# Spark/Firestore edition and would fail on Firebase's free plan.
Write-Host 'Crodyto Chats now runs directly on Firebase Authentication + Firestore.' -ForegroundColor Green
Write-Host 'Cloud Functions deployment is not needed and is not attempted.'
Write-Host 'Open docs/FIREBASE-SPARK-SETUP.md to back up and review existing Firestore rules.'
Write-Warning 'Do not overwrite production Firestore rules or old Crodyto app data without a backup.'
Write-Host 'Live site: https://dipam03.github.io/Crodyto-Chats/'
