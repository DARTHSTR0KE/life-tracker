# the 29 pictures, second drawing: whole people, one build, richer places, a nod to each world; s.t in 0..1 makes them move
from props import *
G=440 # the line people stand on
def outside(s,near=1,nod=1):
    s.world(312,400,300 if s.th!='vice' else 262,176 if s.th!='vice' else 166,30)
    if s.th=='vice': nod and s.tower(118,312,128); near and s.palm(372,410,214,-14); s.palm(28,408,150,14)
    if s.th=='sky': nod and s.swinger(214,132,.9)
    if s.th=='fl': s.rail(408)
def base(s,win=None,fy=404,corner=1): s.room(fy,win); corner and s.corner()
def walk(s):
    outside(s); s.th=='vice' and s.jetski(300,350,.62); s.th=='fl' and s.coupe(300,438,.60); s.shade(176,G+3,52); stroll(s,166,G,.112)
    if s.th=='sky': s.polaroid(0,0,.01)
def camera(m):
    s=m.s; a=m.G(m.T(30,470)); s.ln([m.G(m.T(-70,60)),m.G(m.T(-60,300)),a],m.lw*.8); s.ln([m.G(m.T(130,60)),m.G(m.T(140,300)),a],m.lw*.8); k=m.k; s.rec(a[0]-70*k,a[1]-6*k,140*k,96*k,s.ink,m.lw*.6,r=3); s.ell(a[0],a[1]+42*k,34*k,34*k,s.cream,m.lw*.6); s.ell(a[0],a[1]+42*k,17*k,17*k,s.cool,m.lw*.5)
def plan(s):
    base(s); s.rug(30,210,G-2,s.acc2); s.rec(190,128,184,180,s.wood,s.w0); s.rec(198,136,168,164,mix(s.wood,s.cream,.45),1.8)
    P=[(226,166,s.acc,-.08,1),(278,160,s.cream,.06,1),(332,168,s.acc2,-.04,0),(226,222,s.cream,.05,0),(282,220,s.cool,-.06,0),(336,226,s.acc,.07,0),(230,274,s.acc2,-.05,0),(286,276,s.cream,.04,0)]
    if s.th=='fl': s.ln([(226,160),(282,214),(332,162),(336,220),(286,270)],1.8,'#e0503f')
    if s.th=='vice': s.ln([(204,290),(214,250),(256,246),(256,196),(306,192),(312,146),(358,142)],5,s.cream,taper=1); s.ln([(204,290),(214,250),(256,246),(256,196),(306,192),(312,146),(358,142)],2.4,s.acc2,taper=1)
    if s.th=='sky': s.web(366,136,56,PI2/4,PI2/2)
    for x,y,c,r,d in P: s.note(x,y,20,c,r,d)
    s.th!='sky' and s.nodwall(60,170,.8); s.shelf(318,352,60,('books',)) if 0 else None; s.plant(356,436,.95); s.shade(112,G+3,50); hx,hy=206,236+3*s.osc()
    stand(s,104,G,.112,kind='home',A2=(hx,hy),front2=1,h=('relax','point'),ang=(None,-.25),A1=(76,300),face='Smile',tilt=.0)
def deskset(s,y=320): s.table(178,384,y,440-y,drawers=1); s.shp([(318,y+34),(330,y+34)],None,1) if 0 else None
def work(s):
    base(s,(32,136,92,116)); s.shelf(252,206,116,('books','pot','clock')); s.nodwall(214,158,.78) if s.th!='sky' else (s.polaroid(206,156,.95,-.1,0),s.polaroid(230,176,.95,.12,1)); s.rug(40,300,G+2,s.acc2); s.chair(132,366)
    y=207+1.3*s.osc(); ty=s.osc(6)*1.6; s.shade(160,G+4,80,6,.25)
    def props(m): deskset(s); s.lamp(360,321,.80); s.laptop(228,321,1.25,1); s.cup(292,321,.9); s.rec(306,311,30,9,s.acc2,s.w0*.7); s.rec(309,304,24,7,s.cream,s.w0*.7)
    fig(s,146,y,.135,kind='home',lean=.07,tw=.72,A2=(216,311+ty),A1=(200,312-ty),h=('type','type'),ang=(.12,.10),up=(1,1),ab=(1,1),F2=(222,425),F1=(194,428),front2=1,over2=props,face='Smile' if s.osc(1,.3)<.92 else 'Cute',tilt=.10+.015*s.osc(2))
def call(s):
    base(s,(30,136,96,120)); s.nodwall(330,300,.01); s.sofa_side=0; s.rug(50,330,G+2,s.acc)
    s.bubble(312,176+2*s.osc(),124,98,s.cream,(-46,18)); s.clip([(312+48*math.cos(a/10),174+39*S_(a/10)) for a in range(63)]); s.heads(306,196+1.5*s.osc(2),.118,FR[1],flip=True); s.unclip()
    s.table(262,382,346,94); s.laptop(318,347,1.05,-1); s.cup(354,347,.9); s.plant(372,346,.62) if 0 else None; s.plant(40,436,1.1); s.shade(170,G+3,56)
    g=s.osc(2); hx,hy=134,180
    m=stand(s,166,G,.112,kind='home',A1=(142,184),ab=(-1,1),h=('fist','open'),ang=(-1.1,-.55+.15*g),up=(1,1),A2=(238+4*g,262-6*g),front2=1,face='Explaining' if g>-.2 else 'Smile',over=lambda m:s.phone(146,172,.25,.95),watch=False)
def eat(s):
    base(s,(260,136,96,116)); s.th!='sky' and s.nodwall(66,160,.85); s.rug(60,330,G+2,s.acc); s.pendant2=0; y=206+1.2*s.osc(); b=max(0,s.osc()); s.stool(134,364,72); s.shade(190,G+4,110,6,.25)
    def table(m):
        s.table(194,380,326,114); s.shp([(188,324),(384,324),(386,348),(368,352),(350,346),(330,352),(310,346),(290,352),(270,346),(250,352),(230,346),(208,352),(188,348)],s.cream if s.th!='vice' else s.acc,s.w0,smooth=False)
        s.c.save(); s.c.translate(-26,-12); s.shp([(240,310),(300,310),(294,328),(284,336),(256,336),(246,328)],s.acc2,s.w0,smooth=False); s.ell(270,310,30,7,s.cream,s.w0*.9); [s.ln([(250+i*8,311),(256+i*7,306),(262+i*7,310)],2,s.acc) for i in range(5)]; s.ell(282,307,6,4,s.leaf,1.3); s.ell(262,306,6,4,'#fff6e6',1.3); s.steam(262,300,28,3); s.c.restore(); s.cup(318,324,1.05,steam=0); s.c.save(); s.c.translate(0,-12)
        if s.th=='sky': s.shp([(318,330),(352,316),(360,332),(346,336)],s.acc,s.w0*.7,smooth=False); [s.ell(a,b_,2.6,2,s.acc2,.7,n=7) for a,b_ in((338,327),(348,328))]
        s.c.restore()
    hx,hy=206-6*b,206+66*(1-b)
    def sticks(m): a=(hx+4,hy-10); e=(212-2*b,194+98*(1-b)); s.ln([(a[0]-8,a[1]+8),(e[0]+10,e[1]-2)],2.2,s.wood if not s.nt else s.acc,taper=1); s.ln([(a[0]-5,a[1]+11),(e[0]+11,e[1]+3)],2.2,s.wood if not s.nt else s.acc,taper=1)
    fig(s,130,y,.135,kind='home',lean=-.05,tw=.74,A2=(212,306),h=('fist','flat'),up=(1,-1),ang=(-.7,.1),ab=(1,1),A1=(hx-16,hy),F2=(206,424),F1=(172,428),front2=1,over2=table,over=sticks,face='EatingHappy',tilt=.05)
def dog(s,x,y,k,col=None,flip=False):
    f=(lambda a,b:(x+(-a if flip else a)*k,y+b*k)); c=col or s.cream; w=PI2*s.t
    for i,(a,b) in enumerate(((-26,-2),(20,2),(-15,2),(31,-2))): q=w*1+i*1.6; dx=7*S_(q); up=-3.5*max(0,math.cos(q)); s.shp([f(a-4,-22),f(a+5,-22),f(a+6+dx,b+up),f(a-3+dx,b+up)],c if i>1 else mix(c,s.ink,.1),s.w0*.85,smooth=False)
    s.shp([f(-34,-40),f(-10,-46),f(20,-46),f(38,-40),f(40,-24),f(20,-16),f(-12,-17),f(-33,-20)],c,s.w0); tg=6*S_(2*w); s.shp([f(-32,-38),f(-46-tg*.3,-52),f(-52-tg,-66),f(-44-tg,-62),f(-28,-44)],c,s.w0)
    s.shp([f(28,-40),f(30,-62),f(44,-70),f(58,-64),f(74,-56),f(74,-47),f(56,-42),f(44,-34)],c,s.w0); s.shp([f(34,-66),f(26,-60),f(24,-42),f(33,-42),f(40,-58)],s.wood,s.w0*.9); s.ell(*f(73,-54),4*k,3.4*k,s.ink,1); s.ell(*f(52,-59),1.9*k,2.4*k,s.ink,.6); s.ell(*f(-4,-34),9*k,6*k,s.wood,0,line=False); s.ln([f(34,-37),f(44,-32)],3.6*k,s.acc2); s.ln([f(60,-45),f(68,-46)],1.4)
