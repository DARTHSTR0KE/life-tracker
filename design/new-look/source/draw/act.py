# how people move: key poses with easing, a real walk where the street goes by, and holds
from sc2 import *
import sc2
G=440
def ez(q): q=max(0,min(1,q)); return q*q*(3-2*q)
EA=dict(s=ez,l=lambda q:q,o=lambda q:1-(1-q)**3,i=lambda q:q**2.4,b=lambda q:1+2.4*(q-1)**3+1.4*(q-1)**2,h=lambda q:0 if q<1 else 1)
def kp(t,*K):
    "key poses (time, value, how we get there); loops"
    t%=1; K=[k if len(k)>2 else (*k,'s') for k in K]; n=len(K)
    if t<K[0][0]: t+=1
    for i in range(n):
        a=K[i]; b=K[(i+1)%n]; t1=b[0]+(1 if i==n-1 else 0)
        if a[0]<=t<t1 or i==n-1:
            q=EA[b[2]]((t-a[0])/max(1e-6,t1-a[0])); f=lambda u,v:u+(v-u)*q; return tuple(f(u,v) for u,v in zip(a[1],b[1])) if isinstance(a[1],tuple) else f(a[1],b[1])
# ---- walking
STANCE=.60
from rig import TH,SH
def foot(p,V=1025):
    "ankle, in body units, from under the hip; the sole never slides: heel lands, foot flat, rolls off the toes"
    p%=1; A=V*STANCE/2+16; flat=lambda q:A-V*q
    def heel(q,th): r=rot((-70,110),th); return flat(q)-70-r[0],110-r[1],th
    def ball(q,th): r=rot((165,98),th); return flat(q)+165-r[0],98-r[1],th
    if p<.10: return heel(p,-.34*(1-p/.10)**1.4)
    if p<.34: return flat(p),0,0
    if p<STANCE: return ball(p,.95*((p-.34)/(STANCE-.34))**1.7)
    q=(p-STANCE)/(1-STANCE); a=ball(STANCE,.95); b=heel(0,-.34); e=q-math.sin(2*math.pi*q)/(2*math.pi)*.62
    th=.95+(.42-.95)*ez(q/.35) if q<.35 else .42+(-.34-.42)*ez((q-.35)/.55); return a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*ez(q)-64*math.sin(math.pi*q)*(1-.35*q),th
HOFF=62
def _gait(V,fem,tl):
    "hip height through one stride: as high as the standing leg allows, so it is nearly straight as he passes over it"
    k=(V,fem,tl); g=_gait.c.get(k)
    if g is None:
        n=120; w0=119*(.92 if fem else 1); L=(TH+SH)*tl; H=[]
        for i in range(n):
            p=i/n; h=9e9
            for f,q,o in((foot(p,V),p,-1),(foot(p+.5,V),p+.5,1)):
                q%=1; dx=f[0]+o*HOFF-o*w0; l=L*(.995 if q<.42 else .995-.03*min(1,(q-.42)/.18) if q<STANCE else 1.0); h=min(h,math.sqrt(max(1,l*l-dx*dx))-f[1])
            H.append(h)
        S=[sum(H[(i+d)%n]*math.exp(-(d/7)**2) for d in range(-18,19))/sum(math.exp(-(d/7)**2) for d in range(-18,19)) for i in range(n)]
        o=max(s-h for s,h in zip(S,H)); g=_gait.c[k]=[s-o*.6 for s in S]
    return g
