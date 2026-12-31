src=open('/tmp/shot/zz3.py').read();i=src.index("import math\nfor z in (g,h)");exec(src[:i])
MEM="()=>[__cozy.renderer.info.memory.geometries,__cozy.renderer.info.memory.textures]"
for z in (g,h): z.on('console',lambda m:('❌' in m.text) and errs.append(m.text))
print('藏寶圖',RQ(g,'tmapInfo',{}),'買3月',RQ(g,'buyLooks',{'items':[{'id':'bug_suit','c':0}]}).get('reason'))
print('分頁',g.evaluate("()=>{__cozy.openBag('dish');return [...document.querySelectorAll('[data-bag]')].map(e=>e.textContent)}"));g.evaluate("()=>document.querySelectorAll('.fish-modal.show').forEach(e=>e.classList.remove('show'))")
for r in range(2):
 for k in ('campground','mist_forest','lake_dock','forest_main'):
  for z in (g,h): z.evaluate("r=>__cozy.roomMgr.switchTo(r,()=>__cozy.net.switchRoom(r,{x:0,z:5,ry:0}),{force:true})",k)
  g.wait_for_timeout(6000);clear(g);clear(h)
  if r==0:g.screenshot(path=f'sm_{k}.png')
  print(r,k,g.evaluate("()=>__cozy.roomMgr.current.id"),g.evaluate(MEM))
print('錯誤',errs);srv.kill();os._exit(0)
