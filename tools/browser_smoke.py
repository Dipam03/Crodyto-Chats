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
   try:
    expect(page.locator('#signin-email')).to_be_visible(timeout=10000)
   except Exception:
    print('BROWSER STARTUP DIAGNOSTIC:', {'url':page.url,'body':page.locator('body').inner_text()[:1000],'errors':errors})
    raise
   page.get_by_label('Email address').fill('member@example.test')
   page.get_by_role('button',name=re.compile('Send 6-digit code')).click()
   page.get_by_label('6-digit verification code').fill('123456')
   page.get_by_role('button',name=re.compile('Verify & sign in')).click()
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   page.locator('[data-tab="status"]').first.click()
   expect(page.get_by_text('Share the little moments.')).to_be_visible()
   page.locator('[data-action="create-status"]').first.click()
   page.locator('#status-text').fill('Crodyto status browser smoke')
   page.locator('form[data-form="create-status"] button[type="submit"]').click()
   page.locator('[data-tab="chats"]').first.click()
   page.locator('[data-action="open-chat"]').first.click()
   expect(page.locator('#message-input')).to_be_visible()
   page.locator('#message-input').fill('Browser smoke hello!')
   page.locator('form[data-form="send-message"]').evaluate('(node)=>node.requestSubmit()')
   expect(page.get_by_text('Browser smoke hello!')).to_be_visible(timeout=8000)
   page.locator('#media-file').set_input_files(str(IMG))
   expect(page.locator('.image-attachment')).to_be_visible(timeout=10000)
   if errors: raise AssertionError(f"Browser errors ({'mobile' if mobile else 'desktop'}): {errors}")
   print('PASS', 'mobile' if mobile else 'desktop', 'OTP demo, status, message, image attachment, no JS page errors')
   context.close()
 finally:
  browser.close()
