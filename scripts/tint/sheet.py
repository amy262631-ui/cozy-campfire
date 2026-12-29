import base64,io,sys
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright
f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',13)
ids=sys.argv[2].split(',');cs=[0,1,3,5];S=130
o=Image.new('RGB',(2*(4*S*2+30),((len(ids)+1)//2)*(S+18)),(243,230,210));d=ImageDraw.Draw(o)
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']);P={}
  for v in('old','new'):
    P[v]=b.new_page();P[v].on('pageerror',lambda e:print('ERR',str(e)[:200]));P[v].goto(f'file:///tmp/aud/{v}.html')
  for n,i in enumerate(ids):
    X=(n%2)*(8*S+30);Y=n//2*(S+18);d.text((X+4,Y),i+'  old | new',font=f,fill=(60,40,30))
    for k,v in enumerate(('old','new')):
      for q,c in enumerate(cs):
        a=P[v].evaluate('([i,c])=>shot(i,c)',[i,c])
        if a:
          t=Image.open(io.BytesIO(base64.b64decode(a))).convert('RGBA').resize((S,S));o.paste(t,(X+k*(4*S+10)+q*S,Y+17),t)
o.save(sys.argv[1])
