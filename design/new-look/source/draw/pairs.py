# plans on your own, or both of you: the same place, drawn both ways
import inspect
from sc3 import *
import sc2 as _o, sc3 as _t
def _edit(fn,name,*reps):
    src=inspect.getsource(fn); src=src[src.index('def '):]
    for a,b in reps:
        assert a in src,(name,a[:50]); src=src.replace(a,b,1)
    g=dict(_o.__dict__); g.update(_t.__dict__); exec(src.replace('def '+fn.__name__,'def '+name,1),g); return g[name]
# ---- wedding: he is a guest, so he brings a present; with her, they dance
_W="s.shade(136,G-6,50)"
_src=inspect.getsource(_o.wedding); _a=_src.index("    s.shade(136,G-6,50)"); _b=_src.index("\n",_a)
_line=_src[_a:_b]
def _guest(s):
    b=2.4*abs(math.sin(2*math.pi*s.t)); s.shade(190,G-6,54); gx,gy=210,306-b
    def box(m): s.rec(gx-24,gy-16,48,34,s.cool if s.th!='sky' else s.acc,s.w0); s.rec(gx-4,gy-16,8,34,s.acc2,s.w0*.7); s.rec(gx-27,gy-23,54,10,mix(s.cool if s.th!='sky' else s.acc,s.ink,.12),s.w0*.9); s.rec(gx-4,gy-23,8,10,s.acc2,s.w0*.6); [s.shp([(gx,gy-23),(gx+d*15,gy-37),(gx+d*21,gy-28),(gx+d*9,gy-22)],s.acc2,s.w0*.8) for d in(-1,1)]
    stand(s,178,G-6,.096,kind='wedding',A2=(gx+20,gy+8),A1=(gx-20,gy+12),h=('flat','flat'),ang=(-.1,.1),ab=(1,1),front2=1,over=box,face='Cute' if .3<s.t<.7 else 'Smile',tilt=.02+.03*math.sin(2*math.pi*s.t))
def _dance(s):
    w=2*math.pi*s.t; b=5*abs(math.sin(w)); c=5*abs(math.sin(w+.6)); s.shade(130,G-6,50); s.shade(268,G-6,52); q=6*math.sin(2*w); r=6*math.sin(2*w+.6); x,xa=134,260
    stand(s,xa,G-6-c,.096,who='ar',kind='wedding',d=-1,A2=(xa-40,222-c-r),A1=(xa+38,222-c-r),h=('open','open'),ang=(-1.35,-1.35),ab=(-1,1),face='SmileLol',front2=1,tilt=.05*math.sin(w),lean=.02+.04*math.sin(w+.6)); stand(s,x,G-6-b,.096,kind='wedding',A2=(x+42,216-b-q),A1=(x-37,216-b-q),h=('open','open'),ang=(-1.75,-1.35),up=(-1,1),ab=(-1,1),face='SmileLol',front2=1,tilt=.05*math.sin(w+1),lean=.02+.04*math.sin(w))
def guest_(s,i,c,st='kurta',leg='#e9dcc0',tr='slim'):
    "a friend dressed for a wedding"
    f=dict(FR[i]); f.update(style=st,sl='long' if st=='kurta' else 'short',lg='slim' if st=='kurta' else 'bare',wear=dict(top=c,sl=c,leg=leg if st=='kurta' else f['skin'],shoe='dress' if st=='kurta' else 'heel',oc='#8a4a2a' if st=='kurta' else s.acc),glasses=0); return f
