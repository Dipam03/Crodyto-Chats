const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {defineSecret}=require('firebase-functions/params');
const admin=require('firebase-admin');
const {sendOtpEmail}=require('./lib/email.cjs');
const crypto=require('node:crypto');
const v=require('./lib/validate.cjs');
const statusModel=require('./lib/status.cjs');

admin.initializeApp({databaseURL:'https://crodytolaunchingsoon-default-rtdb.asia-southeast1.firebasedatabase.app',storageBucket:'crodytolaunchingsoon.firebasestorage.app'});
const db=admin.database();
const fdb=admin.firestore();
const OTP_SECRET=defineSecret('OTP_SECRET');
const RESEND_API_KEY=defineSecret('RESEND_API_KEY');
const RESEND_FROM=defineSecret('RESEND_FROM');
// A missing or inaccessible Secret Manager secret used to surface as a generic
// functions/internal error before OTP delivery even began.
function otpSecret(param, name) {
 let value;
 try { value=param.value(); }
 catch(err) {
  console.error(`[OTP configuration] Cannot read ${name}:`,err?.code||err?.message||'unknown');
  fail('failed-precondition','Email login is not configured on this server.');
 }
 if(typeof value!=='string'||!value.trim()) {
  console.error(`[OTP configuration] ${name} is missing or empty`);
  fail('failed-precondition','Email login is not configured on this server.');
 }
 return value.trim();
}
function otpSettings(withEmail=false) {
 const secret=otpSecret(OTP_SECRET,'OTP_SECRET');
 if(secret.length<32){
  console.error('[OTP configuration] OTP_SECRET is too short');
  fail('failed-precondition','Email login has an invalid server configuration.');
 }
 if(!withEmail)return {secret};
 const apiKey=otpSecret(RESEND_API_KEY,'RESEND_API_KEY');
 const from=otpSecret(RESEND_FROM,'RESEND_FROM');
 if(!/^re_[a-zA-Z0-9_\-]{8,}$/.test(apiKey) || !/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(from.match(/<([^<>]+)>/)?.[1]||from)) {
  console.error('[OTP configuration] Resend API key or verified sender format invalid');
  fail('failed-precondition','Email service is not configured.');
 }
 return {secret,apiKey,from};
}
function otpServiceFailure(label,err) {
 if(err instanceof HttpsError)throw err;
 console.error(`[OTP ${label}]`,err);
 fail('unavailable','Email login is temporarily unavailable. Please try again later.');
}
const base={region:'asia-southeast1',memory:'256MiB',maxInstances:20,enforceAppCheck:process.env.ENFORCE_APP_CHECK==='true'};
const fail=(code,message)=>{throw new HttpsError(code,message);};
const loggedIn=r=>{if(!r.auth?.uid)fail('unauthenticated','Sign in required.');return r.auth.uid;};
const path=(...parts)=>parts.join('/');
const profile=async uid=>(await db.ref(path('profiles',uid)).get()).val();
const rateKey=(key,...parts)=>v.digest(key,...parts);

