from act import *
DUR={}; STILL={}
def scene(sec,still=.12):
    def w(f): DUR[f.__name__]=sec; STILL[f.__name__]=still; return f
    return w
K=.112; ST=4; LP=1025*K*ST   # four strides bring the street round once
@scene(5.3,.758)
def walk(s):
    p=ST*s.t; street(s,LP*s.t,LP); swinghero(s,kp(s.t,(0,.22,'l'),(.55,1.0,'l'),(.56,0,'h'),(.92,.12,'l'))) if 0 else swinghero(s,(s.t-.04)/.62+.12)
    s.shade(176,G+3,48,6,.3); walker(s,172,G,K,p=p,face='Smile',over2=lambda m:headphones(s,m))
@scene(5.3,.30)
def coffee(s):
    "a walk with a coffee"
    p=ST*s.t; street(s,LP*s.t,LP); s.shade(176,G+3,48,6,.3); u=kp(s.t,(.12,0),(.26,1),(.42,1),(.58,0)); w=2*math.pi*p; b=1.6*math.cos(2*w); h=lerp((212+2*math.cos(w),270+b),(198,221+b),u)
    def cup(m):
        a=-.62*ez((u-.6)/.4); q=lerp((h[0]+15,h[1]-13),(h[0]-1,h[1]-24),u); f=lambda a_,b_:rot((q[0]+a_,q[1]+b_),a,q); s.box([f(-7,-12),f(7,-12),f(5,12),f(-5,12)],s.cream,s.w0*.8); s.box([f(-8,-16),f(8,-16),f(8,-12),f(-8,-12)],s.acc2,s.w0*.7); s.box([f(-6.4,-4),f(6.4,-4),f(5.6,5),f(-5.6,5)],s.wood,s.w0*.5)
    def tips(m): q=lerp((h[0]+15,h[1]-13),(h[0]-1,h[1]-24),u); fingers(s,m,q[0]+5,q[1]+3,1.45,3)
    walker(s,172,G,K,p=p,A2=h,ab=(1,1),h=('relax','fist'),ang=(None,-.5-1.0*u),front2=1,over=lambda m:(cup(m),tips(m)),face='Calm' if .28<s.t<.44 else 'Smile',tilt=-.06*u)
@scene(5.3,.10)
def steps(s):
    "a walk with the dog"
    p=ST*s.t; street(s,LP*s.t,LP); s.shade(112,G+3,46,6,.3); s.shade(265,G+7,74,7,.3); w=2*math.pi*p; x=104; h=(x+60+5*math.sin(w),296+3*math.cos(2*w)); c=[None]
    c[0]=lab(s,257,G+6,1.36,p=1.75*p,look_=kp(s.t,(.1,0),(.3,-.16),(.55,-.16),(.7,.05)))
    b=c[0]; sag=14+5*math.cos(2*w)
    def lead(m): a=(m.W[0]+8,m.W[1]+2); s.ln([a,((a[0]+b[0])/2,(a[1]+b[1])/2+sag),b],2.2,s.acc2,taper=1); s.ln([(a[0]-9,a[1]-6),(a[0]-12,a[1]+7),(a[0]-1,a[1]+3)],2.2,s.acc2,taper=1)
    walker(s,x,G,K,p=p,A2=h,h=('relax','fist'),ang=(None,.3),front2=1,over=lead,face='Cute' if .3<s.t<.6 else 'Smile',tilt=kp(s.t,(.2,0),(.34,.09),(.56,.09),(.7,0)))
@scene(5.3,.62)
def date(s):
    p=ST*s.t; street(s,LP*s.t,LP); s.shade(134,G+3,46,6,.3); s.shade(246,G+3,46,6,.3); w=2*math.pi*p
    sw=math.sin(w); hx,hy=190+9*sw,316-5*abs(sw)+2*math.cos(2*w); g=kp(s.t,(.15,0),(.30,1),(.62,1),(.78,0)); g2=kp(s.t,(.35,0),(.48,1),(.80,1),(.95,0))
    walker(s,246,G,K,who='ar',p=p+.5,A1=(hx+5,hy),h=('relax','relax'),ang=(2.0,None),ab=(-1,1),face='Cute',tilt=-.13*g2); walker(s,132,G,K,p=p,A2=(hx-4,hy-1),h=('relax','fist'),ang=(None,1.15),ab=(1,1),front2=1,face='Cute' if g>.5 else 'Smile',tilt=.12*g)
    for i,(x,ph) in enumerate(((186,.0),(202,.45))): q=(s.t*1+ph)%1; s.heart(x+5*math.sin(6*q+i),196-46*q,(4+7*math.sin(math.pi*min(1,q*1.5)))*(1 if q<.8 else (1-q)*5))

# ---------------- at home
@scene(6.0,.30)
def rest(s):
    "all done: stretched out, one knee up, a drink, looking at the sky"
    b=s.osc(2); outside(s,near=1,nod=s.th!='sky'); swinghero(s,(s.t-.10)/.42); s.th=='vice' and s.nt and s.ufo(318+14*s.osc(),150+3*s.osc(2),.8); s.th=='vice' and s.gator(46,G-6,.6,1)
    if s.th=='sky': s.box([(322,G-2),(372,G-2),(376,G-16),(318,G-16)],s.cream,s.w0); s.box([(322,G-16),(334,G-44),(384,G-38),(372,G-16)],s.cream,s.w0); s.shp([(336,G-17),(344,G-27),(358,G-27),(366,G-17)],s.acc,s.w0*.8)
    s.th=='fl' and s.briefcase(352,G+2,1.25)
    s.shp([(34,G+8),(66,G-20),(326,G-22),(354,G+6)],s.acc2,s.w0,smooth=False); [s.ln([(54+i*54,G+5),(80+i*47,G-19)],5,mix(s.acc2,s.cream,.6),taper=1) for i in range(6)]
    k=.124; u=kp(s.t,(.30,0),(.42,1),(.56,1),(.70,0)); hx,hy=158,G-34; ln=-.40-.03*u; x,y=atHip(s,hx,hy,k,lean=ln,hip=-.16,tw=.86)
    cx,cy=lerp((234,346),(x+38,y+2),u)
    def cup(m): a=-.5*u; f=lambda p,q:rot((cx+9+p,cy-3+q),a,(cx,cy)); s.box([f(-8,-15),f(8,-15),f(6,9),f(-6,9)],s.acc if s.th!='sky' else s.cool,s.w0*.8); s.th=='vice' and s.ln([f(2,-15),f(6,-30)],2.2,s.cream); s.th=='vice' and s.shp([f(-6,-15),f(-13,-23),f(-2,-26)],s.leaf,1.2)
    s.shade(190,G-6,110,6,.22)
    fig(s,x,y+1.2*b,k,kind='day' if s.th!='vice' else 'beach',lean=ln,hip=-.16,tw=.86,sit=.8,shrug=14,A1=(x-46,G-19),h=('flat','fist'),ang=(2.95,-.35-.5*u),up=(-1,1),ab=(-1,1),A2=(cx,cy),F2=(262,G-26),F1=(306,G-24),lb=(-1,-1),toe=(-.62,.06),front2=1,over2=None,over=cup,face='Calm' if .16<s.t<.60 else 'Smile',tilt=-.10-.14*u+.02*b)