def _crew(s):
    "the friends' circle: one on the dhol, everybody dancing, him in the middle"
    w=2*math.pi*s.t; B=lambda p,h=5:h*abs(math.sin(w+p)); k=.093; g=G-6; F1=guest_(s,2,'#e07a2f' if s.th!='sky' else '#ffc23f'); F2=guest_(s,1,s.acc2 if s.th!='fl' else '#a3344b','lehenga'); F3=guest_(s,0,s.cool if s.th!='sky' else '#e8412f')
    [s.shade(x,g,42) for x in(84,146,218,303)]
    # behind: a friend who claps along
    b=B(.9); cl=5+13*max(0,math.sin(2*w+.9)); xb=146; stand(s,xb,g-13-b,k*.97,who=F3,kind='wedding',A1=(xb+2-cl,258-b),A2=(xb+16+cl,257-b),h=('flat','flat'),ang=(-1.25,-1.85),ab=(1,1),front2=1,face='Smile',tilt=.07*math.sin(w+.9),lean=.03*math.sin(w))
    # the dhol: the two hands take turns
    b=B(.3,3); hx,hy=88,302-b; r1=max(0,math.sin(4*w)); r2=max(0,-math.sin(4*w))
    def dhol(m):
        s.ln([(m.G(m.T(-120,40))[0],m.G(m.T(-120,40))[1]),(hx+26,hy-12)],4.2,s.ink,taper=1); s.ln([(m.G(m.T(-120,40))[0],m.G(m.T(-120,40))[1]),(hx+26,hy-12)],2.4,s.acc2,taper=1)
        s.shp([(hx-28,hy-15),(hx-12,hy-20),(hx+12,hy-20),(hx+28,hy-15),(hx+28,hy+15),(hx+12,hy+20),(hx-12,hy+20),(hx-28,hy+15)],s.wood,s.w0); [s.ln([(hx-26+i*10.4,hy-15),(hx-21+i*10.4,hy+16),(hx-16+i*10.4,hy-16)],1.4,s.cream,j=.1) for i in range(5)]
        for x in(-29,29): s.ell(hx+x,hy,6.5,16.5,s.cream,s.w0*.85,n=16)
    stand(s,84,g-b,k,who=F1,kind='wedding',A1=(hx-44+9*r1*0,hy-4-15*r1),A2=(hx+46,hy-4-15*r2),h=('flat','flat'),ang=(.35-.5*r1,2.75+.5*r2),ab=(-1,1),up=(1,1),front2=1,over2=dhol,face='Smile',tilt=.05*math.sin(2*w))
    # to the right: a friend turning in her lehenga
    b=B(1.6); q=6*math.sin(2*w+1.6); stand(s,303,g-b,k,who=F2,kind='wedding',d=-1,A2=(272,296-b+.5*q),A1=(341,218-b-q),h=('open','relax'),ang=(-1.35,None),ab=(-1,1),front2=1,face='Smile',tilt=.06*math.sin(w+1.6),lean=.02+.05*math.sin(w+1.6))
    # him, in front
    b=B(0); q=7*math.sin(2*w); X=218; stand(s,X,g+4-b,.096,kind='wedding',A2=(X+42,208-b-q),A1=(X-37,210-b+q),h=('open','open'),ang=(-1.70,-1.35),up=(-1,1),ab=(-1,1),face='SmileLol',front2=1,tilt=.05*math.sin(w+1),lean=.02+.04*math.sin(w))
_t._guest,_t._dance,_t._crew=_guest,_dance,_crew
wedding_1=_edit(_o.wedding,'wedding_1',(_line,"    _guest(s)")); wedding_2=_edit(_o.wedding,'wedding_2',(_line,"    _dance(s)")); wedding_3=_edit(_o.wedding,'wedding_3',(_line,"    _crew(s)"))
# ---- films
def _seats(s,both):
    t=s.t; g=s.osc(); X,Y,k=(138 if both else 178),260+1.2*g+DN(.134),.134; bx,by,z=(197 if both else 236),410,1.06; seat=lambda x,y,k,c:s.shp([(x-42*k,y+80*k),(x-42*k,y-14*k),(x-30*k,y-34*k),(x,y-39*k),(x+30*k,y-34*k),(x+42*k,y-14*k),(x+42*k,y+80*k)],c,s.w0)
    w,hk,an,f1,ch=_t.cornhand(t,.08,-1,bx,by,z,(X+26,Y+15),(X+47,Y+66),20); a=None
    if both:
        xa,ya=256,266+DN(.134,'ar')+1.2*s.osc(1,.2); w2,hk2,an2,f2,ch2=_t.cornhand(t,.56,1,bx,by,z,(xa-25,ya+15),(xa-46,ya+66),20); a=fig(s,xa,ya,.134,who='ar',kind='home',d=-1,face='EatingHappy' if ch2 else ('Awe' if .26<t<.5 else 'Cute'),A1=(290,398),A2=w2,h=('relax',hk2),ang=(None,an2),front2=1,low=(900,250,30))
    m=fig(s,X,Y,k,kind='day',face='EatingHappy' if ch else ('Awe' if .74<t or t<.05 else 'Cute'),A1=(X-34,398),A2=w,h=('relax',hk),ang=(None,an),front2=1,low=(900,250,30))
    _t.kernels(s,m,t,.08); both and _t.kernels(s,a,t,.56); s.popcorn(bx,by,z); f1 and _t.overhand(s,m,w,an,'ro','day'); both and f2 and _t.overhand(s,a,w2,an2,'ar')
    [seat(x,430,1.35,s.soft) for x in((20,138,256,374) if both else (-58,60,178,296,414))]; s.nt and s.glow(196,560,330,s.lite,.26+.05*s.osc(3))
