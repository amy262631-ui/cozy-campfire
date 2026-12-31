src=open('/tmp/shot/cny_f.py').read();H,R=src.split("srv=subprocess",1);exec(H);import math
v=open('/tmp/shot/vid').read().strip();f=D+f'p/{v}.json';q=json.load(open(f));q['pc']=500;q['bk']={**q.get('bk',{}),'corn':7};q.setdefault('fk',{})['3']=6;q.pop('osD',None);json.dump(q,open(f,'w'))
hs=json.load(open(D+'homes.json'));hs[v]['yard']={'own':['prank_box','cny_lion'],'on':None,'sm':['prank_box','cny_lion'],'dc':[]};hs[v]['tent']=True;hs[v]['inv']={'bug_house':1};hs[v]['items']=[{'i':'aquarium','x':3,'z':3,'r':0,'l':0,'fish':41},{'i':'tank_l','x':4,'z':3,'r':0,'l':0,'fish':49},{'i':'tank_round','x':5,'z':3,'r':0,'l':0,'fish':24}];hs[v].pop('bugH',None);json.dump(hs,open(D+'homes.json','w'))
q=json.load(open(f));q['bk']={'corn':3,'potato':1};q['dish']={'onsen_egg':1};q['cooked']={'roast_corn':1};q['pc']=9000;q['outfits']=['box_head','box_body'];q['wear']={};q['net']=1;q['gat']={};q['bk']={'blue_morpho':2,'rhino':1,'firefly':2,'snail':1,'atlas_moth':1};q['bugS']={'blue_morpho':1};q['bugM']={'blue_morpho':12.5};q.pop('osEgg',None);json.dump(q,open(f,'w'))
t=json.load(open(D+'totals.json'));t['onsen']={'n':int(os.environ.get('N0','0')),'who':{},'d':{'k':'','v':{}}};json.dump(t,open(D+'totals.json','w'))
exec("srv=subprocess"+R.split("b,g=op")[0])
errs=[];b,g=op('prof','1.1.1.1');g.on('pageerror',lambda e:errs.append(str(e)[:300]));g.wait_for_timeout(3500);clear(g)
g.evaluate("()=>{document.getElementById('login-card')?.remove();[...document.querySelectorAll('button')].find(b=>b.innerText.includes('去逛逛'))?.click()}")
b2,h=op('prof2','2.2.2.2');h.on('pageerror',lambda e:errs.append(str(e)[:300]));h.wait_for_timeout(3000);clear(h)
h.evaluate("()=>{document.getElementById('login-card')?.remove();[...document.querySelectorAll('button')].find(b=>b.innerText.includes('去逛逛')||b.innerText.includes('開始'))?.click();window.__s=[];__cozy.net.socket.on('onsen',d=>__s.push(d.n+'/'+d.stage));__cozy.net.socket.on('onsenStep',d=>__s.push('換段'+JSON.stringify(d)))}")
RQ=lambda z,ev,d:z.evaluate("([e,d])=>__cozy.net.request(e,d)",[ev,d])
def at(z,x,y): z.evaluate("([x,z])=>{__cozy.player.position.x=x;__cozy.player.position.z=z}",[x,y]);z.wait_for_timeout(900)
def E(z): z.evaluate("()=>__cozy.actions.handleAction('interact')");z.wait_for_timeout(700)
PO="()=>[__cozy.actions.state,+__cozy.player.position.x.toFixed(2),+__cozy.player.position.y.toFixed(2),+__cozy.player.position.z.toFixed(2),__cozy.roomMgr.current.interactHint(__cozy.actions)?.join('')]"

import math
for z in (g,h): z.evaluate("()=>__cozy.roomMgr.switchTo('campground',()=>__cozy.net.switchRoom('campground',{x:0,z:0,ry:0}),{force:true})")
g.wait_for_timeout(8000);clear(g);clear(h)
g.on('console',lambda m:('❌' in m.text) and errs.append(m.text))

