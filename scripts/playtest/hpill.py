s=open('/tmp/shot/h20.py').read();i=s.index("print('按了幾次好'");j=s.index("print(bot('join 1 6'")
exec(s[:j].replace("h.wait_for_timeout(600)","h.wait_for_timeout(1200)"))
gid=g.evaluate("()=>__cozy.net.id")
def cam(d=3.4,y=1.5):
 a=h.evaluate("i=>{const p=__cozy.remotes.get(i).pos;return [p.x,p.z]}",gid);vc(h,[a[0]+.5,y,a[1]+d],[a[0],.95,a[1]]);h.wait_for_timeout(1500)
h.evaluate(OV);PB="()=>[...document.querySelectorAll('.hand-join')].filter(b=>!b.hidden).map(b=>[b.textContent,b.disabled,Math.round(b.getBoundingClientRect().top),Math.round(b.getBoundingClientRect().bottom)])"
cam();print('平常',h.evaluate(PB));h.screenshot(path='hp0.png')
h.evaluate("i=>{const r=__cozy.remotes.get(i);r.setRedPack(0,false,'大腳怪的朋友')||0;__cozy.remotes.setTitle(i,'bigfoot')}",gid)
tid=h.evaluate("async()=>0")
g.evaluate("()=>__cozy.net.socket.emit('chat','大家快來牽手，一起去看煙火！')");h.wait_for_timeout(1600);print('說話',h.evaluate(PB));h.screenshot(path='hp1.png')
print(bot('join 1 6',500));h.evaluate("()=>[...document.querySelectorAll('.hand-join')].find(b=>!b.hidden).click()");h.wait_for_timeout(500);print('按了',TT(h)[-2:])
n=0
for _ in range(16):
 n+=g.evaluate("()=>{const b=document.querySelector('.share-pop.happy .sp-go');if(!b)return 0;b.click();return 1}");g.wait_for_timeout(700)
print('好',n,bot('info'),'h',TT(h)[-2:],h.evaluate("()=>document.querySelector('.hand-btn').hidden"))
h.evaluate("()=>{window.VC=null}")
g.evaluate("""()=>{const p=__cozy.player;let t=0,L=performance.now();const W=setInterval(()=>{const n=performance.now(),dt=Math.min(.2,(n-L)/1000);L=n;t+=dt;p.position.x+=Math.sin(-2+t*.35)*3*dt;p.position.z+=Math.cos(-2+t*.35)*3*dt;p.rotationY=-2+t*.35;if(t>9)clearInterval(W)},25)}""")
g.wait_for_timeout(5000);h.screenshot(path='hp2.png');g.screenshot(path='hp3.png');g.wait_for_timeout(7000)
print('h 離帶路',h.evaluate("i=>{const a=__cozy.remotes.get(i).pos,b=__cozy.player.position;return Math.hypot(a.x-b.x,a.z-b.z).toFixed(2)}",gid),'排第',h.evaluate("()=>[...__cozy.remotes.players.values()].map(r=>r.hk?.[1]).filter(Boolean).sort((a,b)=>a-b).join()"));h.screenshot(path='hp4.png')
# 自己動就放手、重新整理後看得到隊伍
h.keyboard.down('KeyS');h.wait_for_timeout(1500);h.keyboard.up('KeyS');h.wait_for_timeout(800);print('自己動',TT(h)[-1:],h.evaluate("()=>[...__cozy.remotes.players.values()].filter(r=>r.hk).length"))
h.reload();h.wait_for_function("window.__cozy&&window.__cozy.net.online",timeout=90000);h.wait_for_timeout(6000);print('後來才進來的人看到',h.evaluate("()=>[...__cozy.remotes.players.values()].filter(r=>r.hk||r.ht).map(r=>r.ht?'帶路'+r.ht:r.hk[1])"))
print('錯誤',errs);bp.kill();srv.kill();os._exit(0)
