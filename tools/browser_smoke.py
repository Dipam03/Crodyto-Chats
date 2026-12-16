#!/usr/bin/env python3
"""Browser-based product smoke tests. Uses local demo accounts only; no Firebase secrets."""
from playwright.sync_api import sync_playwright
from playwright.sync_api import expect
from pathlib import Path
import base64, re, os, sys

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
IMG=Path('/tmp/crodyto-smoke-img.png')
IMG.write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9XPHbEcAAAAASUVORK5CYII='))
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for mobile in [False,True]:
   context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1365,'height':850},is_mobile=mobile,device_scale_factor=1)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   # Demo launches with a sample account already signed in.
   page.locator('[data-tab="status"]:visible').first.click()
   if mobile:
    expect(page.get_by_role('heading',name='Status')).to_be_visible()
   else:
    expect(page.get_by_text('Share the little moments.')).to_be_visible()
   page.locator('[data-action="create-status"]:visible').first.click()
   page.locator('#status-text').fill('Crodyto status browser smoke')
   page.locator('form[data-form="create-status"] button[type="submit"]').click()
   page.locator('[data-tab="chats"]:visible').first.click()
   page.locator('[data-action="open-chat"]').first.click()
   expect(page.locator('#message-input')).to_be_visible()
   page.locator('#message-input').fill('Browser smoke hello!')
   page.locator('form[data-form="send-message"]').evaluate('(node)=>node.requestSubmit()')
   expect(page.locator('#message-list .message-text').filter(has_text='Browser smoke hello!')).to_be_visible(timeout=8000)
   page.locator('#media-file').set_input_files(str(IMG))
   expect(page.locator('#pending-media')).to_be_visible()
   expect(page.locator('.image-attachment')).to_have_count(0)
   page.locator('#message-input').fill('Photo caption from Crodyto')
   page.locator('form[data-form="send-message"]').evaluate('(node)=>node.requestSubmit()')
   expect(page.locator('.image-attachment')).to_be_visible(timeout=10000)
   expect(page.locator('.media-caption',has_text='Photo caption from Crodyto')).to_be_visible()
   expect(page.locator('#pending-media')).to_be_hidden()
   if errors: raise AssertionError(f"Browser errors ({'mobile' if mobile else 'desktop'}): {errors}")
   print('PASS', 'mobile' if mobile else 'desktop', 'demo session, status, message, image attachment, no JS page errors')
   context.close()
 finally:
  browser.close()
