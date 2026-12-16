#!/usr/bin/env python3
"""Friend request acceptance regression in mobile and desktop Crodyto demo."""
from playwright.sync_api import sync_playwright, expect
import os

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(390,844),(1365,850)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<600)
   page=context.new_page()
   failures=[]
   page.on('pageerror',lambda error:failures.append(str(error)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   page.locator('[data-action="find-friend"]:visible').first.click()
   page.locator('form[data-form="find-user"] input[name="username"]').fill('leopark')
   page.locator('form[data-form="find-user"] button[type="submit"]').click()
   expect(page.locator('.found-person',has_text='Leo Park')).to_be_visible()
   expect(page.locator('[data-action="send-request"]')).to_be_visible()
   page.locator('[data-action="send-request"]').click()
   expect(page.locator('[data-action="withdraw-request"]')).to_be_visible()
   page.locator('.dialog [data-action="close-modal"]').first.click()
   # Repeat username search: show Withdraw instead of Add until cancelled.
   page.locator('[data-action="find-friend"]:visible').first.click()
   page.locator('form[data-form="find-user"] input[name="username"]').fill('leopark')
   page.locator('form[data-form="find-user"] button[type="submit"]').click()
   expect(page.locator('[data-action="withdraw-request"]')).to_be_visible()
   expect(page.locator('[data-action="send-request"]')).to_have_count(0)
   page.locator('[data-action="withdraw-request"]').click()
   expect(page.locator('[data-action="send-request"]')).to_be_visible()
   page.locator('form[data-form="find-user"] button[type="submit"]').click()
   expect(page.locator('[data-action="send-request"]')).to_be_visible()
   page.locator('.dialog [data-action="close-modal"]').first.click()
   # Incoming user search surfaces Accept Request.
   page.locator('[data-action="find-friend"]:visible').first.click()
   page.locator('form[data-form="find-user"] input[name="username"]').fill('taradas')
   page.locator('form[data-form="find-user"] button[type="submit"]').click()
   expect(page.locator('[data-action="accept-found-request"]')).to_be_visible()
   page.locator('.dialog [data-action="close-modal"]').first.click()
   page.locator('[data-action="account-menu"]:visible').first.click()
   page.locator('[data-tab="requests"]:visible').first.click()
   expect(page.locator('.request-row',has_text='Tara Das')).to_be_visible()
   page.locator('.request-row',has_text='Tara Das').locator('[data-action="accept-request"]').click()
   expect(page.locator('.request-row',has_text='Tara Das')).to_have_count(0,timeout=8000)
   page.locator('[data-action="account-menu"]:visible').first.click()
   page.locator('[data-tab="friends"]:visible').first.click()
   expect(page.locator('.sidebar-content',has_text='Tara Das')).to_be_visible()
   page.locator('[data-tab="chats"]:visible').first.click()
   expect(page.locator('.chat-row',has_text='Tara Das')).to_be_visible()
   if failures:raise AssertionError(str(failures))
   print('PASS friend request acceptance:',width,'responsive navigation, friends and chat update')
   context.close()
 finally:
  browser.close()
