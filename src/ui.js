import {escapeHtml as e,initials,timeAgo,formatTime,formatBytes,normalizeUsername,validUsername,parseError,canUseCalling,isAllowedMedia} from './lib/utils.js';
import {createCalling} from './calling.js';
import {createExtrasUI} from './chat-extras-ui.js';
import {callEndLabels} from './lib/call-state.js';
import {safeFilename} from './lib/utils.js';
import {Capacitor} from '@capacitor/core';
import {App} from '@capacitor/app';

const paths={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10z"/>',
 chat:'<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
 status:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 userplus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6m-3-3h6"/>',
 group:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M7 3h10M12 11v6m-3-3h6"/>',
 search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5"/>',
 send:'<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
 attach:'<path d="m21.4 11.6-8.8 8.8a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
 smile:'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/>',
 phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 2.1l-1.7 1.7a16 16 0 0 0 6 6l1.7-1.7a2 2 0 0 1 2.1-.6l2.8.5a2 2 0 0 1 2.1 2.4z"/>',
 video:'<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3"/>',
 back:'<path d="m15 18-6-6 6-6"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.8 1.8-.06-.06a1.7 1.7 0 0 0-1.9-.34l-.9.38a1.7 1.7 0 0 0-1.04 1.58V21h-2.6v-.12a1.7 1.7 0 0 0-1.06-1.58l-.9-.38a1.7 1.7 0 0 0-1.9.34l-.06.06-1.8-1.8.06-.06A1.7 1.7 0 0 0 6.18 15l-.38-.9A1.7 1.7 0 0 0 4.22 13H4v-2.6h.22A1.7 1.7 0 0 0 5.8 9.34l.38-.9a1.7 1.7 0 0 0-.34-1.9l-.06-.06 1.8-1.8.06.06a1.7 1.7 0 0 0 1.9.34l.9-.38a1.7 1.7 0 0 0 1.06-1.58V3h2.6v.12a1.7 1.7 0 0 0 1.04 1.58l.9.38a1.7 1.7 0 0 0 1.9-.34l.06-.06 1.8 1.8-.06.06a1.7 1.7 0 0 0-.34 1.9l.38.9A1.7 1.7 0 0 0 21.78 11H22v2.6h-.22a1.7 1.7 0 0 0-1.58 1.04L19.4 15z"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 checks:'<path d="m1 12 5 5L17 6M10 12l5 5L23 6"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
 moon:'<path d="M20.9 13a9 9 0 0 1-9.9-9.9A9 9 0 1 0 20.9 13z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 shield:'<path d="m12 22 7-4V6l-7-4-7 4v12l7 4Z"/><path d="m9 12 2 2 4-4"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5M21 12H9"/>',
 edit:'<path d="m12 19 7-7 3 3-7 7-4 1 1-4ZM18 13l3 3M4 20H3V4a1 1 0 0 1 1-1h12"/>',
 trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
 lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',
 star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
 expand:'<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3"/>',
 minimize:'<path d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M3 16h3a2 2 0 0 1 2 2v3M21 16h-3a2 2 0 0 0-2 2v3"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
 share:'<path d="M13 4l7 7-7 7v-4c-6 0-9 2-11 6 0-8 4-14 11-14V4z"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
 volume:'<path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a5 5 0 0 1 0 6M18 6a9 9 0 0 1 0 12"/>',
 mute:'<path d="M11 5 6 9H3v6h3l5 4V5ZM3 3l18 18"/>'
};
const ico=(name,size=20)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.chat}</svg>`;
const avatar=(name,opts={})=>`<span class="avatar ${opts.large?'avatar-lg':''} ${opts.group?'avatar-group':''}" ${opts.path?`data-avatar="${e(opts.path)}"`:''}>${opts.group?ico('users',24):e(initials(name))}</span>`;
const button=(text,action,kind='secondary',attrs='')=>`<button type="button" class="btn ${kind}" data-action="${action}" ${attrs}>${text}</button>`;
const brand=()=>`<div class="brand-mark" aria-hidden="true"><span>C</span></div>`;
const dateLabel=at=>new Date(at||Date.now()).toLocaleDateString([],{month:'short',day:'numeric'});
const validApkUrl=()=>{const url=import.meta.env?.VITE_ANDROID_APK_URL||'https://github.com/Dipam03/Crodyto-Chats/releases/download/android-debug-latest/Crodyto-Chats-debug.apk';try{const p=new URL(url);return p.protocol==='https:'?p.href:'';}catch{return ''}};

const ORIGINAL_STICKERS=['🐻','🐱','🐼','🐸','🐶','🦊','🐧','🐰','🥳','😎','😍','😂','🥹','😭','😴','🤩','🫶','💚','💙','✨','🎉','💯','🔥','🚀'];

export function createUI(root,api,{demo=false}={}){
 const S={me:null,profile:null,tab:'chats',pins:new Set(),accent:localStorage.getItem('crodyto-accent')||'mint',filter:'all',search:'',inbox:{},friends:{},requests:{},blocked:{},statusByUser:{},statusViews:{},selected:null,messages:[],members:{},chatMeta:{},receipts:{},typing:{},presence:null,profiles:{},modal:null,found:null,foundStatus:'none',otpEmail:'',otpStage:'email',loginStage:'login',suggestions:[],suggestionsBusy:false,suggestionsLoaded:false,suggestionsError:'',mediaReturn:null,mediaHistory:false,pendingAvatar:null,pendingMedia:null,uploading:false,uploadProgress:0,incoming:null,callState:null,callHistory:{},statusPrivacy:{audience:'friends',closeFriends:[],selectedFriends:[]},statusEngagement:{},statusActivity:{likes:{},comments:{}},theme:localStorage.getItem('crodyto-theme')||'light',active:false};
 let shell=false,session=0,unsubs=[],chatSubs=[],statusSubs=[],callHistorySubs=new Map(),installPrompt=null,recorder=null,recordStream=null,typingTimeout=null,readingTimeout=null,mediaCache=new Map(),calling=null,busyInviteIds=new Set(),handledInviteIds=new Set();
 document.documentElement.dataset.theme=S.theme;
  document.documentElement.dataset.accent=S.accent;
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;updateInstallVisibility()});
 window.addEventListener('appinstalled',()=>{installPrompt=null;toast('App installed!');updateInstallVisibility()});
 window.addEventListener('online',()=>{document.getElementById('connection-badge')?.remove();toast('Back online')});
 window.addEventListener('offline',()=>showConnection());
 const $=(id)=>document.getElementById(id);
 function toast(message,kind='info'){
  let host=$('toast-host');if(!host){host=document.createElement('div');host.id='toast-host';host.className='toast-host';host.setAttribute('role','status');document.body.append(host)}
  const box=document.createElement('div');box.className='toast '+(kind==='error'?'toast-error':'');box.textContent=String(message);host.append(box);setTimeout(()=>box.remove(),4800);
 }
 let lastErrorKey='',lastErrorTime=0;
 function showError(error){
  console.error('[Crodyto Chats]',error);
  const msg=parseError(error),now=Date.now();
  if(msg===lastErrorKey&&now-lastErrorTime<12000)return;
  lastErrorKey=msg;lastErrorTime=now;toast(msg,'error');
 }
 const action=async(button,callback)=>{if(button?.disabled)return;button&&(button.disabled=true);try{await callback()}catch(err){showError(err)}finally{if(button?.isConnected)button.disabled=false}};
 const extras=createExtrasUI({
  root,api,notify:message=>toast(message),showError,
  getContext:()=>({me:S.me?.uid,profile:S.profile,chatId:S.selected,messages:S.messages,chat:S.inbox[S.selected]}),
  onJoin:async chatId=>{
   S.inbox[chatId]??={chatId,kind:'community',title:'Community',lastText:'Joined community',updatedAt:Date.now()};
   if(S.modal)showModal(null);
   setTab('chats');await openChat(chatId);
  }
 });
 function unlisten(list){list.forEach(stop=>{try{stop?.()}catch{}});list.length=0}
 function cleanup(){clearPendingMedia();extras.close();hideIncomingBanner();busyInviteIds.clear();handledInviteIds.clear();unlisten(unsubs);unlisten(chatSubs);unlisten(statusSubs);for(const off of callHistorySubs.values())off();callHistorySubs.clear();clearTimeout(readingTimeout);clearTimeout(typingTimeout);calling?.cleanup();calling=null;mediaCache.clear();S.selected=null;S.messages=[];S.inbox={};S.friends={};S.requests={};S.blocked={};S.statusByUser={};S.statusViews={};S.callHistory={};S.profiles={};S.statusEngagement={};S.statusActivity={likes:{},comments:{}};S.statusPrivacy={audience:'friends',closeFriends:[],selectedFriends:[]};S.suggestions=[];S.suggestionsBusy=false;S.suggestionsLoaded=false;S.suggestionsError='';S.found=null;S.foundStatus='none';S.mediaReturn=null;S.mediaHistory=false;S.modal=null;S.tab='chats';S.filter='all';S.search='';S.pins=new Set();shell=false;S.active=false;}
 function showConnection(){if($('connection-badge'))return;const badge=document.createElement('div');badge.id='connection-badge';badge.className='connection-badge';badge.textContent='Offline · Messages will work when connection returns';document.body.append(badge)}
 function updateInstallVisibility(){const elt=$('install-btn');if(elt)elt.hidden=!installPrompt;}
 function authScreen(){
  shell=false;
  root.innerHTML=`<div class="auth-layout"><section class="auth-left"><div class="auth-top">${brand()}<span class="wordmark">crodyto<span> chats</span></span></div><div class="auth-main">
    <div class="eyebrow">A BETTER WAY TO STAY CLOSE</div><h1>Every conversation<br><span>starts here.</span></h1><p class="auth-sub">A beautiful space to connect with friends, share memories and stay in touch. Sign in with your Crodyto account.</p>
    <div class="auth-card" id="auth-card">${authForm()}</div>${demo?'<div class="demo-tag">Interactive preview · sample data only. OTP: <strong>123456</strong></div>':''}
    <p class="secure-note">${ico('shield',16)} Your sign-in uses a verified identity provider.</p></div><div class="auth-footer">© Crodyto · Built for meaningful connections</div></section>
    <section class="auth-right" aria-hidden="true"><div class="hero-orb orb-a"></div><div class="hero-orb orb-b"></div><div class="hero-card hero-one">${avatar('Maya Chen')}<div><b>Maya Chen</b><p>Hey! Have you seen the new design? ✨</p></div><span class="hero-time">09:42</span></div><div class="hero-card hero-two">${avatar('Alex Morgan')}<div><b>Alex Morgan</b><p>It looks amazing! Let's catch up soon.</p></div><span class="hero-time">09:43</span></div><div class="hero-floating">${ico('check',18)} Secure · Simple · Connected</div><div class="hero-bottom"><span>YOUR PEOPLE, ONE PLACE</span><h2>Conversations that<br>feel like home.</h2></div></section></div>`;
 }
 function authForm(){
  if(!demo){
   const register=S.loginStage==='register';
   if(S.loginStage==='await-verification')return `<div class="card-step"><span class="step-icon">${ico('shield',23)}</span><h2>Verify your email</h2><p>We sent a single-use verification link to <b>${e(S.otpEmail)}</b>. Open the link in your inbox to continue. No profile or password is created before verification.</p></div><div class="stack-form">${button('Resend verification link','resend-signup-link','primary')}${button('Back to sign in','back-to-login','soft')}</div>`;
   return `<div class="card-step"><span class="step-icon">${ico('lock',23)}</span><h2>${register?'Verify before joining':'Welcome back'}</h2><p>${register?'Start with an email verification link. You’ll set your password only after verifying the address.':'Sign in with the same email and password you used on the original Crodyto Chats.'}</p></div>
    <form data-form="${register?'password-register':'password-login'}" class="stack-form">
     <label for="signin-email">Email address</label><input id="signin-email" name="email" type="email" autocomplete="email" value="${e(S.otpEmail)}" placeholder="you@example.com" required maxlength="254">
     ${register?'':`<label for="signin-password">Password</label><input id="signin-password" name="password" type="password" autocomplete="current-password" minlength="6" required placeholder="Your password">`}
     <button class="btn primary full" type="submit">${register?'Send verification email':'Sign in'} ${ico('arrow',19)}</button>
    </form>
    <div class="auth-alternatives">
     ${button(register?'Already have an account? Sign in':'New here? Create an account','toggle-register','soft')}
     ${!register?button('Forgot password?','reset-password','quiet'):''}
     <p>Or use another sign-in method</p>
     <button type="button" class="btn soft full" data-action="google-login">Continue with Google</button>
     <button type="button" class="btn quiet full" data-action="email-link">Send secure email sign-in link</button>
     <small>Google and Email Link require enabling those providers in Firebase Authentication. No Cloud Functions or custom domain required.</small>
    </div>`;
  }
  return S.otpStage==='email'?`<div class="card-step"><span class="step-icon">${ico('lock',23)}</span><h2>Welcome to Crodyto</h2><p>Interactive demo login · Enter any sample email.</p></div><form data-form="send-otp" class="stack-form"><label for="signin-email">Email address</label><input id="signin-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" value="${e(S.otpEmail)}" required maxlength="254"><button class="btn primary full" type="submit">Get demo code ${ico('arrow',19)}</button></form>`:
  `<div class="card-step"><span class="step-icon">${ico('shield',23)}</span><h2>Preview verification</h2><p>Demo code: <strong>123456</strong></p></div><form data-form="verify-otp" class="stack-form"><label for="signin-otp">6-digit demo code</label><input id="signin-otp" name="code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required><button class="btn primary full" type="submit">Enter preview ${ico('arrow',19)}</button></form><div class="auth-actions">${button('Use another email','change-email','text')}</div>`;
 }

 function passwordSetup(){root.innerHTML=`<div class="onboarding"><div class="onboarding-box"><div class="onboard-logo">${brand()}<span class="wordmark">crodyto chats</span></div><div class="eyebrow">EMAIL VERIFIED</div><h1>Create a password</h1><p>Your inbox is verified. Choose your account password before setting up your profile.</p><form class="stack-form" data-form="verified-password"><label for="new-password">Password (at least 8 characters)</label><input id="new-password" name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="128"><label for="repeat-password">Confirm password</label><input id="repeat-password" name="confirm" type="password" autocomplete="new-password" required minlength="8" maxlength="128"><button class="btn primary full" type="submit">Continue to profile ${ico('arrow',19)}</button></form>${button('Sign out','logout','text')}</div></div>`;}
 function verificationRequired(){root.innerHTML=`<div class="onboarding"><div class="onboarding-box"><div class="onboard-logo">${brand()}<span class="wordmark">crodyto chats</span></div><h1>Verify your email</h1><p>Your email is not verified yet. Check your inbox before creating a profile.</p><div class="stack-form">${button('Send verification email','send-existing-verification','primary')}${button('I verified it — check again','refresh-verification','soft')}${button('Sign out','logout','quiet')}</div></div></div>`;}
 function onboarding(){root.innerHTML=`<div class="onboarding"><div class="onboarding-box"><div class="onboard-logo">${brand()}<span class="wordmark">crodyto chats</span></div><div class="eyebrow">ONE LAST THING</div><h1>Make it yours.</h1><p>Choose how your friends will find you. Your username can only be claimed once.</p><form data-form="create-profile" class="stack-form"><label for="display-name">Display name</label><input id="display-name" name="name" placeholder="Your name" minlength="2" maxlength="60" required><label for="user-handle">Unique username</label><div class="input-prefix"><span>@</span><input id="user-handle" name="username" placeholder="yourname" pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" required></div><small>3–24 characters. Letters, numbers and underscores only.</small><button type="submit" class="btn primary full">Create profile ${ico('arrow',19)}</button></form>${button('Sign out','logout','text')}</div></div>`;}
 async function startSignedIn(){
  const n=++session;cleanup();root.innerHTML='<div class="boot">Loading your conversations…</div>';
  try{const profile=await api.getProfile();if(n!==session)return;
   S.profile=profile;if(!profile){if(!demo&&!api.isVerified())verificationRequired();else if(!demo&&api.needsInitialPassword())passwordSetup();else onboarding();return}
   S.profiles[S.me.uid]=profile;mountShell();
   const invited=new URLSearchParams(location.search).get('add');
   if(invited&&validUsername(invited)){
    const next=new URL(location.href);next.searchParams.delete('add');
    history.replaceState(history.state,'',next.pathname+next.search+next.hash);
    S.found=null;showModal('add-friend',{username:invited});
   }
   api.getStatusPrivacy?.().then(p=>{S.statusPrivacy=p;drawSidebar()}).catch(err=>console.warn('Status privacy not loaded',err?.code||err?.message));
   unsubs.push(api.watchInbox((data,err)=>{if(err)return showError(err);S.inbox=data||{};syncCallHistorySubscriptions();drawSidebar();drawMainHeader()}));
   unsubs.push(api.watchFriends((data,err)=>{if(err)return showError(err);S.friends=data||{};syncFriendProfiles();refreshStatusSubscriptions();drawSidebar();api.syncDiscoveryConnections?.().catch(err=>console.warn('Friend discovery sync:',err?.code||err?.message));if(S.tab==='friends')refreshSuggestions()}));
   unsubs.push(api.watchRequests((data,err)=>{if(err)return showError(err);S.requests=data||{};drawSidebar();updateNavBadges()}));
   unsubs.push(api.watchBlocked((data,err)=>{if(err)return showError(err);S.blocked=data||{};if(S.modal?.kind==='blocked-list')showModal('blocked-list');for(const uid of Object.keys(S.blocked))fetchProfile(uid);}));
   unsubs.push(api.watchIncomingCalls((data,err)=>{
    if(err)return showError(err);
    const offers=Object.values(data||{});
    if(S.incoming&&!offers.some(x=>x.callId===S.incoming.callId)){S.incoming=null;hideIncomingBanner();}
    const active=calling?.state()?.active;
    for(const offer of offers){
     if(offer.callId===S.incoming?.callId||handledInviteIds.has(offer.callId))continue;
     if((active||S.incoming)&&!busyInviteIds.has(offer.callId)){
      busyInviteIds.add(offer.callId);
      api.endCall(offer.chatId,offer.callId,'busy').catch(err=>console.warn('Could not reject a second call',err));
     }else if(!active&&!S.incoming){
      S.incoming=offer;
      showIncoming(offer);
      if(document.visibilityState==='visible'){
       api.acknowledgeCall(offer.chatId,offer.callId).catch(err=>console.warn('Call delivery acknowledgement failed',err));
      }
     }
    }
   }));
   unsubs.push(api.online());
   calling=createCalling(api,S.me.uid,{onEvent:handleCallEvent});
   if(!navigator.onLine)showConnection();
  }catch(err){
   showError(err);
   root.innerHTML=`<main class="boot-error"><h2>Could not load your account</h2>
   <p>${e(parseError(err))}</p>
   <p>Your sign-in may have succeeded, but live Realtime Database security rules can still deny profile access. No data was deleted.</p>
   <p><a href="https://console.firebase.google.com/project/crodytolaunchingsoon/database" target="_blank" rel="noopener noreferrer">Review Firebase Realtime Database rules</a></p>
   ${button('Retry','reload','primary')}${button('Sign out','logout')}</main>`;
  }
 }
 function refreshStatusSubscriptions(){
  unlisten(statusSubs);S.statusByUser={};
  // One listener per friend; cap the live feed and never subscribe to strangers.
  const owners=[S.me?.uid,...Object.keys(S.friends)].filter(Boolean).slice(0,120);
  for(const owner of owners){
   statusSubs.push(api.watchStatuses(owner,(data,err)=>{
    if(err){console.warn('Status feed:',err.code||err.message);return;}
    S.statusByUser[owner]=data||{};
    if(S.tab==='status'){drawSidebar();drawMain();}
   }));
  }
  statusSubs.push(api.watchStatusViews((data,err)=>{if(!err){S.statusViews=data||{};if(S.tab==='status')drawSidebar();if(S.modal?.kind==='view-status'&&S.modal.uid===S.me.uid)for(const item of liveStatusItems(S.me.uid))syncStatusPullup(item.id);}}));
  if(api.watchStatusActivity)statusSubs.push(api.watchStatusActivity(activity=>{
   S.statusActivity=activity||{likes:{},comments:{}};
   for(const item of liveStatusItems(S.me.uid)){
    const id=item.id,likes=Object.values(S.statusActivity.likes?.[id]||{});
    const comments=Object.entries(S.statusActivity.comments?.[id]||{}).map(([key,v])=>({id:key,...v})).sort((a,b)=>a.at-b.at);
    S.statusEngagement[S.me.uid+':'+id]={likes,comments};
    updateStatusCount(S.me.uid,id);
    syncStatusPullup(id);
   }
   if(S.modal?.kind==='status-activity')showModal('status-activity');
  }));
 }
 // Show private viewers, hearts and replies inside the owner's status preview.
 function statusPullupData(id){const d=S.statusEngagement[S.me.uid+':'+id]||{likes:[],comments:[]};return {views:Object.entries(S.statusViews[id]||{}),likes:d.likes||[],comments:d.comments||[]};}
 function statusPullupMarkup(id){
  const {views,likes,comments}=statusPullupData(id);
  const profile=(uid,name)=>S.profiles[uid]||{name};
  const viewerRows=views.map(([uid,at])=>{const p=profile(uid,'Viewer');return `<div class="status-pullup-person">${avatar(p.name,{path:p.avatarPath})}<span><b>${e(p.name)}</b><small>${timeAgo(at)}</small></span></div>`}).join('');
  const likedRows=likes.map(p=>{const member=profile(p.uid,'Friend');return `<div class="status-pullup-person">${avatar(member.name,{path:member.avatarPath})}<span><b>${e(member.name)}</b><small>Liked · ${timeAgo(p.at)}</small></span>${ico('heart',17)}</div>`}).join('');
  const replyRows=comments.map(c=>{const p=profile(c.author,'Friend');return `<div class="status-pullup-reply">${avatar(p.name,{path:p.avatarPath})}<div><b>${e(p.name)}</b><small>${timeAgo(c.at)}</small><p>${e(c.text)}</p>${c.chatId?button('Open chat','open-status-reply-chat','soft',`data-id="${e(c.chatId)}"`):''}</div></div>`}).join('');
  return `<div class="status-pullup-counts"><span>${ico('eye',17)} <b>${views.length}</b> views</span><span>${ico('heart',17)} <b>${likes.length}</b> likes</span><span>${ico('chat',17)} <b>${comments.length}</b> replies</span></div><section class="status-pullup-section"><h3>${ico('eye',16)} Viewed by</h3>${viewerRows||'<p class="status-pullup-empty">No views yet</p>'}</section><section class="status-pullup-section"><h3>${ico('heart',16)} Likes</h3>${likedRows||'<p class="status-pullup-empty">No likes yet</p>'}</section><section class="status-pullup-section"><h3>${ico('chat',16)} Replies</h3>${replyRows||'<p class="status-pullup-empty">No replies yet</p>'}</section>`;
 }
 function syncStatusPullup(id){
  if(S.modal?.kind!=='view-status'||S.modal.uid!==S.me.uid)return;
  const panel=[...root.querySelectorAll('.status-pullup')].find(el=>el.dataset.statusId===id);if(!panel)return;
  const data=statusPullupData(id),summary=panel.querySelector('.status-pullup-summary'),content=panel.querySelector('.status-pullup-content');
  if(summary)summary.textContent=`${data.views.length} views · ${data.likes.length} likes · ${data.comments.length} replies`;
  if(content&&!content.hidden){content.innerHTML=statusPullupMarkup(id);fillAvatars(content);}
 }
 function toggleStatusPullup(id,expanded){
  if(S.modal?.kind!=='view-status'||S.modal.uid!==S.me.uid)return;
  const panel=[...root.querySelectorAll('.status-pullup')].find(el=>el.dataset.statusId===id);if(!panel)return;
  const handle=panel.querySelector('.status-pullup-handle'),content=panel.querySelector('.status-pullup-content');
  if(!handle||!content)return;
  panel.classList.toggle('expanded',expanded);handle.setAttribute('aria-expanded',String(expanded));content.hidden=!expanded;
  if(expanded){
   syncStatusPullup(id);
   const data=statusPullupData(id),ids=[...new Set([...data.views.map(p=>p[0]),...data.likes.map(p=>p.uid),...data.comments.map(c=>c.author)])].filter(uid=>uid&&!S.profiles[uid]).slice(0,50);
   Promise.all(ids.map(uid=>fetchProfile(uid).catch(()=>null))).then(()=>{if(handle.isConnected&&handle.getAttribute('aria-expanded')==='true')syncStatusPullup(id);});
  }
 }
 let statusPullTouch=null;
 function liveStatusItems(owner){
  return Object.entries(S.statusByUser[owner]||{}).filter(([,x])=>x&&x.expiresAt>Date.now()).map(([id,x])=>({id,...x})).sort((a,b)=>a.at-b.at);
 }
 function statusRows(){
  const owners=[S.me?.uid,...Object.keys(S.friends)].filter(Boolean);
  return owners.map(uid=>({uid,items:liveStatusItems(uid),profile:S.profiles[uid]||(uid===S.me.uid?S.profile:{})})).filter(x=>x.uid===S.me.uid||x.items.length);
 }
 function drawStatusMain(){
  const main=$('conversation');if(!main)return;
  const count=statusRows().filter(x=>x.items.length).length;
  main.innerHTML=`<div class="status-welcome"><span class="status-welcome-icon">${ico('status',38)}</span><span class="welcome-label">CRODYTO STATUS</span><h2>Share the little moments.</h2><p>Post a photo, video or thought. Your friends can see it for 24 hours.</p><div class="status-welcome-actions">${button(`${ico('plus',18)} Add my status`,'create-status','primary')}${button(`${ico('status',18)} View my status`,'view-status','soft',`data-uid="${e(S.me.uid)}"`)}${button(`${ico('heart',18)} Status activity`,'status-activity','soft')}</div><small>${count} people have active status updates. Only accepted friends can see yours.</small></div>`;
 }
 function mountShell(){
  shell=true;
  root.innerHTML=`<div class="app-shell" id="app-shell">
    <nav class="rail" aria-label="Main navigation"><div class="rail-logo" title="Crodyto Chats">${brand()}</div><div class="rail-nav">
    ${navBtn('home','chats','Home')}${navBtn('status','status','Status')}${navBtn('phone','calls','Calls')}</div>
    <div class="rail-bottom"><button type="button" class="rail-item desktop-fullscreen-button" data-action="toggle-fullscreen" aria-label="Enter fullscreen" title="Enter fullscreen" aria-pressed="false">${ico('expand',22)}</button><button class="rail-avatar" data-action="account-menu" aria-label="My profile and settings">${avatar(S.profile.name,{path:S.profile.avatarPath})}</button></div></nav>
    <aside class="sidebar"><header class="sidebar-header"><div><div class="sidebar-kicker"><span class="brand-signal" aria-hidden="true"></span>CRODYTO CHATS</div><h1 id="sidebar-title">Chats</h1></div><div class="header-tools"><button type="button" class="profile-inline profile-sidebar" data-action="account-menu" aria-label="My profile and privacy">${avatar(S.profile.name,{path:S.profile.avatarPath})}</button></div></header><div id="sidebar-search-area"></div><div class="sidebar-content" id="sidebar-content"></div><div class="sidebar-foot"><div class="user-mini">${avatar(S.profile.name,{path:S.profile.avatarPath})}<span><b>${e(S.profile.name)}</b><small>@${e(S.profile.username)}</small></span></div><button type="button" class="icon-button" title="Profile and settings" aria-label="Profile and settings" data-action="account-menu">${ico('settings')}</button></div></aside>
    <main class="conversation" id="conversation"></main>
    <button type="button" id="home-add-friend" class="home-add-friend-fab" data-action="find-friend" title="Add friends and see friend suggestions" aria-label="Add friends and discover friends of friends" hidden>${ico('plus',29)}</button>
    <button type="button" class="profile-floating" data-action="account-menu" title="My profile and privacy" aria-label="My profile and privacy">${avatar(S.profile.name,{path:S.profile.avatarPath})}</button>
    <nav class="mobile-nav" aria-label="Mobile navigation">${navBtn('home','chats','Home')}${navBtn('status','status','Status')}${navBtn('phone','calls','Calls')}</nav>
    <div id="modal-host"></div><div id="call-host"></div>
  </div>${demo?'<div class="preview-banner">Preview mode · Sample conversations only · <a href="./">Live app</a></div>':''}`;
  drawSidebar();drawMain();updateNavBadges();updateHomeFab();fillAvatars(root);
  if(!history.state?.crodytoScreen)history.replaceState({...history.state,crodytoScreen:'home'},'');
 }
 function navBtn(icon,tab,label){return `<button class="rail-item ${S.tab===tab?'active':''}" data-action="tab" data-tab="${tab}" aria-label="${label}" title="${label}">${ico(icon,22)}<span>${label}</span>${tab==='requests'?'<i class="nav-dot" hidden></i>':''}</button>`;}
 function updateNavBadges(){root.querySelectorAll('.rail-item[data-tab="requests"] .nav-dot').forEach(x=>x.hidden=!Object.keys(S.requests).length)}
 function updateHomeFab(){const button=$('home-add-friend');if(button)button.hidden=S.tab!=='chats'||Boolean(S.selected)}
 function leaveChat(){
  clearPendingMedia();
  extras.close();
  const previous=S.selected;
  clearTimeout(typingTimeout);
  if(previous)api.setTyping(previous,false).catch(()=>{});
  unlisten(chatSubs);
  S.selected=null;S.messages=[];S.members={};S.chatMeta={};S.receipts={};S.typing={};S.presence=null;
  root.querySelector('.app-shell')?.classList.remove('mobile-chat');updateHomeFab();
 }
 function setTab(tab,{record=true}={}){
  if(tab==='home')tab='chats';
  extras.close();
  const changed=S.tab!==tab;
  if(changed&&S.selected)leaveChat();
  S.tab=tab;S.search='';
  root.querySelectorAll('.rail-item').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));
  drawSidebar();root.querySelector('.app-shell')?.classList.remove('mobile-chat');drawMain();updateHomeFab();
  if(tab==='friends')refreshSuggestions();
  if(changed&&record&&shell)history.pushState({crodytoScreen:'tab',tab},'');
 }
 function friendSuggestionMarkup(){
  const candidates=S.suggestions.filter(person=>person.uid!==S.me?.uid&&!S.friends[person.uid]&&!S.blocked[person.uid]);
  if(S.suggestionsBusy&&!S.suggestionsLoaded)return '<p class="mutual-suggestion-empty" role="status">Finding friends of friends…</p>';
  if(S.suggestionsError)return '<p class="mutual-suggestion-empty" role="alert">'+e(S.suggestionsError)+'</p>';
  if(!candidates.length)return '<p class="mutual-suggestion-empty">No mutual-friend suggestions yet. Your friends and suggested people can enable <b>Mutual friend suggestions</b> in Profile → Settings. You can always search by username.</p>';
  return '<div class="mutual-suggestion-list">'+candidates.map(p=>{
   const count=Math.max(0,Number(p.mutualCount)||0),state=p.requestState||'none';
   const label=count+' mutual friend'+(count===1?'':'s');
   const operation=state==='pending'?button('Withdraw','suggest-withdraw','quiet',`data-uid="${e(p.uid)}"`)
    :state==='incoming'?button('Accept','suggest-accept','primary',`data-uid="${e(p.uid)}"`)
    :button(`${ico('plus',15)} Add`,'suggest-request','soft',`data-uid="${e(p.uid)}"`);
   return '<div class="mutual-suggestion-row">'+avatar(p.name||p.username,{path:p.avatarPath})+
    '<span class="mutual-suggestion-person"><b>'+e(p.name)+'</b><small>@'+e(p.username)+'</small><small>'+ico('users',13)+' '+e(label)+'</small></span>'+operation+'</div>';
  }).join('')+'</div>';
 }
 function renderFriendSuggestions(){
  const target=$('friend-suggestion-results');
  if(target){target.innerHTML=friendSuggestionMarkup();fillAvatars(target)}
 }
 async function refreshSuggestions(){
  if(S.suggestionsBusy||!S.me||!api.getFriendSuggestions)return;
  S.suggestionsBusy=true;S.suggestionsError='';renderFriendSuggestions();
  try{S.suggestions=await api.getFriendSuggestions()||[];S.suggestionsLoaded=true;}
  catch(err){S.suggestionsError='Could not load suggestions. Check your connection and try Refresh.';console.warn('Suggestions not available:',err?.code||err?.message)}
  finally{S.suggestionsBusy=false;renderFriendSuggestions();if(S.tab==='friends')drawSidebar()}
 }
 function syncFriendProfiles(){for(const uid of Object.keys(S.friends))fetchProfile(uid)}
 async function fetchProfile(uid){if(S.profiles[uid]||!uid)return S.profiles[uid];try{const p=await api.getUser(uid);if(p){S.profiles[uid]=p;drawSidebar();drawMainHeader()}return p}catch{return null}}
 function inboxRows(){
  let all=Object.values(S.inbox).filter(x=>!!x?.chatId).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  if(S.filter==='groups')all=all.filter(c=>c.kind==='group');
  if(S.filter==='pinned')all=all.filter(c=>S.pins.has(c.chatId));
  if(S.filter==='unread')all=all.filter(c=>c.lastSender&&c.lastSender!==S.me.uid&&(c.updatedAt||0)>(c.lastReadAt||0));
  if(S.search)all=all.filter(c=>(c.title||S.profiles[c.peerUid]?.name||'').toLowerCase().includes(S.search.toLowerCase()));
  return all.sort((a,b)=>Number(S.pins.has(b.chatId))-Number(S.pins.has(a.chatId))||(b.updatedAt||0)-(a.updatedAt||0));
 }
 function callStatus(call){
  if(call.status==='ringing')return call.expiresAt&&call.expiresAt<Date.now()?(call.caller===S.me.uid?'No answer':'Missed call'):(call.caller===S.me.uid?'Calling…':'Incoming call');
  if(call.status==='answered')return 'Connected';
  const reason=call.endReason||'ended';
  if(reason==='busy')return 'Busy';
  if(reason==='declined')return 'Declined';
  if(reason==='cancelled')return 'Cancelled';
  if(reason==='missed'||reason==='timeout')return 'Missed';
  return 'Ended';
 }
 function callDescription(call){
  const kind=call.callType||call.type,label=kind==='video'?'Video call':'Audio call';
  const peer=call.caller===S.me.uid?call.callee:call.caller;
  const name=S.profiles[peer]?.name||S.inbox[call.chatId]?.title||'Contact';
  return call.caller===S.me.uid?'You called '+name+' · '+label:name+' called you · '+label;
 }
 function allCallHistory(){
  return Object.values(S.callHistory).flat().filter(x=>x&&x.callId&&S.inbox[x.chatId])
   .sort((a,b)=>(b.at||0)-(a.at||0));
 }
 function callHistoryRow(call){
  const peer=call.caller===S.me.uid?call.callee:call.caller,p=S.profiles[peer]||{};
  return '<button type="button" class="call-history-row" data-action="open-call-chat" data-id="'+e(call.chatId)+'">'+avatar(p.name||'Contact',{path:p.avatarPath})+'<span class="call-history-copy"><b>'+e(p.name||S.inbox[call.chatId]?.title||'Contact')+'</b><small>'+ico(call.type==='video'?'video':'phone',15)+' '+e(call.caller===S.me.uid?'Outgoing':'Incoming')+' '+e(call.type==='video'?'video':'audio')+' · '+e(callStatus(call))+'</small></span><time>'+timeAgo(call.at)+'</time></button>';
 }
 function drawCallsMain(){
  const main=$('conversation');if(!main)return;
  const calls=allCallHistory();
  main.innerHTML='<div class="calls-main"><div class="calls-main-icon">'+ico('phone',36)+'</div><h2>Call history</h2><p>'+(calls.length?'You have '+calls.length+' recorded calls. Select a call to open its conversation.':'Audio calls, video calls and missed calls will appear here when you start calling friends.')+'</p></div>';
 }
 function syncCallHistorySubscriptions(){
  if(!api.watchCallHistory)return;
  const directIds=new Set(Object.values(S.inbox).filter(c=>c?.kind==='direct'&&c.chatId).map(c=>c.chatId));
  for(const [id,unsubscribe] of callHistorySubs)if(!directIds.has(id)){unsubscribe();callHistorySubs.delete(id);delete S.callHistory[id];}
  for(const id of directIds)if(!callHistorySubs.has(id)){
   const stop=api.watchCallHistory(id,(calls,err)=>{
    if(err){console.warn('Call history unavailable for',id,err?.code||err?.message);return;}
    S.callHistory[id]=calls||[];
    if(S.tab==='calls'){drawSidebar();drawCallsMain();}
    if(S.selected===id)drawMessages();
   });
   callHistorySubs.set(id,stop);
  }
 }
 function drawSidebar(){
  if(!shell||!$('sidebar-content'))return;
  const titles={home:'Home',chats:'Home',status:'Status',calls:'Calls',friends:'Friends',requests:'Requests',settings:'Settings'};
  $('sidebar-title').textContent=titles[S.tab];
  const search=$('sidebar-search-area');
  search.innerHTML=S.tab==='chats'?`<label class="search-box">${ico('search',18)}<input id="sidebar-search" aria-label="Search conversations" placeholder="Search conversations" value="${e(S.search)}"></label><div class="filters">${['all','unread','groups','pinned'].map(k=>`<button type="button" class="filter ${S.filter===k?'selected':''}" data-action="filter" data-filter="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div><button type="button" class="memo-shortcut" data-action="open-memo">${ico('star',19)}<span><b>Keep Memo</b><small>Notes and saved messages · Only you</small></span>${ico('arrow',16)}</button>`:S.tab==='friends'?`<label class="search-box">${ico('search',18)}<input id="sidebar-search" aria-label="Search friends" placeholder="Search your friends" value="${e(S.search)}"></label>`:'';
  const panel=$('sidebar-content');
  if(S.tab==='home'){
   const countChats=Object.keys(S.inbox).length,countFriends=Object.keys(S.friends).length,countRequests=Object.keys(S.requests).length;
   panel.innerHTML=`<section class="line-home-profile">${avatar(S.profile.name,{large:true,path:S.profile.avatarPath})}<div><h2>${e(S.profile.name)}</h2><small>@${e(S.profile.username)}</small><p>${e(S.profile.bio||'Stay close with Crodyto')}</p></div><button type="button" class="icon-button" data-action="profile" aria-label="Edit my profile">${ico('edit',18)}</button></section>
   <div class="list-heading">YOUR SPACE</div><div class="line-home-stats"><button type="button" data-action="tab" data-tab="chats"><b>${countChats}</b><span>Chats</span></button><button type="button" data-action="tab" data-tab="friends"><b>${countFriends}</b><span>Friends</span></button><button type="button" data-action="tab" data-tab="requests"><b>${countRequests}</b><span>Requests</span></button></div>
   <div class="list-heading">QUICK ACCESS</div><div class="line-shortcuts">
    <button type="button" data-action="open-memo">${ico('star',21)}<span><b>Keep Memo</b><small>Your private messages and notes</small></span>${ico('arrow',16)}</button>
    <button type="button" data-action="find-friend">${ico('userplus',21)}<span><b>Add friends</b><small>Find people by username</small></span>${ico('arrow',16)}</button>
    <button type="button" data-action="new-group">${ico('group',21)}<span><b>New group</b><small>Chat with your people</small></span>${ico('arrow',16)}</button>
    <button type="button" data-action="create-status">${ico('status',21)}<span><b>Share an update</b><small>Choose who sees your status</small></span>${ico('arrow',16)}</button>
    <button type="button" data-action="discover-communities">${ico('users',21)}<span><b>Communities</b><small>Find open chats and interests</small></span>${ico('arrow',16)}</button>
    <button type="button" data-action="share-invite">${ico('share',21)}<span><b>My QR friend code</b><small>Invite people by QR</small></span>${ico('arrow',16)}</button>
   </div>`;
  }else if(S.tab==='status'){
   const rows=statusRows();panel.innerHTML=`<div class="status-intro"><b>Updates</b><small>Updates disappear after 24 hours</small>${button(`${ico('plus',17)} Add status`,'create-status','primary')}</div><button class="status-activity-shortcut" type="button" data-action="status-activity">${ico('heart',18)} <span><b>My Status activity</b><small>See who liked or replied</small></span>${ico('arrow',17)}</button><div class="status-list">${rows.map(({uid,items,profile})=>{const mine=uid===S.me.uid,latest=items.at(-1);return `<button class="status-row" data-action="view-status" data-uid="${e(uid)}"><span class="status-ring ${items.length?'is-active':''}">${avatar(profile.name||'Friend',{path:profile.avatarPath})}</span><span class="status-row-copy"><b>${e(mine?'My status':profile.name||'Friend')}</b><small>${items.length?`${items.length} update${items.length===1?'':'s'} · ${timeAgo(latest?.at)}`:mine?'Tap to post an update':'No updates'}</small></span>${mine?ico('plus',19):''}</button>`}).join('')}</div>`;
  }else if(S.tab==='chats'){
   const rows=inboxRows();panel.innerHTML=rows.length?`<div class="list-heading">${S.filter==='all'?'RECENT CHATS':e(S.filter.toUpperCase())}<span>${rows.length}</span></div><div class="chat-list">${rows.map(chatRow).join('')}</div>`:`<div class="side-empty"><div class="side-empty-icon">${ico('chat',26)}</div><b>No conversations found</b><p>Connect with a friend to start chatting.</p>${button('Find friends','find-friend','soft')}</div>`;
   }else if(S.tab==='calls'){
    const calls=allCallHistory();
    panel.innerHTML=calls.length?'<div class="list-heading">RECENT CALLS<span>'+calls.length+'</span></div><div class="call-history-list">'+calls.map(callHistoryRow).join('')+'</div>':'<div class="side-empty"><div class="side-empty-icon">'+ico('phone',26)+'</div><b>No calls yet</b><p>Audio, video and missed calls will show here.</p></div>';
   }else if(S.tab==='friends'){
   const rows=Object.entries(S.friends).filter(([uid])=>!S.search||(S.profiles[uid]?.name||uid).toLowerCase().includes(S.search.toLowerCase()));
   const suggested=S.suggestions.filter(person=>!S.friends[person.uid]&&!S.blocked[person.uid]&&(!S.search||(person.name||person.username).toLowerCase().includes(S.search.toLowerCase())));
   panel.innerHTML=`<div class="list-heading">YOUR FRIENDS<span>${rows.length}</span></div>${rows.map(([uid,friend])=>{const p=S.profiles[uid]||{};return `<button class="friend-row" data-action="open-chat" data-id="${e(friend.chatId)}">${avatar(p.name||uid,{path:p.avatarPath})}<span><b>${e(p.name||'Friend')}</b><small>@${e(p.username||'')}</small></span><span class="friend-arrow">${ico('arrow',18)}</span></button>`}).join('')||`<div class="side-empty"><b>No friends yet</b><p>Search for someone by their username.</p>${button('Add a friend','find-friend','soft')}</div>`}${suggested.length?`<section class="friend-suggestions"><div class="list-heading">PEOPLE YOU MAY KNOW<span>${suggested.length}</span></div><p class="suggestions-note">Suggestions from mutual friends who opted in.</p>${suggested.map(p=>`<div class="suggestion-row">${avatar(p.name||p.username)}<span class="suggestion-details"><b>${e(p.name)}</b><small>@${e(p.username)} · ${p.mutualCount} mutual ${p.mutualCount===1?'friend':'friends'}</small></span>${button('Add','suggest-request','soft',`data-uid="${e(p.uid)}"`)}</div>`).join('')}</section>`:''}`;
  }else if(S.tab==='requests'){
   const requests=Object.entries(S.requests);panel.innerHTML=`<div class="list-heading">PENDING REQUESTS<span>${requests.length}</span></div>${requests.map(([uid,req])=>`<div class="request-row">${avatar(req.name)}<div class="request-details"><b>${e(req.name||'Someone')}</b><small>@${e(req.username||'')}</small><div class="request-actions">${button(`${ico('check',15)} Accept`,'accept-request','primary',`data-uid="${e(uid)}"`)}${button('Decline','decline-request','quiet',`data-uid="${e(uid)}"`)}</div></div></div>`).join('')||'<div class="side-empty"><b>All caught up!</b><p>New friend requests will appear here.</p></div>'}`;
  }else{
   panel.innerHTML=`<div class="settings-stack"><div class="settings-profile" data-action="profile" tabindex="0" role="button">${avatar(S.profile.name,{large:true,path:S.profile.avatarPath})}<div><b>${e(S.profile.name)}</b><small>@${e(S.profile.username)}</small><span>Edit your profile ${ico('arrow',14)}</span></div></div>
   <div class="settings-label">PREFERENCES</div><button class="settings-row" data-action="theme">${ico(S.theme==='dark'?'sun':'moon')}<span><b>Appearance</b><small>${S.theme==='dark'?'Dark mode':'Light mode'}</small></span>${ico('arrow',17)}</button>
   <button class="settings-row" data-action="accent"><span class="line-accent-indicator">●</span><span><b>Chat colors</b><small>${S.accent==='mint'?'Mint green':'Crodyto blue'}</small></span>${ico('arrow',17)}</button>
   <button class="settings-row" data-action="notifications">${ico('bell')}<span><b>Push notifications</b><small>Enable browser alerts</small></span>${ico('arrow',17)}</button>
   <button class="settings-row" data-action="diagnose-connection">${ico('shield')}<span><b>Test Firebase connection</b><small>Check my profile, chats, friends and database permissions</small></span>${ico('arrow',17)}</button>
   <button class="settings-row" data-action="toggle-discovery">${ico('users')}<span><b>Mutual friend suggestions</b><small>${S.profile.discoverable?'On · Friends can suggest you':'Off · Your connections stay private'}</small></span>${ico('arrow',17)}</button>
   <button class="settings-row" data-action="status-privacy">${ico('shield')}<span><b>Status privacy</b><small>Choose who can see your status</small></span>${ico('arrow',17)}</button>
    <button class="settings-row" data-action="close-friends">${ico('heart')}<span><b>Close friends</b><small>Private audience list</small></span>${ico('arrow',17)}</button>
    <button class="settings-row" data-action="blocked-list">${ico('shield')}<span><b>Blocked users</b><small>Manage who can contact you</small></span>${ico('arrow',17)}</button>
   ${!Capacitor.isNativePlatform()?`<button class="settings-row" data-action="install">${ico('download')}<span><b>Install app</b><small>Download Crodyto Chats for Android (.apk)</small></span>${ico('arrow',17)}</button>`:''}
   <button class="settings-row" data-action="share-invite">${ico('share')}<span><b>My invite QR code</b><small>Share your friend link</small></span>${ico('arrow',17)}</button>
    <button class="settings-row" data-action="discover-communities">${ico('users')}<span><b>Communities</b><small>Explore open groups</small></span>${ico('arrow',17)}</button>
    <div class="settings-label">ACCOUNT</div><button class="settings-row danger" data-action="logout">${ico('logout')}<span><b>Sign out</b><small>Leave this device</small></span>${ico('arrow',17)}</button>
   <div class="security-caption">${ico('shield',16)} Chats are not end-to-end encrypted. Account authentication and database access rules control who can read them.</div></div>`;
  }
  fillAvatars(panel);
 }
 function chatRow(c){const group=c.kind==='group'||c.kind==='community',p=S.profiles[c.peerUid]||{};const title=c.kind==='memo'?'Keep Memo':group?c.title:(p.name||c.title||'Chat');const unread=c.lastSender&&c.lastSender!==S.me.uid&&(c.updatedAt||0)>(c.lastReadAt||0);
  return `<button class="chat-row ${S.selected===c.chatId?'selected':''}" data-action="open-chat" data-id="${e(c.chatId)}">${avatar(title,{group,path:p.avatarPath})}<span class="row-main"><span class="row-top"><b>${S.pins.has(c.chatId)?`<span class="pin-symbol" title="Pinned">★</span> `:''}${e(title)}</b><small>${timeAgo(c.updatedAt)}</small></span><span class="row-bottom"><span class="row-preview">${e(c.lastText||'Start a conversation')}</span>${unread?'<span class="unread-dot" aria-label="Unread messages"></span>':''}</span></span></button>`;
 }
 function drawMain(){
  const main=$('conversation');if(!main)return;
  if(S.tab==='home'){
   main.innerHTML=`<section class="line-home-main"><div class="line-home-hero"><span class="welcome-label">YOUR SPACE · CRODYTO</span><h2>Everything starts with a hello.</h2><p>Keep conversations, friends and the moments that matter all in one place.</p><div class="line-home-actions"><button type="button" class="btn primary" data-action="tab" data-tab="chats">${ico('chat',18)} Open Chats</button><button type="button" class="btn soft" data-action="open-memo">${ico('star',18)} Keep Memo</button></div></div><div class="line-home-feature-grid"><button type="button" data-action="tab" data-tab="friends">${ico('users',27)}<b>Your friends</b><span>Stay connected</span></button><button type="button" data-action="tab" data-tab="status">${ico('status',27)}<b>Updates</b><span>Share your day</span></button><button type="button" data-action="new-group">${ico('group',27)}<b>Groups</b><span>Better together</span></button><button type="button" data-action="account-settings">${ico('settings',27)}<b>Customize</b><span>Make it yours</span></button></div></section>`;
   return;
  }
  if(S.tab==='status'){drawStatusMain();return;}
  if(S.tab==='calls'){drawCallsMain();return;}
  if(!S.selected||!S.inbox[S.selected]){
   main.innerHTML=`<div class="welcome-screen"><div class="welcome-art"><div class="welcome-circle">${ico('chat',58)}</div><span class="art-dot dot-1"></span><span class="art-dot dot-2"></span></div><span class="welcome-label">CONNECT · SHARE · BELONG</span><h2>Your next great<br>conversation awaits.</h2><p>Choose a chat to get started, or find someone new to connect with.</p>${button(`${ico('userplus',18)} Find a friend`,'find-friend','primary')}${button(`${ico('star',18)} Keep Memo`,'open-memo','soft')}<div class="welcome-foot">${ico('shield',16)} Private conversations with account-based access controls</div></div>`;
   return;
  }
  const c=S.inbox[S.selected];const title=chatTitle(c);
  main.innerHTML=`<div class="chat-header"><div class="chat-header-left"><button type="button" class="icon-button mobile-back" data-action="back" aria-label="Back to messages">${ico('back')}</button>${avatar(title,{group:c.kind==='group',path:S.profiles[c.peerUid]?.avatarPath})}<button class="chat-heading" data-action="chat-info" aria-label="View conversation details"><b id="chat-heading-name">${e(title)}</b><small id="chat-status">${c.kind==='group'?'Group conversation':'Tap to view details'}</small></button></div><div class="chat-header-actions"><button type="button" class="icon-button pin-chat ${S.pins.has(c.chatId)?'pinned':''}" data-action="toggle-pin" title="${S.pins.has(c.chatId)?'Unpin':'Pin'} conversation" aria-label="Pin or unpin conversation" aria-pressed="${S.pins.has(c.chatId)}">${ico('star')}</button>${c.kind==='direct'?`<button class="icon-button" data-action="call" data-type="audio" title="Audio call" aria-label="Audio call">${ico('phone')}</button><button class="icon-button" data-action="call" data-type="video" title="Video call" aria-label="Video call">${ico('video')}</button>`:''}<button class="icon-button" data-action="chat-info" aria-label="Chat details" title="Chat details">${ico('dots')}</button><button type="button" class="profile-inline profile-chat" data-action="account-menu" aria-label="My profile and privacy">${avatar(S.profile.name,{path:S.profile.avatarPath})}</button></div></div>
   <div class="message-area" id="message-area"><div class="message-list" id="message-list"><div class="message-loading">Loading messages…</div></div><div class="typing-indicator" id="typing-indicator" hidden></div></div>
   <div class="upload-progress" id="upload-progress" hidden><span id="upload-label">Uploading…</span><div class="upload-track"><div id="upload-fill"></div></div></div>
   <div class="composer-wrap"><div class="pending-media" id="pending-media" hidden aria-live="polite"><div class="pending-media-visual"><img id="pending-media-image" alt="Selected photo preview" hidden><video id="pending-media-video" muted playsinline preload="metadata" hidden></video><span id="pending-media-icon" hidden>${ico('attach',25)}</span></div><div class="pending-media-copy"><strong id="pending-media-name"></strong><small id="pending-media-summary">Not sent yet · Tap Send to share</small></div><button type="button" class="pending-media-remove" data-action="cancel-pending-media" aria-label="Remove selected attachment" title="Remove attachment">${ico('close',20)}</button></div><div class="emoji-tray" id="emoji-tray" hidden>${['😀','😂','😍','🥰','👍','❤️','🎉','🙌','😊','🔥','🤝','✨','👋','😎','🙏','🎨','💯','🚀','🥳','💙'].map(emoji=>`<button type="button" class="emoji-choice" data-action="insert-emoji" data-emoji="${emoji}" aria-label="${emoji}">${emoji}</button>`).join('')}</div><div class="sticker-tray" id="sticker-tray" hidden><div class="sticker-tray-title">CRODYTO STICKERS · EXPRESS YOURSELF</div><div class="sticker-grid">${ORIGINAL_STICKERS.map(emoji=>`<button type="button" class="sticker-choice" data-action="send-sticker" data-emoji="${emoji}" aria-label="Send sticker ${emoji}">${emoji}</button>`).join('')}</div></div>
    <form id="message-form" data-form="send-message" class="composer"><div class="composer-tools"><button type="button" class="compose-tool" data-action="attach" title="Attach photo, video or audio" aria-label="Attach photo, video or audio">${ico('attach',22)}</button><input id="media-file" type="file" accept="image/*,video/*,audio/*" hidden><button type="button" class="compose-tool sticker-trigger" data-action="stickers" title="Send sticker" aria-label="Choose a sticker">🎨</button><button type="button" class="compose-tool emoji-trigger" data-action="emoji" title="Insert emoji" aria-label="Insert emoji">${ico('smile',22)}</button><button type="button" class="compose-tool" data-action="record" title="Record voice message" aria-label="Record voice message">${ico('mic',22)}</button></div>
    <textarea id="message-input" rows="1" maxlength="4000" placeholder="Type a message…" aria-label="Type a message"></textarea><button type="submit" class="send-button" aria-label="Send message">${ico('send',21)}</button></form>
    <div class="send-feedback" id="send-feedback" role="alert" hidden></div><small class="composer-hint">Choose media to preview first · Tap Send to share · Photos auto-compressed to 245 KB</small></div>`;
  fillAvatars(main);drawMessages();drawMainHeader();
 }
 function chatTitle(c){if(!c)return 'Chat';return c.kind==='memo'?'Keep Memo':c.kind==='group'?c.title:(S.profiles[c.peerUid]?.name||c.title||'Friend')}
 function drawMainHeader(){const c=S.inbox[S.selected];if(!c)return;const title=$('chat-heading-name');if(title)title.textContent=chatTitle(c);const status=$('chat-status');if(!status)return;
  const others=Object.entries(S.typing).filter(([uid,at])=>uid!==S.me.uid&&Number(at)>Date.now()-6500);
  if(others.length){status.textContent='Typing…';status.classList.add('typing-status')}
  else{status.classList.remove('typing-status');status.textContent=c.kind==='memo'?'Private notes · Only you':c.kind==='group'?`${Object.keys(S.members).length||'Group'} members`:S.presence?.state==='online'?'Online':S.presence?.at?`Last seen ${timeAgo(S.presence.at)}`:'Tap for details'}
 }
 async function fillAvatars(context){
  for(const node of context.querySelectorAll('[data-avatar]')){
   const path=node.dataset.avatar;try{let url=mediaCache.get(path);if(!url){url=await api.getMediaUrl(path);mediaCache.set(path,url)}if(node.isConnected&&url){const img=document.createElement('img');img.alt='';img.src=url;node.replaceChildren(img)}}catch{}
  }
 }
 async function resolveMedia(container){
  for(const element of container.querySelectorAll('[data-media-path]')){
   const path=element.dataset.mediaPath;
   try{
    let url=mediaCache.get(path);if(!url){url=await api.getMediaUrl(path);mediaCache.set(path,url)}
    if(!element.isConnected||!url)continue;
    element.src=url;const fallback=element.closest('.attachment');fallback?.classList.add('loaded');
   }catch{if(element.isConnected){const fallback=element.closest('.attachment');if(fallback)fallback.innerHTML='<span class="media-error">Media unavailable or access denied</span>';}}
  }
 }
 function renderAttachment(m){if(!m.path)return '';
  if(m.type==='image')return `<div class="attachment image-attachment"><button type="button" class="media-preview-btn" data-action="view-media" data-path="${e(m.path)}" data-name="${e(m.fileName||'Shared photo')}" aria-label="View image fullscreen"><img data-media-path="${e(m.path)}" alt="Shared image" loading="lazy"></button><span class="file-name">${e(m.fileName||'Photo')}</span></div>`;
  if(m.type==='video')return `<div class="attachment video-attachment"><video data-media-path="${e(m.path)}" controls preload="metadata" playsinline></video><button type="button" class="attachment-expand" data-action="view-media" data-media-type="video" data-path="${e(m.path)}" data-name="${e(m.fileName||'Shared video')}" aria-label="Open video fullscreen">${ico('video',16)} Full screen</button><span class="file-name">${e(m.fileName||'Video')}</span><button type="button" class="attachment-save" data-action="save-media" data-path="${e(m.path)}" data-name="${e(m.fileName||'video.mp4')}">${ico('download',15)} Save video</button></div>`;
  if(m.type==='audio')return `<div class="attachment audio-attachment"><span class="audio-badge">${ico('volume',19)}</span><div><span class="file-name">${e(m.fileName||'Voice message')}</span><audio data-media-path="${e(m.path)}" controls preload="none"></audio><button type="button" class="attachment-save" data-action="save-media" data-path="${e(m.path)}" data-name="${e(m.fileName||'voice.webm')}">${ico('download',15)} Save audio</button></div></div>`;
  return '<em>Attachment unavailable</em>';
 }
 function drawMessages(){const box=$('message-list');if(!box)return;const scroll=$('message-area');const shouldScroll=scroll&&scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-170;
  const timeline=[...S.messages,...(S.callHistory[S.selected]||[]).map(call=>({...call,id:'call-'+call.callId,callType:call.type,type:'call-history',sender:call.caller,at:call.at}))].sort((a,b)=>(a.at||0)-(b.at||0));
  if(!timeline.length){box.innerHTML=`<div class="empty-chat"><span>${ico('chat',32)}</span><h3>Start the conversation</h3><p>Say hello! Your messages will appear here.</p></div>`;return;}
  let prevDay='';box.innerHTML=timeline.map(m=>{
   const isMe=m.sender===S.me.uid,day=dateLabel(m.at),separator=day!==prevDay?`<div class="date-divider"><span>${e(day)}</span></div>`:'';prevDay=day;
    if(m.type==='call-history')return `${separator}<div class="call-message" role="note"><span class="call-message-symbol">${ico(m.callType==='video'?'video':'phone',18)}</span><span><b>${e(callDescription(m))}</b><small>${e(callStatus(m))} · ${formatTime(m.at)}</small></span></div>`;
   const sender=S.profiles[m.sender]?.name||'Member',reactions=Object.entries(m.reactions||{}).map(([key,users])=>{const count=Object.values(users||{}).filter(Boolean).length;const emoji=decodeURIComponent(key);return count?`<button class="reaction ${users[S.me.uid]?'mine-reaction':''}" type="button" data-action="react" data-id="${e(m.id)}" data-emoji="${e(emoji)}">${e(emoji)} ${count}</button>`:''}).join('');
   const read=isMe&&Object.entries(S.receipts).some(([uid,at])=>uid!==S.me.uid&&Number(at)>=Number(m.at));
   return `${separator}<div class="message-row ${isMe?'outgoing':'incoming'}">${!isMe?avatar(sender,{path:S.profiles[m.sender]?.avatarPath}):''}<div class="message-cluster">${!isMe&&S.inbox[S.selected]?.kind==='group'?`<span class="message-sender">${e(sender)}</span>`:''}<div class="message-bubble ${m.type==='deleted'?'deleted':''}">${m.statusReply&&m.type!=='deleted'?`<div class="status-reply-quote">${ico('status',15)}<span><b>Reply to ${isMe?'their':'your'} status</b><small>${e(m.statusReply.preview||'Shared status')}</small></span></div>`:''}${m.type==='deleted'?`<span class="deleted-text">${ico('info',15)} Message deleted</span>`:m.type==='sticker'?`<span class="sticker-message" role="img" aria-label="Sticker">${e(m.text||'💚')}</span>`:m.type==='text'?`<span class="message-text">${e(m.text||'').replace(/\n/g,'<br>')}</span>`:renderAttachment(m)}${['image','video','audio'].includes(m.type)&&m.text?`<span class="media-caption">${e(m.text)}</span>`:''}<div class="message-meta"><span>${formatTime(m.at)}${m.editedAt?' · edited':''}</span>${isMe?`<span class="read-ticks" aria-label="${read?'Read':'Sent'}">${ico(read?'checks':'check',15)}</span>`:''}</div></div>${m.type!=='deleted'?`<button class="message-more" type="button" data-action="message-actions" data-id="${e(m.id)}" aria-label="Message options">${ico('dots',17)}</button>`:''}<div class="reactions">${reactions}</div></div></div>`;
  }).join('');if(shouldScroll||timeline.length<=5)requestAnimationFrame(()=>{if(scroll&&scroll.isConnected)scroll.scrollTop=scroll.scrollHeight});
  resolveMedia(box);fillAvatars(box);
 }
 function updateTyping(){const elt=$('typing-indicator');if(!elt)return;const active=Object.entries(S.typing).some(([uid,at])=>uid!==S.me.uid&&Number(at)>Date.now()-6500);elt.hidden=!active;if(active)elt.innerHTML=`<div class="typing-dots"><i></i><i></i><i></i></div><span>Someone is typing…</span>`;drawMainHeader()}
 function markReadLater(){clearTimeout(readingTimeout);readingTimeout=setTimeout(()=>{if(S.selected&&document.visibilityState==='visible')api.markRead(S.selected).catch(console.warn)},500)}
 async function openChat(chatId){
  const c=S.inbox[chatId];if(!c){toast('Conversation not found.','error');return}
  const changedChat=S.selected!==chatId||S.tab!=='chats';
  // Selecting the current conversation again should not flash a loading state or re-subscribe.
  if(!changedChat){root.querySelector('.app-shell')?.classList.add('mobile-chat');return;}
  const previousChat=S.selected;
  clearPendingMedia();
  if(previousChat){clearTimeout(typingTimeout);api.setTyping(previousChat,false).catch(()=>{});}
  unlisten(chatSubs);S.selected=chatId;S.messages=[];S.members={};S.chatMeta={};S.receipts={};S.typing={};S.presence=null;
  S.tab='chats';root.querySelectorAll('.rail-item').forEach(n=>n.classList.toggle('active',n.dataset.tab==='chats'));updateHomeFab();
  drawSidebar();drawMain();root.querySelector('.app-shell')?.classList.add('mobile-chat');
  if(changedChat)history.pushState({crodytoScreen:'chat',chatId},'');
  chatSubs.push(api.watchMessages(chatId,(items,err)=>{if(S.selected!==chatId)return;if(err){showError(err);const list=$('message-list');if(list)list.innerHTML='<div class="side-empty"><b>Messages unavailable</b><p>Check your Firebase Realtime Database permissions and connection, then reopen this chat.</p></div>';return;}S.messages=items||[];
   for(const m of S.messages)if(m.sender&&!S.profiles[m.sender])fetchProfile(m.sender);
   drawMessages();if(S.messages.length)markReadLater();}));
  chatSubs.push(api.watchReceipts(chatId,(data,err)=>{if(!err&&S.selected===chatId){S.receipts=data||{};drawMessages()}}));
  chatSubs.push(api.watchTyping(chatId,(data,err)=>{if(!err&&S.selected===chatId){S.typing=data||{};updateTyping()}}));
  chatSubs.push(api.watchMembers(chatId,(data,err)=>{if(!err&&S.selected===chatId){S.members=data||{};drawMainHeader()}}));
  chatSubs.push(api.watchChatMeta(chatId,(data,err)=>{if(!err&&S.selected===chatId){S.chatMeta=data||{};drawMainHeader()}}));
  if(c.kind==='direct'){chatSubs.push(api.watchPresence(c.peerUid,(data,err)=>{if(!err&&S.selected===chatId){S.presence=data;drawMainHeader()}}));fetchProfile(c.peerUid)}
 }
 function goBack({fromHistory=false}={}){
  if(extras.isOpen()){extras.close();return;}
  // One Back action for Android hardware keys, web history, and in-app arrows.
  if(S.modal){closeOverlay({fromHistory});return;}
  if(S.selected){
   leaveChat();drawSidebar();drawMain();
   if(!fromHistory&&history.state?.crodytoScreen==='chat')history.back();
   return;
  }
  if(S.tab!=='chats'){
   setTab('chats',{record:false});
   if(!fromHistory&&history.state?.crodytoScreen==='tab')history.back();
  }
  // At Chats home: stay in the app, never exit on a single Back press.
 }
 function showModal(kind,payload={}){
  S.modal={kind,...payload};const host=$('modal-host');if(!host)return;
  if(!kind){host.innerHTML='';S.modal=null;return;}
  let inner='';const c=S.inbox[S.selected];
  if(kind==='add-friend')inner=`<div class="dialog-icon">${ico('userplus',24)}</div><h2>Find your people</h2><p>Search by their unique Crodyto username.</p><form class="stack-form" data-form="find-user"><label for="find-handle">Username</label><div class="input-prefix"><span>@</span><input id="find-handle" name="username" value="${e(payload.username||'')}" placeholder="username" minlength="3" maxlength="24" required></div><button class="btn primary full" type="submit">Search for user ${ico('search',18)}</button></form>${S.found?`<div class="found-person">${avatar(S.found.name,{path:S.found.avatarPath})}<span><b>${e(S.found.name)}</b><small>@${e(S.found.username)}</small></span>
 ${S.foundStatus==='pending'
   ?button(`${ico('close',16)} Withdraw Request`,'withdraw-request','danger',`data-uid="${e(S.found.uid)}"`)
   :S.foundStatus==='incoming'
   ?button(`${ico('check',16)} Accept Request`,'accept-found-request','primary',`data-uid="${e(S.found.uid)}"`)
   :S.foundStatus==='friends'
   ?'<small class="friend-search-status">Already friends ✓</small>'
   :button(`${ico('plus',16)} Add Friend`,'send-request','primary',`data-uid="${e(S.found.uid)}"`)}
 </div>`:''
   }<section class="mutual-suggestions" aria-label="Friends of friends"><header><div><h3>People you may know</h3><small>Suggested using mutual friends who opted in</small></div><button class="mutual-refresh" type="button" data-action="suggest-refresh" aria-label="Refresh suggestions">${ico('refresh',17)} Refresh</button></header><div id="friend-suggestion-results">${friendSuggestionMarkup()}</div></section>`;
  if(kind==='new-group')inner=`<div class="dialog-icon">${ico('group',24)}</div><h2>Create a group</h2><p>Bring your friends together in one space (up to 30 members).</p><form class="stack-form" data-form="new-group"><label for="group-title">Group name</label><input id="group-title" name="title" maxlength="60" placeholder="Weekend plans ✨" required minlength="2"><label>Invite friends</label><div class="people-picker">${Object.keys(S.friends).map(uid=>{const p=S.profiles[uid]||{};return `<label class="picker-row"><input type="checkbox" name="member" value="${e(uid)}">${avatar(p.name||'Friend',{path:p.avatarPath})}<span>${e(p.name||uid)}</span></label>`}).join('')||'<p>Add friends first before making a group.</p>'}</div><button type="submit" class="btn primary full">Create group ${ico('arrow',18)}</button></form>`;
  if(kind==='account-menu')inner=`<section class="account-popover-header"><div class="account-profile-photo">${avatar(S.profile.name,{large:true,path:S.profile.avatarPath})}</div><div><h2>${e(S.profile.name)}</h2><p>@${e(S.profile.username)}</p><small>${e(S.profile.bio||'Your Crodyto profile')}</small></div></section>
    <div class="account-popover-actions"><button type="button" data-action="tab" data-tab="friends">${ico('users',19)} My friends${ico('arrow',15)}</button><button type="button" data-action="tab" data-tab="requests">${ico('userplus',19)} Friend requests (${Object.keys(S.requests).length})${ico('arrow',15)}</button><button type="button" data-action="find-friend">${ico('search',19)} Find friends${ico('arrow',15)}</button><button type="button" data-action="new-group">${ico('group',19)} New group${ico('arrow',15)}</button><button type="button" data-action="share-invite">${ico('share',19)} My QR friend code${ico('arrow',15)}</button><button type="button" data-action="profile">${ico('edit',19)} Edit profile${ico('arrow',15)}</button>
     <button type="button" data-action="status-privacy">${ico('shield',19)} Status privacy${ico('arrow',15)}</button>
     <button type="button" data-action="close-friends">${ico('heart',19)} Close friends${ico('arrow',15)}</button>
     <button type="button" data-action="my-status">${ico('status',19)} My status${ico('arrow',15)}</button>
     <button type="button" data-action="account-settings">${ico('settings',19)} All settings${ico('arrow',15)}</button>
     <button type="button" data-action="logout" class="account-danger">${ico('logout',19)} Sign out</button></div>`;
  if(kind==='status-privacy'){
   const setting=S.statusPrivacy||{audience:'friends',closeFriends:[],selectedFriends:[]};
   const friends=Object.keys(S.friends);
   inner=`<div class="dialog-icon">${ico('shield',24)}</div><h2>Who can see my status?</h2><p>New statuses use this audience. Existing statuses keep their original viewers.</p>
    <form class="stack-form" data-form="status-privacy"><fieldset class="status-privacy-choices"><legend>My status audience</legend>
     ${[['friends','All friends','All accepted friends'],['close','Close friends','Only your close friends'],['selected','Only selected friends','Only the people you check below']].map(([value,label,description])=>`<label class="privacy-choice"><input type="radio" name="audience" value="${value}" ${setting.audience===value?'checked':''}><span><b>${label}</b><small>${description}</small></span></label>`).join('')}
    </fieldset><div class="privacy-friend-heading"><b>Selected friends</b><small>Used only for “Only selected friends”.</small></div>
    <div class="privacy-people">${friends.map(id=>{const p=S.profiles[id]||{};return `<label class="privacy-person"><input type="checkbox" name="selectedFriend" value="${e(id)}" ${setting.selectedFriends.includes(id)?'checked':''}>${avatar(p.name||'Friend',{path:p.avatarPath})}<span>${e(p.name||'Friend')}</span></label>`}).join('')||'<p>Add a friend first to choose viewers.</p>'}</div>
    <button type="submit" class="btn primary full">Save status privacy</button></form>`;
  }
  if(kind==='close-friends'){
   const setting=S.statusPrivacy||{audience:'friends',closeFriends:[],selectedFriends:[]};
   const friends=Object.keys(S.friends);
   inner=`<div class="dialog-icon">${ico('heart',24)}</div><h2>Close friends</h2><p>Your close-friends list is private. Select who can see close-friends statuses.</p>
    <form class="stack-form" data-form="close-friends"><div class="privacy-people">${friends.map(id=>{const p=S.profiles[id]||{};return `<label class="privacy-person"><input type="checkbox" name="closeFriend" value="${e(id)}" ${setting.closeFriends.includes(id)?'checked':''}>${avatar(p.name||'Friend',{path:p.avatarPath})}<span>${e(p.name||'Friend')}</span></label>`}).join('')||'<p>No friends yet. Add friends to make a close list.</p>'}</div>
    <button type="submit" class="btn primary full">Save close friends</button></form>`;
  }
  if(kind==='profile')inner=`<div class="dialog-icon">${ico('edit',24)}</div><h2>Edit your profile</h2><p>Show friends a little about yourself.</p><form class="stack-form" data-form="profile"><div class="profile-preview">${avatar(S.profile.name,{large:true,path:S.profile.avatarPath})}<div><label class="btn soft file-picker">${ico('image',17)} Change photo<input id="avatar-file" type="file" accept="image/*" hidden></label><small>JPG, PNG or WebP · compressed to 245 KB on RTDB</small></div></div><label for="profile-name">Display name</label><input id="profile-name" name="name" maxlength="60" minlength="2" required value="${e(S.profile.name)}"><label for="profile-bio">About me</label><textarea id="profile-bio" name="bio" maxlength="180" rows="3" placeholder="A little about you…">${e(S.profile.bio||'')}</textarea><p class="locked-username">${ico('lock',14)} Username: @${e(S.profile.username)} (cannot be changed)</p><button class="btn primary full" type="submit">Save profile</button></form>`;
  if(kind==='message'){
   const m=S.messages.find(m=>m.id===payload.messageId);if(!m)return showModal(null);
   inner=`<div class="dialog-icon">${ico('chat',23)}</div><h2>Message options</h2><p>React to this message${m.sender===S.me.uid?' or manage your message':''}.</p><div class="reaction-picker">${['👍','❤️','😂','😮','😢','🎉'].map(symbol=>button(symbol,'react','reaction-btn',`data-id="${e(m.id)}" data-emoji="${symbol}"`)).join('')}</div><div class="dialog-actions">${button(`${ico('check',17)} Copy text`,'copy-message','soft',`data-id="${e(m.id)}"`)}${m.sender===S.me.uid&&m.type==='text'&&Date.now()-m.at<900000?button(`${ico('edit',16)} Edit`,'edit-message','soft',`data-id="${e(m.id)}"`):''}${m.sender===S.me.uid?button(`${ico('trash',16)} Delete`,'delete-message','danger',`data-id="${e(m.id)}"`):''}</div>`;
  }
  if(kind==='edit-message'){const m=S.messages.find(m=>m.id===payload.messageId);inner=`<h2>Edit message</h2><p>Messages can be edited for 15 minutes.</p><form class="stack-form" data-form="edit-message"><textarea name="text" rows="4" maxlength="4000" required>${e(m?.text||'')}</textarea><button type="submit" class="btn primary full">Save changes</button></form>`}
  if(kind==='chat-info'){
   const community=c?.kind==='community',group=c?.kind==='group'||community,p=S.profiles[c?.peerUid]||{},name=chatTitle(c);
   inner=`<div class="info-profile">${avatar(name,{large:true,group,path:p.avatarPath})}<h2>${e(name)}</h2><p>${group?`${Object.keys(S.members).length} members`:`@${e(p.username||'')}`}</p></div><div class="info-list">${group?`<div class="settings-label">MEMBERS</div>${Object.keys(S.members).map(uid=>`<div class="info-person">${avatar(S.profiles[uid]?.name||'Member')}<span>${e(S.profiles[uid]?.name||uid)}${uid===S.me.uid?' (you)':''}${uid===S.chatMeta.createdBy?' · admin':''}</span>${!community&&S.chatMeta.createdBy===S.me.uid&&uid!==S.me.uid?button('Remove','remove-group-member','quiet',`data-uid="${e(uid)}"`):''}</div>`).join('')}${!community&&S.chatMeta.createdBy===S.me.uid?button('Invite friends','group-add','soft')+button('Rename group','rename-group','soft'):''}${(community?button('Leave community','leave-community','danger'):button('Leave this group','leave-group','danger'))}`:button(`${ico('users',18)} Remove friend`,'remove-friend','soft',`data-uid="${e(c?.peerUid||'')}"`)+button(`${ico('shield',18)} Block user`,'block-user','danger',`data-uid="${e(c?.peerUid||'')}"`)+button(`${ico('info',18)} Report user`,'report-user','quiet',`data-uid="${e(c?.peerUid||'')}"`)}</div>`;
   if(c?.kind==='memo')inner='<h2>Keep Memo</h2><p>Your personal notes and saved messages. Only this account can access this space.</p>';
   inner+=`<div class="line-chat-tools">
     <button type="button" class="btn soft full" data-action="chat-gallery">${ico('image',18)} Shared photos & videos</button>
     <button type="button" class="btn soft full" data-action="chat-notes">${ico('edit',18)} Chat Notes</button>
     <button type="button" class="btn soft full" data-action="chat-albums">${ico('image',18)} Albums</button>
     <button type="button" class="btn soft full" data-action="chat-polls">${ico('check',18)} Polls & voting</button>
     <button type="button" class="btn soft full" data-action="export-chat">${ico('download',18)} Export conversation</button>
    </div>`;
  }
  if(kind==='chat-gallery'){
   const media=S.messages.filter(item=>item.type==='image'||item.type==='video').slice(-60).reverse();
   inner=`<div class="dialog-icon">${ico('image',24)}</div><h2>Shared photos & videos</h2><p>${media.length} recent attachment${media.length===1?'':'s'} from this conversation.</p><div class="line-chat-gallery">${media.map(item=>`<div class="line-gallery-item">${renderAttachment(item)}<small>${e(item.fileName||item.type)} · ${e(timeAgo(item.at))}</small></div>`).join('')||'<p>No photos or videos in the recent messages.</p>'}</div><button type="button" class="btn soft full" data-action="close-modal">Back to chat</button>`;
  }
  if(kind==='status-comments'){
   const owner=payload.owner,id=payload.statusId,own=owner===S.me.uid;
   const engagement=S.statusEngagement[owner+':'+id]||{likes:[],comments:[]};
   inner=`<div class="dialog-icon">${ico('chat',24)}</div>
    <h2>${own?'Replies to my status':'Reply privately to '+e(S.profiles[owner]?.name||'this friend')}</h2>
    <p>${own?'Only you can see these replies. Friend replies also arrive in your normal chat.':'Your reply goes to this friend’s normal chat. Other status viewers cannot read it.'}</p>
    ${own?`<div class="status-comments-list">${engagement.comments.length?engagement.comments.map(c=>`<div class="status-comment"><b>${e(S.profiles[c.author]?.name||'Friend')}</b><p>${e(c.text)}</p><small>${timeAgo(c.at)}</small>${c.chatId?button('Open chat','open-status-reply-chat','soft',`data-id="${e(c.chatId)}"`):''}</div>`).join(''):'<p class="status-comments-empty">No replies yet.</p>'}</div>`:''}
    <form class="stack-form" data-form="status-comment"><label for="status-comment-text">${own?'Add a comment':'Private reply'}</label><textarea id="status-comment-text" name="text" rows="2" maxlength="350" required placeholder="Write a reply…"></textarea><button type="submit" class="btn primary full">${own?'Post comment':'Send to chat'}</button></form>
    <button type="button" class="btn soft full" data-action="return-status" data-owner="${e(owner)}">Back to status</button>`;
  }
  if(kind==='status-likes'){
   const owner=payload.owner,id=payload.statusId,likes=S.statusEngagement[owner+':'+id]?.likes||[];
   inner=`<div class="dialog-icon">${ico('heart',24)}</div><h2>Who liked my status</h2>
    <p>Only the status owner can see this list.</p>
    <div class="status-comments-list">${likes.length?likes.map(person=>`<div class="status-viewer">${avatar(S.profiles[person.uid]?.name||'Friend',{path:S.profiles[person.uid]?.avatarPath})}<span><b>${e(S.profiles[person.uid]?.name||'Friend')}</b><small>${timeAgo(person.at)}</small></span></div>`).join(''):'<p class="status-comments-empty">No likes yet.</p>'}</div>
    <button type="button" class="btn soft full" data-action="return-status" data-owner="${e(owner)}">Back to status</button>`;
  }
  if(kind==='status-activity'){
   const own=liveStatusItems(S.me.uid).slice(-30).reverse();
   inner=`<div class="dialog-icon">${ico('heart',24)}</div><h2>My Status activity</h2>
    <p>See likes and replies to your posts. Private replies also appear in Chats.</p>
    <div class="status-activity-list">${own.map(item=>{
     const engagement=S.statusEngagement[S.me.uid+':'+item.id]||{likes:[],comments:[]};
     return `<section class="status-activity-item"><strong>${e(item.text?.slice(0,100)||('Shared '+item.type))}</strong><small>${timeAgo(item.at)} · ${engagement.likes.length} likes · ${engagement.comments.length} replies</small>
      ${engagement.likes.map(person=>`<div class="status-activity-entry">${ico('heart',16)} <b>${e(S.profiles[person.uid]?.name||'Friend')}</b> liked this status</div>`).join('')}
      ${engagement.comments.map(c=>`<div class="status-activity-entry">${ico('chat',16)} <b>${e(S.profiles[c.author]?.name||'Friend')}</b>: ${e(c.text)} ${c.chatId?button('Open chat','open-status-reply-chat','soft',`data-id="${e(c.chatId)}"`):''}</div>`).join('')}
     </section>`;
    }).join('')||'<p class="status-comments-empty">Post a status to see likes and replies here.</p>'}</div>`;
  }
  if(kind==='status-viewers'){
   const viewers=Object.entries(S.statusViews[payload.statusId]||{});
   inner=`<div class="dialog-icon">${ico('eye',24)}</div><h2>Seen by ${viewers.length}</h2><p>Only you can see this list of viewers.</p>
    <div class="status-viewers-list">${viewers.length?viewers.map(([id,at])=>`<div class="status-viewer">${avatar(S.profiles[id]?.name||'Viewer',{path:S.profiles[id]?.avatarPath})}<span><b>${e(S.profiles[id]?.name||'Friend')}</b><small>${timeAgo(at)}</small></span></div>`).join(''):'<p>No views yet.</p>'}</div>
    <button class="btn soft full" data-action="return-status" data-owner="${e(S.me.uid)}">Back to status</button>`;
  }
  if(kind==='image-viewer'){
   const isVideo=payload.type==='video',label=payload.name||(isVideo?'Shared video':'Shared image');
   inner=`<div class="image-viewer-content">${isVideo?`<video data-media-path="${e(payload.path)}" controls playsinline autoplay preload="metadata" aria-label="${e(label)}"></video>`:`<img data-media-path="${e(payload.path)}" alt="${e(label)}">`}<p>${e(label)} · Press Back or Esc to return</p><button type="button" class="btn soft save-viewed-media" data-action="save-media" data-path="${e(payload.path)}" data-name="${e(label)}">${ico('download',18)} Save ${isVideo?'video':'photo'} to device</button></div>`;
  }
   if(kind==='firebase-health'){
    const report=payload.report||{},steps=Array.isArray(report.steps)?report.steps:[];
    inner=`<div class="dialog-icon">${ico('shield',24)}</div><h2>Firebase connection check</h2>
     <p>${report.demo?'Preview mode — not connected to live Firebase.':report.healthy?'All checked Realtime Database operations passed.':'Some Firebase Realtime Database operations failed.'}</p>
     <div class="info-list">${steps.map(step=>`<div class="info-person"><span>${step.ok?'✓':'✕'} ${e(step.name)}</span>
      <small>${e(step.ok?'OK':step.reason||'Permission denied')}</small></div>`).join('')}</div>
     ${report.demo?'':`<p>Project: ${e(report.projectId||'crodytolaunchingsoon')}</p>
       ${report.healthy?'':`<p><b>Fix:</b> Back up the current Firebase rules, review the repo rules and publish the approved changes. GitHub Pages cannot publish RTDB rules.</p>
       <a href="https://console.firebase.google.com/project/crodytolaunchingsoon/database" target="_blank" rel="noopener noreferrer" class="btn soft full">Open Firebase Rules</a>`}`}
     ${button('Run test again','diagnose-connection','primary')}`;
   }
   if(kind==='blocked-list')inner=`<div class="dialog-icon">${ico('shield',24)}</div><h2>Blocked users</h2><p>Unblock someone to allow new friend requests.</p><div class="info-list">${Object.keys(S.blocked).map(uid=>`<div class="info-person">${avatar(S.profiles[uid]?.name||'User')}<span>${e(S.profiles[uid]?.name||uid)}</span>${button('Unblock','unblock-user','soft',`data-uid="${e(uid)}"`)}</div>`).join('')||'<p>There are no blocked users.</p>'}</div>`;
  if(kind==='rename-group')inner=`<h2>Rename group</h2><p>Choose a name everyone will see.</p><form data-form="rename-group" class="stack-form"><label for="rename-title">Group name</label><input id="rename-title" name="title" maxlength="60" minlength="2" required value="${e(S.chatMeta.title||'')}"><button type="submit" class="btn primary full">Save group name</button></form>`;
  if(kind==='group-add')inner=`<h2>Invite group members</h2><p>Group admins can add friends.</p><form class="stack-form" data-form="group-add"><div class="people-picker">${Object.keys(S.friends).filter(uid=>!S.members[uid]).map(uid=>`<label class="picker-row"><input type="checkbox" name="member" value="${e(uid)}">${avatar(S.profiles[uid]?.name||uid)}<span>${e(S.profiles[uid]?.name||uid)}</span></label>`).join('')||'<p>Everyone you know is already in this group.</p>'}</div><button type="submit" class="btn primary full">Add members</button></form>`;
  if(kind==='friend-accept-error')inner=`<div class="dialog-icon">${ico('shield',24)}</div><h2>Friend request not accepted</h2>
   <p>${e(payload.reason||'Firebase rejected the request. Please try again.')}</p>
   <p>Your request is still available to retry. If this is a permission error, the live <b>Firebase Realtime Database</b> rules may not match the GitHub rules.</p>
   <div class="dialog-actions">
    <a class="btn soft" href="https://console.firebase.google.com/project/crodytolaunchingsoon/database" target="_blank" rel="noopener noreferrer">Open Firebase Console</a>
    ${button('Retry accept','retry-accept-request','primary')}
   </div>`;
  if(kind==='report')inner=`<div class="dialog-icon">${ico('shield',24)}</div><h2>Report user</h2><p>Describe the issue. Reports are sent privately for review.</p><form class="stack-form" data-form="report"><label for="report-reason">Reason</label><textarea id="report-reason" name="reason" minlength="10" maxlength="500" rows="4" placeholder="Tell us what happened…" required></textarea><button type="submit" class="btn danger full">Submit report</button></form>`;
  if(kind==='create-status'){
   const statusSettings=S.statusPrivacy||{};
   const audience={friends:'All friends',close:'Close friends',selected:'Only selected friends'}[statusSettings.audience||'friends']||'All friends';
   const eligible=statusSettings.audience==='close'?statusSettings.closeFriends||[]:statusSettings.audience==='selected'?statusSettings.selectedFriends||[]:Object.keys(S.friends);
   const eligibleCount=eligible.filter(uid=>S.friends[uid]).length;
   inner=`<div class="dialog-icon">${ico('status',24)}</div><h2>New status</h2><p>Share an update for 24 hours.</p>
    <div class="status-audience-strip">${ico('shield',18)} Audience: <strong>${audience}</strong> ${button('Change','status-privacy','soft')}</div>
    <form class="stack-form" data-form="create-status"><label for="status-text">Your update</label><textarea id="status-text" name="text" maxlength="550" rows="4" placeholder="What's happening?"></textarea>
    <label for="status-media">Photo or tiny video (free plan: under 245 KB)</label><input id="status-media" name="media" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime">
    <small id="status-upload-label">Only your selected audience can view this.</small>
    <p class="status-private-note" id="status-viewers-note">${eligibleCount?`Visible to ${eligibleCount} accepted friend${eligibleCount===1?'':'s'}.`:'No eligible friends yet — this status will be visible only to you. You can still post.'}</p>
    ${S.statusPrivacy?.audience==='friends'?'<label class="status-reshare-permission"><input type="checkbox" name="allowReshare"> Allow friends to reshare to other original viewers</label>':'<p class="status-private-note">Private-audience statuses cannot be reshared.</p>'}
    <button class="btn primary full" type="submit">${ico('plus',18)} Post status</button></form>`;
  }
  if(kind==='view-status'){
   const uid=payload.uid,own=uid===S.me.uid,profile=S.profiles[uid]||(own?S.profile:{}),items=liveStatusItems(uid);
   inner=`<div class="status-viewer-title">${avatar(profile.name||'Friend',{path:profile.avatarPath})}<div><h2>${e(own?'My status':profile.name||'Friend')}</h2><p>Visible for 24 hours · ${items.length} update${items.length===1?'':'s'}</p></div></div><div class="status-cards">${items.map(item=>`<article class="status-card"><div class="status-card-head"><small>${e(timeAgo(item.at))}</small>${own?button(`${ico('trash',16)} Delete`,'delete-status','quiet',`data-id="${e(item.id)}"`):''}</div>${item.path?`<div class="attachment status-attachment">${item.type==='video'?`<video data-media-path="${e(item.path)}" controls preload="metadata" playsinline></video><button type="button" class="attachment-expand" data-action="view-media" data-media-type="video" data-path="${e(item.path)}" data-name="Status video" aria-label="Open status video fullscreen">${ico('video',16)} Full screen</button>`:`<button type="button" class="media-preview-btn" data-action="view-media" data-path="${e(item.path)}" data-name="Status photo" aria-label="View status image fullscreen"><img data-media-path="${e(item.path)}" alt="Status photo" loading="lazy"></button>`}</div>`:''}${item.text?`<p class="status-card-text">${e(item.text).replace(/\n/g,'<br>')}</p>`:''}<div class="status-social" data-owner="${e(uid)}" data-id="${e(item.id)}">
   <button type="button" data-action="status-like" data-owner="${e(uid)}" data-id="${e(item.id)}" aria-label="Like status">${ico('heart',18)} <span>Like</span></button>
   <button type="button" data-action="status-comments" data-owner="${e(uid)}" data-id="${e(item.id)}">${ico('chat',18)} ${own?'Replies':'Reply privately'}</button>
   ${own?button(`${ico('heart',17)} Who liked`,'status-likes','soft',`data-owner="${e(uid)}" data-id="${e(item.id)}"`):''}
   ${!own&&item.allowReshare===true&&item.audience==='friends'?button(`${ico('share',17)} Reshare`,'status-reshare','quiet',`data-owner="${e(uid)}" data-id="${e(item.id)}"`):''}
   ${own?button(`${ico('eye',17)} ${Object.keys(S.statusViews[item.id]||{}).length} seen`,'status-viewers','quiet',`data-owner="${e(uid)}" data-id="${e(item.id)}"`):''}
   </div><div class="status-social-count" data-owner="${e(uid)}" data-id="${e(item.id)}">Likes and comments</div>${own?`<div class="status-pullup" data-status-id="${e(item.id)}"><button type="button" class="status-pullup-handle" data-action="toggle-status-pullup" data-id="${e(item.id)}" aria-controls="status-pullup-${e(item.id)}" aria-expanded="false"><span class="status-pullup-grip" aria-hidden="true"></span><strong>${ico('eye',17)} Swipe up for activity</strong><small class="status-pullup-summary">${Object.keys(S.statusViews[item.id]||{}).length} views · ${(S.statusEngagement[uid+':'+item.id]?.likes||[]).length} likes · ${(S.statusEngagement[uid+':'+item.id]?.comments||[]).length} replies</small></button><div class="status-pullup-content" id="status-pullup-${e(item.id)}" hidden></div></div>`:''}</article>`).join('')||'<div class="empty-chat"><h3>No active status</h3><p>Post a status to share an update with friends.</p></div>'}</div>${own?button(`${ico('plus',17)} Add another status`,'create-status','soft'):''}`;
  }
  host.innerHTML=`<div class="modal-backdrop" data-action="close-modal"><section class="dialog ${kind==='image-viewer'?'image-viewer-dialog':kind==='view-status'?'status-viewer-dialog':kind==='create-status'?'status-editor-dialog':''}" role="dialog" aria-modal="true" aria-label="${e(kind.replaceAll('-',' '))}"><button type="button" class="dialog-close icon-button" aria-label="Close dialog" data-action="close-modal">${ico('close',20)}</button>${inner}</section></div>`;
  // Only the backdrop itself should close, not clicks inside the dialog.
  host.querySelector('.modal-backdrop')?.addEventListener('click',event=>{if(event.target.classList.contains('modal-backdrop'))closeOverlay()});
  fillAvatars(host);resolveMedia(host);
  if(kind==='view-status')for(const item of liveStatusItems(payload.uid).slice(0,24))
   refreshStatusSocial(payload.uid,item.id).catch(err=>console.warn('Status engagement:',err?.code||err?.message));
  if(kind==='status-comments'){
   refreshStatusSocial(payload.owner,payload.statusId).catch(showError);
  }
  if(kind==='status-viewers'){
   const unknown=Object.keys(S.statusViews[payload.statusId]||{}).filter(id=>!S.profiles[id]).slice(0,50);
   if(unknown.length)Promise.all(unknown.map(fetchProfile)).then(()=>{
    if(S.modal?.kind==='status-viewers'&&S.modal.statusId===payload.statusId)showModal('status-viewers',payload);
   });
  }
  host.querySelector('input:not([type="checkbox"]):not([type="file"]),textarea')?.focus({preventScroll:true});
 }
 function closeOverlay({fromHistory=false}={}){
  const previous=S.mediaReturn,wasViewer=S.modal?.kind==='image-viewer';
  // A viewer owns one browser-history entry; consume it before restoring the parent.
  if(wasViewer&&S.mediaHistory&&!fromHistory){history.back();return;}
  S.mediaReturn=null;S.mediaHistory=false;
  if(wasViewer&&previous?.kind==='view-status')showModal('view-status',{uid:previous.uid});
  else showModal(null);
 }
 function openMediaViewer(path,name,type='image'){
  if(!path)return;
  S.mediaReturn=S.modal?.kind==='view-status'?{kind:'view-status',uid:S.modal.uid}:null;
  S.mediaHistory=true;
  history.pushState({crodytoMediaViewer:true,crodytoScreen:'media'},'','#photo');
  showModal('image-viewer',{path,name,type:type==='video'?'video':'image'});
 }
 window.addEventListener('popstate',()=>{
  if(S.modal?.kind==='image-viewer'){closeOverlay({fromHistory:true});return;}
  goBack({fromHistory:true});
 });
 function hideIncomingBanner(){root.querySelector('#incoming-call-banner')?.remove();}
 function showIncoming(data){
  const caller=data.caller||data.from;
  fetchProfile(caller).catch(()=>null).then(profile=>{
   if(S.incoming?.callId!==data.callId)return;
   hideIncomingBanner();
   const banner=document.createElement('div');banner.id='incoming-call-banner';banner.className='incoming-call-banner';
   banner.setAttribute('role','status');
   banner.innerHTML=`<div class="incoming-call-avatar">${avatar(profile?.name||'Friend')}</div><div class="incoming-call-text"><strong>${e(profile?.name||'Friend')}</strong><span>Incoming ${e(data.type||'audio')} call · Keep chatting while it rings</span></div><div class="incoming-call-actions"><button type="button" class="btn soft" data-action="decline-call">${ico('close',20)} Decline</button><button type="button" class="btn primary" data-action="accept-call">${ico('phone',19)} Answer</button></div>`;
   root.append(banner);
  }).catch(showError);
 }
 function handleCallEvent(event,details){
  if(event==='issue')toast(details.message,'error');
  if(event==='ended'){toast(callEndLabels[details.reason]||'Call ended');return;}
  if(event==='timeout'){toast('No answer');return;}
  if(event==='idle'){S.callState=null;$('call-host')?.replaceChildren();return;}
  S.callState=details;const host=$('call-host');if(!host)return;
  if(event==='streams'&&!host.firstElementChild||!host.firstElementChild){host.innerHTML=`<div class="call-overlay"><div class="call-view"><div class="call-top">${brand()}<b>Crodyto Calls</b></div><div class="call-video-grid"><video id="call-remote" autoplay playsinline></video><video id="call-local" autoplay playsinline muted></video></div><div class="call-footer"><div><b id="call-peer">${e(chatTitle(S.inbox[details.chatId])||'Calling…')}</b><p id="call-label">Connecting securely…</p></div><div class="call-buttons"><button class="call-control" type="button" data-action="toggle-mic" aria-label="Mute microphone">${ico('mic',22)}</button><button class="call-control" type="button" data-action="toggle-camera" aria-label="Toggle camera">${ico('video',22)}</button><button class="call-control hangup" type="button" data-action="end-call" aria-label="End call">${ico('phone',22)}</button></div></div></div></div>`}
  if(details.local&&$('call-local'))$('call-local').srcObject=details.local;
  if(details.remote&&$('call-remote'))$('call-remote').srcObject=details.remote;
  const label={streams:details.direction==='incoming'?'Connecting…':'Calling…',calling:'Calling…',ringing:'Ringing…',connected:'Connected'}[event]
    ||(event==='status'&&['Connecting…','Reconnecting…'].includes(details.status)?details.status:null);
   if(label&&$('call-label'))$('call-label').textContent=label;
  host.querySelector('[data-action="toggle-mic"]')?.classList.toggle('active',!!details.muted);
  host.querySelector('[data-action="toggle-camera"]')?.classList.toggle('active',!!details.cameraOff);
  // Ended/toast events are handled above, without re-creating the call screen.
 }
 function updateStatusCount(owner,statusId){
  const data=S.statusEngagement[owner+':'+statusId];
  if(!data)return;
  const social=[...root.querySelectorAll('.status-social')].find(el=>el.dataset.owner===owner&&el.dataset.id===statusId);
  if(!social)return;
  const liked=data.likes.some(person=>person.uid===S.me.uid),like=social.querySelector('[data-action="status-like"]');
  if(like){like.classList.toggle('liked',liked);like.setAttribute('aria-pressed',String(liked));}
  const count=[...root.querySelectorAll('.status-social-count')].find(el=>el.dataset.owner===owner&&el.dataset.id===statusId);
  if(count)count.textContent=owner===S.me.uid?
   `${data.likes.length} likes · ${data.comments.length} private replies`:
   `${liked?'You liked this status':'You can like this status'} · Replies go to chat`;
 }
 async function refreshStatusSocial(owner,statusId){
  if(!api.getStatusEngagement)return;
  const data=await api.getStatusEngagement(owner,statusId);
  S.statusEngagement[owner+':'+statusId]=data;
  updateStatusCount(owner,statusId);
  if(owner===S.me.uid)syncStatusPullup(statusId);
  if(S.modal?.kind==='status-comments'&&S.modal.owner===owner&&S.modal.statusId===statusId){
   const target=root.querySelector('.status-comments-list');
   if(target)target.innerHTML=data.comments.length?data.comments.map(c=>`<div class="status-comment"><b>${e(S.profiles[c.author]?.name||'Friend')}</b><p>${e(c.text)}</p><small>${timeAgo(c.at)}</small>${c.chatId?button('Open chat','open-status-reply-chat','soft',`data-id="${e(c.chatId)}"`):''}</div>`).join(''):'<p class="status-comments-empty">No replies yet.</p>';
  }
 }
 async function saveMedia(path,name){
  if(!path)throw Error('Media file is missing.');
  const data=mediaCache.get(path)||await api.getMediaUrl(path);
  if(!data||!data.startsWith('data:'))throw Error('Media could not be downloaded.');
  const mime=data.slice(5,data.indexOf(';'))||'application/octet-stream';
  const safe=safeFilename(name||'Crodyto-file').replace(/[\\/]+/g,'-')||'Crodyto-file';
  const {FileSharer}=await import('@capgo/capacitor-file-sharer');
  const directory=mime.startsWith('image/')?'pictures':mime.startsWith('video/')?'movies':mime.startsWith('audio/')?'music':'downloads';
  await FileSharer.save({filename:safe,contentType:mime,base64Data:data,android:{saveDirectory:directory,relativePath:'Crodyto Chats'}});
  toast('File saved to device');
 }
 function setSendFeedback(error){
  const message=$('send-feedback');
  if(!message)return;
  message.hidden=!error;
  message.textContent=error
   ?'Could not send: '+parseError(error)+'. Your text/photo is still here — tap Send to retry.'
   :'';
 }
 function clearPendingMedia(){
  const old=S.pendingMedia;S.pendingMedia=null;
  if(old?.url)URL.revokeObjectURL(old.url);
  const host=$('pending-media');if(host)host.hidden=true;
  for(const id of ['pending-media-image','pending-media-video']){
   const node=$(id);if(node){node.hidden=true;node.removeAttribute('src');if(node.tagName==='VIDEO')node.load();}
  }
  const icon=$('pending-media-icon');if(icon)icon.hidden=true;
  const chooser=$('media-file');if(chooser)chooser.value='';
  const input=$('message-input');if(input)input.placeholder='Type a message…';
  const send=$('message-form')?.querySelector('.send-button');
  if(send)send.setAttribute('aria-label','Send message');
 }
 function selectPendingMedia(file){
  if(!S.selected||S.uploading)return;
  if(!isAllowedMedia(file)){clearPendingMedia();toast('Choose an image, video or audio file up to 25 MB.','error');return;}
  const type=file.type.split('/')[0],limit=api.mediaLimitBytes||245*1024;
  // Tiny RTDB videos, audio and GIFs only; larger photos are compressed upon Send.
  if(file.size>limit&&(type!=='image'||file.type==='image/gif')){
   clearPendingMedia();toast('This file exceeds the free media limit (245 KB). Choose a smaller file.','error');return;
  }
  clearPendingMedia();
  const url=(type==='image'||type==='video')?URL.createObjectURL(file):null;
  S.pendingMedia={file,type,url,chatId:S.selected};
  const host=$('pending-media');if(host)host.hidden=false;
  const visual=$(type==='image'?'pending-media-image':type==='video'?'pending-media-video':'pending-media-icon');
  if(visual){visual.hidden=false;if(url)visual.src=url;}
  const name=$('pending-media-name');if(name)name.textContent=file.name;
  const status=$('pending-media-summary');
  if(status)status.textContent=`${formatBytes(file.size)} · Not sent yet · Tap Send to share`;
  const input=$('message-input');if(input)input.placeholder='Add a caption (optional)…';
  const send=$('message-form')?.querySelector('.send-button');
  if(send)send.setAttribute('aria-label','Send selected attachment');
 }
 async function uploadFile(file,{chatId=S.selected,caption='',draft=null}={}){
  if(!chatId||S.uploading)return false;
  const type=file?.type?.split('/')[0];
  if(!isAllowedMedia(file)){toast('Choose a supported image, video or audio file.','error');return false;}
  S.uploading=true;
  const prog=$('upload-progress');if(prog&&S.selected===chatId)prog.hidden=false;
  const fill=$('upload-fill'),label=$('upload-label');
  const send=$('message-form')?.querySelector('.send-button');
  const attach=$('message-form')?.querySelector('[data-action="attach"]');
  const remove=$('pending-media')?.querySelector('[data-action="cancel-pending-media"]');
  for(const button of [send,attach,remove])if(button)button.disabled=true;
  try{
   // Reuse a successfully uploaded draft on Send retry, instead of
   // uploading the same image again when only the message write failed.
   const data=draft?.uploadedMedia||await api.uploadMedia(chatId,file,n=>{
    if(S.selected!==chatId)return;
    if(fill)fill.style.width=n+'%';
    if(label)label.textContent=`Uploading ${file.name} · ${n}%`;
   });
   if(draft)draft.uploadedMedia=data;
   await api.sendMessage(chatId,{...data,text:caption});
   if(draft&&S.pendingMedia===draft)clearPendingMedia();
   setSendFeedback(null);
   toast(`${type[0].toUpperCase()+type.slice(1)} sent`);
   return true;
  }catch(err){setSendFeedback(err);showError(err);return false;}
  finally{
   S.uploading=false;
   if(prog)prog.hidden=true;
   if(fill)fill.style.width='0';
   for(const button of [send,attach,remove])if(button?.isConnected)button.disabled=false;
  }
 }
 async function sendComposer(form){
  if(S.uploading)return;
  const draft=S.pendingMedia;
  if(!draft)return sendText(form);
  if(draft.chatId!==S.selected){toast('That attachment belongs to another conversation. Select it again.','error');return;}
  const input=form.querySelector('#message-input'),caption=input?.value.trim()||'';
  const sent=await uploadFile(draft.file,{chatId:draft.chatId,caption,draft});
  if(sent&&input&&S.selected===draft.chatId&&input.value.trim()===caption){
   input.value='';input.style.height='auto';
   await api.setTyping(draft.chatId,false).catch(()=>{});
  }
 }
 async function toggleRecorder(){
  if(recorder?.state==='recording'){recorder.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('Voice recording requires microphone access and HTTPS.','error');return;}
  if(!S.selected){toast('Choose a conversation first.','error');return;}
  try{
   recordStream=await navigator.mediaDevices.getUserMedia({audio:true});
   const supported=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
   recorder=new MediaRecorder(recordStream,supported?{mimeType:supported}:undefined);const chunks=[];
   recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
   recorder.onstop=()=>{recordStream?.getTracks().forEach(t=>t.stop());const type=(recorder.mimeType||'audio/webm').split(';')[0];const file=new File(chunks,`Voice-message-${Date.now()}.${type.includes('mp4')?'m4a':'webm'}`,{type});recorder=null;root.querySelector('[data-action="record"]')?.classList.remove('recording');if(file.size)uploadFile(file)};
   recorder.start();root.querySelector('[data-action="record"]')?.classList.add('recording');toast('Recording… Tap the microphone again to send.');
  }catch(err){showError(err);recordStream?.getTracks().forEach(t=>t.stop())}
 }
 async function sendText(form){
  const input=form.querySelector('#message-input'),text=input?.value.trim(),id=S.selected;
  if(!id||!text)return;
  if(text.length>4000){toast('Message is too long.','error');return;}
  try{
   // Report actual message delivery errors only. A later typing-indicator
   // permission failure must not claim a successfully sent message failed.
   await api.sendMessage(id,{type:'text',text});
   setSendFeedback(null);
   if(input?.isConnected&&S.selected===id&&input.value.trim()===text){
    input.value='';input.style.height='auto';
   }
   api.setTyping(id,false).catch(err=>console.warn('Typing indicator cleanup:',err?.code||err?.message));
  }catch(err){
   // Keep the draft for retry on network/permission failures.
   if(input?.isConnected&&S.selected===id&&input.value.trim()!==text&&!input.value.trim())input.value=text;
   setSendFeedback(err);
   showError(err);
  }
 }
 async function submitForm(form){
  const type=form.dataset.form,values=new FormData(form),button=form.querySelector('[type="submit"]');
  await action(button,async()=>{
   if(type==='password-login'){await api.signInPassword(String(values.get('email')||'').trim(),String(values.get('password')||''));}
   if(type==='password-register'){const email=String(values.get('email')||'').trim();await api.startVerifiedSignup(email);S.otpEmail=email;S.loginStage='await-verification';authScreen();toast('Email verification link sent. Check your inbox.');}
   if(type==='verified-password'){if(values.get('password')!==values.get('confirm'))throw Error('Passwords do not match.');await api.setInitialPassword(String(values.get('password')||''));onboarding();toast('Email verified and password saved.');}
   if(type==='send-otp'){const email=String(values.get('email')||'').trim();await api.requestOtp(email);S.otpEmail=email;S.otpStage='code';authScreen();toast('Check your inbox for the 6-digit code.');}
   if(type==='verify-otp'){const code=String(values.get('code')||'');await api.verifyOtp(S.otpEmail,code);}
   if(type==='create-profile'){await api.createProfile({name:values.get('name'),username:values.get('username')});await startSignedIn();}
   if(type==='create-status'){
    const file=form.querySelector('#status-media')?.files?.[0],label=form.querySelector('#status-upload-label');
    const text=String(values.get('text')||'').trim();
    if(!file&&!text)throw Error('Write something or choose a photo/video.');
    if(file&&!isAllowedMedia(file))throw Error('Choose a supported photo or video (up to 25 MB).');
    if(file?.type.startsWith('video/')&&file.size>(api.mediaLimitBytes||245*1024))
     throw Error('This free RTDB edition supports videos under 245 KB only. Choose a shorter, smaller clip.');
    try{
     let media={type:'text'};
     if(file){
      if(label)label.textContent='Preparing your photo or video…';
      media=await api.uploadStatus(file,n=>{if(label)label.textContent=`Uploading status · ${n}%`;});
      if(!media?.path)throw Error('The upload did not return an attachment. Try again.');
     }
     if(label)label.textContent='Publishing your status…';
     const allowReshare=values.get('allowReshare')==='on';
     const created=await api.createStatus({...media,text,allowReshare});
     if(!created?.statusId)throw Error('Status was not confirmed by the server. Please retry.');
     S.statusByUser[S.me.uid]??={};
     S.statusByUser[S.me.uid][created.statusId]={
      ...media,text,owner:S.me.uid,allowReshare,
      at:Date.now(),expiresAt:Date.now()+86400000
     };
     showModal(null);setTab('status');
     if(created.fanoutWarning)toast('Status saved, but some friends could not receive it. Check Firebase Realtime Database rules.','error');
     else if(created.privateOnly)toast('Status posted privately — only you can see it until you have friends.');
     else toast('Status shared with your selected viewers');
    }catch(err){
     if(label?.isConnected)label.textContent='Not posted · '+parseError(err);
     throw err;
    }
   }
   if(type==='status-privacy'){
    S.statusPrivacy=await api.saveStatusPrivacy({...S.statusPrivacy,audience:String(values.get('audience')||'friends'),selectedFriends:values.getAll('selectedFriend')});
    showModal(null);drawSidebar();toast('Status audience updated.');
   }
   if(type==='close-friends'){
    S.statusPrivacy=await api.saveStatusPrivacy({...S.statusPrivacy,closeFriends:values.getAll('closeFriend')});
    showModal(null);drawSidebar();toast('Close friends updated.');
   }
   if(type==='status-comment'){
    const {owner,statusId}=S.modal;
    const result=await api.commentStatus(owner,statusId,values.get('text'));
    if(result?.chatId){
     showModal(null);
     // Friends already have a direct chat; preserve the inbox if the realtime
     // listener has not delivered its latest snapshot yet.
     S.inbox[result.chatId]??={chatId:result.chatId,kind:'direct',peerUid:owner,title:S.profiles[owner]?.name||'Friend',updatedAt:Date.now()};
     setTab('chats');await openChat(result.chatId);
     toast('Private status reply sent to chat');
    }else{
     await refreshStatusSocial(owner,statusId);
     showModal('status-comments',{owner,statusId});
     toast('Comment added to your status');
    }
   }
   if(type==='send-message')await sendComposer(form);
   if(type==='find-user'){
     const handle=normalizeUsername(values.get('username'));
     S.found=null;S.foundStatus='none';
     const person=await api.searchUser(handle);
     if(person){
      const request=await api.getFriendRequestState(person.uid);
      S.found=person;S.foundStatus=request.status;
     }else toast('No user found with that username.');
     showModal('add-friend',{username:handle});
    }
   if(type==='new-group'){const ids=values.getAll('member');if(!ids.length)throw Error('Select at least one friend.');const created=await api.createGroup(values.get('title'),ids);showModal(null);setTab('chats');toast('Group created');if(created.chatId&&S.inbox[created.chatId])openChat(created.chatId);}
   if(type==='profile'){let avatarPath=S.profile.avatarPath||'';if(S.pendingAvatar){avatarPath=await api.uploadAvatar(S.pendingAvatar);S.pendingAvatar=null;}await api.updateProfile({name:values.get('name'),bio:values.get('bio'),avatarPath});S.profile=await api.getProfile();S.profiles[S.me.uid]=S.profile;showModal(null);mountShell();toast('Profile updated');}
   if(type==='edit-message'){await api.editMessage(S.selected,S.modal.messageId,String(values.get('text')||'').trim());showModal(null);toast('Message updated');}
   if(type==='report'){await api.reportUser(S.modal.uid,String(values.get('reason')||''));showModal(null);toast('Report submitted for review');}
   if(type==='rename-group'){await api.renameGroup(S.selected,String(values.get('title')||''));showModal(null);toast('Group name updated');}
   if(type==='group-add'){const ids=values.getAll('member');if(!ids.length)throw Error('Choose at least one person.');await api.addGroupMembers(S.selected,ids);showModal(null);toast('Friends invited');}
  });
 }
 async function clickAction(event){
  const el=event.target.closest('[data-action]');if(!el||!root.contains(el))return;
  const kind=el.dataset.action;
  // Clicking modal content never closes a backdrop; the backdrop handles itself.
  if(kind==='close-modal'&&el.classList.contains('modal-backdrop'))return;
  const uid=el.dataset.uid,id=el.dataset.id;
  if(kind==='tab'){showModal(null);return setTab(el.dataset.tab);}
  if(kind==='filter'){S.filter=el.dataset.filter;drawSidebar();return}
  if(kind==='back')return goBack();
  if(kind==='open-chat'||kind==='open-call-chat')return action(el,()=>openChat(id));
   if(kind==='open-memo')return action(el,async()=>{
    if(!api.openMemo)throw Error('Keep Memo is unavailable in this version.');
    const created=await api.openMemo();
    if(!created?.chatId)throw Error('Keep Memo could not be opened.');
    S.inbox[created.chatId]??={chatId:created.chatId,kind:'memo',title:'Keep Memo',lastText:'Only you can read this',updatedAt:Date.now()};
    if(S.modal)showModal(null);
    await openChat(created.chatId);
   });
   if(kind==='toggle-pin'){
    if(!S.selected)return;
    if(S.pins.has(S.selected))S.pins.delete(S.selected);else S.pins.add(S.selected);
    try{localStorage.setItem('crodyto-pins-'+S.me.uid,JSON.stringify([...S.pins]))}catch{}
    el.classList.toggle('pinned',S.pins.has(S.selected));el.setAttribute('aria-pressed',String(S.pins.has(S.selected)));
    el.title=S.pins.has(S.selected)?'Unpin conversation':'Pin conversation';
    drawSidebar();toast(S.pins.has(S.selected)?'Chat pinned':'Chat unpinned');
    return;
   }
  if(kind==='account-menu')return showModal('account-menu');
  if(kind==='account-settings'){showModal(null);setTab('settings');return;}
  if(kind==='my-status'){showModal(null);setTab('status');showModal('view-status',{uid:S.me.uid});return;}
  if(kind==='status-privacy'||kind==='close-friends')return action(el,async()=>{
   S.statusPrivacy=await api.getStatusPrivacy();showModal(kind);
  });
  if(kind==='status-like')return action(el,async()=>{
   await api.likeStatus(el.dataset.owner,id);await refreshStatusSocial(el.dataset.owner,id);
  });
  if(kind==='status-comments'){showModal('status-comments',{owner:el.dataset.owner,statusId:id});return;}
  if(kind==='status-likes')return action(el,async()=>{
   if(el.dataset.owner!==S.me.uid)throw Error('Only the status owner can see likes.');
   await refreshStatusSocial(S.me.uid,id);
   const users=S.statusEngagement[S.me.uid+':'+id]?.likes||[];
   await Promise.all(users.filter(person=>!S.profiles[person.uid]).slice(0,30).map(person=>fetchProfile(person.uid).catch(()=>null)));
   showModal('status-likes',{owner:S.me.uid,statusId:id});
  });
  if(kind==='toggle-status-pullup'){toggleStatusPullup(id,el.getAttribute('aria-expanded')!=='true');return;}
   if(kind==='status-activity')return action(el,async()=>{
   await Promise.all(liveStatusItems(S.me.uid).map(item=>refreshStatusSocial(S.me.uid,item.id)));
   const ids=[...new Set(Object.values(S.statusEngagement).flatMap(x=>[
    ...x.likes.map(p=>p.uid),...x.comments.map(c=>c.author)
   ]))].filter(uid=>uid&&!S.profiles[uid]).slice(0,40);
   await Promise.all(ids.map(uid=>fetchProfile(uid).catch(()=>null)));
   showModal('status-activity');
  });
  if(kind==='open-status-reply-chat'){
   const chatId=id;
   if(!chatId||!Object.values(S.friends).some(friend=>friend.chatId===chatId))throw Error('This private conversation is no longer available.');
   showModal(null);setTab('chats');
   const peer=Object.keys(S.friends).find(uid=>S.friends[uid]?.chatId===chatId);
   S.inbox[chatId]??={chatId,kind:'direct',peerUid:peer,title:S.profiles[peer]?.name||'Friend',updatedAt:Date.now()};
   await openChat(chatId);
   return;
  }
  if(kind==='status-reshare')return action(el,async()=>{
   if(!confirm('Reshare this status only to friends who could already see the original?'))return;
   await api.reshareStatus(el.dataset.owner,id);showModal(null);setTab('status');toast('Status reshared to eligible friends');
  });
  if(kind==='status-viewers'){
   if(el.dataset.owner!==S.me.uid)return;
   showModal('status-viewers',{statusId:id});return;
  }
  if(kind==='return-status'){showModal('view-status',{uid:el.dataset.owner});return;}
  if(kind==='create-status')return showModal('create-status');
  if(kind==='view-status'){
   const owner=uid,items=liveStatusItems(owner);
   showModal('view-status',{uid:owner});
   if(owner!==S.me.uid)for(const item of items)api.viewStatus(owner,item.id).catch(err=>console.warn('Status view not recorded:',err?.message));
   return;
  }
  if(kind==='delete-status')return action(el,async()=>{if(!confirm('Delete this status for everyone?'))return;await api.deleteStatus(id);showModal(null);toast('Status deleted');});
  if(kind==='find-friend')return action(el,async()=>{S.found=null;S.foundStatus='none';showModal('add-friend');await refreshSuggestions()});
  if(kind==='new-group')return showModal('new-group');
  if(kind==='profile')return showModal('profile');
  if(kind==='close-modal')return closeOverlay();
  if(kind==='view-media')return openMediaViewer(el.dataset.path,el.dataset.name,el.dataset.mediaType);
  if(kind==='save-media')return action(el,()=>saveMedia(el.dataset.path,el.dataset.name));
  if(kind==='resend-signup-link')return action(el,async()=>{await api.startVerifiedSignup(S.otpEmail);toast('Verification link sent again.');});
  if(kind==='back-to-login'){S.loginStage='login';authScreen();return}
  if(kind==='send-existing-verification')return action(el,async()=>{await api.sendVerificationForExisting();toast('Verification email sent.');});
  if(kind==='refresh-verification')return action(el,async()=>{const valid=await api.reloadVerification();if(!valid)throw Error('Email not verified yet.');await startSignedIn();});
  if(kind==='toggle-register'){S.loginStage=S.loginStage==='register'?'login':'register';S.otpEmail=String(root.querySelector('#signin-email')?.value||'');authScreen();return;}
  if(kind==='reset-password')return action(el,async()=>{const email=String(root.querySelector('#signin-email')?.value||'').trim();if(!email)throw Error('Enter your email address first.');await api.resetPassword(email);toast('If the account exists, a password reset email will arrive shortly.');});
  if(kind==='google-login')return action(el,()=>api.signInGoogle());
  if(kind==='email-link')return action(el,async()=>{
   const email=String(root.querySelector('#signin-email')?.value||'').trim();
   await api.sendEmailLink(email);
   toast('Sign-in link requested. Check your email inbox.');
  });
  if(kind==='change-email'){S.otpStage='email';authScreen();return}
  if(kind==='resend-otp')return action(el,async()=>{await api.requestOtp(S.otpEmail);toast('Another code has been requested.');});
  if(kind==='diagnose-connection')return action(el,async()=>{
   const report=await api.diagnoseConnection();
   showModal('firebase-health',{report});
  });
  if(kind==='toggle-discovery')return action(el,async()=>{const enabled=!S.profile.discoverable;await api.setDiscovery(enabled);S.profile=await api.getProfile();S.profiles[S.me.uid]=S.profile;drawSidebar();toast(enabled?'Mutual friend suggestions enabled':'Mutual friend suggestions disabled');});
  if(kind==='suggest-refresh')return action(el,refreshSuggestions);
  if(kind==='suggest-request')return action(el,async()=>{
   const result=await api.friendRequest(uid);
   const person=S.suggestions.find(p=>p.uid===uid);
   if(result.status==='accepted'||result.status==='already-friends')S.suggestions=S.suggestions.filter(p=>p.uid!==uid);
   else if(person)person.requestState='pending';
   renderFriendSuggestions();drawSidebar();
   toast(result.status==='accepted'?'Friend added!':result.status==='already-friends'?'Already friends.':result.status==='pending'?'Request already pending.':'Friend request sent!');
  });
  if(kind==='suggest-withdraw')return action(el,async()=>{
   await api.withdrawFriendRequest(uid);
   const person=S.suggestions.find(p=>p.uid===uid);if(person)person.requestState='none';
   renderFriendSuggestions();toast('Friend request withdrawn.');
  });
  if(kind==='suggest-accept')return action(el,async()=>{
   await api.respondFriendRequest(uid,true);
   S.suggestions=S.suggestions.filter(p=>p.uid!==uid);
   delete S.requests[uid];renderFriendSuggestions();drawSidebar();updateNavBadges();toast('Friend added!');
  });
  if(kind==='send-request')return action(el,async()=>{
   const result=await api.friendRequest(uid);
   S.foundStatus=result.status==='already-friends'||result.status==='accepted'?'friends':'pending';
   showModal('add-friend',{username:S.found?.username||''});
   toast(result.status==='already-friends'?'You are already friends.':result.status==='accepted'?'You are now friends!':result.status==='pending'?'Request already pending.':'Friend request sent!');
  });
  if(kind==='withdraw-request')return action(el,async()=>{
   if(!uid||S.found?.uid!==uid)throw Error('Select the original friend request first.');
   const result=await api.withdrawFriendRequest(uid);
   S.foundStatus='none';
   showModal('add-friend',{username:S.found.username});
   toast(result.status==='withdrawn'?'Friend request withdrawn.':'Request is no longer pending.');
  });
  if(kind==='accept-found-request')return action(el,async()=>{
   if(!uid||S.found?.uid!==uid)throw Error('Search for the user first.');
   try{
    const result=await api.respondFriendRequest(uid,true);
    S.foundStatus='friends';
    delete S.requests[uid];
    if(result.chatId)S.friends[uid]??={chatId:result.chatId};
    showModal('add-friend',{username:S.found.username});
    drawSidebar();updateNavBadges();toast('Friend added!');
   }catch(error){
    showModal('friend-accept-error',{uid,reason:parseError(error)});
    console.error('[Crodyto searched friend acceptance]',error);
   }
  });
  if(kind==='retry-accept-request')return action(el,async()=>{
   const sender=S.modal?.uid;
   if(!sender)throw Error('Friend request is missing.');
   try{
    const result=await api.respondFriendRequest(sender,true);
    delete S.requests[sender];
    if(result?.chatId)S.friends[sender]??={chatId:result.chatId};
    showModal(null);drawSidebar();updateNavBadges();toast('Friend added! You can now chat.');
   }catch(error){
    showModal('friend-accept-error',{uid:sender,reason:parseError(error)});
    console.error('[Crodyto friend request retry]',error);
   }
  });
  if(kind==='accept-request'||kind==='decline-request')return action(el,async()=>{
   const accepting=kind==='accept-request';
   try{
    const result=await api.respondFriendRequest(uid,accepting);
    delete S.requests[uid];
    if(accepting&&result?.chatId)S.friends[uid]??={chatId:result.chatId};
    drawSidebar();updateNavBadges();
    toast(accepting?'Friend added! You can now chat.':'Request declined');
   }catch(error){
    if(!accepting)throw error;
    showModal('friend-accept-error',{uid,reason:parseError(error)});
    console.error('[Crodyto friend request accept]',error);
   }
  });
  if(kind==='chat-info')return showModal('chat-info');
  if(kind==='chat-notes')return extras.open('notes');
  if(kind==='chat-albums')return extras.open('albums');
  if(kind==='chat-polls')return extras.open('polls');
  if(kind==='export-chat')return extras.open('backup');
  if(kind==='share-invite'){showModal(null);return extras.open('invite');}
  if(kind==='discover-communities'){showModal(null);return extras.open('communities');}
  if(kind==='leave-community')return action(el,async()=>{
   if(!confirm('Leave this community?'))return;
   await api.leaveCommunity(S.selected);showModal(null);leaveChat();drawSidebar();drawMain();toast('Left community');
  });
  if(kind==='chat-gallery')return showModal('chat-gallery');
  if(kind==='group-add')return showModal('group-add');
  if(kind==='rename-group')return showModal('rename-group');
  if(kind==='leave-group')return action(el,async()=>{if(!confirm('Leave this group? You will no longer receive its messages.'))return;await api.leaveGroup(S.selected);showModal(null);S.selected=null;unlisten(chatSubs);drawMain();toast('You left the group')});
  if(kind==='remove-group-member')return action(el,async()=>{if(!confirm('Remove this person from the group?'))return;await api.removeGroupMember(S.selected,uid);showModal(null);toast('Member removed')});
  if(kind==='blocked-list')return showModal('blocked-list');
  if(kind==='unblock-user')return action(el,async()=>{await api.blockUser(uid,false);showModal(null);toast('User unblocked')});
  if(kind==='remove-friend')return action(el,async()=>{if(!confirm('Remove this friend? Your conversation will disappear from both chat lists.'))return;await api.removeFriend(uid);showModal(null);S.selected=null;drawMain();toast('Friend removed')});
  if(kind==='block-user')return action(el,async()=>{if(!confirm('Block this user? Your direct chat will be removed.'))return;await api.blockUser(uid,true);showModal(null);S.selected=null;drawMain();toast('User blocked')});
  if(kind==='report-user')return showModal('report',{uid});
  if(kind==='cancel-pending-media'){if(!S.uploading)clearPendingMedia();return;}
  if(kind==='attach')return $('media-file')?.click();
  if(kind==='emoji'){$('sticker-tray').hidden=true;$('emoji-tray').hidden=!$('emoji-tray').hidden;return}
  if(kind==='stickers'){$('emoji-tray').hidden=true;$('sticker-tray').hidden=!$('sticker-tray').hidden;return}
  if(kind==='send-sticker')return action(el,async()=>{if(!S.selected)return;const emoji=el.dataset.emoji;if(!ORIGINAL_STICKERS.includes(emoji))throw Error('Unknown sticker.');await api.sendMessage(S.selected,{type:'sticker',text:emoji});$('sticker-tray').hidden=true;toast('Sticker sent');});
  if(kind==='insert-emoji'){const textarea=$('message-input');if(textarea){textarea.value+=el.dataset.emoji;textarea.focus()}$('emoji-tray').hidden=true;return}
  if(kind==='record')return action(el,toggleRecorder);
  if(kind==='message-actions')return showModal('message',{messageId:id});
  if(kind==='edit-message')return showModal('edit-message',{messageId:id});
  if(kind==='copy-message')return action(el,async()=>{const m=S.messages.find(m=>m.id===id);await navigator.clipboard.writeText(m?.text||'');showModal(null);toast('Copied to clipboard')});
  if(kind==='react')return action(el,async()=>{await api.reactToMessage(S.selected,id,el.dataset.emoji);showModal(null)});
  if(kind==='delete-message')return action(el,async()=>{if(!confirm('Delete this message for everyone?'))return;await api.deleteMessage(S.selected,id);showModal(null);toast('Message deleted')});
  if(kind==='accent'){S.accent=S.accent==='mint'?'blue':'mint';localStorage.setItem('crodyto-accent',S.accent);document.documentElement.dataset.accent=S.accent;drawSidebar();return}
  if(kind==='theme'){S.theme=S.theme==='dark'?'light':'dark';localStorage.setItem('crodyto-theme',S.theme);document.documentElement.dataset.theme=S.theme;drawSidebar();return}
  if(kind==='toggle-fullscreen')return action(el,async()=>{
   if(document.fullscreenElement){await document.exitFullscreen();return;}
   if(!document.documentElement.requestFullscreen)throw Error('Full screen is not supported in this browser. Use F11 to maximize the window.');
   await document.documentElement.requestFullscreen();
  });
  if(kind==='notifications')return action(el,async()=>{await api.registerNotifications();toast('Browser alerts enabled while this app is open (not background push)')});
  if(kind==='logout')return action(el,()=>api.signOut());
  if(kind==='install'){if(Capacitor.isNativePlatform())return;const download=validApkUrl();if(download)window.location.assign(download);else toast('Android APK unavailable.');return}
  if(kind==='call')return action(el,async()=>{if(demo)throw Error('Live calls require Firebase.');if(!canUseCalling())throw Error('Calls require HTTPS and microphone permissions.');await calling.start(S.selected,el.dataset.type)});
  if(kind==='accept-call')return action(el,async()=>{const incoming=S.incoming;if(!incoming)return;S.incoming=null;handledInviteIds.add(incoming.callId);hideIncomingBanner();try{await calling.answer(incoming)}catch(error){handledInviteIds.delete(incoming.callId);throw error}});
  if(kind==='decline-call')return action(el,async()=>{const incoming=S.incoming;S.incoming=null;hideIncomingBanner();if(incoming)await api.endCall(incoming.chatId,incoming.callId,'declined')});
  if(kind==='end-call')return action(el,()=>calling.end());
  if(kind==='toggle-mic')return calling.toggleMute();
  if(kind==='toggle-camera')return calling.toggleCamera();
  if(kind==='reload')return location.reload();
 }
 document.addEventListener('fullscreenchange',()=>{
  const button=root.querySelector('[data-action="toggle-fullscreen"]');
  if(!button)return;
  const active=Boolean(document.fullscreenElement);
  button.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
  button.setAttribute('title',active?'Exit fullscreen':'Enter fullscreen');
  button.setAttribute('aria-pressed',String(active));
  button.innerHTML=ico(active?'minimize':'expand',22);
 });
  // Swipe the Status Activity grip. A regular tap remains a button click.
 root.addEventListener('touchstart',event=>{
  const handle=event.target.closest('.status-pullup-handle');
  if(handle&&event.touches.length===1)statusPullTouch={id:handle.dataset.id,y:event.touches[0].clientY};
 },{passive:true});
 root.addEventListener('touchend',event=>{
  const started=statusPullTouch;statusPullTouch=null;
  if(!started||event.changedTouches.length!==1)return;
  const delta=event.changedTouches[0].clientY-started.y;
  if(Math.abs(delta)<36)return;
  event.preventDefault();toggleStatusPullup(started.id,delta<0);
 },{passive:false});
 root.addEventListener('touchcancel',()=>{statusPullTouch=null;},{passive:true});
