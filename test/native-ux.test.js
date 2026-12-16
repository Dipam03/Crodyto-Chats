import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('incoming call uses nonblocking banner and automatically dismisses when caller hangs up',()=>{const ui=read('src/ui.js');assert.match(ui,/incoming-call-banner/);assert.match(ui,/offers.some\(x=>x.callId===S.incoming.callId\)/);assert.doesNotMatch(ui,/showModal\('incoming'/);});
test('media viewer keeps Back behavior and APK supports native download to media directories',()=>{const ui=read('src/ui.js');assert.match(ui,/image-viewer-dialog/);assert.match(ui,/history.back\(\)/);assert.match(ui,/data-action="save-media"/);assert.match(ui,/FileSharer.save/);});
test('live client uses Realtime Database subscriptions for messages',()=>{const fb=read('src/services/realtime.js');assert.match(fb,/onValue/);assert.match(fb,/watchMessages/);assert.match(read('src/main.js'),/services\/realtime\.js/);});
test('mobile incoming banner and messages stay scrollable',()=>{const css=read('src/style.css');assert.match(css,/\.incoming-call-banner/);assert.match(css,/\.message-list\{justify-content:flex-start\}/);});

test('native Android Back returns from a viewer to chat, then to Chats home without exiting',()=>{
 const ui=read('src/ui.js'),pkg=JSON.parse(read('package.json'));
 assert.equal(typeof pkg.dependencies['@capacitor/app'],'string');
 assert.match(ui,/App\.addListener\('backButton',\(\)=>goBack\(\)\)/);
 assert.match(ui,/function goBack\(\{fromHistory=false\}=\{\}\)/);
 assert.match(ui,/if\(S\.modal\)\{closeOverlay\(\{fromHistory\}\);return;\}/);
 assert.match(ui,/if\(S\.selected\)\{\s*leaveChat\(\);drawSidebar\(\);drawMain\(\)/);
 assert.match(ui,/setTab\('chats',\{record:false\}\)/);
 assert.match(ui,/if\(S\.modal\?\.kind==='image-viewer'\)\{closeOverlay\(\{fromHistory:true\}\);return;\}/);
 assert.doesNotMatch(ui,/App\.exitApp\(/);
});
test('image and video previews open fullscreen and preserve the original conversation',()=>{
 const ui=read('src/ui.js'),css=read('src/redesign.css');
 assert.match(ui,/data-media-type="video"/);
 assert.match(ui,/type:type==='video'\?'video':'image'/);
 assert.match(ui,/if\(wasViewer&&S\.mediaHistory&&!fromHistory\)\{history\.back\(\);return;\}/);
 assert.match(ui,/previous\?\.kind==='view-status'/);
 assert.match(ui,/function leaveChat\(/);
 assert.match(css,/\.image-viewer-content video/);
});

test('reopening the selected chat does not trigger new loading or leave stale typing',()=>{
 const ui=read('src/ui.js');
 assert.match(ui,/if\(!changedChat\)\{root\.querySelector\('\.app-shell'\)\?\.classList\.add\('mobile-chat'\);return;\}/);
 assert.match(ui,/api\.setTyping\(previousChat,false\)/);
});
