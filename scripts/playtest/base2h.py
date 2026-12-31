src=open('/tmp/shot/zz3.py').read();i=src.index("import math\nfor z in (g,h)")
import os
PRE=src[:i].replace("open('/tmp/shot/cny_f.py').read()","open('/tmp/shot/cny_f.py').read().replace(\"3999/?debug'\",\"3999/?debug'+(os.environ.get('Q','') if d=='prof' else '')\")")
PRE=PRE.replace("[{'i':'aquarium','x':3,'z':3,'r':0,'l':0,'fish':41},{'i':'tank_l','x':4,'z':3,'r':0,'l':0,'fish':49},{'i':'tank_round','x':5,'z':3,'r':0,'l':0,'fish':24}]","json.loads(os.environ['IT0'])") if os.environ.get('IT0') else PRE;PRE=PRE.replace("hs[v]['tent']=True;","hs[v]['yard']=json.loads(os.environ['SM0']) if os.environ.get('SM0') else hs[v]['yard'];hs[v]['tent']=True;");PRE=PRE.replace("hs[v]['tent']=True;","hs[v].update(json.loads(os.environ.get('YARD0','{}')));hs[v]['tent']=True;");PRE=PRE.replace("'snail':1,","'snail':1,'corn':3,'carrot':2,");exec(PRE.replace("q['outfits']=['box_head','box_body'];q['wear']={};","q['outfits']=[];q['wear']={};q['dish']={'takoyaki':9,'p.garlic_shroom~p_soy_sugar':2,'p.fish_onigiri.1~p_chilipow_honey':2};").replace("t['onsen']=","t.update(json.loads(os.environ.get('HOL0','{}')));t['onsen']="))
import math
def tp(z,x,y,r): z.evaluate("([x,z,r])=>{const p=__cozy.player;p.position.x=x;p.position.z=z;p.rotationY=r}",[x,y,r])
def goto(room,x=0,zz=3,zs=None):
 for z in (zs or (g,h)): z.evaluate("([r,x,z])=>__cozy.roomMgr.switchTo(r,()=>__cozy.net.switchRoom(r,{x,z,ry:0}),{force:true})",[room,x,zz])
 g.wait_for_timeout(6500);clear(g);clear(h)
def toasts(z): return z.evaluate("()=>[...document.querySelectorAll('.toast')].map(e=>e.textContent).join(' | ').slice(0,260)")
def modal(z): return z.evaluate("()=>[...document.querySelectorAll('.fish-modal,.modal')].filter(e=>e.offsetParent||e.classList.contains('show')).map(e=>e.innerText).join(' ').replace(/\\s+/g,' ').slice(0,1500)")
def closeM(z): z.evaluate("()=>{document.querySelectorAll('.fish-modal.show').forEach(e=>e.classList.remove('show'));document.querySelector('.tg-quit')?.click()}")
TL="()=>{window.__T=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains('toast'))__T.push(n.textContent)}).observe(document.body,{childList:true,subtree:true})}"
for z in (g,h): z.evaluate(TL)
TT=lambda z:z.evaluate("()=>{const a=__T;window.__T=[];return a}")