_o._seats=_seats
_src=inspect.getsource(_o.cinema); _cl=_src[_src.index("    g=s.osc(); fig(s,138"):].rstrip("\n").split("\n")[0]
cinema_2=_edit(_o.cinema,'cinema_2',(_cl,"    _seats(s,1)")); cinema_1=_edit(_o.cinema,'cinema_1',(_cl,"    _seats(s,0)"))
def cinema(s): cinema_2(s)
def movie_1(s): _t._movie(s,0)
# ---- out together
show_2=_edit(_o.show,'show_2',("fig(s,338,313+J(2),.120,who=FR[3],d=-1,face='Cute',A1=(376,276+J(2)),A2=(296,300),h=('open','fist'),ang=(-1.6,-.9)","fig(s,320,321+J(2),.138,who='ar',kind='day',d=-1,face='SmileLol',A1=(366,248+J(2)),A2=(284,250+J(2)),h=('open','open'),ang=(-1.6,-1.4)"),("fig(s,190,308+J(0)","fig(s,176,308+J(0)"),("A1=(126,228+J(0)),A2=(262,222+J(0))","A1=(112,228+J(0)),A2=(246,222+J(0))"))
def _hero(s):
    def cape(m): w=8*s.osc(1,.3); s.shp([m.G(m.T(-120,60)),m.G(m.T(170,60)),m.G(m.T(380,900)),(m.G(m.T(420,1600))[0]+w*.4,m.G(m.T(420,1600))[1]),(m.G(m.T(30,1680))[0]+w,m.G(m.T(30,1680))[1]),(m.G(m.T(-400,1590))[0]+w,m.G(m.T(-400,1590))[1]),m.G(m.T(-330,900))],s.cool if s.th!='sky' else s.acc,s.w0)
    s.shade(112,G+9,46); m=stand(s,112,G+6,.112,who='ar',kind='sport',wear=dict(leg='#2b2a38',shoe='boot',oc=s.acc,top=s.acc2),legs='slim',style='long',cape=cape,A1=(74,316),A2=(148,232),h=('fist','fist'),ang=(1.6,-1.3),ab=(-1,1),front2=1,face='Cute'); a=lambda u,v:m.G(m.T(u,v)); P=[a(30+(110 if i%2 else 52)*math.cos(i*.628-1.571),430+(110 if i%2 else 52)*math.sin(i*.628-1.571)) for i in range(10)]; s.shp(P,s.acc,2,smooth=False)
