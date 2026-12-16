import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {escapeHtml,initials,formatBytes,normalizeUsername,validUsername,allowedMime,isAllowedMedia,fileType} from '../src/lib/utils.js';
const require=createRequire(import.meta.url);
const val=require('../functions/lib/validate.cjs');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');
const rules=JSON.parse(read('database.rules.json')).rules;
const pkg=JSON.parse(read('package.json'));

test('XSS text escapes all HTML metacharacters',()=>assert.equal(escapeHtml(`<script>alert("x")&'a'</script>`),'&lt;script&gt;alert(&quot;x&quot;)&amp;&#39;a&#39;&lt;/script&gt;'));
test('missing text never causes rendering exception',()=>assert.equal(escapeHtml(null),''));
test('user initials work for one or two words',()=>{assert.equal(initials('Maya Chen'),'MC');assert.equal(initials('Alex'),'A')});
test('normalize handles uppercase username',()=>assert.equal(normalizeUsername('  TaRaDas '),'taradas'));
test('reject invalid usernames',()=>{assert.equal(validUsername('ab'),false);assert.equal(validUsername('test.x'),false);assert.equal(validUsername('valid_user24'),true)});
test('backend username validation matches client',()=>{assert.equal(val.isUsername(val.username(' ADMIN_123 ')),true);assert.equal(val.isUsername('bad.name'),false)});
test('email validation accepts common addresses',()=>{assert.equal(val.isEmail(val.email('USER@gmail.com')),true);assert.equal(val.isEmail('notanemail'),false)});
test('UID validation rejects paths or key injection',()=>{assert.equal(val.isUid('uid-123_A'),true);assert.equal(val.isUid('../secret'),false);assert.equal(val.isUid(''),false)});
test('chat identifiers cannot contain Firebase separators',()=>{assert.equal(val.isChatId('group_1234567'),true);assert.equal(val.isChatId('chat/other'),false)});
test('media paths require chat and sender prefix',()=>{assert.equal(val.isFilePath('media/group_123/uid_1/0123456789abc','group_123','uid_1'),true);assert.equal(val.isFilePath('media/group_123/other/0123456789abc','group_123','uid_1'),false)});
test('OTP HMAC is deterministic and independent of plaintext code',()=>{const a=val.digest('key','alice@example.com','nonce','123456');assert.equal(a,val.digest('key','alice@example.com','nonce','123456'));assert.notEqual(a,val.digest('key','alice@example.com','nonce','654321'));assert.ok(!a.includes('123456'))});
test('constant-time digest comparison rejects different-length values',()=>{assert.equal(val.constantEqual('abc','abc'),true);assert.equal(val.constantEqual('abc','abd'),false);assert.equal(val.constantEqual('abc','abcd'),false)});
test('direct chat identifier is symmetric',()=>assert.equal(val.directId('alice','bob'),val.directId('bob','alice')));
test('react emoji whitelist limits arbitrary reaction path input',()=>{assert.equal(val.allowedReactions.includes('👍'),true);assert.equal(val.allowedReactions.includes('script'),false)});
test('media allowlist blocks SVG, HTML, and executables',()=>{for(const mime of ['image/svg+xml','text/html','application/x-msdownload','video/x-msvideo'])assert.equal(allowedMime(mime),false);assert.equal(allowedMime('image/png'),true);assert.equal(allowedMime('video/mp4'),true);assert.equal(allowedMime('audio/webm'),true)});
test('media enforces 25MB maximum and non-empty',()=>{assert.equal(isAllowedMedia({type:'image/jpeg',size:25*1024*1024}),true);assert.equal(isAllowedMedia({type:'image/jpeg',size:25*1024*1024+1}),false);assert.equal(isAllowedMedia({type:'image/jpeg',size:0}),false)});
test('media classifications are safe',()=>{assert.equal(fileType('image/png'),'image');assert.equal(fileType('application/javascript'),null)});
test('size formatter is stable',()=>assert.equal(formatBytes(1048576),'1.0 MB'));
test('rules default deny read and write',()=>{assert.equal(rules['.read'],false);assert.equal(rules['.write'],false)});
test('messages require room membership and sender validation',()=>{assert.match(rules.messages['$chat']['.read'],/members/);assert.match(rules.messages['$chat']['$message']['.write'],/sender/);assert.equal(rules['.write'],false)});
test('chat room memberships are readable only to members',()=>assert.match(rules.members['$chat']['.read'],/auth\.uid/));
test('friend, block, inbox, and request records are private to their owner',()=>{for(const key of ['friends','blocked','requests','userChats'])assert.match(rules[key]['$uid']['.read'],/auth\.uid === \$uid/)});
test('security-sensitive OTP, push and reports are not publicly readable',()=>{for(const key of ['otp','rateLimits','pushTokens','reports'])assert.equal(rules[key]['.read']||false,false)});
test('read receipts require exact signed-in user and chat membership',()=>{assert.match(rules.readReceipts['$chat']['.read'],/members/);assert.match(rules.readReceipts['$chat']['$uid']['.write'],/auth.uid === \$uid/)});
test('presence and typing can only be updated by the user',()=>{assert.match(rules.presence['$uid']['.write'],/auth\.uid === \$uid/);assert.match(rules.typing['$chat']['$uid']['.write'],/auth\.uid === \$uid/)});
test('storage rules bind attachments to membership and MIME types',()=>{const source=read('storage.rules');assert.match(source,/firestore\.get/);assert.match(source,/request\.auth\.uid == uid/);assert.match(source,/25 \* 1024 \* 1024/);assert.match(source,/allow update, delete: if false/);assert.doesNotMatch(source,/allow read, write: if true/)});
test('Firestore mirrors are server-only',()=>assert.match(read('firestore.rules'),/allow read, write: if false/));
test('active messenger uses Firebase Auth + Realtime Database without Cloud Functions',()=>{const live=read('src/services/realtime.js');assert.match(read('src/main.js'),/services\/realtime\.js/);assert.match(live,/signInWithEmailAndPassword/);assert.match(live,/getDatabase/);assert.doesNotMatch(live,/getFirestore|initializeFirestore|httpsCallable|signInWithCustomToken|getFunctions/i)});
test('OTP secret and Resend credentials are not embedded in frontend',()=>{const code=read('src/services/firebase.js')+read('src/ui.js');assert.doesNotMatch(code,/RESEND_API_KEY|RESEND_FROM|OTP_SECRET/);assert.match(read('functions/index.cjs'),/defineSecret\('OTP_SECRET'\)/)});
test('Firebase configuration includes RTDB rules, never paid Functions deployment',()=>{const config=JSON.parse(read('firebase.json'));assert.equal(config.database.rules,'database.rules.json');assert.equal(config.functions,undefined);assert.equal(config.storage,undefined);assert.equal(config.firestore.rules,'firestore.rules')});
test('manifest icons exist and match the declared pixel dimensions',()=>{const m=JSON.parse(read('public/manifest.webmanifest'));assert.equal(m.display,'standalone');for(const icon of m.icons){const f=fs.readFileSync(path.join(root,'public',icon.src));assert.equal(f.readUInt32BE(0),0x89504e47);const size=Number(icon.sizes.split('x')[0]);assert.equal(f.readUInt32BE(16),size);assert.equal(f.readUInt32BE(20),size);}});
test('web build points at Vite source and relative public paths',()=>{assert.match(read('index.html'),/src="\/src\/main.js"/);assert.match(read('vite.config.js'),/base:'\.\/'/)});
test('new dependency versions are not the previous Vite 6 / Firebase 11',()=>{assert.match(pkg.devDependencies.vite,/\^8/);assert.match(pkg.dependencies.firebase,/\^13/)});
test('native scaffold contains real appId and dist webDir',()=>{const config=JSON.parse(read('capacitor.config.json'));assert.equal(config.appId,'in.crodyto.chats');assert.equal(config.webDir,'dist')});
test('all JS and commonjs files pass Node parser',()=>{for(const rel of ['src/main.js','src/ui.js','src/calling.js','src/lib/utils.js','src/services/firebase.js','src/services/realtime.js','src/services/demo.js','functions/index.cjs','functions/lib/validate.cjs','vite.config.js','public/sw.js','public/firebase-messaging-sw.js']){const res=spawnSync(process.execPath,['--check',path.join(root,rel)],{encoding:'utf8'});assert.equal(res.status,0,rel+'\n'+res.stderr)}});

