from loops3 import *
from wrap import *
import loops3, wrap
loops3.__dict__.update({k:v for k,v in wrap.__dict__.items() if k[:3] in('wr_','wk_')})
X=[a.split(':') for a in sys.argv[1].split(',')]
if __name__=='__main__':
    from multiprocessing import Pool
    J=[(t,tm,n,i) for n,tm in X for t in('vice','sky','fl') for i in range(N(n)) if not os.path.exists(f'fr3/{t}_{tm}_{n}/{i:03d}.jpg')]
    with Pool(2,maxtasksperchild=8) as p: p.map(fr,J,chunksize=10)
    print('done',len(J))
