import sys; sys.path.insert(0,'/home/claude/n2')
from rev4 import *
import pymupdf, html as _h
from playwright.sync_api import sync_playwright
src=open('/home/claude/n2/prev2.py').read(); i=src.index("R='/home"); j=src.index("with sync"); exec(src[i:j])
load([o.fn for o in IT if isinstance(o.fn,MS)])
only=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 and sys.argv[1]!='all' else None
OUT='/home/claude/n2/rev/pg/'; os.makedirs(OUT,exist_ok=True)
CSS=ff()+'body{margin:0;background:#faf7f3}'+ui2.CSS
META=json.load(open(OUT+'meta.json')) if os.path.exists(OUT+'meta.json') else {}
def shots(L):
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport=dict(width=W,height=HH),device_scale_factor=1.25)
        for o in L:
            f=f'/tmp/pg{os.getpid()}.html'; open(f,'w').write(f'<!doctype html><meta charset=utf-8><style>{CSS}</style>{page(o)}'); g.goto('file://'+f); g.evaluate('()=>document.fonts.ready'); g.wait_for_timeout(250); g.screenshot(path=f'{OUT}{o.num:03d}.jpg',type='jpeg',quality=86)
            m=g.evaluate("""()=>{const L=[...document.querySelectorAll('[data-go]')].map(a=>{const e=a.firstElementChild||a,r=e.getBoundingClientRect(),q=a.getBoundingClientRect();return [+a.dataset.go,Math.min(r.left,q.left||r.left),Math.min(r.top,q.top||r.top),Math.max(r.right,q.right),Math.max(r.bottom,q.bottom)]});
              const O=[];document.querySelectorAll('.ph,.kp').forEach((p,i)=>{for(const b of p.querySelectorAll('.g'))if(b.scrollHeight>b.clientHeight+3&&b.clientHeight>40)O.push([i,b.scrollHeight-b.clientHeight,b.textContent.slice(0,24)])});
              const br=[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src.slice(-60));
              return {links:L,text:document.body.innerText.replace(/\\s+/g,' '),over:O,broken:br}}"""); META[str(o.num)]=m
            if m['over'] or m['broken']: print(o.num,o.key,m['over'][:3],m['broken'][:3],flush=True)
        b.close()
    return {str(o.num):META[str(o.num)] for o in L}
def build(fn):
    d=pymupdf.open(); S=.72
    for o in IT:
        pg=d.new_page(width=W*S,height=HH*S); pg.insert_image(pg.rect,filename=f'{OUT}{o.num:03d}.jpg')
        t=f'{o.num:03d} {o.title}. '+META[str(o.num)]['text']; t=t.replace('\u2019',"'").replace('\u201c','"').replace('\u201d','"').encode('latin-1','ignore').decode('latin-1')
        pg.insert_textbox(pymupdf.Rect(20,20,W*S-20,HH*S-20),t,fontsize=5,render_mode=3)
    for o in IT:
        for k,a,b,c,e in META[str(o.num)]['links']:
            if k==0: d[o.num-1].insert_link(dict(kind=pymupdf.LINK_URI,uri=FOLDER,**{'from':pymupdf.Rect(a*S,b*S,c*S,e*S)})); continue
            d[o.num-1].insert_link(dict(kind=pymupdf.LINK_GOTO,page=k-1,**{'from':pymupdf.Rect(a*S,b*S,c*S,e*S)},to=pymupdf.Point(0,0)))
    T=[]; last=None
    for o in IT:
        if o.sec!=last: T.append([1,o.sec,o.num]); last=o.sec
        T.append([2,f'{o.num}. {o.title}',o.num])
    d.set_toc(T); d.set_metadata(dict(title='Life tracker, every screen',author='',subject='Design review')); d.save(fn,garbage=3,deflate=True); print(fn,len(d),os.path.getsize(fn)/1e6)
if __name__=='__main__':
    L=[o for o in IT if not only or o.num in only]
    if len(L)>12:
        from multiprocessing import Pool
        with Pool(2) as p: R=p.map(shots,[L[::2],L[1::2]])
        for r in R: META.update(r)
    else: shots(L)
    json.dump(META,open(OUT+'meta.json','w'))
    if len(META)==len(IT): build('/home/claude/n2/rev/Life tracker - every screen.pdf')
