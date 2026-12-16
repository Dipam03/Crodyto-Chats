import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Only three primary navigation destinations remain',()=>{
 const ui=read('src/ui.js');
 assert.equal((ui.match(/navBtn\('phone','calls','Calls'\)/g)||[]).length,2);
 assert.equal((ui.match(/navBtn\('home','chats','Home'\)/g)||[]).length,2);
 assert.equal((ui.match(/navBtn\('status','status','Status'\)/g)||[]).length,2);
 assert.doesNotMatch(ui,/navBtn\('users','friends','Friends'\)/);
 assert.match(ui,/if\(S\.tab==='calls'\)\{drawCallsMain\(\);return;\}/);
});
test('Profile menu contains contacts and requests',()=>{
 const ui=read('src/ui.js');
 assert.match(ui,/My friends/);
 assert.match(ui,/Friend requests/);
 assert.match(ui,/New group/);
 assert.match(ui,/data-action="account-menu"/);
});
test('Calls use existing RTDB call events and chat timeline',()=>{
 const ui=read('src/ui.js'),service=read('src/services/realtime.js');
 assert.match(service,/watchCallHistory:\(chatId,cb\)=>onValue\(at\('calls',chatId\)/);
 assert.match(ui,/function syncCallHistorySubscriptions\(/);
 assert.match(ui,/type:'call-history'/);
 assert.match(ui,/function callHistoryRow\(/);
 assert.match(ui,/callStatus\(m\)/);
});
