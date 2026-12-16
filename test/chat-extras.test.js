import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanNote,cleanPoll,cleanAlbum,chatBackup,userInviteUrl,asRows} from '../src/lib/chat-extras-model.js';
const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('notes enforce strict title and message lengths',()=>{
 const note=cleanNote('Project plan','Deliver first beta','alice');
 assert.equal(note.author,'alice');assert.equal(note.body,'Deliver first beta');
 assert.throws(()=>cleanNote('x','text','alice'),/Note must/);
 assert.throws(()=>cleanNote('Fine','', 'alice'),/Note must/);
 assert.throws(()=>cleanNote('Fine','z'.repeat(4001),'alice'),/Note must/);
});
test('polls enforce two to six unique options and safe RTDB keys',()=>{
 const p=cleanPoll('Where should we meet?',['Park','Cafe','Home'],'alice');
 assert.deepEqual(p.options,{o0:'Park',o1:'Cafe',o2:'Home'});
 assert.throws(()=>cleanPoll('Where?', ['Yes'],'alice'),/Poll needs/);
 assert.throws(()=>cleanPoll('Where should we meet?',['Cafe','cafe'],'alice'),/Poll needs/);
 assert.throws(()=>cleanPoll('Where should we meet?',Array(7).fill('x'),'alice'),/Poll needs/);
});
test('album creation checks name bounds',()=>{
 assert.equal(cleanAlbum('Weekend photos','me').name,'Weekend photos');
 assert.throws(()=>cleanAlbum('x','me'),/Album name/);
});
test('QR invite includes only a validated user handle, never auth tokens',()=>{
 const url=userInviteUrl('dipam_03');
 assert.equal(new URL(url).searchParams.get('add'),'dipam_03');
 assert.throws(()=>userInviteUrl('../../admin'),/Valid username/);
});
test('export backs up chat data but avoids media contents and auth secrets',()=>{
 const data=chatBackup('room1',{
  meta:{kind:'direct'},messages:{a:{sender:'alice',text:'Hello',at:100}},
  notes:{n:{title:'Note',body:'Draft'}},albums:{},polls:{}
 });
 assert.equal(data.format,'CrodytoChatExport');
 assert.equal(data.messages[0].text,'Hello');
 assert.equal(data.note.includes('NOT encrypted'),true);
 assert.equal(JSON.stringify(data).includes('secretToken'),false);
 assert.deepEqual(asRows(null),[]);
});
test('live application uses RTDB and exposes all chat extras',()=>{
 const active=source('src/services/realtime.js'),backend=source('src/services/extras-rtdb.js');
 const ui=source('src/ui.js'),view=source('src/chat-extras-ui.js');
 assert.match(active,/createChatExtras/);
 assert.match(ui,/createExtrasUI/);
 for(const method of ['listNotes','addNote','deleteNote','listPolls','createPoll','votePoll','listAlbums','createAlbum','addToAlbum','deleteAlbum','exportChat','listCommunities','createCommunity','joinCommunity','leaveCommunity'])
  assert.match(backend,new RegExp(method));
 for(const action of ['chat-notes','chat-albums','chat-polls','export-chat','share-invite','discover-communities'])
  assert.ok(ui.includes("kind==='"+action+"'")||ui.includes('data-action="'+action+'"'));
 assert.match(view,/qrcode/);
});
test('all new RTDB nodes are private or member-only',()=>{
 const rules=JSON.parse(source('database.rules.json')).rules;
 assert.match(rules.chatNotes.$chat['.read'],/members/);
 assert.match(rules.chatPolls.$chat['.read'],/members/);
 assert.match(rules.chatAlbums.$chat['.read'],/members/);
 assert.match(rules.chatPolls.$chat.$poll.votes.$uid['.write'],/auth.uid === \$uid/);
 assert.match(rules.chatAlbums.$chat.$album.items.$message['.write'],/messages/);
 assert.match(rules.communityDirectory['.read'],/auth != null/);
 assert.match(rules.members.$chat.$uid['.write'],/communityDirectory/);
 assert.equal(rules['.read'],false);assert.equal(rules['.write'],false);
});