@scene(6.0,.14)
def work(s):
    base(s,(32,136,92,116)); s.shelf(252,206,116,('books','pot','clock')); s.nodwall(214,158,.78) if s.th!='sky' else (s.polaroid(206,156,.95,-.1,0),s.polaroid(230,176,.95,.12,1)); s.rug(40,300,G+2,s.acc2); s.chair(132,352,84); s.shade(160,G+4,80,6,.25); t=s.t; k=.132
    think=kp(t,(.44,0),(.54,1),(.74,1),(.84,0)); tap=lambda ph:(1-think)*(1.8*abs(math.sin(2*math.pi*(11*t+ph))) if t<.44 or t>.86 else 0)
    ln=.13-.13*think; hp=-.05; hx,hy=142,336; x,y=atHip(s,hx,hy,k,lean=ln,hip=hp,tw=.78); y+=.8*s.osc(2)
    h1=lerp((206,285-tap(0)),(x+31,y+13),think); h2=(222,286-tap(.31))
    def props(m): deskset(s,295); s.lamp(358,296,.95); s.laptop(232,296,1.25,1); s.cup(296,296,.95); s.rec(308,286,30,9,s.acc2,s.w0*.7); s.rec(311,279,24,7,s.cream,s.w0*.7)
    if think>.5: q=(t-.54)/.2; [s.ell(x+58+i*11,y-52-i*11,3+i*2.2,3+i*2.2,s.lite if s.nt else s.cream,1.4) for i in range(2) if q>i*.22]; q>.5 and (s.ell(x+98,y-86,17,15,s.lite if s.nt else s.cream,1.8),s.ln([(x+90,y-86),(x+96,y-79),(x+106,y-94)],3,s.leaf2))
    fig(s,x,y,k,kind='home',lean=ln,hip=hp,tw=.78,sit=1,A2=h2,A1=h1,h=('type' if think<.5 else 'fist','type'),ang=(.12 if think<.5 else -1.25,.10),ab=(1,1),F2=(226,425),F1=(190,428),front2=1,over2=props,face=('Explaining' if t>.66 else 'Awe') if .54<t<.78 else 'Smile',tilt=.10-.16*think,watch=True)
@scene(5.0,.32)
def eat(s):
    base(s,(260,136,96,116)); s.th!='sky' and s.nodwall(66,160,.85); s.rug(60,330,G+2,s.acc); s.stool(134,353,84); s.shade(190,G+4,110,6,.25); t=s.t; k=.132
    b=kp(t,(.10,0),(.30,1,'s'),(.46,1),(.62,0)); chew=1.6*abs(math.sin(2*math.pi*5*t)) if .5<t<.95 else 0; ln=.07+.07*b; x,y=atHip(s,136,338,k,lean=ln,hip=-.06,tw=.80)
    mouth=(x+27,y-15); hx,hy=lerp((228,262),(mouth[0]+36,mouth[1]+22),b); a=lerp((-.95,0),(-2.45,0),b)[0]; tip=(hx+34*math.cos(a+3.6),hy+34*math.sin(a+3.6)) if 0 else lerp((244,281),(mouth[0]+2,mouth[1]+2),b)
    def table(m):
        s.table(194,380,296,144); s.shp([(188,294),(384,294),(386,318),(368,322),(350,316),(330,322),(310,316),(290,322),(270,316),(250,322),(230,316),(208,322),(188,318)],s.cream if s.th!='vice' else s.acc,s.w0,smooth=False)
        s.c.save(); s.c.translate(244,293); s.c.scale(.70,.70); s.c.translate(-270,-324); s.shp([(240,298),(300,298),(294,316),(284,324),(256,324),(246,316)],s.acc2,s.w0,smooth=False); s.ell(270,298,30,7,s.cream,s.w0*.9); [s.ln([(250+i*8,299),(256+i*7,294),(262+i*7,298)],2,s.acc) for i in range(5)]; s.ell(284,295,6,4,s.leaf,1.3); s.steam(268,286,28,3); s.c.restore(); s.cup(322,294,1.0,steam=0)
        if s.th=='sky': s.shp([(334,292),(366,278),(374,294),(360,298)],s.acc,s.w0*.7,smooth=False); [s.ell(p,q,2.6,2,s.acc2,.7,n=7) for p,q in((352,289),(362,290))]
    def sticks(m):
        e=tip; o=(hx+6-6*b,hy-4-3*b); d=(o[0]-e[0],o[1]-e[1]); L=math.hypot(*d) or 1; u=(d[0]/L,d[1]/L)
        if .16<t<.5: [s.ln([(e[0]+i*2.4-2,e[1]-2),(e[0]+i*2.4-3+2*math.sin(9*t+i),(e[1]+278)/2 if b<.98 else e[1]+16),(e[0]+i*3-4,min(276,e[1]+20+26*(1-abs(2*b-1))))],2,s.acc) for i in range(3)]
        for o2 in(-1.6,2.2): s.ln([(e[0]+o2*.4,e[1]),(o[0]+u[0]*16+o2,o[1]+u[1]*16+o2)],2.4,s.wood if not s.nt else s.acc,taper=1)
    fig(s,x,y+chew*.4,k,kind='home',lean=ln,hip=-.06,tw=.80,sit=1,A2=(208,287),h=('fist','flat'),ang=(-.55-1.15*b,.1),ab=(1,1),A1=(hx-12+14*b,hy+4+4*b),F2=(212,424),F1=(176,428),front2=1,over2=table,over=sticks,face='EatingHappy' if t>.40 or t<.05 else 'Smile',tilt=.10+.03*b)
