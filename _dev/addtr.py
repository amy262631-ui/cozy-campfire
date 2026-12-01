import json,sys
# usage: addtr.py file.json  -> {"key": {"en":..,"ja":..,"ko":..,"ru":..}, ...}
data=json.load(open(sys.argv[1],encoding='utf8'))
R='../src/i18n/'
def existing(path):
    return open(path,encoding='utf8').read()
d=existing(R+'dict.js').split('\n')
idx=[i+1 for i,l in enumerate(d) if '"🚣 划船競速 遊戲規則"' in l]
txt='\n'.join(d)
for lang,ai in sorted(zip(['en','ja','ko'],idx),key=lambda x:-x[1]):
    new=[f'    {json.dumps(k,ensure_ascii=False)}: {json.dumps(v[lang],ensure_ascii=False)},' for k,v in data.items()]
    d[ai:ai]=new
open(R+'dict.js','w',encoding='utf8').write('\n'.join(d))
r=existing(R+'dict_ru.js').split('\n')
ai=[i+1 for i,l in enumerate(r) if '"🚣 划船競速 遊戲規則"' in l][0]
r[ai:ai]=[f'  {json.dumps(k,ensure_ascii=False)}: {json.dumps(v["ru"],ensure_ascii=False)},' for k,v in data.items()]
open(R+'dict_ru.js','w',encoding='utf8').write('\n'.join(r))
