exec(open('/tmp/shot/base2.py').read())
import time as _t
SID=os.environ['SID'];HH=os.environ['HH'] # 開始那一刻
now=lambda z=g:z.evaluate("()=>new Date().toLocaleString('sv',{timeZone:'Asia/Taipei'})")
t0=int(__import__('datetime').datetime.fromisoformat(HH+'+08:00').timestamp()*1000)
left=lambda:(t0-g.evaluate("()=>Date.now()"))/1000
def until(s): # 開始後 s 秒（負的＝之前）
 w=left()+s
 if w>0: g.wait_for_timeout(int(w*1000))
LOG="()=>{window.__e=[];const n=()=>new Date().toLocaleTimeString('sv',{timeZone:'Asia/Taipei'});for(const k of ['nySoon','nyCount','nyShow','nyShowAll','rainbowFire'])__cozy.net.socket.on(k,d=>__e.push(k+' '+JSON.stringify(d)+' @'+n()));window.__big=[];const b=document.querySelector('.ny-count');new MutationObserver(()=>{const s=b.hidden?'(收起)':b.textContent;if(__big.at(-1)?.split(' @')[0]!==s)__big.push(s+' @'+n())}).observe(b,{childList:true,subtree:true,attributes:true});window.__fw=0;setInterval(()=>{if(__cozy.newYear._fw.on&&!__fw){__fw=1;__e.push('🎆畫面開始放 @'+n())}if(!__cozy.newYear._fw.on&&__fw===1){__fw=2;__e.push('🎆畫面結束 @'+n())}},100)}"
S="()=>{let n=0;__cozy.scene.traverse(o=>{if(o.isPoints&&o.visible&&o.renderOrder===5&&o.material.size>.7&&!o.frustumCulled)n++});return {在:__cozy.roomMgr.current?.id,放煙火:__cozy.newYear._fw.on,天上幾朵:n,彩虹火:(__cozy.forest?.campfire?.rainbowUntil||0)>Date.now()}}"
for z in (g,h): z.evaluate("()=>{window.__tk=[];__cozy.net.socket.on('trash',d=>{const l=(d.list||[]).filter(x=>x.item==='nygift');if(l.length)window.__tk=l})}")
goto('forest_main');goto('lake_dock',0,-14,zs=(h,));clear(h)
bx,bz=math.sin(-.78)*3.9,math.cos(-.78)*3.9
tp(g,bx*1.3,bz*1.3,2.36);g.wait_for_timeout(3500);E(g)
for z in (g,h): z.evaluate(LOG);TT(z)
print('準備好',now(),'還剩',round(left()),'秒')
until(-290);print('公告',now(),TT(g)[-3:],'|',TT(h)[-3:]);g.screenshot(path=f'nf{SID}0.png')
until(-7);g.screenshot(path=f'nf{SID}1.png');h.screenshot(path=f'nf{SID}2.png')
until(2);g.screenshot(path=f'nf{SID}3.png');until(9);print('9秒後',now(),g.evaluate(S),h.evaluate(S));g.screenshot(path=f'nf{SID}4.png');h.screenshot(path=f'nf{SID}5.png')
until(24)
print('禮物盒',now(),'個數',g.evaluate("()=>__tk.length"),TT(g)[-3:]);g.screenshot(path=f'nf{SID}6.png')
for b in g.evaluate("()=>__tk.slice(0,4)"):
 tp(g,b['x'],b['z']+.3,3.14);g.wait_for_timeout(3700);print(' 撿',RQ(g,'pickTrash',{'k':b['k']}))
goto('mist_forest',0,2,zs=(h,));print('去別的地方',h.evaluate(S))
goto('lake_dock',0,-14,zs=(h,));print('回湖畔',h.evaluate(S))
h.reload();h.wait_for_function("window.__cozy&&window.__cozy.net.online",timeout=90000);h.wait_for_timeout(9000);clear(h);print('重新整理',now(),h.evaluate(S));goto('forest_main',2,5,zs=(h,));print('補看',h.evaluate(S));h.screenshot(path=f'nf{SID}7.png')
until(188);print('結束後',now(),g.evaluate(S),h.evaluate(S));g.screenshot(path=f'nf{SID}8.png')
print('g 收到',*g.evaluate("()=>__e"),sep='\n  ');print('大字',g.evaluate("()=>__big"))
print('錯誤',errs);print(os.popen('grep -a "跨年\\|rror" /tmp/srv.log | tail -8').read());srv.kill();os._exit(0)