@scene(6.0,.44)
def read(s):
    base(s,(30,134,80,104)); s.shelf(214,176,96,('books','pot')); s.ln([(364,432),(362,168)],4,s.ink,taper=1); s.glow(350,180,120,s.glow_c,.6); s.shp([(336,176),(346,136),(376,136),(388,176)],s.acc,s.w0,smooth=False); s.ell(364,434,18,5,s.ink,1); s.rug(30,320,G+3,s.cool)
    s.shp([(76,436),(66,330),(72,238),(92,216),(126,214),(144,238),(154,340),(154,436)],s.soft,s.w0); s.ln([(90,234),(84,330)],1.8); s.shp([(96,436),(96,366),(110,356),(232,356),(246,366),(246,436)],s.soft,s.w0); t=s.t; k=.132
    # turning: the hand goes to the corner, lifts the page over on his own side of the book, and comes back
    g=kp(t,(.30,0),(.37,1),(.41,1),(.56,2),(.62,2),(.74,0)); phi=kp(t,(.38,0),(.56,1),(.565,0,'h'),(.99,0)) if .38<t<.565 else 0; ln=-.06; hp=-.30; x,y=atHip(s,146,348,k,lean=ln,hip=hp,tw=.80); y+=.9*s.osc(2)
    a=(244,302+.8*s.osc(2)); L0=(a[0]-30,a[1]+8); pc=lambda f:(a[0]-29*math.cos(math.pi*f),a[1]-31-24*math.sin(math.pi*f)); c0=pc(phi)
    h1=lerp(L0,(pc(0)[0]-19,pc(0)[1]+5),g) if g<=1 else lerp((pc(0)[0]-4,pc(0)[1]+2),(pc(.92)[0]-10,pc(.92)[1]),g-1)
    if .38<t<.565: h1=(c0[0]-19,c0[1]+5)
    elif .565<=t<.74: h1=lerp((pc(1)[0]-19,pc(1)[1]+5),L0,ez((t-.565)/.175)); h1=(h1[0],h1[1]-16*math.sin(math.pi*(t-.565)/.175))
    def inside(m):
        s.box([(a[0]-27,a[1]-31),(a[0],a[1]-22),(a[0]+27,a[1]-33),(a[0],a[1]-14)],s.cream,1.5); s.ln([(a[0]-24,a[1]-28),(a[0]-1,a[1]-20),(a[0]+24,a[1]-30)],1.2)
        if .38<t<.565: b_=lerp((a[0],a[1]-21),c0,.5); bend=9*math.sin(math.pi*phi); s.shp(cat([(a[0],a[1]-20),(b_[0]+bend*(1 if phi<.5 else -1)*.6,b_[1]-bend*.5),c0])+cat([(c0[0],c0[1]+26),(b_[0]+bend*.6,b_[1]+22),(a[0],a[1]+10)]),s.cream,1.7,smooth=False)
    def covers(m):
        s.box([(a[0]-32,a[1]-28),(a[0],a[1]-19),(a[0],a[1]+22),(a[0]-30,a[1]+13)],s.acc2,s.w0); s.box([(a[0],a[1]-19),(a[0]+32,a[1]-30),(a[0]+32,a[1]+11),(a[0],a[1]+22)],mix(s.acc2,s.ink,.10),s.w0); s.ln([(a[0],a[1]-19),(a[0],a[1]+22)],2.6); s.ln([(a[0]+8,a[1]-8),(a[0]+24,a[1]-13)],2,s.cream); s.ln([(a[0]+8,a[1]-1),(a[0]+19,a[1]-5)],1.6,s.cream)
        g<.12 and t<.34 or t>.72 and fingers(s,m,a[0]-31,a[1]+3,1.45,3); (t<.32) and fingers(s,m,a[0]-31,a[1]+3,1.45,3); fingers(s,m,a[0]+31,a[1]-2,1.45,3)
    fig(s,x,y,k,kind='home',lean=ln,hip=hp,tw=.80,sit=1,A2=(a[0]+24,a[1]+6),h=('fist','fist'),ang=(-.2,-.9),ab=(1,1),A1=h1,F2=(238,424),F1=(290,392),lb=(-1,-1),toe=(-.25,0),front2=1,over=inside,last=covers,face='Calm' if blink(t,.2,.66,.9) else 'Smile',tilt=.13+.03*kp(t,(0,0),(.3,1),(.6,0)))
    s.shp([(70,440),(68,352),(82,338),(172,342),(184,354),(180,368),(110,370),(108,440)],s.soft2,s.w0); s.books(334,440,4,.95); s.cup(334,398,.85); s.th=='fl' and s.briefcase(36,G+2,1.35); s.th=='vice' and s.gator(36,G+2,.6,1); s.th=='sky' and s.spider(196,0,146)
