// Pure input and export model: safe for node:test and browser.
const str=value=>String(value??'').trim();
export const asRows=data=>Object.entries(data&&typeof data==='object'?data:{}).map(([id,value])=>({id,...(value&&typeof value==='object'?value:{})}))
 .sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
export function cleanNote(title,body,author){
 const label=str(title),text=str(body);
 if(label.length<2||label.length>100||!text||text.length>4000)throw Error('Note must have a 2–100 character title and 1–4000 characters of content.');
 return {title:label,body:text,author,createdAt:Date.now()};
}
export function cleanPoll(question,options,createdBy){
 const title=str(question);
 const values=(Array.isArray(options)?options:[]).map(str).filter(Boolean);
 if(title.length<5||title.length>200||values.length<2||values.length>6||
    values.some(v=>v.length>100)||new Set(values.map(v=>v.toLowerCase())).size!==values.length)
  throw Error('Poll needs a 5–200 character question and 2–6 unique answers (max 100 characters each).');
 const named=Object.fromEntries(values.map((value,i)=>['o'+i,value]));
 return {question:title,options:named,createdBy,createdAt:Date.now()};
}
export function cleanAlbum(name,createdBy){
 const title=str(name);
 if(title.length<2||title.length>70)throw Error('Album name must be between 2 and 70 characters.');
 return {name:title,createdBy,createdAt:Date.now()};
}
export function chatBackup(chatId,{meta,messages,notes,albums,polls}={}){
 // No Firebase auth tokens, hidden profiles, or RTDB media base64.
 return {format:'CrodytoChatExport',version:1,chatId,exportedAt:new Date().toISOString(),
  note:'Personal export. This file is NOT encrypted. Store it securely. Media paths are references, not embedded files.',
  conversation:meta||null,messages:asRows(messages).reverse(),notes:asRows(notes),
  albums:asRows(albums),polls:asRows(polls)};
}
export function userInviteUrl(username,base='https://dipam03.github.io/Crodyto-Chats/'){
 if(!/^[a-z0-9_]{3,24}$/.test(String(username||'')))throw Error('Valid username required.');
 const url=new URL(base);url.searchParams.set('add',username);url.hash='';return url.toString();
}
