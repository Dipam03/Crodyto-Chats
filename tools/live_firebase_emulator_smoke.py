#!/usr/bin/env python3
"""Real Firebase SDK + Auth/RTDB emulators, three separate Chromium accounts.
No production credentials, no ?demo=1, no production database writes.
"""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import base64

BASE='http://127.0.0.1:4173/'
PASSWORD='EmulatorOnly!2937'
PHOTO=Path('/tmp/crodyto-emulated-photo.png')
PHOTO.write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9XPHbEcAAAAASUVORK5CYII='))

def sign_in(browser,email,viewport):
    context=browser.new_context(viewport=viewport)
    page=context.new_page()
    errors=[]
    responses=[]
    failed=[]
    page.on('pageerror',lambda err: errors.append(str(err)))
    page.on('response',lambda response: responses.append((response.status,response.url.split('?')[0])) if response.status>=400 else None)
    page.on('requestfailed',lambda request: failed.append(request.url.split('?')[0]))
    page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
    expect(page.locator('form[data-form="password-login"]')).to_be_visible(timeout=20000)
    page.locator('#signin-email').fill(email)
    page.locator('#signin-password').fill(PASSWORD)
    page.locator('form[data-form="password-login"] [type="submit"]').click()
    try:
        expect(page.locator('.app-shell')).to_be_visible(timeout=25000)
    except AssertionError:
        print('E2E LOGIN DIAGNOSTICS',email,{
            'page':page.url,'body':page.locator('body').inner_text()[:600],
            'exceptions':errors[:6],'http_errors':responses[:8],'requests_failed':failed[:8]
        },flush=True)
        raise
    return context,page,errors

def open_friend_search(page,username):
    page.locator('[data-action="find-friend"]:visible').first.click()
    page.locator('form[data-form="find-user"] input[name="username"]').fill(username)
    page.locator('form[data-form="find-user"] [type="submit"]').click()

