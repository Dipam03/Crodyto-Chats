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
 const messages={'functions/unauthenticated':'Please sign in again.','functions/resource-exhausted':'Too many attempts. Try again later.','functions/permission-denied':'Action not allowed or verification failed.','functions/already-exists':'Already exists.','functions/internal':'The OTP backend returned an error. Check that Cloud Functions and Resend secrets are deployed.','functions/not-found':'Login backend is not deployed yet.','functions/unavailable':'Email delivery is unavailable. Please try again or contact support.','functions/failed-precondition':'Email OTP is not configured yet. Contact support.','storage/unauthorized':'You do not have permission for this file.','auth/network-request-failed':'Connection lost. Check your internet.'};
 return messages[code]||String(err?.message||err||'Something went wrong').replace(/^FirebaseError: /,'').slice(0,220);
};
