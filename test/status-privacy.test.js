import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeStatusPrivacy,statusAudience} from '../src/lib/status-privacy.js';
test('all friends status audience is only accepted friends',()=>{assert.deepEqual(statusAudience(['a','b'],{audience:'friends'}),['a','b']);});
test('private close friends excludes strangers',()=>{assert.deepEqual(statusAudience(['a','b'],{audience:'close',closeFriends:['b','b','stranger']}),['b']);});
test('only selected audience ignores other close friends',()=>{assert.deepEqual(statusAudience(['a','b'],{audience:'selected',closeFriends:['b'],selectedFriends:['a']}),['a']);});
test('unknown audience never means public',()=>{assert.equal(normalizeStatusPrivacy({audience:'public'}).audience,'friends');});

test('new users with unset Realtime Database statusPrivacy (null) use safe friend-only defaults',()=>{
 const initial={audience:'friends',closeFriends:[],selectedFriends:[]};
 for(const raw of [null,undefined,0,false,'',[],{}]){
  assert.deepEqual(normalizeStatusPrivacy(raw),initial);
  assert.deepEqual(statusAudience(['friend1','friend2'],raw),['friend1','friend2']);
 }
});
test('invalid or deleted status privacy fields do not crash or expose non-friends',()=>{
 assert.deepEqual(normalizeStatusPrivacy({audience:'close',closeFriends:null,selectedFriends:false}),
  {audience:'close',closeFriends:[],selectedFriends:[]});
 assert.deepEqual(statusAudience(['alice'],{audience:'selected',selectedFriends:[null,'stranger','alice','alice']}),['alice']);
 assert.deepEqual(statusAudience(['alice'],{audience:'close',closeFriends:null}),[]);
});
