// Run only with the local Realtime Database emulator. Never targets production.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';

const env=await initializeTestEnvironment({
 projectId:'demo-crodyto',
 database:{host:'127.0.0.1',port:9000,rules:readFileSync(new URL('../database.rules.json',import.meta.url),'utf8')}
});
try{
 await env.withSecurityRulesDisabled(async context=>{
  await context.database().ref('/').set({
   profiles:{
    alice:{uid:'alice',name:'Alice',username:'alice',createdAt:1},
    bob:{uid:'bob',name:'Bob',username:'bob',createdAt:1},
    eve:{uid:'eve',name:'Eve',username:'eve',createdAt:1}
   },
   usernames:{alice:'alice',bob:'bob',eve:'eve'},
   requests:{alice:{bob:{uid:'bob',name:'Bob',username:'bob',at:Date.now()}}},
   chats:{direct1:{kind:'direct',createdBy:'alice',createdAt:Date.now(),updatedAt:Date.now()}},
   members:{direct1:{alice:true,bob:true}},
   friends:{alice:{bob:{chatId:'direct1',since:Date.now()}},bob:{alice:{chatId:'direct1',since:Date.now()}}},
   userChats:{alice:{direct1:{chatId:'direct1',kind:'direct',peerUid:'bob',updatedAt:Date.now()}},bob:{direct1:{chatId:'direct1',kind:'direct',peerUid:'alice',updatedAt:Date.now()}}},
   stories:{alice:{private1:{owner:'alice',type:'text',text:'Hello Bob',at:Date.now(),expiresAt:Date.now()+86400000,visibleTo:{bob:true}}}},
   statusFeeds:{bob:{alice:{private1:{owner:'alice',type:'text',text:'Hello Bob',at:Date.now(),expiresAt:Date.now()+86400000,visibleTo:{bob:true}}}}}
  });
 });
 const alice=env.authenticatedContext('alice').database();
 const bob=env.authenticatedContext('bob').database();
 const eve=env.authenticatedContext('eve').database();
 const anon=env.unauthenticatedContext().database();
 await assertSucceeds(alice.ref('profiles/alice').once('value'));
 await assertFails(anon.ref('profiles/alice').once('value'));
 await assertFails(eve.ref('friends/alice').once('value'));
 await assertSucceeds(bob.ref('friends/bob').once('value'));
 await assertFails(eve.ref('messages/direct1').once('value'));
 await assertSucceeds(alice.ref('messages/direct1/msg1').set({sender:'alice',type:'text',text:'hello',at:Date.now()}));
 await assertSucceeds(bob.ref('messages/direct1').once('value'));
 // A single authorized multi-location write delivers the message together
 // with both participants' inbox previews or fails as one unit.
 const atomicAt=Date.now();
 await assertSucceeds(alice.ref().update({
  'messages/direct1/atomic':{sender:'alice',type:'text',text:'Atomic delivery',at:atomicAt},
  'chats/direct1/updatedAt':atomicAt,
  'userChats/alice/direct1/lastText':'Atomic delivery',
  'userChats/alice/direct1/lastSender':'alice',
  'userChats/alice/direct1/updatedAt':atomicAt,
  'userChats/bob/direct1/lastText':'Atomic delivery',
  'userChats/bob/direct1/lastSender':'alice',
  'userChats/bob/direct1/updatedAt':atomicAt
 }));
 const atomicDeliverySnap=await assertSucceeds(bob.ref('messages/direct1/atomic').once('value'));
 assert.equal(atomicDeliverySnap.val().text,'Atomic delivery');
 const atomicInboxSnap=await assertSucceeds(bob.ref('userChats/bob/direct1').once('value'));
 assert.equal(atomicInboxSnap.val().lastText,'Atomic delivery');

 await assertFails(eve.ref('messages/direct1/evil').set({sender:'eve',type:'text',text:'bad',at:Date.now()}));
 await assertFails(bob.ref('messages/direct1/fake').set({sender:'alice',type:'text',text:'impersonated',at:Date.now()}));
 await assertSucceeds(bob.ref('readReceipts/direct1/bob').set(Date.now()));
 await assertFails(bob.ref('readReceipts/direct1/alice').set(Date.now()));
 await assertSucceeds(bob.ref('typing/direct1/bob').set(Date.now()));
 await assertFails(eve.ref('typing/direct1/eve').set(Date.now()));
 await assertSucceeds(bob.ref('stories/alice/private1').once('value'));
 await assertFails(eve.ref('stories/alice/private1').once('value'));
 await assertSucceeds(bob.ref('statusFeeds/bob/alice').once('value'));
 await assertFails(eve.ref('statusFeeds/bob/alice').once('value'));
 await assertSucceeds(bob.ref('statusLikes/alice/private1/bob').set({uid:'bob',at:Date.now()}));
 await assertFails(eve.ref('statusLikes/alice/private1/eve').set({uid:'eve',at:Date.now()}));
 await assertSucceeds(bob.ref('statusComments/alice/private1/c1').set({author:'bob',text:'Nice',at:Date.now()}));
 await assertFails(eve.ref('statusComments/alice/private1/c2').set({author:'eve',text:'spy',at:Date.now()}));
 await assertSucceeds(bob.ref('statusViews/alice/private1/bob').set(Date.now()));
 await assertFails(eve.ref('statusViews/alice/private1/eve').set(Date.now()));
 await assertSucceeds(alice.ref('statusPrivacy/alice').set({audience:'friends',closeFriends:[],selectedFriends:[]}));
 const status2At=Date.now();
 const status2={owner:'alice',type:'text',text:'Fresh status',at:status2At,expiresAt:status2At+86400000,visibleTo:{bob:true}};
 await assertSucceeds(alice.ref('stories/alice/status2').set(status2));
 await assertSucceeds(alice.ref('statusFeeds/bob/alice/status2').set(status2));
 await assertSucceeds(bob.ref('statusFeeds/bob/alice/status2').once('value'));
 await assertFails(eve.ref('statusFeeds/bob/alice/status2').once('value'));
 await assertSucceeds(alice.ref('blocked/alice/bob').set(Date.now()));
 await assertFails(bob.ref('stories/alice/private1').once('value'));
 await assertFails(bob.ref('statusFeeds/bob/alice').once('value'));
 await assertFails(bob.ref('statusLikes/alice/private1/bob').set({uid:'bob',at:Date.now()}));
 await assertSucceeds(alice.ref('blocked/alice/bob').remove());
 await assertSucceeds(bob.ref('stories/alice/private1').once('value'));
 await assertFails(bob.ref('profiles/alice').update({name:'Hacked'}));
 await assertFails(anon.ref('usernames/newhandle').set('eve'));
 // Authenticated users cannot forge discovery links to strangers.
 await assertSucceeds(alice.ref('profiles/alice/discoverable').set(true));
 await assertSucceeds(alice.ref('profiles/alice/publicConnections/bob').set(true));
 await assertFails(alice.ref('profiles/alice/publicConnections/eve').set(true));
 await assertFails(alice.ref('profiles/alice/publicConnections/bob').set(false));
 await assertFails(alice.ref('profiles/alice/publicConnections').set('fake public connection list'));
 await assertFails(bob.ref('profiles/alice/publicConnections/eve').set(true));
 await assertFails(alice.ref('profiles/alice/discoverable').set('true'));
 await assertSucceeds(alice.ref('profiles/alice/publicConnections/bob').remove());
 // Status reactions are private to the owner and the individual liker.
 await assertSucceeds(alice.ref('statusLikes/alice').once('value'));
 await assertSucceeds(alice.ref('statusComments/alice').once('value'));
 await assertSucceeds(bob.ref('statusLikes/alice/private1/bob').once('value'));
 await assertFails(bob.ref('statusLikes/alice/private1').once('value'));
 await assertFails(bob.ref('statusComments/alice/private1').once('value'));
 await assertSucceeds(bob.ref('statusComments/alice/private1/c1').once('value'));
 await assertFails(eve.ref('statusComments/alice/private1/c1').once('value'));
 await assertFails(eve.ref('statusLikes/alice').once('value'));

 // Atomic status reply: it appears as a private chat message AND in the
 // owner's comment activity, with the same event ID and valid status link.
 const replyTime=Date.now();
 const replyText='Lovely status, Alice';
 const reply={owner:'alice',statusId:'private1',preview:'Hello Bob'};
 await assertSucceeds(bob.ref().update({
  'statusComments/alice/private1/reply1':{author:'bob',text:replyText,at:replyTime,chatId:'direct1',messageId:'reply1'},
  'messages/direct1/reply1':{sender:'bob',type:'text',text:replyText,at:replyTime,statusReply:reply},
  'chats/direct1/updatedAt':replyTime,
  'userChats/alice/direct1/updatedAt':replyTime,
  'userChats/alice/direct1/lastSender':'bob',
  'userChats/alice/direct1/lastText':'↪ Status reply: '+replyText,
  'userChats/bob/direct1/updatedAt':replyTime,
  'userChats/bob/direct1/lastSender':'bob',
  'userChats/bob/direct1/lastText':'↪ Status reply: '+replyText
 }));
 const delivered=await assertSucceeds(alice.ref('messages/direct1/reply1').once('value'));
 assert.equal(delivered.val().statusReply.statusId,'private1');
 const activity=await assertSucceeds(alice.ref('statusComments/alice/private1/reply1').once('value'));
 assert.equal(activity.val().messageId,'reply1');
 await assertFails(eve.ref('messages/direct1/reply1').once('value'));
 await assertFails(bob.ref('messages/direct1/fakeReply').set({
  sender:'bob',type:'text',text:'Forged',at:Date.now(),
  statusReply:{owner:'alice',statusId:'nonexistent',preview:'Fake'}
 }));

 // A new account with no friends and unset privacy can post a private status.
 const emptyPrivacy=await assertSucceeds(eve.ref('statusPrivacy/eve').once('value'));
 assert.equal(emptyPrivacy.exists(),false);
 await assertSucceeds(eve.ref('crodytoMedia/eve-photo').set({
  owner:'eve',purpose:'status',statusId:'private-photo',mime:'image/png',size:3,at:Date.now(),
  allowedTo:{eve:true},data:'AAAA'
 }));
 const privatePhoto={owner:'eve',type:'image',path:'eve-photo',mime:'image/png',
  text:'My private status',visibleTo:{eve:true},audience:'friends',
  allowReshare:false,at:Date.now(),expiresAt:Date.now()+86400000};
 await assertSucceeds(eve.ref('stories/eve/private-photo').set(privatePhoto));
 await assertSucceeds(eve.ref('stories/eve/private-photo').once('value'));
 await assertFails(bob.ref('stories/eve/private-photo').once('value'));
 await assertFails(bob.ref('crodytoMedia/eve-photo').once('value'));
 await assertFails(alice.ref('otp/secret').once('value'));

 // End-to-end rules for signup, friend acceptance, membership, calls, media and groups.
 const unverified=env.authenticatedContext('unverified').database();
 await assertFails(unverified.ref('usernames/unverified').set('unverified'));
 const charlie=env.authenticatedContext('charlie',{email_verified:true}).database();
 await assertSucceeds(charlie.ref('usernames/temporarycharlie').set('charlie'));
 await assertSucceeds(charlie.ref('usernames/temporarycharlie').remove());
 await assertSucceeds(charlie.ref('usernames/charlie').set('charlie'));
 await assertSucceeds(charlie.ref('profiles/charlie').set({uid:'charlie',name:'Charlie',username:'charlie',createdAt:Date.now()}));
 await assertFails(charlie.ref('usernames/charlie').remove());
 await assertFails(charlie.ref('usernames/anothercharlie').set('charlie'));
 await assertFails(eve.ref('usernames/charlie').set('eve'));
 await assertFails(charlie.ref('profiles/alice').update({name:'Hacked'}));
 // Sender can withdraw only their own request; can send again after withdrawal.
 const outgoingPayload={uid:'charlie',name:'Charlie',username:'charlie',at:Date.now()};
 await assertSucceeds(charlie.ref('requests/bob/charlie').set(outgoingPayload));
 await assertSucceeds(charlie.ref('requests/bob/charlie').once('value'));
 await assertFails(eve.ref('requests/bob/charlie').once('value'));
 await assertFails(eve.ref('requests/bob/charlie').remove());
 await assertSucceeds(charlie.ref('requests/bob/charlie').remove());
 const withdrawn=await assertSucceeds(bob.ref('requests/bob/charlie').once('value'));
 assert.equal(withdrawn.exists(),false,'withdrawn request is removed from recipient inbox');
 await assertSucceeds(charlie.ref('requests/bob/charlie').set({...outgoingPayload,at:Date.now()}));
 await assertFails(charlie.ref('requests/bob/charlie').set({...outgoingPayload,at:Date.now()}));
 await assertSucceeds(charlie.ref('requests/bob/charlie').remove());
 // Complete send → withdraw → send again → recipient accepts → both can message.
 const acceptChat='dm_3xbob_7xcharlie',created=Date.now();
 await assertSucceeds(charlie.ref('requests/bob/charlie').set({...outgoingPayload,at:created}));
 await assertSucceeds(bob.ref('chats/'+acceptChat).set({kind:'direct',createdBy:'bob',title:'',createdAt:created,updatedAt:created}));
 await assertSucceeds(bob.ref().update({
  ['members/'+acceptChat+'/bob']:true,['members/'+acceptChat+'/charlie']:true
 }));
 await assertFails(eve.ref('friends/bob/charlie').set({chatId:acceptChat,since:created}));
 await assertSucceeds(bob.ref().update({
  ['friends/bob/charlie']:{chatId:acceptChat,since:created},
  ['friends/charlie/bob']:{chatId:acceptChat,since:created},
  ['userChats/bob/'+acceptChat]:{chatId:acceptChat,kind:'direct',peerUid:'charlie',updatedAt:created},
  ['userChats/charlie/'+acceptChat]:{chatId:acceptChat,kind:'direct',peerUid:'bob',updatedAt:created},
  ['requests/bob/charlie']:null
 }));
 const saved=await assertSucceeds(charlie.ref('friends/charlie/bob').once('value'));
 assert.equal(saved.val().chatId,acceptChat);
 const requestGone=await assertSucceeds(charlie.ref('requests/bob/charlie').once('value'));
 assert.equal(requestGone.exists(),false);
 await assertSucceeds(bob.ref('messages/'+acceptChat+'/thanks').set({sender:'bob',type:'text',text:'Accepted',at:Date.now()}));
 await assertSucceeds(charlie.ref('messages/'+acceptChat+'/thanks').once('value'));

 await assertSucceeds(charlie.ref('requests/alice/charlie').set({uid:'charlie',name:'Charlie',username:'charlie',at:Date.now()}));
 // A sender can check only their own outgoing request, never enumerate someone else's inbox.
 await assertSucceeds(charlie.ref('requests/alice/charlie').once('value'));
 await assertFails(eve.ref('requests/alice/charlie').once('value'));
 await assertFails(charlie.ref('requests/alice').once('value'));

 await assertSucceeds(alice.ref('chats/direct2').set({kind:'direct',createdBy:'alice',createdAt:Date.now(),updatedAt:Date.now()}));
 await assertSucceeds(alice.ref('members/direct2/alice').set(true));
 await assertSucceeds(alice.ref('members/direct2/charlie').set(true));
 await assertSucceeds(alice.ref('friends/alice/charlie').set({chatId:'direct2',since:Date.now()}));
 await assertSucceeds(alice.ref('friends/charlie/alice').set({chatId:'direct2',since:Date.now()}));
 await assertSucceeds(alice.ref('userChats/alice/direct2').set({chatId:'direct2',kind:'direct',peerUid:'charlie',updatedAt:Date.now()}));
 await assertSucceeds(alice.ref('userChats/charlie/direct2').set({chatId:'direct2',kind:'direct',peerUid:'alice',updatedAt:Date.now()}));
 await assertSucceeds(alice.ref('requests/alice/charlie').remove());
 await assertSucceeds(charlie.ref('messages/direct2/m1').set({sender:'charlie',type:'text',text:'hi',at:Date.now()}));
 await assertSucceeds(alice.ref('messages/direct2/m1').once('value'));
 await assertFails(eve.ref('messages/direct2/m2').set({sender:'eve',type:'text',text:'spy',at:Date.now()}));
 await assertSucceeds(alice.ref('chats/group1').set({kind:'group',title:'Friends',createdBy:'alice',createdAt:Date.now(),updatedAt:Date.now()}));
 await assertSucceeds(alice.ref('members/group1/alice').set(true));
 await assertSucceeds(alice.ref('members/group1/bob').set(true));
 await assertSucceeds(alice.ref('members/group1/charlie').set(true));
 await assertFails(eve.ref('members/group1/eve').set(true));
 await assertSucceeds(charlie.ref('chats/memo_charlie').set({kind:'memo',title:'Keep Memo',createdBy:'charlie',createdAt:Date.now(),updatedAt:Date.now()}));
 await assertFails(eve.ref('chats/memo_eve').set({kind:'memo',title:'Keep Memo',createdBy:'charlie',createdAt:Date.now(),updatedAt:Date.now()}));
 await assertSucceeds(charlie.ref('members/memo_charlie/charlie').set(true));
 await assertSucceeds(charlie.ref('userChats/charlie/memo_charlie').set({chatId:'memo_charlie',kind:'memo',title:'Keep Memo',updatedAt:Date.now()}));
 await assertSucceeds(charlie.ref('messages/memo_charlie/sticker1').set({sender:'charlie',type:'sticker',text:'🐻',at:Date.now()}));
 await assertFails(eve.ref('messages/memo_charlie/sticker2').set({sender:'eve',type:'sticker',text:'🐻',at:Date.now()}));
 await assertFails(charlie.ref('messages/memo_charlie/invalid-sticker').set({sender:'charlie',type:'sticker',text:'A'.repeat(40),at:Date.now()}));

 await assertSucceeds(alice.ref('userChats/charlie/group1').set({chatId:'group1',kind:'group',title:'Friends',updatedAt:Date.now()}));
 await assertSucceeds(alice.ref('crodytoMedia/photo1').set({owner:'alice',purpose:'chat',chatId:'direct1',mime:'image/png',size:3,data:'AAAA',at:Date.now()}));
 await assertSucceeds(bob.ref('crodytoMedia/photo1').once('value'));
 await assertFails(eve.ref('crodytoMedia/photo1').once('value'));
 const call={chatId:'direct2',caller:'charlie',callee:'alice',type:'audio',status:'ringing',offer:'test-sdp',at:Date.now(),expiresAt:Date.now()+80000};
 await assertSucceeds(charlie.ref('calls/direct2/call1').set(call));
 await assertFails(charlie.ref('calls/direct2/fake-call').set({
  ...call,type:'fake-call',at:Date.now(),expiresAt:Date.now()+90000
 }));
 await assertFails(charlie.ref('userCalls/alice/spoof-alert').set({
  chatId:'direct2',callId:'spoof-alert',caller:'charlie',callee:'alice',
  type:'audio',status:'ringing',expiresAt:Date.now()+90000
 }));
 await assertSucceeds(charlie.ref('userCalls/alice/call1').set({chatId:'direct2',callId:'call1',caller:'charlie',callee:'alice',type:'audio',status:'ringing',expiresAt:call.expiresAt}));
 await assertSucceeds(alice.ref('calls/direct2/call1/deliveredAt').set(Date.now()));
 await assertSucceeds(alice.ref('calls/direct2/call1').update({answer:'test-answer',status:'answered'}));
 await assertSucceeds(charlie.ref('calls/direct2/call1').update({status:'ended',endReason:'ended',endedAt:Date.now()}));
 await assertSucceeds(charlie.ref('userCalls/alice/call1').remove());


 // New chat productivity features: notes, polls, albums with per-member authorization.
 const note={title:'Release checklist',body:'Test login and messages',author:'alice',createdAt:Date.now()};
 await assertSucceeds(alice.ref('chatNotes/direct1/note1').set(note));
 await assertSucceeds(bob.ref('chatNotes/direct1').once('value'));
 await assertFails(eve.ref('chatNotes/direct1').once('value'));
 await assertFails(bob.ref('chatNotes/direct1/note1').remove());
 await assertSucceeds(alice.ref('chatNotes/direct1/note1').remove());
 const poll={question:'Where should we meet?',options:{o0:'Park',o1:'Cafe'},createdBy:'alice',createdAt:Date.now()};
 await assertSucceeds(alice.ref('chatPolls/direct1/p1').set(poll));
 await assertSucceeds(bob.ref('chatPolls/direct1/p1/votes/bob').set('o0'));
 await assertSucceeds(bob.ref('chatPolls/direct1/p1/votes/bob').set('o1'));
 await assertFails(bob.ref('chatPolls/direct1/p1/votes/alice').set('o1'));
 await assertFails(eve.ref('chatPolls/direct1/p1').once('value'));
 await assertFails(bob.ref('chatPolls/direct1/p1/votes/bob').set('fake'));
 await assertFails(bob.ref('chatPolls/direct1/p2').set({...poll,createdBy:'alice'}));
 const album={name:'Holiday photos',createdBy:'alice',createdAt:Date.now()};
 await assertSucceeds(alice.ref('chatAlbums/direct1/a1').set(album));
 await assertFails(eve.ref('chatAlbums/direct1').once('value'));
 await assertSucceeds(alice.ref('messages/direct1/img1').set({sender:'alice',type:'image',text:'',path:'photo1',mime:'image/png',at:Date.now()}));
 await assertSucceeds(bob.ref('chatAlbums/direct1/a1/items/img1').set({path:'photo1',messageId:'img1',addedBy:'bob',at:Date.now()}));
 await assertFails(eve.ref('chatAlbums/direct1/a1/items/img1').remove());
 await assertFails(bob.ref('chatAlbums/direct1/a1/items/forged').set({path:'other',messageId:'forged',addedBy:'bob',at:Date.now()}));
 // Public directory is authenticated; strangers must join before seeing messages.
 const now3=Date.now(),communityId='community_test';
 await assertSucceeds(alice.ref('chats/'+communityId).set({kind:'community',title:'Design Circle',description:'Web and design',createdBy:'alice',createdAt:now3,updatedAt:now3}));
 await assertSucceeds(alice.ref('communityDirectory/'+communityId).set({chatId:communityId,title:'Design Circle',description:'Web and design',createdBy:'alice',createdAt:now3,active:true}));
 await assertSucceeds(charlie.ref('communityDirectory').once('value'));
 await assertFails(anon.ref('communityDirectory').once('value'));
 await assertFails(charlie.ref('messages/'+communityId).once('value'));
 await assertFails(charlie.ref('members/'+communityId+'/alice').set(true));
 await assertSucceeds(charlie.ref('members/'+communityId+'/charlie').set(true));
 await assertSucceeds(charlie.ref('userChats/charlie/'+communityId).set({chatId:communityId,kind:'community',title:'Design Circle',updatedAt:Date.now()}));
 await assertSucceeds(charlie.ref('messages/'+communityId+'/hello').set({sender:'charlie',type:'text',text:'Hi designers',at:Date.now()}));
 await assertFails(anon.ref('communityDirectory/evil').set({chatId:'evil',createdBy:'eve'}));


 // Real client acceptance sequence, including the multi-location friendship transaction.
 // The accepting user has a request but is not yet a chat member.
 const dmId='dm_7xcharlie3xeve',acceptNow=Date.now();
 await assertSucceeds(eve.ref('requests/charlie/eve').set({uid:'eve',name:'Eve',username:'eve',at:acceptNow}));
 await assertFails(charlie.ref('chats/'+dmId).once('value'));
 await assertSucceeds(charlie.ref('userChats/charlie/'+dmId).once('value'));
 await assertSucceeds(charlie.ref('chats/'+dmId).set({kind:'direct',createdBy:'charlie',title:'',createdAt:acceptNow,updatedAt:acceptNow}));
 await assertSucceeds(charlie.ref().update({
  ['members/'+dmId+'/charlie']:true,['members/'+dmId+'/eve']:true
 }));
 await assertSucceeds(charlie.ref().update({
  ['friends/charlie/eve']:{chatId:dmId,since:acceptNow},
  ['friends/eve/charlie']:{chatId:dmId,since:acceptNow},
  ['userChats/charlie/'+dmId]:{chatId:dmId,kind:'direct',peerUid:'eve',title:'Eve',lastText:'Say hello',updatedAt:acceptNow},
  ['userChats/eve/'+dmId]:{chatId:dmId,kind:'direct',peerUid:'charlie',title:'Charlie',lastText:'Say hello',updatedAt:acceptNow},
  ['requests/charlie/eve']:null
 }));
 await assertSucceeds(charlie.ref('messages/'+dmId+'/m1').set({sender:'charlie',type:'text',text:'Request accepted',at:Date.now()}));
 await assertSucceeds(eve.ref('messages/'+dmId+'/m1').once('value'));

 // After atomic acceptance, only the correct participants have a chat.
 await assertSucceeds(eve.ref('friends/eve/charlie').once('value'));
 await assertFails(bob.ref('friends/eve/charlie').once('value'));
 const cleared=await assertSucceeds(charlie.ref('requests/charlie/eve').once('value'));
 assert.equal(cleared.exists(),false,'Pending request must be cleared after acceptance.');
 // Community title edits must be owner-only (no anonymous or unrelated user writes).
 await assertFails(eve.ref('chats/'+communityId+'/title').set('Hijacked'));
 await assertSucceeds(alice.ref('chats/'+communityId+'/title').set('Design Circle Updated'));

 // Legacy interrupted acceptance: the recipient has already created the DM,
 // one friend edge was written and the incoming request was removed.
 // Recovery must restore only the matching reciprocal edge, never arbitrary friends.
 const recoveryChat='dm_recovered',recoveryTime=Date.now();
 await env.withSecurityRulesDisabled(async ctx=>{
  await ctx.database().ref().update({
   'profiles/mira':{uid:'mira',name:'Mira',username:'mira'},
   'profiles/noah':{uid:'noah',name:'Noah',username:'noah'},
   ['chats/'+recoveryChat]:{kind:'direct',createdBy:'mira',createdAt:recoveryTime,updatedAt:recoveryTime},
   ['members/'+recoveryChat]:{mira:true,noah:true},
   'friends/mira/noah':{chatId:recoveryChat,since:recoveryTime},
   ['userChats/mira/'+recoveryChat]:{chatId:recoveryChat,kind:'direct',peerUid:'noah',updatedAt:recoveryTime},
   'requests/mira/noah':null
  });
 });
 const mira=env.authenticatedContext('mira').database();
 const noah=env.authenticatedContext('noah').database();
 await assertFails(eve.ref('friends/noah/mira').set({chatId:recoveryChat,since:recoveryTime}));
 await assertFails(mira.ref('friends/noah/mira').set({chatId:'direct1',since:recoveryTime}));
 await assertSucceeds(mira.ref('friends/noah/mira').set({chatId:recoveryChat,since:recoveryTime}));
 await assertSucceeds(mira.ref('userChats/noah/'+recoveryChat).set({
  chatId:recoveryChat,kind:'direct',peerUid:'mira',title:'Mira',updatedAt:recoveryTime
 }));
 const repaired=await assertSucceeds(noah.ref('friends/noah/mira').once('value'));
 assert.equal(repaired.val().chatId,recoveryChat,'Interrupted acceptance can repair reciprocal friend link.');
 await assertFails(eve.ref('friends/eve/noah').set({chatId:recoveryChat,since:recoveryTime}));
 await assertSucceeds(noah.ref('messages/'+recoveryChat+'/recovered').set({
  sender:'noah',type:'text',text:'Finally connected',at:Date.now()
 }));
 await assertSucceeds(mira.ref('messages/'+recoveryChat+'/recovered').once('value'));

 // Another real-world failure: a prior attempt from the sender reserved the
 // deterministic DM ID. The recipient cannot overwrite or read that chat,
 // but may accept using a new ID without touching the stale private record.
 const occupied='dm_4xlena_4xomar',replacement='dm_4xlena_4xomar_recovered';
 const recoveryAt=Date.now();
 await env.withSecurityRulesDisabled(async ctx=>{
  await ctx.database().ref().update({
   'profiles/lena':{uid:'lena',name:'Lena',username:'lena'},
   'profiles/omar':{uid:'omar',name:'Omar',username:'omar'},
   ['chats/'+occupied]:{kind:'direct',createdBy:'omar',createdAt:recoveryAt,updatedAt:recoveryAt},
   ['members/'+occupied+'/omar']:true,
   'requests/lena/omar':{uid:'omar',name:'Omar',username:'omar',at:recoveryAt}
  });
 });
 const lena=env.authenticatedContext('lena').database();
 const omar=env.authenticatedContext('omar').database();
 await assertFails(lena.ref('chats/'+occupied).set({
  kind:'direct',createdBy:'lena',createdAt:recoveryAt,updatedAt:recoveryAt
 }));
 await assertFails(lena.ref('chats/'+occupied).once('value'));
 await assertSucceeds(lena.ref('chats/'+replacement).set({
  kind:'direct',createdBy:'lena',createdAt:recoveryAt,updatedAt:recoveryAt
 }));
 await assertSucceeds(lena.ref().update({
  ['members/'+replacement+'/lena']:true,
  ['members/'+replacement+'/omar']:true
 }));
 await assertSucceeds(lena.ref().update({
  ['friends/lena/omar']:{chatId:replacement,since:recoveryAt},
  ['friends/omar/lena']:{chatId:replacement,since:recoveryAt},
  ['userChats/lena/'+replacement]:{chatId:replacement,kind:'direct',peerUid:'omar',updatedAt:recoveryAt},
  ['userChats/omar/'+replacement]:{chatId:replacement,kind:'direct',peerUid:'lena',updatedAt:recoveryAt},
  ['requests/lena/omar']:null
 }));
 const recoveredFriend=await assertSucceeds(omar.ref('friends/omar/lena').once('value'));
 assert.equal(recoveredFriend.val().chatId,replacement);
 await assertSucceeds(omar.ref('messages/'+replacement+'/hi').set({
  sender:'omar',type:'text',text:'Accepted after recovery',at:Date.now()
 }));
 await assertFails(eve.ref('messages/'+replacement).once('value'));

 // A deleted private status must revoke the attachment, even if someone
 // kept its old RTDB media ID. Legacy unlinked media has a 24-hour cutoff.
 const photoAt=Date.now(),photoId='owner-photo',storyId='photo-status';
 await assertSucceeds(alice.ref('stories/alice/'+storyId).set({
  owner:'alice',type:'image',text:'Private photo',path:photoId,
  visibleTo:{alice:true,bob:true},at:photoAt,expiresAt:photoAt+86400000
 }));
 const photoMedia={owner:'alice',purpose:'status',statusId:storyId,
  mime:'image/png',size:3,data:'AAAA',at:photoAt,allowedTo:{alice:true,bob:true}};
 await assertFails(alice.ref('crodytoMedia/unbound-status').set({
  ...photoMedia,statusId:null
 }));
 await assertSucceeds(alice.ref('crodytoMedia/'+photoId).set(photoMedia));
 await assertSucceeds(bob.ref('crodytoMedia/'+photoId).once('value'));
 await assertFails(eve.ref('crodytoMedia/'+photoId).once('value'));
 await assertFails(bob.ref('crodytoMedia/'+photoId).remove());
 await assertSucceeds(alice.ref('stories/alice/'+storyId).remove());
 await assertFails(bob.ref('crodytoMedia/'+photoId).once('value'));
 await assertSucceeds(alice.ref('crodytoMedia/'+photoId).remove());

 assert(true);
 console.log('PASS Realtime Database emulator: chats, receipts, privacy, blocked user, no impersonation');
}finally{await env.cleanup()}
