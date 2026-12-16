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
 await assertSucceeds(alice.ref('blocked/alice/bob').set(Date.now()));
 await assertFails(bob.ref('stories/alice/private1').once('value'));
 await assertFails(bob.ref('statusFeeds/bob/alice').once('value'));
 await assertSucceeds(alice.ref('blocked/alice/bob').remove());
 await assertSucceeds(bob.ref('stories/alice/private1').once('value'));
 await assertFails(bob.ref('profiles/alice').update({name:'Hacked'}));
 await assertFails(anon.ref('usernames/newhandle').set('eve'));
 await assertFails(alice.ref('otp/secret').once('value'));
 assert(true);
 console.log('PASS Realtime Database emulator: chats, receipts, privacy, blocked user, no impersonation');
}finally{await env.cleanup()}
