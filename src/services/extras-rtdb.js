// Realtime Database extras for Crodyto Chats.
// Every method checks chat membership before touching a private chat node.
import {ref,get,set,push,update,remove,runTransaction} from 'firebase/database';
import {cleanNote,cleanPoll,cleanAlbum,asRows,chatBackup} from '../lib/chat-extras-model.js';

export function createChatExtras({db,uid,read,at,requireMember}){
 const own=()=>uid()||(()=>{throw Error('Please sign in first.')})();
 const membersOnly=async chatId=>{if(!chatId)throw Error('Choose a conversation.');await requireMember(chatId)};
 const item=async(...path)=>(await get(at(...path))).val();
 const memberList=async id=>{await membersOnly(id);return Object.keys((await item('members',id))||{}).filter(id=>id)};
 const listNotes=async chatId=>{
  await membersOnly(chatId);
  return asRows(await item('chatNotes',chatId));
 };
 const addNote=async(chatId,title,body)=>{
  await membersOnly(chatId);const value=cleanNote(title,body,own());
  const id=push(at('chatNotes',chatId)).key;
  await set(at('chatNotes',chatId,id),value);
  return {id,...value};
 };
 const deleteNote=async(chatId,noteId)=>{
  await membersOnly(chatId);
  const note=await item('chatNotes',chatId,noteId);
  if(!note||note.author!==own())throw Error('Only the note author may delete it.');
  await remove(at('chatNotes',chatId,noteId));
 };
 const listPolls=async chatId=>{
  await membersOnly(chatId);return asRows(await item('chatPolls',chatId));
 };
 const createPoll=async(chatId,question,options)=>{
  await membersOnly(chatId);
  const value=cleanPoll(question,options,own());
  const id=push(at('chatPolls',chatId)).key;
  await set(at('chatPolls',chatId,id),value);return {id,...value};
 };
 const votePoll=async(chatId,pollId,optionId)=>{
  await membersOnly(chatId);
  const poll=await item('chatPolls',chatId,pollId);
  if(!poll?.options?.[optionId])throw Error('That poll option does not exist.');
  const target=at('chatPolls',chatId,pollId,'votes',own());
  await runTransaction(target,current=>current===optionId?null:optionId,{applyLocally:false});
 };
 const listAlbums=async chatId=>{
  await membersOnly(chatId);return asRows(await item('chatAlbums',chatId));
 };
 const createAlbum=async(chatId,name)=>{
  await membersOnly(chatId);
  const value=cleanAlbum(name,own());
  const id=push(at('chatAlbums',chatId)).key;
  await set(at('chatAlbums',chatId,id),value);return {id,...value};
 };
 const addToAlbum=async(chatId,albumId,messageId)=>{
  await membersOnly(chatId);
  const [album,msg]=await Promise.all([item('chatAlbums',chatId,albumId),item('messages',chatId,messageId)]);
  if(!album)throw Error('Album is unavailable.');
  if(!msg||msg.type!=='image'||!msg.path)throw Error('Select an image message.');
  await set(at('chatAlbums',chatId,albumId,'items',messageId),{
   path:msg.path,messageId,addedBy:own(),at:Date.now()
  });return {ok:true};
 };
 const deleteAlbum=async(chatId,albumId)=>{
  await membersOnly(chatId);
  const album=await item('chatAlbums',chatId,albumId);
  if(!album||album.createdBy!==own())throw Error('Only the album creator may remove it.');
  await remove(at('chatAlbums',chatId,albumId));return {ok:true};
 };
 const exportChat=async chatId=>{
  await membersOnly(chatId);
  const [meta,messages,notes,albums,polls]=await Promise.all([
   item('chats',chatId),item('messages',chatId),item('chatNotes',chatId),
   item('chatAlbums',chatId),item('chatPolls',chatId)
  ]);
  return chatBackup(chatId,{meta,messages,notes,albums,polls});
 };
 const listCommunities=async()=>{
  const all=(await item('communityDirectory'))||{};
  return asRows(all).filter(x=>x.active===true).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,100);
 };
 const createCommunity=async(name,description)=>{
  const title=String(name||'').trim(),about=String(description||'').trim();
  if(title.length<3||title.length>60||about.length>240)throw Error('Community needs a 3–60 character name and up to 240 characters of description.');
  const id='community_'+push(at('chats')).key,now=Date.now(),me=own();
  await set(at('chats',id),{kind:'community',title,description:about,createdBy:me,createdAt:now,updatedAt:now});
  await set(at('communityDirectory',id),{chatId:id,title,description:about,createdBy:me,createdAt:now,active:true});
  await set(at('members',id,me),true);
  await set(at('userChats',me,id),{chatId:id,kind:'community',title,lastText:'Community created',updatedAt:now});
  return {chatId:id,title};
 };
 const joinCommunity=async chatId=>{
  const record=await item('communityDirectory',chatId),me=own();
  if(!record?.active||record.chatId!==chatId)throw Error('This community is not available.');
  if(await item('members',chatId,me))return {chatId};
  await set(at('members',chatId,me),true);
  await set(at('userChats',me,chatId),{
   chatId,kind:'community',title:record.title,lastText:'Joined the community',updatedAt:Date.now()
  });
  return {chatId};
 };
 const leaveCommunity=async chatId=>{
  await membersOnly(chatId);
  const me=own();
  const group=await item('chats',chatId);
  if(group?.kind!=='community')throw Error('Not a community.');
  if(group.createdBy===me)throw Error('Community owner cannot leave. Contact support to transfer ownership.');
  await update(ref(db),{['members/'+chatId+'/'+me]:null,['userChats/'+me+'/'+chatId]:null});
  return {ok:true};
 };
 return {listNotes,addNote,deleteNote,listPolls,createPoll,votePoll,
  listAlbums,createAlbum,addToAlbum,deleteAlbum,exportChat,memberList,
  listCommunities,createCommunity,joinCommunity,leaveCommunity};
}
