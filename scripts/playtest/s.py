import sys,base64,json
from playwright.sync_api import sync_playwright as P
tag=sys.argv[1];acts=sys.argv[2] if len(sys.argv)>2 else 'ci'
SNAP='''([cam,at,w,h,fov])=>{const c=window.__cozy;const C=c.camera.clone();C.aspect=w/h;C.fov=fov;C.position.set(...cam);C.updateProjectionMatrix();C.lookAt(...at);C.updateMatrixWorld(true);const r=c.renderer;const T=r.getSize(new (c.player.position.constructor)());const s={x:T.x,y:T.y},pr=r.getPixelRatio();r.setPixelRatio(1);r.setSize(w,h,false);r.render(c.scene,C);const d=r.domElement.toDataURL('image/jpeg',.92);const info={calls:r.info.render.calls,tri:r.info.render.triangles};r.setPixelRatio(pr);r.setSize(s.x,s.y,false);return [d,info]}'''
with P() as p:
 b=p.chromium.launch_persistent_context('/tmp/shot/prof',executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'],viewport={'width':390,'height':844},locale='zh-TW',has_touch=False)
 g=b.pages[0];g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:print('C',m.text[:200]) if m.type=='error' and 'net::' not in m.text and 'Failed to load' not in m.text else 0)
 g.goto('http://localhost:3999/?debug&xmas=1');g.wait_for_function("window.__cozy&&window.__cozy.net.online",timeout=60000);g.wait_for_timeout(5000)
 def snap(n,cam,at,w=900,h=700,fov=40):
  d,i=g.evaluate(SNAP,[cam,at,w,h,fov]);open(f'/tmp/shot/{tag}_{n}.jpg','wb').write(base64.b64decode(d.split(',')[1]));print(n,i)
 if 'c' in acts:
  g.evaluate("()=>{const c=__cozy;c.goHome()}");g.wait_for_timeout(5000)
  g.evaluate("()=>{const c=__cozy;c.teleportToPlot&&0;c.roomMgr.switchTo('campground',()=>c.net.switchRoom('campground',{x:0,z:0,ry:0}),{force:true})}");g.wait_for_timeout(7000)
  P0=g.evaluate("()=>{const p=__cozy.player;return [__cozy.roomMgr.current.id,p.position.x,p.position.y,p.position.z,p.group?p.group.rotation.y:0]}");print(P0)
  L=json.loads(open('/tmp/shot/plots.json').read())
  for n in [1,2,4]:
   q=L[n-1] if False else L[n]
   import math
   fx,fz=math.sin(q['ry']),math.cos(q['ry']);rx,rz=math.cos(q['ry']),-math.sin(q['ry'])
   for nm,fw,rt,y in (('front',10,2.5,3.8),('top',4,0,15)):
    snap(f'camp{n}{nm}',[q['x']+fx*fw+rx*rt,y,q['z']+fz*fw+rz*rt],[q['x'],1.2,q['z']])
 if 'i' in acts:
  g.evaluate("()=>__cozy.goHome()");g.wait_for_timeout(6000)
  print(g.evaluate("()=>[__cozy.roomMgr.current.id,JSON.stringify(__cozy.rooms.home.gadgets.map(q=>[q.id,+q.x.toFixed(2),+q.z.toFixed(2)]))]"))
  k=float(sys.argv[3]) if len(sys.argv)>3 else 1
  snap('in',[0,6.2*k,11*k],[0,1.1,-.6*k],900,760)
  for t in sys.argv[4].split(',') if len(sys.argv)>4 else []:
   id,ms=t.split(':')
   g.evaluate("(id)=>{const q=__cozy.rooms.home.gadgets.find(q=>q.id===id);q.mesh.userData.pop()}",id)
   for m in ms.split('/'):
    # 逐格推動畫
    g.evaluate("(m)=>new Promise(r=>setTimeout(r,m))",int(m));q=g.evaluate("(id)=>{const q=__cozy.rooms.home.gadgets.find(q=>q.id===id);return [q.x,q.z]}",id)
    snap(f'{id}{m}',[q[0]+(.7 if q[0]>1 else 0),1.9,q[1]+(1.9 if q[0]>1 else 2.4)],[q[0]+(.8 if q[0]>1 else 0),.85,q[1]-(0 if q[0]>1 else .6)],420,420)
 if 'u' in acts:
  g.evaluate("()=>__cozy.goHome()");g.wait_for_timeout(5000);g.evaluate("()=>{const q=__cozy.rooms.home.gadgets[0];__cozy.player.position.set(q.x,0,q.z+.3)}");g.wait_for_timeout(1500);g.keyboard.press('e');g.wait_for_timeout(3600);g.screenshot(path=f'/tmp/shot/{tag}_ui.png')
 b.close()
