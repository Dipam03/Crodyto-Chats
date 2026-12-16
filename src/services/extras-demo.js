// Interactive in-memory demo of LINE-style chat extras. No live accounts or Firebase writes.
import {cleanNote,cleanPoll,cleanAlbum,asRows,chatBackup} from '../lib/chat-extras-model.js';
export function createDemoExtras({chats,messages,recipients,notify}){
 const notes={},polls={},albums={},directory={};
 let seq=0;const next=()=>('demo_'+(++seq)+'_'+Date.now());
 const list=(db,id)=>asRows(db[id]);
 const store=(db,id,value)=>{db[id]??={};const key=next();db[id][key]=value;return {id:key,...value}};
 const listNotes=id=>Promise.resolve(list(notes,id));
 const addNote=async(id,title,body)=>store(notes,id,cleanNote(title,body,'me'));
 const deleteNote=async(id,noteId)=>{if(notes[id]?.[noteId]?.author!=='me')throw Error('Only the author may delete this note.');delete notes[id][noteId]};
 const listPolls=id=>Promise.resolve(list(polls,id));
 const createPoll=async(id,question,options)=>store(polls,id,cleanPoll(question,options,'me'));
 const votePoll=async(id,pollId,option)=>{
  const poll=polls[id]?.[pollId];if(!poll?.options?.[option])throw Error('Unknown option.');
  poll.votes??={};if(poll.votes.me===option)delete poll.votes.me;else poll.votes.me=option;
 };
 const listAlbums=id=>Promise.resolve(list(albums,id));
 const createAlbum=async(id,name)=>store(albums,id,cleanAlbum(name,'me'));
 const addToAlbum=async(chatId,albumId,messageId)=>{
  const album=albums[chatId]?.[albumId],image=messages[chatId]?.find(m=>m.id===messageId);
  if(!album||image?.type!=='image'||!image.path)throw Error('Select a shared photo.');
  album.items??={};album.items[messageId]={path:image.path,messageId,addedBy:'me',at:Date.now()};
 };
 const deleteAlbum=async(id,albumId)=>{if(albums[id]?.[albumId]?.createdBy!=='me')throw Error('Only the creator can delete this album.');delete albums[id][albumId]};
 const exportChat=async id=>chatBackup(id,{meta:chats[id],messages:Object.fromEntries((messages[id]||[]).map(m=>[m.id,m])),notes:notes[id],albums:albums[id],polls:polls[id]});
 const listCommunities=async()=>asRows(directory);
 const createCommunity=async(name,description)=>{
  const title=String(name||'').trim();if(title.length<3||title.length>60)throw Error('Name must contain 3–60 characters.');
  const chatId=next(),now=Date.now();
  chats[chatId]={chatId,kind:'community',title,lastText:'Community created',updatedAt:now};
  directory[chatId]={chatId,title,description:String(description||'').slice(0,240),createdBy:'me',createdAt:now,active:true};
  recipients[chatId]=['me'];messages[chatId]=[];notify('inbox');
  return {chatId};
 };
 const joinCommunity=async id=>{
  const d=directory[id];if(!d)throw Error('Community unavailable.');
  chats[id]??={chatId:id,kind:'community',title:d.title,lastText:'Joined community',updatedAt:Date.now()};
  recipients[id]??=['me'];notify('inbox');return {chatId:id};
 };
 const leaveCommunity=async id=>{if(directory[id]?.createdBy==='me')throw Error('Owner cannot leave.');delete chats[id];notify('inbox')};
 return {listNotes,addNote,deleteNote,listPolls,createPoll,votePoll,listAlbums,createAlbum,addToAlbum,deleteAlbum,
  exportChat,listCommunities,createCommunity,joinCommunity,leaveCommunity};
}