def steps(s):
    outside(s); s.shade(132,G+3,52); s.shade(312,G+3,46); d=dict(vice=None,sky=None,fl=None)[s.th]
    hold=(204+4*s.osc(),288+3*s.osc(1,.2)); m=stroll(s,122,G,.112,A2=hold,h=('relax','fist'),face='Smile',front2=1); dog(s,304,G,.92); s.ln([(hold[0]+8,hold[1]+2),(262,344+4*s.osc()),(336,408)],2.1,s.acc2)
    [s.ln([(a,b),(a+24+i*4,b-1)],2.6,s.lite if s.nt else s.ink,a=.7) for i,(a,b) in enumerate(((28,300),(20,330),(30,360)))]
def pushups(s):
    base(s,(258,136,96,112)); s.nodwall(60,164,.8) if s.th!='sky' else s.spider(196,0,158); s.shp([(10,G+4),(36,G-16),(372,G-18),(384,G+2)],s.acc2,s.w0,smooth=False); s.ln([(30,G-6),(376,G-8)],1.6,mix(s.acc2,s.cream,.6)); s.shade(200,G-4,150,6,.25)
    u=(1-math.cos(PI2*s.t))/2; k=.125; X,Y=98,330+34*u; a=1.22+.16*u; fx,fy=352,G-34
    m=fig(s,X,Y,k,kind='sport',d=-1,lean=a,tw=.42,A1=(124,G-22),A2=(96,G-28),h=('flat','flat'),ang=(.12,.12),up=(1,1),ab=(-1,-1),F1=(fx,fy+2),F2=(fx+2,fy-2),lb=(1,1),toe=(1.15,1.15),face='Driven',tilt=.35,legs='shorts',headoff=(-40,-10))
    [s.ln([(168+i*24,300+i*9+20*u),(174+i*24,284+i*9+20*u)],2.4,s.lite if s.nt else s.ink) for i in range(3)]; s.shp([(20,G),(20,G-26),(34,G-26),(34,G)],s.cool,s.w0*.8,smooth=False); s.rec(23,G-32,8,6,s.cream,s.w0*.6)
def gym(s):
    s.room(408); s.rec(24,130,342,128,s.sky2,s.w0); s.clip([(26,132),(364,132),(364,256),(26,256)]); q=St(s.th,s.tm,340,126,2,3,s.boil); q.w0=1.6; q.world(100,132 if s.th=='sky' else 120,264,38,12,.6,ground=False); s.put(q.sf,25,131,.5); s.th=='vice' and s.tower(330,232,80); s.unclip(); s.rec(24,130,342,128,None,s.w0); [s.ln([(x,130),(x,258)],3,s.cream if not s.nt else mix(s.cream,s.wall,.4)) for x in(138,252)]
    s.rec(296,330,84,10,s.wood2,s.w0*.8); s.rec(296,378,84,10,s.wood2,s.w0*.8); [s.ln([(x,322),(x,436)],5,s.wood2,taper=1) for x in(302,374)]
    for y in(328,376):
        for x in(312,340,362): s.rec(x-7,y-7,14,5,mix(s.ink,s.cream,.2),s.w0*.5); s.ell(x-8,y-5,5,7,(s.acc2,s.acc,s.cool)[int(x)%3],s.w0*.6,n=9); s.ell(x+8,y-5,5,7,(s.acc2,s.acc,s.cool)[int(x)%3],s.w0*.6,n=9)
    s.shp([(18,G),(24,368),(60,362),(66,G)],s.soft,s.w0,smooth=False) if 0 else None; s.rug(76,290,G+2,mix(s.ink,s.wall,.4)); s.shade(180,G+3,70)
    u=(1-math.cos(PI2*s.t))/2; by=206-84*u; k=.112; hy=by+4
    def bar(m):
        s.ln([(46,by),(180,by-1.5),(314,by)],5.2,mix(s.lite,s.ink,.25),taper=1); [s.rec(x,by-h/2,w,h,c,s.w0,r=4) for x,w,h,c in((52,13,92,s.acc2),(68,10,66,s.acc),(295,13,92,s.acc2),(282,10,66,s.acc))]
    stand(s,172,G,k,kind='sport',wide=170,A1=(124,hy+3),A2=(228,hy+3),h=('fist','fist'),ang=(-1.45,-1.6),up=(-1,1),ab=(-1,1),front2=1,face='Driven' if u<.85 else 'Cute',over2=None,over=bar)
def read(s):
    base(s,(30,134,80,104)); s.shelf(214,176,96,('books','pot')); s.ln([(364,432),(362,198)],4,s.ink,taper=1); s.glow(350,210,120,s.glow_c,.6); s.shp([(336,204),(346,164),(376,164),(388,204)],s.acc,s.w0,smooth=False); s.ell(364,434,18,5,s.ink,1); s.rug(30,320,G+3,s.cool)
    s.shp([(88,436),(80,330),(88,220),(112,198),(146,200),(160,226),(166,340),(166,436)],s.soft,s.w0); s.ln([(104,216),(100,330)],1.8)
    s.shp([(96,436),(96,366),(110,356),(232,356),(246,366),(246,436)],s.soft,s.w0)
    k=.132; y=218+1.6*s.osc(); 
    def book(m):
        q=s.osc(1,.1); a=(236,300+1.2*s.osc()); s.box([(a[0]-30,a[1]-28),(a[0],a[1]-20),(a[0],a[1]+20),(a[0]-28,a[1]+12)],s.acc2,s.w0); s.box([(a[0],a[1]-20),(a[0]+30,a[1]-30),(a[0]+30,a[1]+10),(a[0],a[1]+20)],s.acc2,s.w0); s.box([(a[0]-27,a[1]-31),(a[0],a[1]-23),(a[0]+27,a[1]-33),(a[0],a[1]-17)],s.cream,1.5); s.ln([(a[0],a[1]-20),(a[0],a[1]+20)],2)
        t=(s.t*2)%2; 
        if .6<s.t<.85: z=(s.t-.6)/.25; s.shp([(a[0],a[1]-21),(a[0]+27*math.cos(math.pi*z),a[1]-31-10*S_(math.pi*z)),(a[0]+27*math.cos(math.pi*z),a[1]+8-10*S_(math.pi*z)),(a[0],a[1]+18)],s.cream,1.6,smooth=False)
    fig(s,146,y,k,kind='home',lean=.10,tw=.74,A2=(252,308),h=('fist','fist'),ang=(-.3,-.5),up=(1,1),ab=(1,1),A1=(212,312),F2=(226,424),F1=(286,392),lb=(-1,-1),toe=(-.25,0),front2=1,over2=None,over=book,face='Smile',tilt=.10,hipo=(0,-10))
    s.shp([(82,440),(80,352),(94,340),(176,342),(186,352),(182,366),(116,368),(116,440)],s.soft2,s.w0); s.stool(300,404,36,s.wood) if 0 else None; s.table(268,330,378,60) if 0 else None; s.books(334,440,4,.95); s.cup(334,398,.85)
    s.th=='fl' and s.briefcase(48,G+2,.8); s.th=='vice' and s.gator(42,G+2,.6,1); s.th=='sky' and s.spider(196,0,146)
def tv(s,x,y,k=1):
    "a screen on its cabinet, seen from the side a little"
    s.table(x-46,x+44,y,G-y+2,s.wood2); s.box([(x-24,y-72),(x+26,y-82),(x+26,y-6),(x-24,y-10)],s.ink,s.w0); P=[(x-20,y-67),(x+22,y-76),(x+22,y-12),(x-20,y-15)]; s.clip(P); s.bg_(P)
    s.unclip(); s.ln([(x-2,y-8),(x-2,y)],4,s.ink,taper=1); s.nt and s.glow(x-30,y-44,150,s.cool,.40+.08*s.osc(3))
