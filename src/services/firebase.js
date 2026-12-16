// Spark-plan messenger backed by Firebase Authentication + Cloud Firestore.
// Deliberately no Cloud Functions or Cloud Storage in the default client.
// Existing users and chatRooms from the original Crodyto Vercel app remain compatible.
import {initializeApp} from 'firebase/app';
import {
 getAuth, onAuthStateChanged, signOut, signInWithEmailAndPassword,
 sendPasswordResetEmail, updatePassword, sendEmailVerification, reload,
 GoogleAuthProvider, signInWithPopup,
 sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, getAdditionalUserInfo,
 browserLocalPersistence, setPersistence
} from 'firebase/auth';
import {
 initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
 addDoc, onSnapshot, query, where, limit, orderBy, arrayUnion, arrayRemove,
 serverTimestamp, runTransaction, writeBatch
} from 'firebase/firestore';
import {isAllowedMedia,fileType,normalizeUsername,validUsername} from '../lib/utils.js';
import {toMs,toProfile,toRoom,toMessage,requestId,mediaAllowed} from './firestore-model.js';
import {normalizeStatusPrivacy,statusAudience} from '../lib/status-privacy.js';

export const firebaseConfig = {
 apiKey:'AIzaSyBTEiOVKMQ_Jn8wikHRSsDm2hrG0zKh4r8',
 authDomain:'crodytolaunchingsoon.firebaseapp.com',
 databaseURL:'https://crodytolaunchingsoon-default-rtdb.asia-southeast1.firebasedatabase.app',
 projectId:'crodytolaunchingsoon',
 storageBucket:'crodytolaunchingsoon.firebasestorage.app',
 messagingSenderId:'473030269256',
 appId:'1:473030269256:web:eba0e265db40a4c122fb7d'
};

const SIZE_LIMIT=440*1024; // Keep entire encoded Firestore media doc well below 1 MiB.
const fail=(message)=>{throw new Error(message)};
const needs=(auth)=>auth.currentUser?.uid||fail('Sign in again.');
const rows=(snap,transform=(id,data)=>({...data,id}))=>Object.fromEntries(snap.docs.map(d=>[d.id,transform(d.id,d.data())]));
const observe=(source,cb,map)=>onSnapshot(source,s=>{try{cb(map(s))}catch(e){cb(null,e)}},e=>cb(null,e));
const mediaMime=/^(image\/(jpeg|png|webp|gif)|audio\/(mpeg|mp4|ogg|webm|wav|x-wav|aac|3gpp)|video\/(mp4|webm|quicktime))$/;
function encodeFile(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Could not read file.'));reader.readAsDataURL(blob)});}
async function shrinkImage(file){
 if(!file.type.startsWith('image/')||file.type==='image/gif')return file;
 if(file.size<=SIZE_LIMIT)return file;
 const bitmap=await createImageBitmap(file),long=Math.max(bitmap.width,bitmap.height),ratio=Math.min(1,1280/long);
 const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(bitmap.width*ratio));cv.height=Math.max(1,Math.round(bitmap.height*ratio));
 cv.getContext('2d').drawImage(bitmap,0,0,cv.width,cv.height);bitmap.close?.();
 for(const quality of [0.8,0.65,0.48,0.3]){
  const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',quality));
  if(blob&&blob.size<=SIZE_LIMIT)return blob;
 }
 fail('Image is too large to share on the free plan. Try a smaller photo.');
}

