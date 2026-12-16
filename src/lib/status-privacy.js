export const STATUS_AUDIENCES=['friends','close','selected'];
export function normalizeStatusPrivacy(value={}){
 const clean=list=>[...new Set((Array.isArray(list)?list:[]).filter(v=>typeof v==='string'&&v.length>0&&v.length<=160))].slice(0,100);
 return {audience:STATUS_AUDIENCES.includes(value.audience)?value.audience:'friends',
  closeFriends:clean(value.closeFriends),selectedFriends:clean(value.selectedFriends)};
}
export function statusAudience(friends,raw={}){
 const privacy=normalizeStatusPrivacy(raw),existing=new Set(Array.isArray(friends)?friends:[]);
 const proposed=privacy.audience==='close'?privacy.closeFriends:privacy.audience==='selected'?privacy.selectedFriends:[...existing];
 return [...new Set(proposed)].filter(id=>existing.has(id)).slice(0,200);
}
