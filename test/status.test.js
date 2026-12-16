import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {MAX_STATUS_MS,validateStatus,liveStatuses}=require('../functions/lib/status.cjs');
const now=Date.now();
test('status: 24-hour expiry and text-only validation',()=>{
 const item=validateStatus({type:'text',text:'Hello friends'},'valid_uid',now);
 assert.equal(item.expiresAt-item.at,MAX_STATUS_MS);
 assert.equal(item.text,'Hello friends');
 assert.throws(()=>validateStatus({type:'text',text:''},'valid_uid',now),/Write a status/);
 assert.throws(()=>validateStatus({type:'text',text:'x'.repeat(551)},'valid_uid',now),/too long/);
});
test('status: rejects malicious paths, executable and over-limit media',()=>{
 const good={type:'image',path:'stories/valid_uid/1234567890abcdef',mime:'image/jpeg',size:1000};
 assert.equal(validateStatus(good,'valid_uid',now).mime,'image/jpeg');
 assert.throws(()=>validateStatus({...good,path:'stories/another_uid/1234567890abcdef'},'valid_uid',now),/location/);
 assert.throws(()=>validateStatus({...good,mime:'image/svg+xml'},'valid_uid',now),/Invalid/);
 assert.throws(()=>validateStatus({...good,size:26*1024*1024},'valid_uid',now),/Invalid/);
});
test('status: expired updates never appear in live list',()=>{
 const result=liveStatuses({a:{at:now-90_000_000,expiresAt:now-1},b:{at:now,expiresAt:now+1000}},now);
 assert.deepEqual(result.map(x=>x.id),['b']);
});
test('status: client writes denied and friends-only read',()=>{
 const rules=JSON.parse(readFileSync(new URL('../database.rules.json',import.meta.url)));
 assert.equal(rules.rules.stories.$owner['.write'],false);
 assert.match(rules.rules.stories.$owner['.read'],/friends/);
 const storage=readFileSync(new URL('../storage.rules',import.meta.url),'utf8');
 assert.match(storage,/match \/stories\/\{owner\}/);
 assert.match(storage,/statusReader\(owner\)/);
});

import {parseError} from '../src/lib/utils.js';
test('diagnostic: internal login failure indicates Firebase backend instead of a generic error',()=>{
 assert.match(parseError({code:'functions/internal',message:'internal'}),/Cloud Functions deployment/i);
 assert.match(parseError({code:'functions/not-found'}),/not deployed/i);
});
test('status: Firebase rules also forbid blocked users',()=>{
 const rule=JSON.parse(readFileSync(new URL('../database.rules.json',import.meta.url),'utf8')).rules.stories['$owner']['.read'];
 assert.match(rule,/blocked/);
});