def game(s):
    base(s); s.lights(116,16); s.frame(56,142,50,60,None,3); s.nodwall(222,166,.74) if s.th!='sky' else None; s.shelf(258,176,100,('box','box','clock')); s.rug(40,300,G+3,s.acc2); 
    s.shp([(20,G-8),(16,330),(24,268),(44,256),(190,254),(212,264),(220,330),(216,G-8)],s.soft,s.w0); s.ln([(118,262),(118,350)],1.8); s.shp([(34,356),(40,344),(204,344),(214,356),(212,G-10),(32,G-10)],s.soft,s.w0); [s.rec(x,G-10,9,8,s.wood2,s.w0*.8) for x in(36,196)]
    # screen
    x,y=334,352; s.table(290,382,y,90,s.wood2); s.box([(300,268),(372,254),(372,342),(300,338)],s.ink,s.w0); P=[(304,273),(368,261),(368,336),(304,333)]; s.clip(P); s.path(P); s.c.set_source_rgb(*rgb(s.sky2 if s.nt else s.sky)); s.c.fill()
    if s.th=='vice': s.ell(336,300,16,16,s.acc,0,line=False); s.shp([(300,336),(330,304),(342,304),(372,336)],s.ink,0,line=False,smooth=False); s.ln([(336,334-((s.t*3+i/3)%1)*0-0,) if 0 else (336,306+i*10+((s.t*3)%1)*10) for i in range(2)],2,s.cream) ; s.convertible(336+5*s.osc(),332,.13)
    elif s.th=='sky': [s.rec(302+i*13,300-(i*17%23),12,50,s.near,0,line=False) for i in range(6)]; s.swinger(336,262,.42)
    else: s.lasers([((302,282),(370,300)),((302,312),(370,280)),((302,326),(370,322))]); s.scan(326,292,22,26)
    s.unclip(); s.nt and s.glow(290,306,170,s.cool,.36+.07*s.osc(4)); s.rec(300,y+16,30,9,s.ink,s.w0*.6); s.ell(324,y+20,1.6,1.6,s.acc,.4,n=6)
    k=.132; y0=218+1.4*s.osc(); jl=2.2*s.osc(5); s.popcorn(66,348,.72)
    def pad(m): a=(222+s.osc(3)*1.4,300+jl*.5); s.shp([(a[0]-17,a[1]-3),(a[0]-12,a[1]-9),(a[0]+12,a[1]-9),(a[0]+17,a[1]-3),(a[0]+19,a[1]+9),(a[0]+11,a[1]+6),(a[0]-11,a[1]+6),(a[0]-19,a[1]+9)],s.cream,s.w0*.9); s.ell(a[0]-8,a[1]-2,2.4,2.4,s.acc2,.4,n=7); s.ell(a[0]+8,a[1]-2,2,2,s.acc,.4,n=7)
    fig(s,134,y0,k,kind='home',lean=-.05+.03*s.osc(1,.3),tw=.76,A2=(238,304+jl),A1=(204,307-jl),h=('fist','fist'),ang=(-.35,-.5),up=(1,1),ab=(1,1),F2=(232,424),F1=(204,427),front2=1,over=pad,face='Awe' if s.osc(1,.1)>.3 else 'Smile',tilt=.03)
def home(s):
    base(s,(212,128,132,140)); s.shelf(28,196,92,('pot','books','box')); s.rug(100,290,G+3,s.acc); s.plant(50,G+1,1.25); s.plant(330,G+1,1.45); s.th=='sky' and s.spider(104,0,146); s.th=='vice' and s.gator(338,G+4,.55,-1); s.th=='fl' and s.briefcase(286,G+2,.7); s.shade(180,G+3,54); dip=.10*s.osc()
    cx,cy=246,300
    def can(m):
        f=lambda a,b:rot((cx+a,cy+b),.30+dip,(cx,cy)); s.ln([f(-22,0),f(-26,-16),f(-6,-22),f(8,-14)],3.4,s.cool); s.box([f(-16,-14),f(14,-14),f(17,16),f(-19,16)],s.cool,s.w0); s.box([f(14,2),f(44,-14),f(47,-9),f(16,12)],s.cool,s.w0); s.box([f(42,-20),f(52,-14),f(49,-5),f(40,-10)],s.cool,s.w0*.9)
        for i in range(7): q=(s.t*2+i/7)%1; a=f(50,-10); s.ln([(a[0]+4+i*2.4+q*6,a[1]+6+q*50),(a[0]+5+i*2.4+q*7,a[1]+15+q*50)],2,s.waterl if s.nt else s.water)
    stand(s,164,G,.112,kind='home',A2=(222,296),h=('relax','fist'),ang=(None,.3),ab=(1,1),front2=1,face='Smile',tilt=.10,over2=can)
def rest(s):
    outside(s); s.th=='vice' and s.nt and s.ufo(318,150,.8); s.th=='vice' and s.gator(56,G-8,.6,1); s.th=='sky' and (s.box([(300,G-2),(360,G-2),(364,G-16),(296,G-16)],s.cream,s.w0),s.box([(300,G-16),(312,G-44),(372,G-38),(360,G-16)],s.cream,s.w0),s.shp([(318,G-17),(328,G-28),(344,G-28),(352,G-17)],s.acc,s.w0*.8)); s.th=='fl' and s.briefcase(346,G+2,.8)
    s.shp([(40,G+6),(74,G-20),(318,G-22),(346,G+4)],s.acc2,s.w0,smooth=False); [s.ln([(60+i*52,G+3),(84+i*46,G-19)],5,mix(s.acc2,s.cream,.6),taper=1) for i in range(6)]
    y=286+1.8*s.osc(); fig(s,140,y,.122,kind='day' if s.th!='vice' else 'beach',lean=.26,tw=.8,A1=(84,G-20),A2=(122,G-26),h=('flat','flat'),ang=(2.8,2.6),up=(-1,-1),ab=(1,1),F2=(286,G-26),F1=(244,G-16),lb=(-1,-1),toe=(-.5,-.3),face='Calm',tilt=-.10,hipo=(0,0)); s.cup(306 if s.th=='vice' else 206,G-4 if s.th=='vice' else G+3,.9,s.acc,steam=0)
    if s.th=='vice': s.ln([(309,G-18),(316,G-34)],2.4,s.cream); s.shp([(302,G-19),(296,G-28),(308,G-30)],s.leaf,1.3)
def sleep(s):
    base(s,(232,128,120,120)); s.nodwall(180,150,.7) if s.th!='sky' else None; b=s.osc(); s.rug(40,360,G+4,s.cool)
    if s.th=='vice' and s.nt: s.clip([(232,128),(352,128),(352,248),(232,248)]); s.ufo(318,158,.6); s.unclip()
    if s.th=='sky': s.spider(150,0,190)
    s.rec(8,276,16,G-272,s.wood,s.w0,r=5); s.shp([(8,300),(10,262),(24,250),(34,262),(34,340),(8,340)],s.wood,s.w0); s.rec(362,330,14,G-330,s.wood,s.w0,r=4); s.rec(20,372,346,38,s.wood,s.w0); [s.rec(x,408,10,G-408,s.wood2,s.w0*.8) for x in(28,350)]; s.rec(20,352,346,24,s.cream,s.w0,r=6)
    s.shp([(26,354),(34,322),(66,312),(118,316),(132,334),(124,356)],s.cream,s.w0); s.ln([(50,330),(66,326)],1.5); s.heads(97,325+1.2*b,.124,'ro',rot=-1.12,face='Contempt',glasses=False)
    Y=lambda y:y-3.5*b; s.shp([(120,366),(126,330),(156,Y(308)),(206,Y(298)),(250,Y(306)),(300,316),(330,Y(306)),(352,312),(364,340),(368,392),(300,400),(200,394),(124,402),(112,386)],s.soft,s.w0); s.shp([(120,366),(126,330),(150,Y(310)),(166,Y(308)),(156,350),(158,398),(124,402),(112,386)],s.cream,s.w0); s.ln([(200,Y(320)),(216,372)],1.7); s.ln([(262,Y(322)),(256,376)],1.7); s.ln([(316,330),(322,380)],1.7)
    for i in range(12): a,c=s.R.uniform(176,350),s.R.uniform(326,386); s.ln([(a-4,c),(a+4,c)],1.8,s.cream); s.ln([(a,c-4),(a,c+4)],1.8,s.cream)
    [s.shp([(x,G),(x+3,G-13),(x+22,G-14),(x+42,G-5),(x+44,G+1)],s.acc2,s.w0*.8) for x in(138,190)]; s.th=='fl' and (s.shp([(4,292),(14,298),(24,292),(24,306),(14,301),(4,306)],'#241a22',1.2,smooth=False),s.briefcase(300,G+3,.62,0)); s.th=='vice' and s.gator(296,G+3,.55)
    for i,z in enumerate(((132,262,7),(150,234,9),(172,204,12))): q=(s.t+i*.0)%1; s.zed(z[0]+3*s.osc(1,i*.2),z[1]-4*s.osc(1,i*.2),z[2],a=.6+.4*max(0,s.osc(1,-i*.22)))
