from mentor import *
import os,sys
FPS=15
DUR.update(sleep=4.0,show=2.4,friends=4.0,train=4.0,flight=4.0,bus=2.0,ferry=4.0,wedding=4.0,cinema=6.0,comic=4.0,apart=4.0)
def N(n): return round(DUR[n]*FPS)
def fr(a):
    th,tm,n,i=a; d=f'fr3/{th}_{tm}_{n}'; f=f'{d}/{i:03d}.jpg'
    os.makedirs(d,exist_ok=True); tm2='night' if n in('cinema','show') else tm; s=Sc(th,tm2,seed=7,boil=(i//5)%3,t=i/N(n)); globals()[n](s); im=paper(s.arr(),4); cv2.imwrite(f,cv2.resize(im,(585,1266),interpolation=cv2.INTER_AREA),[1,90])
DAYS=[('plan','day'),('work','day'),('eat','day'),('call','day'),('gym','night'),('steps','night'),('dinner','night'),('pack','night'),('read','night'),('sleep','night'),('pushups','night'),('game','night'),('bike','night'),('date','night'),('movie','night'),('walk','day'),('coffee','night'),('rest','night'),('car','night'),('home','day'),('mentor','night'),('chai','night'),('show','night')]+([('mentor','day'),('chai','day')] if 'day' in sys.argv else [])
if __name__=='__main__':
    from multiprocessing import Pool
    J=[(t,tm,n,i) for n,tm in DAYS if len(sys.argv)<2 or n in sys.argv[1].split(',') for t in('vice','sky','fl') for i in range(N(n))]
    with Pool(2,maxtasksperchild=8) as p: p.map(fr,J,chunksize=10)
    print('done',len(J))