async function rateLimit(key,category,identity,max,periodMs){
 const now=Date.now(),keyPath=path('rateLimits',category,rateKey(key,identity));
 const tr=await db.ref(keyPath).transaction(data=>{
  if(!data||now-data.start>periodMs)return {start:now,count:1};
  if(data.count>=max)return;
  return {start:data.start,count:data.count+1};
 });
 if(!tr.committed)fail('resource-exhausted','Too many requests. Please try later.');
}
const emailFrom=r=>{const e=v.email(r.data?.email);if(!v.isEmail(e))fail('invalid-argument','Enter a valid email address.');return e;};
const uidFrom=r=>{const id=String(r.data?.uid||'');if(!v.isUid(id)||id===loggedIn(r))fail('invalid-argument','Invalid user.');return id;};
const chatFrom=r=>{const id=String(r.data?.chatId||'');if(!v.isChatId(id))fail('invalid-argument','Invalid conversation.');return id;};
async function member(id,uid){return (await db.ref(path('members',id,uid)).get()).val()===true;}
async function requireMember(id,uid){if(!await member(id,uid))fail('permission-denied','You are not a member of this conversation.');}
async function isBlocked(a,b){const [one,two]=await Promise.all([db.ref(path('blocked',a,b)).get(),db.ref(path('blocked',b,a)).get()]);return one.exists()||two.exists();}
async function requireFriendly(a,b){if(await isBlocked(a,b))fail('permission-denied','Friendship is unavailable.');}
async function requireProfile(uid){const p=await profile(uid);if(!p)fail('failed-precondition','Create a profile first.');return p;}
async function requireDirect(id,caller){const c=(await db.ref(path('chats',id)).get()).val();if(!c||c.kind!=='direct')fail('failed-precondition','Only direct conversations support calls.');await requireMember(id,caller);const people=Object.keys((await db.ref(path('members',id)).get()).val()||{});const target=people.find(p=>p!==caller);if(!target)fail('failed-precondition','No other participant.');await requireFriendly(caller,target);return target;}
async function mirror(id,users){await fdb.doc(`chatMembers/${id}`).set({members:users});}
// Storage rules cannot read RTDB friends; maintain an Admin-only Firestore
// access list. Remove permissions before deleting friendship records.
async function syncStoryAccess(owner){
 const friends=(await db.ref(path('friends',owner)).get()).val()||{};
 const members=[owner,...Object.keys(friends)];
 await fdb.doc(`statusAccess/${owner}`).set({members});
}
async function revokeStoryAccess(a,b){
 for(const owner of [a,b]){
  const other=owner===a?b:a,doc=fdb.doc(`statusAccess/${owner}`);
  const snap=await doc.get(),members=snap.exists?snap.data().members||[]:[owner];
  await doc.set({members:members.filter(person=>person!==other)});
 }
}


exports.requestOtp=onCall({...base,secrets:[OTP_SECRET,RESEND_API_KEY,RESEND_FROM]},async r=>{
 try {
  const e=emailFrom(r),now=Date.now();
  const {secret,apiKey,from}=otpSettings(true);
  const ip=String(r.rawRequest?.ip||'unknown');
  await rateLimit(secret,'otp-send-ip',ip,16,3600000);
  await rateLimit(secret,'otp-send-email',e,6,3600000);
  const code=String(crypto.randomInt(100000,1000000)),nonce=crypto.randomBytes(16).toString('hex');
  const ref=db.ref(path('otp',v.digest(secret,'mail',e)));
  const result=await ref.transaction(old=>{
   if(old&&now-old.sentAt<60000)return;
   return {sentAt:now,expiresAt:now+5*60*1000,nonce,digest:v.digest(secret,e,nonce,code),attempts:0,used:false};
  });
  if(!result.committed)fail('resource-exhausted','Please wait 60 seconds before requesting another code.');
  try {
   await sendOtpEmail({apiKey,from,to:e,code});
  } catch(err) {
   // Allow immediate retry after Resend failures, without exposing credentials.
   const current=(await ref.get()).val();
   if(current?.nonce===nonce)await ref.remove();
   console.error('[OTP email delivery failed]',{status:err?.status||0,code:err?.providerCode||err?.name||'provider-error'});
   fail('unavailable','Could not send the email code. Please try again later.');
  }
  return {ok:true,expiresIn:300};
 } catch(err){return otpServiceFailure('requestOtp',err);}
});

