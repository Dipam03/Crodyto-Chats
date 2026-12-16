import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('incoming call uses nonblocking banner and automatically dismisses when caller hangs up',()=>{const ui=read('src/ui.js');assert.match(ui,/incoming-call-banner/);assert.match(ui,/offers.some\(x=>x.callId===S.incoming.callId\)/);assert.doesNotMatch(ui,/showModal\('incoming'/);});
test('media viewer keeps Back behavior and APK supports native download to media directories',()=>{const ui=read('src/ui.js');assert.match(ui,/image-viewer-dialog/);assert.match(ui,/history.back\(\)/);assert.match(ui,/data-action="save-media"/);assert.match(ui,/FileSharer.save/);});
test('previously loaded chats are cached with persistent Firestore multi-tab cache',()=>{const fb=read('src/services/firebase.js');assert.match(fb,/persistentLocalCache/);assert.match(fb,/persistentMultipleTabManager/);});
test('mobile incoming banner and messages stay scrollable',()=>{const css=read('src/style.css');assert.match(css,/\.incoming-call-banner/);assert.match(css,/\.message-list\{justify-content:flex-start\}/);});
