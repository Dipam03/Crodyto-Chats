import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/services/realtime.js',import.meta.url),'utf8');
const ui=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8');
const rules=readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
test('new email accounts require verification link before profile or password',()=>{
 assert.match(src,/startVerifiedSignup:async email/);
 assert.match(src,/sendSignInLinkToEmail/);
 assert.match(src,/signInWithEmailLink/);
 assert.match(src,/getAdditionalUserInfo\(credential\)\?\.isNewUser/);
 assert.match(src,/updatePassword\(auth\.currentUser,password\)/);
 assert.match(src,/if\(!auth\.currentUser\?\.emailVerified\)fail/);
 assert.doesNotMatch(src,/createUserWithEmailAndPassword/);
 assert.match(src,/service\.isVerified\(\)/);
 assert.match(ui,/Verify before joining/);
 assert.match(ui,/data-form="verified-password"/);
 assert.doesNotMatch(ui,/await api\.signUpPassword/);
});
test('friends-of-friends suggestions are opt-in and do not query private relations',()=>{
 assert.match(src,/setDiscovery:async enabled/);
 assert.match(src,/getFriendSuggestions:async/);
 assert.match(src,/publicConnections/);
 assert.match(src,/profile\?\.discoverable!==true/);
 assert.match(src,/rankFriendsOfFriends/);
 assert.match(ui,/PEOPLE YOU MAY KNOW/);
 assert.match(ui,/toggle-discovery/);
 assert.match(src,/setDiscovery:async/);
});
test('image viewer opens media fullscreen, with back and Escape navigation',()=>{
 assert.match(ui,/data-action="view-media"/);
 assert.match(ui,/image-viewer-dialog/);
 assert.match(ui,/openMediaViewer\(path,name,type='image'\)/);
 assert.match(ui,/closeOverlay\(\)/);
 assert.match(ui,/popstate/);
 assert.match(css,/\.image-viewer-dialog/);
});
test('Settings Install app points to a published Android APK',()=>{
 assert.match(ui,/https:\/\/github\.com\/Dipam03\/Crodyto-Chats\/releases\/download\/android-debug-latest\/Crodyto-Chats-debug\.apk/);
 assert.match(ui,/if\(kind==='install'\).*window\.location\.assign\(download\)/);
 assert.doesNotMatch(ui,/data-action="apk"/);
});
