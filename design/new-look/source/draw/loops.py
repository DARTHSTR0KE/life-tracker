from sc2 import *
import os,sys
N=24
def fr(a):
    th,tm,n,i=a; d=f'fr/{th}_{tm}_{n}'; os.makedirs(d,exist_ok=True); cv2.imwrite(f'{d}/{i:02d}.jpg',paper(render(th,tm,n,t=i/N,boil=(i//4)%3).arr(),4),[1,90])
DAYS=[('plan','day'),('work','day'),('eat','day'),('call','day'),('gym','night'),('steps','night'),('dinner','night'),('pack','night'),('read','night'),('sleep','night')]
if __name__=='__main__':
    from multiprocessing import Pool
    J=[(t,tm,n,i) for t in('vice','sky','fl') for n,tm in DAYS+[('pushups','night'),('game','night'),('bike','night'),('date','night'),('movie','night'),('show','night'),('car','night'),('home','day')] for i in range(N)]
    with Pool(2) as p: p.map(fr,J,chunksize=12)
    print(len(J))
