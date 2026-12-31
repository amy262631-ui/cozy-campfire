src=open('/tmp/shot/zz3.py').read();i=src.index("import math\nfor z in (g,h)");exec(src[:i])
b3,k=op('prof3','3.3.3.3');k.on('pageerror',lambda e:errs.append(str(e)[:300]));k.wait_for_timeout(3000);clear(k)
k.evaluate("()=>{document.getElementById('login-card')?.remove();[...document.querySelectorAll('button')].find(b=>b.innerText.includes('去逛逛')||b.innerText.includes('開始'))?.click()}")
A=(g,h,k)
for z in A: z.on('console',lambda m:('❌' in m.text) and errs.append(m.text))
for z in A: z.evaluate("()=>__cozy.roomMgr.switchTo('maze',()=>__cozy.net.switchRoom('maze',{x:0,z:7,ry:0}),{force:true})")
g.wait_for_timeout(8000)
for z in A: clear(z)
ID=[z.evaluate("()=>__cozy.net.id") for z in A]
P="()=>[+__cozy.player.position.x.toFixed(1),+__cozy.player.position.z.toFixed(1)]"
SET="([x,z])=>{const p=__cozy.player;p.position.x=x;p.position.z=z}"
for z,x in zip(A,(0,1.2,2.2)): z.evaluate(SET,[x,-77]);z.evaluate("()=>{__cozy.roomMgr.current.stage=2}")
g.wait_for_timeout(18000);[clear(z) for z in A];print('按鈕',[z.evaluate("()=>{const b=document.querySelector('.hand-btn');return [b.hidden,b.innerText]}") for z in A])
g.evaluate("()=>document.querySelector('.hand-btn').click()");g.wait_for_timeout(500);g.screenshot(path='hh0.png')
print('選單',g.evaluate("()=>document.querySelector('.modal-box')?.innerText"))
g.evaluate("i=>document.querySelector(`[data-d=lead][data-id=\"${i}\"]`).click()",ID[1]);h.wait_for_timeout(900);h.screenshot(path='hh1.png');print('問',h.evaluate("()=>document.querySelector('.share-pop')?.innerText"))
h.evaluate("()=>document.querySelector('.share-pop .sp-go').click()");h.wait_for_timeout(1500)
print('牽起來',[z.evaluate("()=>[...__cozy.remotes.players.values()].map(r=>r.hd??0).filter(Boolean).length") for z in A])
k.evaluate("()=>document.querySelector('#emote-hand').click()");k.wait_for_timeout(400);k.evaluate("i=>document.querySelector(`[data-j=\"${i}\"]`).click()",ID[1]);g.wait_for_timeout(1200);print('k問',TT(k) if 0 else '',k.evaluate("()=>[...document.querySelectorAll('.toast')].map(e=>e.innerText).slice(-2)"),g.evaluate("()=>{const b=document.querySelector('.share-pop.happy .sp-go');b?.click();return b?.parentElement.innerText}"));h.wait_for_timeout(1500);print('都牽了',[z.evaluate("()=>[...__cozy.remotes.players.values()].map(r=>r.hd??0).filter(Boolean).length") for z in A])
q=json.load(open('/tmp/route.json'))
WALK="""([P,sp])=>{const p=__cozy.player;let i=0;window.__done=0;const W=setInterval(()=>{__cozy.input?.markActive?.();dispatchEvent(new KeyboardEvent('keydown',{code:'F13'}));let s=sp*.033;while(s>0&&i<P.length){const dx=P[i][0]-p.position.x,dz=P[i][1]-p.position.z,d=Math.hypot(dx,dz);if(d<=s){s-=d;p.position.x=P[i][0];p.position.z=P[i][1];i++}else{p.position.x+=dx/d*s;p.position.z+=dz/d*s;p.rotationY=Math.atan2(dx,dz);s=0}}if(i>=P.length){clearInterval(W);window.__done=1}},33)}"""
REC="W=>{window.__w=0;window.__n=0;setInterval(()=>{const p=__cozy.player.position;window.__n++;if(W.some(w=>p.x>w.minX&&p.x<w.maxX&&p.z>w.minZ&&p.z<w.maxZ))window.__w++},50)}"
for z in (h,k): z.evaluate(REC,q['W'])
for st in (2,):
 g.evaluate(WALK,[q['out'][st],5.2]);mx=[0,0]
 for t in range(330):
  g.wait_for_timeout(1000)
  ps=[z.evaluate(P) for z in A];d=[math.dist(ps[0],ps[1]),math.dist(ps[1],ps[2])];mx=[max(a,b) for a,b in zip(mx,d)]
  if t==25: g.screenshot(path=f'hs{st}.png');h.screenshot(path=f'ht{st}.png')
  if g.evaluate("()=>window.__done"): break
 g.wait_for_timeout(2500)
 print('關',st+1,'秒',t,'位置',[z.evaluate(P) for z in A],'最遠',[round(x,1) for x in mx],'過關',[z.evaluate("()=>[__cozy.roomMgr.current.stage,__cozy.roomMgr.current.starsOn]") for z in A],'在牆裡',[z.evaluate("()=>[window.__w,window.__n]") for z in (h,k)])
g.screenshot(path='hh2.png')
print('錯誤',errs);srv.kill();os._exit(0)