@scene(6.0,.20)
def game(s):
    base(s); s.lights(116,16); s.frame(56,142,50,60,None,3); s.nodwall(222,166,.74) if s.th!='sky' else None; s.shelf(258,176,100,('box','box','clock')); s.rug(40,300,G+3,s.acc2); t=s.t; k=.130
    s.shp([(14,G-8),(8,330),(16,268),(36,256),(176,254),(198,264),(206,330),(204,G-8)],s.soft,s.w0); s.ln([(106,262),(106,350)],1.8); s.shp([(26,360),(32,348),(200,348),(210,360),(208,G-10),(24,G-10)],s.soft,s.w0); [s.rec(p,G-10,9,8,s.wood2,s.w0*.8) for p in(28,192)]
    x,y=334,352; s.table(290,382,y,90,s.wood2); s.box([(292,246),(382,226),(382,345),(292,339)],s.ink,s.w0); P=[(297,252),(377,234),(377,338),(297,333)]; s.clip(P); s.path(P); s.c.set_source_rgb(*rgb(s.sky2 if s.nt else s.sky)); s.c.fill(); st=kp(t,(0,0),(.12,-1),(.24,1),(.36,-.8),(.48,.9),(.60,0),(.8,0))
    if s.th=='vice': s.ell(336,284,21,21,s.acc,0,line=False); s.shp([(292,342),(329,292),(343,292),(384,342)],s.ink,0,line=False,smooth=False); [s.ln([(336,296+((s.t*8+i/3)%1)*38),(336,300+((s.t*8+i/3)%1)*40)],2,s.cream) for i in range(3)]; s.convertible(336+15*st,332,.16)
    elif s.th=='sky': [s.rec(294+i*15,286-(i*17%23),14,70,s.near,0,line=False) for i in range(6)]; q=336+16*st; s.ln([(336,236),(q,290)],1.2,s.lite,taper=1); s.ln([(q,290),(q+2,301)],5,s.acc2,taper=1); s.ell(q,287,3.2,3.2,s.ink,.4,n=7); s.ln([(q+2,301),(q+8,308)],3,s.cool,taper=1)
    else: s.lasers([((296,266),(378,292)),((296,310),(378,264)),((296,328),(378,322))]); s.scan(318+16*st,276,30,34)
    s.unclip(); s.nt and s.glow(290,290,180,s.cool,.36+.05*s.osc(6)); s.rec(300,y+16,30,9,s.ink,s.w0*.6); s.ell(324,y+20,1.6,1.6,s.acc,.4,n=6); s.popcorn(52,350,.72)
    # hips stay on the sofa; he leans in, steers with his hands and shoulders, then wins
    inn=kp(t,(0,.55),(.14,1),(.50,1),(.58,0,'o'),(.64,0),(.84,.0),(.97,.55)); win=kp(t,(.54,0),(.60,1,'b'),(.74,1),(.84,0)); ln=.02+.17*inn-.10*win; hp=-.10; hx,hy=134,350
    nx,ny=atHip(s,hx,hy,k,lean=ln,hip=hp,tw=.82); jig=.9*math.sin(2*math.pi*9*t)*(1-win)*(t<.52); tl=.20*st*(1-win); c=lerp((nx+80,ny+84),(nx+72,ny+72),win); c=(c[0]+3*st*(1-win),c[1]-2.5*abs(st)); an=tl-.25*win
    f=lambda a_,b_:rot((c[0]+a_,c[1]+b_),an,c)
    def pad(m):
        s.shp([f(-15,-3),f(-11,-8),f(11,-8),f(15,-3),f(17,7),f(11,9),f(6,3),f(-6,3),f(-11,9),f(-17,7)],s.cream,s.w0*.85); s.ell(*f(-7,-2),2.2,2.2,s.acc2,.5,n=8); s.ell(*f(7,-2),2.0,2.0,s.acc,.5,n=8)
    def thumbs(m):
        for sx,ph in((-1,0),(1,.4))[:2 if win<.3 else 1]: q=1.8*math.sin(2*math.pi*(9*t+ph))*(1-win); a_=f(sx*15,2); b_=f(sx*8+q*.6,-3+q*.5); s.ln([a_,b_],m.lw*3.1,s.ink,taper=1,j=.1); s.ln([a_,b_],m.lw*2.0,m.p['skin'],taper=1,j=.1)
    leg=1.6*math.sin(2*math.pi*8*t)*(inn>.9)
    fig(s,nx,ny,k,kind='home',lean=ln,hip=hp,tw=.82,sit=1,A2=lerp(f(1,6),(nx+64,ny-2-9*abs(math.sin(2*math.pi*5*t))),win),A1=f(-27,6),h=('fist','fist'),ang=(-.12+an,-.15+an-1.35*win),up=(1,1),ab=(1,1),F2=(236,424),F1=(204,427-max(0,leg)),toe=(max(0,leg)*.05,0),front2=1,over=pad,last=thumbs,face='SmileLol' if win>.4 else ('Awe' if t<.30 else 'Driven'),tilt=.07*inn+.07*st*(1-win)-.10*win)

@scene(4.0,.10)
def pushups(s):
    "a straight plank that turns about his toes; elbows go back, not out"
    base(s,(258,136,96,112)); s.nodwall(60,164,.8) if s.th!='sky' else s.spider(196,0,158); s.shp([(6,G+4),(32,G-16),(376,G-18),(388,G+2)],s.acc2,s.w0,smooth=False); s.ln([(28,G-6),(380,G-8)],1.6,mix(s.acc2,s.cream,.6)); t=s.t; k=.122
    u=kp(t,(.06,0),(.30,1,'s'),(.36,1),(.50,0,'o'),(.56,0),(.80,1,'s'),(.86,1),(1.0,0,'o'))      # two of them; slow down, quick up
    toe=(352,G-12); th=lerp((.375,0),(.150,0),u)[0]; Lb=(TL+2*TH*.995+100)*k; sag=.035*u
    c_,s_=math.cos(th),math.sin(th); X,Y=toe[0]-Lb*c_-6,toe[1]-Lb*s_-13; ln=math.pi/2-th+.05
    ank=(toe[0]-20*k*8*0-4,toe[1]-13); s.shade(200,G-4,150,6,.25); hand=(120,G-15)
    hipx=lambda m:m
    fig(s,X,Y,k,kind='sport',d=-1,lean=ln,hip=ln-.05+sag,tw=.52,A1=hand,A2=(hand[0]-15,G-19),h=('flat','flat'),ang=(.0,.0),up=(1,1),ab=(1,1),F1=ank,F2=(ank[0]+3,ank[1]-3),lb=(1,1),toe=(1.32,1.32),face='Driven' if u>.2 else 'Smile',tilt=.98-.08*u,legs='shorts',headoff=(-22,6),shrug=-20*u)
    if (.40<t<.54) or t>.9: [s.ln([(150+i*26,Y-28+i*7),(155+i*26,Y-44+i*7)],2.4,s.lite if s.nt else s.ink) for i in range(3)]
    s.shp([(16,G),(16,G-26),(30,G-26),(30,G)],s.cool,s.w0*.8,smooth=False); s.rec(19,G-32,8,6,s.cream,s.w0*.6)
def grip(s,m,x,y,n=4):
    "four fingers that come over the bar, and the thumb under it"
    k=m.k/.112; sk=m.p['skin']
    for i in range(n): c=(x-11.5*k+i*7.6*k,y-1.5*k); s.shp([(c[0]-3.9*k,c[1]-6.5*k),(c[0]+3.9*k,c[1]-6.5*k),(c[0]+4.1*k,c[1]+5.5*k),(c[0],c[1]+8*k),(c[0]-4.1*k,c[1]+5.5*k)],sk,m.lw*.62)
