#!/usr/bin/env python3
"""Measure real chat/status geometry and exercise Send, media, and pull-up controls.

This is a UI regression test against the compiled Vite app in demo mode, NOT
a claim that the deployed Firebase rules or native notifications are working.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import base64

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
IMAGE=Path('/tmp/crodyto-layout-image.png')
IMAGE.write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9XPHbEcAAAAASUVORK5CYII='))

def box(page, selector):
    return page.locator(selector).first.bounding_box()

def assert_chat_layout(page, width, height, stage):
    dims=page.evaluate("""() => {
      const rect = sel => {
        const e=document.querySelector(sel);
        if(!e) return null;
        const r=e.getBoundingClientRect();
        return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};
      };
      const app=document.querySelector('.app-shell');
      const wrap=document.querySelector('.composer-wrap');
      return {
        shell:rect('.app-shell'), head:rect('.chat-header'),
        area:rect('.message-area'), composer:rect('.composer-wrap'),
        input:rect('#message-input'), send:rect('.send-button'),
        pending:rect('#pending-media:not([hidden])'),
        viewport:window.innerWidth, pageWidth:document.documentElement.scrollWidth,
        scrollArea:document.querySelector('.message-area')?.scrollHeight,
        areaClient:document.querySelector('.message-area')?.clientHeight,
        wrapScroll:wrap?.scrollWidth,wrapClient:wrap?.clientWidth,
        sending:document.querySelector('.send-button')?.disabled
      };
    }""")
    for prop in ['shell','head','area','composer','input','send']:
        assert dims[prop] and dims[prop]['w']>0 and dims[prop]['h']>0,(width,height,stage,prop,dims)
    assert dims['pageWidth']<=width+2,(width,height,stage,'horizontal body overflow',dims)
    assert dims['composer']['x']>=-1 and dims['composer']['right']<=width+2,(width,height,stage,'composer overflow',dims)
    assert dims['composer']['bottom']<=height+3,(width,height,stage,'composer below viewport',dims)
    assert dims['area']['bottom']<=dims['composer']['y']+3,(width,height,stage,'chat overlaps composer',dims)
    assert dims['send']['x']>=0 and dims['send']['right']<=width+2,(width,height,stage,'send cropped',dims)
    assert dims['send']['y']>=dims['composer']['y']-2 and dims['send']['bottom']<=dims['composer']['bottom']+2,(width,height,stage,'send outside composer',dims)
    assert dims['wrapScroll']<=dims['wrapClient']+2,(width,height,stage,'composer overflows internally',dims)
    return dims

with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(320,640),(360,740),(390,844),(560,750),(600,780),(768,840),(1024,768),(1440,900)]:
   ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<=390,device_scale_factor=1)
   page=ctx.new_page()
   errors=[]
   page.on('pageerror',lambda err:errors.append(str(err)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=14000)
   page.locator('[data-tab="chats"]:visible').first.click()
   page.locator('[data-action="open-chat"]:visible').first.click()
   expect(page.locator('#message-input')).to_be_visible(timeout=8000)
   before=assert_chat_layout(page,width,height,'open')
   page.locator('#message-input').fill('Crodyto layout send '+str(width))
   page.locator('.send-button:visible').click()
   expect(page.locator('.message-text',has_text='Crodyto layout send '+str(width))).to_be_visible(timeout=9000)
   expect(page.locator('#message-input')).to_have_value('',timeout=9000)
   long_message='LONG '+('unbrokencharacters'*24)
   page.locator('#message-input').fill(long_message)
   page.locator('.send-button:visible').click()
   expect(page.locator('.message-text',has_text='LONG')).to_be_visible(timeout=9000)
   assert_chat_layout(page,width,height,'long message')
   page.locator('#media-file').set_input_files(str(IMAGE))
   expect(page.locator('#pending-media')).to_be_visible()
   assert_chat_layout(page,width,height,'media draft')
   page.locator('#message-input').fill('Photo with layout caption')
   page.locator('.send-button:visible').click()
   expect(page.locator('.media-caption',has_text='Photo with layout caption')).to_be_visible(timeout=10000)
   expect(page.locator('#pending-media')).to_be_hidden()
   assert_chat_layout(page,width,height,'media sent')
   if width<=810:
    page.locator('[data-action="back"]:visible').first.click()
   page.locator('[data-tab="status"]:visible').first.click()
   page.locator('[data-action="create-status"]:visible').first.click()
   expect(page.locator('#status-text')).to_be_visible()
   page.locator('#status-text').fill('Status layout test '+str(width))
   page.locator('form[data-form="create-status"] button[type="submit"]').click()
   expect(page.locator('.dialog')).to_have_count(0,timeout=8000)
   page.locator('[data-action="view-status"][data-uid="me"]:visible').first.click()
   expect(page.locator('.status-viewer-dialog')).to_be_visible()
   activity=page.locator('.status-pullup-handle').first
   expect(activity).to_be_visible()
   activity.click()
   expect(activity).to_have_attribute('aria-expanded','true')
   content=page.locator('.status-pullup-content').first
   expect(content).to_be_visible()
   expect(content).to_contain_text('Viewed by')
   layout=page.evaluate("""() => {
      const dialog=document.querySelector('.status-viewer-dialog');
      const cards=document.querySelector('.status-cards');
      const content=document.querySelector('.status-pullup-content:not([hidden])');
      const a=dialog.getBoundingClientRect(),c=cards.getBoundingClientRect(),p=content.getBoundingClientRect();
      return {dialog:{x:a.x,y:a.y,w:a.width,h:a.height,bottom:a.bottom}, cards:{y:c.y,h:c.height,bottom:c.bottom},
        pull:{x:p.x,y:p.y,right:p.right,bottom:p.bottom},
        overflow:document.documentElement.scrollWidth, scrollable:getComputedStyle(cards).overflowY,
        maxHeight:getComputedStyle(cards).maxHeight
      };
   }""")
   assert layout['overflow']<=width+2,(width,height,'status page overflow',layout)
   assert layout['dialog']['x']>=-1 and layout['dialog']['x']+layout['dialog']['w']<=width+2,(width,height,'status dialog width',layout)
   assert layout['dialog']['bottom']<=height+3,(width,height,'status dialog clipped',layout)
   assert layout['cards']['h']>80 and layout['scrollable'] in ('auto','scroll'),(width,height,'no status scroll',layout)
   assert layout['maxHeight']=='none',(width,height,'nested status max-height regression',layout)
   assert layout['pull']['right']<=width+2,(width,height,'status activity panel right overflow',layout)
   activity.click()
   expect(content).to_be_hidden()
   assert not errors,(width,height,errors)
   print('PASS real Chromium layout / text Send / photo Send / Status activity',width,height,flush=True)
   ctx.close()
 finally:
  browser.close()
