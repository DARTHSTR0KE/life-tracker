"""Every picture the watch face can show, by day and by night, and what moves in it. art/watch/now + now.json"""
import sys; sys.argv=['x']
from wnow import *
from concurrent.futures import ProcessPoolExecutor
OUTN='/home/claude/r3/watch'; os.makedirs(OUTN,exist_ok=True); SZ=400
NAMES=['date','movie','apart','movie_1','wedding_1','wedding_2','wedding_3','eat','dinner','friends','gym','walk','sleep','call','work','chai','game','read','pushups','pack','plan','rest','coffee','steps','home','cinema_1','cinema_2','show','show_2','comic','comic_2','flight','flight_2','train','train_2','bus','bus_2','car','car_2','ferry','ferry_2','bike','bike_2']
NIGHT={'cinema_1','cinema_2','show','show_2'}
EVERY={k:(10,2.5,3) for k in('work','call','eat','chai','plan','read','game','home','rest','pushups','gym','pack')}; EVERY['steps']=(24,5,2); EVERY['sleep']=(10,2.5,3)
SPECIAL={k:(10,2.5,3) for k in('movie','movie_1','apart')}; SPECIAL['date']=(24,5,2)
B=np.tile((np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47)*.5,(100,100))[:SZ,:SZ,None]; ST=np.array([255/31,255/63,255/31],np.float32)
def snap(a):
    q=np.clip(np.round(a.astype(np.float32)/ST+B),0,[31,63,31]).astype(np.uint8); r=q.copy(); r[...,0]=(q[...,0]<<3)|(q[...,0]>>2); r[...,1]=(q[...,1]<<2)|(q[...,1]>>4); r[...,2]=(q[...,2]<<3)|(q[...,2]>>2); return r
def save(f,a): cv2.imwrite(f,a,[cv2.IMWRITE_WEBP_QUALITY,101])
def job(a):
    th,n,tm=a; t0=STILL.get(n,.12); base=snap(one(th,tm,n,t0,SZ)); key=f'{W3[th]}-{n}-{tm}'; save(f'{OUTN}/{key}.webp',base)
    m={**EVERY,**SPECIAL}.get(n); 
    if not m or(n=='sleep' and tm=='day'): return key,None
    F=[base]+[snap(one(th,tm,n,(t0+i/m[0])%1,SZ)) for i in range(1,m[0])]
    d=np.max([np.abs(f.astype(int)-base).max(-1) for f in F],0)>22; d=cv2.morphologyEx(d.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)))
    yy,xx=np.mgrid[:SZ,:SZ]; d[(yy-200)**2+(xx-200)**2>172**2]=0; ys,xs=np.where(d)
    x0,y0=max(0,(xs.min()-4)//8*8),max(0,(ys.min()-4)//8*8); x1,y1=min(SZ,-(-(xs.max()+5)//8)*8),min(SZ,-(-(ys.max()+5)//8)*8)
    for i,f in enumerate(F): save(f'{OUTN}/{key}-{i:02d}.webp',f[y0:y1,x0:x1])
    return key,[int(v) for v in(x0,y0,x1-x0,y1-y0)]
if __name__=='__main__':
    J=[(th,n,tm) for th in W3 for n in NAMES for tm in(('night',) if n in NIGHT else ('day','night'))]
    with ProcessPoolExecutor(2) as ex: R=dict(ex.map(job,J,chunksize=4))
    js=dict(size=SZ,about='Numbers are places in a 400 x 400 picture; the face is 450 wide, so times 1.125. A frame covers its box completely.',pictures={})
    for i,n in enumerate(NAMES):
        e=dict(number=i+1,lights=['night'] if n in NIGHT else ['day','night']); m={**EVERY,**SPECIAL}.get(n)
        if m: e.update(moves='every day' if n in EVERY else 'special days',frames=m[0],rate=m[1],loops=m[2],box={k[:-len(n)-1-len(tm)-1]+'-'+tm:b for k,b in R.items() if b for tm in(k.rsplit('-',1)[1],) if k.split('-')[1]==n})
        js['pictures'][n]=e
    json.dump(js,open(OUTN+'/now.json','w'),indent=1)
    for w in W3.values():
        st=sum(1 for k in R if k.startswith(w)); 
        for nm,S in(('every day',EVERY),('special days',SPECIAL)):
            mv=sum(R[k][2]*R[k][3]*({**EVERY,**SPECIAL}[k.split('-')[1]][0]) for k in R if k.startswith(w) and R[k] and k.split('-')[1] in S); print(w,nm,'stills',st,round(st*SZ*SZ*4/2**20,1),'moving',round(mv*4/2**20,1),'MB at 4 bytes')
