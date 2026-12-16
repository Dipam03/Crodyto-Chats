#!/usr/bin/env python3
"""Crodyto LINE-inspired feature smoke test. Runs only against sample/demo data."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(375,812),(1365,850)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<560)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda error: errors.append(str(error)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   page.locator('[data-tab="home"]:visible').first.click()
   expect(page.locator('.line-home-profile')).to_be_visible()
   expect(page.locator('.line-shortcuts [data-action="open-memo"]')).to_be_visible()
   page.locator('.line-shortcuts [data-action="open-memo"]').click()
   expect(page.locator('#message-input')).to_be_visible(timeout=10000)
   expect(page.locator('#chat-heading-name')).to_have_text('Keep Memo')
   page.locator('#message-input').fill('A private Crodyto memo')
   page.locator('#message-form [type="submit"]').click()
   expect(page.locator('.message-text',has_text='A private Crodyto memo')).to_be_visible(timeout=5000)
   page.locator('[data-action="stickers"]:visible').first.click()
   expect(page.locator('#sticker-tray')).to_be_visible()
   page.locator('#sticker-tray .sticker-choice').first.click()
   expect(page.locator('.sticker-message')).to_be_visible(timeout=5000)
   pin=page.locator('[data-action="toggle-pin"]:visible').first
   pin.click()
   expect(pin).to_have_attribute('aria-pressed','true')
   page.locator('[data-action="chat-info"]:visible').last.click()
   expect(page.locator('.line-chat-tools [data-action="chat-gallery"]')).to_be_visible()
   page.locator('.line-chat-tools [data-action="chat-gallery"]').click()
   expect(page.locator('.line-chat-gallery')).to_be_visible()
   page.locator('.dialog [data-action="close-modal"]').first.click()
   expect(page.locator('.modal-backdrop')).to_have_count(0)
   assert not errors,(width,errors)
   print('PASS LINE-INSPIRED UI',width,'home, memo, stickers, pin, gallery, back')
   context.close()
 finally:
  browser.close()
