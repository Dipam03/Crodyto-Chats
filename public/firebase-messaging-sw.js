/* Background push. This file is public config, not a secret. FCM VAPID key is set in .env. */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({
 apiKey:'AIzaSyBTEiOVKMQ_Jn8wikHRSsDm2hrG0zKh4r8',
 authDomain:'crodytolaunchingsoon.firebaseapp.com',
 projectId:'crodytolaunchingsoon',
 messagingSenderId:'473030269256',
 appId:'1:473030269256:web:eba0e265db40a4c122fb7d'
});
firebase.messaging();