test('Realtime Database rules deny untrusted public writes and protect social privacy',()=>{assert.equal(rules['.write'],false);assert.match(rules.statusFeeds.$viewer.$owner['.read'],/blocked/);assert.match(rules.stories.$owner.$status['.read'],/visibleTo/);assert.match(rules.usernames.$handle['.write'],/auth/);assert.match(rules.crodytoMedia.$id['.write'],/340000/)});

test('original Crodyto stickers are real text-backed RTDB messages, not media uploads',()=>{
 const live=read('src/services/realtime.js');
 assert.match(live,/\['image','video','audio'\]\.includes\(type\)&&!data\.path/);
 assert.match(live,/const message=\{sender:mine\(\),type,text,at:now/);
 assert.match(live,/if\(text\.length>4000\)fail\('Media caption/);
 assert.match(read('src/ui.js'),/data-action="send-sticker"/);
});

test('friend acceptance uses a fresh DM key and recovers an already-linked friend',()=>{
 const realtime=read('src/services/realtime.js');
 assert.match(realtime,/const chatId='dm_'\+push\(at\('chats'\)\)\.key/);
 assert.match(realtime,/phase='check existing friendship'/);
 assert.match(realtime,/alreadyFriends:true/);
 assert.doesNotMatch(realtime,/chatId='dm_'\+pair\(/);
});