# ---- us
def date(s):
    outside(s,0,0 if s.th=='sky' else 1); s.lights(118,22); s.shade(128,G+3,50); s.shade(258,G+3,50); hx,hy=194,318+3*s.osc(2)
    s.th=='vice' and s.convertible(318,408,.40); s.th=='fl' and s.coupe(326,410,.5)
    stroll(s,250,G,.112,who='ar',ph=.06,A=210,A1=(hx+4,hy),h=('fist','relax'),face='Cute',d=1); stroll(s,124,G,.112,A2=(hx-2,hy-1),h=('relax','fist'),face='Cute',front2=1); s.heart(196,170-4*s.osc(),9+1*s.osc(2)); s.heart(216,150-6*s.osc(1,.2),5)
def dinner(s):
    base(s,(148,130,94,112),corner=0); s.lights(112,16); s.nodwall(56,170,.7) if s.th!='sky' else s.web(390,112,56,PI2/4,PI2/2); s.frame(316,146,46,56,None,1); s.rug(30,360,G+4,s.acc2); g=s.osc()
    for x,d in((76,1),(316,-1)): s.shp([(x-d*36,360),(x-d*42,262),(x-d*34,250),(x-d*24,258),(x-d*20,360)],s.wood,s.w0); [s.ln([(x+a,368),(x+a*1.1,G+1)],4.4,s.wood2,taper=1) for a in(-30,26)]; s.shp([(x-36,360),(x+34,360),(x+36,371),(x-38,371)],s.wood,s.w0,smooth=False)
    k=.118
    def tab(m): pass
    fig(s,314,232+1.2*g,k,who='ar',d=-1,lean=-.03,tw=.78,F2=(258,426),F1=(276,428),face='Cute' if g>-.5 else 'Smile',A1=(262,334),A2=(246,330),h=('flat','flat'),up=(1,1),ab=(1,1),ang=(.1,.1)); fig(s,78,220-1.2*g,k,lean=-.03,tw=.78,F2=(142,426),F1=(120,428),face='Smile' if g>-.3 else 'Cute',A1=(146,298-22*max(0,g)),A2=(150,330),h=('fist','flat'),up=(1,1),ab=(1,1),ang=(-.5,.1))
    gx,gy=156,292-22*max(0,g); s.shp([(gx-7,gy-20),(gx+7,gy-20),(gx+4,gy-7),(gx-4,gy-7)],s.soft2,1.8); s.ln([(gx,gy-7),(gx,gy+6)],2)
    s.shp([(132,340),(260,340),(268,390),(252,384),(236,392),(216,385),(196,393),(176,385),(156,392),(140,384),(124,390)],s.cream,s.w0,smooth=False); [s.ln([(150+i*24,346),(147+i*25,384)],1.4,mix(s.cream,s.ink,.4)) for i in range(5)]; s.ln([(196,392),(196,G)],6,s.wood2,taper=1); s.ln([(172,G+2),(196,G-10),(220,G+2)],5,s.wood2,taper=1); s.ell(196,340,65,8,s.cream,s.w0)
    s.glow(196,306,90+6*s.osc(4),s.glow_c,.7); s.rec(192,312,8,28,s.sheet,1.8); s.shp([(196,296-2*s.osc(5)),(200,306),(196,312),(192,306)],s.acc,1.7); [ (s.ell(x,340,18,4.5,s.sheet,1.8),s.ell(x,338,9,3,s.acc2,1.4)) for x in(162,232)]; s.shp([(238,318),(250,318),(247,330),(241,330)],s.soft2,1.6); s.ln([(244,330),(244,339)],1.8); s.th=='fl' and (s.ln([(214,338),(212,318)],2,s.leaf),s.ell(212,315,5,5,s.acc2,1.2,n=8))
def couch(s,x0=22,x1=370,y=348):
    s.shp([(x0+12,y+20),(x0+10,y-60),(x0+22,y-92),(x0+50,y-102),((x0+x1)/2,y-104),(x1-50,y-102),(x1-22,y-92),(x1-10,y-60),(x1-12,y+20)],s.soft,s.w0); s.ln([((x0+x1)/2,y-100),((x0+x1)/2,y)],2)
def couchfront(s,x0=22,x1=370,y=348):
    s.shp([(x0+22,y+4),(x0+30,y-8),((x0+x1)/2-3,y-8),((x0+x1)/2,y+4),((x0+x1)/2-4,y+34),(x0+24,y+34)],s.soft,s.w0); s.shp([((x0+x1)/2,y+4),((x0+x1)/2+3,y-8),(x1-30,y-8),(x1-22,y+4),(x1-24,y+34),((x0+x1)/2+4,y+34)],s.soft,s.w0); s.rec(x0+22,y+32,x1-x0-44,40,s.soft2,s.w0,r=5); [s.rec(x,y+72,11,16,s.wood2,s.w0*.8) for x in(x0+32,x1-44)]
    for a,b in((x0,x0+30),(x1-30,x1)): s.shp([(a,y+74),(a-2,y-20),(a+8,y-34),(b-8,y-34),(b+2,y-20),(b,y+74)],s.soft2,s.w0)
def movie(s):
    base(s,corner=0); s.lights(114,20); s.frame(170,146,54,42,None,3); s.nodwall(64,170,.68) if s.th!='sky' else s.web(0,112,56); s.rug(30,360,G+4,s.cool); g=s.osc(); couch(s); 
    fig(s,136,226+1.4*g,.124,kind='home',tw=.95,lean=.04,F2=None,F1=None,face='Cute',tilt=.10,A1=(116,322),A2=(188,322),h=('relax','relax'),front2=1,ang=(.5,.4)); fig(s,250,234+1.4*s.osc(1,.1),.120,who='ar',kind='home',d=-1,tw=.95,lean=.04,face='Awe' if g>.75 else 'Cute',tilt=.12,A1=(264,320),A2=(208,322),h=('relax','relax'),ang=(.4,.3),front2=1)
    couchfront(s); s.shp([(74,340),(110,326),(196,334),(290,326),(324,342),(330,398),(300,408),(196,400),(96,408),(68,396)],s.cool,s.w0); [s.ln([(92+i*24,338+(i%3)*4),(90+i*25,398)],1.6) for i in range(10)]; [s.shp([(x,G+2),(x+1,G-18),(x+14,G-20),(x+20,G-8),(x+32,G-5),(x+33,G+2)],c,s.w0*.9) for x,c in((116,s.cream),(150,s.cream),(218,s.acc),(248,s.acc))]
    s.popcorn(196,334,1.0); [s.ell(196+a*1.0,300-b*max(0,s.osc(1,-.1)),3,3,s.cream,1,n=7) for a,b in((-6,16),(5,24))]; s.nt and s.glow(196,520,330,s.lite,.36+.06*s.osc(3))
def apart(s):
    s.bg(s.wall); s.c.save(); s.path([(196,-5),(420,-5),(420,900),(190,900)]); s.c.set_source_rgb(*rgb(mix(s.soft2,s.wall,.45))); s.c.fill(); s.c.restore()
    s.rec(-10,404,206,500,s.floor,0,line=False); s.rec(196,404,206,500,mix(s.floor,s.soft2,.35),0,line=False); s.ln([(-10,404),(196,404)],s.w0); s.ln([(196,404),(400,404)],s.w0); s.window(20,132,66,84); s.window(306,132,62,80); s.nodwall(142,176,.6) if s.th!='sky' else s.web(0,112,46); s.rug(8,186,G+3,s.acc2); s.rug(206,384,G+3,s.acc); g=s.osc()
    for x,d,w,c in((62,1,'ro',s.soft),(330,-1,'ar',s.cool)):
        s.shp([(x-d*48,G),(x-d*52,372),(x-d*44,326),(x-d*26,318),(x-d*12,360),(x+d*36,366),(x+d*46,384),(x+d*42,G)],c,s.w0)
        fig(s,x-d*2,(250 if w=='ro' else 256)+DN(.104,w)+1.2*g*d,.104,who=w,kind='home',d=d,lean=.08,tw=.8,F2=(x+d*66,G-13),F1=(x+d*48,G-12),A1=(x+d*44,341),A2=(x+d*58,339),h=('type','type'),ang=(.15,.12),over2=lambda m,x=x,d=d:s.laptop(x+d*62,348,.98,d),ab=(1,1),up=(1,1),front2=1,face='Cute' if d*g>-.4 else 'Smile',tilt=.06)
    [s.table(a,b,392,G-392+4) for a,b in((138,182),(212,256))]; s.cup(160,392,.8); s.cup(234,392,.8,s.acc2)
    s.ln([(196,-5),(194,430),(192,900)],4,s.lite,taper=1); P=[(96,196),(140,170),(196,160),(254,170),(300,200)]; s.ln(P,2.4,s.acc2); s.heart(196,158-3*g,11+1.2*s.osc(2)); q=cat(P); i=int((s.t%1)*(len(q)-1)); s.heart(q[i][0],q[i][1],5)
