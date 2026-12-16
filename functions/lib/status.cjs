const MAX_STATUS_MS=24*60*60*1000;
const MAX_TEXT=550;
const MAX_MEDIA=25*1024*1024;
const mediaTypes={image:/^image\/(jpeg|png|webp|gif)$/,video:/^video\/(mp4|webm|quicktime)$/};
function validateStatus(data,owner,now=Date.now()){
 const text=String(data?.text||'').trim();
 const type=String(data?.type||(data?.path?'image':'text'));
 if(text.length>MAX_TEXT)throw Error('Status text is too long.');
 if(type==='text'){
  if(!text)throw Error('Write a status or choose a photo/video.');
  if(data?.path)throw Error('Text status must not include media.');
  return {type,text,at:now,expiresAt:now+MAX_STATUS_MS};
 }
 if(!['image','video'].includes(type))throw Error('Status must be text, photo or video.');
 const path=String(data?.path||'');
 if(!/^[a-zA-Z0-9_-]{1,128}$/.test(owner)||!new RegExp('^stories/'+owner+'/[a-zA-Z0-9_-]{10,90}$').test(path))throw Error('Invalid status upload location.');
 const size=Number(data?.size),mime=String(data?.mime||'');
 if(!(size>0&&size<=MAX_MEDIA)||!mediaTypes[type].test(mime))throw Error('Invalid status photo or video.');
 return {type,text,path,mime,size,at:now,expiresAt:now+MAX_STATUS_MS};
}
function liveStatuses(source,now=Date.now()){
 return Object.entries(source||{}).filter(([,item])=>item&&item.expiresAt>now&&item.at<=now+60000).map(([id,item])=>({id,...item})).sort((a,b)=>a.at-b.at);
}
module.exports={MAX_STATUS_MS,MAX_TEXT,MAX_MEDIA,mediaTypes,validateStatus,liveStatuses};
