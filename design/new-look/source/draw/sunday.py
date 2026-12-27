"""Sunday's stones in layers (docs/FEATURE-WHY-THINGS-SLIP.md): the road at night without stones, phone and laptop, and the
four stones, so that the app can put his own numbers in.  python3 sunday.py [stones]
Writes into $OUTW/<world>/: week-ro.webm + .webp (becomes art/phone/<world>/night/wk_rocks), week-ro-wide.webm + .webp
(art/laptop/<world>/night/wk_rocks) and stone-<place>-<reason>-<day|night>.webp (art/wrap/<world>/), for the wrap too. The places are in art/wrap/layers.json."""
import sys; ARG=sys.argv[1:]; sys.argv=['x']
from wrap_layers import *
from multiprocessing import Pool
import inspect
def wide_(src):
    "the same road, as long as the laptop's window"
    for a,b in(('s.rec(-20,404,430,540,','s.rec(-700,404,2200,540,'),('[(-10,405),(130,403),(280,406),(400,404)]','[(-700,404),(-480,405),(-240,403),(-10,405),(130,403),(280,406),(400,404),(620,405),(860,403),(1100,405),(1300,404)]'),('[(-20,470),(-20,424),(410,424),(410,470)]','[(-700,470),(-700,424),(1300,424),(1300,470)]'),('range(-6,400,54)','range(-816,1200,54)')):
        assert a in src,a; src=src.replace(a,b)
    exec(src.replace('def rocks_','def wrocks_'),WR.__dict__)
wide_(inspect.getsource(WR.rocks_))
ZOOM,OX,UP=1.26,float(os.environ.get('OX','330')),34
def frame(th,wide,i,N):
    WR.txt=lambda *a,**k:0; WR.pop=lambda *a,**k:0
    if wide: s=Sc(th,'night',1440,900,1,7,zoom=ZOOM,ox=OX,boil=(i//5)%3,t=i/N); s.c.translate(0,-UP)
    else: s=Sc(th,'night',seed=7,boil=(i//5)%3,t=i/N)
    (WR.wrocks_ if wide else WR.rocks_)(s,WR.WHYS); return np.ascontiguousarray(s.arr()[...,:3]).astype(np.uint8)
def film(a):
    th,wide=a; d=f'{OUTW}/{TW[th]}'; N=90; f=f"{d}/week-ro{'-wide' if wide else ''}.webm"; w,h=(1440,900) if wide else (780,1688)
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','15','-i','-','-c:v','libvpx-vp9','-b:v','0','-crf','44','-cpu-used','5','-g','90','-threads','1','-pix_fmt','yuv420p',f],stdin=subprocess.PIPE)
    for i in range(N):
        a=frame(th,wide,i,N); p.stdin.write(a.tobytes())
        if i==72: put(f.replace('.webm','.webp'),a,86)
    p.stdin.close(); p.wait(); return f,os.path.getsize(f)//1000
# Every reason has its own colour, here and on "Why things slip"; the biggest stone takes the colour of the biggest reason.
WHY=('too_big','came_up','forgot','no_mood','no_start','longer'); MORE={'vice':('#4f7fb5','#b5628a'),'sky':('#8d5c8f','#4f9487'),'fl':('#74588f','#5b8c5a')}
def stones(th):
    d=f'{OUTW}/{TW[th]}'; o={}
    for tm in('day','night'):
        for why,hue in zip(WHY,HU[th]+MORE[th]):
            for i,(x,y,r,sd) in enumerate(ST_):
                s=blank(th,tm); WR.boulder(s,x,y,r,mix(hue,s.sky if tm=='night' else s.cream,.12),sd,1); a=alpha(s); b=box(a); put(f'{d}/stone-{i+1}-{why}-{tm}.webp',a[b[1]:b[3],b[0]:b[2]],88); o[i]=[float(v)/2 for v in b]
    return th,o
if __name__=='__main__':
    for th in('vice','sky','fl'): os.makedirs(f'{OUTW}/{TW[th]}',exist_ok=True)
    with Pool(4) as p:
        print(p.map(stones,('vice','sky','fl')))
        if 'stones' not in ARG: print(p.map(film,[(t,w) for t in('vice','sky','fl') for w in(0,1)],chunksize=1))
