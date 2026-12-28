"""📸 重拍商品實物圖 → public/pics/（o 造型、f 家具、y 門口、t 帳篷、r 釣竿）（在專案根目錄跑：python3 scripts/pics/run.py [只拍這幾個，例：o/wat_hat f/bath_tub]）
要先裝 playwright 和 Chrome；玩家和 Render 都用不到這支。"""
import base64, os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = f'{root}/public/pics'
for d in 'ofytrbd':
    os.makedirs(f'{out}/{d}', exist_ok=True)
tmp = tempfile.mkdtemp()
subprocess.run([f'{root}/node_modules/.bin/esbuild', f'{root}/scripts/pics/page.js', '--bundle', f'--outfile={tmp}/p.js', '--log-level=error', '--loader:.glb=dataurl', '--define:import.meta.env={}'], check=True)
open(f'{tmp}/i.html', 'w').write('<meta charset=utf8><script src=p.js></script>')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_page()
    g.on('pageerror', lambda e: print('ERR', e))
    g.goto(f'file://{tmp}/i.html')
    g.wait_for_function("document.title==='ok'", timeout=60000)
    keys = sys.argv[1:] or g.evaluate('window.list')
    size = 0
    for k in keys:
        try:
            url = g.evaluate('k=>window.take(k)', k)
        except Exception as e:
            print('❌', k, str(e)[:160])
            continue
        d = base64.b64decode(url.split(',')[1])
        open(f'{out}/{k}.webp', 'wb').write(d)
        size += len(d)
    b.close()
print(f'{len(keys)} 張，共 {size // 1024} KB')
