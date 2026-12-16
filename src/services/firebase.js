import {initializeApp} from 'firebase/app';
import {getAuth,onAuthStateChanged,signInWithCustomToken,signOut,GoogleAuthProvider,signInWithPopup,sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink} from 'firebase/auth';
import {getDatabase,ref,onValue,get,set,onDisconnect,serverTimestamp,query,limitToLast} from 'firebase/database';
import {getFunctions,httpsCallable} from 'firebase/functions';
import {getStorage,ref as fileRef,uploadBytesResumable,getDownloadURL} from 'firebase/storage';
import {fileType,isAllowedMedia} from '../lib/utils.js';

export const firebaseConfig={
 apiKey:'AIzaSyBTEiOVKMQ_Jn8wikHRSsDm2hrG0zKh4r8',
 authDomain:'crodytolaunchingsoon.firebaseapp.com',
 databaseURL:'https://crodytolaunchingsoon-default-rtdb.asia-southeast1.firebasedatabase.app',
 projectId:'crodytolaunchingsoon',
 storageBucket:'crodytolaunchingsoon.firebasestorage.app',
 messagingSenderId:'473030269256',
 appId:'1:473030269256:web:eba0e265db40a4c122fb7d'
};
export async function createService(){
 const app=initializeApp(firebaseConfig);
 if(import.meta.env.VITE_RECAPTCHA_SITE_KEY){const {initializeAppCheck,ReCaptchaV3Provider}=await import('firebase/app-check');initializeAppCheck(app,{provider:new ReCaptchaV3Provider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:true});}
 const auth=getAuth(app),db=getDatabase(app),storage=getStorage(app);
 const functions=getFunctions(app,'asia-southeast1');
 // Firebase-hosted email links and Google login require no private sending domain.
 // Providers and dipam03.github.io must be enabled in Firebase Authentication settings.
 if(isSignInWithEmailLink(auth,window.location.href)){
  const savedEmail=localStorage.getItem('crodyto-email-link-pending');
  const email=savedEmail||window.prompt('Confirm the email address that received this sign-in link:');
  if(email){
   try{await signInWithEmailLink(auth,email,window.location.href);localStorage.removeItem('crodyto-email-link-pending');history.replaceState({},'',window.location.pathname);}
   catch(error){console.error('Email-link sign-in failed:',error.code||error.message);}
  }
 }
 const call=(name,data={})=>httpsCallable(functions,name,{timeout:60000})(data).then(r=>r.data);
 const watch=(at,cb)=>onValue(ref(db,at),snap=>cb(snap.val()||{}),err=>cb(null,err));
 let pushToken='';
 return {
  kind:'firebase',
  authChanged:cb=>onAuthStateChanged(auth,cb),
  requestOtp:email=>call('requestOtp',{email}),
  signInGoogle:()=>signInWithPopup(auth,new GoogleAuthProvider()),
  sendEmailLink:async email=>{
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid email address.');
   const url=new URL(window.location.href);url.search='';url.hash='';
   await sendSignInLinkToEmail(auth,email,{url:url.toString(),handleCodeInApp:true});
   localStorage.setItem('crodyto-email-link-pending',email);
   return {ok:true};
  },
  verifyOtp:async(email,code)=>{const r=await call('verifyOtp',{email,code});await signInWithCustomToken(auth,r.token);},
  signOut:async()=>{try{if(pushToken)await call('unregisterPushToken',{token:pushToken})}catch{}await signOut(auth);},
  getProfile:async()=>{const current=auth.currentUser;if(!current)return null;return (await get(ref(db,`profiles/${current.uid}`))).val();},
  getUser:async uid=>(await get(ref(db,`profiles/${uid}`))).val(),
  createProfile:data=>call('createProfile',data),
  updateProfile:data=>call('updateProfile',data),
  searchUser:username=>call('findUser',{username}),
  friendRequest:uid=>call('friendRequest',{uid}),
  respondFriendRequest:(uid,accept)=>call('respondFriendRequest',{uid,accept}),
  removeFriend:uid=>call('removeFriend',{uid}),
  blockUser:(uid,blocked)=>call('blockUser',{uid,blocked}),
  reportUser:(uid,reason)=>call('reportUser',{uid,reason}),
  createGroup:(title,uids)=>call('createGroup',{title,uids}),
  addGroupMembers:(chatId,uids)=>call('addGroupMembers',{chatId,uids}),
  leaveGroup:(chatId)=>call('leaveGroup',{chatId}),
  removeGroupMember:(chatId,uid)=>call('removeGroupMember',{chatId,uid}),
  renameGroup:(chatId,title)=>call('renameGroup',{chatId,title}),
  sendMessage:(chatId,data)=>call('sendMessage',{chatId,...data}),
  editMessage:(chatId,messageId,text)=>call('editMessage',{chatId,messageId,text}),
  deleteMessage:(chatId,messageId)=>call('deleteMessage',{chatId,messageId}),
  reactToMessage:(chatId,messageId,emoji)=>call('reactToMessage',{chatId,messageId,emoji}),
  markRead:(chatId)=>call('markRead',{chatId}),
  setTyping:(chatId,active)=>{
   if(!auth.currentUser)return Promise.resolve();
   const r=ref(db,`typing/${chatId}/${auth.currentUser.uid}`);
   if(active){onDisconnect(r).remove().catch(()=>{});return set(r,serverTimestamp());}return set(r,null);
  },
  createStatus:data=>call('createStatus',data),
  viewStatus:(owner,statusId)=>call('viewStatus',{owner,statusId}),
  deleteStatus:statusId=>call('deleteStatus',{statusId}),
  watchStatuses:(owner,cb)=>watch(`stories/${owner}`,cb),
  watchStatusViews:cb=>watch(`statusViews/${auth.currentUser.uid}`,cb),
  uploadStatus:async(file,onProgress=()=>{})=>{
   if(!file||!['image','video'].includes(fileType(file.type))||!isAllowedMedia(file))throw Error('Choose an image or video up to 25 MB.');
   const uid=auth.currentUser?.uid;if(!uid)throw Error('Sign in again.');
   const path=`stories/${uid}/${crypto.randomUUID().replaceAll('-','')}`;
   const task=uploadBytesResumable(fileRef(storage,path),file,{contentType:file.type});
   await new Promise((resolve,reject)=>task.on('state_changed',s=>onProgress(Math.round(s.bytesTransferred/s.totalBytes*100)),reject,resolve));
   return {type:fileType(file.type),path,mime:file.type,size:file.size};
  },
  watchInbox:cb=>watch(`userChats/${auth.currentUser.uid}`,cb),
  watchFriends:cb=>watch(`friends/${auth.currentUser.uid}`,cb),
  watchRequests:cb=>watch(`requests/${auth.currentUser.uid}`,cb),
  watchBlocked:cb=>watch(`blocked/${auth.currentUser.uid}`,cb),
  watchMessages:(chatId,cb)=>onValue(query(ref(db,`messages/${chatId}`),limitToLast(120)),s=>cb(Object.entries(s.val()||{}).map(([id,data])=>({id,...data})).sort((a,b)=>(a.at||0)-(b.at||0))),err=>cb(null,err)),
  watchReceipts:(chatId,cb)=>watch(`readReceipts/${chatId}`,cb),
  watchTyping:(chatId,cb)=>watch(`typing/${chatId}`,cb),
  watchMembers:(chatId,cb)=>watch(`members/${chatId}`,cb),
  watchChatMeta:(chatId,cb)=>watch(`chats/${chatId}`,cb),
  watchPresence:(uid,cb)=>watch(`presence/${uid}`,cb),
  watchIncomingCalls:cb=>watch(`userCalls/${auth.currentUser.uid}`,cb),
  watchCall:(chatId,cb)=>watch(`calls/${chatId}`,cb),
  startCall:(chatId,type,offer)=>call('startCall',{chatId,type,offer}),
  answerCall:(chatId,callId,answer)=>call('answerCall',{chatId,callId,answer}),
  addCallCandidate:(chatId,callId,candidate)=>call('addCallCandidate',{chatId,callId,candidate}),
  endCall:(chatId,callId)=>call('endCall',{chatId,callId}),
  online:()=>{
   if(!auth.currentUser)return()=>{};
   const uid=auth.currentUser.uid,here=ref(db,`presence/${uid}`);
   const remove=onValue(ref(db,'.info/connected'),s=>{
    if(s.val()!==true)return;
    onDisconnect(here).set({state:'offline',at:serverTimestamp()}).then(()=>set(here,{state:'online',at:serverTimestamp()})).catch(console.warn);
   });
   return()=>{remove();set(here,{state:'offline',at:serverTimestamp()}).catch(()=>{});};
  },
  uploadMedia:async(chatId,file,onProgress=()=>{})=>{
   if(!isAllowedMedia(file))throw Error('Choose a photo, video or audio file up to 25 MB.');
   const uid=auth.currentUser?.uid;if(!uid)throw Error('Sign in again.');
   const path=`media/${chatId}/${uid}/${crypto.randomUUID().replaceAll('-','')}`;
   const task=uploadBytesResumable(fileRef(storage,path),file,{contentType:file.type});
   await new Promise((resolve,reject)=>task.on('state_changed',s=>onProgress(Math.round(s.bytesTransferred/s.totalBytes*100)),reject,resolve));
   return {path,type:fileType(file.type),fileName:file.name,mime:file.type,size:file.size};
  },
  uploadAvatar:async file=>{
   if(!file||!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>5*1024*1024)throw Error('Choose an image smaller than 5 MB.');
   const uid=auth.currentUser.uid,path=`avatars/${uid}/${crypto.randomUUID().replaceAll('-','')}`;
   const task=uploadBytesResumable(fileRef(storage,path),file,{contentType:file.type});
   await new Promise((resolve,reject)=>task.on('state_changed',null,reject,resolve));
   return path;
  },
  getMediaUrl:path=>getDownloadURL(fileRef(storage,path)),
  registerNotifications:async()=>{
   const vapid=import.meta.env.VITE_FCM_VAPID_KEY;
   if(!vapid)throw Error('Set VITE_FCM_VAPID_KEY in .env before enabling background push.');
   if(!('Notification'in window)||!('serviceWorker'in navigator))throw Error('This browser does not support push notifications.');
   const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Notifications were not allowed.');
   const {getMessaging,isSupported,getToken,onMessage}=await import('firebase/messaging');
   if(!await isSupported())throw Error('Web push is not supported here.');
   const registration=await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}firebase-messaging-sw.js`,{scope:`${import.meta.env.BASE_URL}firebase-messaging-push-scope`});
   const token=await getToken(getMessaging(app),{vapidKey:vapid,serviceWorkerRegistration:registration});
   if(!token)throw Error('Could not register push notifications.');
   await call('registerPushToken',{token});pushToken=token;onMessage(getMessaging(app),payload=>{if(Notification.permission==='granted')new Notification(payload.notification?.title||'Crodyto Chats',{body:payload.notification?.body||'New message'});});return true;
  }
 };
}
