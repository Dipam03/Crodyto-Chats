export const escapeHtml = input => String(input ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export const initials = name => (String(name||'C').trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join('')||'C');
export const timeAgo = when => {const n=Number(when||0);if(!n)return '';const d=Date.now()-n;if(d<60e3)return 'now';if(d<864e5)return new Date(n).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});if(d<6048e5)return new Date(n).toLocaleDateString([],{weekday:'short'});return new Date(n).toLocaleDateString([],{month:'short',day:'numeric'});};
export const formatTime = ts => ts?new Date(Number(ts)).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
export const formatBytes = bytes => Number(bytes)<1024?`${bytes} B`:`${(Number(bytes)/1048576).toFixed(1)} MB`;
export const allowedMime = mime => /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|ogg|webm|wav|x-wav|aac|3gpp))$/.test(mime||'');
export const isAllowedMedia = file => !!file && allowedMime(file.type) && file.size>0 && file.size<=25*1024*1024;
export const fileType = type => /^image\//.test(type)?'image':/^video\//.test(type)?'video':/^audio\//.test(type)?'audio':null;
export const canUseCalling = () => !!navigator.mediaDevices?.getUserMedia && !!window.RTCPeerConnection && window.isSecureContext;
export const safeFilename = name => String(name??'File').replace(/[<>"'&]/g,'').slice(0,90);
export const toData = snapshot => snapshot?.val?.()||{};
export const normalizeUsername = name => String(name??'').trim().toLowerCase();
export const validUsername = name => /^[a-z0-9_]{3,24}$/.test(normalizeUsername(name));
export const parseError = err => {
 const code=String(err?.code||'');
 const messages={
  'functions/unauthenticated':'Please sign in again.',
 'auth/unauthorized-domain':'Add dipam03.github.io in Firebase Authentication → Settings → Authorized domains.',
 'auth/operation-not-allowed':'Enable the selected sign-in provider in Firebase Authentication.',
 'auth/popup-blocked':'Allow login pop-ups for this website and retry.',
 'auth/invalid-action-code':'This sign-in link expired or was already used. Request a fresh link.',
  'functions/resource-exhausted':'Too many requests. Try again later.',
  'functions/permission-denied':'Action not allowed or verification failed.',
  'functions/already-exists':'Already exists.',
  'functions/internal':'The Firebase backend failed. Check Cloud Functions deployment and logs; GitHub Pages alone does not run the backend.',
  'functions/not-found':'The login service is not deployed in the selected Firebase region.',
  'functions/unavailable':'The email login service is temporarily unavailable. Try again later.',
  'functions/deadline-exceeded':'The email service took too long to respond. Try again.',
  'functions/failed-precondition': String(err?.message||'Email login is not configured yet.').slice(0,180),
  'storage/unauthorized':'You do not have permission for this file.',
  'permission-denied':'Firebase Realtime Database denied access. Back up and review your RTDB Security Rules in Firebase Console.',
   'PERMISSION_DENIED':'Firebase Realtime Database denied access. Check RTDB rules and chat membership.',
   'database/permission-denied':'Realtime Database permissions denied. Review the published database rules.',
  'firestore/permission-denied':'Firestore denied access. The app rules may not be published, or you are not a chat member.',
  'auth/network-request-failed':'Connection lost. Check your internet.',
  'auth/invalid-custom-token':'The verification session is invalid. Request another code.'
 };
 return messages[code]||(/permission.denied/i.test(code+' '+(err?.message||''))?'Firebase Realtime Database permissions denied. The updated rules may not be published.':String(err?.message||err||'Something went wrong').replace(/^FirebaseError: /,'').slice(0,220));
};
