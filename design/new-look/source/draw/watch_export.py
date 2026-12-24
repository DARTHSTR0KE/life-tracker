"""Watch pictures in the new look: watch/scenes/<theme>-<scene>-NN.webp, 450 x 450, the fade for the words already in them."""
import sys; sys.argv=['x']
from watch import *
OW=os.environ.get('OUTW','../../watch'); os.makedirs(OW+'/scenes',exist_ok=True)
T3={'vice':'vice','sky':'skyline','fl':'firstlight'}; CX.update(eat=196,apart=196,read=196,movie=196)
SCN={'walk':('walk','day',42),'work':('work','day',18),'evening':('work','night',18),'read':('read','day',18),'game':('game','night',18),'sleep':('sleep','night',12),'date':('date','day',42),'datenight':('date','night',42),'movie':('movie','night',18),'apart':('apart','night',12)}
VEIL={'day':'255,250,243','vice':'36,16,58','sky':'14,28,56','fl':'16,34,40'}
def veil(a,th,tm):
    c=np.array([int(v) for v in VEIL['day' if tm=='day' else th].split(',')][::-1],np.float32); y=np.arange(450,dtype=np.float32); q=np.where(y<138,.9-(.18*y/138),np.where(y<230,.72*(1-(y-138)/92),0)).clip(0,1)[:,None,None]; return (a*(1-q)+c*q)
if __name__=='__main__':
    n0=0
    for th in T3:
        for nm,(n,tm,N) in SCN.items():
            for i in range(N):
                f=f'{OW}/scenes/{T3[th]}-{nm}-{i:02d}.webp'
                if os.path.exists(f): continue
                a=face(th,tm,n,t=i/N,boil=(i//(2 if N>20 else 1))%3,cx=CX.get(n,196)).arr()[...,:3].astype(np.uint8); a=cv2.resize(np.ascontiguousarray(a),(450,450),interpolation=cv2.INTER_AREA); a=paper(np.clip(veil(a.astype(np.float32),th,tm),0,255).astype(np.uint8),3); cv2.imwrite(f,a,[cv2.IMWRITE_WEBP_QUALITY,80]); n0+=1
        print(th,n0,flush=True)
