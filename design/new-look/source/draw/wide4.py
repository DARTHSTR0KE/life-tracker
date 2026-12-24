# laptop-wide versions of every picture: the same drawing, with the room or the street going on at both sides
from wide3 import *
import props as _p, sc2 as _sc2, sc3 as _sc3, pairs as _pr, act as _ac
class _Nil:
    def __getattr__(self,k): return lambda *a,**kw:(0,0)
_fig0=_p.fig
def fig_(s,*a,**k): return _Nil() if getattr(s,'nofig',0) else _fig0(s,*a,**k)
for m in (_p,_sc2,_sc3,_pr,_ac): 
    if hasattr(m,'fig'): m.fig=fig_
for _f in list(vars(_pr).values()):
    if callable(_f) and hasattr(_f,'__globals__') and 'fig' in _f.__globals__: _f.__globals__['fig']=fig_
def widen(s):
    "lines and floors that run from edge to edge of the phone now run across the laptop"
    if getattr(s,'_w4',0): return
    s._w4=1; r0,l0,p0=s.rec,s.ln,s.shp
    def ex(P): 
        try: xs=[q[0] for q in P]
        except Exception: return P
        return [((-760 if q[0]<=-4 else 1160 if q[0]>=395 else q[0]),q[1]) for q in P] if min(xs)<=-4 and max(xs)>=395 else P
    s.rec=lambda x,y,w,h,*a,**k: r0(-760,y,1920,h,*a,**k) if x<=-10 and w>=400 else r0(x,y,w,h,*a,**k)
    s.ln=lambda P,*a,**k:l0(ex(list(P)),*a,**k); s.shp=lambda P,*a,**k:p0(ex(list(P)),*a,**k)
def ghosts(s,f,d=410,a=-10,b=406,n=2):
    "the same place again at both sides, without the people"
    s.nofig=1
    for i in range(1,n+1):
        for sg in(-1,1):
            x0,x1=((a-d*i,a-d*(i-1)) if sg<0 else (b+d*(i-1),b+d*i)); s.clip([(x0,-200),(x1,-200),(x1,1000),(x0,1000)]); s.c.save(); s.c.translate(sg*d*i,0); f(s); s.c.restore(); s.unclip()
    s.nofig=0
def sideA(s): shelfunit(s,-214,152,128,258,3); s.plant(-52,412,1.4); s.plant(-262,414,1.8); gal(s,-370,150); chair_(s,520,420,.74); floorlamp(s,648); s.window(440,132,150,140)
def sideB(s): s.window(-216,132,150,140); s.plant(-64,406,1.4); s.plant(-262,414,1.7); shelfunit(s,440,150,150,256,3); s.plant(650,410,1.7); gal(s,-370,150)
def sideC(s): s.window(440,132,150,140); s.plant(430,414,1.5); s.plant(640,412,1.8); shelfunit(s,-250,152,128,258,3); s.plant(-84,412,1.3); gal(s,-370,150); gal(s,620,150)
def mk(f,side=None,gh=None,extra=None):
    def g(s):
        widen(s); f(s)
        if gh is not None: ghosts(s,f,**gh)
        if side: side(s)
        if extra: extra(s)
    return g
def gymside(s):
    for x in(-330,-190,470,610):
        s.window(x,132,110,110)
    for x0 in(-300,-150,520): # racks and a bench
        s.rec(x0,340,96,7,s.wood2,s.w0*.8); s.rec(x0,384,96,7,s.wood2,s.w0*.8); [s.ln([(x0+d,336),(x0+d,G)],5,s.ink,taper=1) for d in(4,92)]
        for yy in(334,378): [(s.ln([(x0+14+i*24,yy),(x0+28+i*24,yy)],4,s.ink,taper=1),s.ell(x0+14+i*24,yy,6,7.5,(s.acc,s.acc2,s.cool)[i],1.6,n=9),s.ell(x0+28+i*24,yy,6,7.5,(s.acc,s.acc2,s.cool)[i],1.6,n=9)) for i in range(3)]
    s.plant(-370,414,1.6); s.plant(700,414,1.7)
def seats(s):
    f=lambda x,y,k,c: s.shp([(x-42*k,y+80*k),(x-42*k,y-14*k),(x-30*k,y-34*k),(x,y-39*k),(x+30*k,y-34*k),(x+42*k,y-14*k),(x+42*k,y+80*k)],c,s.w0)
    both=s._both
    for st,y,k,c,xs in((78,232,.86,mix(s.soft2,s.ink,.30),(40,352)),(102,322,1.15,s.soft2,(-8,400)),(118,430,1.35,s.soft,(20,374) if both else (-58,414))):
        for i in range(1,8): f(xs[0]-st*i,y,k,c); f(xs[1]+st*i,y,k,c)
    [s.rec(x,150,20,60,mix(s.soft2,s.ink,.2),s.w0*.8) for x in(-300,-150,520,670)]; [s.glow(x+10,166,40,s.glow_c,.5) for x in(-300,-150,520,670)]