exports.verifyOtp=onCall({...base,secrets:[OTP_SECRET]},async r=>{
 try {
  const e=emailFrom(r),code=String(r.data?.code||'');
  if(!/^\d{6}$/.test(code))fail('invalid-argument','Enter the 6-digit code.');
  const {secret}=otpSettings(false);
  const ip=String(r.rawRequest?.ip||'unknown');
  await rateLimit(secret,'otp-verify-ip',ip,40,3600000);
  await rateLimit(secret,'otp-verify-email',e,24,3600000);
  const ref=db.ref(path('otp',v.digest(secret,'mail',e))),now=Date.now();
  const tr=await ref.transaction(old=>{
   if(!old||old.used||old.expiresAt<now||old.attempts>=5)return;
   const good=v.constantEqual(old.digest,v.digest(secret,e,old.nonce,code));
   return {...old,attempts:old.attempts+1,used:good};
  });
  if(!tr.committed||!tr.snapshot.val()?.used)fail('permission-denied','Invalid or expired verification code.');
  let account;
  try{account=await admin.auth().getUserByEmail(e)}catch(err){
   if(err.code!=='auth/user-not-found')throw err;
   try{account=await admin.auth().createUser({email:e,emailVerified:true})}catch(conflict){if(conflict.code==='auth/email-already-exists')account=await admin.auth().getUserByEmail(e);else throw conflict;}
  }
  if(account.disabled)fail('permission-denied','This account has been disabled.');
  if(!account.emailVerified)await admin.auth().updateUser(account.uid,{emailVerified:true});
  return {token:await admin.auth().createCustomToken(account.uid)};
 } catch(err){return otpServiceFailure('verifyOtp',err);}
});

exports.createProfile=onCall(base,async r=>{
 const id=loggedIn(r),name=v.name(r.data?.name),username=v.username(r.data?.username);
 if(name.length<2||name.length>60||!v.isUsername(username))fail('invalid-argument','Invalid display name or username.');
 if(await profile(id))fail('already-exists','Profile already exists.');
 const held=db.ref(path('usernames',username));
 const tr=await held.transaction(existing=>existing===null||existing===id?id:undefined);
 if(!tr.committed)fail('already-exists','That username is taken.');
 const now=Date.now();
 try{await db.ref(path('profiles',id)).set({uid:id,name,username,bio:'',avatarPath:'',createdAt:now,updatedAt:now});}
 catch(err){if((await held.get()).val()===id)await held.remove();throw err;}
 return {ok:true};
});
exports.updateProfile=onCall(base,async r=>{
 const id=loggedIn(r);await requireProfile(id);
 const name=v.name(r.data?.name),bio=v.string(r.data?.bio,180);
 const avatarPath=String(r.data?.avatarPath||'');
 if(name.length<2||name.length>60||bio.length>180||avatarPath&&!/^avatars\/[\w-]+\/[\w-]{10,80}$/.test(avatarPath)||avatarPath&&!avatarPath.startsWith(`avatars/${id}/`))fail('invalid-argument','Invalid profile details.');
 await db.ref(path('profiles',id)).update({name,bio,avatarPath,updatedAt:Date.now()});return {ok:true};
});
exports.findUser=onCall(base,async r=>{
 const me=loggedIn(r),username=v.username(r.data?.username);
 if(!v.isUsername(username))return null;
 const id=(await db.ref(path('usernames',username)).get()).val();if(!id||id===me||await isBlocked(me,id))return null;
 const p=await profile(id);return p?{uid:id,name:p.name,username:p.username,bio:p.bio||'',avatarPath:p.avatarPath||''}:null;
});

