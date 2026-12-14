"""Shared Playwright helpers: serve www/ from the same virtual origin the Android shell uses."""
import os,mimetypes,json
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','www')
ORIGIN='https://appassets.androidplatform.net'
GL=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl"]
def serve(page,ext_log,overrides=None):
    overrides=overrides or {}
    def h(route):
        u=route.request.url
        if not u.startswith(ORIGIN):
            ext_log.append(u);return route.abort()
        p=u[len(ORIGIN):].split('?')[0] or '/'
        if p=='/':p='/index.html'
        if p in overrides:return route.fulfill(status=200,body=overrides[p],content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
        f=os.path.join(ROOT,p.lstrip('/'))
        if not os.path.isfile(f):return route.fulfill(status=404,body='nf')
        route.fulfill(status=200,body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
    page.route('**/*',h)
def open_game(p,w=1280,h=720,touch=False,init=None,overrides=None,ua=None):
    b=p.chromium.launch(args=GL)
    ctx=b.new_context(bypass_csp=True,viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,user_agent=ua,device_scale_factor=1)
    pg=ctx.new_page();logs=[];ext=[]
    pg.on('console',lambda m:logs.append(m.type+': '+m.text) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:logs.append('PAGEERROR '+str(e)))
    if init:pg.add_init_script(init)
    serve(pg,ext,overrides);pg.goto(ORIGIN+'/index.html')
    return b,pg,logs,ext
def wait_menu(pg,t=60000):pg.wait_for_function("window.__ic&&window.__ic.G&&window.__ic.G.mode==='menu'",timeout=t)