@scene(4.0,.42)
def gym(s):
    s.room(408); s.rec(24,130,342,128,s.sky2,s.w0); s.clip([(26,132),(364,132),(364,256),(26,256)]); q=St(s.th,s.tm,340,126,2,3,s.boil); q.w0=1.6; q.world(100,132 if s.th=='sky' else 120,264,38,12,.6,ground=False); s.put(q.sf,25,131,.5); s.th=='vice' and s.tower(330,232,80); s.unclip(); s.rec(24,130,342,128,None,s.w0); [s.ln([(x,130),(x,258)],3,s.cream if not s.nt else mix(s.cream,s.wall,.4)) for x in(138,252)]
    s.rec(296,330,84,10,s.wood2,s.w0*.8); s.rec(296,378,84,10,s.wood2,s.w0*.8); [s.ln([(x,322),(x,436)],5,s.wood2,taper=1) for x in(302,374)]
    for y in(328,376):
        for x in(312,340,362): s.rec(x-7,y-7,14,5,mix(s.ink,s.cream,.2),s.w0*.5); s.ell(x-8,y-5,5,7,(s.acc2,s.acc,s.cool)[int(x)%3],s.w0*.6,n=9); s.ell(x+8,y-5,5,7,(s.acc2,s.acc,s.cool)[int(x)%3],s.w0*.6,n=9)
    s.rug(76,290,G+2,mix(s.ink,s.wall,.4)); s.shade(180,G+3,70); t=s.t; k=.112
    u=kp(t,(.12,0),(.18,-.10),(.34,1,'o'),(.56,1),(.80,0,'s')); dip=kp(t,(.08,0),(.18,1),(.27,0,'o'),(.80,0),(.86,.35),(.94,0)); shake=.7*math.sin(2*math.pi*16*t)*(.34<t<.56)
    H0=1202; y=G-(118+H0+TL)*k+15*dip; by=y+26-92*max(0,u)-(6*u if u<0 else 0)+shake
    def bar(m):
        bend=3*(1 if .2<t<.34 else 0)-1.5; s.ln([(24,by+bend),(180,by-1.5),(336,by+bend)],8.4,s.ink,taper=1); s.ln([(24,by+bend),(180,by-1.5),(336,by+bend)],4.6,mix(s.lite,s.ink,.25),taper=1); [s.rec(x,by-h/2+bend,w,h,c,s.w0,r=4) for x,w,h,c in((36,12,76,s.acc2),(51,9,56,s.acc),(312,12,76,s.acc2),(300,9,56,s.acc))]
    fig(s,172,y,k,kind='sport',lean=0,A1=(120,by+6),A2=(231,by+6),h=('fist','fist'),ang=(-1.45,-1.65),up=(-1,1),ab=(-1,1),F1=(154,G-112*k),F2=(204,G-122*k),front2=1,shrug=26*max(0,u),face='Driven' if .16<t<.40 else ('SmileLol' if t<.56 else 'Smile'),last=lambda m:(bar(m),[grip(s,m,x_,by) for x_ in(121,230)]))
    if .34<t<.5: [s.ln([(x,by-20),(x+d,by-32)],2.4,s.lite if s.nt else s.ink) for x,d in((120,-4),(176,0),(232,4))]
def wt_(t): return kp(t,(0,0),(.25,1),(.5,0),(.75,-1))
@scene(6.0,.30)
def call(s):
    base(s,(30,136,96,120)); s.rug(50,330,G+2,s.acc); t=s.t; k=.112
    s.bubble(312,176+2*s.osc(),124,98,s.cream,(-46,18)); s.clip([(312+48*math.cos(a/10),174+39*S_(a/10)) for a in range(63)]); s.heads(306,196+1.5*s.osc(3),.118,FR[1],flip=True,face='Explaining' if .62<t<.92 and math.sin(2*math.pi*9*t)>-.2 else ('SmileLol' if .42<t<.6 else 'Smile')); s.unclip()
    s.table(262,382,317,123); s.laptop(318,318,1.05,-1); s.cup(354,318,.9); s.plant(40,436,1.1); s.shade(170,G+3,56)
    talk=t<.60; g=kp(t,(0,(0,0)),(.10,(1,.2)),(.20,(.55,-.3)),(.30,(1.0,.9),'o'),(.42,(.7,.3)),(.56,(0,0)),(.98,(0,0))); a2=(212+24*g[0]+6*g[1]+3*wt_(t),284-24*g[0]-22*g[1]); wt=kp(t,(0,0),(.25,1),(.5,0),(.75,-1)); n=kp(t,(.62,0),(.68,1),(.74,0),(.80,1),(.86,0))
    stand(s,166+3*wt,G,k,kind='home',lean=.02+.02*wt,hip=-.03*wt,twist=10*g[0],A1=('pt',(-352+10*wt,404-14*n),(-214,-2-10*n)),ab=(1,1),h=('fist','open' if g[0]>.35 else 'relax'),ang=(-1.15,-.62-.45*g[1] if g[0]>.35 else None),A2=a2,front2=1,face='Explaining' if talk and math.sin(2*math.pi*7*t)>-.35 else 'Smile',tilt=.03+.05*n+.03*wt,over=lambda m:s.phone(*m.G(m.T(-128,-196-10*n)),.30,1.3),watch=False)
