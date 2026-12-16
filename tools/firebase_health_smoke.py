#!/usr/bin/env python3
"""Check Firebase diagnostics panel on desktop and mobile demo previews."""
import os
from playwright.sync_api import sync_playwright,expect
BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for mobile in (False,True):
   viewport={'width':390,'height':844} if mobile else {'width':1365,'height':850}
   context=browser.new_context(viewport=viewport,is_mobile=mobile)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda error:errors.append(str(error)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   page.locator('[data-action="account-menu"]:visible').first.click()
   page.locator('.dialog [data-action="account-settings"]').first.click()
   page.locator('[data-action="diagnose-connection"]:visible').first.click()
   expect(page.get_by_role('heading',name='Firebase connection check')).to_be_visible()
   expect(page.get_by_text('Preview mode — not connected to live Firebase.')).to_be_visible()
   page.locator('.dialog [data-action="close-modal"]').first.click()
   assert not errors,errors
   print('PASS Firebase readiness dialog', 'mobile' if mobile else 'desktop')
   context.close()
 finally:
  browser.close()
