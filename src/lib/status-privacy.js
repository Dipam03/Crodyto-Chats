export const STATUS_AUDIENCES=['friends','close','selected'];
export function normalizeStatusPrivacy(value={}){
 // An unset Realtime Database node returns null, not undefined. New users
 // must still be able to open Status or post to their existing friends.
 const settings=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const clean=list=>[...new Set((Array.isArray(list)?list:[]).filter(v=>typeof v==='string'&&v.length>0&&v.length<=160))].slice(0,100);
 return {audience:STATUS_AUDIENCES.includes(settings.audience)?settings.audience:'friends',
  closeFriends:clean(settings.closeFriends),selectedFriends:clean(settings.selectedFriends)};
}
export function statusAudience(friends,raw={}){
 const privacy=normalizeStatusPrivacy(raw),existing=new Set(Array.isArray(friends)?friends:[]);
 const proposed=privacy.audience==='close'?privacy.closeFriends:privacy.audience==='selected'?privacy.selectedFriends:[...existing];
 return [...new Set(proposed)].filter(id=>existing.has(id)).slice(0,200);
}
