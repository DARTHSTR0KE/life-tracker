from wrap_layers import *
for th in('vice','sky','fl'):
    s=Sc(th,'night',seed=7,t=0); WR.wr_lights(s); [WR.txt(s,24,424-26*m-8,'JFMAMJJASOND'[m],12,s.lite,s.sky,2.4,body=1) for m in range(12)]; put(f'/home/claude/p12/repo/art/wrap/{TW[th]}/lights.webp',np.ascontiguousarray(s.arr()[...,:3]).astype(np.uint8),86)
