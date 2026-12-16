// Member-only LINE-inspired extras. Original Crodyto visual design and copy.
import {escapeHtml as e,safeFilename} from './lib/utils.js';
import {userInviteUrl} from './lib/chat-extras-model.js';
import {Capacitor} from '@capacitor/core';

const fmt=at=>at?new Date(at).toLocaleString():'';
const btn=(name,act,attrs='')=>'<button type="button" class="extras-button" data-extra="'+act+'" '+attrs+'>'+name+'</button>';
const noItems=message=>'<p class="extras-empty">'+e(message)+'</p>';
const attr=s=>e(String(s||''));
const preflight=kind=>['notes','polls','albums','backup'].includes(kind);

export function createExtrasUI({root,api,getContext,onJoin,notify,showError}){
 let host=null,section='',chatId='',currentAlbum='',payload={},loading=false;
 const me=()=>getContext()?.me||'';
 const ctx=()=>getContext()||{};
 const isOpen=()=>!!host?.isConnected;
 function close(){
  host?.remove();host=null;section='';chatId='';currentAlbum='';loading=false;
 }
 function frame(title,body){
  if(!host)return;
  host.innerHTML='<section class="extras-panel" role="dialog" aria-modal="true" aria-label="'+e(title)+'"><header class="extras-head"><button type="button" class="extras-back" data-extra="close" aria-label="Close panel">←</button><h2>'+e(title)+'</h2></header><div class="extras-content">'+body+'</div></section>';
 }
 async function render(){
  if(!host)return;
  if(loading)return;
  loading=true;const currentHost=host,mode=section,id=chatId;
  frame('Crodyto Extras','<p class="extras-empty">Loading…</p>');
  try{
   let title='',html='';
   if(mode==='notes'){
    const rows=await api.listNotes(id);
    title='Chat Notes';
    html='<p>Shared notes for members of this conversation.</p>'+
      '<form class="extras-form" data-extras-form="note"><label>Title<input name="title" minlength="2" maxlength="100" required placeholder="Meeting plan"></label>'+
      '<label>Details<textarea name="body" rows="3" maxlength="4000" required placeholder="Write a note for this chat…"></textarea></label><button type="submit">Post note</button></form>'+
      '<div class="extras-list">'+rows.map(note=>'<article class="extras-card"><h3>'+e(note.title)+'</h3><p class="extras-pre">'+e(note.body)+'</p><small>'+e(fmt(note.createdAt))+'</small>'+
       (note.author===me()?btn('Delete','delete-note','data-id="'+attr(note.id)+'"'):'')+'</article>').join('')+
      (!rows.length?noItems('No notes yet. Add the first one.'):'')+'</div>';
   }else if(mode==='polls'){
    const rows=await api.listPolls(id);title='Chat Polls';
    html='<p>Vote once per poll. Tap the selected option again to remove your vote.</p>'+
     '<form class="extras-form" data-extras-form="poll"><label>Question<input name="question" required minlength="5" maxlength="200" placeholder="Where should we meet?"></label>'+
     '<label>Options (one per line, 2–6)<textarea name="options" rows="4" placeholder="Cafe&#10;Park&#10;Library" required></textarea></label><button type="submit">Create poll</button></form>'+
     '<div class="extras-list">'+rows.map(poll=>{
      const votes=Object.values(poll.votes||{}),options=Object.entries(poll.options||{}),total=votes.length,chosen=poll.votes?.[me()];
      return '<article class="extras-card"><h3>'+e(poll.question)+'</h3><small>'+total+' vote'+(total===1?'':'s')+' · '+e(fmt(poll.createdAt))+'</small>'+
      options.map(([key,label])=>{
       const count=votes.filter(v=>v===key).length,pct=total?Math.round(count/total*100):0;
       return '<button type="button" class="poll-choice '+(chosen===key?'selected':'')+'" data-extra="vote" data-id="'+attr(poll.id)+'" data-option="'+attr(key)+'"><span>'+e(label)+'</span><b>'+pct+'%</b><i style="width:'+pct+'%"></i></button>';
      }).join('')+'</article>';
     }).join('')+(!rows.length?noItems('No polls yet.'):'')+'</div>';
   }else if(mode==='albums'){
    const albums=await api.listAlbums(id);title='Chat Albums';
    const current=albums.find(a=>a.id===currentAlbum)||null;
    const messageImages=(ctx().messages||[]).filter(m=>m.type==='image'&&m.path).slice(-45).reverse();
    html='<p>Organize photos already shared in this conversation.</p>'+
     '<form class="extras-form extras-inline" data-extras-form="album"><label>New album<input name="name" minlength="2" maxlength="70" placeholder="Trip photos" required></label><button type="submit">Create album</button></form>'+
     '<div class="extras-chip-row">'+albums.map(a=>btn(e(a.name),'select-album','data-id="'+attr(a.id)+'" class="'+(a.id===currentAlbum?'selected':'')+'"')).join('')+'</div>';
    if(current){
     html+='<h3>'+e(current.name)+'</h3><div class="extras-photo-grid">'+Object.entries(current.items||{}).map(([messageId,value])=>'<div class="extras-photo"><img alt="Album image" loading="lazy" data-extras-path="'+attr(value.path)+'"><small>'+e(fmt(value.at))+'</small></div>').join('')+'</div>';
     if(current.createdBy===me())html+=btn('Delete album','delete-album','data-id="'+attr(current.id)+'"');
     html+='<h4>Add an existing shared photo</h4><div class="extras-photo-grid">'+messageImages.map(m=>'<button type="button" class="extras-photo" data-extra="add-photo" data-id="'+attr(m.id)+'"><img alt="Add photo" loading="lazy" data-extras-path="'+attr(m.path)+'"><small>Add photo</small></button>').join('')+'</div>';
    }else html+=noItems(albums.length?'Select an album to view its photos.':'Create an album to start organizing shared images.');
   }else if(mode==='invite'){
    title='Add me on Crodyto';
    const username=ctx().profile?.username;
    if(!username)throw Error('Create your profile to share an invite.');
    const link=userInviteUrl(username);
    html='<p>Share your personal QR code or copy your friend invite link.</p>'+
     '<div class="extras-qr"><img id="extras-qr-image" width="220" height="220" alt="QR code for Crodyto friend invite"></div>'+
     '<p class="extras-handle">@'+e(username)+'</p>'+
     '<input class="extras-link" id="extras-share-link" value="'+e(link)+'" readonly aria-label="Your Crodyto invite link">'+
     btn('Copy invite link','copy-invite')+btn('Share invite','share-invite');
    payload.url=link;
   }else if(mode==='backup'){
    title='Export conversation';
    html='<p><b>Private data export.</b> Save a JSON copy of your chat, Notes, Polls and Albums. This export is <b>not encrypted</b> and references images instead of copying them. Anyone with the file can read its contents.</p>'+
     '<p>Only you control the downloaded backup. It is not uploaded to another service.</p>'+
     btn('Export this chat (JSON)','export-chat');
   }else if(mode==='communities'){
    title='Discover Communities';
    const communities=await api.listCommunities();
    html='<p>Explore public Crodyto communities. You can join without a friend request. Avoid sharing private information.</p>'+
     '<form class="extras-form" data-extras-form="community"><label>New community name<input name="name" minlength="3" maxlength="60" required placeholder="Designers Club"></label>'+
     '<label>Description<textarea name="description" rows="2" maxlength="240" placeholder="A place for web designers"></textarea></label><button type="submit">Create community</button></form>'+
     '<div class="extras-list">'+communities.map(c=>'<article class="extras-card"><h3>'+e(c.title)+'</h3><p>'+e(c.description||'Open community')+'</p>'+btn('Join community','join-community','data-id="'+attr(c.chatId)+'"')+'</article>').join('')+
      (!communities.length?noItems('No communities yet. Be the first to create one.'):'')+'</div>';
   }else throw Error('Unknown feature.');
   if(currentHost!==host)return;
   frame(title,html);
   if(mode==='invite'){
    const mod=await import('qrcode');
    const Q=mod.default||mod;
    const png=await Q.toDataURL(payload.url,{width:220,margin:2,errorCorrectionLevel:'M'});
    const target=host?.querySelector('#extras-qr-image');if(target)target.src=png;
   }else if(mode==='albums'){
    host?.querySelectorAll('[data-extras-path]').forEach(async img=>{
     try{const path=img.dataset.extrasPath,url=await api.getMediaUrl(path);if(img.isConnected&&url)img.src=url}
     catch{if(img.isConnected)img.alt='Photo no longer available'}
    });
   }
  }catch(err){if(host===currentHost){frame('Could not load',noItems(err.message)+btn('Try again','retry'));showError(err)}}
  finally{loading=false}
 }
 async function open(kind){
  close();
  if(preflight(kind)&&!ctx().chatId)throw Error('Open a conversation first.');
  section=kind;chatId=ctx().chatId||'';
  host=document.createElement('div');host.className='extras-overlay';host.setAttribute('data-extras-root','');
  root.querySelector('.app-shell')?.append(host);
  if(!host.isConnected){close();throw Error('App screen unavailable.')}
  await render();
 }
 const run=async cb=>{try{await cb()}catch(err){showError(err)}};
 root.addEventListener('click',event=>{
  const target=event.target.closest('[data-extra]');
  if(!target||!host?.contains(target))return;
  event.preventDefault();const kind=target.dataset.extra,id=target.dataset.id;
  if(kind==='close'){close();return}
  run(async()=>{
   if(kind==='retry')return render();
   if(kind==='delete-note'){
    if(!confirm('Delete your note?'))return;
    await api.deleteNote(chatId,id);notify('Note deleted');return render();
   }
   if(kind==='vote'){await api.votePoll(chatId,id,target.dataset.option);return render()}
   if(kind==='select-album'){currentAlbum=id;return render()}
   if(kind==='add-photo'){await api.addToAlbum(chatId,currentAlbum,id);notify('Photo added to album');return render()}
   if(kind==='delete-album'){
    if(!confirm('Delete this album? Original chat photos remain untouched.'))return;
    await api.deleteAlbum(chatId,id);currentAlbum='';notify('Album deleted');return render();
   }
   if(kind==='copy-invite'){
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(payload.url);
    else{const field=host.querySelector('#extras-share-link');field.select();document.execCommand('copy')}
    notify('Invite link copied');return;
   }
   if(kind==='share-invite'){
    if(navigator.share)await navigator.share({title:'Add me on Crodyto Chats',url:payload.url});
    else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(payload.url);notify('Invite link copied')}
    else notify('Use the invite link shown above.');
    return;
   }
   if(kind==='export-chat'){
    const data=await api.exportChat(chatId);
    const json=JSON.stringify(data,null,2),filename=safeFilename('Crodyto-'+chatId+'-'+new Date().toISOString().slice(0,10)+'.json');
    const blob=new Blob([json],{type:'application/json'});
    if(Capacitor.isNativePlatform()){
     const uri=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=()=>reject(Error('Could not prepare backup.'));fr.readAsDataURL(blob)});
     const {FileSharer}=await import('@capgo/capacitor-file-sharer');
     await FileSharer.save({filename,contentType:'application/json',base64Data:uri,android:{saveDirectory:'downloads',relativePath:'Crodyto Chats'}});
    }else{
     const url=URL.createObjectURL(blob);
     const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;
     document.body.append(anchor);anchor.click();anchor.remove();
     setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
    notify('Chat export saved locally');return;
   }
   if(kind==='join-community'){
    const joined=await api.joinCommunity(id);
    notify('Joined community');close();await onJoin(joined.chatId);return;
   }
  });
 });
 root.addEventListener('submit',event=>{
  const form=event.target.closest('[data-extras-form]');
  if(!form||!host?.contains(form))return;
  event.preventDefault();
  run(async()=>{
   const kind=form.dataset.extrasForm,fields=new FormData(form);
   const submit=form.querySelector('[type="submit"]');if(submit?.disabled)return;
   if(submit)submit.disabled=true;
   try{
    if(kind==='note'){await api.addNote(chatId,fields.get('title'),fields.get('body'));notify('Note posted')}
    if(kind==='poll'){await api.createPoll(chatId,fields.get('question'),String(fields.get('options')||'').split(/\r?\n/));notify('Poll created')}
    if(kind==='album'){const item=await api.createAlbum(chatId,fields.get('name'));currentAlbum=item.id;notify('Album created')}
    if(kind==='community'){
     const result=await api.createCommunity(fields.get('name'),fields.get('description'));
     notify('Community created');close();await onJoin(result.chatId);return;
    }
    await render();
   }finally{if(submit?.isConnected)submit.disabled=false}
  });
 });
 return {open,close,isOpen};
}