GO="()=>{const c=__cozy;c.roomMgr.switchTo('lake_dock',()=>c.net.switchRoom('lake_dock',{x:-4,z:4.5,ry:0}),{force:true})}"
MEM="()=>[__cozy.renderer.info.memory.geometries,__cozy.renderer.info.memory.textures]"
CAM="([yaw,d,p])=>{const r=__cozy.cameraRig;r.yaw=r.target.yaw=yaw;r.distance=r.target.distance=d;r.pitch=r.target.pitch=p}"
def tp(x,z,ry): g.evaluate("([x,z,r])=>{const p=__cozy.player;p.position.x=x;p.position.z=z;p.rotationY=r}",[x,z,ry])

FB="()=>{const c=__cozy;c.roomMgr.switchTo('mist_forest',()=>c.net.switchRoom('mist_forest',{x:0,z:12,ry:0}),{force:true})}"
g.evaluate(FB);g.wait_for_timeout(7000);clear(g)
print('森林（應該都還沒換）',g.evaluate("()=>{const r=__cozy.rooms.mist_forest;return [r.gather.spots.filter(s=>s.plantId||s.mushId||s.bug?.model).length,r.gather.spots.length]}"),RQ(g,'gatherInfo',{}).get('air'))
s0=g.evaluate("()=>{const s=__cozy.rooms.mist_forest.gather.spots.find(s=>s.type=='mush');return [s.x,s.z]}");tp(s0[0],s0[1]+.8,math.pi);g.wait_for_timeout(1300);g.evaluate("()=>__cozy.actions.handleAction('interact')");g.wait_for_timeout(2500);print('採蘑菇',RQ(g,'gatherInfo',{})['basket']);g.screenshot(path='z1.png')
g.evaluate(GO);g.wait_for_timeout(8000);clear(g)
print('湖邊',g.evaluate("()=>[__cozy.roomMgr.current.id,__cozy.rooms.lake_dock.gather.spots.filter(s=>s.trinketId).length,__cozy.rooms.lake_dock.trash.count]"))
for x,z in ((-8.2,2.3),(-5,2.1)):
 b0=sum(RQ(g,'gatherInfo',{})['basket'].values());tp(x,z+.7,math.pi);g.wait_for_timeout(1300);g.evaluate("()=>__cozy.actions.handleAction('interact')");g.wait_for_timeout(2600);print('撿石頭',b0,'→',sum(RQ(g,'gatherInfo',{})['basket'].values()))
g.screenshot(path='z2.png')
g.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='📖 圖鑑')?.click()");g.wait_for_timeout(900)
for nm in ('造型','水中生物','採集','手作','垃圾','魚'):
 g.evaluate("n=>[...document.querySelectorAll('.dex-tabs button')].find(b=>b.textContent.trim().endsWith(n))?.click()",nm);g.wait_for_timeout(1500);print(nm,g.evaluate("()=>[document.querySelector('.fish-modal h2,.fish-modal-title,#fish-modal-title')?.textContent,document.querySelectorAll('.dex-pic').length,[...document.querySelectorAll('img')].filter(i=>i.complete&&i.src&&!i.naturalWidth).map(i=>i.src)]"))
g.evaluate("()=>__cozy.fishingUI.el.modal.classList.remove('show')")
for rm in ('forest_main','campground','lake_dock','campground'):
 g.evaluate("r=>{const c=__cozy;c.roomMgr.switchTo(r,()=>c.net.switchRoom(r,{x:0,z:6,ry:0}),{force:true})}",rm);g.wait_for_timeout(6500);print(rm,g.evaluate("()=>__cozy.roomMgr.current.id"),g.evaluate(MEM))
g.evaluate("()=>__cozy.goHome()");g.wait_for_timeout(8000);print('家',g.evaluate("()=>__cozy.roomMgr.current.id"));g.screenshot(path='z3.png')
R=[]
for k in range(5):
 g.evaluate("()=>{const c=__cozy;c.roomMgr.switchTo('campground',()=>c.net.switchRoom('campground',{x:0,z:6,ry:0}),{force:true})}");g.wait_for_timeout(4500);g.evaluate("()=>__cozy.goHome()");g.wait_for_timeout(4500);R.append([g.evaluate("()=>__cozy.roomMgr.current.id"),g.evaluate(MEM)])
print('進出帳篷',R);print('錯誤',errs);srv.kill();os._exit(0)
