#!/usr/bin/env python3
"""Desktop viewport coverage, full theme consistency and responsive navigation."""
import os
from playwright.sync_api import sync_playwright,expect

BASE=os.environ.get('CRODYTO_SMOKE_URL','http://127.0.0.1:4173/?demo=1')
with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True,args=['--no-sandbox'])
 try:
  for width,height in [(811,700),(1024,768),(1280,600),(1365,850),(1920,1080),(2560,1440)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=False)
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda error:errors.append(str(error)))
   page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.app-shell')).to_be_visible(timeout=12000)
   layout=page.evaluate("""() => {
      const rect=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right}};
      return {screen:{w:innerWidth,h:innerHeight},
       shell:rect('.app-shell'),rail:rect('.rail'),side:rect('.sidebar'),chat:rect('.conversation'),
       pageWidth:document.documentElement.scrollWidth,chatDisplay:getComputedStyle(document.querySelector('.conversation')).display}
    }""")
   assert abs(layout['shell']['x'])<1 and abs(layout['shell']['y'])<1,(width,layout)
   assert abs(layout['shell']['w']-width)<2,(width,layout)
   assert abs(layout['shell']['h']-height)<2,(width,layout)
   assert abs(layout['chat']['right']-width)<2,(width,layout)
   assert abs(layout['side']['x']-layout['rail']['right'])<2,(width,layout)
   assert abs(layout['chat']['x']-layout['side']['right'])<2,(width,layout)
   assert layout['rail']['w']>=60 and layout['side']['w']>=275 and layout['chat']['w']>=280,(width,layout)
   assert layout['chatDisplay']!='none',(width,layout)
   assert layout['pageWidth']<=width+1,(width,layout)
   expect(page.locator('[data-action="toggle-fullscreen"]')).to_be_visible()
   # Actual browser fullscreen is available by a user click, with an explicit Exit state.
   if width==1365:
    page.locator('[data-action="toggle-fullscreen"]').click()
    expect(page.locator('[data-action="toggle-fullscreen"]')).to_have_attribute('aria-pressed','true',timeout=5000)
    page.locator('[data-action="toggle-fullscreen"]').click()
    expect(page.locator('[data-action="toggle-fullscreen"]')).to_have_attribute('aria-pressed','false',timeout=5000)
   if height<=600:
    page.locator('[data-tab="chats"]:visible').first.click()
    expect(page.locator('.sidebar .chat-list')).to_be_visible()
    assert page.evaluate("""() => {
       const side=document.querySelector('.sidebar-content');
       return getComputedStyle(side).overflowY==='auto' && side.getBoundingClientRect().height > 0;
     }"""),'Home chat inbox should be scrollable on short laptop screens'
   # Theme applies to every desktop pane, not only the sidebar.
   initial=page.evaluate("""() => ({
     rail:getComputedStyle(document.querySelector('.rail')).backgroundImage,
     sidebar:getComputedStyle(document.querySelector('.sidebar')).backgroundColor,
     chat:getComputedStyle(document.querySelector('.conversation')).backgroundColor,
     body:getComputedStyle(document.body).backgroundColor
   })""")
   page.locator('[data-action="account-menu"]:visible').first.click()
   page.locator('.dialog [data-action="account-settings"]').first.click()
   page.locator('[data-action="theme"]:visible').first.click()
   expect(page.locator('html')).to_have_attribute('data-theme','dark')
   dark=page.evaluate("""() => ({
     rail:getComputedStyle(document.querySelector('.rail')).backgroundImage,
     sidebar:getComputedStyle(document.querySelector('.sidebar')).backgroundColor,
     chat:getComputedStyle(document.querySelector('.conversation')).backgroundColor,
     body:getComputedStyle(document.body).backgroundColor
   })""")
   for key in ('rail','sidebar','chat','body'):
    assert dark[key]!=initial[key],(width,'theme did not update',key,dark[key],initial[key])
   page.locator('[data-action="accent"]:visible').click()
   expect(page.locator('html')).to_have_attribute('data-accent','blue')
   blueRail=page.evaluate("() => getComputedStyle(document.querySelector('.rail')).backgroundImage")
   assert blueRail!=dark['rail'],(width,'accent did not update rail')
   # Routing leaves all 3 panels and the dark theme intact.
   page.locator('[data-tab="chats"]:visible').first.click()
   page.locator('[data-action="open-chat"]:visible').first.click()
   expect(page.locator('#message-input')).to_be_visible()
   expect(page.locator('html')).to_have_attribute('data-theme','dark')
   theme_colors=page.evaluate("""() => ({chat:getComputedStyle(document.querySelector('.conversation')).backgroundColor,sidebar:getComputedStyle(document.querySelector('.sidebar')).backgroundColor})""")
   assert theme_colors['chat']!=theme_colors['sidebar'],(width,theme_colors)
   assert not errors,(width,errors)
   print('PASS desktop',width,height,'full viewport, 3-pane alignment, light/dark/accent theme and chat routing')
   context.close()
  # Sign-in page must also use a coordinated theme across BOTH desktop halves.
  login_url=BASE.split('?')[0]
  previews={}
  for theme in ('light','dark'):
   context=browser.new_context(viewport={'width':1440,'height':900},is_mobile=False)
   context.add_init_script(f"localStorage.setItem('crodyto-theme','{theme}');")
   page=context.new_page()
   page.goto(login_url,wait_until='domcontentloaded',timeout=30000)
   expect(page.locator('.auth-layout')).to_be_visible(timeout=20000)
   expect(page.locator('.auth-left')).to_be_visible()
   expect(page.locator('.auth-right')).to_be_visible()
   expect(page.locator('html')).to_have_attribute('data-theme',theme)
   previews[theme]=page.evaluate("""() => {
    const left=document.querySelector('.auth-left'),right=document.querySelector('.auth-right');
    const a=left.getBoundingClientRect(),b=right.getBoundingClientRect();
    return {left:getComputedStyle(left).backgroundColor,right:getComputedStyle(right).backgroundImage,
     combinedWidth:b.right-a.left,fullHeight:document.querySelector('.auth-layout').getBoundingClientRect().height}
   }""")
   assert abs(previews[theme]['combinedWidth']-1440)<2,previews[theme]
   assert previews[theme]['fullHeight']>=899,previews[theme]
   context.close()
  assert previews['light']['left']!=previews['dark']['left'],previews
  assert previews['light']['right']!=previews['dark']['right'],previews
  print('PASS desktop login 1440px dark and light across both columns')
  # Reconfirm the small-phone UI did not regress to desktop columns.
  context=browser.new_context(viewport={'width':375,'height':812},is_mobile=True)
  page=context.new_page();page.goto(BASE,wait_until='domcontentloaded',timeout=30000)
  expect(page.locator('.mobile-nav')).to_be_visible()
  expect(page.locator('.rail')).to_be_hidden()
  page.locator('[data-tab="chats"]:visible').first.click()
  page.locator('[data-action="open-chat"]:visible').first.click()
  expect(page.locator('.conversation')).to_be_visible()
  expect(page.locator('#message-input')).to_be_visible()
  context.close()
 finally:
  browser.close()
