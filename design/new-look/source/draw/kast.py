from mentor import *
def kstill(t):
    for n,tm,k in(('mentor','day','mentor'),('chai','day','chai'),('chai','night','chain')): cv2.imwrite(f'k/{k}_{t}.jpg',paper(render(t,tm,n).arr(),4),[1,90])
    for f,(a,tk,b) in dict(smile=('Smile',0,0),talk=('Smile',.7,1),calm=('Calm',0,0)).items(): cv2.imwrite(f'k/k_{t}_{f}.png',cv2.resize(kbust(t,a,tk,b),(300,300),interpolation=cv2.INTER_AREA))
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(2) as p: p.map(kstill,('vice','sky','fl'))
    R=[]
    for t in('vice','sky','fl'):
        for f in('smile','talk','calm'): a=cv2.imread(f'k/k_{t}_{f}.png',-1).astype(np.float32); al=a[...,3:]/255; R.append((a[...,:3]*al+np.array((235,228,240))*(1-al)).astype(np.uint8))
    cv2.imwrite('/tmp/kb.jpg',np.hstack(R))
