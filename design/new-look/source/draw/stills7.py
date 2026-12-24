# sharp stills of the pictures that changed
import sys
from wrap import *
def g1(a):
    th,tm,n=a; t=STILL.get(n,.12); s=Sc(th,tm,seed=7,boil=0,t=t); globals()[n](s); im=paper(s.arr(),4); cv2.imwrite(f'o2/s_{th}_{tm}_{n}.jpg',im,[1,90]); return (a,im.shape)
if __name__=='__main__':
    from multiprocessing import Pool
    N=sys.argv[1].split(',')
    with Pool(2,maxtasksperchild=12) as p: R=p.map(g1,[(t,tm,n) for n in N for t in('vice','sky','fl') for tm in('day','night')])
    print(len(R),R[0])