async function activateFriends(a,b){
 const id=v.directId(a,b),now=Date.now(),[pa,pb]=await Promise.all([profile(a),profile(b)]);
 if(!pa||!pb)fail('failed-precondition','Profiles missing.');
 await mirror(id,[a,b]);
 await db.ref().update({
  [path('chats',id)]:{kind:'direct',createdBy:a,createdAt:now,title:'',updatedAt:now},
  [path('members',id,a)]:true,[path('members',id,b)]:true,
  [path('friends',a,b)]:{chatId:id,since:now},[path('friends',b,a)]:{chatId:id,since:now},
  [path('userChats',a,id)]:{chatId:id,kind:'direct',peerUid:b,title:pb.name,lastText:'Say hello 👋',updatedAt:now},
  [path('userChats',b,id)]:{chatId:id,kind:'direct',peerUid:a,title:pa.name,lastText:'Say hello 👋',updatedAt:now},
  [path('requests',a,b)]:null,[path('requests',b,a)]:null
 });
 await Promise.all([syncStoryAccess(a),syncStoryAccess(b)]);
 return id;
}
exports.friendRequest=onCall(base,async r=>{
 const from=loggedIn(r),to=uidFrom(r);await requireProfile(from);const p=await requireProfile(to);
 await requireFriendly(from,to);
 if((await db.ref(path('friends',from,to)).get()).exists())return {status:'already-friends'};
 await rateLimit('friend-limits','friend',from,35,86400000);
 if((await db.ref(path('requests',from,to)).get()).exists())return {status:'accepted',chatId:await activateFriends(from,to)};
 await db.ref(path('requests',to,from)).set({uid:from,name:(await profile(from)).name,username:(await profile(from)).username,at:Date.now()});
 return {status:'sent'};
});
exports.respondFriendRequest=onCall(base,async r=>{
 const me=loggedIn(r),from=uidFrom(r),accept=r.data?.accept===true;
 const p=db.ref(path('requests',me,from));if(!(await p.get()).exists())fail('not-found','This request is no longer available.');
 if(!accept){await p.remove();return {ok:true,status:'declined'};}
 await requireFriendly(me,from);await activateFriends(me,from);return {ok:true,status:'accepted'};
});
exports.removeFriend=onCall(base,async r=>{
 const a=loggedIn(r),b=uidFrom(r),friend=(await db.ref(path('friends',a,b)).get()).val();
 if(!friend)return {ok:true};
 const id=friend.chatId;
 // Revoke status and chat media permissions before removing direct memberships.
 await revokeStoryAccess(a,b);
 await fdb.doc(`chatMembers/${id}`).set({members:[]});
 await db.ref().update({[path('friends',a,b)]:null,[path('friends',b,a)]:null,[path('members',id,a)]:null,[path('members',id,b)]:null,[path('userChats',a,id)]:null,[path('userChats',b,id)]:null,[path('calls',id)]:null});
 return {ok:true};
});
exports.blockUser=onCall(base,async r=>{
 const a=loggedIn(r),b=uidFrom(r),blocked=r.data?.blocked===true;
 await db.ref(path('blocked',a,b)).set(blocked?Date.now():null);
 if(blocked){
  const direct=(await db.ref(path('friends',a,b)).get()).val();
  if(direct){await revokeStoryAccess(a,b);const id=direct.chatId;await fdb.doc(`chatMembers/${id}`).set({members:[]});await db.ref().update({[path('friends',a,b)]:null,[path('friends',b,a)]:null,[path('members',id,a)]:null,[path('members',id,b)]:null,[path('userChats',a,id)]:null,[path('userChats',b,id)]:null});}
  await db.ref().update({[path('requests',a,b)]:null,[path('requests',b,a)]:null});
 }
 return {ok:true};
});
exports.reportUser=onCall(base,async r=>{
 const a=loggedIn(r),b=uidFrom(r),reason=v.string(r.data?.reason,500);
 if(reason.length<10)fail('invalid-argument','Please add at least 10 characters explaining the report.');
 await rateLimit('report-limits','report',a,5,86400000);
 await db.ref(path('reports')).push({by:a,about:b,reason,at:Date.now()});return {ok:true};
});


