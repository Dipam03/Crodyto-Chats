#!/usr/bin/env python3
"""Status photo upload with text + the normal privacy and theme UI on mobile/desktop."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import base64,os

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
PHOTO=Path('/tmp/crodyto-status-photo.png')
PHOTO.write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9XPHbEcAAAAASUVORK5CYII='))

with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(320,710),(375,812),(1365,850)]:
   ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<=375)
   page=ctx.new_page()
   errors=[]
   page.on('pageerror',lambda err:errors.append(str(err)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   page.locator('[data-tab="status"]:visible').first.click()
   page.locator('[data-action="create-status"]:visible').first.click()
   expect(page.locator('#status-media')).to_be_attached()
   page.locator('#status-media').set_input_files(str(PHOTO))
   expect(page.locator('#status-upload-label')).to_contain_text('Ready to post')
   page.locator('#status-text').fill('An image status with caption')
   page.locator('form[data-form="create-status"] button[type="submit"]').click()
   expect(page.locator('.dialog')).to_have_count(0,timeout=9000)
   page.locator('[data-action="view-status"][data-uid="me"]:visible').first.click()
   expect(page.locator('.status-card-text',has_text='An image status with caption')).to_be_visible()
   expect(page.locator('.status-attachment img')).to_be_visible()
   assert not errors,(width,errors)
   print('PASS status photo upload and caption',width,height)
   ctx.close()
 finally:
  browser.close()