@scene(6.0,.20)
def pack(s):
    "take a shirt, fold it, lay it in, press it flat"
    base(s,(268,128,90,112)); s.rec(28,132,58,78,s.cream,s.w0); [(s.rec(37,147+i*15,7,7,None,1.6),s.ln([(50,151+i*15),(76-(i%2)*7,151+i*15)],2),(i<2 and s.ln([(37,151+i*15),(41,155+i*15),(48,144+i*15)],2.4,s.leaf2))) for i in range(4)]; s.nodwall(176,164,.72) if s.th!='sky' else s.spider(200,0,150); s.rug(44,230,G+3,s.acc2); t=s.t; k=.112
    s.rec(372,262,12,G-262,s.wood,s.w0,r=4); s.rec(168,362,208,26,s.wood,s.w0); [s.rec(x,386,9,G-386,s.wood2,s.w0*.8) for x in(178,360)]; s.shp([(164,364),(168,334),(374,332),(376,364)],s.cream,s.w0,smooth=False); s.shp([(166,364),(169,346),(250,350),(376,345),(377,372),(250,376),(166,372)],s.soft,s.w0*.9,smooth=False)
    s.shp([(208,334),(216,268),(326,268),(334,334)],s.acc2,s.w0,smooth=False); s.shp([(218,328),(224,276),(318,276),(324,328)],s.cream,1.8,smooth=False)
    press=kp(t,(.62,0),(.68,1),(.72,.35),(.77,1),(.82,1),(.9,1)) if t>=.56 else 0; cc=s.acc if s.th!='sky' else s.cool
    [s.rec(x,y_,w,h,c_,s.w0*.8,r=5) for x,y_,w,h,c_ in((214,317,54,14,s.cool if s.th!='sky' else s.cream),(272,313,54,18,s.soft2),(276,300,46,14,s.cream))]
    if t>=.56: s.rec(217,301+7*press+(0 if t<.9 else 24*ez((t-.9)/.1)),48,15-3*press,cc,s.w0*.9,r=5); 
    rim=lambda: (s.box([(206,330),(336,330),(340,358),(202,358)],s.acc2,s.w0),s.ln([(206,344),(336,344)],1.8),s.rec(258,338,28,12,s.cream,1.8,r=4))
    # hands: L near, R far
    P=kp(t,(0,(172,270,218,268,0)),(.14,(174,232,240,228,0)),(.24,(176,236,238,232,0)),(.36,(196,264,214,262,1)),(.42,(196,260,216,258,1)),(.54,(218,299,240,297,1)),(.60,(214,280,236,277,1)),(.68,(218,303,240,301,1)),(.72,(216,291,238,288,1)),(.77,(218,304,240,302,1)),(.82,(218,304,240,302,1)),(.94,(178,282,218,278,1)))
    L_,R_=(P[0],P[1]),(P[2],P[3]); f=P[4] if t<.56 else 1; sw=5*math.sin(2*math.pi*(t*3))*(1-f)
    def cloth(m):
        if t>=.56 and t<.94: return
        if t>=.94: return
        W_=74*(1-f)+37*f; ln=94*(1-f)+15*f; cx=(L_[0]+R_[0])/2+9; cy=(L_[1]+R_[1])/2-2; up=ez(t/.12) if t<.12 else 1; ln*=(.35+.65*up)
        if f<.5: s.shp([(cx-W_*.45,cy-3),(cx-12,cy-1),(cx,cy+7),(cx+12,cy-1),(cx+W_*.45,cy-3),(cx+W_*.86,cy+24),(cx+W_*.66,cy+40),(cx+W_*.48,cy+27),(cx+W_*.50+sw*.6,cy+ln*.6),(cx+W_*.46+sw,cy+ln),(cx+sw*.8,cy+ln+3),(cx-W_*.46+sw,cy+ln),(cx-W_*.50+sw*.6,cy+ln*.6),(cx-W_*.48,cy+27),(cx-W_*.66,cy+40),(cx-W_*.86,cy+24)],cc,s.w0,smooth=False,j=.4); s.ln([(cx-10+sw*.5,cy+ln*.5),(cx-8+sw*.8,cy+ln*.8)],1.3); s.ln([(cx+8+sw*.5,cy+ln*.45),(cx+10+sw*.8,cy+ln*.7)],1.3)
        else: s.rec(cx-W_*.6,cy-6,W_*1.25,ln+4*(1-f),cc,s.w0,r=5); s.ln([(cx-W_*.45,cy),(cx+W_*.5,cy-1)],1.4)
    ben=kp(t,(0,.02),(.14,-.04),(.30,.0),(.42,.02),(.56,.36),(.62,.24),(.68,.37),(.72,.30),(.77,.38),(.84,.32),(.96,.02)); nod=kp(t,(0,.10),(.14,-.02),(.3,.06),(.54,.16),(.82,.16),(.92,0))
    s.shade(160,G+3,52); x=118; H0=1202; y=G-(118+H0+TL-10)*k+26*ben; fold=.24<t<.42
    m0=Man(s,x,y,k,lean=ben,tw=1,hip=0 if 0 else .0); hc=m0.G(lerp(m0.H1,m0.H2,.5)); x+=154+20*ben-hc[0]
    fig(s,x,y,k,kind='home',lean=ben,hip=.0,A2=R_,A1=L_,h=('fist' if t<.5 or t>.9 else 'flat','fist' if t<.5 or t>.9 else 'flat'),ang=(-.1 if t<.5 or t>.9 else .25,-.1 if t<.5 or t>.9 else .25),ab=(1,1),F1=(134,G-13),F2=(184,G-14),front2=1,over=lambda m:(cloth(m),rim() if t>.45 else None),face='Cute' if .10<t<.24 else 'Smile',tilt=nod)
    if t<=.45 : rim()
    s.shp([(20,G),(22,G-12),(40,G-11),(54,G-3),(54,G+2),(20,G+2)],s.cream,s.w0*.8)

# ---------------- out and about
LB=1300
@scene(4.0,.10)
def bike(s):
    t=s.t; off=LB*t; bigroad(s,off,LB/3 if 0 else LB/2); w=off/43; j=.9*math.sin(2*math.pi*7*t)+1.4*max(0,math.sin(2*math.pi*(2*t+.1)))**6; X=196; Y=454; k=.092
    lk=kp(t,(.30,0),(.40,1),(.55,1),(.66,0)); roadster(s,X,Y,1.0,w,0,j); hx,hy=X-46,Y-131+j; ln=.20; hp=-.02; x,y=atHip(s,hx,hy,k,lean=ln,hip=hp,tw=.66); grip=(X+13,Y-160+j)
    kk=dict(vice='#fff1de',sky='#ffcb3d',fl='#e9dcc0')[s.th]
    if s.th=='fl': a=(x-8,y+4); s.ln([a,(a[0]-26,a[1]+2+3*math.sin(2*math.pi*6*t)),(a[0]-50,a[1]-2+6*math.sin(2*math.pi*6*t-1)),(a[0]-72,a[1]+3+8*math.sin(2*math.pi*6*t-2))],8,s.acc2,taper=.5)
    f_=(X-12,Y-39+j)
    def helm(m): helmet(s,m,kk)
    s_=dict(kind='day',lean=ln,hip=hp,tw=.66,sit=.7,ab=(1,1),up=(1,1),h=('fist','fist'),ang=(.25,.25),tilt=.05*lk-.02,face='SmileLol' if lk>.5 else 'Smile')
    fig(s,x,y,k,F2=(f_[0]+5,f_[1]-3),A2=(grip[0]-4,grip[1]-1),nohead=1,**s_); roadster(s,X,Y,1.0,w,1,j)
    m=fig(s,x,y,k,F1=f_,A1=(grip[0]-14,grip[1]+2),over2=helm,**s_)
    [s.ln([(-10+((i*131-off*1.6)%430),q),(28+i*7+((i*131-off*1.6)%430),q-1)],2.2,s.lite if s.nt else s.cream,a=.55) for i,q in enumerate((236,262,300,336))]
@scene(4.0,.10)
def car(s):
    t=s.t; off=LB*t; bigroad(s,off,LB/2); y=452; j=.8*math.sin(2*math.pi*7*t)+1.2*max(0,math.sin(2*math.pi*(2*t+.3)))**6; st=kp(t,(.1,0),(.3,.12),(.5,-.10),(.7,0)); s.shade(170,y+4,230,9)
    s.shp([(226,y-92+j),(243,y-152+j),(251,y-152+j),(246,y-92+j)],mix(s.lite,s.sky,.4),2.2,smooth=False,a=.85); s.suitcase(8,y-158+j,74,52,s.wood); k=.086
    fig(s,146,y-142+DN(k)+j,k,kind='day',lean=-.02+.05*st,hip=-.10,tw=.84,A2=lerp((205,y-101+j),(208,y-108+j),(st+.1)/.22),A1=(186,y-94+j),h=('fist','fist'),ang=(-.6,-.7),front2=1,face='Cute' if .3<t<.7 else 'Smile',tilt=-.03+.3*st); s.ell(203,y-103+j,10,19,None,3.2,rot=.35+st)
    s.convertible(158,y+j*.6,2.04,wheel=off/41)
