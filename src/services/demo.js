import {createDemoExtras} from './extras-demo.js';
/* Interactive local preview. No Firebase requests, accounts, or permanent data. */
export async function createService(){
 const profiles={
  me:{uid:'me',name:'Alex Morgan',username:'alexm',bio:'Building beautiful things.',avatarPath:'',discoverable:false},
  maya:{uid:'maya',name:'Maya Chen',username:'mayac',bio:'Coffee & design ☕'},
  arjun:{uid:'arjun',name:'Arjun Patel',username:'arjunp',bio:'Always curious.'},
  nina:{uid:'nina',name:'Nina Roy',username:'ninar',bio:'Photography fan.'},
  leo:{uid:'leo',name:'Leo Park',username:'leopark',bio:'Hey there!'},
  tara:{uid:'tara',name:'Tara Das',username:'taradas',bio:'Nice to meet you.'}
 };
 const now=Date.now();const chats={
  c1:{chatId:'c1',kind:'direct',peerUid:'maya',title:'Maya Chen',lastText:'That sounds amazing! ✨',updatedAt:now-4*60000,lastSender:'maya'},
  c2:{chatId:'c2',kind:'direct',peerUid:'arjun',title:'Arjun Patel',lastText:'Are we meeting tomorrow?',updatedAt:now-68*60000,lastSender:'arjun'},
  g1:{chatId:'g1',kind:'group',title:'Design Crew',lastText:'Sent the final assets 🎨',updatedAt:now-2*3600000,lastSender:'nina'},
  c3:{chatId:'c3',kind:'direct',peerUid:'nina',title:'Nina Roy',lastText:'See you soon!',updatedAt:now-30*3600000,lastSender:'me'}
 };
 const messages={
  c1:[{id:'m1',sender:'maya',type:'text',text:'Hey Alex! How is the new project going?',at:now-38*60000},{id:'m2',sender:'me',type:'text',text:'Going well! Just finishing the new Crodyto Chats experience. 🚀',at:now-34*60000},{id:'m3',sender:'maya',type:'text',text:'I love the clean design! Send me a preview when it’s ready.',at:now-25*60000},{id:'m4',sender:'me',type:'text',text:'Absolutely. We can share photos, videos and voice messages too!',at:now-8*60000},{id:'m5',sender:'maya',type:'text',text:'That sounds amazing! ✨',at:now-4*60000}],
  c2:[{id:'a1',sender:'arjun',type:'text',text:'Are we meeting tomorrow?',at:now-68*60000}],
  g1:[{id:'g1a',sender:'nina',type:'text',text:'Sent the final assets 🎨',at:now-2*3600000}],
  c3:[{id:'n1',sender:'me',type:'text',text:'See you soon!',at:now-30*3600000}]
 };
 const stories={me:{},maya:{s1:{owner:'maya',type:'text',text:'A little creativity every day ✨',visibleTo:['me','arjun','nina'],audience:'friends',allowReshare:true,at:now-540000,expiresAt:now+85000000}},arjun:{s2:{owner:'arjun',type:'text',text:'New beginnings. Keep building! 🚀',visibleTo:['me','maya'],audience:'friends',allowReshare:true,at:now-2600000,expiresAt:now+83000000}},nina:{}};
 const statusViews={};
 let statusPrivacy={audience:'friends',closeFriends:['maya'],selectedFriends:['maya','arjun']};
 const interactions={};
 const getInteraction=(owner,id)=>interactions[owner+':'+id]??={likes:[],comments:[]};
 const friends=new URLSearchParams(location.search).has('noFriends')?{}:
  {maya:{chatId:'c1'},arjun:{chatId:'c2'},nina:{chatId:'c3'}};
 const requests={tara:{uid:'tara',name:'Tara Das',username:'taradas',at:now-30*60000}};
 const outgoingRequests={};
 const blocked={};const urls={};const recipients={};
 const listeners={};let current={uid:'me',email:'demo@crodyto.test'},authCallback=null;
 const watch=(key,cb,read)=>{(listeners[key]??=new Set()).add(cb);queueMicrotask(()=>{if(listeners[key]?.has(cb))cb(read())});return()=>listeners[key]?.delete(cb)};
 const readKey=key=>key.startsWith('chat:')?{...chats[key.slice(5)],createdBy:'me'}:key.startsWith('messages:')?[...(messages[key.slice(9)]||[])]:key.startsWith('members:')?Object.fromEntries((recipients[key.slice(8)]||[]).map(uid=>[uid,true])):readers[key]?.()||{};
 const notify=key=>{for(const cb of listeners[key]||[])queueMicrotask(()=>cb(readKey(key)))};
 const readers={inbox:()=>({...chats}),friends:()=>({...friends}),requests:()=>({...requests}),blocked:()=>({...blocked}),incoming:()=>({})};
 const promise=fn=>Promise.resolve().then(fn);
 const sleep=()=>new Promise(r=>setTimeout(r,150));
 const service={
  kind:'demo',
  diagnoseConnection:async()=>({demo:true,healthy:false,steps:[{name:'Preview mode',ok:true,reason:'This preview does not connect to Firebase.'}]}),
  authChanged:cb=>{authCallback=cb;queueMicrotask(()=>cb(current));return()=>{authCallback=null}},
  requestOtp:async()=>{await sleep();return {ok:true,expiresIn:300}},
  verifyOtp:async(_email,code)=>{if(code!=='123456')throw Error('Preview OTP is 123456.');current={uid:'me',email:'demo@crodyto.test'};authCallback?.(current);},
  signOut:async()=>{current=null;authCallback?.(null)},
  getProfile:()=>promise(()=>profiles.me),
  setDiscovery:active=>promise(()=>{profiles.me.discoverable=active;return {discoverable:active}}),
  getFriendSuggestions:()=>promise(()=>[{uid:'leo',name:'Leo Park',username:'leopark',mutualCount:2,via:['maya','arjun']}]),
  getStatusPrivacy:()=>promise(()=>({...statusPrivacy,closeFriends:[...statusPrivacy.closeFriends],selectedFriends:[...statusPrivacy.selectedFriends]})),
  saveStatusPrivacy:data=>promise(()=>{statusPrivacy={audience:data.audience,closeFriends:[...data.closeFriends],selectedFriends:[...data.selectedFriends]};return {...statusPrivacy}}),
  getUser:uid=>promise(()=>profiles[uid]||null),
  createProfile:({name,username})=>promise(()=>{profiles.me={uid:'me',name,username,bio:''};}),
  updateProfile:data=>promise(()=>{Object.assign(profiles.me,data)}),
  searchUser:username=>promise(()=>Object.values(profiles).find(p=>p.username===username.toLowerCase()&&p.uid!=='me')||null),
  getFriendRequestState:uid=>promise(()=>({
   status:friends[uid]?'friends':requests[uid]?'incoming':outgoingRequests[uid]?'pending':'none'
  })),
  friendRequest:uid=>promise(()=>{
   if(blocked[uid])throw Error('User is blocked.');
   if(friends[uid])return {status:'already-friends'};
   if(requests[uid]){
    delete requests[uid];notify('requests');
    const chatId='c-'+uid;friends[uid]={chatId};
    chats[chatId]={chatId,kind:'direct',peerUid:uid,title:profiles[uid]?.name||'Friend',lastText:'Say hello 👋',updatedAt:Date.now()};
    messages[chatId]=[];notify('friends');notify('inbox');
    return {status:'accepted'};
   }
   if(outgoingRequests[uid])return {status:'pending'};
   outgoingRequests[uid]={uid:'me',at:Date.now()};return {status:'sent'};
  }),
  withdrawFriendRequest:uid=>promise(()=>{
   if(!outgoingRequests[uid])return {status:'none'};
   delete outgoingRequests[uid];return {status:'withdrawn'};
  }),
  respondFriendRequest:(uid,accept)=>promise(()=>{delete requests[uid];notify('requests');if(accept){const id=`c-${uid}`;friends[uid]={chatId:id};chats[id]={chatId:id,kind:'direct',peerUid:uid,title:profiles[uid].name,lastText:'Say hello 👋',updatedAt:now};messages[id]=[];notify('friends');notify('inbox')}return {ok:true}}),
  removeFriend:uid=>promise(()=>{const id=friends[uid]?.chatId;delete friends[uid];if(id)delete chats[id];notify('inbox');notify('friends')}),
  blockUser:(uid,active)=>promise(()=>{if(active)blocked[uid]=Date.now();else delete blocked[uid];notify('blocked')}),
  reportUser:()=>promise(()=>({ok:true})),
  openMemo:()=>promise(()=>{
   const chatId='memo_me';
   if(!chats[chatId]){
    chats[chatId]={chatId,kind:'memo',title:'Keep Memo',lastText:'A private space for your notes',updatedAt:Date.now(),lastReadAt:Date.now()};
    messages[chatId]=[];recipients[chatId]=['me'];notify('inbox');
   }
   return {chatId};
  }),
  createGroup:(title,uids)=>promise(()=>{const id=`g-${Date.now()}`;chats[id]={chatId:id,kind:'group',title,lastText:'Group created',updatedAt:Date.now()};messages[id]=[];recipients[id]=['me',...uids];notify('inbox');return {chatId:id}}),
  addGroupMembers:(chatId,uids)=>promise(()=>{recipients[chatId]=[...new Set([...(recipients[chatId]||[]),...uids])];notify('members:'+chatId);return{ok:true}}),
  leaveGroup:chatId=>promise(()=>{delete chats[chatId];notify('inbox');return{ok:true}}),
  removeGroupMember:(chatId,uid)=>promise(()=>{recipients[chatId]=(recipients[chatId]||[]).filter(p=>p!==uid);notify('members:'+chatId);return{ok:true}}),
  renameGroup:(chatId,title)=>promise(()=>{chats[chatId].title=title;notify('inbox');notify('chat:'+chatId);return{ok:true}}),
  sendMessage:(chatId,data)=>promise(()=>{const id='msg-'+Date.now()+Math.random().toString(36).slice(2);messages[chatId]??=[];messages[chatId].push({id,sender:'me',at:Date.now(),...data});chats[chatId].lastText=data.text||`Shared ${data.type}`;chats[chatId].updatedAt=Date.now();chats[chatId].lastSender='me';notify('messages:'+chatId);notify('inbox');return {messageId:id}}),
  editMessage:(chatId,id,text)=>promise(()=>{const m=messages[chatId].find(m=>m.id===id);if(m){m.text=text;m.editedAt=Date.now();notify('messages:'+chatId)}}),
  deleteMessage:(chatId,id)=>promise(()=>{const m=messages[chatId].find(m=>m.id===id);if(m){m.type='deleted';delete m.text;delete m.path;notify('messages:'+chatId)}}),
  reactToMessage:(chatId,id,emoji)=>promise(()=>{const m=messages[chatId].find(m=>m.id===id);if(m){m.reactions??={};const key=encodeURIComponent(emoji);m.reactions[key]??={};if(m.reactions[key].me)delete m.reactions[key].me;else m.reactions[key].me=true;notify('messages:'+chatId)}}),
  createStatus:data=>promise(()=>{
   const list=statusPrivacy.audience==='close'?statusPrivacy.closeFriends:statusPrivacy.audience==='selected'?statusPrivacy.selectedFriends:Object.keys(friends);
   const visibleTo=list.filter(x=>friends[x]);
   const id='s'+Date.now()+Math.random().toString(36).slice(2);
   stories.me[id]={...data,owner:'me',visibleTo,audience:statusPrivacy.audience,
    allowReshare:statusPrivacy.audience==='friends'&&data.allowReshare===true,at:Date.now(),expiresAt:Date.now()+86400000};
   notify('stories:me');return {statusId:id,viewerCount:visibleTo.length,privateOnly:visibleTo.length===0,fanoutWarning:false};
  }),
  viewStatus:(owner,id)=>promise(()=>{(statusViews[id]??={}).me=Date.now();notify('status-views');return {ok:true}}),
  getStatusEngagement:(owner,id)=>promise(()=>{
   const x=getInteraction(owner,id);return {likes:[...x.likes],comments:owner==='me'?[...x.comments]:[]};
  }),
  likeStatus:(owner,id)=>promise(()=>{
   const x=getInteraction(owner,id),index=x.likes.findIndex(l=>l.uid==='me');
   if(index>=0)x.likes.splice(index,1);else x.likes.push({uid:'me',at:Date.now()});
   if(owner==='me')notify('status-activity');
   return {liked:index<0};
  }),
  commentStatus:(owner,id,text)=>promise(()=>{
   const reply=String(text).trim();
   if(!reply||reply.length>350)throw Error('Reply must contain 1–350 characters.');
   const at=Date.now(),id2='comment'+at+Math.random().toString(36).slice(2);
   const x=getInteraction(owner,id),item={id:id2,author:'me',text:reply,at};
   if(owner==='me'){x.comments.push(item);notify('status-activity');return {commentId:id2,privateOnly:true};}
   const friend=friends[owner],chatId=friend?.chatId;
   if(!chatId)throw Error('Accept this friend before replying to their status.');
   const status=stories[owner]?.[id];
   if(!status||status.expiresAt<at||!status.visibleTo?.includes('me'))throw Error('Status unavailable.');
   const messageId='reply'+at+Math.random().toString(36).slice(2);
   const preview=status.text?.slice(0,110)||'Shared status';
   messages[chatId]??=[];
   messages[chatId].push({id:messageId,sender:'me',type:'text',text:reply,at,statusReply:{owner,statusId:id,preview}});
   x.comments.push({...item,chatId,messageId});
   chats[chatId].lastText='↪ Status reply: '+reply.slice(0,91);
   chats[chatId].lastSender='me';chats[chatId].updatedAt=at;
   notify('messages:'+chatId);notify('inbox');
   return {commentId:id2,messageId,chatId,deliveredToChat:true};
  }),
  watchStatusActivity:cb=>watch('status-activity',cb,()=>{
   const likes={},comments={};
   for(const [key,item] of Object.entries(interactions)){
    if(!key.startsWith('me:'))continue;
    const id=key.slice(3);
    likes[id]=Object.fromEntries(item.likes.map(person=>[person.uid,person]));
    comments[id]=Object.fromEntries(item.comments.map(comment=>[comment.id,comment]));
   }
   return {likes,comments};
  }),
  reshareStatus:(owner,id)=>promise(()=>{
   const source=stories[owner]?.[id];if(!source||source.allowReshare!==true||source.audience!=='friends')throw Error('This status cannot be reshared.');
   const newId='reshare'+Date.now(),list=statusPrivacy.audience==='close'?statusPrivacy.closeFriends:statusPrivacy.audience==='selected'?statusPrivacy.selectedFriends:Object.keys(friends);
   stories.me[newId]={...source,owner:'me',visibleTo:list.filter(peer=>friends[peer]&&source.visibleTo?.includes(peer)),audience:'reshared',allowReshare:false,
    at:Date.now(),expiresAt:source.expiresAt,resharedFromOwner:owner,resharedFromStatus:id};notify('stories:me');
   return {statusId:newId};
  }),
  deleteStatus:id=>promise(()=>{delete stories.me[id];notify('stories:me');return {ok:true}}),
  watchStatuses:(uid,cb)=>watch('stories:'+uid,cb,()=>({...stories[uid]})),
  watchStatusViews:cb=>watch('status-views',cb,()=>({...statusViews})),
  uploadStatus:(file,onProgress)=>promise(()=>{const path=`demo/status/${Date.now()}`;urls[path]=URL.createObjectURL(file);onProgress(100);return {type:file.type.split('/')[0],path,mime:file.type,size:file.size}}),
  markRead:()=>Promise.resolve(),setTyping:()=>Promise.resolve(),
  watchInbox:cb=>watch('inbox',cb,readers.inbox),
  watchFriends:cb=>watch('friends',cb,readers.friends),
  watchRequests:cb=>watch('requests',cb,readers.requests),
  watchBlocked:cb=>watch('blocked',cb,readers.blocked),
  watchMessages:(id,cb)=>watch('messages:'+id,cb,()=>[...(messages[id]||[])]),
  watchReceipts:(id,cb)=>watch('receipts:'+id,cb,()=>({maya:Date.now()})),
  watchTyping:(id,cb)=>watch('typing:'+id,cb,()=>({})),
  watchPresence:(uid,cb)=>watch('presence:'+uid,cb,()=>({state:'online',at:Date.now()})),
  watchMembers:(id,cb)=>watch('members:'+id,cb,()=>Object.fromEntries((recipients[id]||['me',chats[id]?.peerUid].filter(Boolean)).map(p=>[p,true]))),
  watchChatMeta:(id,cb)=>watch('chat:'+id,cb,()=>({...chats[id],createdBy:'me'})),
  watchIncomingCalls:cb=>watch('incoming',cb,readers.incoming),
  watchCall:(id,cb)=>watch('call:'+id,cb,()=>({})),
  watchCallHistory:(id,cb)=>watch('call-history:'+id,cb,()=>[]),
  startCall:()=>Promise.reject(Error('Live audio/video calls require Firebase and a secure HTTPS connection.')),
  answerCall:()=>Promise.reject(Error('Live calls require Firebase.')),
  addCallCandidate:()=>Promise.resolve(),endCall:()=>Promise.resolve(),
  online:()=>()=>{},
  uploadMedia:(chatId,file,onProgress)=>promise(()=>{const path=`demo/${chatId}/${Date.now()}`;urls[path]=URL.createObjectURL(file);onProgress(100);return {path,type:file.type.split('/')[0],mime:file.type,fileName:file.name,size:file.size}}),
  uploadAvatar:file=>promise(()=>{const path=`demo/avatar/${Date.now()}`;urls[path]=URL.createObjectURL(file);return path}),
  getMediaUrl:path=>promise(()=>urls[path]||''),
  registerNotifications:()=>Promise.reject(Error('Push notifications require the live Firebase deployment.'))
 };
 Object.assign(service,createDemoExtras({chats,messages,recipients,notify}));
 return service;
}