_t._hero=_hero
def comic_2(s): _o.comic(s); _hero(s)
# ---- on the way
flight_2=_edit(_o.flight,'flight_2',("    seat(118); fig(s,122","    seat(160); fig(s,172,206+DN(.132,'ar')+1.3*s.osc(1,.3),.132,who='ar',kind='day',lean=.02,tw=.76,F2=(250,424),F1=(226,427),A2=(226,322),A1=(212,326),h=('relax','relax'),ang=(.95,.9),front2=1,face='Cute' if g>0 else 'Smile',tilt=-.06); seat(110); fig(s,112"),("A2=(226,300),A1=(196,304)","A2=(214,300),A1=(184,304)"),("s.box([(202,280),(226,272),(232,292),(208,300)]","s.box([(190,280),(214,272),(220,292),(196,300)]"),("[(208,285),(222,280)]","[(196,285),(210,280)]"))
train_2=_edit(_o.train,'train_2',("    fig(s,118,208","    fig(s,334,213+DN(.132,'ar')+1.1*s.osc(1,.35)+j,.132,who='ar',kind='day',d=-1,lean=.03,tw=.76,F2=(250,424),F1=(276,427),A1=(272,272+j-10*max(0,-g)),A2=(306,290+j),h=('fist','relax'),ang=(-.4,.1),up=(1,1),ab=(1,1),front2=1,over=lambda m:s.cup(256,278-10*max(0,-g),1.0,s.acc2 if s.th!='sky' else s.cool),face='Cute',tilt=.06+.03*s.osc()); fig(s,118,208"),("s.books(290,298,2,.8)","0"),("A2=(232,291+j)","A2=(228,290+j)"))
bus_2=_edit(_o.bus,'bus_2',("(176,FR[4])","(176,'ar')"),("d.get('x')","") if 0 else ("face='Cute' if i==1 else 'Smile'","face='Cute' if i in(1,2) else 'Smile',d=-1 if i==2 else 1,tilt=.08 if i in(1,2) else 0"))
car_2=_edit(_t.car,'car_2',("    fig(s,146,y-142+DN(k)+j,k","    s.clip([(-60,60),(420,60),(420,y-80+j),(-60,y-80+j)]); fig(s,110,y-139+DN(.086,'ar')+j,.086,who='ar',kind='day',lean=-.04,hip=-.10,tw=.84,A2=(142,y-98+j),A1=(78,y-186+j+5*math.sin(2*math.pi*2*t)),h=('open','relax'),ang=(-1.7,.2),ab=(-1,1),front2=1,face='SmileLol' if .3<t<.8 else 'Cute',tilt=-.06+.04*math.sin(2*math.pi*t)); s.unclip(); fig(s,162,y-142+DN(k)+j,k"),("lerp((205,y-101+j),(208,y-108+j)","lerp((213,y-101+j),(216,y-108+j)"),("A1=(186,y-94+j)","A1=(194,y-94+j)"),("s.ell(203,y-103+j","s.ell(211,y-103+j"),("s.suitcase(8,y-158+j,74,52,s.wood)","0"))
bike_2=_edit(_t.bike,'bike_2',("    [s.ln([(-10+((i*131","    x2,y2=atHip(s,hx-46,hy+2,k,who='ar',lean=.10,hip=0,tw=.66); fig(s,x2,y2,k,who='ar',kind='day',lean=.10,hip=0,tw=.66,sit=.7,F1=(X-50,Y-46+j),A1=(x+10,y+62),h=('fist','fist'),ang=(.1,.1),ab=(1,1),over2=lambda m:helmet(s,m,s.acc2 if s.th!='sky' else '#fff1de'),face='SmileLol' if .4<t<.6 else 'Cute',tilt=.04+.03*math.sin(2*math.pi*2*t))\n    [s.ln([(-10+((i*131"))
ferry_2=_edit(_o.ferry,'ferry_2',("s.shade(184,G+3,54);","s.shade(150,G+3,54); s.shade(252,G+3,50); stand(s,262,G,.112,who='ar',d=-1,A1=(294,312),A2=(206,315),h=('relax','relax'),ang=(None,2.0),ab=(1,1),front2=1,face='Cute' if s.osc()>0 else 'Smile',tilt=.05*s.osc());"),("else stand(s,176,G,.112,A2=(246,260)","else stand(s,140,G,.112,A2=(198,321)"),("h=('relax','flat'),ang=(None,.15),ab=(1,1),front2=1,face='Smile')","h=('relax','fist'),ang=(None,1.15),ab=(1,1),front2=1,face='Smile')"),("s.suitcase(50,G-86,62,86,s.acc)","s.suitcase(24,G-86,60,86,s.acc)"))
for f,d in((wedding_1,4.0),(wedding_2,4.0),(wedding_3,4.0),(cinema_1,6.0),(cinema_2,6.0),(movie_1,6.0),(show_2,2.4),(comic_2,4.0),(flight_2,4.0),(train_2,4.0),(bus_2,2.0),(car_2,4.0),(bike_2,4.0),(ferry_2,4.0)): DUR[f.__name__]=d
STILL.update(movie_1=.18,cinema=.18,cinema_1=.18,cinema_2=.18,wedding_1=.12,wedding_2=.05,wedding_3=.05,bike_2=.10,car_2=.10)
PAIR=[('wedding','Wedding'),('cinema','Cinema'),('show','Concert or show'),('comic','Comic con'),('movie','Movie at home'),('bike','On the bike'),('car','Road trip'),('train','Train'),('flight','Flight'),('ferry','Ferry')]
ONE={'wedding':'wedding_1','cinema':'cinema_1','movie':'movie_1'}; TWO={k:k+'_2' for k,_ in PAIR}; TWO['movie']='movie'
