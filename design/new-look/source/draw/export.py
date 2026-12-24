"""Draws every picture and moving loop for the app, and scenes.json that describes them.
python3 export.py stills|loops|wrap [workers]   (skips files that exist; delete one to draw it again)
phone 780x1688, laptop 1440x900, no paper grain: the app lays grain.png on top."""
import sys,subprocess,json
from wide4 import *
import wrap as WR, loops3 as L
OUT=os.environ.get('OUT','../../../../art'); TW={'vice':'vice','sky':'skyline','fl':'first-light'}
NIGHT_ONLY={'cinema_1','cinema_2','show','show_2'}; SC=WIDE
DESK=['work','call','eat','read','game','rest','home','plan','mentor','chai','sleep','movie','movie_1','apart','pack','pushups']
WRAP=[('wr_open','day'),('wr_slabs','day'),('wr_map','day'),('wr_hero','day'),('wk_rocks','night')]
L.DUR.update({k:v for k,v in DUR.items()})
def fn(n): return globals().get(n) or getattr(WR,n)
def pic(kind,th,tm,n,t,boil):
    if kind=='laptop': s=Sc(th,tm,1440,900,1,7,zoom=1.26,ox=384,boil=boil,t=t); s.c.translate(0,-34); W[n](s)
    else: s=Sc(th,tm,seed=7,boil=boil,t=t); fn(n)(s)
    return np.ascontiguousarray(s.arr()[...,:3]).astype(np.uint8)
def path(kind,th,tm,n,ext): d=f'{OUT}/{kind}/{TW[th]}/{tm}'; os.makedirs(d,exist_ok=True); return f'{d}/{n}.{ext}'
def nf(n): return round(DUR[n]*15)
def still(a):
    kind,th,tm,n=a; f=path(*a,'webp')
    if not os.path.exists(f):
        k=round(STILL.get(n,.12)*nf(n)); cv2.imwrite(f,pic(kind,th,tm,n,k/nf(n),(k//5)%3),[cv2.IMWRITE_WEBP_QUALITY,84])
def loop(a):
    kind,th,tm,n=a; f=path(*a,'webm')
    if os.path.exists(f): return
    N=nf(n); w,h=(1440,900) if kind=='laptop' else (780,1688); o=f+'.part.webm'
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','15','-i','-','-c:v','libvpx-vp9','-b:v','0','-crf','44','-cpu-used','5','-deadline','good','-g',str(N),'-threads','1','-pix_fmt','yuv420p',o],stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(pic(kind,th,tm,n,i/N,(i//5)%3).tobytes())
    p.stdin.close(); p.wait(); os.replace(o,f)
def jobs(kind,names): return [(kind,t,tm,n) for n in names for t in('vice','sky','fl') for tm in(('night',) if n in NIGHT_ONLY else ('day','night'))]
if __name__=='__main__':
    from multiprocessing import Pool
    what=sys.argv[1]; nw=int(sys.argv[2]) if len(sys.argv)>2 else os.cpu_count()
    with Pool(nw,maxtasksperchild=6) as p:
        if what=='stills': J=jobs('phone',SC)+jobs('laptop',SC)+[('phone',t,tm,n) for n,tm in WRAP for t in('vice','sky','fl')]; p.map(still,J,chunksize=3)
        if what=='loops': J=[('phone',t,tm,n) for n,tm in WRAP for t in('vice','sky','fl')]+jobs('phone',SC)+jobs('laptop',DESK); p.map(loop,J,chunksize=1)
    print(what,len(J))