_gait.c={}
def walker(s,x,ground,k,who='ro',kind='day',d=1,p=0,V=1025,A1=None,A2=None,lean=.07,hip=.0,swing=1.0,**kw):
    "p = strides so far"
    fem=isfem(who); tl=tl_(who); c=math.cos; w=2*math.pi*p
    G=_gait(V,fem,tl); z=(p%1)*len(G); a0=int(z)%len(G); H0=G[a0]+(G[(a0+1)%len(G)]-G[a0])*(z-int(z))
    y=ground-(118+H0+TL*tl)*k; tw=-46*c(w)*(.8 if fem else 1)
    m=Man(s,x,y,k,who,d,lean,None,1,0,hip=hip); hx=m.G(lerp(m.H1,m.H2,.5))[0]; f1,f2=foot(p,V),foot(p+.5,V); g=ground-118*k
    a=lambda q:('fk',(-.05-.40*swing*c(q)),.30-.20*swing*c(q-.5),-.20*swing*math.sin(q-.2))
    q=dict(F1=(hx+d*(f1[0]-HOFF)*k,g+f1[1]*k),F2=(hx+d*(f2[0]+HOFF)*k,g+f2[1]*k),toe=(f1[2],f2[2]),A1=A1 or a(w),A2=A2 or a(w+math.pi),lean=lean,hip=hip,twist=tw,tilt=.018*c(2*w-1.4),headoff=(5*c(2*w-1.2),5*c(2*(w-1.0)))); q.update(kw); return fig(s,x,y,k,who,kind,d,**q)
def tile(s,off,L,items):
    "things beside the road, going by; they come round again after L"
    for i,(x0,fn) in enumerate(items):
        for j in(-1,0,1):
            x=(x0-off)%L+j*L
            if -190<x<s.X0+s.VW+190 or x>s.X0-190 and x<s.X0+s.VW+190: s.cn=20000+i*900+(j+1)*300; fn(x)
    s.cn=60000
def lamppost(s,x,y=410,h=196):
    c=mix(s.ink,s.near,.25) if s.nt else mix(s.ink,s.mid,.25)
    if s.th=='sky': s.rec(x-4,y-h,6,h,c,s.w0*.7); s.ln([(x-1,y-h+4),(x+6,y-h-14),(x+30,y-h-16)],5,c,taper=1); s.shp([(x+16,y-h-18),(x+44,y-h-18),(x+40,y-h-9),(x+20,y-h-9)],c,s.w0*.7,smooth=False); s.ell(x+30,y-h-7,9,4,s.glow_c,1.2); s.nt and s.glow(x+30,y-h-2,74,s.glow_c,.65)
    else: s.rec(x-3,y-h+16,6,h-16,c,s.w0*.7); s.rec(x-9,y-8,18,9,c,s.w0*.7); s.shp([(x-11,y-h-10),(x+11,y-h-10),(x+7,y-h+16),(x-7,y-h+16)],s.glow_c if s.nt else s.cream,s.w0*.8,smooth=False); s.shp([(x-14,y-h-9),(x,y-h-22),(x+14,y-h-9)],c,s.w0*.8,smooth=False); s.nt and s.glow(x,y-h+2,78,s.glow_c,.65)
def bench(s,x,y=414,k=2.55):
    [s.ln([(x+a*k,y),(x+a*k,y-26*k)],5.5,s.ink,taper=1) for a in(-32,32)]; [s.rec(x-38*k,y-52*k+i*11*k,76*k,7.5*k,s.wood,s.w0*.85) for i in range(2)]; s.rec(x-42*k,y-28*k,84*k,5.5*k,s.wood,s.w0*.85)
