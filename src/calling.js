import {canUseCalling} from './lib/utils.js';
import {CALL_NO_ANSWER_MS} from './lib/call-state.js';

/* Peer-to-peer WebRTC; TURN must be configured for reliable real-world mobile-network calls. */
export function createCalling(api,me,hooks={}){
 let pc=null,local=null,remote=null,callId=null,chatId=null,unsubscribe=null,ringTimer=null,reportedDelivery=false;
 let currentType='audio',currentDirection='',muted=false,cameraOff=false;
 let queued=[],seen=new Set(),pendingRemote=[];
 const rtcConfig={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]};
 // Vite variables are public: use only short-lived TURN credentials, never a long-lived TURN secret.
 const turnUrl=import.meta.env.VITE_TURN_URL;
 const turnUsername=import.meta.env.VITE_TURN_USERNAME;
 const turnCredential=import.meta.env.VITE_TURN_CREDENTIAL;
 if(turnUrl&&turnUsername&&turnCredential)rtcConfig.iceServers.push({urls:turnUrl,username:turnUsername,credential:turnCredential});
 const state=()=>({active:!!pc,callId,chatId,type:currentType,muted,cameraOff,direction:currentDirection});
 const emit=(event,details)=>hooks.onEvent?.(event,{...state(),...details});
 const ensure=()=>{if(!canUseCalling())throw Error('Audio/video calling needs HTTPS, WebRTC, and microphone access.');};
 async function setup(type,dir){
  ensure();if(pc)throw Error('Another call is already active.');
  currentType=type;currentDirection=dir;muted=false;cameraOff=false;reportedDelivery=false;
  try{local=await navigator.mediaDevices.getUserMedia({audio:true,video:type==='video'});}catch(e){throw Error('Microphone or camera permission was denied.');}
  remote=new MediaStream();pc=new RTCPeerConnection(rtcConfig);
  for(const track of local.getTracks())pc.addTrack(track,local);
  pc.ontrack=e=>{for(const t of e.streams[0]?.getTracks()||[e.track])remote.addTrack(t);emit('streams',{local,remote});};
  pc.onicecandidate=e=>{if(!e.candidate)return;const item=JSON.stringify(e.candidate.toJSON());if(callId)api.addCallCandidate(chatId,callId,item).catch(console.warn);else queued.push(item);};
  pc.onconnectionstatechange=()=>{
   const connection=pc?.connectionState;
   if(connection==='connected')emit('connected',{});
   else if(connection==='connecting')emit('status',{status:'Connecting…'});
   else if(connection==='disconnected')emit('status',{status:'Reconnecting…'});
   else if(connection==='failed'){
    emit('issue',{message:'Call connection failed. A TURN relay may be required for this network.'});
    void end();
   }
  };
  emit('streams',{local,remote});
 }
 async function flush(){const arr=queued;queued=[];for(const ice of arr)api.addCallCandidate(chatId,callId,ice).catch(console.warn);}
 async function remoteCandidates(call){
  const other=call?.caller===me?call?.callee:call?.caller;
  const candidates=Object.entries(call?.candidates?.[other]||{});
  for(const [key,json] of candidates){if(seen.has(key))continue;seen.add(key);pendingRemote.push(json);}
  if(!pc?.remoteDescription)return;
  while(pendingRemote.length){const json=pendingRemote.shift();try{await pc.addIceCandidate(JSON.parse(json))}catch(e){console.warn('ICE candidate ignored',e?.message);}}
 }
 function bind(){
  unsubscribe?.();
  unsubscribe=api.watchCall(chatId,async call=>{
   if(!call||call.id!==callId||!pc)return;
   if(call.status==='ended'){emit('ended',{reason:call.endReason||'ended',remote:true});cleanup();return;}
   if(currentDirection==='outgoing'&&call.deliveredAt&&!reportedDelivery){reportedDelivery=true;emit('ringing',{});}
   if(currentDirection==='outgoing'&&call.status==='answered'&&call.answer&&!pc.remoteDescription){
    clearTimeout(ringTimer);ringTimer=null;
    try{
     await pc.setRemoteDescription({type:'answer',sdp:call.answer});
     emit('status',{status:'Connecting…'});
    }catch(err){emit('issue',{message:err.message});}
   }
   try{await remoteCandidates(call)}catch(err){emit('issue',{message:err.message||'Unable to connect call.'})}
  },callId);
 }
 async function start(id,type){
  await setup(type,'outgoing');chatId=id;
  try{
   const offer=await pc.createOffer();await pc.setLocalDescription(offer);
   const data=await api.startCall(id,type,pc.localDescription.sdp);callId=data.callId;
   emit('calling',{});bind();await flush();
   const expectedId=callId;
   ringTimer=setTimeout(()=>{
    if(callId===expectedId&&currentDirection==='outgoing'&&pc&&!pc.remoteDescription){
     emit('timeout',{});void end('missed');
    }
   },CALL_NO_ANSWER_MS);
  }catch(err){cleanup();throw err;}
 }
 async function answer(incoming){
  const id=incoming.chatId;chatId=id;
  await setup(incoming.type,'incoming');
  const call=await new Promise((resolve,reject)=>{
   let stop=null;let done=false;
   const timeout=setTimeout(()=>{if(!done){done=true;stop?.();reject(Error('Call invitation expired.'));}},12000);
   stop=api.watchCall(id,value=>{if(!done&&value?.id===incoming.callId){done=true;clearTimeout(timeout);stop?.();resolve(value);}},incoming.callId);
  }).catch(err=>{cleanup();throw err});
  if(call.status!=='ringing') {cleanup();throw Error('This call is no longer ringing.');}
  try{
   callId=incoming.callId;
   await pc.setRemoteDescription({type:'offer',sdp:call.offer});
   const sdp=await pc.createAnswer();await pc.setLocalDescription(sdp);
   await api.answerCall(id,callId,pc.localDescription.sdp);
   bind();await flush();await remoteCandidates(call);emit('status',{status:'Connecting…'});
  }catch(err){cleanup();throw err;}
 }
 async function end(reason){const id=chatId,cid=callId;cleanup();if(id&&cid)try{await api.endCall(id,cid,reason)}catch(e){emit('issue',{message:'The other device may not have received the hang-up. Check your connection.'});console.warn(e)}}
 function cleanup(){clearTimeout(ringTimer);ringTimer=null;reportedDelivery=false;unsubscribe?.();unsubscribe=null;pc?.close();pc=null;local?.getTracks().forEach(t=>t.stop());local=null;remote=null;chatId=null;callId=null;queued=[];pendingRemote=[];seen=new Set();emit('idle',{});}
 function toggleMute(){if(!local)return;muted=!muted;for(const t of local.getAudioTracks())t.enabled=!muted;emit('controls',{})}
 function toggleCamera(){if(!local)return;cameraOff=!cameraOff;for(const t of local.getVideoTracks())t.enabled=!cameraOff;emit('controls',{})}
 return {start,answer,end,cleanup,toggleMute,toggleCamera,state};
}