// Disappearing 24h friends-only Status updates. RTDB rules forbid client writes;
// uploaded files are authorized through Firestore statusAccess mirrors.
exports.createStatus=onCall(base,async r=>{
 const me=loggedIn(r);await requireProfile(me);
 await rateLimit('statuses','post',me,25,86400000);
 let item;
 try{item=statusModel.validateStatus(r.data,me);}catch(err){fail('invalid-argument',err.message);}
 if(item.path){
  let info;
  try{[info]=await admin.storage().bucket().file(item.path).getMetadata();}catch{fail('not-found','Upload the media before posting a status.');}
  if(Number(info.size)!==item.size||String(info.contentType)!==item.mime){
   fail('invalid-argument','The status media does not match the uploaded file.');
  }
 }
 await syncStoryAccess(me);
 const key=db.ref(path('stories',me)).push().key;
 await db.ref(path('stories',me,key)).set(item);
 return {statusId:key,expiresAt:item.expiresAt};
});
exports.viewStatus=onCall(base,async r=>{
 const me=loggedIn(r),owner=String(r.data?.owner||''),statusId=String(r.data?.statusId||'');
 if(!v.isUid(owner)||!/^[\w-]{8,128}$/.test(statusId))fail('invalid-argument','Invalid status.');
 if(owner===me)return {ok:true};
 const friends=(await db.ref(path('friends',owner,me)).get()).exists();
 if(!friends||await isBlocked(owner,me))fail('permission-denied','You cannot view this status.');
 const item=(await db.ref(path('stories',owner,statusId)).get()).val();
 if(!item||item.expiresAt<Date.now())fail('not-found','Status has expired.');
 await db.ref(path('statusViews',owner,statusId,me)).set(Date.now());
 return {ok:true};
});
exports.deleteStatus=onCall(base,async r=>{
 const owner=loggedIn(r),statusId=String(r.data?.statusId||'');
 if(!/^[\w-]{8,128}$/.test(statusId))fail('invalid-argument','Invalid status.');
 const target=db.ref(path('stories',owner,statusId));
 const item=(await target.get()).val();
 if(!item)return {ok:true};
 await target.remove();
 await db.ref(path('statusViews',owner,statusId)).remove();
 if(item.path?.startsWith(`stories/${owner}/`)){
  try{await admin.storage().bucket().file(item.path).delete({ignoreNotFound:true})}
  catch(err){console.warn('Status media cleanup:',err?.message)}
 }
 return {ok:true};
});

exports.createGroup=onCall(base,async r=>{
 const me=loggedIn(r),title=v.name(r.data?.title),friends=Array.isArray(r.data?.uids)?[...new Set(r.data.uids)]:[];
 await requireProfile(me);
 if(title.length<2||title.length>60||friends.length<1||friends.length>29||friends.some(id=>!v.isUid(id)||id===me))fail('invalid-argument','Choose a group name and 1–29 friends.');
 for(const id of friends){if(!(await db.ref(path('friends',me,id)).get()).exists())fail('permission-denied','Add friends before inviting them to a group.');await requireFriendly(me,id);}
 const users=[me,...friends],id='group_'+crypto.randomUUID().replaceAll('-',''),now=Date.now();
 await mirror(id,users);
 const changes={[path('chats',id)]:{kind:'group',title,createdBy:me,createdAt:now,updatedAt:now,membersCount:users.length}};
 for(const uid of users){changes[path('members',id,uid)]=true;changes[path('userChats',uid,id)]={chatId:id,kind:'group',title,lastText:'Group created',updatedAt:now};}
 await db.ref().update(changes);return {chatId:id};
});
exports.addGroupMembers=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),group=(await db.ref(path('chats',id)).get()).val();
 if(!group||group.kind!=='group'||group.createdBy!==me)fail('permission-denied','Only group admin can invite members.');
 const add=Array.isArray(r.data?.uids)?[...new Set(r.data.uids)]:[],existing=Object.keys((await db.ref(path('members',id)).get()).val()||{});
 if(add.length===0||add.some(p=>!v.isUid(p)||existing.includes(p))||add.length+existing.length>30)fail('invalid-argument','Invalid member list or group is full.');
 for(const person of add){if(!(await db.ref(path('friends',me,person)).get()).exists()||await isBlocked(me,person))fail('permission-denied','You can only invite your friends.');}
 const members=[...existing,...add],now=Date.now();await mirror(id,members);
 const updates={[path('chats',id,'membersCount')]:members.length};
 for(const person of add){updates[path('members',id,person)]=true;updates[path('userChats',person,id)]={chatId:id,kind:'group',title:group.title,lastText:'You were added to a group',updatedAt:now};}
 await db.ref().update(updates);return {ok:true};
});