def friends(s):
    base(s,corner=0); s.lights(116,24); s.glow(196,170,190,s.glow_c,.42); s.frame(166,140,60,50,s.acc,1); s.nodwall(48,176,.62) if s.th!='sky' else s.web(390,112,56,PI2/4,PI2/2); s.rug(20,372,G+4,s.cool); g=s.osc()
    k=.118; Y=lambda i:1.8*s.osc(1,i*.23)+13
    fig(s,60,226+DN(k,FR[2])+Y(0),k,who=FR[2],face='Smile',A1=(60,309),A2=(100,309),h=('flat','flat'),ang=(.1,.1),front2=1); fig(s,336,228+DN(k,FR[0])+Y(1),k,who=FR[0],d=-1,face='SmileLol' if g>-.2 else 'Cute',A1=(338,309),A2=(298,309),h=('flat','flat'),ang=(.1,.1),front2=1,tilt=.05*g); fig(s,246,232+DN(k,FR[1])+Y(2),k,who=FR[1],d=-1,face='Cute',A1=(250,309),A2=(208,309),h=('flat','fist'),ang=(.1,.1),front2=1); fig(s,150,222+DN(k)+Y(3),k,kind='home',face='Cute' if g>-.3 else 'Smile',A1=(146,309),A2=(196,288-8*max(0,g)),h=('flat','fist'),ang=(.1,-.6),front2=1)
    s.shp([(204,284-8*max(0,g)),(230,273-8*max(0,g)),(225,291-8*max(0,g))],s.acc,1.8,smooth=False)
    s.c.save(); s.c.translate(0,-22)
    s.shp([(12,346),(380,346),(386,G+4),(362,G+10),(338,G+3),(312,G+10),(286,G+3),(258,G+10),(230,G+3),(200,G+10),(170,G+3),(142,G+10),(112,G+3),(84,G+10),(56,G+3),(30,G+10),(6,G+4)],s.cream if s.th!='vice' else s.acc,s.w0,smooth=False); [s.ln([(30+i*28,352),(28+i*28.5,G+2)],1.5,mix(s.cream,s.ink,.35)) for i in range(13)]; [s.ln([(10,G-26),(384,G-26)],3,s.acc2,taper=1)]; s.shp([(6,334),(24,326),(368,326),(386,334),(386,350),(6,350)],s.wood,s.w0,smooth=False); s.ell(196,332,40,7.5,s.cream,s.w0*.9); s.ell(196,330.5,33,5.8,s.acc,1.7); [s.ell(196+a,330.5+b,3.6,2,s.acc2,1.1,n=7) for a,b in((-19,0),(-6,2),(8,-2),(19,1.5))]
    [s.cup(x,336,.9,c,0) for x,c in((92,s.cool),(292,s.acc2),(352,s.cream))]; [s.rec(x,330,15,10,c,1.4) for x,c in((22,s.cream),(42,s.acc2),(316,s.cream))]; s.c.restore()

# ---- out
def jetwin(s,x,y,w,h,q=1):
    s.rec(x-9,y-9,w+18,h+18,s.cream if not s.nt else mix(s.cream,s.wall,.35),s.w0,r=min(w,h)*.5); P=[(x+w/2+w/2*math.cos(a/10),y+h/2+h/2*math.copysign(abs(S_(a/10))**.8,S_(a/10))) for a in range(63)]; s.path(P); s.c.set_source_rgb(*rgb(s.sky)); s.c.fill(); s.clip(P); s.nt and s.stars(6,y+h*.6,x,x+w); q and s.moonset(x+w*.62,y+h*.32,9); o=(s.t*w)%w
    for j in(0,1):
        for i in range(-1,4): a=x+i*w*.5-o*(.5 if j else 1)*(1 if j==0 else .999); b=y+h*.72+j*9; s.shp([(a-14,b+10),(a-9,b),(a,b-5),(a+10,b-1),(a+15,b+10)],s.cream if not s.nt else mix(s.cream,s.sky,.35),1.4)
    s.unclip(); s.shp(P,None,s.w0,smooth=False)
def flight(s):
    s.bg(s.wall); s.shp([(-10,112),(400,108),(400,136),(-10,140)],s.wall2,s.w0); [s.ln([(x,110),(x,138)],1.7) for x in(70,200,330)]; [jetwin(s,x,166,50,76,x==188) for x in(30,188,300)]; s.rec(-10,G-2,420,500,s.floor,0,line=False); s.ln([(-10,G-2),(400,G-2)],s.w0); s.ln([(-10,280),(400,280)],1.8,s.wall2); g=s.osc()
    def seat(x,k=1): s.shp([(x-46,372),(x-56,236),(x-50,212),(x-24,206),(x-14,226),(x-10,346),(x+48,350),(x+54,364),(x+48,378),(x-30,380)],s.soft,s.w0); s.shp([(x-54,236),(x-50,206),(x-22,202),(x-14,224),(x-18,240)],s.cream,s.w0*.9); s.ln([(x-10,380),(x-10,G-2)],7,s.ink,taper=1); s.ln([(x+36,380),(x+36,G-2)],7,s.ink,taper=1)
    seat(118); fig(s,122,206+DN(.132)+1.4*g,.132,kind='day',lean=.03,tw=.76,F2=(216,424),F1=(190,427),A2=(226,300),A1=(196,304),h=('fist','fist'),ang=(-.5,-.6),up=(1,1),ab=(1,1),front2=1,face='Smile' if g>-.4 else 'Cute',tilt=.07,over=lambda m:(s.box([(202,280),(226,272),(232,292),(208,300)],s.acc,s.w0*.9),s.ln([(208,285),(222,280)],1.3)))
    s.shp([(62,346),(150,348),(156,358),(66,358)],s.soft2,s.w0,smooth=False); [s.ln([(x,384),(x,G-2)],7,s.ink,taper=1) for x in(322,366)]; s.shp([(312,392),(308,340),(296,236),(300,212),(312,204),(340,204),(350,214),(352,240),(362,340),(402,350),(402,392)],s.soft,s.w0); s.shp([(296,238),(298,212),(312,202),(340,202),(351,214),(352,240),(330,246)],s.cream,s.w0*.9); s.shp([(308,318),(346,318),(350,352),(312,352)],s.soft2,s.w0*.8,smooth=False); s.box([(238,303),(306,301),(306,310),(238,312)],s.cream,s.w0*.9); s.cup(276,301,.95);  
    if s.th=='vice': s.clip([(300,166),(350,166),(350,242),(300,242)]); s.unclip()
    s.th=='fl' and s.briefcase(288,G,1.5); s.th!='fl' and s.suitcase(252,G-54,74,52,s.acc2)
def train(s):
    s.bg(s.wall); q=St(s.th,s.tm,372,190,2,8,s.boil); q.w0=2; q.world(118,150,290,48,18,.8); q.th=='vice' and q.palm(70,160,96,10); P=[(150,142),(376,142),(376,276),(150,276)]; s.clip(P); s.put(q.sf,30,126,.5); s.th=='vice' and s.tower(330,232,70); s.th=='sky' and s.swinger(300,120,.6); o=(s.t*60)%60; [s.ln([(140+i*60-o,268),(160+i*60-o,268)],3,s.lite,a=.6) for i in range(6)]; x=380-(s.t*300)%300; s.ln([(x,142),(x,276)],5,s.near if s.nt else s.mid,taper=1); s.unclip()
    f=s.cream if not s.nt else mix(s.cream,s.wall,.35); s.rec(150,142,226,134,None,s.w0,r=10); s.rec(142,134,242,150,None,s.w0,r=14); s.ln([(-10,128),(400,126)],5,f,taper=1); [s.ln([(x,128),(x,118)],3,f,taper=1) for x in(40,120)]; s.suitcase(26,104 if 0 else 100,60,26,s.acc2) if 0 else None; s.rec(16,150,100,8,f,s.w0*.8); s.suitcase(18,102,92,48,s.acc2)
    s.rec(-10,G-4,420,500,s.floor,0,line=False); s.ln([(-10,G-4),(400,G-4)],s.w0); g=s.osc(); j=.8*s.osc(4)
    s.shp([(60,G-4),(56,238),(66,212),(98,210),(110,234),(114,350),(180,354),(186,368),(180,G-20),(172,G-4)],s.soft,s.w0); s.shp([(58,240),(66,210),(98,208),(110,232),(108,246)],s.cream,s.w0*.9)
    s.shp([(392,G-4),(392,230),(372,226),(356,240),(352,350),(310,354),(304,368),(310,G-4)],s.soft,s.w0)
    def tab(m): s.rec(238,298,70,9,s.wood,s.w0); s.ln([(272,307),(272,G-4)],6,s.wood2,taper=1); s.books(290,298,2,.8)
    fig(s,118,208+DN(.132)+1.2*g+j,.132,kind='day',lean=.03,tw=.76,F2=(212,424),F1=(186,427),A1=(196,266-14*max(0,g)),A2=(232,291+j),h=('fist','flat'),ang=(-.4,.1),up=(1,1),ab=(1,1),front2=1,over2=tab,over=lambda m:s.cup(212,272-14*max(0,g),1.0),face='Calm' if g>0 else 'Smile',tilt=-.02); s.th=='fl' and s.briefcase(250,G-2,1.4)
