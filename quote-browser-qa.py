from pathlib import Path
from playwright.sync_api import sync_playwright
origin='https://ashcore.my'
root=Path(__file__).resolve().parent
challenge='''window.turnstile={render:()=>1,remove:()=>{},getResponse:()=>'fixture-token',reset:()=>{}};window.ashcoreQuoteReady();'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'])
 for width in (1440,390,320):
  page=browser.new_page(viewport={'width':width,'height':900})
  errors=[];requests=[];state={'status':200,'json':{'received':True,'confirmation':True}}
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route(origin+'/',lambda r:r.fulfill(path=str(root/'index.html'),content_type='text/html; charset=utf-8'))
  page.route(origin+'/quote-form.js',lambda r:r.fulfill(body=(root/'quote-form.js').read_text().replace('CONFIGURE_TURNSTILE_SITE_KEY','sitekey-test'),content_type='application/javascript'))
  page.route(origin+'/quote-form.css',lambda r:r.fulfill(path=str(root/'quote-form.css'),content_type='text/css'))
  page.route('https://challenges.cloudflare.com/**',lambda r:r.fulfill(body=challenge,content_type='application/javascript'))
  def submit(r):
   requests.append(r.request.post_data_json)
   r.fulfill(status=state['status'],json=state['json'])
  page.route(origin+'/api/quote',submit)
  page.goto(origin+'/')
  for language,code,expected in [('English','en','Enquiry received.'),('Bahasa Melayu','ms','Pertanyaan anda telah diterima.')]:
   page.get_by_role('button',name=language,exact=True).click()
   form=page.locator('.quote-live-form')
   form.wait_for()
   assert page.evaluate('document.documentElement.scrollWidth')==width
   assert page.locator('#quote a[href^="mailto:"]').is_visible()
   assert page.get_by_role('link',name='WhatsApp').is_visible()
   form.locator('button').click()
   assert len(requests)==(0 if code=='en' else 1)
   form.locator('[name=business]').fill('Synthetic business')
   form.locator('[name=email]').fill('example@example.test')
   form.locator('[name=entity]').select_option('sdn')
   form.locator('[name=service]').select_option('monthly')
   form.locator('button').click()
   form.get_by_role('status').get_by_text(expected,exact=False).wait_for()
   assert requests[-1]['lang']==code and requests[-1]['token']=='fixture-token'
   assert not errors,errors
  state['status']=503;state['json']={'error':'unavailable'}
  f=page.locator('.quote-live-form')
  f.locator('[name=business]').fill('Retry sample')
  f.locator('[name=email]').fill('example@example.test')
  f.locator('[name=entity]').select_option('enterprise')
  f.locator('[name=service]').select_option('yearend')
  f.locator('button').click()
  f.get_by_role('status').get_by_text('Kami tidak dapat mengesahkan',exact=False).wait_for()
  assert f.locator('[name=business]').input_value()=='Retry sample'
  before=requests[-1]['id']
  state['status']=200;state['json']={'received':True,'confirmation':False}
  f.locator('button').click()
  f.get_by_role('status').get_by_text('E-mel pengesahan tidak dapat dihantar',exact=False).wait_for()
  assert requests[-1]['id']==before
  print(width,'English/Malay form, fallback, validation, and delivery states passed',flush=True)
  page.close()
 browser.close()