with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 contexts=[]
 try:
  ca,a,aerrors=sign_in(browser,'alex@crodyto.test',{'width':1365,'height':850})
  contexts.append(ca)
  cb,b,berrors=sign_in(browser,'bella@crodyto.test',{'width':390,'height':844})
  contexts.append(cb)
  ce,e,eerrors=sign_in(browser,'eve@crodyto.test',{'width':1024,'height':768})
  contexts.append(ce)
  open_friend_search(a,'launchbella')
  expect(a.locator('.found-person')).to_contain_text('Launch Bella')
  a.locator('[data-action="send-request"]').click()
  expect(a.locator('[data-action="withdraw-request"]')).to_be_visible(timeout=10000)
  a.locator('.dialog [data-action="close-modal"]').first.click()
  b.locator('[data-action="account-menu"]:visible').first.click()
  b.locator('[data-tab="requests"]:visible').first.click()
  expect(b.locator('.request-row',has_text='Launch Alex')).to_be_visible(timeout=12000)
  b.locator('.request-row',has_text='Launch Alex').locator('[data-action="accept-request"]').click()
  expect(b.locator('.request-row',has_text='Launch Alex')).to_have_count(0,timeout=15000)
  b.locator('[data-action="account-menu"]:visible').first.click()
  b.locator('[data-tab="friends"]:visible').first.click()
  expect(b.locator('.friend-row',has_text='Launch Alex')).to_be_visible(timeout=12000)
  a.locator('[data-action="account-menu"]:visible').first.click()
  a.locator('[data-tab="friends"]:visible').first.click()
  expect(a.locator('.friend-row',has_text='Launch Bella')).to_be_visible(timeout=12000)
  print('PASS real emulator Auth + request + acceptance + two reciprocal friends',flush=True)

  a.locator('.friend-row',has_text='Launch Bella').click()
  expect(a.locator('#message-input')).to_be_visible(timeout=10000)
  a.locator('#message-input').fill('Hello Bella - live emulator E2E')
  a.locator('#message-form [type="submit"]').click()
  b.locator('.friend-row',has_text='Launch Alex').click()
  expect(b.locator('.message-text',has_text='Hello Bella - live emulator E2E')).to_be_visible(timeout=15000)
  b.locator('#message-input').fill('Received, Alex! - real RTDB')
  b.locator('#message-form [type="submit"]').click()
  expect(a.locator('.message-text',has_text='Received, Alex! - real RTDB')).to_be_visible(timeout=15000)
  a.locator('#media-file').set_input_files(str(PHOTO))
  expect(a.locator('#pending-media')).to_be_visible()
  a.locator('#message-input').fill('Emulator picture attachment')
  a.locator('#message-form .send-button').click()
  expect(a.locator('#pending-media')).to_be_hidden(timeout=15000)
  expect(b.locator('.media-caption',has_text='Emulator picture attachment')).to_be_visible(timeout=15000)
  expect(b.locator('.image-attachment')).to_be_visible(timeout=15000)
  print('PASS real emulator photo upload + delivery to recipient',flush=True)
  print('PASS real emulator bidirectional RTDB chat & realtime updates',flush=True)

  a.locator('[data-tab="status"]:visible').first.click()
  a.locator('[data-action="create-status"]:visible').first.click()
  a.locator('#status-text').fill('Private launch readiness status')
  a.locator('[data-form="create-status"] [type="submit"]').click()
  expect(a.locator('.dialog')).to_have_count(0,timeout=10000)
  # Mobile chat view hides the bottom tabs while a conversation is open.
  # Return to the chat list before navigating to Status.
  b.locator('.mobile-back:visible').first.click()
  b.locator('[data-tab="status"]:visible').first.click()
  b.locator('[data-action="view-status"][data-uid="e2e-alex"]:visible').first.click()
  expect(b.locator('.status-card-text',has_text='Private launch readiness status')).to_be_visible(timeout=15000)
  b.locator('.status-social [data-action="status-like"]').first.click()
  b.locator('.status-social [data-action="status-comments"]').first.click()
  b.locator('#status-comment-text').fill('Great private status, Alex!')
  b.locator('[data-form="status-comment"] [type="submit"]').click()
  expect(b.locator('.message-text',has_text='Great private status, Alex!')).to_be_visible(timeout=15000)
  a.locator('[data-action="view-status"][data-uid="e2e-alex"]:visible').first.click()
  a.locator('.status-pullup-handle').first.click()
  expect(a.locator('.status-pullup-summary')).to_contain_text('1 views',timeout=15000)
  expect(a.locator('.status-pullup-summary')).to_contain_text('1 likes',timeout=15000)
  expect(a.locator('.status-pullup-reply',has_text='Great private status, Alex!')).to_be_visible(timeout=15000)
  expect(e.locator('.status-pullup')).to_have_count(0)
  e.locator('[data-tab="status"]:visible').first.click()
  expect(e.locator('[data-action="view-status"][data-uid="e2e-alex"]')).to_have_count(0)
  # Upload and publish an actual status attachment with a linked status ID.
  a.locator('.dialog [data-action="close-modal"]').first.click()
  a.locator('[data-action="create-status"]:visible').first.click()
  a.locator('#status-media').set_input_files(str(PHOTO))
  a.locator('#status-text').fill('Emulator photo status with caption')
  a.locator('[data-form="create-status"] [type="submit"]').click()
  expect(a.locator('.dialog')).to_have_count(0,timeout=15000)
  b.locator('.mobile-back:visible').first.click()
  b.locator('[data-tab="status"]:visible').first.click()
  b.locator('[data-action="view-status"][data-uid="e2e-alex"]:visible').first.click()
  expect(b.locator('.status-card-text',has_text='Emulator photo status with caption')).to_be_visible(timeout=15000)
  expect(b.locator('.status-attachment img')).to_be_visible(timeout=15000)
  print('PASS real emulator photo status upload and permitted viewer access',flush=True)
  print('PASS real emulator private status, view count, likes, replies and stranger isolation',flush=True)
  assert not aerrors,('Alex browser exceptions',aerrors)
  assert not berrors,('Bella browser exceptions',berrors)
  assert not eerrors,('Eve browser exceptions',eerrors)
 finally:
  for ctx in contexts:
   ctx.close()
  browser.close()