export async function createService(){
 const app=initializeApp(firebaseConfig);
 const auth=getAuth(app),db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
 await setPersistence(auth,browserLocalPersistence);
 if(isSignInWithEmailLink(auth,location.href)){
  const email=localStorage.getItem('crodyto-email-link-pending')||window.prompt('Enter the email address that received the sign-in link:');
  if(email){try{const signup=localStorage.getItem('crodyto-signup-pending')===email || location.href.includes('signup%3D1') || location.href.includes('signup=1');const credential=await signInWithEmailLink(auth,email,location.href);if(signup||getAdditionalUserInfo(credential)?.isNewUser)localStorage.setItem('crodyto-signup-await-password',credential.user.uid);localStorage.removeItem('crodyto-email-link-pending');localStorage.removeItem('crodyto-signup-pending');history.replaceState({},'',location.pathname)}catch(e){console.warn('Email link login:',e.code||e.message)}}
 }
 const uid=()=>needs(auth),user=key=>doc(db,'users',key),room=id=>doc(db,'chatRooms',id),requests=()=>collection(db,'friendRequests');
 const roomQuery=()=>query(collection(db,'chatRooms'),where('participants','array-contains',uid()),limit(200));
 const fetchRooms=()=>getDocs(roomQuery());
 const getRoom=async chatId=>{const r=await getDoc(room(chatId));if(!r.exists()||!r.data().participants?.includes(uid()))fail('Conversation access denied.');return r.data()};
 const blockedUser=(owner,target)=>doc(db,'blocks',owner,'people',target);
 const getRelations=async()=>{
  const snaps=await fetchRooms(),map={};
  for(const r of snaps.docs){const data=r.data();if(data.type==='direct'&&data.participants?.length===2&&!data.hiddenFor?.includes(uid())){
   const peer=data.participants.find(x=>x!==uid());if(peer)map[peer]={chatId:r.id};
  }}return map;
 };
 const friendsOf=async()=>Object.keys(await getRelations());
 const needFriends=async targets=>{const known=await friendsOf();if(targets.some(x=>!known.includes(x)))fail('Only accepted friends can be invited.');};
 const upload=async(file,purpose,chatId='',onProgress=()=>{},audienceOverride=null)=>{
  if(!isAllowedMedia(file))fail('Unsupported media. Choose an image, audio or video file.');
  const clean=await shrinkImage(file);
  if(clean.size>SIZE_LIMIT)fail('On the Spark free plan, files must be under 440 KB. Photos are automatically compressed; large videos need external media storage.');
  const data=await encodeFile(clean);if(data.length>650000)fail('File exceeds the safe Firestore attachment limit.');
  const owner=uid(),kind=fileType(clean.type);onProgress(20);
  const allowedTo=purpose==='status'?(audienceOverride??await friendsOf()):[];
  const ref=doc(collection(db,'crodytoMedia'));
  await setDoc(ref,{owner,purpose,chatId,allowedTo,mime:clean.type,kind,size:clean.size,data,at:Date.now()});
  onProgress(100);const fileName=kind==='image'&&clean.type==='image/jpeg'&&!/\.jpe?g$/i.test(file.name)?file.name.replace(/\.[^.]+$/,'')+'.jpg':file.name;return {path:ref.id,type:kind,fileName,mime:clean.type,size:clean.size};
 };
 let notificationsEnabled=false;
 return {
  kind:'firestore',loginMode:'password',mediaLimitBytes:SIZE_LIMIT,
  authChanged:cb=>onAuthStateChanged(auth,cb),
  signInPassword:(email,password)=>signInWithEmailAndPassword(auth,email,password),
  // Firebase Email Link verifies the inbox and creates the Auth user ONLY on completion.
  // Unlike sending a numeric email OTP, this needs no custom sender or Cloud Function.
  startVerifiedSignup:async email=>{
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid email address.');
   const url=new URL(location.href);url.hash='';url.search='';url.searchParams.set('signup','1');
   await sendSignInLinkToEmail(auth,email,{url:String(url),handleCodeInApp:true});
   localStorage.setItem('crodyto-email-link-pending',email);
   localStorage.setItem('crodyto-signup-pending',email);
   return {sent:true};
  },
  needsInitialPassword:()=>Boolean(auth.currentUser && localStorage.getItem('crodyto-signup-await-password')===auth.currentUser.uid),
  setInitialPassword:async password=>{
   if(!auth.currentUser?.emailVerified)fail('Verify your email address first.');
   if(localStorage.getItem('crodyto-signup-await-password')!==auth.currentUser.uid)fail('Verify your registration link first.');
   if(String(password).length<8)fail('Password must have at least 8 characters.');
   await updatePassword(auth.currentUser,password);
   localStorage.removeItem('crodyto-signup-await-password');
   return {ok:true};
  },
  isVerified:()=>Boolean(auth.currentUser?.emailVerified || auth.currentUser?.providerData?.some(p=>p.providerId==='google.com')),
  sendVerificationForExisting:async()=>{if(!auth.currentUser)fail('Sign in first.');await sendEmailVerification(auth.currentUser);return {ok:true}},
  reloadVerification:async()=>{if(!auth.currentUser)fail('Sign in first.');await reload(auth.currentUser);return auth.currentUser.emailVerified},
  resetPassword:email=>sendPasswordResetEmail(auth,email),
  signInGoogle:()=>signInWithPopup(auth,new GoogleAuthProvider()),
  sendEmailLink:async email=>{
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Enter a valid email.');
   const url=new URL(location.href);url.search='';url.hash='';
   await sendSignInLinkToEmail(auth,email,{url:String(url),handleCodeInApp:true});localStorage.setItem('crodyto-email-link-pending',email);return {ok:true};
  },
  requestOtp:()=>fail('Six-digit OTP requires a paid email backend. Use Email + Password, Google, or Email Link.'),
  verifyOtp:()=>fail('Six-digit OTP is not enabled. Use Email + Password.'),
  signOut:()=>signOut(auth),
  getProfile:async()=>{const s=await getDoc(user(uid()));return s.exists()?toProfile(uid(),s.data()):null},
  getUser:async id=>{const s=await getDoc(user(id));return s.exists()?toProfile(id,s.data()):null},
  createProfile:async ({name,username})=>{
   const handle=normalizeUsername(username),title=String(name||'').trim();
   if(!validUsername(handle)||title.length<2||title.length>60)fail('Invalid name or username.');
   const myId=uid();if(!auth.currentUser?.emailVerified)fail('Verify your email address before creating a profile.');if(localStorage.getItem('crodyto-signup-await-password')===myId)fail('Set your password to complete verification.');const existing=await getDocs(query(collection(db,'users'),where('username','==',handle),limit(2)));
   if(existing.docs.some(d=>d.id!==myId))fail('That username is taken.');
   await runTransaction(db,async tx=>{
    const me=await tx.get(user(myId));if(me.exists())fail('Profile already exists.');
    const lock=doc(db,'crodytoHandles',handle);const held=await tx.get(lock);if(held.exists()&&held.data().uid!==myId)fail('That username is taken.');
    tx.set(lock,{uid:myId});tx.set(user(myId),{uid:myId,username:handle,name:title,bio:'',description:'',createdAt:Date.now(),isSetupComplete:true});
   });
   return {ok:true};
  },
  setDiscovery:async enabled=>{
   const me=uid();const visible=[];
   if(enabled){
    const ids=Object.keys(await getRelations()).slice(0,50);
    for(const peer of ids){const p=await getDoc(user(peer));if(p.exists()&&p.data().discoverable===true)visible.push(peer)}
   }
   await updateDoc(user(me),{discoverable:Boolean(enabled),publicConnections:visible,updatedAt:Date.now()});
   return {discoverable:Boolean(enabled)};
  },
  getFriendSuggestions:async()=>{
   const own=new Set([uid(),...Object.keys(await getRelations())]);
   const ranked=new Map();
   const friendIds=[...own].filter(x=>x!==uid()).slice(0,30);
   for(const peer of friendIds){
    const snap=await getDoc(user(peer));if(!snap.exists()||snap.data().discoverable!==true)continue;
    for(const candidate of (snap.data().publicConnections||[]).slice(0,50)){
     if(!own.has(candidate)&&typeof candidate==='string'&&candidate.length<160){
      const record=ranked.get(candidate)||{uid:candidate,mutual:[]};record.mutual.push(peer);ranked.set(candidate,record);
     }
    }
   }
   const suggestions=[];
   for(const item of [...ranked.values()].sort((a,b)=>b.mutual.length-a.mutual.length).slice(0,15)){
    const p=await getDoc(user(item.uid));const blocked=await getDoc(blockedUser(uid(),item.uid));
    if(p.exists()&&p.data().discoverable===true&&!blocked.exists()){
     suggestions.push({uid:item.uid,username:p.data().username||'',name:p.data().name||p.data().username||'Member',mutualCount:item.mutual.length,via:item.mutual.map(x=>x)});
    }
   }
   return suggestions;
  },
  updateProfile:async ({name,bio,avatarPath})=>{
   const title=String(name||'').trim(),text=String(bio||'').trim();if(title.length<2||title.length>60||text.length>180)fail('Invalid profile details.');
   await updateDoc(user(uid()),{name:title,bio:text,description:text,avatarPath:String(avatarPath||''),updatedAt:Date.now()});
  },
  searchUser:async username=>{
   const handle=normalizeUsername(username);if(!validUsername(handle))fail('Enter a valid username.');
   const s=await getDocs(query(collection(db,'users'),where('username','==',handle),limit(2)));
   const found=s.docs.find(d=>d.id!==uid());return found?toProfile(found.id,found.data()):null;
  },
  friendRequest:async target=>{
   const me=uid();if(me===target)fail('Cannot add yourself.');
   const existing=await getRelations();if(existing[target])return {status:'already-friends'};
   // A person's private block list is NOT readable by other users. Firestore rules
   // check both block directions during friend-request creation instead.
   const mine=await getDoc(blockedUser(me,target));
   if(mine.exists())fail('Unblock this user before sending a friend request.');
   const id=requestId(me,target),ref=doc(db,'friendRequests',id),before=await getDoc(ref);
   if(before.exists()){
    const data=before.data();
    if(data.status==='accepted'){await ensureDirect(target);return {status:'already-friends'};}
    if(data.status==='pending'&&data.sender===target){await updateDoc(ref,{status:'accepted',updatedAt:Date.now()});await ensureDirect(target);return {status:'accepted'};}
    if(data.status==='pending')return {status:'sent'};
    if(data.sender!==me)fail('Ask this person to send a new request.');
    await updateDoc(ref,{status:'pending',updatedAt:Date.now()});return {status:'sent'};
   }
   await setDoc(ref,{sender:me,receiver:target,status:'pending',at:Date.now(),updatedAt:Date.now()});return {status:'sent'};
  },
  respondFriendRequest:async (sender,accept)=>{
   const me=uid(),ref=doc(db,'friendRequests',requestId(me,sender));const s=await getDoc(ref);
   if(!s.exists()||s.data().receiver!==me||s.data().sender!==sender||s.data().status!=='pending')fail('Friend request is no longer available.');
   await updateDoc(ref,{status:accept?'accepted':'declined',updatedAt:Date.now()});
   if(accept)await ensureDirect(sender);return {ok:true};
  },
  removeFriend:async peer=>{
   const existing=await getRelations();const chatId=existing[peer]?.chatId;if(chatId)await updateDoc(room(chatId),{hiddenFor:arrayUnion(uid())});
   return {ok:true};
  },
  blockUser:async (peer,blocked)=>{
   const ref=blockedUser(uid(),peer);
   if(blocked){await setDoc(ref,{at:Date.now()});await thisHidePeer(peer)}else await deleteDoc(ref);
  },
  reportUser:async (peer,reason)=>{
   const text=String(reason||'').trim();if(text.length<10||text.length>500)fail('Describe the issue in 10–500 characters.');
   await addDoc(collection(db,'crodytoReports'),{reporter:uid(),target:peer,reason:text,at:Date.now()});
   return {ok:true};
  },
  createGroup:async (title,uids)=>{
   const name=String(title||'').trim(),unique=[...new Set(uids.filter(x=>x!==uid()))];
   if(name.length<2||name.length>60||unique.length<1||unique.length>29)fail('Choose a name and 1–29 friends.');
   await needFriends(unique);
   const me=uid();const ref=doc(collection(db,'chatRooms'));
   await setDoc(ref,{type:'group',groupName:name,participants:[me,...unique],createdBy:me,admins:[me],createdAt:serverTimestamp(),updatedAt:Date.now(),lastText:'Group created',lastSender:me});
   return {chatId:ref.id};
  },
  addGroupMembers:async (chatId,uids)=>{
   const data=await getRoom(chatId);if(data.type!=='group'||data.createdBy!==uid())fail('Only the group creator can add members.');
   const invited=[...new Set(uids)].filter(x=>x!==uid());await needFriends(invited);
   if(new Set([...data.participants,...invited]).size>30)fail('Group member limit is 30.');
   await updateDoc(room(chatId),{participants:arrayUnion(...invited)});return {ok:true};
  },
  leaveGroup:async chatId=>{const data=await getRoom(chatId);if(data.type!=='group')fail('Not a group.');await updateDoc(room(chatId),{participants:arrayRemove(uid())});return {ok:true}},
  removeGroupMember:async (chatId,target)=>{const data=await getRoom(chatId);if(data.createdBy!==uid()||data.type!=='group')fail('Group creator access required.');await updateDoc(room(chatId),{participants:arrayRemove(target),admins:arrayRemove(target)});return {ok:true}},
  renameGroup:async (chatId,title)=>{const data=await getRoom(chatId);if(data.createdBy!==uid())fail('Only the creator can rename this group.');if(String(title).trim().length<2||String(title).length>60)fail('Invalid group name.');await updateDoc(room(chatId),{groupName:String(title).trim()});return {ok:true}},
  sendMessage:async(chatId,data)=>{
   await getRoom(chatId);const me=uid(),type=data.type||'text',text=String(data.text||'');
   if(!['text','image','video','audio'].includes(type))fail('Unsupported message type.');
   if(type==='text'&&(!text.trim()||text.length>4000))fail('Message must contain 1–4000 characters.');
   if(type!=='text'&&!data.path)fail('Missing media attachment.');
   const message={senderId:me,text:type==='text'?text.trim():'',type,
    timestamp:serverTimestamp(),at:Date.now(),seenBy:[me],...(type==='text'?{}:{path:data.path,mime:data.mime||'',fileName:data.fileName||'',size:data.size||0})};
   const batch=writeBatch(db),msgRef=doc(collection(db,'chatRooms',chatId,'messages'));
   batch.set(msgRef,message);
   batch.update(room(chatId),{lastText:type==='text'?text.trim().slice(0,110):`Shared ${type}`,lastSender:me,updatedAt:Date.now()});
   await batch.commit();return {messageId:msgRef.id};
  },
  editMessage:async(chatId,messageId,text)=>{
   await getRoom(chatId);const ref=doc(db,'chatRooms',chatId,'messages',messageId),s=await getDoc(ref);
   if(!s.exists()||s.data().senderId!==uid()||Date.now()-toMs(s.data().timestamp,s.data().at)>900000)fail('You can only edit your messages within 15 minutes.');
   const value=String(text||'').trim();if(!value||value.length>4000)fail('Invalid message text.');
   await updateDoc(ref,{text:value,editedAt:Date.now()});
  },
  deleteMessage:async(chatId,messageId)=>{
   await getRoom(chatId);const ref=doc(db,'chatRooms',chatId,'messages',messageId),s=await getDoc(ref);
   if(!s.exists()||s.data().senderId!==uid())fail('Only your messages can be deleted.');
   await updateDoc(ref,{type:'deleted',text:'',path:'',deletedAt:Date.now()});
  },
  reactToMessage:async(chatId,messageId,emoji)=>{
   await getRoom(chatId);const value=encodeURIComponent(String(emoji||''));if(!value||value.length>40)fail('Invalid reaction.');
   const ref=doc(db,'chatRooms',chatId,'messages',messageId),me=uid();
   await runTransaction(db,async tx=>{const s=await tx.get(ref);if(!s.exists())fail('Message unavailable.');const reactions=s.data().reactions||{};
    const group={...(reactions[value]||{})};group[me]=!group[me];tx.update(ref,{[`reactions.${value}`]:group});});
  },
  markRead:async chatId=>{await updateDoc(room(chatId),{[`readReceipts.${uid()}`]:Date.now()})},
  setTyping:async(chatId,active)=>{await updateDoc(room(chatId),{[`typingAt.${uid()}`]:active?Date.now():0})},
  getStatusPrivacy:async()=>{
   const snapshot=await getDoc(doc(db,'crodytoPrivacy',uid()));
   return normalizeStatusPrivacy(snapshot.exists()?snapshot.data():{});
  },
  saveStatusPrivacy:async changes=>{
   const friends=new Set(await friendsOf()),settings=normalizeStatusPrivacy(changes);
   if(settings.closeFriends.some(id=>!friends.has(id))||settings.selectedFriends.some(id=>!friends.has(id)))
    fail('Only accepted friends can be selected.');
   await setDoc(doc(db,'crodytoPrivacy',uid()),settings);
   return settings;
  },
  createStatus:async data=>{
   const me=uid(),text=String(data.text||'').trim();
   if(!text&&!data.path)fail('Write something or choose an attachment.');
   if(text.length>550)fail('Status is too long.');
   const snapshot=await getDoc(doc(db,'crodytoPrivacy',me));
   const privacy=normalizeStatusPrivacy(snapshot.exists()?snapshot.data():{});
   const visibleTo=statusAudience(await friendsOf(),privacy);
   if(!visibleTo.length)fail('No viewers selected. Add close friends or choose All friends.');
   const ref=doc(collection(db,'crodytoStatuses',me,'items'));
   await setDoc(ref,{owner:me,type:data.type||'text',text,path:data.path||'',mime:data.mime||'',visibleTo,
    audience:privacy.audience,allowReshare:privacy.audience==='friends'&&data.allowReshare===true,
    at:Date.now(),expiresAt:Date.now()+86400000});
   return {statusId:ref.id};
  },
  likeStatus:async(owner,statusId)=>{
   const ref=doc(db,'crodytoStatuses',owner,'items',statusId,'likes',uid()),snap=await getDoc(ref);
   if(snap.exists()){await deleteDoc(ref);return {liked:false};}
   await setDoc(ref,{uid:uid(),at:Date.now()});return {liked:true};
  },
  commentStatus:async(owner,statusId,text)=>{
   const value=String(text||'').trim();
   if(!value||value.length>350)fail('Write a comment of 1–350 characters.');
   const ref=doc(collection(db,'crodytoStatuses',owner,'items',statusId,'comments'));
   await setDoc(ref,{author:uid(),text:value,at:Date.now()});
   return {commentId:ref.id};
  },
  getStatusEngagement:async(owner,statusId)=>{
   const base=['crodytoStatuses',owner,'items',statusId];
   const [likes,comments]=await Promise.all([
    getDocs(query(collection(db,...base,'likes'),limit(250))),
    getDocs(query(collection(db,...base,'comments'),orderBy('at','asc'),limit(100)))
   ]);
   return {likes:likes.docs.map(d=>({uid:d.id,...d.data()})),
    comments:comments.docs.map(d=>({id:d.id,...d.data()}))};
  },
  reshareStatus:async(owner,statusId)=>{
   if(owner===uid())fail('Use Add status to share your own update.');
   const original=await getDoc(doc(db,'crodytoStatuses',owner,'items',statusId));
   if(!original.exists())fail('Status not available.');
   const post=original.data();
   if(post.allowReshare!==true||post.audience!=='friends'||post.expiresAt<=Date.now()||
    !Array.isArray(post.visibleTo)||!post.visibleTo.includes(uid()))fail('This status cannot be reshared.');
   const prefs=await getDoc(doc(db,'crodytoPrivacy',uid()));
   const audience=statusAudience(await friendsOf(),prefs.exists()?prefs.data():{});
   const visibleTo=audience.filter(id=>post.visibleTo.includes(id));
   if(!visibleTo.length)fail('Your selected audience cannot view the original status.');
   const ref=doc(collection(db,'crodytoStatuses',uid(),'items'));
   await setDoc(ref,{owner:uid(),type:post.type,text:post.text||'',path:post.path||'',mime:post.mime||'',
    visibleTo,audience:'reshared',allowReshare:false,resharedFromOwner:owner,resharedFromStatus:statusId,
    at:Date.now(),expiresAt:Math.min(Date.now()+86400000,post.expiresAt)});
   return {statusId:ref.id};
  },
  viewStatus:async(owner,statusId)=>{
   const me=uid();if(owner===me)return {ok:true};
   const status=await getDoc(doc(db,'crodytoStatuses',owner,'items',statusId));
   if(!status.exists()||!mediaAllowed(status.data(),me,Date.now()))fail('Status is no longer available.');
   await setDoc(doc(db,'crodytoStatusViews',owner,'seen',`${statusId}_${me}`),{viewer:me,statusId,at:Date.now()});return {ok:true};
  },
  deleteStatus:async statusId=>{await deleteDoc(doc(db,'crodytoStatuses',uid(),'items',statusId));return {ok:true}},
  watchStatuses:(owner,cb)=>{
   const q=owner===uid()?collection(db,'crodytoStatuses',owner,'items'):
    query(collection(db,'crodytoStatuses',owner,'items'),where('visibleTo','array-contains',uid()));
   return observe(q,cb,s=>rows(s,(id,x)=>({...x,id})))},
  watchStatusViews:cb=>observe(collection(db,'crodytoStatusViews',uid(),'seen'),cb,s=>{
   const map={};for(const d of s.docs){const item=d.data();if(!map[item.statusId])map[item.statusId]={};map[item.statusId][item.viewer]=item.at}return map;
  }),
  uploadStatus:async(file,onProgress)=>{const snap=await getDoc(doc(db,'crodytoPrivacy',uid()));const audience=statusAudience(await friendsOf(),snap.exists()?snap.data():{});return upload(file,'status','',onProgress,audience);},
  uploadMedia:(chatId,file,onProgress)=>upload(file,'chat',chatId,onProgress),
  uploadAvatar:async file=>(await upload(file,'avatar','',()=>{})).path,
  getMediaUrl:async path=>{
   if(!path)return '';
   if(/^data:(image|audio|video)\//.test(path))return path;
   const s=await getDoc(doc(db,'crodytoMedia',path));if(!s.exists())fail('Media file unavailable.');
   const data=s.data();if(!mediaMime.test(data.mime)||!data.data)fail('Media format unsupported.');return `data:${data.mime};base64,${data.data}`;
  },
  watchInbox:cb=>{
   const seen=new Map();let initialized=false;
   return observe(roomQuery(),cb,s=>{
    const map={};
    for(const d of s.docs){
     const item=toRoom(d.id,d.data(),uid());if(item.hidden)continue;
     map[d.id]=item;
     if(initialized && notificationsEnabled && item.updatedAt>(seen.get(d.id)||0)
       && item.lastSender!==uid() && document.visibilityState==='hidden' && Notification.permission==='granted'){
      try{new Notification('Crodyto Chats',{body:item.lastText||'New message',tag:d.id})}catch{}
     }
     seen.set(d.id,item.updatedAt);
    }
    initialized=true;return map;
   });
  },
  watchFriends:cb=>observe(roomQuery(),cb,s=>{
   const map={};for(const d of s.docs){const x=d.data();if(x.type==='direct'&&x.participants?.length===2&&!x.hiddenFor?.includes(uid())){const peer=x.participants.find(x=>x!==uid());if(peer)map[peer]={chatId:d.id};}}return map;
  }),
  watchRequests:cb=>observe(query(requests(),where('receiver','==',uid()),limit(100)),cb,s=>{
   const map={};for(const d of s.docs){const x=d.data();if(x.status==='pending')map[x.sender]={uid:x.sender,at:x.at};}return map;
  }),
  watchBlocked:cb=>observe(collection(db,'blocks',uid(),'people'),cb,s=>rows(s,(_id,data)=>data.at||Date.now())),
  watchMessages:(chatId,cb)=>observe(query(collection(db,'chatRooms',chatId,'messages'),orderBy('timestamp','desc'),limit(120)),cb,s=>s.docs.map(d=>toMessage(d.id,d.data())).sort((a,b)=>a.at-b.at)),
  watchReceipts:(chatId,cb)=>observe(room(chatId),cb,s=>s.data()?.readReceipts||{}),
  watchTyping:(chatId,cb)=>observe(room(chatId),cb,s=>s.data()?.typingAt||{}),
  watchMembers:(chatId,cb)=>observe(room(chatId),cb,s=>Object.fromEntries((s.data()?.participants||[]).map(id=>[id,true]))),
  watchChatMeta:(chatId,cb)=>observe(room(chatId),cb,s=>({title:s.data()?.groupName||'',createdBy:s.data()?.createdBy||'',...(s.data()||{})})),
  watchPresence:(id,cb)=>observe(user(id),cb,s=>({state:s.data()?.isOnline?'online':'offline',at:toMs(s.data()?.lastSeen)})),
  online:()=>{
   const me=uid();updateDoc(user(me),{isOnline:true,lastSeen:Date.now()}).catch(()=>{});
   const hide=()=>updateDoc(user(me),{isOnline:false,lastSeen:Date.now()}).catch(()=>{});
   const onVisibility=()=>{if(document.visibilityState==='visible')updateDoc(user(me),{isOnline:true,lastSeen:Date.now()}).catch(()=>{});else hide()};
   document.addEventListener('visibilitychange',onVisibility);
   return()=>{document.removeEventListener('visibilitychange',onVisibility);hide()};
  },
  watchIncomingCalls:cb=>observe(collection(db,'crodytoInvites',uid(),'items'),cb,s=>{
   const map={};for(const d of s.docs){const x=d.data();if(x.status==='ringing'&&x.expiresAt>Date.now())map[d.id]={chatId:x.chatId,callId:x.callId,type:x.type,caller:x.caller};}return map;
  }),
  acknowledgeCall:async(chatId,callId)=>{
   const ref=doc(db,'chatRooms',chatId,'calls',callId),snapshot=await getDoc(ref);
   if(!snapshot.exists())return {ok:false};
   const call=snapshot.data();
   if(call.callee!==uid()||call.status!=='ringing'||(call.expiresAt&&call.expiresAt<=Date.now()))return {ok:false};
   if(!call.deliveredAt)await updateDoc(ref,{deliveredAt:serverTimestamp()});
   return {ok:true};
  },
  watchCall:(chatId,cb,activeCallId='')=>{
   // Watch the exact active call. A newer invitation in the same chat must
   // never steal this listener and leave either peer stuck on a call screen.
   let stopIce=()=>{},lastId='',call=null,candidates={};
   const source=activeCallId
    ?doc(db,'chatRooms',chatId,'calls',activeCallId)
    :query(collection(db,'chatRooms',chatId,'calls'),orderBy('at','desc'),limit(1));
   const stop=onSnapshot(source,snap=>{
    const item=activeCallId?(snap.exists()?snap:null):snap.docs[0];
    if(!item){stopIce();stopIce=()=>{};call=null;cb(null);return;}
    if(item.id!==lastId){stopIce();lastId=item.id;candidates={};call={...item.data(),id:item.id};
     stopIce=onSnapshot(collection(db,'chatRooms',chatId,'calls',lastId,'candidates'),ice=>{
      const next={};for(const d of ice.docs){const x=d.data();if(!next[x.sender])next[x.sender]={};next[x.sender][d.id]=x.value;}
      candidates=next;cb({...call,candidates});
     },error=>console.warn('ICE listener',error.code||error.message));
    }else call={...item.data(),id:item.id};cb({...call,candidates});
   },err=>console.warn('Call listener',err.code||err.message));
   return()=>{stop();stopIce()};
  },
  startCall:async(chatId,type,offer)=>{
   const data=await getRoom(chatId);if(data.type!=='direct'||data.participants.length!==2)fail('Calls are available in direct conversations only.');
   if(!['audio','video'].includes(type)||String(offer).length>30000)fail('Invalid call request.');
   const me=uid(),callee=data.participants.find(x=>x!==me),ref=doc(collection(db,'chatRooms',chatId,'calls'));
   const invite=doc(db,'crodytoInvites',callee,'items',ref.id),batch=writeBatch(db);
   batch.set(ref,{chatId,caller:me,callee,type,offer,status:'ringing',at:Date.now(),expiresAt:Date.now()+90000});
   batch.set(invite,{caller:me,callee,chatId,callId:ref.id,type,status:'ringing',expiresAt:Date.now()+90000});await batch.commit();return {callId:ref.id};
  },
  answerCall:async(chatId,callId,answer)=>{
   const s=await getDoc(doc(db,'chatRooms',chatId,'calls',callId));if(!s.exists()||s.data().callee!==uid()||s.data().status!=='ringing')fail('Call is no longer ringing.');
   const batch=writeBatch(db);batch.update(s.ref,{status:'answered',answer});batch.delete(doc(db,'crodytoInvites',uid(),'items',callId));await batch.commit();return {ok:true};
  },
  addCallCandidate:async(chatId,callId,candidate)=>{
   if(!candidate||String(candidate).length>4500)fail('Invalid ICE candidate.');
   await addDoc(collection(db,'chatRooms',chatId,'calls',callId,'candidates'),{sender:uid(),value:candidate,at:Date.now()});
  },
  endCall:async(chatId,callId,requestedReason)=>{
   const ref=doc(db,'chatRooms',chatId,'calls',callId),snapshot=await getDoc(ref);
   if(!snapshot.exists()||snapshot.data().status==='ended')return;
   const call=snapshot.data(),me=uid();
   if(![call.caller,call.callee].includes(me))fail('Not part of this call.');
   const fallback=call.status==='answered'?'ended':me===call.caller?'cancelled':'declined';
   const reason=requestedReason||fallback;
   const allowed=call.status==='answered'?['ended']:me===call.caller?['missed','cancelled']:['declined','busy'];
   if(!allowed.includes(reason))fail('Invalid call end reason.');
   const batch=writeBatch(db);batch.update(ref,{status:'ended',endReason:reason,endedAt:Date.now()});
   batch.delete(doc(db,'crodytoInvites',call.callee,'items',callId));await batch.commit();
  },
  diagnosePermissions:async()=>{
   const me=uid();
   const tests=[
    ['My profile',()=>getDoc(user(me))],
    ['Username search',()=>getDocs(query(collection(db,'users'),limit(1)))],
    ['Chat list',()=>getDocs(roomQuery())],
    ['Incoming friend requests',()=>getDocs(query(requests(),where('receiver','==',me),limit(1)))],
    ['Private block list',()=>getDocs(query(collection(db,'blocks',me,'people'),limit(1)))],
    ['My statuses',()=>getDocs(query(collection(db,'crodytoStatuses',me,'items'),limit(1)))],
    ['Incoming calls',()=>getDocs(query(collection(db,'crodytoInvites',me,'items'),limit(1)))],
    ['New friend request lookup',()=>getDoc(doc(db,'friendRequests',requestId(me,'crodyto-permission-test-placeholder')))]
   ];
   const report=[];
   for(const [name,probe] of tests){
    try{await probe();report.push({name,ok:true})}
    catch(err){report.push({name,ok:false,code:String(err.code||'unknown'),message:String(err.message||'')})}
   }
   return report;
  },
  registerNotifications:async()=>{
   if(!('Notification' in window))fail('Browser notifications are not supported here.');
   const choice=await Notification.requestPermission();if(choice!=='granted')fail('Notifications were not allowed.');
   // A browser-local alert: no push/FCM without a sender backend.
   notificationsEnabled=true;return true;
  }
 };
 async function ensureDirect(peer){
  const rooms=await getRelations();if(rooms[peer])return rooms[peer].chatId;
  const ref=doc(db,'chatRooms',`dm_${requestId(uid(),peer)}`);
  await setDoc(ref,{type:'direct',participants:[uid(),peer],createdAt:serverTimestamp(),updatedAt:Date.now(),lastText:'Say hello 👋',lastSender:uid()},{merge:true});
  return ref.id;
 }
 async function thisHidePeer(peer){const existing=await getRelations();const id=existing[peer]?.chatId;if(id)await updateDoc(room(id),{hiddenFor:arrayUnion(uid())});}
}