def cin(f,b):
    def g(s): s._both=b; widen(s); f(s); seats(s)
    return g
def garden(s):
    s.lights(128,40) if 0 else None; c=s.cream
    for a,b in((-760,14),(378,1150)):
        P=[(a+(b-a)*i/24,150+26*math.sin(math.pi*((i%6)/6))) for i in range(25)]; s.ln(P,1.6,s.ink,taper=1); [(s.glow(x,y+6,13,s.glow_c,.7),s.ell(x,y+6,4.4,5.4,('#ffd66b',s.acc,s.cream)[i%3],1.2,n=8)) for i,(x,y) in enumerate(P)]
    for x in(-90,-290,480,680): s.shp([(x-20,G),(x-26,376),(x+26,376),(x+20,G)],s.wood,s.w0,smooth=False); [s.ell(x+dx,364+dy,13,12,q,1.6,n=9) for dx,dy,q in((-16,4,s.acc),(0,-8,s.acc2),(16,3,'#ff8a3c'),(-6,-20,c),(9,-22,s.acc))]
    for x0 in(-240,-190,-140,530,580,630): s.rec(x0-16,372,32,7,s.acc2,s.w0*.8); s.rec(x0-16,330,32,30,s.cream,s.w0*.8); [s.ln([(x0+d,379),(x0+d,G)],3.4,s.ink,taper=1) for d in(-13,13)]
def rail(s):
    c=s.cream if not s.nt else mix(s.cream,s.water,.18); [s.ln([(x,258),(x,426)],4.8,c,taper=1) for x in list(range(-732,0,62))+list(range(424,1150,62))]; [s.ln([(x,426),(195+(x-195)*2.6,844)],1.5,s.wood2) for x in list(range(-404,-20,32))+list(range(420,820,32))]
    for x in(-250,640): s.ell(x,332,50,50,s.acc2,s.w0); s.ell(x,332,28,28,s.water,s.w0)
apart_w=_edit(_o.apart,'apart_w',("(420,-5),(420,900)","(1200,-5),(1200,900)"),("s.rec(-10,404,206,500","s.rec(-760,404,956,500"),("s.rec(196,404,206,500","s.rec(196,404,1000,500"),("[(-10,404),(196,404)]","[(-760,404),(196,404)]"),("[(196,404),(400,404)]","[(196,404),(1160,404)]")) if '_edit' in globals() else None
if apart_w is None: 
    _edit,_o=_pr._edit,_pr._o
    apart_w=_edit(_o.apart,'apart_w',("(420,-5),(420,900)","(1200,-5),(1200,900)"),("s.rec(-10,404,206,500","s.rec(-760,404,956,500"),("s.rec(196,404,206,500","s.rec(196,404,1000,500"),("[(-10,404),(196,404)]","[(-760,404),(196,404)]"),("[(196,404),(400,404)]","[(196,404),(1160,404)]"))
W.update(call=mk(call,sideC),eat=mk(eat,sideA),pushups=mk(pushups,sideB),gym=mk(gym,gymside),sleep=mk(sleep,sideC),dinner=mk(dinner,None,dict(d=330,a=20,b=372)),movie=mk(movie,sideB),movie_1=mk(movie_1,sideB),friends=mk(friends,sideC),pack=mk(pack,sideC),
 apart=mk(apart_w,lambda s:(shelfunit(s,-214,152,128,258,3),s.plant(-262,414,1.8),gal(s,-370,150),shelfunit(s,450,152,128,258,3),s.plant(430,414,1.4),s.plant(640,414,1.7),gal(s,620,150))),
 show=mk(show,None,dict(d=396,a=0,b=392)),show_2=mk(show_2,None,dict(d=396,a=0,b=392)),comic=mk(comic,None,dict()),comic_2=mk(comic_2,None,dict()),flight=mk(flight,None,dict()),flight_2=mk(flight_2,None,dict()),train=mk(train,None,dict()),train_2=mk(train_2,None,dict()),
 cinema_1=cin(cinema_1,0),cinema_2=cin(cinema_2,1),wedding_1=mk(wedding_1,garden),wedding_2=mk(wedding_2,garden),wedding_3=mk(wedding_3,garden),ferry=mk(ferry,rail),ferry_2=mk(ferry_2,rail))
for n in('walk','coffee','rest','bus','bus_2','car','car_2','bike','bike_2'): W[n]=globals()[n]
WIDE=[n for n in ALL if n not in('cinema','wedding')]+['wedding_3']