async function sendPush(targets,chatId,message,senderName){
 try{
  const all=[];
  for(const uid of targets){
   const d=(await db.ref(path('pushTokens',uid)).get()).val()||{};
   for(const [key,val] of Object.entries(d))if(val.token)all.push({uid,key,token:val.token});
  }
  if(!all.length)return;
  const title='Crodyto Chats';const text=message.type==='text'?`${senderName}: ${message.text.slice(0,80)}`:`${senderName} shared ${message.type==='image'?'a photo':message.type==='video'?'a video':'audio'}`;
  for(let i=0;i<all.length;i+=500){const batch=all.slice(i,i+500);
   const webpush={notification:{tag:chatId}};if(/^https:\/\/[^\s]+$/.test(process.env.PUBLIC_APP_URL||''))webpush.fcmOptions={link:process.env.PUBLIC_APP_URL};
   const results=await admin.messaging().sendEachForMulticast({tokens:batch.map(x=>x.token),notification:{title,body:text},webpush,data:{chatId}});
   await Promise.all(results.responses.map((result,index)=>{
    if(result.success)return Promise.resolve();
    if(['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(result.error?.code))return db.ref(path('pushTokens',batch[index].uid,batch[index].key)).remove();
    return Promise.resolve();
   }));
  }
 }catch(err){console.warn('Push skipped:',err?.message);}
}
exports.sendMessage=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),type=String(r.data?.type||'text'),content=v.string(r.data?.text,4000);
 await requireMember(id,me);
 const meta=(await db.ref(path('chats',id)).get()).val();if(!meta)fail('not-found','Chat not found.');
 const users=Object.keys((await db.ref(path('members',id)).get()).val()||{});
 if(meta.kind==='direct'){const other=users.find(p=>p!==me);if(!other||await isBlocked(me,other))fail('permission-denied','Conversation unavailable.');}
 await rateLimit('messages','send',me,180,60000);
 const now=Date.now();let message={sender:me,type,at:now};
 if(type==='text'){if(content.length<1||content.length>4000)fail('invalid-argument','Write a message under 4,000 characters.');message.text=content;}
 else if(['image','video','audio'].includes(type)){
  const filePath=String(r.data?.path||'');if(!v.isFilePath(filePath,id,me))fail('invalid-argument','Invalid attachment path.');
  const bucket=admin.storage().bucket();let metaFile;
  try{const [info]=await bucket.file(filePath).getMetadata();metaFile=info;}catch(err){fail('not-found','Upload the file before sending.');}
  const size=Number(metaFile.size),mime=String(metaFile.contentType||'');
  if(size<1||size>25*1024*1024||!/^((image\/(jpeg|png|webp|gif))|(video\/(mp4|webm|quicktime))|(audio\/(mpeg|mp4|ogg|webm|wav|x-wav|aac|3gpp)))$/.test(mime)||!mime.startsWith(`${type}/`))fail('invalid-argument','Invalid file type or size.');
  message={...message,path:filePath,fileName:v.string(r.data?.fileName,90)||'Attachment',mime,size};
 }else fail('invalid-argument','Unsupported message type.');
 const messageRef=db.ref(path('messages',id)).push();const preview=type==='text'?content.slice(0,85):type==='image'?'📷 Photo':type==='video'?'🎬 Video':'🎤 Audio';
 const changes={[path('messages',id,messageRef.key)]:message,[path('chats',id,'updatedAt')]:now};
 for(const person of users){changes[path('userChats',person,id,'lastText')]=preview;changes[path('userChats',person,id,'updatedAt')]=now;changes[path('userChats',person,id,'lastSender')]=me;}
 await db.ref().update(changes);
 // Push failures must never break successful sends.
 const senderName=(await profile(me))?.name||'Someone';
 await sendPush(users.filter(u=>u!==me),id,message,senderName);
 return {messageId:messageRef.key};
});
exports.markRead=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r);await requireMember(id,me);
 const now=Date.now();await db.ref().update({[path('readReceipts',id,me)]:now,[path('userChats',me,id,'lastReadAt')]:now});
 return {ok:true};
});
exports.editMessage=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),key=String(r.data?.messageId||''),text=v.string(r.data?.text,4000);
 await requireMember(id,me);
 if(!/^[\w-]{8,64}$/.test(key)||text.length<1||text.length>4000)fail('invalid-argument','Invalid message.');
 const target=db.ref(path('messages',id,key));const m=(await target.get()).val();
 if(!m||m.sender!==me||m.type!=='text'||Date.now()-m.at>15*60*1000)fail('permission-denied','Messages can only be edited for 15 minutes.');
 await target.update({text,editedAt:Date.now()});return {ok:true};
});
exports.deleteMessage=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),key=String(r.data?.messageId||'');await requireMember(id,me);
 if(!/^[\w-]{8,64}$/.test(key))fail('invalid-argument','Invalid message.');
 const target=db.ref(path('messages',id,key)),m=(await target.get()).val();
 if(!m||m.sender!==me)fail('permission-denied','Only your messages can be deleted.');
 await target.set({sender:me,type:'deleted',at:m.at,deletedAt:Date.now()});
 if(m.path){try{await admin.storage().bucket().file(m.path).delete({ignoreNotFound:true});}catch(err){console.warn('Old file cleanup failed',err?.message)}}
 return {ok:true};
});
exports.reactToMessage=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),key=String(r.data?.messageId||''),emoji=String(r.data?.emoji||'');
 await requireMember(id,me);
 if(!/^[\w-]{8,64}$/.test(key)||!v.allowedReactions.includes(emoji))fail('invalid-argument','Invalid reaction.');
 if(!(await db.ref(path('messages',id,key)).get()).exists())fail('not-found','Message missing.');
 const at=db.ref(path('messages',id,key,'reactions',encodeURIComponent(emoji),me));
 const old=(await at.get()).exists();await at.set(old?null:true);return {ok:true};
});