def bus(s):
    s.world(300,404,300,164,26); s.th=='vice' and (s.tower(60,300,120),s.palm(366,408,220,-22)); s.th=='sky' and s.swinger(120,110,.6); j=1.2*s.osc(4); s.shade(136,436,240,7); s.c.save(); s.c.translate(0,j)
    s.shp([(-104,404),(-106,212),(-96,190),(334,188),(356,198),(368,300),(376,404)],s.acc,s.w0+.4,smooth=False); s.rec(-106,316,478,14,s.cream,2); s.rec(12,192,322,14,s.cream,2) if 0 else None; X=[-46,28,102,176,250]; s.rec(120,340,150,34,s.cream,s.w0*.8,r=5)
    if s.th=='vice': s.flamingo(146,370,.36,s.acc2); [s.ln([(166,350+i*8),(256-i*14,350+i*8)],2.4,s.acc2) for i in range(3)]
    elif s.th=='sky': s.shp([(134,366),(156,346),(166,366)],s.acc2,1.4,smooth=False); [s.ln([(176,350+i*8),(258-i*14,350+i*8)],2.4,s.acc2) for i in range(3)]
    else: s.ell(148,357,11,11,s.acc,1.6); s.ln([(148,357),(148,349)],1.6); s.ln([(148,357),(154,360)],1.6); [s.ln([(170,350+i*8),(258-i*14,350+i*8)],2.4,s.acc2) for i in range(3)]
    for x in X: s.rec(x,214,66,80,mix(s.sky2,s.glow_c,.30) if s.nt else s.sky2,s.w0,r=7)
    for i,(x,w) in enumerate(((28,FR[3]),(102,'ro'),(176,FR[4]),(-46,FR[5]))): s.clip([(x+1,215),(x+65,215),(x+65,293),(x+1,293)]); s.shp([(x+4,296),(x+6,250),(x+20,246),(x+26,296)],s.soft,1.8); fig(s,x+32,257+DN(.063,w)+1.2*s.osc(2,i*.2),.063,who=w,face='Cute' if i==1 else 'Smile',A1=(x+16,340),A2=(x+60,340)); s.unclip(); s.rec(x,214,66,80,None,s.w0,r=7)
    s.box([(326,212),(350,212),(360,302),(326,302)],s.sky2,s.w0); s.ln([(330,296),(344,262)],2); s.ell(368,364,7,9,s.cream,2); s.rec(-112,386,20,8,s.cream,2); s.c.restore(); s.glow(378,364,64,s.glow_c,.7)
    for x in(10,296): s.shp([(x-42,404+j),(x-34,374+j),(x,361+j),(x+34,374+j),(x+42,404+j)],mix(s.acc,s.ink,.6),0,line=False); s.wheel(x,403,34,PI2*s.t,6)
    [s.ln([(-4,y),(24+y%23,y)],2.6,s.lite if s.nt else s.ink,a=.8) for y in(250,336)]
def car(s):
    s.world(300,396,292,168,28); s.th=='vice' and (s.tower(120,300,120),s.palm(36,404,180,14),s.palm(368,402,220,-22)); s.th=='fl' and s.rail(398,36); s.th=='sky' and s.swinger(96,110,.6); s.shade(196,438,180,8); j=1.2*s.osc(3); y=432
    s.shp([(236,y-88),(250,y-140),(257,y-140),(253,y-88)],mix(s.lite,s.sky,.4),2.2,smooth=False,a=.85); s.suitcase(44,y-128,50,34,s.wood)
    fig(s,166,278+j,.118,kind='day',lean=.05,tw=.8,A2=(228,346+j),A1=(206,352+j),h=('fist','fist'),ang=(-.6,-.7),up=(1,1),ab=(1,1),front2=1,face='Cute' if s.osc()>-.5 else 'Smile'); s.ell(226,344+j,11,19,None,3.2,rot=.35)
    s.convertible(192,y+j,1.62,wheel=PI2*s.t); 
    if s.th=='vice': [s.ln([(130+i*18+6*s.osc(1,i*.2),226-i*8),(134+i*18+6*s.osc(1,i*.2),216-i*8),(142+i*18+6*s.osc(1,i*.2),218-i*8)],2,s.acc) for i in range(0)]
    [s.ln([(-6+i*4,q),(20+q%17,q)],2.6,s.lite if s.nt else s.ink,a=.8) for i,q in enumerate((300,322,352))]
def bike(s):
    outside(s,nod=1); s.shade(196,G+3,120,7); w=PI2*s.t; r=40; bx,fx,by=112,282,G-r-2; col=s.acc2 if s.th!='sky' else s.acc; cr=(188,by+4); seat=(166,by-66); head_=(258,by-72); 
    s.cyclewheel(bx,by,r,w); s.cyclewheel(fx,by,r,w)
    foot=lambda a:(cr[0]+15*math.cos(w+a),cr[1]+15*S_(w+a)); f1,f2=foot(0),foot(math.pi)
    def frame(m):
        for a,b in(((bx,by),cr),((bx,by),(seat[0]+4,seat[1]+16)),(cr,(seat[0]+2,seat[1]+4)),((seat[0]+5,seat[1]+18),(head_[0],head_[1]+16)),(cr,(head_[0]+2,head_[1]+24)),((fx,by),(head_[0]-2,head_[1]))): s.ln([a,b],7.2,s.ink,taper=1); s.ln([a,b],4.2,col,taper=1)
        s.ln([(head_[0]-2,head_[1]),(head_[0]-6,head_[1]-14),(head_[0]-20,head_[1]-14)],4,s.ink); s.shp([(seat[0]-18,seat[1]-2),(seat[0]-14,seat[1]-8),(seat[0]+14,seat[1]-7),(seat[0]+20,seat[1]-2),(seat[0],seat[1]+4)],s.wood2,s.w0*.8); s.ell(*cr,11,11,None,2.4); s.ln([(bx+2,by-7),(cr[0],cr[1]-11)],1.4); s.ln([(bx+2,by+7),(cr[0],cr[1]+11)],1.4); s.ln([(bx-46,by-14),(bx-24,by-42),(bx+14,by-44),(bx+38,by-24)],3,col); s.ln([(fx-34,by-30),(fx-8,by-46),(fx+26,by-38)],3,col)
        s.box([(head_[0]+6,head_[1]-20),(head_[0]+44,head_[1]-20),(head_[0]+38,head_[1]+8),(head_[0]+12,head_[1]+8)],s.wood,s.w0*.9); [s.ln([(head_[0]+13+i*8,head_[1]-18),(head_[0]+16+i*6,head_[1]+6)],1.2) for i in range(4)]; [s.ell(head_[0]+14+i*10,head_[1]-24,6,6,c,1.4,n=8) for i,c in enumerate((s.acc,s.leaf,s.acc2))]; s.ln([cr,f1],3.4,s.ink); s.ln([cr,f2],3.4,s.ink); s.nt and s.glow(fx+6,by-56,54,s.glow_c,.5); s.ell(fx-16,by-52,5,6,s.acc,1.5,n=8)
    k=.108; hip=(seat[0]+4,seat[1]-10); y=hip[1]-1010*k; x=hip[0]+24*0+18; P=(head_[0]-16,head_[1]-15)
    m=Man(s,x,y,k); frame(None) if 0 else None
    fig(s,x-6,y+1.5*s.osc(2),k,kind='day',lean=.0,tw=.6,F2=(f2[0]-6,f2[1]-14),F1=None,A2=(P[0]+3,P[1]),A1=None,h=('fist','fist'),ang=(.2,.2),up=(1,1),ab=(1,1),nohead=1,face='Cute',front2=0); frame(None)
    fig(s,x-6,y+1.5*s.osc(2),k,kind='day',lean=.0,tw=.6,F2=None,F1=(f1[0]-6,f1[1]-14),A2=None,A1=P,h=('fist','fist'),ang=(.2,.2),up=(1,1),ab=(1,1),face='Cute')
    [s.ln([(6+i*5,q),(44+i*9,q-1)],2.6,s.lite if s.nt else s.ink,a=.8) for i,q in enumerate((250,276,304))]
