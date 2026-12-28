"""Watch pictures that follow him: see wn()  python3 wnow.py sheet | all"""
import sys; A=sys.argv[1:]; sys.argv=['x']
from export import *
from watch import face, CX
from watch_export import veil
import watch
# everything the watch may call by name lives in this file's names
for k,v in list(globals().items()):
    if callable(v) and k not in watch.__dict__: watch.__dict__[k]=v
CX.update(eat=196,apart=196,read=196,movie=196,call=196,chai=196,plan=214,home=196,rest=190,pushups=196,coffee=180,steps=196,pack=196,cinema_1=196,cinema_2=196,dinner=196,friends=196,flight=196,train=196,bus=196,car=196,ferry=196,bike=196)
ZG=dict(gym=(.65,392),car=(.70,372),car_2=(.70,372),bus=(.70,374),bus_2=(.70,374),bike=(.70,384),bike_2=(.70,384))
ALL=['work','call','eat','chai','plan','read','game','home','rest','pushups','gym','coffee','steps','sleep','pack','cinema_1','cinema_2','dinner','friends','flight','train','bus','car','ferry','bike']
W3={'vice':'vice','sky':'skyline','fl':'firstlight'}
def one(th,tm,n,t,size=420,boil=0):
    z,gy=ZG.get(n,(.70,398)); a=face(th,tm,n,t=t,boil=boil,cx=CX.get(n,196),z=z,gy=gy).arr()[...,:3].astype(np.uint8); a=cv2.resize(np.ascontiguousarray(a),(450,450),interpolation=cv2.INTER_AREA); a=np.clip(veil(a.astype(np.float32),th,tm),0,255).astype(np.uint8); return cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA) if size!=450 else a
if __name__=='__main__' and A and A[0]=='sheet':
    th=A[1]; X=[]
    for n in ALL:
        try: a=one(th,'night' if n in('sleep','cinema_1','cinema_2') else A[2],n,STILL.get(n,.12),300)
        except Exception as e: print(n,repr(e)[:120]); a=np.zeros((300,300,3),np.uint8)
        m=np.zeros((300,300),np.uint8); cv2.circle(m,(150,150),126,255,-1); a[m==0]=a[m==0]//4; cv2.putText(a,n,(6,18),0,.5,(255,255,255),1); X.append(a)
    while len(X)%7: X.append(np.zeros((300,300,3),np.uint8))
    cv2.imwrite(f'/tmp/ws_{th}_{A[2]}.jpg',np.vstack([np.hstack(X[i:i+7]) for i in range(0,len(X),7)]),[1,88])
RD=dict(work=(232,285,215),call=(205,262,200),eat=(238,282,210),chai=(235,268,220),plan=(222,262,215),read=(228,275,215),game=(240,285,250),home=(222,268,205),rest=(205,295,235),pushups=(225,318,250),gym=(225,255,250),coffee=(222,250,175),steps=(238,290,265),sleep=(225,322,275),pack=(222,272,215),cinema_1=(225,292,215),cinema_2=(225,292,215),dinner=(225,288,270),friends=(225,270,240),flight=(228,275,235),train=(222,278,235),bus=(215,290,290),car=(200,318,260),ferry=(222,260,215),bike=(245,300,260))
if __name__=='__main__' and A and A[0]=='round':
    out='/home/claude/p12/round'; os.makedirs(out,exist_ok=True)
    for th in W3:
        for n in ALL:
            for tm in(('night',) if n in('cinema_1','cinema_2') else ('day','night')):
                f=f'{out}/{W3[th]}-{n}-{tm}.webp'
                if os.path.exists(f): continue
                a=face(th,tm,n,t=STILL.get(n,.12),cx=CX.get(n,196)).arr()[...,:3].astype(np.uint8); a=np.ascontiguousarray(a); k=a.shape[0]/450; x,y,z=RD[n]; x0,y0=int((x-z/2)*k),int((y-z/2)*k); c=a[max(0,y0):y0+int(z*k),max(0,x0):x0+int(z*k)]; cv2.imwrite(f,cv2.resize(c,(176,176),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
    X=[]
    for th in W3: 
        for tm in('day','night'): X.append(np.hstack([cv2.resize(cv2.imread(f'{out}/{W3[th]}-{n}-{tm if n not in("cinema_1","cinema_2") else "night"}.webp'),(88,88)) for n in ALL]))
    cv2.imwrite('/tmp/round.jpg',np.vstack(X),[1,90])
# "each at home": the wall goes on past the edge of the phone
import inspect
_a=inspect.getsource(apart).replace('(196,-5),(420,-5),(420,900)','(196,-400),(900,-400),(900,900)').replace('s.rec(-10,404,206,500','s.rec(-400,404,596,500').replace('s.rec(196,404,206,500','s.rec(196,404,700,500').replace('(-10,404),(196,404)','(-400,404),(196,404)').replace('(400,404)','(900,404)').replace('(196,-5),(194,430)','(196,-400),(194,430)')
exec(_a,apart.__globals__); watch.__dict__['apart']=apart.__globals__['apart']