exports.registerPushToken=onCall(base,async r=>{
 const me=loggedIn(r),token=String(r.data?.token||'');
 if(token.length<50||token.length>4096)fail('invalid-argument','Invalid browser token.');
 const hash=crypto.createHash('sha256').update(token).digest('hex');
 await db.ref(path('pushTokens',me,hash)).set({token,at:Date.now()});return {ok:true};
});
exports.unregisterPushToken=onCall(base,async r=>{
 const me=loggedIn(r),token=String(r.data?.token||'');
 if(token){const hash=crypto.createHash('sha256').update(token).digest('hex');await db.ref(path('pushTokens',me,hash)).remove();}
 return {ok:true};
});

exports.startCall=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),to=await requireDirect(id,me);
 const type=String(r.data?.type||''),offer=String(r.data?.offer||'');
 if(!['audio','video'].includes(type)||offer.length<10||offer.length>80000)fail('invalid-argument','Invalid call offer.');
 await rateLimit('call-limits','call',me,15,3600000);
 const now=Date.now(),callId=crypto.randomUUID(),dest=db.ref(path('calls',id));
 const attempt=await dest.transaction(old=>{
  if(old&&['ringing','connected'].includes(old.status)&&now-old.createdAt<120000)return;
  return {id:callId,caller:me,callee:to,type,offer,status:'ringing',createdAt:now};
 });
 if(!attempt.committed)fail('already-exists','This conversation has an ongoing call.');
 await db.ref(path('userCalls',to,callId)).set({chatId:id,callId,from:me,type,at:now});
 return {callId};
});
exports.answerCall=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),callId=String(r.data?.callId||''),answer=String(r.data?.answer||'');
 await requireMember(id,me);
 if(answer.length<10||answer.length>80000)fail('invalid-argument','Invalid call answer.');
 const dest=db.ref(path('calls',id));const tr=await dest.transaction(c=>c&&c.id===callId&&c.callee===me&&c.status==='ringing'?{...c,answer,status:'connected',answeredAt:Date.now()}:undefined);
 if(!tr.committed)fail('failed-precondition','Call is no longer available.');
 await db.ref(path('userCalls',me,callId)).remove();return {ok:true};
});
exports.addCallCandidate=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),callId=String(r.data?.callId||''),candidate=String(r.data?.candidate||'');
 await requireMember(id,me);
 const c=(await db.ref(path('calls',id)).get()).val();
 if(!c||c.id!==callId||!['ringing','connected'].includes(c.status)||![c.caller,c.callee].includes(me)||candidate.length<1||candidate.length>3000)fail('failed-precondition','Call is not available.');
 await db.ref(path('calls',id,'candidates',me)).push(candidate);return {ok:true};
});
exports.endCall=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),callId=String(r.data?.callId||'');await requireMember(id,me);
 const dest=db.ref(path('calls',id));const tr=await dest.transaction(c=>c&&c.id===callId&&[c.caller,c.callee].includes(me)&&c.status!=='ended'?{...c,status:'ended',endedAt:Date.now()}:undefined);
 if(tr.committed)await db.ref(path('userCalls',tr.snapshot.val().callee,callId)).remove();return {ok:true};
});

