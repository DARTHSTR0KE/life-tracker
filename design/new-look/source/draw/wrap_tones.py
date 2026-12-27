"""The colours of the words under each picture of the wrap: art/wrap/tones.json.
floor: the colour of the ground, ink: light or dark letters, shade: a darker ground where the floor alone is not calm enough."""
import json, os, cv2, numpy as np
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../../art/')
DARK={'vice':'#241433','skyline':'#14223c','first-light':'#16272a'}; LIGHT={'vice':'#fff2e4','skyline':'#f7f9fc','first-light':'#fbf3de'}
def lum(c): c=[(v/255/12.92 if v/255<=.03928 else ((v/255+.055)/1.055)**2.4) for v in c]; return .2126*c[0]+.7152*c[1]+.0722*c[2]
def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in(0,2,4))
def hx(c): return '#%02x%02x%02x'%tuple(int(v) for v in c)
def ratio(a,b): a,b=sorted((lum(a),lum(b)),reverse=True); return (a+.05)/(b+.05)
def tone(w,path):
    a=cv2.imread(ART+path)[1000:1620]; f=tuple(np.median(a.reshape(-1,3),0)[::-1]); d,l=DARK[w],LIGHT[w]
    if ratio(f,rgb(d))>=6.5: return dict(floor=hx(f),ink=d)
    if ratio(f,rgb(l))>=6.5: return dict(floor=hx(f),ink=l)
    z=f; q=0
    while ratio(z,rgb(l))<7.2 and q<.9: q+=.04; z=tuple(v*(1-q) for v in f)
    return dict(floor=hx(f),ink=l,shade=hx(z))
DAY=['wr_open','walk','work','wr_slabs','wr_map','wr_hero','date','dinner','comic_2','flight_2','train_2','bus_2','car_2','bike_2','ferry_2','wedding_2','movie','apart','gym']; NIGHT=['steps','pushups','sleep','game','chai','cinema_2','show_2']
out={w:{**{f'day/{n}':tone(w,f'phone/{w}/day/{n}.webp') for n in DAY},**{f'night/{n}':tone(w,f'phone/{w}/night/{n}.webp') for n in NIGHT},**{n:tone(w,f'wrap/{w}/{f}.webp') for n,f in(('lights','lights'),('rocks','rocks-ro'),('books','books-room'))}} for w in DARK}
json.dump(out,open(ART+'wrap/tones.json','w'),indent=0,separators=(',',':'))
