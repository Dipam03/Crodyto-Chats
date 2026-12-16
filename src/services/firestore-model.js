// Pure converters also used in Node regression tests.
export const toMs=(stamp,fallback=0)=>{
 if(typeof stamp==='number')return stamp;
 if(stamp&&typeof stamp.toMillis==='function')return stamp.toMillis();
 if(stamp&&typeof stamp.seconds==='number')return stamp.seconds*1000+Math.floor((stamp.nanoseconds||0)/1e6);
 return Number(fallback||0);
};
export const requestId=(a,b)=>[a,b].sort().map(x=>`${x.length}x${x}`).join('_');
export const toProfile=(uid,p)=>({uid,name:p.name||p.displayName||p.username||'Member',username:p.username||'',bio:p.bio??p.description??'',avatarPath:p.avatarPath||'',...p});
export const toRoom=(chatId,r,uid)=>({
 chatId,kind:r.type==='group'?'group':'direct',peerUid:r.type==='group'?'':(r.participants||[]).find(x=>x!==uid)||'',
 title:r.groupName||'',lastText:r.lastText||'Open conversation',updatedAt:toMs(r.updatedAt,r.createdAt?.toMillis?.()||Date.now()),
 lastSender:r.lastSender||'',lastReadAt:toMs(r.readReceipts?.[uid]),createdBy:r.createdBy||'',hidden:r.hiddenFor?.includes(uid)||false
});
export const toMessage=(id,m)=>({
 id,sender:m.senderId||m.sender||'',at:toMs(m.timestamp,m.at||Date.now()),
 type:m.type||(m.isSystemMessage?'text':'text'),text:m.text||'',path:m.path||'',
 mime:m.mime||'',fileName:m.fileName||'',size:m.size||0,reactions:m.reactions||{},editedAt:toMs(m.editedAt)
});
export const mediaAllowed=(status,viewer,now)=>!!status&&Number(status.expiresAt)>now&&(status.owner===viewer||Array.isArray(status.visibleTo)&&status.visibleTo.includes(viewer));