def hydrant(s,x,y=414,k=3.0): s.rec(x-9*k,y-26*k,18*k,26*k,s.acc2,s.w0*.9,r=5); s.shp([(x-10*k,y-26*k),(x-6*k,y-36*k),(x+6*k,y-36*k),(x+10*k,y-26*k)],s.acc2,s.w0*.9); s.ell(x,y-15*k,5*k,5*k,s.cream,s.w0*.7); s.rec(x-12*k,y-4*k,24*k,5*k,mix(s.acc2,s.ink,.2),s.w0*.7)
def pot(s,x,y=414,k=.85): s.plant(x,y,k)
def street(s,off,L=421,nod=1,far=1):
    "outdoors with the near side of the street moving; the city and the sea far behind stand still"
    hy=300 if s.th!='vice' else 262; s.world(312,400,hy,176 if s.th!='vice' else 166,30) if 0 else s.world(hy,404,312,176 if s.th!='vice' else 166,30,ground=False)
    if s.th=='vice': nod and s.tower(118,hy,128)
    W=s.VW; X=s.X0; s.rec(X-20,404,W+40,s.VH-400+90,s.ground,0,line=False); s.cn=15000
    if s.th=='sky': s.rec(X-20,399,W+40,13,mix(s.cream,s.ground,.35 if not s.nt else .55),s.w0)
    if s.th=='fl':
        c=s.cream if not s.nt else mix(s.cream,s.near,.42); g=408; per=L/round(L/21); o=off%per
        for i in range(int(W/per)+3): x=X-per+i*per-o; s.cn=16000+(i+int(off//per))%60*7; s.shp([(x-3.5,g-92),(x-6.5,g-42),(x-3,g-7),(x+3,g-7),(x+6.5,g-42),(x+3.5,g-92)],c,1.8)
        s.cn=17000; s.rec(X-20,g-102,W+40,12,c,s.w0); s.rec(X-20,g-7,W+40,9,c,s.w0)
    if s.th=='vice': s.ln([(X-10,405),(X+W*.3,403),(X+W*.7,406),(X+W+10,404)],s.w0)
    z=getattr(s,'sz',1.0); I=dict(vice=[(330,lambda x:s.palm(x,410,306,-18)),(118,lambda x:s.palm(x,408,262,16)),(232,lambda x:lamppost(s,x,410,334))],
      sky=[(60,lambda x:lamppost(s,x,410,346)),(250,lambda x:bench(s,x,410,2.55*z)),(352,lambda x:hydrant(s,x,412,3.0*z))],
      fl=[(48,lambda x:lamppost(s,x,410,340)),(262,lambda x:pot(s,x,414,1.35*z)),(356,lambda x:pot(s,x,414,1.0*z))])[s.th]
    tile(s,off,L,I)
    # marks on the ground: closer ones go by faster
    n=9; R=random.Random(5); c=s.ground2
    for i in range(26):
        y=418+R.random()**1.4*380; z=1+(y-440)/300; x0=R.uniform(0,L*z); l=R.uniform(8,26)*z; x=X-60+(x0-off*z)%(L*max(1,round(z))) if 0 else X-60+(x0-off)%L; s.cn=30000+i*9
        if s.th=='sky': s.rec(x,y,l+16,11,c,1.2,ink=mix(s.ground,s.ink,.45),a=.8)
        elif s.th=='fl': s.ln([(x,y),(x+l*1.6,y-.6)],1.5,mix(s.ground,s.ink,.35))
        else: s.ln([(x,y),(x+l*.6,y-1)],1.9,c)
    s.cn=70000
# ---- the dog: a black labrador
def lab(s,x,y,k=1,p=0,wag=1.0,look_=0.0,tongue=1,sit=0):
    f=lambda a,b:(x+a*k,y+b*k); c=mix('#2d2936',s.p['sky'],.10); c2=mix(c,s.ink,.45); hi=mix('#8f8ab0',s.p['lite'],.15) if s.nt else '#77729a'; w0=s.w0; w=2*math.pi*p; bob=1.4*math.cos(2*w)
    def leg(hx,hy,ph,hind,col):
        q=(p+ph)%1; A=17; st=.62
        if q<st: fx=A-2*A*q/st; fy=0
        else: e=(q-st)/(1-st); fx=-A+2*A*ez(e); fy=-9*math.sin(math.pi*e)
        fx+=hx+(-6 if hind else 1); 
        if hind: h=(hx,hy+bob); ho=(fx-7+(3 if q>st else 0),fy-15); kn,ho=rig.ik(h,ho,20,21,-1); P=[h,kn,ho,(fx,fy-3)]; W=[11.5,8,4.4,4.2]
        else: h=(hx,hy+bob); el,wr=rig.ik(h,(fx-1,fy-10),19,22,1); P=[h,el,wr,(fx,fy-3)]; W=[10,6,4.2,4.2]
        g=rig.unary_union([rig.chain([f(*P[i]),f(*P[i+1])],[W[i]*k,W[i+1]*k],flat=False) for i in range(3)]+[rig.Polygon([f(fx-5,fy-6),f(fx+5,fy-7),f(fx+10,fy-3),f(fx+10,fy),f(fx-5,fy)]).buffer(1.2*k)]); g=rig.big(g.buffer(2*k).buffer(-2*k)); R=rig.ring(g,1.6); s._j(); R=s.wob(R,.3); s.fillp(R,col); s.stroke(R+R[:4],w0*.85,s.ink,.6)
        return P
    tg=wag*9*math.sin(2*w*1.0+.6)
    leg(27,-40,.12,0,c2); leg(-33,-42,.62,1,c2)
    s.shp([f(-40,-58+bob),f(-56,-66+tg*.3),f(-74,-72+tg),f(-88,-69+tg*1.7),f(-74,-62+tg),f(-56,-54+tg*.3),f(-42,-46+bob)],c,w0*.9)
    s.shp([f(-46,-56+bob),f(-26,-64+bob),f(4,-61+bob),f(26,-65+bob),f(44,-70+bob),f(52,-56+bob),f(46,-38+bob),f(32,-28+bob),f(6,-29+bob),f(-20,-35+bob),f(-40,-38+bob),f(-51,-46+bob)],c,w0)
    s.ln([f(-40,-56+bob),f(-20,-60+bob),f(6,-57+bob)],2.6*k,hi,a=.75); s.ln([f(36,-52+bob),f(40,-42+bob),f(34,-34+bob)],2.2*k,hi,a=.55)
    leg(-34,-44,.12,1,c); s.ln([f(-40,-44+bob),f(-36,-34+bob)],1.8*k,hi,a=.5); leg(32,-40,.62,0,c)
    # his vest: blue with a yellow edge, the same in every world
    n=.24 if s.nt else 0; bl,bd,bh,ye=[mix(q,s.p['sky'],n) for q in('#2048b8','#103080','#4878e0','#f0b830')]
    V=[(-17,-65),(4,-63.5),(26,-67),(43,-72),(50,-62),(53,-54),(48,-41),(41,-33),(35,-27),(27,-28),(22,-32),(8,-28),(-8,-30.5),(-16,-36)]; V=[f(u,v+bob) for u,v in V]
    s.shp(V,bl,w0*.95)
    s.shp([f(-15,-45+bob),f(4,-41+bob),f(20,-43+bob),f(34,-40+bob),f(46,-46+bob),f(47,-41+bob),f(41,-33.5+bob),f(35,-28+bob),f(27,-29+bob),f(22,-33+bob),f(8,-29.5+bob),f(-8,-32+bob),f(-14.5,-37+bob)],bd,0,line=False,a=.55) if 0 else s.ln([f(-13,-39+bob),f(6,-34+bob),f(20,-37+bob)],3.4*k,bd,a=.75)
    s.ln([f(-14,-61+bob),f(4,-59.5+bob),f(24,-62.5+bob),f(36,-66+bob)],2.6*k,bh,a=.9)
    for e in([(-16.5,-64),(-18.4,-50),(-15.5,-36.5)],[(-15.5,-36),(-8,-30.8),(8,-28.4),(22,-32.4),(27,-28.4),(35,-27.4),(41,-33.4),(48,-41.4)]):
        E=[f(u,v+bob) for u,v in e]; s.ln(E,5.4*k+1.6,s.ink,j=.1); s.ln(E,4.7*k,ye,j=.1)
    a=look_; hb=bob*1.3+1.2*math.sin(2*w+1); H=lambda u,v:f(*rot((u,v+hb),a,(46,-66+hb)))
    s.shp([H(32,-66),H(40,-82),H(50,-96),H(63,-99),H(73,-93),H(79,-87),H(94,-84),H(97,-78),H(92,-71),H(76,-69),H(66,-66),H(58,-56),H(50,-48),H(36,-54)],c,w0)
    if tongue: s.shp([H(80,-70),H(88,-70),H(88,-60),H(83,-57),H(79,-62)],'#ef7f8f',w0*.6)
    s.ln([H(70,-71),H(82,-72),H(92,-73)],w0*.75); s.shp([H(91,-86),H(98,-85),H(99,-79),H(93,-79)],s.ink,.8); s.ln([H(93,-84),H(95,-84)],1.2,hi)
    e=hb*.6; s.shp([H(48,-95),H(56,-94),H(60,-82-e),H(58,-70-e),H(50,-66-e),H(43,-74-e),H(43,-88)],c2,w0*.9); s.ln([H(48,-88),H(47,-76-e)],1.8*k,hi,a=.6)
    s.ell(*H(70,-87),2.9*k,3.2*k,'#f0b04a',.9,n=8); s.ell(*H(70.6,-86.8),1.6*k,1.9*k,s.ink,.3,n=7); s.ell(*H(71.2,-87.8),.7*k,.7*k,'#ffffff',0,line=False,n=6); s.ln([H(57,-95),H(66,-95)],2*k,hi,a=.7); s.ln([H(82,-82),H(89,-81)],1.6*k,hi,a=.6)
    s.ln([H(36,-68),H(46,-57),H(58,-55)],4.6*k,s.acc2,taper=1); s.ell(*H(56,-51),3.2*k,3.4*k,s.acc,1,n=8); return H(44,-64)
# ---- Skyline: someone swings through, lets go, catches the next one and is gone
def swinghero(s,q):
    if not 0<q<1 or s.th!='sky': return
    if q<.46: e=q/.46; a=-1.30+2.15*(e*.45+ez(e)*.55); P0=(78,30); L=150; hx,hy=P0[0]+L*math.sin(a),P0[1]+L*math.cos(a); th=-a; rope=P0; kick=max(-1,min(1,(e-.45)*2.4)); fly=0
    elif q<.60:
        e=(q-.46)/.14; ax,ay=78+150*math.sin(.85),30+150*math.cos(.85); bx,by=262,124; hx,hy=ax+(bx-ax)*e,ay+(by-ay)*e-26*math.sin(math.pi*e); th=-.85+(.62+.85)*ez(e); rope=None if e<.55 else (336,28); kick=1-1.6*e; fly=1
    else: e=(q-.60)/.40; a0=math.atan2(262-336,124-28); L=math.hypot(262-336,124-28); a=a0+(1.32-a0)*(e*.45+ez(e)*.55); hx,hy=336+L*math.sin(a),28+L*math.cos(a); th=-a; rope=(336,28); kick=max(-1,min(1,(e-.40)*2.4)); fly=0
    c=s.lite if s.nt else s.ink; k=1.0; f=lambda u,v:(hx+(u*math.cos(th)-v*math.sin(th))*k,hy+(u*math.sin(th)+v*math.cos(th))*k)
    if rope: r=(hx+(rope[0]-hx)*(min(1,(e-.55)/.45) if fly else 1),hy+(rope[1]-hy)*(min(1,(e-.55)/.45) if fly else 1)); s.ln([(hx,hy),r],1.6,c,a=.95,taper=1)
    def limb(P,w,col): s.ln(P,w+2.2,s.ink,taper=1,j=.1); s.ln(P,w,col,taper=1,j=.1)
    B='#4a72b8'; R_='#e8412f'; K=kick
    limb([f(-1,26),f(6+7*K,33-3*abs(K)),f(4+17*K,42-5*max(0,K))],4.2,mix(B,s.ink,.25)); limb([f(3,11),f(12-3*K,17),f(17-7*K,24)],3.2,mix(R_,s.ink,.2))
    s.shp([f(-5,10),f(5,9),f(5+K,20),f(4,28),f(-5,28),f(-6-K,19)],R_,1.6); limb([f(0,27),f(9+6*K,31),f(-4+16*K,40)],4.4,B); limb([f(-3,12),f(-3,5),f(0,0)],3.4,R_)
    s.ell(*f(3,4.5),5.4,5.6,'#3b3542',1.5,n=10); s.ell(*f(5.2,5.6),2.8,3.1,s.ro['skin'],.8,n=8); s.ell(*f(16-7*K,24),2,2,s.ro['skin'],.8,n=6)
def headphones(s,m,col=None):
    "over the ears, on top of the head"
    k=m.k*m.hs; t=lambda u,v:m.G(m.T(u*m.hs,v)); c=col or s.acc2; s.ln([t(-84,-250),t(-92,-370),t(-40,-452),t(46,-482)],m.lw*2.6,s.ink,taper=1); s.ln([t(-84,-250),t(-92,-370),t(-40,-452),t(46,-482)],m.lw*1.5,c,taper=1); s.ell(*t(-92,-232),42*k,60*k,c,m.lw*.9,n=10); s.ell(*t(-84,-232),22*k,38*k,mix(c,s.ink,.35),m.lw*.5,n=9)

def atHip(s,hx,hy,k,who='ro',d=1,lean=0,hip=None,tw=.76):
    "neck position so that the hips sit exactly here"
    m=Man(s,0,0,k,who,d,lean,None,tw,0,hip=hip); h=m.G(lerp(m.H1,m.H2,.5)); return hx-h[0],hy-h[1]
def sit_(s,hx,hy,k,who='ro',d=1,lean=0,hip=None,tw=.76,sit=1,**kw):
    x,y=atHip(s,hx,hy,k,who,d,lean,hip,tw); return fig(s,x,y,k,who,kw.pop('kind','home'),d,lean=lean,hip=hip,tw=tw,sit=sit,**kw)
def fingers(s,m,x,y,ang,n=3,k=1.0):
    "finger tips over the edge of something he holds"
    for i in range(n): a=(x+math.cos(ang)*(i-(n-1)/2)*4.6*k,y+math.sin(ang)*(i-(n-1)/2)*4.6*k); s.ell(a[0],a[1],4.2*k,2.7*k,m.p['skin'],m.lw*.6,rot=ang+math.pi/2,n=9)
def blink(t,*at):
    return any(abs(((t-a+.5)%1)-.5)<.018 for a in at)

# ---- his motorbike: a small round-headlight city roadster of my own; no badge, no real model
def alloy(s,x,y,r,a):
    s.ell(x,y,r,r,mix(s.ink,s.near,.10),s.w0,n=22,j=.3); s.ell(x,y,r*.90,r*.90,None,1.0,ink=mix(s.ink,s.cream,.28),j=.2,n=22); s.ell(x,y,r*.66,r*.66,mix(s.cream,s.ink,.42) if s.nt else mix(s.cream,s.ink,.30),s.w0*.7,n=20,j=.2); s.ell(x,y,r*.57,r*.57,mix(s.ink,s.near,.18),s.w0*.5,n=20,j=.2); c=mix(s.cream,s.ink,.22)
    for i in range(5):
        for o in(-.13,.13): q=a+i*PI2/5; s.ln([(x+r*.10*math.cos(q),y+r*.10*S_(q)),(x+r*.60*math.cos(q+o),y+r*.60*S_(q+o))],3.0,c,j=.1,taper=1)
    s.ell(x,y,r*.34,r*.34,None,1.6,ink=mix(c,s.ink,.1),n=16,j=.2); s.ell(x,y,r*.13,r*.13,s.acc,1.2,n=9)
def helmet(s,m,col):
    k=m.k*m.hs; t=lambda u,v:m.G(m.T(u*m.hs,v)); s.shp([t(-120,-96),t(-196,-180),t(-222,-300),t(-196,-430),t(-96,-522),t(50,-548),t(172,-506),t(232,-424),t(236,-388),t(150,-404),t(64,-396),t(8,-330),t(-8,-200),t(-40,-104)],col,m.lw*1.05)
    s.ln([t(-206,-300),t(-150,-440),t(-30,-516),t(120,-508)],m.lw*2.2,s.cream if col!=s.cream else s.acc2,taper=.7); s.ln([t(-196,-206),t(-120,-186),t(-10,-206)],m.lw*.6); s.shp([t(120,-452),t(232,-430),t(306,-380),t(232,-378),t(120,-402)],mix(s.ink,col,.15),m.lw*.8); s.ell(*t(-70,-300),26*k,26*k,mix(col,s.ink,.25),m.lw*.6,n=9); s.ln([t(-40,-120),t(10,-40),t(70,4)],m.lw*1.5,s.ink)
def roadster(s,x,y,k=1,w=0,part=0,dy=0):
    "x = between the wheels, y = ground; part 0 behind the rider, 1 in front"
    r=43*k; f=lambda a,b:(x+a*k,y+(b+dy)*k); fw=lambda a,b:(x+a*k,y+b*k); col=dict(vice='#ff6f61',sky='#2f6fd0',fl='#2f6a55')[s.th]; c2=s.cream; dk=mix(s.ink,s.near,.16); mt=mix(s.cream,s.ink,.36); R0,F0=(-96,-43),(100,-43)
    if part==0:
        s.shade(x,y+2,140*k,7,.35); alloy(s,*fw(*R0),r,w); alloy(s,*fw(*F0),r,w)
        s.shp([f(-142,-74),f(-128,-92),f(-104,-99),f(-76,-94),f(-70,-84),f(-100,-90),f(-126,-82),f(-138,-68)],dk,s.w0*.9); s.ln([f(-138,-76),f(-150,-64)],4*k,dk,taper=1); s.ell(*f(-139,-90),6*k,5*k,'#e8412f',s.w0*.8,n=9)                                   # rear guard, tail light
        s.ln([f(-26,-50),fw(*R0)],7*k,s.ink,taper=1); s.ln([f(-26,-50),fw(*R0)],4*k,mt,taper=1)                                                        # swing arm
        return
    # engine
    s.shp([f(-34,-64),f(-28,-30),f(-8,-24),f(24,-26),f(34,-40),f(30,-62),f(0,-68)],mix(mt,s.ink,.18),s.w0); s.ell(*f(-14,-44),12*k,12*k,mt,s.w0*.8,n=14); s.ell(*f(-14,-44),5*k,5*k,mix(mt,s.ink,.3),1.3,n=10); s.ell(*f(16,-44),8*k,8*k,mt,s.w0*.7,n=12)
    s.box([f(-6,-98),f(28,-100),f(30,-64),f(-6,-64)],mt,s.w0*.9); [s.ln([f(-10,-69-i*6),f(33,-70-i*6)],2.4*k,s.ink,taper=1,j=.2) for i in range(5)]
    s.ln([f(28,-90),f(48,-82),f(50,-52),f(36,-30),f(4,-20),f(-40,-20)],7.5*k,s.ink); s.ln([f(28,-90),f(48,-82),f(50,-52),f(36,-30),f(4,-20),f(-40,-20)],4.6*k,mt); s.shp([f(-38,-28),f(-112,-38),f(-122,-32),f(-120,-23),f(-40,-13)],dk,s.w0*.95); s.ln([f(-50,-24),f(-104,-31)],2.2*k,mt)            # pipe and silencer
    s.ln([f(-84,-98),fw(-92,-54)],10*k,s.ink,taper=1); [s.ln([f(-90+i*.9*0-1.4*i*.9,-92+i*6.6),f(-78-1.4*i*.9,-90+i*6.6)],2.6*k,s.acc,taper=1,j=.1) for i in range(6)]          # spring
    s.shp([f(-66,-100),f(-30,-98),f(-24,-72),f(-40,-62),f(-62,-74)],col,s.w0*.9); s.ln([f(-56,-90),f(-36,-88)],2.2*k,c2)                                               # side panel
    s.shp([f(-126,-104),f(-124,-114),f(-92,-117),f(-58,-111),f(-26,-112),f(-20,-104),f(-34,-98),f(-92,-100)],mix(s.wood2,s.ink,.25),s.w0); [s.ln([f(-112+i*13,-114+(i>3)*3),f(-110+i*13,-103)],1.3) for i in range(7)]                 # ribbed seat
    # fork, light, bars
    s.ln([f(52,-140),fw(*F0)],9*k,s.ink,taper=1); s.ln([f(53,-138),fw(98,-46)],5.4*k,mt,taper=1); s.ln([f(66,-112),f(80,-84)],8.5*k,s.ink,taper=1); s.shp([fw(60,-64),fw(74,-86),fw(100,-93),fw(128,-83),fw(140,-66),fw(126,-76),fw(100,-84),fw(76,-78)],col,s.w0*.9)
    s.shp([f(-34,-104),f(-28,-124),f(-4,-138),f(26,-139),f(44,-128),f(46,-112),f(30,-101),f(-6,-99)],col,s.w0*1.05); s.shp([f(-22,-108),f(-12,-122),f(12,-129),f(32,-124),f(30,-112),f(6,-106)],c2,s.w0*.6); s.ln([f(-16,-112),f(4,-118),f(28,-118)],2.4*k,s.acc); s.ell(*f(14,-138),5*k,2.6*k,mt,1.3,n=9)  # tank
    s.nt and s.glow(*f(108,-120),110*k,s.glow_c,.75); s.shp([f(58,-134),f(78,-137),f(80,-109),f(60,-111)],dk,s.w0*.9); s.ell(*f(79,-123),7*k,15*k,s.glow_c if s.nt else s.cream,s.w0,n=14); s.ell(*f(60,-145),7*k,7*k,s.cream,s.w0*.8,n=11); s.ln([f(60,-145),f(63,-149)],1.4)
    s.ln([f(52,-138),f(46,-154),f(30,-160),f(18,-158)],4.6*k,s.ink,taper=1); s.ln([f(38,-158),f(42,-180)],2.2*k,s.ink,taper=1); s.ell(*f(43,-187),9*k,7*k,mix(s.sky2,s.cream,.4),s.w0*.8,n=12); s.ln([f(30,-160),f(14,-157)],7*k,s.ink,taper=1)
    s.ln([f(-22,-26),f(-4,-22)],5*k,s.ink,taper=1)
def bigroad(s,off,L):
    "a road going by faster than a walk"
    s.sz=.80; street(s,off,L,nod=1); s.rec(s.X0-20,418,s.VW+40,s.VH-418+90,mix(s.ink,s.ground,.45) if s.nt else mix(s.ink,s.ground,.62),0,line=False); s.cn=71000; s.ln([(s.X0-10,418),(s.X0+s.VW+10,418)],s.w0)
    c=mix(s.cream,s.ink,.18); per=L/6
    for i in range(int(s.VW/per)+3): x=s.X0-per+i*per-(off%per); s.cn=72000+(i%2); s.box([(x,470),(x+34,470),(x+30,476),(x-6,476)],c,0,line=False)
    s.cn=73000

Sc.swinger=lambda s,*q,**k:None   # nobody hangs in one place any more; he only swings through
