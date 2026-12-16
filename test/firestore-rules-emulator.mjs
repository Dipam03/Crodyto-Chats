// Integration test against a *local* Firebase Firestore emulator only.
// Invoked by GitHub Actions, never accesses the user's production Firestore data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,getDocs,setDoc,updateDoc,addDoc,collection,query,where,limit,orderBy,serverTimestamp} from 'firebase/firestore';
const projectId='demo-crodyto-spark-test';
const env=await initializeTestEnvironment({projectId,firestore:{rules:fs.readFileSync('firestore.rules','utf8')}});
try{
 await env.withSecurityRulesDisabled(async ctx=>{
  const db=ctx.firestore();
  await setDoc(doc(db,'users','alice'),{uid:'alice',username:'alice',name:'Alice'});
  await setDoc(doc(db,'users','bob'),{uid:'bob',username:'bob',name:'Bob'});
  await setDoc(doc(db,'users','eve'),{uid:'eve',username:'eve',name:'Eve'});
  await setDoc(doc(db,'chatRooms','legacyRoom'),{type:'direct',participants:['alice','bob'],createdAt:Date.now(),lastText:''});
  await setDoc(doc(db,'chatRooms','testGroup'),{type:'group',participants:['alice','bob'],createdBy:'alice',groupName:'Team',createdAt:Date.now()});
  await setDoc(doc(db,'crodytoStatuses','alice','items','story'),{owner:'alice',type:'text',text:'For Bob',path:'',visibleTo:['bob'],at:Date.now(),expiresAt:Date.now()+200000});
  await setDoc(doc(db,'crodytoMedia','image1'),{owner:'alice',purpose:'chat',chatId:'legacyRoom',kind:'image',mime:'image/png',data:'abc',size:3,at:Date.now(),allowedTo:[]});
 });
 const alice=env.authenticatedContext('alice').firestore();
 const bob=env.authenticatedContext('bob').firestore();
 const eve=env.authenticatedContext('eve').firestore();
 const anon=env.unauthenticatedContext().firestore();
 const verifiedNew=env.authenticatedContext('newverified',{email_verified:true}).firestore();
 const unverifiedNew=env.authenticatedContext('newunverified',{email_verified:false}).firestore();
 await assertFails(setDoc(doc(unverifiedNew,'users','newunverified'),{uid:'newunverified',username:'unverified',name:'Unverified'}));
 await assertSucceeds(setDoc(doc(verifiedNew,'users','newverified'),{uid:'newverified',username:'verified',name:'Verified'}));
 await assertSucceeds(updateDoc(doc(alice,'users','alice'),{discoverable:true,publicConnections:['bob']}));
 await assertFails(updateDoc(doc(alice,'users','alice'),{publicConnections:Array.from({length:51},(_,i)=>'test-'+i)}));

 await assertSucceeds(getDoc(doc(alice,'users','bob')));
 await assertFails(getDoc(doc(anon,'users','bob')));
 await assertSucceeds(getDoc(doc(bob,'chatRooms','legacyRoom')));
 await assertSucceeds(getDocs(query(collection(alice,'chatRooms'),where('participants','array-contains','alice'),limit(200))));
 await assertFails(getDocs(query(collection(eve,'chatRooms'),where('participants','array-contains','alice'),limit(200))));
 await assertFails(getDoc(doc(eve,'chatRooms','legacyRoom')));
 await assertSucceeds(addDoc(collection(alice,'chatRooms','legacyRoom','messages'),{
  senderId:'alice',text:'Hello Bob!',type:'text',timestamp:new Date()
 }));
 await assertFails(addDoc(collection(eve,'chatRooms','legacyRoom','messages'),{
  senderId:'eve',text:'Eavesdrop',type:'text',timestamp:new Date()
 }));
 await assertSucceeds(getDoc(doc(bob,'crodytoStatuses','alice','items','story')));
 await assertSucceeds(getDocs(query(collection(bob,'crodytoStatuses','alice','items'),where('visibleTo','array-contains','bob'))));
 await assertFails(getDoc(doc(eve,'crodytoStatuses','alice','items','story')));
 await assertSucceeds(getDocs(query(collection(alice,'chatRooms','legacyRoom','messages'),orderBy('timestamp','desc'),limit(120))));
 await assertSucceeds(getDoc(doc(bob,'crodytoMedia','image1')));
 await assertFails(getDoc(doc(eve,'crodytoMedia','image1')));
 // Missing requests must not throw permission-denied: client checks before creating.
 const noRequest=await assertSucceeds(getDoc(doc(alice,'friendRequests','5xalice_3xeve')));
 assert.equal(noRequest.exists(),false);
 // Private block lists remain hidden; rules do the cross-user checks safely.
 await assertSucceeds(setDoc(doc(alice,'blocks','alice','people','eve'),{at:Date.now()}));
 await assertFails(getDoc(doc(eve,'blocks','alice','people','eve')));
 await assertFails(setDoc(doc(eve,'friendRequests','blocked_eve_to_alice'),{
  sender:'eve',receiver:'alice',status:'pending',at:Date.now(),updatedAt:Date.now()
 }));
 await assertSucceeds(setDoc(doc(alice,'friendRequests','5xalice_3xbob'),{
  sender:'alice',receiver:'bob',status:'pending',at:Date.now(),updatedAt:Date.now()
 }));
 await assertFails(updateDoc(doc(eve,'friendRequests','5xalice_3xbob'),{status:'accepted'}));
 await assertSucceeds(updateDoc(doc(bob,'friendRequests','5xalice_3xbob'),{status:'accepted',updatedAt:Date.now()}));
 await assertFails(updateDoc(doc(bob,'chatRooms','testGroup'),{groupName:'Hacked'}));
 await assertSucceeds(updateDoc(doc(alice,'chatRooms','testGroup'),{groupName:'Renamed team'}));
 await assertSucceeds(setDoc(doc(alice,'chatRooms','legacyRoom','calls','testCall'),{
  chatId:'legacyRoom',caller:'alice',callee:'bob',type:'audio',offer:'test SDP',status:'ringing',at:Date.now()
 }));
 // An online device can acknowledge call delivery; the caller cannot fake Ringing.
 await assertFails(updateDoc(doc(alice,'chatRooms','legacyRoom','calls','testCall'),{deliveredAt:serverTimestamp()}));
 await assertFails(updateDoc(doc(eve,'chatRooms','legacyRoom','calls','testCall'),{deliveredAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(doc(bob,'chatRooms','legacyRoom','calls','testCall'),{deliveredAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(doc(bob,'chatRooms','legacyRoom','calls','testCall'),{status:'ended',endReason:'declined',endedAt:Date.now()}));
 await assertSucceeds(setDoc(doc(alice,'chatRooms','legacyRoom','calls','testAnswered'),{
  chatId:'legacyRoom',caller:'alice',callee:'bob',type:'audio',offer:'test SDP',status:'ringing',at:Date.now(),expiresAt:Date.now()+90000
 }));
 await assertFails(updateDoc(doc(alice,'chatRooms','legacyRoom','calls','testAnswered'),{status:'answered',answer:'spoofed SDP'}));
 await assertSucceeds(updateDoc(doc(bob,'chatRooms','legacyRoom','calls','testAnswered'),{status:'answered',answer:'real answer SDP'}));
 await assertFails(updateDoc(doc(bob,'chatRooms','legacyRoom','calls','testAnswered'),{status:'ended',endReason:'busy',endedAt:Date.now()}));
 await assertSucceeds(updateDoc(doc(alice,'chatRooms','legacyRoom','calls','testAnswered'),{status:'ended',endReason:'ended',endedAt:Date.now()}));
 await assertFails(setDoc(doc(alice,'chatRooms','legacyRoom','calls','testFakedDelivery'),{
  chatId:'legacyRoom',caller:'alice',callee:'bob',type:'audio',offer:'test SDP',status:'ringing',at:Date.now(),deliveredAt:serverTimestamp()
 }));
 await assertFails(setDoc(doc(eve,'chatRooms','legacyRoom','calls','bad'),{
  chatId:'legacyRoom',caller:'eve',callee:'bob',type:'audio',offer:'test',status:'ringing',at:Date.now()
 }));
 // Private Close Friends and custom audiences cannot be read from other profiles.
 await assertSucceeds(setDoc(doc(alice,'crodytoPrivacy','alice'),{
  audience:'close',closeFriends:['bob'],selectedFriends:['bob']
 }));
 await assertFails(getDoc(doc(bob,'crodytoPrivacy','alice')));
 await assertSucceeds(getDoc(doc(alice,'crodytoPrivacy','alice')));
 await assertFails(setDoc(doc(bob,'crodytoPrivacy','alice'),{
  audience:'friends',closeFriends:['eve'],selectedFriends:[]
 }));
 // Only the intended status audience can read or interact.
 await assertSucceeds(setDoc(doc(alice,'crodytoStatuses','alice','items','closeStory'),{
  owner:'alice',type:'text',text:'Close friends only',path:'',visibleTo:['bob'],
  audience:'close',allowReshare:false,at:Date.now(),expiresAt:Date.now()+500000
 }));
 await assertSucceeds(getDoc(doc(bob,'crodytoStatuses','alice','items','closeStory')));
 await assertFails(getDoc(doc(eve,'crodytoStatuses','alice','items','closeStory')));
 await assertSucceeds(setDoc(doc(bob,'crodytoStatuses','alice','items','closeStory','likes','bob'),{uid:'bob',at:Date.now()}));
 await assertFails(setDoc(doc(eve,'crodytoStatuses','alice','items','closeStory','likes','eve'),{uid:'eve',at:Date.now()}));
 await assertFails(setDoc(doc(bob,'crodytoStatuses','alice','items','closeStory','likes','eve'),{uid:'eve',at:Date.now()}));
 await assertSucceeds(addDoc(collection(bob,'crodytoStatuses','alice','items','closeStory','comments'),{
  author:'bob',text:'Great status!',at:Date.now()
 }));
 await assertFails(addDoc(collection(eve,'crodytoStatuses','alice','items','closeStory','comments'),{
  author:'eve',text:'I should not see this',at:Date.now()
 }));
 await assertSucceeds(getDocs(collection(bob,'crodytoStatuses','alice','items','closeStory','comments')));
 await assertFails(getDocs(collection(eve,'crodytoStatuses','alice','items','closeStory','comments')));
 await assertFails(setDoc(doc(alice,'crodytoStatuses','alice','items','badCloseShare'),{
  owner:'alice',type:'text',text:'Private',visibleTo:['bob'],audience:'close',allowReshare:true,
  at:Date.now(),expiresAt:Date.now()+500000
 }));
 await assertSucceeds(setDoc(doc(alice,'crodytoStatuses','alice','items','resharable'),{
  owner:'alice',type:'text',text:'For Bob and Eve',path:'',visibleTo:['bob','eve'],
  audience:'friends',allowReshare:true,at:Date.now(),expiresAt:Date.now()+500000
 }));
 // Resharing cannot increase the original status's audience.
 await assertSucceeds(setDoc(doc(bob,'crodytoStatuses','bob','items','safeReshare'),{
  owner:'bob',type:'text',text:'For Bob and Eve',path:'',visibleTo:['eve'],
  audience:'reshared',allowReshare:false,resharedFromOwner:'alice',resharedFromStatus:'resharable',
  at:Date.now(),expiresAt:Date.now()+400000
 }));
 await assertFails(setDoc(doc(bob,'crodytoStatuses','bob','items','unsafeReshare'),{
  owner:'bob',type:'text',text:'For Bob and Eve',path:'',visibleTo:['outsider'],
  audience:'reshared',allowReshare:false,resharedFromOwner:'alice',resharedFromStatus:'resharable',
  at:Date.now(),expiresAt:Date.now()+400000
 }));
 await assertFails(setDoc(doc(bob,'crodytoStatuses','bob','items','privateReshare'),{
  owner:'bob',type:'text',text:'Close friends only',path:'',visibleTo:['eve'],
  audience:'reshared',allowReshare:false,resharedFromOwner:'alice',resharedFromStatus:'closeStory',
  at:Date.now(),expiresAt:Date.now()+400000
 }));
 await assertSucceeds(setDoc(doc(bob,'crodytoStatusViews','alice','seen','story_bob'),{
  viewer:'bob',statusId:'story',at:Date.now()
 }));
 await assertFails(setDoc(doc(eve,'crodytoStatusViews','alice','seen','story_eve'),{
  viewer:'eve',statusId:'story',at:Date.now()
 }));
 console.log('FIRESTORE EMULATOR: Firestore permissions checks passed');
} finally {await env.cleanup();}
