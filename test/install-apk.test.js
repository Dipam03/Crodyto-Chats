import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const ui=readFileSync(fileURLToPath(new URL('../src/ui.js',import.meta.url)),'utf8');
const apk='https://github.com/Dipam03/Crodyto-Chats/releases/download/android-debug-latest/Crodyto-Chats-debug.apk';
test('Install app downloads the existing Android APK rather than offering a PWA prompt',()=>{
 assert.ok(ui.includes(apk));
 assert.match(ui, /<b>Install app<\/b><small>Download Crodyto Chats for Android \(\.apk\)<\/small>/);
 assert.match(ui, /if\(kind==='install'\).*window\.location\.assign\(download\)/);
 assert.doesNotMatch(ui, /data-action="apk"/);
});

test('Native Android APK hides Install app while website retains the APK link',()=>{
 assert.match(ui,/import \{Capacitor\} from '@capacitor\/core'/);
 assert.match(ui,/!Capacitor\.isNativePlatform\(\)\?\x60<button class="settings-row" data-action="install"/);
 assert.match(ui,/if\(kind==='install'\)\{if\(Capacitor\.isNativePlatform\(\)\)return;/);
});
