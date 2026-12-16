#!/usr/bin/env python3
"""Smoke-test the actual production login form, without any Firebase credentials."""
from playwright.sync_api import sync_playwright,expect
from os import environ
base=environ.get('CRODYTO_AUTH_URL','http://127.0.0.1:4173/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for mobile in [False, True]:
   ctx=b.new_context(viewport={'width':390,'height':844} if mobile else {'width':1365,'height':850},is_mobile=mobile)
   page=ctx.new_page()
   page_errors=[];failed_requests=[];bad_responses=[]
   page.on('pageerror',lambda error:page_errors.append(str(error)))
   page.on('requestfailed',lambda request:failed_requests.append(request.url.split('?')[0]))
   page.on('response',lambda response:bad_responses.append((response.status,response.url.split('?')[0])) if response.status>=400 else None)
   first_response=page.goto(base,wait_until='domcontentloaded',timeout=30000)
   try:
    expect(page.locator('#signin-email')).to_be_visible(timeout=20000)
   except AssertionError:
    print('BOOT FAILURE DIAGNOSTICS:',{
     'page':page.url.split('?')[0],
     'status':first_response.status if first_response else None,
     'body':page.locator('body').inner_text(timeout=1500)[:450],
     'scripts':page.locator('script[src]').evaluate_all("(els)=>els.map(el=>el.src)"),
     'page_errors':page_errors[:8],
     'failed_requests':failed_requests[:8],
     'bad_responses':bad_responses[:8]},flush=True)
    raise
   expect(page.locator('#signin-password')).to_be_visible()
   expect(page.locator('form[data-form="password-login"]')).to_be_visible()
   page.locator('[data-action="toggle-register"]').click()
   expect(page.locator('form[data-form="password-register"]')).to_be_visible()
   page.locator('[data-action="toggle-register"]').click()
   expect(page.locator('form[data-form="password-login"]')).to_be_visible()
   print('PASS', 'mobile' if mobile else 'desktop', 'real login, password registration, navigation')
   ctx.close()
 finally:
  b.close()