root.addEventListener('click',event=>{clickAction(event).catch(showError)});
 root.addEventListener('submit',event=>{if(event.target.matches('[data-form]')){event.preventDefault();submitForm(event.target).catch(showError)}});
 root.addEventListener('input',event=>{
  if(event.target.id==='sidebar-search'){S.search=event.target.value;const cursor=event.target.selectionStart;drawSidebar();const next=$('sidebar-search');if(next){next.focus();next.setSelectionRange(cursor,cursor)}return}
  if(event.target.id==='message-input'&&S.selected){event.target.style.height='auto';event.target.style.height=Math.min(event.target.scrollHeight,148)+'px';clearTimeout(typingTimeout);api.setTyping(S.selected,true).catch(()=>{});typingTimeout=setTimeout(()=>api.setTyping(S.selected,false).catch(()=>{}),2200)}
 });
 root.addEventListener('keydown',event=>{
  if(event.target.id==='message-input'&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&!S.pendingMedia&&!window.matchMedia('(pointer:coarse)').matches){event.preventDefault();$('message-form')?.requestSubmit();}
  if(event.key==='Escape'&&extras.isOpen()){extras.close();return}
  if(event.key==='Escape'&&S.modal)closeOverlay();
 });
 root.addEventListener('change',event=>{
  if(event.target.id==='status-media'){
   const file=event.target.files?.[0],label=$('status-upload-label');
   if(label){
    const limit=api.mediaLimitBytes||245*1024;
    label.textContent=file
      ?file.type.startsWith('video/')&&file.size>limit
       ?`${file.name} is too large (${formatBytes(file.size)}). Limit: 245 KB.`
       :`${file.name} · ${formatBytes(file.size)} · Ready to post`
      :'Only your selected audience can view this.';
   }
  }
  if(event.target.id==='media-file'){const file=event.target.files?.[0];if(file)selectPendingMedia(file)}
  if(event.target.id==='avatar-file'){const file=event.target.files?.[0];if(!file)return;if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>5*1048576){toast('Select an image under 5 MB.','error');return}S.pendingAvatar=file;toast(`Selected ${file.name}. Save profile to upload.`)}
 });
 window.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible'&&S.selected)markReadLater();
   if(document.visibilityState==='visible'&&S.incoming&&!calling?.state()?.active){
    api.acknowledgeCall(S.incoming.chatId,S.incoming.callId).catch(err=>console.warn('Call delivery acknowledgement failed',err));
   }
  });
 if(Capacitor.isNativePlatform()){
  App.addListener('backButton',()=>goBack())
   .catch(err=>console.warn('Android back navigation unavailable',err));
 }
 api.authChanged(async user=>{
  const n=++session;S.me=user;S.otpStage='email';
   try{S.pins=new Set(user?JSON.parse(localStorage.getItem('crodyto-pins-'+user.uid)||'[]'):[])}catch{S.pins=new Set()}
  if(!user){cleanup();S.profile=null;authScreen();return}
  // Avoid racing multiple auth transitions.
  if(n!==session)return;
  await startSignedIn();
 });
}
