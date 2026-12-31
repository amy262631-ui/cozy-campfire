s=open('/tmp/shot/nyfull.py').read()
MODE=os.environ['MODE'] if 'os' in globals() else __import__('os').environ['MODE']
i=s.index("goto('forest_main');goto(")
exec(s[:i])
S2=re.search(r'^LOG=.*$',s,re.M).group(0);exec(S2);exec(re.search(r'^S=.*$',s,re.M).group(0))
if MODE in ('nomsg','norm'):
 if MODE=='nomsg':
  for z in (g,h): z.evaluate("()=>{for(const k of ['nyShow','nyShowAll','rainbowFire'])__cozy.net.socket.off(k)}")
 g.evaluate(LOG);print(MODE,now(),round(left()));g.wait_for_timeout(max(0,int(left()*1000))+3000)
 goto('forest_main');print(now(),g.evaluate(S),g.evaluate("()=>[__e,__big]"))
else: # 煙火放到一半伺服器才開機（重開）
 goto('forest_main');print(MODE,now(),g.evaluate(S),h.evaluate(S));g.wait_for_timeout(15000);print('盒子',g.evaluate("()=>__tk.length"),now())
print('錯誤',errs);print(os.popen('grep -a "跨年\\|rror" /tmp/srv.log | tail -4').read());srv.kill();os._exit(0)