@scene(5.0,.34)
def dinner(s):
    base(s,(148,130,94,112),corner=0); s.lights(112,16); s.nodwall(56,170,.7) if s.th!='sky' else s.web(390,112,56,PI2/4,PI2/2); s.frame(316,146,46,56,None,1); s.rug(30,360,G+4,s.acc2); t=s.t; k=.118
    for x,d in((70,1),(322,-1)): s.shp([(x-d*36,360),(x-d*44,262),(x-d*36,250),(x-d*26,258),(x-d*20,360)],s.wood,s.w0); [s.ln([(x+a,368),(x+a*1.1,G+1)],4.4,s.wood2,taper=1) for a in(-30,26)]; s.shp([(x-36,360),(x+34,360),(x+36,371),(x-38,371)],s.wood,s.w0,smooth=False)
    # lift, clink, sip, put down
    up=kp(t,(.04,0),(.22,1),(.40,1),(.50,2),(.64,2),(.80,0)); ck=kp(t,(.24,0),(.30,1,'i'),(.34,0,'o')); br=s.osc(2)
    def glass(p,d,a): f=lambda u,v:rot((p[0]+u,p[1]+v),a*d,(p[0],p[1])); s.shp([f(-8,-31),f(8,-31),f(6,-15),f(-6,-15)],s.soft2,1.8); s.ln([f(0,-15),f(0,4)],2); s.ln([f(-7,5),f(7,5)],2)
    x1,y1=atHip(s,78,344,k,lean=.05+.10*(up if up<1 else 1),hip=-.05,tw=.80); x2,y2=atHip(s,314,346,k,who='ar',d=-1,lean=.05+.10*(up if up<1 else 1),hip=-.05,tw=.80)
    def path(rest_,mid,lip): return lerp(rest_,mid,up) if up<=1 else lerp(mid,lip,up-1)
    g1=path((160,303),(178+4*ck,252),(x1+43,y1+7)); g2=path((234,303),(214-4*ck,252),(x2-41,y2+8)); a1=-.9*max(0,up-1); 
    fig(s,x2,y2+.8*br,k,who='ar',d=-1,lean=.05+.10*min(1,up),hip=-.05,tw=.80,sit=1,F2=(258,426),F1=(278,428),face='Calm' if .52<t<.66 else 'Cute',A1=(g2[0]+16,g2[1]+2),A2=(262,300),h=('fist','flat'),ang=(-.25-.5*max(0,up-1),.1),tilt=.06-.10*max(0,up-1)); fig(s,x1,y1-.8*br,k,lean=.05+.10*min(1,up),hip=-.05,tw=.80,sit=1,F2=(140,426),F1=(118,428),face='Calm' if .52<t<.66 else ('Cute' if .2<t<.45 else 'Smile'),A1=(g1[0]-16,g1[1]+2),A2=(134,300),h=('fist','flat'),ang=(-.25-.5*max(0,up-1),.1),tilt=.06-.10*max(0,up-1))
    glass(g1,1,a1); glass(g2,-1,a1); ck>.6 and [s.ln([(196+math.cos(a)*9,214+math.sin(a)*9),(196+math.cos(a)*17,214+math.sin(a)*17)],2.2,s.acc) for a in(-2.6,-2.0,-1.57,-1.1,-.5)]
    s.shp([(129,310),(263,310),(270,370),(254,364),(238,372),(217,365),(196,373),(175,365),(154,372),(138,364),(122,370)],s.cream,s.w0,smooth=False); [s.ln([(150+i*24,316),(147+i*25,364)],1.4,mix(s.cream,s.ink,.4)) for i in range(5)]; s.ln([(196,370),(196,G)],6,s.wood2,taper=1); s.ln([(172,G+2),(196,G-10),(220,G+2)],5,s.wood2,taper=1); s.ell(196,310,68,8.5,s.cream,s.w0)
    s.glow(196,276,90+5*s.osc(4),s.glow_c,.7); s.rec(192,278,8,32,s.sheet,1.8); s.shp([(196,262-2*s.osc(5)),(200,272),(196,278),(192,272)],s.acc,1.7); [(s.ell(x,311,21,5,s.sheet,1.8),s.ell(x,309,9,3.2,s.acc2,1.4)) for x in(164,228)]
def cornhand(t,t0,side,bx,by,z,mouth,mid,hx=24,dur=.42):
    """one hand and the bucket: it rests on the rim, dips in, swings up in one arc round the elbow, eats, and swings back.
    -> wrist, fingers, angle, in front of the bucket?, chewing?"""
    q=min(1,((t-t0)%1)/dur); hold=(bx+side*hx*z,by-43*z); lift_=(bx+side*(hx-5)*z,by-54*z); dip=(bx+side*(hx-11)*z,by-47*z)
    def arc(a,b,u): c=(2*mid[0]-(a[0]+b[0])/2,2*mid[1]-(a[1]+b[1])/2); return ((1-u)**2*a[0]+2*u*(1-u)*c[0]+u*u*b[0],(1-u)**2*a[1]+2*u*(1-u)*c[1]+u*u*b[1])
    if q<.10: u=ez(q/.10); w,g=lerp(hold,lift_,u),.05+.10*u
    elif q<.20: u=ez((q-.10)/.10); w,g=lerp(lift_,dip,u),.15
    elif q<.29: u=math.sin(math.pi*(q-.20)/.09); w,g=(dip[0]+1.5*z*u,dip[1]+2*z*u),.15
    elif q<.50: u=ez((q-.29)/.21); w,g=arc(dip,mouth,u),.15-.30*u
    elif q<.68: u=math.sin(2*math.pi*(q-.50)/.09); w,g=(mouth[0],mouth[1]+.7*u),-.15
    elif q<.88: u=ez((q-.68)/.20); w,g=arc(mouth,lift_,u),-.15+.30*u
    else: u=ez((q-.88)/.12); w,g=lerp(lift_,hold,u),.15-.10*u
    return w,('fist' if .25<q<.86 else 'relax'),('+',g),(q<.10 or q>.88),(.50<q<.97)
def overhand(s,m,w,ang,who='ro',kind='home'):
    "the arm once more, over the blanket and the bucket"
    m.arm(2,w,1,'relax',ang,1,look(s,who,kind)[3],front=True)
def kernels(s,m,t,t0,dur=.42):
    q=((t-t0)%1)/dur
    q=q*.40/.42 if 0 else q
    if .30<q<.52: w,a=m.far; [s.ell(w[0]+r*math.cos(a+o),w[1]+r*math.sin(a+o),3.6,3.3,c,1.2,n=8) for r,o,c in((23,.12,s.cream),(22,-.22,s.glow_c if 0 else s.acc2 if s.th=='fl' else s.cream))]
