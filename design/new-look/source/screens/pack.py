"""Puts every screen into the repo as real HTML with relative pictures, and every page as a picture."""
import sys; sys.argv=['x']; sys.path.insert(0,'/home/claude/n2')
from rev4 import *
import shutil
from PIL import Image
load([o.fn for o in IT if isinstance(o.fn,MS)])
R='/home/claude/p12/repo/'; NL=R+'design/new-look/'; TWN={'vice':'vice','sky':'skyline','fl':'first-light'}; miss={}
os.makedirs(R+'art/ui',exist_ok=True)
def conv(src,dst,q=88,w=None):
    if os.path.exists(dst): return
    im=Image.open(src); 
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(dst,'WEBP',quality=q,method=5)
def rel(p,o=None):
    b=os.path.basename(p).rsplit('.',1)[0]; m=re.match(r'([sw])_(vice|sky|fl)_(day|night)_(.+)$',b)
    if m:
        k,t,tm,n=m.groups(); f=f'art/{"phone" if k=="s" else "laptop"}/{TWN[t]}/{tm}/{n}.webp'
        if not os.path.exists('/home/claude/p12/scenes/'+f[4:]):
            f=f'design/new-look/screens/extra/{TWN[t]}-{tm}-{n}.webp'; os.makedirs(R+os.path.dirname(f),exist_ok=True); conv(p,R+f,82,780); miss.setdefault(n+'/'+tm,set()).add(o.num if o else 0)
        return '../../../'+f
    m=re.match(r'k_(vice|sky|fl)_(\w+)$',b)
    if m: f=f'art/ui/mentor-{TWN[m[1]]}-{m[2]}.webp'; conv(p,R+f); return '../../../'+f
    m=re.match(r'head_(vice|sky|fl)_(ro|ar)$',b)
    if m: f=f'art/ui/head-{TWN[m[1]]}-{m[2]}.webp'; conv(p,R+f); return '../../../'+f
    m=re.match(r'f_(vice|sky|fl)_(\w+)$',b)
    if m: return f'../watch/scenes/{dict(vice="vice",sky="skyline",fl="firstlight")[m[1]]}-{dict(steps="walk",date="datenight").get(m[2],m[2])}-00.webp'
    if b.startswith('x_'):
        n=re.sub(r'_(vice|sky|fl)$',lambda q:'-'+TWN[q[1]],b[2:]); f=f'art/ui/{n}.webp'; conv(p,R+f); return '../../../'+f
    if b in('h1','h2'): f=f'design/new-look/cast-{b[1]}.webp'; conv(p,R+f,86); return '../cast-'+b[1]+'.webp'
    raise SystemExit('unknown '+p)
def fix(h,o): return re.sub(r'file://([^"\')\s]+)',lambda m:rel(m[1],o),h)
CSS='/* All styles of the reviewed screens. The app has its own files; take the values from here. */\n@import url(fonts.css);\n*{box-sizing:border-box}body{margin:0;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif}.sheet{padding:28px;display:flex;flex-direction:column;gap:30px}.sheet h1{font-size:28px;margin:0}.sheet>p{margin:0;font-size:18px;max-width:900px}.row{display:flex;gap:26px;align-items:flex-start}.row figure{margin:0}.row figcaption{font-size:15px;font-weight:600;margin-bottom:8px}\n'+ui2.CSS
open(NL+'screens/look.css','w').write(fix(CSS,None))
INDEX=[]
slug=lambda x:re.sub(r'[^a-z0-9]+','-',x.lower().replace('’','')).strip('-')
for o in IT:
    f=f'{o.num:03d}-{slug(o.title)}.html'; k=o.kind; body=''
    if k in('phone','lap','pop','watch','wrap') or (k=='wday' and o.fn):
        for t in TH:
            cells=''
            for s in range(o.n if k!='wrap' else (2 if o.ck=='next' else 1)):
                h=wcard(t,o.ck,s) if k=='wrap' else o.fn(t,s)
                cap=NAME[t]+(f', step {s+1}' if o.n>1 else ''); cells+=f'<figure><figcaption>{cap}</figcaption>{h}</figure>'
            body+=f'<div class="row nl kboard kpl" style="display:flex;padding:0;background:none;width:auto;height:auto">{cells}</div>'
    else: body=page(o)
    tap=getattr(o,'tap','') or ''
    open(NL+'screens/'+f,'w').write(f'<!doctype html><html lang="en-IN"><meta charset="utf-8"><title>{o.num} {o.title}</title><link rel="stylesheet" href="look.css"><body><div class="sheet"><h1>{o.num} {o.title}</h1><p>{o.text}</p>{fix(body,o)}</div>')
    conv(f'/home/claude/n2/rev/pg/{o.num:03d}.jpg',NL+f'pages/{o.num:03d}.webp',80,1680)
    INDEX.append(dict(page=o.num,key=o.key,part=o.sec,title=o.title,says=o.text,tap=tap,device={'lap':'laptop','pop':'windows pop-up','watch':'watch','wday':'watch'}.get(k,'phone' if k in('phone','wrap') else 'overview'),steps=o.n,html=f'screens/{f}',picture=f'pages/{o.num:03d}.webp'))
json.dump(INDEX,open(NL+'pages.json','w'),indent=1,ensure_ascii=False)
for n,v in sorted(miss.items()): print('extra',n,sorted(v)[:12])
print(len(INDEX)); os.system(f'du -sh {NL}* {R}art/*')