def ferry(s):
    W=s.VW; s.world(286,900,300,170,30,ground=False); s.rec(-20,286,W+40,600,s.water,0,line=False); s.ln([(-10,286),(400,287)],1.8); s.th=='vice' and (s.tower(60,286,110),s.jetski(318,322,.6)); s.th=='sky' and s.swinger(110,120,.55)
    for i in range(26): x,y=s.R.uniform(0,390),s.R.uniform(296,400); l=s.R.uniform(10,28); o=5*s.osc(1,i*.13); s.ln([(x+o,y),(x+l*.5+o,y-2.4),(x+l+o,y)],1.9,s.waterl,a=.8)
    for i in range(6): s.ln([(280-i*3,294+i*12),(320+i*3,294+i*12)],2.4,s.moon if s.nt else s.waterl,a=.9)
    s.boat(70+4*s.osc(),302,.9); [s.ln([(x-13,y-5-3*s.osc(2)),(x-5,y-9),(x,y),(x+6,y-9),(x+14,y-4-3*s.osc(2))],2.6,s.lite if s.nt else s.ink) for x,y in((96,160),(142,136),(248,128))]
    c=s.cream if not s.nt else mix(s.cream,s.water,.18); s.rec(-20,424,W+40,600,s.wood,s.w0); [s.ln([(x,426),(195+(x-195)*2.6,844)],1.5,s.wood2) for x in range(-20,420,32)]
    for y in(263,300,338,376,410): s.ln([(-10,y),(400,y)],4.6,c,taper=1)
    for x in(12,68,124,250,306,362): s.ln([(x,258),(x,426)],4.8,c,taper=1)
    s.ell(328,332,50,50,s.acc2,s.w0); s.ell(328,332,28,28,s.water,s.w0); [s.shp([(328+29*math.cos(a-.28),332+29*S_(a-.28)),(328+49*math.cos(a-.24),332+49*S_(a-.24)),(328+49*math.cos(a+.24),332+49*S_(a+.24)),(328+29*math.cos(a+.28),332+29*S_(a+.28))],s.cream,1.5,smooth=False) for a in(.78,2.35,3.92,5.5)]
    s.shade(184,G+3,54); stand(s,176,G,.112,A2=(252,326),h=('relax','fist'),ang=(None,.1),front2=1,A1=(130,268),ab=(1,1),face='Calm' if s.osc()>.2 else 'Smile') if 0 else stand(s,176,G,.112,A2=(246,260),h=('relax','flat'),ang=(None,.15),ab=(1,1),front2=1,face='Smile'); s.suitcase(50,G-86,62,86,s.acc) if s.th!='fl' else s.briefcase(88,G+2,1.45)
def pack(s):
    base(s,(268,128,90,112)); s.rec(28,132,58,78,s.cream,s.w0); [(s.rec(37,147+i*15,7,7,None,1.6),s.ln([(50,151+i*15),(76-(i%2)*7,151+i*15)],2),(i<2 and s.ln([(37,151+i*15),(41,155+i*15),(48,144+i*15)],2.4,s.leaf2))) for i in range(4)]; s.nodwall(176,164,.72) if s.th!='sky' else s.spider(200,0,150); s.rug(20,200,G+3,s.acc2)
    s.rec(370,300,12,G-300,s.wood,s.w0,r=4); s.rec(188,384,188,30,s.wood,s.w0); [s.rec(x,412,9,G-412,s.wood2,s.w0*.8) for x in(196,362)]; s.shp([(184,386),(188,366),(372,364),(374,386)],s.soft,s.w0,smooth=False); g=(1-math.cos(PI2*s.t))/2
    s.shp([(228,366),(236,300),(346,300),(354,366)],s.acc2,s.w0,smooth=False); s.shp([(238,360),(244,308),(338,308),(344,360)],s.cream,1.8,smooth=False); [s.rec(x,y,w,h,c,s.w0*.8,r=5) for x,y,w,h,c in((240,346,46,16,s.cool),(292,344,46,18,s.acc),(248,334,38,13,s.cream),(296,332,34,13,s.soft2))]
    s.box([(226,362),(356,362),(360,390),(222,390)],s.acc2,s.w0); s.ln([(226,376),(356,376)],1.8); s.rec(278,370,28,12,s.cream,1.8,r=4)
    X,Y=208+44*g,300+24*g-26*S_(math.pi*g)
    def cloth(m): s.shp([(X-14,Y-12),(X+22,Y-14),(X+24,Y+6),(X-12,Y+9)],s.acc if s.th!='sky' else s.cream,s.w0,smooth=False); s.ln([(X-10,Y-2),(X+20,Y-4)],1.4)
    s.shade(120,G+3,52); stand(s,116,G,.112,kind='home',A2=(X+4,Y+4),A1=(X-14,Y+6),h=('flat','flat'),ang=(0,0),up=(1,1),ab=(1,1),front2=1,over=cloth,lean=-.05-.08*g,face='Smile',tilt=.10); s.shp([(20,G),(22,G-12),(40,G-11),(54,G-3),(54,G+2),(20,G+2)],s.cream,s.w0*.8)
def cinema(s):
    s.bg(mix(s.wall,s.ink,.45) if s.nt else s.wall2); a=.17+.03*s.osc(3); s.c.save(); s.path([(196,112),(-60,430),(450,430)]); s.c.set_source_rgba(*rgb(s.lite),a); s.c.fill(); s.c.restore(); s.rec(172,98,48,28,s.ink,2,r=4); s.glow(196,120,60,s.lite,.8); s.ell(196,113,8,7,s.lite,1.6); [s.rec(x,150,20,60,mix(s.soft2,s.ink,.2),s.w0*.8) for x in(4,366)]; [s.glow(x,166,40,s.glow_c,.5) for x in(14,376)]; s.th=='sky' and s.web(0,112,60)
    def seat(x,y,k,c): s.shp([(x-42*k,y+80*k),(x-42*k,y-14*k),(x-30*k,y-34*k),(x,y-39*k),(x+30*k,y-34*k),(x+42*k,y-14*k),(x+42*k,y+80*k)],c,s.w0)
    for i,x in enumerate((40,118,196,274,352)): seat(x,232,.86,mix(s.soft2,s.ink,.30)); i in(0,1,3) and fig(s,x+(i==3)*4,244+DN(.098,FR[(i+2)%6])+1.2*s.osc(1,i*.3),.098,who=FR[(i+2)%6],d=-1 if i>2 else 1,A1=(x-20,320),A2=(x+30,320))
    for i,x in enumerate((-8,94,196,298,400)): seat(x,322,1.15,s.soft2)
    g=s.osc(); fig(s,138,280+1.2*g,.140,kind='day',face='Awe' if g>-.4 else 'Cute',A1=(112,390),A2=(190,350-14*max(0,-g)),h=('relax','fist'),ang=(None,-.6),front2=1); fig(s,254,288+1.2*s.osc(1,.2),.136,who='ar',kind='home',d=-1,face='Cute',A1=(278,392),A2=(214,372),h=('relax','relax'),front2=1); s.popcorn(196,398,1.05); [seat(x,426,1.35,s.soft) for x in(20,138,256,374)]; s.nt and s.glow(196,560,330,s.lite,.26+.05*s.osc(3))
def show(s):
    s.bg(mix(s.wall,s.ink,.35) if s.nt else s.sky2)
    for i,(x,a,c) in enumerate(((70,.30,s.acc2),(150,.10,s.acc),(240,-.10,s.cool),(320,-.30,s.acc2))): a+=.14*s.osc(1,i*.25); s.c.save(); s.path([(x-6,128),(x+6,128),(x+math.tan(a)*300+60,400),(x+math.tan(a)*300-60,400)]); s.c.set_source_rgba(*rgb(c),.32); s.c.fill(); s.c.restore(); s.rec(x-9,114,18,16,s.ink,1.6,r=3)
    s.ln([(-10,114),(400,112)],5,s.ink,taper=1); s.th=='vice' and s.flamingo(46,214,.9); s.th=='sky' and s.web(390,114,64,PI2/4,PI2/2); s.rec(-10,266,410,30,s.wood,s.w0); b=2*abs(s.osc(2)); stand(s,196,266-b,.048,who=FR[0],A2=(214,206),h=('relax','fist'),face='SmileLol'); s.ln([(218,266),(218,204)],2); s.ell(218,202,3.4,3.4,s.ink,1)
    s.ell(92,244,20,20,s.acc2,2.4); s.ell(120,252,13,13,s.acc,2.2); s.ln([(74,218),(94,216)],2.6); s.rec(286,218,44,48,s.ink,2,r=4); s.ell(308,232,8,8,s.cream,1.6); s.ell(308,251,11+1*s.osc(4),11,s.cream,1.6)
    for i in range(34): x,y=s.R.uniform(0,390),(s.R.uniform(136,330)+s.t*0+(s.t*194 if 1 else 0)); y=136+(y-136)%194; s.box([(x,y),(x+5,y+2),(x+3,y+7),(x-2,y+5)],s.R.choice((s.acc,s.acc2,s.cream,s.cool)),0,line=False)
    J=lambda i:-7*abs(s.osc(1,i*.17)); fig(s,60,327+J(1),.120,who=FR[1],face='SmileLol',A1=(22,268+J(1)),A2=(104,300),h=('open','fist'),ang=(-1.6,-.9),ab=(-1,1),front2=1); fig(s,338,313+J(2),.120,who=FR[3],d=-1,face='Cute',A1=(376,276+J(2)),A2=(296,300),h=('open','fist'),ang=(-1.6,-.9),ab=(-1,1),front2=1); fig(s,190,308+J(0),.150,kind='day',face='SmileLol',A1=(126,228+J(0)),A2=(262,222+J(0)),h=('open','point'),ang=(-1.8,-1.4),up=(1,1),ab=(-1,1),front2=1)
    dk=mix(s.wall2,s.cool,.20); s.rec(-10,452,420,500,dk,0,line=False)
    for i,(x,y,r) in enumerate(((-4,418,38),(64,424,35),(128,426,33),(196,420,35),(262,426,33),(326,420,36),(392,416,36))): y+=J(i*.7)*.6; s.shp([(x-r*2.1,540),(x-r*1.75,y+r*.80),(x-r*.62,y+r*.52),(x-r*.62,y-r*.1),(x-r*.4,y-r*.62),(x,y-r*.78),(x+r*.42,y-r*.6),(x+r*.62,y-r*.05),(x+r*.62,y+r*.52),(x+r*1.75,y+r*.80),(x+r*2.1,540)],dk,s.w0)
    for i,(x,y) in enumerate(((30,388),(98,398),(292,394),(358,386))): y+=J(i*.9); s.ln([(x,480),(x+3,y+14)],13,dk,taper=1); s.ell(x+4,y+8,9,10,dk,0,line=False); [s.ln([(x+4+d,y+6),(x+4+d*1.7,y-10)],4.4,dk,taper=.9) for d in(-6,-2,2,6)]
