# Optional local UI demo smoke test. Requires: pip install playwright; python -m playwright install chromium.
# This tests the sample-data UI only, not live Firebase or the Vite production build.
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
files=['src/lib/utils.js','src/calling.js','src/services/demo.js','src/ui.js']
code='\n'.join((root/f).read_text() for f in files)
code='\n'.join(line for line in code.splitlines() if not line.strip().startswith('import '))
code=code.replace('export const ','const ').replace('export function ','function ').replace('export async function ','async function ')
code=code.replace('import.meta.env?.VITE_ANDROID_APK_URL','undefined').replace('const paths={','const e=escapeHtml;\nconst paths={')
code+='\ncreateService().then(api=>createUI(document.getElementById("app"),api,{demo:true})).catch(console.error);'
with sync_playwright() as p:
 exe = which('chromium') or which('chromium-browser') or which('google-chrome')
 b=p.chromium.launch(headless=True,executable_path=exe,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1280,'height':850});errs=[]
 page.on('pageerror',lambda er:errs.append(str(er)))
 page.goto('about:blank');page.set_content('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="app"></div></body></html>')
 page.add_style_tag(content=(root/'src/style.css').read_text().replace("@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap');",''))
 page.add_script_tag(content="Object.defineProperty(window,'localStorage',{value:{getItem:()=>null,setItem:()=>{}},configurable:true});")
 page.add_script_tag(content=code);page.wait_for_timeout(500)
 def click(sel):page.locator(sel).first.click(timeout=5000);page.wait_for_timeout(120)
 assert 'Messages' in page.locator('body').inner_text()
 click('[data-action="find-friend"]')
 page.locator('#find-handle').fill('taradas');click('form[data-form="find-user"] button[type=submit]')
 assert 'Tara Das' in page.locator('.dialog').inner_text()
 click('[data-action="send-request"]')
 click('[data-action="tab"][data-tab="requests"]')
 click('[data-action="accept-request"]')
 assert 'Tara Das' in page.locator('.sidebar-content').inner_text() or page.locator('.sidebar-content').inner_text().startswith('PENDING REQUESTS')
 click('[data-action="tab"][data-tab="chats"]')
 click('[data-action="new-group"]')
 page.locator('#group-title').fill('Weekend crew')
 page.locator('input[name="member"]').first.check()
 click('form[data-form="new-group"] [type=submit]')
 assert 'Weekend crew' in page.locator('.sidebar-content').inner_text()
 click('[data-action="open-chat"]')
 page.locator('#message-input').fill('<script>alert(1)</script>')
 click('#message-form [type=submit]')
 assert page.locator('.message-text script').count()==0
 page.locator('#message-input').fill('Delete this later')
 click('#message-form [type=submit]')
 click('[data-action="message-actions"]')
 click('.dialog [data-action="react"]')
 assert page.locator('.reaction').count()>0
 click('[data-action="message-actions"]')
 click('.dialog [data-action="edit-message"]')
 page.locator('form[data-form="edit-message"] textarea').fill('Edited, looks great')
 click('form[data-form="edit-message"] [type=submit]')
 assert 'Edited, looks great' in page.locator('.message-list').inner_text()
 click('[data-action="tab"][data-tab="settings"]')
 click('[data-action="theme"]')
 assert page.locator('html').get_attribute('data-theme')=='dark'
 click('[data-action="blocked-list"]')
 assert 'There are no blocked users' in page.locator('.dialog').inner_text()
 click('.dialog-close')
 click('[data-action="profile"]')
 page.locator('#profile-name').fill('Alex M.')
 click('form[data-form="profile"] [type=submit]')
 assert 'Alex M.' in page.locator('.user-mini').inner_text()
 click('[data-action="logout"]')
 assert page.locator('form[data-form="send-otp"]').count()==1
 page.locator('#signin-email').fill('example@gmail.com')
 click('form[data-form="send-otp"] [type=submit]')
 page.locator('#signin-otp').wait_for(state='visible',timeout=3000)
 assert page.locator('#signin-otp').count()==1
 page.locator('#signin-otp').fill('123456')
 click('form[data-form="verify-otp"] [type=submit]')
 assert page.locator('.app-shell').count()==1
 print('PASS: auth preview, search, friend request, accept, groups, send, HTML escaping, reactions, edit, theme, blocked, profile, sign-out, OTP sign-in')
 print('Page errors:',errs)
 assert not errs,errs
 b.close()
