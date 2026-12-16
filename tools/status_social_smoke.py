#!/usr/bin/env python3
"""Real Chromium regression tests for profile/privacy/status social UX (local demo only)."""
import os
from playwright.sync_api import sync_playwright,expect
BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(320,710),(375,812),(1365,850)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<560)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda err:errors.append(str(err)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   launcher=page.locator('[data-action="account-menu"]:visible').first
   expect(launcher).to_be_visible()
   launcher.click()
   expect(page.locator('.account-popover-header')).to_be_visible()
   page.locator('.account-popover-actions [data-action="status-privacy"]').click()
   expect(page.get_by_text('Who can see my status?')).to_be_visible()
   page.locator('input[name="audience"][value="close"]').check()
   page.locator('[data-form="status-privacy"] [type="submit"]').click()
   expect(page.locator('.dialog')).to_have_count(0)
   launcher=page.locator('[data-action="account-menu"]:visible').first
   launcher.click()
   page.locator('.account-popover-actions [data-action="close-friends"]').click()
   expect(page.get_by_role('heading',name='Close friends')).to_be_visible()
   page.locator('input[name="closeFriend"][value="maya"]').check()
   page.locator('[data-form="close-friends"] [type="submit"]').click()
   expect(page.locator('.dialog')).to_have_count(0)
   page.locator('[data-tab="status"]:visible').first.click()
   page.locator('[data-action="create-status"]:visible').first.click()
   expect(page.get_by_text('Audience:')).to_be_visible()
   expect(page.get_by_text('Close friends',exact=True).first).to_be_visible()
   page.locator('#status-text').fill('Crodyto status privacy test')
   page.locator('[data-form="create-status"] [type="submit"]').click()
   expect(page.locator('.dialog')).to_have_count(0)
   page.locator('[data-action="view-status"][data-uid="me"]:visible').first.click()
   expect(page.locator('.status-social [data-action="status-like"]')).to_be_visible()
   page.locator('.status-social [data-action="status-like"]').click()
   expect(page.locator('.status-social .liked')).to_be_visible()
   page.locator('.status-social [data-action="status-comments"]').click()
   expect(page.get_by_role('heading',name='Status comments')).to_be_visible()
   page.locator('#status-comment-text').fill('Great update!')
   page.locator('[data-form="status-comment"] [type="submit"]').click()
   expect(page.get_by_text('Great update!')).to_be_visible()
   page.locator('[data-action="return-status"]').click()
   page.locator('.status-social [data-action="status-viewers"]').click()
   expect(page.get_by_role('heading',name='Seen by 0')).to_be_visible()
   dims=page.evaluate('() => ({scroll:document.documentElement.scrollWidth,width:innerWidth})')
   assert dims['scroll']<=dims['width']+1,(width,dims)
   assert not errors,(width,errors)
   print('PASS SOCIAL UI',width,'profile, private audience, close friends, like, comment, viewers')
   context.close()
 finally:
  browser.close()