def wedding(s):
    s.bg(s.wall); s.glow(196,220,240,s.glow_c,.35); s.rec(-20,410,430,460,s.floor,0,line=False); s.rec(24,408,342,14,s.acc2,s.w0); s.rec(12,420,366,14,mix(s.acc2,s.ink,.15),s.w0)
    for x in(40,336): s.rec(x,150,14,258,s.acc,s.w0); [s.ln([(x+1,164+i*22),(x+13,156+i*22)],2,s.acc2) for i in range(11)]; [s.ell(x+7,186+i*30,7,7,('#ff8a3c',s.acc2,s.cream)[i%3],1.3,n=8) for i in range(8)]
    s.shp([(14,152),(108,116),(196,98),(284,116),(378,152),(344,154),(196,127),(48,154)],s.acc2,s.w0,smooth=False); s.ell(196,93,7,8,s.acc,2)
    for i,x0 in enumerate(range(58,340,34)):
        l=5+int(4*abs((x0-196)/140)*1.6); w=2.5*s.osc(1,i*.12)
        for j in range(l): s.ell(x0+w*j/l,(132 if 110<x0<290 else 148)+j*9.5,5,4.8,s.acc if j%2 else '#ff8a3c',1.2,n=7)
    s.shade(136,G-6,50); s.shade(262,G-6,52); hy=320+2*s.osc(); stand(s,250,G-6,.096,who='ar',kind='wedding',d=-1,A2=(200,hy),A1=(278,320),h=('relax','fist'),face='Cute',front2=1); stand(s,140,G-6,.096,kind='wedding',A2=(190,hy),A1=(112,318),h=('relax','fist'),face='Cute',front2=1)
    for x in(12,376): s.shp([(x-13,444),(x-10,432),(x+10,432),(x+13,444)],s.wood,s.w0); s.shp([(x,408-2*s.osc(4)),(x+5,421),(x,430),(x-5,421)],s.acc,1.8); s.glow(x,419,46,s.glow_c,.8)
    for i in range(26): x=s.R.uniform(40,350); y=170+(s.R.uniform(0,260)+s.t*260)%260; s.ell(x+4*s.osc(1,i*.1),y,3.2,2,('#ff8a3c',s.acc,s.acc2)[i%3],0,line=False,n=6)
def comic(s):
    s.room(408); s.ln([(-10,112),(400,110)],4,s.ink,taper=1)
    for x,w,c,t in((18,104,s.acc,0),(146,98,s.acc2,1),(268,106,s.cool,2)):
        s.ln([(x+14,112),(x+14,130)],1.8); s.ln([(x+w-14,112),(x+w-14,130)],1.8); s.rec(x,126,w,54,c,s.w0); cx,cy=x+w/2,153
        if t==0: P=[(cx+(24 if i%2 else 12)*math.cos(i*.3927),cy+(21 if i%2 else 10)*S_(i*.3927)) for i in range(16)]; s.shp(P,s.cream,2,smooth=False)
        elif t==1: s.shp([(cx+4,cy-21),(cx-14,cy+4),(cx-1,cy+4),(cx-6,cy+21),(cx+15,cy-6),(cx+2,cy-6)],s.acc,2,smooth=False)
        else: s.ell(cx,cy,18,16,s.cream,2); s.ell(cx-7,cy-3,3,4,s.ink,1); s.ell(cx+7,cy-3,3,4,s.ink,1); s.ln([(cx-8,cy+7),(cx,cy+10),(cx+8,cy+7)],2.2)
    g=s.osc(); s.rug(90,300,G+4,s.acc); fig(s,50,206+1.5*g,.106,who=dict(FR[0],cm=170,hair='Bear',skin='#d9a066'),A1=(30,320),A2=(100,256),h=('relax','open'),ang=(None,-.9),ab=(1,1),front2=1); fig(s,342,210+1.5*s.osc(1,.3),.106,who=dict(FR[3],cm=167,hair='MohawkDino',skin='#8fbf7a'),d=-1,A1=(362,309),A2=(308,309),h=('flat','flat'),ang=(.1,.1),front2=1)
    for x0,x1 in((-10,104),(292,400)): s.rec(x0,313,x1-x0,G-313,s.wood,s.w0); s.shp([(x0,313),(x1,313),(x1,330)]+[(x1-(x1-x0)*(i+.5)/6,340 if i%2==0 else 330) for i in range(6)]+[(x0,330)],s.acc2 if x0<0 else s.acc,s.w0*.8,smooth=False)
    s.books(34,313,3,.8); s.books(356,313,4,.8); s.rec(64,293,17,20,s.cool,s.w0*.7); s.shade(196,G+3,56)
    def cape(m): w=8*s.osc(); s.shp([m.G(m.T(-130,60)),m.G(m.T(180,60)),m.G(m.T(420,900)),(m.G(m.T(470,1700))[0]+w*.4,m.G(m.T(470,1700))[1]),(m.G(m.T(30,1780))[0]+w,m.G(m.T(30,1780))[1]),(m.G(m.T(-440,1690))[0]+w,m.G(m.T(-440,1690))[1]),m.G(m.T(-360,900))],s.acc2,s.w0)
    sw=-.10+.10*s.osc()
    def sword(m): a=(262,262); f=lambda u,v:rot((a[0]+u,a[1]+v),sw+.25,a); s.ln([f(0,14),f(0,-128)],8,s.acc,taper=1); s.ln([f(-14,-9),f(14,-9)],6.5,s.ink,taper=1)
    m=stand(s,190,G,.112,kind='sport',wear=dict(leg='#2b2a38',shoe='boot',oc=s.acc2,top=s.ro['cl']['T']),legs='slim',style='long',cape=cape,wide=150,A2=(258,266),h=('fist','fist'),ang=(1.2,-.5),A1=(140,296),ab=(1,1),front2=1,over2=sword,face='Driven'); a=lambda u,v:m.G(m.T(u,v)); s.shp([a(-70,330),a(30,290),a(130,330),a(110,470),a(30,560),a(-50,470)],s.acc,2,smooth=False); s.shp([a(30,340),a(0,430),a(24,430),a(14,510),a(66,410),a(36,410)],s.cream,1,smooth=False)
GROUPS=[('Every day',['walk','plan','work','call','eat','steps','pushups','gym','read','game','home','rest','sleep']),('You two',['date','dinner','movie','apart']),('Out and about',['friends','cinema','show','wedding','comic','pack','flight','train','bus','car','bike','ferry'])]
ALL=[k for _,g in GROUPS for k in g]
def render(th,tm,n,t=.12,boil=0,seed=7):
    tm='night' if n in('cinema','show') else tm
    s=Sc(th,tm,seed=seed,boil=boil,t=t); globals()[n](s); return s
if __name__=='__main__':
    import sys; from multiprocessing import Pool
    names=ALL if sys.argv[1]=='all' else sys.argv[1].split(','); tm=sys.argv[2]; ths=sys.argv[3].split(','); cols=int(sys.argv[4]); sc=float(sys.argv[5]) if len(sys.argv)>5 else .5
    def one(a): im=paper(render(a[0],tm,a[1]).arr(),4); return cv2.resize(im[180:940],None,fx=sc,fy=sc,interpolation=3)
    J=[(t,n) for t in ths for n in names]
    with Pool(2) as p: R=p.map(one,J)
    while len(R)%cols: R.append(np.full_like(R[0],255))
    cv2.imwrite('t.png',np.vstack([np.hstack(R[i:i+cols]) for i in range(0,len(R),cols)]))