def _movie(s,both=1):
    base(s,corner=0); s.lights(114,20); s.frame(170,146,54,42,None,3); s.nodwall(64,170,.68) if s.th!='sky' else s.web(0,112,56); s.rug(30,360,G+4,s.cool); t=s.t; couch(s); br=s.osc(2); k=.124
    X,Y=(148 if both else 178),228+DN(k)+.9*br; bx,by=(204 if both else 232),366; w,hk,an,fr_,chew=cornhand(t,.08,-1,bx,by,1.0,(X+24,Y+14),(X+44,Y+62),20); near_=kp(t,(.0,1),(.06,0),(.50,0),(.60,1),(1.0,1)) if 0 else .5+.5*math.sin(2*math.pi*(t-.05)); a=None
    if both:
        xa,ya=252-3*near_,234+DN(k,'ar')+.9*s.osc(2,.2); w2,hk2,an2,fr2,chew2=cornhand(t,.56,1,bx,by,1.0,(xa-23,ya+14),(xa-42,ya+62),18); a=fig(s,xa,ya,.124,who='ar',kind='home',d=-1,tw=.95,lean=.04+.02*near_,face='EatingHappy' if chew2 else ('Awe' if .30<t<.50 else 'Cute'),tilt=.08+.06*near_,A1=(280,352),A2=w2,h=('relax',hk2),ang=(1.3,an2),front2=1,low=(900,250,30))
    m=fig(s,X,Y,k,kind='home',tw=.95,lean=.03,face='EatingHappy' if chew else ('Awe' if .78<t<.98 else 'Cute'),tilt=.05+.05*near_,A1=(X-30,352),A2=w,h=('relax',hk),front2=1,ang=(1.3,an),low=(900,250,30))
    couchfront(s); s.shp([(74,344),(110,330),(196,338),(290,330),(324,346),(330,398),(300,408),(196,400),(96,408),(68,396)],s.cool,s.w0); [s.ln([(92+i*24,342+(i%3)*4),(90+i*25,398)],1.6) for i in range(10)]; [s.shp([(x,G+3),(x+1,G-21),(x+17,G-24),(x+25,G-10),(x+40,G-6),(x+41,G+3)],c,s.w0*.9) for x,c in(((102,s.cream),(146,s.cream),(212,s.acc),(256,s.acc)) if both else ((138,s.cream),(182,s.cream)))]
    kernels(s,m,t,.08); both and kernels(s,a,t,.56); s.popcorn(bx,by,1.0); fr_ and overhand(s,m,w,an); both and fr2 and overhand(s,a,w2,an2,'ar'); s.nt and s.glow(196,520,330,s.lite,.36+.05*s.osc(5))
@scene(6.0,.02)
def movie(s): _movie(s,1)
@scene(5.0,.28)
def home(s):
    base(s,(212,128,132,140)); s.shelf(28,196,92,('pot','books','box')); s.rug(100,290,G+3,s.acc); s.plant(50,G+1,1.25); gw=.05*kp(s.t,(.2,0),(.6,1),(.9,0)); s.plant(332,G+1,1.45+gw); s.th=='sky' and s.spider(104,0,146); s.th=='vice' and s.gator(338,G+4,.55,-1); s.th=='fl' and s.briefcase(276,G+4,1.2); s.shade(180,G+3,54); t=s.t
    u=kp(t,(.06,0),(.24,1),(.70,1),(.86,0)); cx,cy=238+12*u,312-20*u; a=-.12+.52*u+.03*math.sin(2*math.pi*3*t)*u
    def can(m):
        f=lambda p,q:rot((cx+p,cy+q),a,(cx,cy)); s.ln([f(-22,0),f(-26,-16),f(-6,-22),f(8,-14)],3.4,s.cool); s.box([f(-16,-14),f(14,-14),f(17,16),f(-19,16)],s.cool,s.w0); s.box([f(14,2),f(44,-14),f(47,-9),f(16,12)],s.cool,s.w0); s.box([f(42,-20),f(52,-14),f(49,-5),f(40,-10)],s.cool,s.w0*.9)
        if .22<t<.74:
            for i in range(9): q=(t*7+i/9)%1; p=f(50,-9); s.ln([(p[0]+3+(i%3)*4+q*10,p[1]+4+q*q*58),(p[0]+4+(i%3)*4+q*12,p[1]+12+q*q*60)],2.8,s.waterl if s.nt else s.water,a=min(1,(t-.22)*20,(.74-t)*20))
    stand(s,164+3*u,G,.112,kind='home',lean=.04+.07*u,hip=.0,A2=(cx-22,cy-6),h=('relax','fist'),ang=(None,.2+.2*u),front2=1,face='Calm' if .4<t<.5 else 'Smile',tilt=.05+.09*u,over2=can)
@scene(5.0,.46)
def plan(s):
    "at the board: looks, moves a note, taps it"
    base(s); s.rug(30,210,G-2,s.acc2); s.rec(190,128,184,180,s.wood,s.w0); s.rec(198,136,168,164,mix(s.wood,s.cream,.45),1.8); t=s.t
    mv=kp(t,(.14,0),(.34,1),(.80,1),(.96,0)); n=lerp((226,222),(282,214),mv); tap=1 if .44<t<.50 or .54<t<.60 else 0
    P=[(226,166,s.acc,-.08,1),(278,160,s.cream,.06,1),(332,168,s.acc2,-.04,0),(336,226,s.acc,.07,0),(230,276,s.acc2,-.05,0),(288,278,s.cream,.04,0)]
    if s.th=='fl': s.ln([(226,160),(282,214),(332,162),(336,220),(286,270)],1.8,'#e0503f')
    if s.th=='vice': s.ln([(204,290),(214,250),(256,246),(256,196),(306,192),(312,146),(358,142)],5,s.cream,taper=1); s.ln([(204,290),(214,250),(256,246),(256,196),(306,192),(312,146),(358,142)],2.4,s.acc2,taper=1)
    if s.th=='sky': s.web(366,136,56,PI2/4,PI2/2)
    for x,y,c,r,d in P: s.note(x,y,16.5,c,r,d)
    s.note(n[0],n[1],16.5,s.cool,.05-.12*math.sin(math.pi*mv),1 if .60<t<.90 else 0); s.th!='sky' and s.nodwall(60,170,.8); s.plant(356,436,.95); s.shade(122,G+3,50); X=124+28*mv; hy=n[1]+17+(3 if tap else 0)
    stand(s,X,G,.112,kind='home',lean=.03+.05*mv,hip=-.02,A2=(n[0]-27,hy-3),front2=1,h=('fist','point'),ang=(-1.2,-.32),A1=(X+14,226) if t>.62 and t<.80 else (X-14,300),ab=(1,1),face='Cute' if .6<t<.85 else 'Smile',tilt=.0+.04*mv)

import sc2 as _o
def bus(s): _o.bus(s); s.cn=90000
def ferry(s): _o.ferry(s)
