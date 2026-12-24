# laptop pictures for the review pack: stills (sharp) and moving frames, all three worlds
from wide2 import *
import loops3 as L, sys, os
def w_plan(s): plan(s); shelfunit(s,-214,152,128,258,3); s.plant(-52,412,1.4); s.plant(-262,414,1.8); gal(s,-370,150); chair_(s,520,420,.74); floorlamp(s,648); s.window(440,132,150,140)
def w_chai(s):
    chai(s)
    if s.th!='sky': s.plant(-262,414,1.8); shelfunit(s,-214,152,128,258,3); s.plant(-60,414,1.3); shelfunit(s,470,150,150,256,3); s.plant(668,412,1.6)
def w_mentor(s):
    mentor(s)
    if s.th!='sky': s.plant(-262,414,1.8); shelfunit(s,-214,152,128,258,3); s.plant(-60,414,1.3); shelfunit(s,470,150,150,256,3); s.plant(668,412,1.6)
def w_home(s): home(s); shelfunit(s,-214,152,128,258,3); s.plant(-262,414,1.8); gal(s,-370,150); chair_(s,520,420,.74); floorlamp(s,648)
W.update(plan=w_plan,chai=w_chai,mentor=w_mentor,home=w_home)
X=[('work','day'),('game','night'),('read','night'),('plan','day'),('date','night'),('steps','day'),('chai','night'),('home','day')]
def still(a): im=paper(wide(*a).arr(),4); cv2.imwrite('o2/w_%s_%s_%s.jpg'%a,im,[1,90]); return cv2.resize(im,(360,225),interpolation=3)
def fr(a):
    th,tm,n,i=a; d=f'fr3/w_{th}_{tm}_{n}'; f=f'{d}/{i:03d}.jpg'
    if os.path.exists(f): return
    os.makedirs(d,exist_ok=True); s=Sc(th,tm,1440,900,2,7,zoom=1.26,ox=384,boil=(i//5)%3,t=i/L.N(n)); s.c.translate(0,-34); W[n](s); im=paper(s.arr(),4); cv2.imwrite(f,im if im.shape[1]==1440 else cv2.resize(im,(1440,900),interpolation=cv2.INTER_AREA),[1,90])
if __name__=='__main__':
    from multiprocessing import Pool
    if sys.argv[1]=='still':
        J=[(t,tm,n) for n,tm in X for t in('vice','sky','fl')]
        with Pool(2,maxtasksperchild=8) as p: sheet(p.map(still,J),3,'/tmp/w3.jpg')
    else:
        J=[(t,tm,n,i) for n,tm in X for t in('vice','sky','fl') for i in range(L.N(n))]
        with Pool(2,maxtasksperchild=6) as p: p.map(fr,J,chunksize=8)
        print('done',len(J))
