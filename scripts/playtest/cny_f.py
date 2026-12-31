import base64,re,sys,time,subprocess,os,json,datetime
from playwright.sync_api import sync_playwright as P
exec(re.search(r"SNAP='''.*?'''",open('/tmp/shot/s.py').read(),re.S).group(0))
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']
T0=sys.argv[1]
off=int(datetime.datetime.fromisoformat(T0+':00+08:00').timestamp()*1000-time.time()*1000)
os.system('P=$(pgrep -f "server/index.js"); [ -n "$P" ] && kill -9 $P; sleep 1')
D='/home/claude/cc-shop/server/data/'
if len(sys.argv)<3: os.system('python3 /tmp/shot/seed_f.py bell 8')
os.system("python3 -c \"import json;f='"+D+"totals.json';t=json.load(open(f));t.pop('ny',None);json.dump(t,open(f,'w'))\"")
srv=subprocess.Popen(['node','--import','/tmp/shot/shiftT.mjs','server/index.js'],cwd='/home/claude/cc-shop',env={**os.environ,'PORT':'3999','OFF':str(off)},stdout=open('/tmp/srv.log','w'),stderr=subprocess.STDOUT);time.sleep(5)
JS="(()=>{const D=Date,O=%d;globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+O)}static now(){return D.now()+O}}})()"%off
p=P().start()
def op(d,ip,loc='zh-TW'):
 b=p.chromium.launch_persistent_context('/tmp/shot/'+d,executable_path='/usr/bin/google-chrome',args=A,viewport={'width':390,'height':780},locale=loc,**({'has_touch':True,'is_mobile':True} if __import__('os').environ.get('TCH') and d!='prof' else {}),extra_http_headers={'x-forwarded-for':ip});b.add_init_script(JS)
 g=b.pages[0];g.on('pageerror',lambda e:print('ERR',d,e));g.goto('http://localhost:3999/?debug'+('' if loc=='zh-TW' else '&lang='+loc[:2]));g.wait_for_function("window.__cozy&&window.__cozy.net.online",timeout=90000);return b,g
def clear(g):
 g.evaluate("()=>{document.getElementById('login-card')?.remove();if(!document.querySelector('.hb-env'))document.querySelector('.modal-close,#modal-close,[data-close]')?.click()}")
def snap(g,n,cam,at,w=700,h=600,fov=40):
 d,i=g.evaluate(SNAP,[cam,at,w,h,fov]);open(f'/tmp/shot/c_{n}.jpg','wb').write(base64.b64decode(d.split(',')[1]));print(n,i)
