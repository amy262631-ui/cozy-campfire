import base64,io,json
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
im=lambda b:np.asarray(Image.open(io.BytesIO(base64.b64decode(b))).convert('RGBA')).astype(int)
out={}
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files'])
  for v in('old','new'):
    g=b.new_page();g.on('pageerror',lambda e:print(v,'ERR',str(e)[:200]));g.goto(f'file:///tmp/aud/{v}.html')
    L=g.evaluate('()=>ids()');out[v]={}
    for id,zh,ct in L:
      a=g.evaluate('([i,c])=>shot(i,c)',[id,0])
      if not a: continue
      A=im(a);m=A[...,3]>40;R=[]
      for c in (1,3,5):
        x=g.evaluate('([i,c])=>shot(i,c)',[id,c])
        X=im(x);d=(np.abs(X[...,:3]-A[...,:3]).sum(-1)>36)&m;R.append(round(float(d.sum()/max(1,m.sum())),2))
      out[v][id]=[zh,ct,R]
json.dump(out,open('/tmp/aud/r.json','w'))
O,N=out['old'],out['new'];print(len(O),len(N))
bad=[(i,O[i],N.get(i)) for i in O if i not in N or (O[i][1]!=N[i][1]) or max(O[i][2])-max(N[i][2])>.18]
for i,o,n in sorted(bad,key=lambda q:-(max(q[1][2])-max(q[2][2] if q[2] else [0]))):print(i,o[0],'舊',o[1],o[2],'新',n and n[1:],)
