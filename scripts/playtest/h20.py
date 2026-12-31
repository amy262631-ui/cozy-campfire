exec(open('/tmp/shot/base2.py').read())
import threading,queue
OV="()=>{const r=__cozy.renderer,k=__cozy.camera;const OR=r.render.bind(r);r.render=(s,q)=>{if(q===k&&window.VC){k.position.set(...VC[0]);k.lookAt(...VC[1]);k.updateMatrixWorld(true)}return OR(s,q)}}"
def vc(z,c,a): z.evaluate("v=>{window.VC=v}",[c,a])
goto('forest_main');tp(g,-1,8.4,3.14);tp(h,-.2,9.6,3.14);g.wait_for_timeout(3500)
bp=subprocess.Popen(['node','/tmp/shot/bots20.mjs',g.evaluate("()=>__cozy.net.id")],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
Qo=queue.Queue();threading.Thread(target=lambda:[Qo.put(l.strip()) for l in bp.stdout],daemon=True).start()
def bot(c,ms=1500):
 if c: bp.stdin.write(c+'\n');bp.stdin.flush()
 g.wait_for_timeout(ms);o=[]
 while not Qo.empty():o.append(Qo.get()[:300])
 return o
o=[]
for _ in range(20):
 o+=bot('',1000)
 if any(x.startswith('IDS') for x in o):break
ids=[x for x in o if x.startswith('IDS')][0][4:].split(',');print('假人',len(ids))
g.wait_for_timeout(2500)
print('牽第一個',RQ(g,'handAsk',{'to':ids[0],'dir':'lead'}));g.wait_for_timeout(1500)
h.wait_for_timeout(600);print('h看到按鈕',h.evaluate("()=>[...document.querySelectorAll('.hand-join')].filter(b=>!b.hidden).map(b=>b.textContent)"));h.screenshot(path='h20a.png')
print(bot('join 1 6',2500))
g.evaluate("()=>{const fs=__cozy.remotes.players;let i=0;for(const r of fs.values())if(!r.npc)r.character.setOutfit([{hair:'wig_wavy',head:'ny_2027',coat:'chef_coat'},{head:'chef_hat',apron:'apron_tea',coat:'chef_coat'},{hair:'wig_bun',back:'pack_red'},{hair:'wig_scholar',coat:'scholar_robe'}][i++%4])}")
for z in (g,h): z.evaluate(OV)
n=0
for _ in range(14):
 if g.evaluate("()=>{const b=document.querySelector('.share-pop.happy .sp-go');if(!b)return 0;window.__pt=document.querySelector('.share-pop.happy').innerText;b.click();return 1}"):n+=1
 if n==1 and _<3: print('跳出',g.evaluate("()=>__pt"))
 g.wait_for_timeout(700)
print('按了幾次好',n,bot('info'))
g.evaluate("()=>document.querySelector('#emote-hand').click()");g.wait_for_timeout(500);g.screenshot(path='h20b.png')
g.evaluate("()=>document.querySelector('[data-open]').click()");g.wait_for_timeout(900);print('開關',g.evaluate("()=>document.querySelector('[data-open]').textContent"));g.screenshot(path='h20c.png');clear(g);closeM(g)
h.evaluate("i=>{const b=__cozy.bubbles??null;}",0)
h.wait_for_timeout(500);h.screenshot(path='h20p1.png')
g.evaluate("()=>{const i=document.querySelector('#chat-input,.chat-input input,input[maxlength=\"40\"]');window.__ci=!!i;__cozy.net.socket.emit('chat','大家快來牽手，一起去看煙火！')}");h.wait_for_timeout(1500);h.screenshot(path='h20p2.png')
print('按加入',h.evaluate("()=>{const b=[...document.querySelectorAll('.hand-join')].find(b=>!b.hidden);b?.click();return b?.textContent}"));h.wait_for_timeout(1800)
print(bot('join 6 18',3000));print('第21個',bot('join 18 19',2000),bot('info'))
G="""()=>{const A=[...__cozy.remotes.players.values()],me=__cozy.player,id=__cozy.net.id;const P=new Map(A.map(r=>[r.id,r.pos]));P.set(id,me.position);window.__m={n:0,bad:0,max:0,sum:0,f:0,t:performance.now()};const lead=A.find(r=>r.ht)?.id??id;
clearInterval(window.__iv);window.__iv=setInterval(()=>{const m=__m;const M=[];for(const r of __cozy.remotes.players.values())if(r.hk)M[r.hk[1]]=r.pos;if(lead!==id&&!__cozy.remotes.get(lead))return;M[0]=lead===id?me.position:__cozy.remotes.get(lead).pos;for(let i=1;i<20;i++)if(!M[i]&&lead!==id)M[i]=me.position;for(let i=1;i<M.length;i++){if(!M[i]||!M[i-1])continue;const d=Math.hypot(M[i].x-M[i-1].x,M[i].z-M[i-1].z);m.n++;m.sum+=d;if(d>1.3)m.bad++;if(d>m.max){m.max=d;m.at=i}}},100)}"""
R="()=>({斷開:(__m.bad/__m.n*100).toFixed(1)+'%',平均:(__m.sum/__m.n).toFixed(2),最遠:__m.max.toFixed(2)+'@'+__m.at,n:__m.n,draw:__cozy.renderer.info.render.calls,tri:__cozy.renderer.info.render.triangles})"
W="""([P,sp])=>{const p=__cozy.player;let i=0;window.__done=0;let L=performance.now();const W=setInterval(()=>{const n=performance.now();let s=sp*Math.min(.3,(n-L)/1000);L=n;while(s>0&&i<P.length){const dx=P[i][0]-p.position.x,dz=P[i][1]-p.position.z,d=Math.hypot(dx,dz);if(d<=s){s-=d;p.position.x=P[i][0];p.position.z=P[i][1];i++}else{p.position.x+=dx/d*s;p.position.z+=dz/d*s;p.rotationY=Math.atan2(dx,dz);s=0}}if(i>=P.length){clearInterval(W);window.__done=1}},25)}"""
C=[[math.sin(a/12)*(7.4+.6*math.sin(a/3)),math.cos(a/12)*(7.4+.6*math.sin(a/3))] for a in range(2,150)]
g.evaluate(W,[C[:20],2.2]);g.wait_for_timeout(9000);bot('stop',300)
for z in (g,h): z.evaluate(G)
g.evaluate("()=>{const R=__cozy.remotes,o=R.update.bind(R);window.__rt=[];R.update=(...a)=>{const t=performance.now();o(...a);__rt.push(performance.now()-t)}}")
for sp in (3,5.1):
 for z in (g,h): z.evaluate("()=>{Object.assign(__m,{n:0,bad:0,max:0,sum:0})}")
 g.evaluate(W,[C[20:85] if sp==3 else C[85:],sp]);g.wait_for_timeout(6000);g.screenshot(path=f'h20d{sp}.png');h.screenshot(path=f'h20e{sp}.png')
 for _ in range(40):
  g.wait_for_timeout(500)
  if g.evaluate("()=>__done"):break
 print('每格花',g.evaluate("()=>{const a=__rt.splice(0).sort((x,y)=>x-y);return [a.length,a[a.length>>1]?.toFixed(2),[...__cozy.remotes.players.values()].filter(r=>r.calm).length]}"));print('速度',sp,'帶路的看',g.evaluate(R));print('   h 的看',h.evaluate(R),'h 排第',h.evaluate("()=>[__cozy.player.position.x.toFixed(1),__cozy.player.position.z.toFixed(1)]"))
g.wait_for_timeout(1500);print('停下',g.evaluate(R));L=g.evaluate("()=>{const p=__cozy.player.position,q=[...__cozy.remotes.players.values()].find(r=>r.hk?.[1]===8)?.pos;return [p.x,p.z,q.x,q.z]}")
mx,mz=(L[0]+L[2])/2,(L[1]+L[3])/2;m=math.hypot(mx,mz) or 1
vc(g,[mx+mx/m*7,4.2,mz+mz/m*7],[mx,.5,mz]);g.wait_for_timeout(700);g.screenshot(path='h20f.png')
vc(g,[mx+mx/m*3.2,1.5,mz+mz/m*3.2],[mx,.6,mz]);g.wait_for_timeout(700);g.screenshot(path='h20f2.png');g.evaluate("()=>{window.VC=null}")
print('中間放手',bot('off 4',1500));g.wait_for_timeout(1500);print('兩手',g.evaluate("()=>[...__cozy.remotes.players.values()].filter(r=>r.hk).length"))
g.evaluate("()=>__cozy.roomMgr.switchTo('lake_dock',()=>__cozy.net.switchRoom('lake_dock',{x:0,z:-14,ry:0}),{force:true})");g.wait_for_timeout(9000);print('換地圖',h.evaluate("()=>[__cozy.roomMgr.current.id,+__cozy.player.position.x.toFixed(1),+__cozy.player.position.z.toFixed(1)]"),g.evaluate("()=>[+__cozy.player.position.x.toFixed(1),+__cozy.player.position.z.toFixed(1)]"),bot('info',500))
g.wait_for_timeout(12000);print('沒跟來的放手',bot('info',500));h.screenshot(path='h20g.png')
h.evaluate("()=>document.querySelector('.hand-btn').click()");h.wait_for_timeout(1500);print('全放開',[z.evaluate("()=>[document.querySelector('.hand-btn').hidden,[...__cozy.remotes.players.values()].filter(r=>r.hk||r.ht||r.hd).length]") for z in (g,h)],TT(g)[-2:])
print('錯誤',errs);bp.kill();srv.kill();os._exit(0)