exports.leaveGroup=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r);await requireMember(id,me);
 const group=(await db.ref(path('chats',id)).get()).val();
 if(!group||group.kind!=='group')fail('invalid-argument','Not a group chat.');
 const members=Object.keys((await db.ref(path('members',id)).get()).val()||{});
 const remaining=members.filter(uid=>uid!==me);
 await mirror(id,remaining);
 const changes={[path('members',id,me)]:null,[path('userChats',me,id)]:null,[path('chats',id,'membersCount')]:remaining.length};
 if(group.createdBy===me)changes[path('chats',id,'createdBy')]=remaining[0]||'';
 if(!remaining.length){changes[path('chats',id)]=null;changes[path('calls',id)]=null;}
 await db.ref().update(changes);return {ok:true};
});
exports.removeGroupMember=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),person=uidFrom(r);
 const group=(await db.ref(path('chats',id)).get()).val();
 if(!group||group.kind!=='group'||group.createdBy!==me)fail('permission-denied','Only group admins can remove members.');
 const members=Object.keys((await db.ref(path('members',id)).get()).val()||{});
 if(!members.includes(person))fail('not-found','Not a group member.');
 const remaining=members.filter(uid=>uid!==person);await mirror(id,remaining);
 await db.ref().update({[path('members',id,person)]:null,[path('userChats',person,id)]:null,[path('chats',id,'membersCount')]:remaining.length});
 return {ok:true};
});
exports.renameGroup=onCall(base,async r=>{
 const me=loggedIn(r),id=chatFrom(r),title=v.name(r.data?.title);
 const group=(await db.ref(path('chats',id)).get()).val();
 if(!group||group.kind!=='group'||group.createdBy!==me)fail('permission-denied','Only group admins can rename.');
 if(title.length<2||title.length>60)fail('invalid-argument','Group name must be 2–60 characters.');
 const members=Object.keys((await db.ref(path('members',id)).get()).val()||{});
 const changes={[path('chats',id,'title')]:title};for(const uid of members)changes[path('userChats',uid,id,'title')]=title;
 await db.ref().update(changes);return {ok:true};
});
