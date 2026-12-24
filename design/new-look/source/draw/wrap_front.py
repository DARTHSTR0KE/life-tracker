import sys
from wrap_layers import *
L=json.load(open('../../../../art/wrap/layers.json'))
for th in('vice','sky','fl'):
    s=blank(th,'night',t=0); X,W=36,318; wall={'vice':'#ff8fa8','sky':'#c4553f','fl':'#e8d3a6'}[th]; wall=WR.mix(wall,s.sky,.34); dk=WR.mix(wall,s.ink,.30)
    s.rec(X+W/2-22,G-34,44,36,dk,s.w0); s.rec(X+W/2-16,G-28,14,30,'#ffd66b',1.6); s.rec(X+W/2+2,G-28,14,30,'#ffd66b',1.6); s.shp([(X+W/2-32,G-34),(X+W/2-26,G-44),(X+W/2+26,G-44),(X+W/2+32,G-34)],s.acc if s.th!='fl' else s.acc2,s.w0*.9,smooth=False)
    WR.stand(s,94,G+34,.035,face='Awe',tilt=-.16,kind='day'); WR.lab(s,138,G+36,.46,p=0,look_=-.35,tongue=0)
    a=alpha(s); b=box(a); put(f'../../../../art/wrap/{TW[th]}/lights-front.webp',a[b[1]:b[3],b[0]:b[2]],90); L['worlds'][TW[th]]['front']=dict(file='lights-front.webp',x=b[0]/2,y=b[1]/2,w=(b[2]-b[0])/2,h=(b[3]-b[1])/2)
L['lights']['front']='worlds.<world>.front goes on top of the lit windows'; L['books']['titles']='the first four from the top start at the left, because his legs are in front of them; the others are centred'
json.dump(L,open('../../../../art/wrap/layers.json','w'),indent=1)
