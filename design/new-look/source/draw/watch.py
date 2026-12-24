# pictures for the round watch faces: same scenes, further away
from mentor import *
def face(th,tm,n,t=None,boil=0,z=.70,gy=398,cx=170):
    t=STILL.get(n,.12) if t is None else t; s=Sc(th,tm,450,450,2,7,zoom=z,ox=225/z-cx,boil=boil,t=t); s.c.translate(0,gy/z-G); globals()[n](s); return s
CX=dict(work=196,steps=196,date=190,game=196,sleep=190,read=196,gym=172,walk=166,movie=196)
if __name__=='__main__':
    for t in('vice','sky','fl'):
        for n,tm in(('work','day'),('steps','night'),('date','night'),('sleep','night'),('game','night')): cv2.imwrite(f'o2/f_{t}_{n}.jpg',paper(face(t,tm,n,cx=CX[n]).arr(),4),[1,90])
        # head for the pop-up
