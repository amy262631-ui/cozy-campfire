import sys
from PIL import Image
p,n,w,c=sys.argv[1],sys.argv[2].split(','),int(sys.argv[3]),int(sys.argv[4])
im=[Image.open(f'/tmp/shot/{p}{i}.png').convert('RGB') for i in n]
im=[i.resize((w,int(i.height*w/i.width))) for i in im];h=max(i.height for i in im)
o=Image.new('RGB',(w*c,h*-(-len(im)//c)))
for k,i in enumerate(im):o.paste(i,(k%c*w,k//c*h))
o.save(f'/tmp/{p}.png')
