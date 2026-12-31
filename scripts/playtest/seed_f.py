import json,glob,os,sys,time
d='/home/claude/cc-shop/server/data/'
vid=open('/tmp/shot/vid').read().strip()
shapes=sys.argv[1].split(',');g=int(sys.argv[2]) if len(sys.argv)>2 else 6
H={}
for i,s in enumerate(shapes):
    v=vid if i==0 else f'testv{i}aaaa'
    H[v]={'tent':True,'inv':{'jeep':1},'items':[],'open':True,'style':'classic','shape':s,'shapes':['bell',s],'name':'測試%d'%i,'nm':'測試%d'%i,'g':g,'size':g,'grid':g,'plot':{'z':0,'n':i+2},'yard':{'own':['jeep'],'on':'jeep','sm':[],'dc':[]}}
    f=d+f'p/{v}.json'
    if i==0:
        q=json.load(open(f));q.update(kd=1,pc=3000);json.dump(q,open(f,'w'))
    else: json.dump({"pc":3000,"tot":3,"last":time.strftime('%Y-%m-%d'),"nm":f"測試{i}","ld":3,"nk":"x%d"%i},open(f,'w'))
json.dump(H,open(d+'homes.json','w'))
