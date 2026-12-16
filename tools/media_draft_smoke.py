#!/usr/bin/env python3
"""Preview → Cancel → Preview → Send regression in real Chromium at phone and desktop widths."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import base64, os

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
IMAGE=Path('/tmp/crodyto-photo-draft.png')
IMAGE.write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9XPHbEcAAAAASUVORK5CYII='))

with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(320,700),(360,760),(390,844),(600,800),(1365,850)]:
   context=browser.new_context(viewport={'width':width,'height':height},
                               is_mobile=width<=390,device_scale_factor=1)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda error:errors.append(str(error)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   page.locator('[data-tab="chats"]:visible').first.click()
   page.locator('[data-action="open-chat"]:visible').first.click()
   expect(page.locator('#message-input')).to_be_visible()
   assert page.locator('.image-attachment').count()==0
   page.locator('#media-file').set_input_files(str(IMAGE))
   expect(page.locator('#pending-media')).to_be_visible()
   expect(page.locator('#pending-media-image')).to_be_visible()
   expect(page.locator('#pending-media-summary')).to_contain_text('Not sent yet')
   assert page.locator('.image-attachment').count()==0,'Image was sent at file selection!'
   if width<=390:
    dims=page.evaluate('() => ({scroll:document.documentElement.scrollWidth,viewport:innerWidth})')
    assert dims['scroll']<=dims['viewport']+1,f'Preview overflows viewport at {width}: {dims}'
    for selector in ('.composer-tools [data-action="attach"]','.composer-tools [data-action="emoji"]',
                     '.composer-tools [data-action="record"]','.send-button','.pending-media-remove'):
     box=page.locator(selector).bounding_box()
     assert box and box['height']>=43 and box['width']>=43,(width,selector,box)
   page.locator('#message-input').fill('Unsent caption')
   page.locator('#message-input').press('Enter')
   assert page.locator('.image-attachment').count()==0,'Enter must not send a selected image'
   page.locator('[data-action="cancel-pending-media"]').click()
   expect(page.locator('#pending-media')).to_be_hidden()
   assert page.locator('.image-attachment').count()==0,'Cancel unexpectedly sent photo'
   # Selecting the exact same file again must still work.
   page.locator('#media-file').set_input_files(str(IMAGE))
   expect(page.locator('#pending-media')).to_be_visible()
   page.locator('#message-input').fill('Crodyto photo caption')
   page.locator('form[data-form="send-message"] .send-button').click()
   expect(page.locator('.image-attachment')).to_be_visible(timeout=9000)
   expect(page.locator('.media-caption',has_text='Crodyto photo caption')).to_be_visible()
   expect(page.locator('#pending-media')).to_be_hidden()
   expect(page.locator('#message-input')).to_have_value('')
   # An unsent draft must not carry over when switching conversations.
   page.locator('#media-file').set_input_files(str(IMAGE))
   expect(page.locator('#pending-media')).to_be_visible()
   page.locator('[data-action="back"]').evaluate('(el)=>el.click()')
   page.locator('[data-action="open-chat"]:visible').first.click()
   expect(page.locator('#pending-media')).to_be_hidden()
   assert not errors,f'Browser errors at {width}: {errors}'
   print('PASS',width,'preview, cancel, same-file reselect, Enter, Send, caption, chat cleanup, touch UI')
   context.close()
 finally:
  browser.close()
