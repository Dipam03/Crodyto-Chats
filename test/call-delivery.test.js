import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CALL_NO_ANSWER_MS,callStatusLabel,callEndLabels} from '../src/lib/call-state.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Calling is shown before recipient confirms delivery',()=>{
 assert.equal(callStatusLabel({status:'ringing'}),'Calling…');
 assert.equal(callStatusLabel({status:'ringing',deliveredAt:{seconds:5}}),'Ringing…');
 assert.equal(callStatusLabel({status:'answered'}),'Connected');
});
test('Different outcomes for declined, busy, missed and cancelled calls',()=>{
 for(const [reason,label] of Object.entries(callEndLabels))
  assert.equal(callStatusLabel({status:'ended',endReason:reason}),label);
});
test('Recipient-only ack is the only way caller may display Ringing',()=>{
 const s=read('src/services/firebase.js'),rules=read('firestore.rules'),calling=read('src/calling.js');
 assert.match(s,/acknowledgeCall:async/);
 assert.match(rules,/me\(\) == resource\.data\.callee/);
 assert.match(rules,/deliveredAt == request\.time/);
 assert.match(calling,/if\(currentDirection==='outgoing'&&call\.deliveredAt&&!reportedDelivery\)/);
});
test('Missed calls timeout, and both sides stop on ended status',()=>{
 const s=read('src/calling.js'),ui=read('src/ui.js');
 assert.ok(CALL_NO_ANSWER_MS>=60000&&CALL_NO_ANSWER_MS<90000);
 assert.match(s,/end\('missed'\)/);
 assert.match(s,/call\.status==='ended'/);
 assert.match(ui,/handledInviteIds\.add\(incoming\.callId\)/);
 assert.match(ui,/api\.endCall\(offer\.chatId,offer\.callId,'busy'\)/);
 assert.match(ui,/api\.acknowledgeCall\(offer\.chatId,offer\.callId\)/);
});

test('active call binds to its own Firestore doc rather than newest call',()=>{
 const service=read('src/services/firebase.js'),calling=read('src/calling.js');
 assert.match(service,/watchCall:\(chatId,cb,activeCallId=''/);
 assert.match(service,/activeCallId\s*\?doc\(db,'chatRooms',chatId,'calls',activeCallId\)/);
 assert.match(calling,/\},callId\);/);
 assert.match(calling,/\},incoming\.callId\);/);
});
test('Connected is emitted only by actual WebRTC connectionState',()=>{
 const calling=read('src/calling.js');
 assert.match(calling,/connection==='connected'\)emit\('connected'/);
 assert.doesNotMatch(calling,/setRemoteDescription[^\n]*emit\('connected'/);
 assert.match(calling,/emit\('status',\{status:'Connecting…'\}\)/);
});
