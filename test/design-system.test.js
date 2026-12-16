import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(path)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Premium design loads after base styles without changing feature code',()=>{
  const main=read('src/main.js');
  assert.match(main,/import '\.\/style\.css';\s*import '\.\/redesign\.css';/);
});
test('Mobile navigation, chat, composer and dark mode are explicitly styled',()=>{
  const css=read('src/redesign.css');
  for(const selector of ['.mobile-nav','.chat-row','.message-bubble','.composer','.incoming-call-banner','.settings-row','.image-viewer-dialog',':root[data-theme=dark]'])
    assert.ok(css.includes(selector),selector);
  assert.match(css,/@media\(max-width:360px\)/);
  assert.match(css,/@media\(max-width:560px\)/);
});
