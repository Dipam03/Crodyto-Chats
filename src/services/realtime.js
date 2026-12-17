// Crodyto Chats — Firebase Authentication + Realtime Database. No MongoDB or Firestore.
import {initializeApp} from 'firebase/app';
import {Capacitor} from '@capacitor/core';
import {createChatExtras} from './extras-rtdb.js';
import {getAuth,onAuthStateChanged,signOut,signInWithEmailAndPassword,sendPasswordResetEmail,
 updatePassword,sendEmailVerification,reload,getIdToken,GoogleAuthProvider,signInWithPopup,
 sendSignInLinkToEmail,isSignInWithEmailLink,signInWithEmailLink,getAdditionalUserInfo,
 browserLocalPersistence,setPersistence,connectAuthEmulator} from 'firebase/auth';
import {getDatabase,ref,get,set,update,remove,push,onValue,query,limitToLast,
 onDisconnect,serverTimestamp,runTransaction,connectDatabaseEmulator} from 'firebase/database';
import {isAllowedMedia,fileType,normalizeUsername,validUsername} from '../lib/utils.js';
import {normalizeStatusPrivacy,statusAudience} from '../lib/status-privacy.js';
import {rankFriendsOfFriends} from '../lib/friend-suggestions.js';

export const firebaseConfig={
 apiKey:'AIzaSyBTEiOVKMQ_Jn8wikHRSsDm2hrG0zKh4r8',
 authDomain:'crodytolaunchingsoon.firebaseapp.com',
 databaseURL:'https://crodytolaunchingsoon-default-rtdb.asia-southeast1.firebasedatabase.app',
 projectId:'crodytolaunchingsoon',
 storageBucket:'crodytolaunchingsoon.firebasestorage.app',
 messagingSenderId:'473030269256',
 appId:'1:473030269256:web:eba0e265db40a4c122fb7d'
};
// Only small in-database attachments work without Firebase Storage billing.
// RTDB is not a substitute for a production media CDN.
const MEDIA_LIMIT=245*1024;
const fail=msg=>{throw Error(msg)};
const pair=(a,b)=>[a,b].sort().map(x=>x.length+'x'+x).join('_');
const cleanObject=v=>v&&typeof v==='object'?v:{};
const safeList=v=>Object.keys(cleanObject(v)).filter(x=>v[x]);
const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const asText=v=>String(v||'');
const peerStatus=(v,id)=>v?.visibleTo?.[id]===true&&v.expiresAt>Date.now();
const isMediaType=m=>/^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|ogg|webm|wav|x-wav|aac|3gpp))$/.test(m);
const readBase64=blob=>new Promise((resolve,reject)=>{
 const reader=new FileReader();
 reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');
 reader.onerror=()=>reject(Error('Could not read attachment.'));
 reader.readAsDataURL(blob);
});
async function compressImage(file){
 if(!file.type.startsWith('image/')||file.type==='image/gif'||file.size<=MEDIA_LIMIT)return file;
 const image=await createImageBitmap(file);
 const ratio=Math.min(1,1024/Math.max(image.width,image.height));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(image.width*ratio));
 canvas.height=Math.max(1,Math.round(image.height*ratio));
 const context=canvas.getContext('2d');
 if(!context){image.close?.();fail('Image preview could not be processed on this device. Try another photo.');}
 context.drawImage(image,0,0,canvas.width,canvas.height);
 image.close?.();
 for(const quality of [.72,.55,.4,.28,.2]){
  const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));
  if(blob&&blob.size<=MEDIA_LIMIT)return blob;
 }
 fail('Photo is too large. Try a smaller image.');
}
export async function createService(){
 // Production bundles NEVER use emulators. The separate CI build flag is
 // effective only on the loopback hostname and swaps the project ID to demo-*.
 const localE2E=import.meta.env?.VITE_CRODYTO_E2E_EMULATORS==='1'
  && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
 const config=localE2E?{
  ...firebaseConfig,projectId:'demo-crodyto',
  authDomain:'demo-crodyto.firebaseapp.com',
  databaseURL:'https://demo-crodyto.firebaseio.com'
 }:firebaseConfig;
 const app=initializeApp(config),auth=getAuth(app),db=getDatabase(app);
 if(localE2E){
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
  connectDatabaseEmulator(db,'127.0.0.1',9000);
 }
 // Optional web App Check. Site keys are public; never ship a private
 // enterprise API key or service account credential in a frontend bundle.
 // ReCAPTCHA Enterprise is not appropriate for the native Capacitor WebView.
 const appCheckSiteKey=String(import.meta.env?.VITE_FIREBASE_APPCHECK_SITE_KEY||'').trim();
 if(appCheckSiteKey&&!localE2E&&!Capacitor.isNativePlatform()){
  const {initializeAppCheck,ReCaptchaEnterpriseProvider}=await import('firebase/app-check');
  initializeAppCheck(app,{
   provider:new ReCaptchaEnterpriseProvider(appCheckSiteKey),
   isTokenAutoRefreshEnabled:true
  });
 }

 // Failure to enable persistence must never prevent the app from starting.
 try{await setPersistence(auth,browserLocalPersistence)}catch(err){console.warn('Auth persistence:',err?.code||err?.message)}
 if(isSignInWithEmailLink(auth,location.href)){
  const email=localStorage.getItem('crodyto-email-link-pending')||prompt('Email address used for this sign-in link:');
  if(email)try{
   const signup=localStorage.getItem('crodyto-signup-pending')===email||new URL(location.href).searchParams.has('signup');
   const credential=await signInWithEmailLink(auth,email,location.href);
   if(signup||getAdditionalUserInfo(credential)?.isNewUser)localStorage.setItem('crodyto-signup-await-password',credential.user.uid);
   localStorage.removeItem('crodyto-email-link-pending');
   localStorage.removeItem('crodyto-signup-pending');
   history.replaceState({},'',location.pathname);
  }catch(err){console.warn('Email link sign-in:',err?.message)}
 }
 const at=(...segments)=>ref(db,segments.join('/'));
 const mine=()=>auth.currentUser?.uid||fail('Please sign in again.');
 const read=async(...path)=>(await get(at(...path))).val();
 const watch=(path,cb,transform=x=>x||{})=>onValue(at(...path),snap=>{
  try{cb(transform(snap.val()))}catch(err){cb(null,err)}
 },err=>cb(null,err));
 const members=async id=>cleanObject(await read('members',id));
 const requireMember=async id=>{
  const people=await members(id);
  if(people[mine()]!==true)fail('Conversation access denied. Check your Realtime Database rules.');
  return people;
 };
 const friends=async()=>cleanObject(await read('friends',mine()));
 const recipients=async id=>Object.keys(await requireMember(id));
 const isBlocked=async uid=>Boolean(await read('blocked',mine(),uid));
 const privacy=async()=>normalizeStatusPrivacy(await read('statusPrivacy',mine()));
 const audience=async()=>statusAudience(Object.keys(await friends()),await privacy());
 // Saving your own status must work even with zero accepted friends.
 const statusViewers=async()=>audience();
 const fanout=async(id,item)=>{
  const updates={};
  for(const person of Object.keys(item.visibleTo||{})){
   if(person===mine())continue; // Own status lives at stories/<owner>.
   updates['statusFeeds/'+person+'/'+mine()+'/'+id]=item;
  }
  if(Object.keys(updates).length)await update(ref(db),updates);
 };
 const upload=async(file,purpose,chatId='',onProgress=()=>{},people=[],statusId='')=>{
  if(!isAllowedMedia(file)||!isMediaType(file?.type))fail('Unsupported media format.');
  const clean=await compressImage(file);
  if(clean.size>MEDIA_LIMIT)fail('Free RTDB media must be below 245 KB. Photos are compressed; large videos require Firebase Storage.');
  if(purpose==='chat')await requireMember(chatId);
  const id=push(at('crodytoMedia')).key;
  const data=await readBase64(clean);
  if(data.length>340000)fail('Attachment too large for Realtime Database.');
  onProgress(20);
  const allowedTo=Object.fromEntries(people.map(id=>[id,true]));
  const object={owner:mine(),purpose,chatId,mime:clean.type,size:clean.size,
   allowedTo,data,at:Date.now(),...(statusId?{statusId}:{})};
  await set(at('crodytoMedia',id),object);
  onProgress(100);
  return {path:id,type:fileType(clean.type),mime:clean.type,size:clean.size,
   fileName:clean.type==='image/jpeg'&&!/\.jpe?g$/i.test(file.name)?file.name.replace(/\.[^.]*$/,'')+'.jpg':file.name};
 };
 let notificationsEnabled=false;
 const service={
  kind:'realtime-database',loginMode:'password',mediaLimitBytes:MEDIA_LIMIT,
  diagnoseConnection:async()=>{
   const uid=mine(),steps=[];
   const probe=async(name,operation)=>{
    try{
     await operation();
     steps.push({name,ok:true});
    }catch(error){
     steps.push({name,ok:false,reason:String(error?.code||error?.message||'Unknown Firebase error').slice(0,120)});
    }
   };
   await probe('My profile',()=>read('profiles',uid));
   await probe('My chat list',()=>read('userChats',uid));
   await probe('My friends',()=>read('friends',uid));
   await probe('Friend requests',()=>read('requests',uid));
   // User-initiated test only: touch this account's own presence.
   await probe('Database writes',()=>set(at('presence',uid),{state:'online',at:serverTimestamp()}));
   return {projectId:firebaseConfig.projectId,databaseURL:firebaseConfig.databaseURL,
    healthy:steps.every(x=>x.ok),steps};
  },
  authChanged:cb=>onAuthStateChanged(auth,cb),
  signInPassword:(email,password)=>signInWithEmailAndPassword(auth,email,password),
  signInGoogle:()=>signInWithPopup(auth,new GoogleAuthProvider()),
  signOut:()=>signOut(auth),
  resetPassword:email=>sendPasswordResetEmail(auth,email),
  isVerified:()=>Boolean(auth.currentUser?.emailVerified||auth.currentUser?.providerData?.some(p=>p.providerId==='google.com')),
  needsInitialPassword:()=>Boolean(auth.currentUser&&localStorage.getItem('crodyto-signup-await-password')===auth.currentUser.uid),
  setInitialPassword:async password=>{
   if(!auth.currentUser?.emailVerified)fail('Verify your email first.');
   if(localStorage.getItem('crodyto-signup-await-password')!==mine())fail('Verify your registration link first.');
   if(password.length<8)fail('Use a password with at least 8 characters.');
   await updatePassword(auth.currentUser,password);
   localStorage.removeItem('crodyto-signup-await-password');
   return {ok:true};
  },
  sendVerificationForExisting:()=>sendEmailVerification(auth.currentUser),
  reloadVerification:async()=>{await reload(auth.currentUser);if(auth.currentUser.emailVerified)await getIdToken(auth.currentUser,true);return auth.currentUser.emailVerified},
  startVerifiedSignup:async email=>{
   if(!emailOK(email))fail('Enter a valid email address.');
   const url=new URL(location.href);url.hash='';url.search='';url.searchParams.set('signup','1');
   await sendSignInLinkToEmail(auth,email,{url:url.toString(),handleCodeInApp:true});
   localStorage.setItem('crodyto-signup-pending',email);
   localStorage.setItem('crodyto-email-link-pending',email);
   return {sent:true};
  },
  sendEmailLink:async email=>{
   if(!emailOK(email))fail('Enter a valid email address.');
   const url=new URL(location.href);url.hash='';url.search='';
   await sendSignInLinkToEmail(auth,email,{url:url.toString(),handleCodeInApp:true});
   localStorage.setItem('crodyto-email-link-pending',email);
   return {ok:true};
  },
  requestOtp:()=>fail('6-digit email OTP is unavailable without a configured sender. Choose Email Link or Email/Password.'),
  verifyOtp:()=>fail('6-digit OTP is not configured. Choose Email Link or Email/Password.'),
  getProfile:async()=>read('profiles',mine()),
  getUser:id=>read('profiles',id),
  createProfile:async({name,username})=>{
   const handle=normalizeUsername(username),title=asText(name).trim(),id=mine();
   if(!service.isVerified())fail('Verify your email before creating your profile.');
   // Firebase auth.currentUser.emailVerified can change before the cached ID token's
   // email_verified claim refreshes. The RTDB username rule checks that claim.
   await getIdToken(auth.currentUser,true);
   if(service.needsInitialPassword())fail('Set your password first.');
   if(!validUsername(handle)||title.length<2||title.length>60)fail('Invalid display name or username.');
   // Check before reserving a handle; otherwise a repeated onboarding attempt
   // could reserve a second username for an account with an existing profile.
   if(await read('profiles',id))fail('Profile already exists.');
   const result=await runTransaction(at('usernames',handle),old=>old&&old!==id?undefined:id,{applyLocally:false});
   if(!result.committed)fail('Username is already taken.');
   try{
    await set(at('profiles',id),{uid:id,name:title,username:handle,bio:'',avatarPath:'',createdAt:Date.now(),discoverable:false});
   }catch(error){
    // When profile creation fails, release an unlinked reservation so the
    // verified user can retry. Rules refuse deleting a bound username.
    await remove(at('usernames',handle)).catch(err=>console.warn('Username reservation cleanup:',err?.code||err?.message));
    throw error;
   }
   return {ok:true};
  },
  updateProfile:async({name,bio,avatarPath})=>{
   const title=asText(name).trim(),about=asText(bio).trim();
   if(title.length<2||title.length>60||about.length>180)fail('Invalid profile details.');
   await update(at('profiles',mine()),{name:title,bio:about,avatarPath:asText(avatarPath),updatedAt:Date.now()});
  },
  setDiscovery:async enabled=>{
   const connected=await friends();
   const publicConnections=enabled?Object.fromEntries(Object.keys(connected).slice(0,60).map(x=>[x,true])):{};
   await update(at('profiles',mine()),{discoverable:!!enabled,publicConnections});
   return {discoverable:!!enabled};
  },
  // Keep opted-in connection snapshots fresh when accepted friends change.
  // Other users' private friend lists are never read.
  syncDiscoveryConnections:async()=>{
   const profile=await read('profiles',mine());
   if(profile?.discoverable!==true)return {synced:false};
   const connected=Object.keys(await friends()).slice(0,60);
   const current=Object.keys(cleanObject(profile.publicConnections)).filter(id=>profile.publicConnections[id]===true);
   if(connected.length===current.length&&connected.every(id=>current.includes(id)))return {synced:false};
   await update(at('profiles',mine()),{publicConnections:Object.fromEntries(connected.map(id=>[id,true]))});
   return {synced:true};
  },
  getFriendSuggestions:async()=>{
   const connected=Object.keys(await friends()).slice(0,60);
   const [blocked,requests]=await Promise.all([read('blocked',mine()),read('requests',mine())]);
   const profiles={};
   await Promise.all(connected.map(async id=>{
    try{profiles[id]=await read('profiles',id)}catch(error){console.warn('Mutual friend not readable:',error?.code||error?.message)}
   }));
   const candidates=rankFriendsOfFriends(mine(),connected,profiles,Object.keys(cleanObject(blocked)),60);
   const results=await Promise.all(candidates.map(async ({uid,mutualCount})=>{
    try{
     const profile=await read('profiles',uid);
     if(profile?.discoverable!==true||!profile?.username||!profile?.name)return null;
     const state=requests?.[uid]?'incoming':(await service.getFriendRequestState(uid)).status;
     if(state==='friends')return null;
     return {uid,name:profile.name,username:profile.username,avatarPath:profile.avatarPath||'',mutualCount,requestState:state};
    }catch(error){
     console.warn('Suggestion omitted:',error?.code||error?.message);
     return null;
    }
   }));
   return results.filter(Boolean).slice(0,12);
  },
  getStatusPrivacy:privacy,
  saveStatusPrivacy:async changes=>{
   const cfg=normalizeStatusPrivacy(changes),accepted=await friends();
   if([...cfg.closeFriends,...cfg.selectedFriends].some(id=>!accepted[id]))fail('Only accepted friends can see private statuses.');
   await set(at('statusPrivacy',mine()),cfg);return cfg;
  },
  searchUser:async username=>{
   const handle=normalizeUsername(username);
   if(!validUsername(handle))fail('Enter a valid username.');
   const id=await read('usernames',handle);
   if(!id||id===mine())return null;
   return read('profiles',id);
  },
  getFriendRequestState:async target=>{
   const uid=mine();
   if(!target||uid===target)return {status:'none'};
   const friend=await read('friends',uid,target);
   if(friend?.chatId)return {status:'friends',chatId:friend.chatId};
   if(await read('requests',uid,target))return {status:'incoming'};
   // Sender-only child read is authorized by rules even though the recipient
   // owns the request inbox. Never enumerate another account's inbox.
   const pending=await read('requests',target,uid);
   return {status:pending?'pending':'none',sentAt:pending?.at||null};
  },
  withdrawFriendRequest:async target=>{
   const uid=mine();
   if(!target||uid===target)fail('Choose another user.');
   const request=await read('requests',target,uid);
   if(!request)return {status:'none'};
   // A sender may remove only their own still-pending request.
   await remove(at('requests',target,uid));
   return {status:'withdrawn'};
  },
  friendRequest:async target=>{
   const uid=mine();
   if(!target||target===uid)fail('You cannot add yourself.');
   if(await isBlocked(target))fail('Unblock this person first.');
   const state=await service.getFriendRequestState(target);
   if(state.status==='friends')return {status:'already-friends'};
   if(state.status==='pending')return {status:'pending'};
   if(state.status==='incoming'){
    await service.respondFriendRequest(target,true);
    return {status:'accepted'};
   }
   const profile=await read('profiles',uid);
   if(!profile?.name||!profile?.username)fail('Finish your profile before adding friends.');
   await set(at('requests',target,uid),{uid,name:profile.name,username:profile.username,at:Date.now()});
   return {status:'sent'};
  },
  respondFriendRequest:async(sender,accept)=>{
   const recipient=mine();
   let chatId='dm_'+pair(recipient,sender);
   let phase='read incoming request';
   try{
    const request=await read('requests',recipient,sender);
    if(!request){
     // Repeated taps/devices can see a request already accepted successfully.
     const linked=(await friends())[sender];
     if(linked?.chatId)return {ok:true,chatId:linked.chatId,alreadyFriends:true};
     fail('This request is no longer pending. Refresh the Requests tab.');
    }
    if(!accept){
     phase='decline request';
     await remove(at('requests',recipient,sender));
     return {ok:true};
    }
    phase='check blocked users';
    if(await isBlocked(sender))fail('Unblock this user before accepting.');
    const now=Date.now();
    phase='create direct conversation';
    // Reading chats/<id> before membership is forbidden, but our own index is readable.
    const ownIndex=await read('userChats',recipient,chatId);
    if(!ownIndex){
     try{
      await set(at('chats',chatId),{kind:'direct',createdBy:recipient,createdAt:now,title:'',updatedAt:now});
     }catch(error){
      // An earlier attempt (sometimes from the other account) may have reserved
      // this deterministic ID. Do not overwrite or read their private chat.
      // A fresh direct-chat ID is safe because friendship is linked only after
      // both members are granted access and the final atomic update succeeds.
      const denied=/permission[_-]denied/i.test(String(error?.code||'')+' '+String(error?.message||''));
      if(!denied)throw error;
      const existing=await read('chats',chatId).catch(()=>null);
      if(existing?.kind==='direct'&&existing.createdBy===recipient){
       // Our earlier partial acceptance: reuse our own conversation.
      }else{
       phase='create recovered direct conversation';
       const alternate='dm_'+pair(recipient,sender)+'_'+push(at('chats')).key;
       await set(at('chats',alternate),{kind:'direct',createdBy:recipient,createdAt:now,title:'',updatedAt:now});
       chatId=alternate;
      }
     }
    }
    phase='grant chat membership';
    await update(ref(db),{
     ['members/'+chatId+'/'+recipient]:true,
     ['members/'+chatId+'/'+sender]:true
    });
    phase='load display names';
    const meName=(await read('profiles',recipient))?.name||'Friend';
    const senderName=(await read('profiles',sender))?.name||'Friend';
    phase='save both friend lists';
    // Atomic multi-path update: both users are linked before success is reported.
    await update(ref(db),{
     ['friends/'+recipient+'/'+sender]:{chatId,since:now},
     ['friends/'+sender+'/'+recipient]:{chatId,since:now},
     ['userChats/'+recipient+'/'+chatId]:{chatId,kind:'direct',peerUid:sender,title:senderName,lastText:'Say hello 👋',updatedAt:now},
     ['userChats/'+sender+'/'+chatId]:{chatId,kind:'direct',peerUid:recipient,title:meName,lastText:'Say hello 👋',updatedAt:now},
     ['requests/'+recipient+'/'+sender]:null
    });
    return {ok:true,chatId};
   }catch(error){
    const code=String(error?.code||''),message=String(error?.message||'');
    if(/permission[_-]denied/i.test(code+' '+message)){
     const wrapped=new Error('Friend request blocked at '+phase+'. Firebase Realtime Database permissions are outdated or mismatched. Review and publish the updated RTDB rules, then retry.');
     wrapped.code='friend-request/permission-error';
     wrapped.cause=error;
     throw wrapped;
    }
    throw error;
   }
  },
  removeFriend:async peer=>{
   const mineId=mine(),entry=(await friends())[peer];
   if(!entry?.chatId)return {ok:true};
   const c=entry.chatId;
   await update(ref(db),{
    ['friends/'+mineId+'/'+peer]:null,['friends/'+peer+'/'+mineId]:null,
    ['userChats/'+mineId+'/'+c]:null,['userChats/'+peer+'/'+c]:null,
    ['members/'+c+'/'+mineId]:null,['members/'+c+'/'+peer]:null
   });
   return {ok:true};
  },
  blockUser:async(peer,blocked)=>{
   if(blocked){await set(at('blocked',mine(),peer),Date.now());if((await friends())[peer])await service.removeFriend(peer)}
   else await remove(at('blocked',mine(),peer));
  },
  reportUser:async(peer,reason)=>{
   const text=asText(reason).trim();if(text.length<10||text.length>500)fail('Describe the issue in 10–500 characters.');
   await set(push(at('reports')),{by:mine(),about:peer,reason:text,at:Date.now()});return {ok:true};
  },
  // Private self-chat, similar to a personal saved-messages space.
  openMemo:async()=>{
   const user=mine(),chatId='memo_'+user,now=Date.now();
   const current=await read('chats',chatId);
   if(!current)await set(at('chats',chatId),{kind:'memo',title:'Keep Memo',createdBy:user,createdAt:now,updatedAt:now});
   if(!await read('members',chatId,user))await set(at('members',chatId,user),true);
   if(!await read('userChats',user,chatId))await set(at('userChats',user,chatId),{
    chatId,kind:'memo',title:'Keep Memo',lastText:'A private space for your notes',updatedAt:now,lastReadAt:now
   });
   return {chatId};
  },
  createGroup:async(title,others)=>{
   const name=asText(title).trim(),unique=[...new Set(others)].filter(id=>id!==mine());
   if(name.length<2||name.length>60||unique.length<1||unique.length>29)fail('Choose a group name and up to 29 friends.');
   const accepted=await friends();
   if(unique.some(id=>!accepted[id]))fail('Invite accepted friends only.');
   const chatId='group_'+push(at('chats')).key,now=Date.now();
   await set(at('chats',chatId),{kind:'group',title:name,createdBy:mine(),createdAt:now,updatedAt:now});
   const ids=[mine(),...unique],updates={};
   for(const id of ids)updates['members/'+chatId+'/'+id]=true;
   await update(ref(db),updates);
   const rows={};
   for(const id of ids)rows['userChats/'+id+'/'+chatId]={chatId,kind:'group',title:name,lastText:'Group created',updatedAt:now};
   await update(ref(db),rows);return {chatId};
  },
  addGroupMembers:async(chatId,ids)=>{
   const room=await read('chats',chatId);
   if(room?.kind!=='group'||room.createdBy!==mine())fail('Only the group owner can add people.');
   const accepted=await friends(),membersNow=await members(chatId),unique=[...new Set(ids)].filter(id=>!membersNow[id]);
   if(unique.some(id=>!accepted[id])||Object.keys(membersNow).length+unique.length>30)fail('Invite up to 30 accepted friends.');
   const changes={};
   for(const id of unique){
    changes['members/'+chatId+'/'+id]=true;
    changes['userChats/'+id+'/'+chatId]={chatId,kind:'group',title:room.title,lastText:'Added to group',updatedAt:Date.now()};
   }
   await update(ref(db),changes);return {ok:true};
  },
  removeGroupMember:async(chatId,peer)=>{
   const room=await read('chats',chatId);
   if(room?.kind!=='group'||room.createdBy!==mine())fail('Only the group owner can remove members.');
   await update(ref(db),{['members/'+chatId+'/'+peer]:null,['userChats/'+peer+'/'+chatId]:null});return {ok:true};
  },
  leaveGroup:async chatId=>{
   await requireMember(chatId);
   await update(ref(db),{['members/'+chatId+'/'+mine()]:null,['userChats/'+mine()+'/'+chatId]:null});return {ok:true};
  },
  renameGroup:async(chatId,title)=>{
   const room=await read('chats',chatId),name=asText(title).trim();
   if(room?.createdBy!==mine()||room.kind!=='group')fail('Only the group owner can rename.');
   if(name.length<2||name.length>60)fail('Invalid group name.');
   await update(at('chats',chatId),{title:name});
   const users=await members(chatId),updates={};
   for(const id of Object.keys(users))updates['userChats/'+id+'/'+chatId+'/title']=name;
   await update(ref(db),updates);return {ok:true};
  },
  sendMessage:async(chatId,data)=>{
   const people=await recipients(chatId),type=data.type||'text',text=asText(data.text).trim(),now=Date.now();
   if(!['text','image','video','audio','sticker'].includes(type))fail('Unsupported message type.');
   if(type==='sticker'&&(!text||text.length>20))fail('Choose a sticker from the sticker tray.');
   if(type==='text'&&(!text||text.length>4000))fail('Message must contain 1–4000 characters.');
   if(['image','video','audio'].includes(type)&&!data.path)fail('Attachment not found.');
   if(text.length>4000)fail('Media caption cannot exceed 4000 characters.');
   const message={sender:mine(),type,text,at:now,
    ...(['image','video','audio'].includes(type)?{path:data.path,mime:data.mime||'',fileName:data.fileName||'',size:data.size||0}:{})};
   const item=push(at('messages',chatId)),key=item.key;
   const preview=type==='text'?text.slice(0,110):type==='sticker'?'Sticker '+text:text?text.slice(0,110):'Shared '+type;
   // Atomic RTDB fanout: never save the message without updating every
   // participant's inbox. On failure the sender can safely retry.
   const updates={['messages/'+chatId+'/'+key]:message,['chats/'+chatId+'/updatedAt']:now};
   for(const id of people){
    updates['userChats/'+id+'/'+chatId+'/lastText']=preview;
    updates['userChats/'+id+'/'+chatId+'/lastSender']=mine();
    updates['userChats/'+id+'/'+chatId+'/updatedAt']=now;
   }
   await update(ref(db),updates);return {messageId:key};
  },
  editMessage:async(chatId,messageId,text)=>{
   await requireMember(chatId);const message=await read('messages',chatId,messageId),value=asText(text).trim();
   if(message?.sender!==mine()||Date.now()-message.at>900000)fail('You can edit your own messages for 15 minutes.');
   if(!value||value.length>4000)fail('Message text is invalid.');
   await update(at('messages',chatId,messageId),{text:value,editedAt:Date.now()});
  },
  deleteMessage:async(chatId,messageId)=>{
   await requireMember(chatId);const message=await read('messages',chatId,messageId);
   if(message?.sender!==mine())fail('Only your messages can be deleted.');
   await update(at('messages',chatId,messageId),{type:'deleted',text:'',path:null,deletedAt:Date.now()});
  },
  reactToMessage:async(chatId,messageId,emoji)=>{
   await requireMember(chatId);
   const key=encodeURIComponent(asText(emoji));
   if(!key||key.length>40||key.includes('.'))fail('Invalid reaction.');
   const path=at('messages',chatId,messageId,'reactions',key,mine());
   const result=await runTransaction(path,old=>old?null:true,{applyLocally:false});
   return {liked:result.snapshot.val()===true};
  },
  markRead:async chatId=>{
   const now=Date.now();
   await set(at('readReceipts',chatId,mine()),now);
   if(await read('userChats',mine(),chatId))await update(at('userChats',mine(),chatId),{lastReadAt:now});
  },
  setTyping:(chatId,active)=>set(at('typing',chatId,mine()),active?serverTimestamp():null),
  createStatus:async data=>{
   const text=asText(data.text).trim();
   if(!text&&!data.path)fail('Enter status text or select a file.');
   if(text.length>550)fail('Status text must be below 550 characters.');
   const list=await statusViewers();
   const owner=mine(),cfg=await privacy(),id=data.statusId||push(at('stories',owner)).key;
   if(data.statusId){
    if(!data.path)fail('Status attachment is missing.');
    const media=await read('crodytoMedia',data.path);
    if(media?.owner!==owner||media?.purpose!=='status'||media?.statusId!==id)
     fail('Status attachment does not belong to this update.');
   }
   // Firebase RTDB drops empty objects. Keep an author-only audience valid.
   const visibleTo={...Object.fromEntries(list.map(x=>[x,true])),[owner]:true};
   const item={owner:mine(),type:data.type||'text',text,path:data.path||'',mime:data.mime||'',
    audience:cfg.audience,visibleTo,allowReshare:cfg.audience==='friends'&&data.allowReshare===true,
    at:Date.now(),expiresAt:Date.now()+86400000};
   await set(at('stories',owner,id),item);
   let fanoutWarning=false;
   try{await fanout(id,item)}catch(error){
    // The status already exists: throwing would cause duplicate posts on retry.
    fanoutWarning=true;
    console.warn('Status saved, but viewer feed delivery failed:',error?.code||error?.message);
   }
   return {statusId:id,viewerCount:list.length,privateOnly:list.length===0,fanoutWarning};
  },
  deleteStatus:async statusId=>{
   const owner=mine(),item=await read('stories',owner,statusId);
   if(!item)return {ok:true};
   const updates={['stories/'+owner+'/'+statusId]:null};
   // Delete the new linked RTDB attachment too; do not touch media belonging
   // to an original status that another user has reshared.
   if(item.path&&typeof item.path==='string'&&!item.path.includes('/')){
    const media=await read('crodytoMedia',item.path).catch(()=>null);
    if(media?.owner===owner&&media?.purpose==='status'&&media?.statusId===statusId)
     updates['crodytoMedia/'+item.path]=null;
   }
   for(const viewer of Object.keys(item.visibleTo||{})){
    if(viewer===owner)continue;
    updates['statusFeeds/'+viewer+'/'+owner+'/'+statusId]=null;
   }
   await update(ref(db),updates);return {ok:true};
  },
  watchStatuses:(owner,cb)=>watch(owner===mine()?['stories',owner]:['statusFeeds',mine(),owner],cb),
  watchStatusViews:cb=>watch(['statusViews',mine()],cb),
  uploadStatus:async(file,onProgress)=>{
   // The status ID is allocated before media upload. Security Rules can then
   // link access to the actual live story, not merely a stale allowedTo map.
   const statusId=push(at('stories',mine())).key;
   return {...await upload(file,'status','',onProgress,[mine(),...await statusViewers()],statusId),statusId};
  },
  uploadMedia:(chatId,file,onProgress)=>upload(file,'chat',chatId,onProgress),
  uploadAvatar:async file=>{
   if(!file?.type?.startsWith('image/'))fail('Select an image.');
   return (await upload(file,'avatar')).path;
  },
  getMediaUrl:async path=>{
   if(!path)return '';
   if(/^data:(image|audio|video)\//.test(path))return path;
   // Read existing Firebase Storage attachments only; new uploads use RTDB.
   if(/^(avatars|media|stories)\//.test(path)){
    const storage=await import('firebase/storage');
    return storage.getDownloadURL(storage.ref(storage.getStorage(app),path));
   }
   const item=await read('crodytoMedia',path);
   if(!item||!isMediaType(item.mime)||!item.data)fail('Media not found or access denied.');
   return 'data:'+item.mime+';base64,'+item.data;
  },
  viewStatus:async(owner,statusId)=>{
   if(owner===mine())return {ok:true};
   const item=await read('stories',owner,statusId);
   if(!peerStatus(item,mine()))fail('Status has expired or is private.');
   await set(at('statusViews',owner,statusId,mine()),Date.now());return {ok:true};
  },
  likeStatus:async(owner,statusId)=>{
   const path=at('statusLikes',owner,statusId,mine());
   const result=await runTransaction(path,old=>old?null:{uid:mine(),at:Date.now()},{applyLocally:false});
   return {liked:!!result.snapshot.val()};
  },
  commentStatus:async(owner,statusId,text)=>{
   const value=asText(text).trim(),uid=mine(),now=Date.now();
   if(!value||value.length>350)fail('Reply must contain 1–350 characters.');
   if(owner===uid){
    // Replies to your own private status are visible in your Status activity.
    const comment=push(at('statusComments',owner,statusId));
    await set(comment,{author:uid,text:value,at:now});
    return {commentId:comment.key,privateOnly:true};
   }
   const status=await read('stories',owner,statusId);
   if(!status||!peerStatus(status,uid))fail('This status is unavailable or you cannot reply to it.');
   const friend=await read('friends',uid,owner),chatId=friend?.chatId;
   if(!chatId)fail('Accept the friend request to reply in a private conversation.');
   const people=await recipients(chatId);
   if(!people.includes(owner)||!people.includes(uid))fail('The direct conversation is not available.');
   const room=await read('chats',chatId);
   if(room?.kind!=='direct')fail('Status replies can only go to a direct chat.');
   const commentId=push(at('statusComments',owner,statusId)).key;
   const messageId=push(at('messages',chatId)).key;
   const statusPreview=asText(status.text).trim().slice(0,110)||('Shared '+(status.type||'status'));
   // Atomic: the status owner sees the private reply in both activity and
   // their ordinary DM, or neither write succeeds. No duplicate half-posts.
   const updates={
    ['statusComments/'+owner+'/'+statusId+'/'+commentId]:{author:uid,text:value,at:now,chatId,messageId},
    ['messages/'+chatId+'/'+messageId]:{
     sender:uid,type:'text',text:value,at:now,
     statusReply:{owner,statusId,preview:statusPreview}
    },
    ['chats/'+chatId+'/updatedAt']:now
   };
   for(const person of people){
    updates['userChats/'+person+'/'+chatId+'/lastText']='↪ Status reply: '+value.slice(0,91);
    updates['userChats/'+person+'/'+chatId+'/lastSender']=uid;
    updates['userChats/'+person+'/'+chatId+'/updatedAt']=now;
   }
   await update(ref(db),updates);
   return {commentId,messageId,chatId,deliveredToChat:true};
  },
  getStatusEngagement:async(owner,statusId)=>{
   const uid=mine(),own=owner===uid;
   // Only the author sees everyone's private replies. Friends see their own
   // like state; replies live in their private DM, not a public comment wall.
   const [likes,comments]=await Promise.all([
    read('statusLikes',owner,statusId,...(own?[]:[uid])),
    own?read('statusComments',owner,statusId):Promise.resolve(null)
   ]);
   return {likes:own?Object.values(cleanObject(likes)):likes?[likes]:[],
    comments:own?Object.entries(cleanObject(comments)).map(([id,v])=>({id,...v})).sort((a,b)=>a.at-b.at):[]};
  },
  watchStatusActivity:cb=>{
   let likes={},comments={};
   const emit=()=>cb({likes,comments});
   const stops=[
    watch(['statusLikes',mine()],(data,err)=>{if(err)return console.warn('Status likes feed:',err?.code||err?.message);likes=data||{};emit()}),
    watch(['statusComments',mine()],(data,err)=>{if(err)return console.warn('Status replies feed:',err?.code||err?.message);comments=data||{};emit()})
   ];
   return ()=>stops.forEach(stop=>stop?.());
  },
  reshareStatus:async(owner,statusId)=>{
   const original=await read('stories',owner,statusId);
   if(!original||!peerStatus(original,mine())||original.audience!=='friends'||original.allowReshare!==true)fail('Status cannot be reshared.');
   const list=(await audience()).filter(id=>original.visibleTo?.[id]);
   if(!list.length)fail('No eligible viewers for resharing.');
   const id=push(at('stories',mine())).key;
   const item={...original,owner:mine(),audience:'reshared',allowReshare:false,
    visibleTo:Object.fromEntries(list.map(x=>[x,true])),resharedFromOwner:owner,resharedFromStatus:statusId,
    at:Date.now(),expiresAt:Math.min(original.expiresAt,Date.now()+86400000)};
   await set(at('stories',mine(),id),item);await fanout(id,item);return {statusId:id};
  },
  watchInbox:cb=>{
   const previous=new Map();let first=true;
   return watch(['userChats',mine()],cb,items=>{
    const result=cleanObject(items);
    if(!first&&notificationsEnabled&&document.visibilityState==='hidden'&&Notification.permission==='granted'){
     for(const [id,c] of Object.entries(result))if(c.lastSender!==mine()&&c.updatedAt>(previous.get(id)||0)){
      try{new Notification('Crodyto Chats',{body:c.lastText||'New message',tag:id})}catch{}
     }
    }
    first=false;
    for(const [id,c] of Object.entries(result))previous.set(id,c.updatedAt||0);
    return result;
   });
  },
  watchFriends:cb=>watch(['friends',mine()],cb),
  watchRequests:cb=>watch(['requests',mine()],cb),
  watchBlocked:cb=>watch(['blocked',mine()],cb),
  watchMessages:(id,cb)=>onValue(query(at('messages',id),limitToLast(120)),s=>{
   const items=Object.entries(cleanObject(s.val())).map(([id,m])=>({id,...m}));
   cb(items.sort((a,b)=>(a.at||0)-(b.at||0)));
  },err=>cb(null,err)),
  watchReceipts:(id,cb)=>watch(['readReceipts',id],cb),
  watchTyping:(id,cb)=>watch(['typing',id],cb),
  watchMembers:(id,cb)=>watch(['members',id],cb),
  watchChatMeta:(id,cb)=>watch(['chats',id],cb),
  watchPresence:(id,cb)=>watch(['presence',id],cb),
  online:()=>{
   const id=mine(),node=at('presence',id);
   const stop=onValue(at('.info','connected'),snap=>{
    if(snap.val()===true)onDisconnect(node).set({state:'offline',at:serverTimestamp()})
     .then(()=>set(node,{state:'online',at:serverTimestamp()})).catch(console.warn);
   });
   return()=>{stop();set(node,{state:'offline',at:serverTimestamp()}).catch(()=>{})};
  },
  // Read call records from the existing per-chat Firebase calls node.
  // The same source powers the Calls tab and chat timeline; no duplicate writes.
  watchCallHistory:(chatId,cb)=>onValue(at('calls',chatId),snap=>{
   const records=Object.entries(cleanObject(snap.val())).map(([id,call])=>({
    id,callId:id,chatId,...call
   })).filter(call=>call.caller===mine()||call.callee===mine())
    .sort((a,b)=>(b.at||0)-(a.at||0));
   cb(records);
  },err=>cb(null,err)),
  watchIncomingCalls:cb=>watch(['userCalls',mine()],cb),
  acknowledgeCall:async(chatId,callId)=>{
   const c=await read('calls',chatId,callId);
   if(!c||c.callee!==mine()||c.status!=='ringing')return {ok:false};
   await set(at('calls',chatId,callId,'deliveredAt'),Date.now());return {ok:true};
  },
  startCall:async(chatId,type,offer)=>{
   const room=await read('chats',chatId),people=await requireMember(chatId);
   if(room?.kind!=='direct'||Object.keys(people).length!==2)fail('Calls need a direct chat.');
   const callee=Object.keys(people).find(x=>x!==mine());
   if(!['audio','video'].includes(type)||asText(offer).length>30000)fail('Invalid call.');
   const id=push(at('calls',chatId)).key,now=Date.now();
   const item={chatId,caller:mine(),callee,type,offer,status:'ringing',at:now,expiresAt:now+90000};
   await set(at('calls',chatId,id),item);
   await set(at('userCalls',callee,id),{chatId,callId:id,caller:mine(),callee,type,status:'ringing',expiresAt:item.expiresAt});
   return {callId:id};
  },
  watchCall:(chatId,cb,callId='')=>{
   if(!callId)return watch(['calls',chatId],cb,items=>{
    const latest=Object.entries(cleanObject(items)).sort((a,b)=>(b[1]?.at||0)-(a[1]?.at||0))[0];
    return latest?{...latest[1],id:latest[0]}:null;
   });
   return watch(['calls',chatId,callId],cb,item=>item?{...item,id:callId}:null);
  },
  answerCall:async(chatId,callId,answer)=>{
   const c=await read('calls',chatId,callId);
   if(c?.callee!==mine()||c.status!=='ringing')fail('This call is no longer ringing.');
   await update(at('calls',chatId,callId),{answer,status:'answered'});
   await remove(at('userCalls',mine(),callId));return {ok:true};
  },
  addCallCandidate:async(chatId,callId,candidate)=>{
   if(!candidate||asText(candidate).length>4500)fail('Invalid WebRTC candidate.');
   await set(push(at('calls',chatId,callId,'candidates',mine())),candidate);
  },
  endCall:async(chatId,callId,reason)=>{
   const c=await read('calls',chatId,callId);
   if(!c||c.status==='ended')return {ok:true};
   if(![c.caller,c.callee].includes(mine()))fail('This is not your call.');
   const value=reason||((c.status==='answered')?'ended':mine()===c.caller?'cancelled':'declined');
   await update(at('calls',chatId,callId),{status:'ended',endReason:value,endedAt:Date.now()});
   await remove(at('userCalls',c.callee,callId));return {ok:true};
  },
  diagnosePermissions:async()=>{
   const targets=[['Profile','profiles/'+mine()],['Realtime chat list','userChats/'+mine()],['Friends','friends/'+mine()],['Requests','requests/'+mine()],['Incoming calls','userCalls/'+mine()]];
   const result=[];
   for(const [name,path] of targets)try{await get(ref(db,path));result.push({name,ok:true})}
   catch(err){result.push({name,ok:false,code:err.code||'unknown',message:err.message||''})}
   return result;
  },
  registerNotifications:async()=>{
   if(!('Notification' in window))fail('Web notifications not supported.');
   const choice=await Notification.requestPermission();
   if(choice!=='granted')fail('Notifications blocked.');
   notificationsEnabled=true;return true;
  }
 };
 Object.assign(service,createChatExtras({db,uid:mine,read,at,requireMember}));
 return service;
}
