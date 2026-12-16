import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankFriendsOfFriends} from '../src/lib/friend-suggestions.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('friends of friends rank by mutuals and exclude existing, self and blocked',()=>{
 const profiles={
  alice:{discoverable:true,publicConnections:{me:true,bob:true,carol:true,dave:true}},
  bob:{discoverable:true,publicConnections:{me:true,alice:true,carol:true,erin:true}},
  zed:{discoverable:false,publicConnections:{private:true,carol:true}}
 };
 const ranking=rankFriendsOfFriends('me',['alice','bob','zed'],profiles,['erin']);
 assert.deepEqual(ranking,[{uid:'carol',mutualCount:2},{uid:'dave',mutualCount:1}]);
});

test('opted-out intermediary profiles and false connections never leak suggestions',()=>{
 const rankings=rankFriendsOfFriends('me',['amy','bob'],{
  amy:{discoverable:false,publicConnections:{secret:true}},
  bob:{discoverable:true,publicConnections:{secret:false,tara:true}}
 },[]);
 assert.deepEqual(rankings,[{uid:'tara',mutualCount:1}]);
});

test('algorithm limits candidate results and sorts equal scores deterministically',()=>{
 const connections=Object.fromEntries(Array.from({length:90},(_,i)=>['friend_'+String(i).padStart(3,'0'),true]));
 const result=rankFriendsOfFriends('me',['a'],{a:{discoverable:true,publicConnections:connections}},[],5);
 assert.equal(result.length,5);
 assert.ok(result.every(x=>x.mutualCount===1));
 assert.deepEqual(result.map(x=>x.uid),['friend_000','friend_001','friend_002','friend_003','friend_004']);
});

test('home FAB and suggestion controls are wired to the chat and request service',()=>{
 const ui=read('src/ui.js'),service=read('src/services/realtime.js'),css=read('src/desktop-fullscreen.css');
 assert.match(ui,/id="home-add-friend"/);
 assert.match(ui,/function updateHomeFab\(\)/);
 assert.match(ui,/friendSuggestionMarkup\(\)/);
 for(const command of ['suggest-request','suggest-withdraw','suggest-accept','suggest-refresh'])assert.ok(ui.includes(command));
 assert.match(service,/syncDiscoveryConnections:/);
 assert.match(service,/rankFriendsOfFriends\(/);
 assert.match(service,/profile\?\.discoverable!==true/);
 assert.match(css,/\.home-add-friend-fab\[hidden\]/);
 assert.match(css,/@media\(max-width:560px\)/);
});
