import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {toProfile,toRoom,toMessage,toMs,requestId,mediaAllowed} from '../src/services/firestore-model.js';

test('old Vercel profile fields map to new UI without deleting history',()=>{
 const old={uid:'user_a',username:'alex',description:'Designer',isSetupComplete:true};
 const out=toProfile('user_a',old);
 assert.equal(out.name,'alex');assert.equal(out.username,'alex');assert.equal(out.bio,'Designer');
});
test('original Firestore direct rooms and groups map to new UI',()=>{
 const direct=toRoom('legacy_1',{type:'direct',participants:['owner','friend'],createdAt:{toMillis:()=>900}},'owner');
 assert.equal(direct.kind,'direct');assert.equal(direct.peerUid,'friend');assert.equal(direct.chatId,'legacy_1');
 const group=toRoom('legacy_g',{type:'group',groupName:'Friends',participants:['owner','friend']},'owner');
 assert.equal(group.kind,'group');assert.equal(group.title,'Friends');
});
test('old Firestore messages preserve author, text and timestamp',()=>{
 const m=toMessage('legacy_msg',{senderId:'friend',text:'Hello',timestamp:{toMillis:()=>123456},seenBy:['friend']});
 assert.equal(m.sender,'friend');assert.equal(m.type,'text');assert.equal(m.at,123456);assert.equal(m.text,'Hello');
});
test('new user-to-user request IDs are symmetric',()=>{
 assert.equal(requestId('bob','alice'),requestId('alice','bob'));
 assert.notEqual(requestId('a','bc'),requestId('ab','c'));
});
test('status view privacy, 24-hour expiry and timestamp conversion',()=>{
 const active={owner:'alice',visibleTo:['bob'],expiresAt:10_000};
 assert.equal(mediaAllowed(active,'bob',9999),true);
 assert.equal(mediaAllowed(active,'eve',9999),false);
 assert.equal(mediaAllowed(active,'bob',10001),false);
 assert.equal(toMs({seconds:1,nanoseconds:500000000}),1500);
});
test('legacy Firestore adapter remains archived without being imported by the live app',()=>{
 const src=fs.readFileSync(new URL('../src/services/firebase.js',import.meta.url),'utf8');
 const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.match(main,/services\/realtime\.js/);
 const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
 assert.match(src,/signInWithEmailAndPassword/);assert.match(src,/startVerifiedSignup/);assert.doesNotMatch(src,/createUserWithEmailAndPassword/);
 assert.match(src,/(getFirestore|initializeFirestore)/);assert.doesNotMatch(src,/httpsCallable|initializeAppCheck|getStorage\(/);
 assert.match(rules,/match \/chatRooms\/\{chatId\}/);assert.match(rules,/match \/crodytoStatuses/);
 assert.match(rules,/match \/crodytoInvites/);assert.match(rules,/match \/crodytoMedia/);
 assert.doesNotMatch(rules,/allow read, write: if true/);
});


test('friend-request checks never read other people private block list',()=>{
 const src=fs.readFileSync(new URL('../src/services/firebase.js',import.meta.url),'utf8');
 const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
 assert.doesNotMatch(src,/getDoc\(blockedUser\(target,me\)\)/);
 assert.match(rules,/function neitherBlocked/);
 assert.match(rules,/resource == null \|\| me\(\) == resource\.data\.sender/);
 assert.match(src,/diagnosePermissions:async/);
});
