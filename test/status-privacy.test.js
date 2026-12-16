import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeStatusPrivacy,statusAudience} from '../src/lib/status-privacy.js';
test('all friends status audience is only accepted friends',()=>{assert.deepEqual(statusAudience(['a','b'],{audience:'friends'}),['a','b']);});
test('private close friends excludes strangers',()=>{assert.deepEqual(statusAudience(['a','b'],{audience:'close',closeFriends:['b','b','stranger']}),['b']);});
test('only selected audience ignores other close friends',()=>{assert.deepEqual(statusAudience(['a','b'],{audience:'selected',closeFriends:['b'],selectedFriends:['a']}),['a']);});
test('unknown audience never means public',()=>{assert.equal(normalizeStatusPrivacy({audience:'public'}).audience,'friends');});
