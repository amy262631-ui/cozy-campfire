exec(open('/tmp/shot/base2.py').read())
GO="([z])=>{document.querySelector('#zone-btn').click();return new Promise(r=>setTimeout(()=>{const b=document.querySelector(`.zone-chip[data-zone=\"${z}\"]`);b?.click();r(!!b)},700))}"
ST="()=>[__cozy.actions.state,__cozy.roomMgr.current?.id,document.querySelector('#zone-btn .cb-short')?.textContent,+__cozy.player.position.x.toFixed(1),+__cozy.player.position.z.toFixed(1)]"
SLOW="ms=>{const n=__cozy.net;n._o??=n.switchRoom.bind(n);n.switchRoom=async(...a)=>{await new Promise(r=>setTimeout(r,ms));return n._o(...a)}}"
def camp():
 for z in (g,h): z.evaluate("()=>__cozy.roomMgr.switchTo('campground',()=>__cozy.net.switchRoom('campground',{x:0,z:8,ry:0,zone:0}),{force:true})")
 g.wait_for_timeout(8000);clear(g);clear(h)
camp();print(g.evaluate(ST),h.evaluate(ST))
gid=g.evaluate("()=>__cozy.net.id")
for kind in ('bike','car'):
 tp(g,0,6,0);tp(h,.6,6.4,0);g.wait_for_timeout(3500)
 if kind=='bike': g.evaluate("()=>__cozy.actions.ride?.()")
 else: g.evaluate("()=>__cozy.actions.drive()")
 g.wait_for_timeout(1800);h.evaluate("()=>__cozy.actions.beforeInteract()");h.wait_for_timeout(1500);print(kind,'坐上',g.evaluate(ST)[0],h.evaluate(ST)[0])
 h.evaluate(SLOW,3500)
 for zz in (1,0,1):
  print('  去',zz,g.evaluate(GO,[zz]),end=' ');g.wait_for_timeout(1000)
 g.wait_for_timeout(16000);print('\n ',kind,'車主',g.evaluate(ST),'乘客',h.evaluate(ST),TT(h)[-3:])
 h.evaluate(SLOW,0);g.evaluate("()=>__cozy.actions.stop()");h.evaluate("()=>__cozy.actions.stop()");camp()
# 牽手連過
tp(g,0,6,0);tp(h,.6,6.4,0);g.wait_for_timeout(3500)
RQ(g,'handAsk',{'to':h.evaluate("()=>__cozy.net.id"),'dir':'lead'});h.wait_for_timeout(1200);h.evaluate("()=>document.querySelector('.share-pop .sp-go')?.click()");h.wait_for_timeout(1000)
h.evaluate(SLOW,3500);TT(h)
for r in ('lake_dock','forest_main','lake_dock','mist_forest'):
 g.evaluate("r=>__cozy.roomMgr.switchTo(r,()=>__cozy.net.switchRoom(r,{x:0,z:r==='lake_dock'?-14:5,ry:0}),{force:true})",r);g.wait_for_timeout(3200)
g.wait_for_timeout(20000);print('牽手',g.evaluate(ST),h.evaluate(ST),'還牽著',h.evaluate("()=>[...__cozy.remotes.players.values()].some(r=>r.ht)||!document.querySelector('.hand-btn').hidden"),TT(h)[-3:])
print('錯誤',errs);srv.kill();os._exit(0)
