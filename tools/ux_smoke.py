#!/usr/bin/env python3
"""Desktop + mobile UX regressions, using local demo only; no Firebase production data."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import base64, os

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
IMG=Path('/tmp/crodyto-ux-test.png')
IMG.write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9XPHbEcAAAAASUVORK5CYII='))
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(320,710),(375,812),(600,780),(810,850),(980,720),(1365,850)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<560,device_scale_factor=1)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   dims=page.evaluate('() => ({page:document.documentElement.scrollWidth,viewport:innerWidth})')
   assert dims['page']<=dims['viewport']+1,f'Horizontal page overflow at {width}: {dims}'
   nav=page.locator('.mobile-nav' if width<560 else '.rail-nav')
   assert nav.locator('.rail-item').count()==3, 'Primary nav should have Home, Status and Calls only'
   fab=page.locator('#home-add-friend')
   expect(fab).to_be_visible(timeout=5000)
   fab.click()
   expect(page.locator('.mutual-suggestions')).to_be_visible()
   expect(page.locator('.mutual-suggestion-row').first).to_be_visible(timeout=6000)
   page.locator('.mutual-suggestion-row [data-action="suggest-request"]').first.click()
   expect(page.locator('.mutual-suggestion-row [data-action="suggest-withdraw"]').first).to_be_visible(timeout=6000)
   page.locator('.mutual-suggestion-row [data-action="suggest-withdraw"]').first.click()
   expect(page.locator('.mutual-suggestion-row [data-action="suggest-request"]').first).to_be_visible(timeout=6000)
   page.locator('#modal-host [data-action="close-modal"]').first.click()
   page.locator('[data-action="account-menu"]:visible').first.click()
   expect(page.locator('[data-tab="friends"]:visible').first).to_be_visible()
   page.locator('[data-tab="friends"]:visible').first.click()
   expect(page.get_by_text('PEOPLE YOU MAY KNOW')).to_be_visible(timeout=6000)
   nav.locator('[data-tab="calls"]').click()
   expect(page.locator('#sidebar-title')).to_have_text('Calls')
   nav.locator('[data-tab="chats"]').click()
   page.locator('[data-action="open-chat"]:visible').first.click()
   expect(page.locator('#message-input')).to_be_visible(timeout=8000)
   page.locator('#media-file').set_input_files(str(IMG))
   expect(page.locator('#pending-media')).to_be_visible()
   expect(page.locator('.image-attachment')).to_have_count(0)
   dims=page.evaluate('() => ({page:document.documentElement.scrollWidth,viewport:innerWidth})')
   assert dims['page']<=dims['viewport']+1,f'Horizontal attachment preview overflow at {width}: {dims}'
   page.locator('form[data-form="send-message"]').evaluate('(node)=>node.requestSubmit()')
   expect(page.locator('.image-attachment .media-preview-btn')).to_be_visible(timeout=10000)
   page.locator('.image-attachment .media-preview-btn').first.click()
   expect(page.locator('.image-viewer-dialog')).to_be_visible(timeout=4000)
   expect(page.locator('.image-viewer-dialog [data-action="save-media"]')).to_be_visible(timeout=4000)
   page.go_back(wait_until='domcontentloaded')
   expect(page.locator('.image-viewer-dialog')).to_have_count(0,timeout=4000)
   assert not errors,f'Uncaught JS error at {width}: {errors}'
   print('PASS UX',width,'no horizontal overflow, three-tab navigation, home FAB, mutual suggestions, request/withdraw and photo viewer')
   context.close()
 finally:
  browser.close()