from world import *; import rig; from rig import Man,V,lerp,rot
S_=math.sin; PI2=2*math.pi
class Sc(St):
    def __init__(s,*a,t=0.0,**k):
        super().__init__(*a,**k); s.t=t; s.auto=1; s.w0=2.4
        if s.th=='sky': s.p=dict(s.p,soft='#dba63c' if s.nt else '#efbb4e',soft2='#b98632' if s.nt else '#d79f3a')
    def osc(s,n=1,ph=0): return S_(PI2*(n*s.t+ph))
    # ---------- small things
    def neon(s,P,col,w=3.2,flick=0):
        "a glowing tube"
        p=cat(P); a=1 if not flick or s.osc(3,.1)>-.8 else .45
        if s.nt:
            for ww,aa in((w*5.5,.10),(w*3.2,.18)): s.stroke(p,ww,col,1,aa*a,0)
        s.stroke(p,w,col,1,a,.1); s.stroke(p,w*.42,mix(col,(1,1,1),.75),1,a,.1)
    def frame(s,x,y,w,h,col=None,kind=0):
        s.rec(x,y,w,h,s.wood,s.w0*.9); s.rec(x+4,y+4,w-8,h-8,col or s.cream,s.w0*.6); cx,cy=x+w/2,y+h/2
        if kind==1: s.ell(cx,cy-2,w*.2,w*.2,s.acc,s.w0*.7); s.ln([(x+7,cy+h*.22),(cx,cy+h*.10),(x+w-7,cy+h*.24)],s.w0*.7)
        if kind==2: s.heart(cx,cy,w*.2)
        if kind==3: s.clip([(x+5,y+5),(x+w-5,y+5),(x+w-5,y+h-5),(x+5,y+h-5)]); s.shp([(x,y+h),(x+w*.3,cy-4),(x+w*.5,cy+8),(x+w*.72,cy-10),(x+w+4,y+h)],s.leaf,s.w0*.6); s.ell(x+w*.75,y+h*.28,w*.1,w*.1,s.acc,s.w0*.5); s.unclip()
    def rug(s,x0,x1,y,col=None,h=13):
        c=col or s.acc2; s.shp([(x0,y),(x0+22,y-h),(x1-22,y-h),(x1,y),(x1-26,y+h),(x0+26,y+h)],c,s.w0*.8); s.shp([(x0+18,y),(x0+34,y-h*.6),(x1-34,y-h*.6),(x1-18,y),(x1-38,y+h*.6),(x0+38,y+h*.6)],None,s.w0*.55,ink=mix(c,s.cream,.7))
        for i in range(int((x1-x0-60)/16)): x=x0+36+i*16; s.ln([(x,y-2),(x+6,y+3)],1.5,mix(c,s.cream,.6))
    def shelf(s,x,y,w,items=()):
        s.rec(x,y,w,7,s.wood,s.w0*.9); s.ln([(x+8,y+8),(x+8,y+16)],s.w0*.8); s.ln([(x+w-8,y+8),(x+w-8,y+16)],s.w0*.8); q=x+7
        for it in items:
            if it=='books':
                for i in range(5): h=s.R.uniform(17,27); ww=s.R.uniform(5,7.5); s.rec(q,y-h,ww,h,s.R.choice((s.acc,s.acc2,s.cool,s.cream,s.soft)),s.w0*.6); s.ln([(q+1.5,y-h+5),(q+ww-1.5,y-h+5)],1); q+=ww
                q+=5
            elif it=='pot': s.box([(q+1,y-11),(q+15,y-11),(q+13,y),(q+3,y)],s.wood,s.w0*.7); [s.ln([(q+8,y-11),(q+8+a,y-24-abs(a)*.2)],2.6,s.leaf) for a in(-8,-3,3,8)]; q+=22
            elif it=='clock': s.ell(q+10,y-11,10,10,s.cream,s.w0*.8); s.ln([(q+10,y-11),(q+10,y-17)],1.5); s.ln([(q+10,y-11),(q+14,y-9)],1.5); q+=26
            elif it=='box': s.rec(q,y-15,20,15,s.cool,s.w0*.7); s.rec(q+6,y-11,8,5,s.cream,s.w0*.5); q+=26
            elif it=='lamp': s.shp([(q+2,y-15),(q+6,y-25),(q+14,y-25),(q+18,y-15)],s.acc,s.w0*.7,smooth=False); s.ln([(q+10,y-15),(q+10,y)],2); s.glow(q+10,y-16,40,s.glow_c,.45 if s.nt else .12); q+=25
    def steam(s,x,y,h=26,n=2):
        for i in range(n): o=i*9; s.ln([(x+o+3*S_(PI2*(s.t+j/5+i*.3)),y-h*j/5) for j in range(6)],1.9,s.lite if s.nt else s.ink,a=.75,j=.1)
    def cup(s,x,y,k=1,col=None,steam=1):
        s.box([(x-8*k,y-16*k),(x+8*k,y-16*k),(x+7*k,y),(x-7*k,y)],col or s.acc,s.w0*.8); s.ln([(x+8*k,y-13*k),(x+14*k,y-11*k),(x+13*k,y-5*k),(x+7*k,y-4*k)],s.w0*.8); steam and s.steam(x-4*k,y-20*k,20*k)
    def chair(s,x,y,h=46,back=62,col=None,d=1):
        "office chair, seat top at y"
        c=col or s.soft; s.ln([(x,y+10),(x,y+h-6)],5.5,s.ink,taper=1)
        for a in(-26,-9,9,26): s.ln([(x,y+h-9),(x+a,y+h-3)],4,s.ink,taper=1); s.ell(x+a,y+h-1,4,4,s.near if s.nt else s.mid,s.w0*.7,n=8)
        s.shp([(x-d*42,y-back),(x-d*28,y-back-7),(x-d*22,y-back+4),(x-d*24,y-8),(x-d*30,y+6),(x-d*41,y-2)],c,s.w0); s.shp([(x-36,y),(x-30,y-5),(x+32,y-5),(x+38,y+1),(x+32,y+11),(x-32,y+11)],c,s.w0)
    def stool(s,x,y,h=70,col=None):
        [s.ln([(x+a*.55,y+6),(x+a,y+h)],4.2,s.wood2,taper=1) for a in(-20,20)]; s.ln([(x-16,y+h*.62),(x+16,y+h*.62)],3,s.wood2,taper=1); s.shp([(x-27,y),(x-22,y-6),(x+22,y-6),(x+27,y),(x+22,y+7),(x-22,y+7)],col or s.soft,s.w0)
    def table(s,x0,x1,y,h=100,col=None,drawers=0):
        c=col or s.wood
        for x in(x0+10,x1-18): s.rec(x,y+8,8,h-8,mix(c,s.ink,.18),s.w0*.8)
        if drawers:
            s.rec(x1-62,y+10,52,h-22,mix(c,s.ink,.08),s.w0*.9)
            for i in range(2): s.rec(x1-57,y+16+i*32,42,26,c,s.w0*.7); s.ell(x1-36,y+29+i*32,3,3,s.acc,s.w0*.5,n=8)
        s.rec(x0,y,x1-x0,10,c,s.w0)
    def laptop(s,x,y,k=1,d=1,col=None,glow=1):
        "seen from the side a little; hinge at the far end"
        c=col or s.cream; s.box([(x-24*k*d,y-4*k),(x+14*k*d,y-4*k),(x+16*k*d,y),(x-26*k*d,y)],mix(c,s.ink,.12),s.w0*.8); s.box([(x+14*k*d,y-4*k),(x+30*k*d,y-38*k),(x+34*k*d,y-37*k),(x+19*k*d,y-1*k)],c,s.w0*.85)
        if glow and s.nt: s.glow(x+4*k*d,y-22*k,52*k,s.lite,.34)
    def phone(s,x,y,a=0,k=1): f=lambda p:(x+(p[0]*math.cos(a)-p[1]*S_(a))*k,y+(p[0]*S_(a)+p[1]*math.cos(a))*k); s.box([f(p) for p in((-5,-10),(5,-10),(5,10),(-5,10))],s.ink,s.w0*.5); s.box([f(p) for p in((-3.6,-8),(3.6,-8),(3.6,7),(-3.6,7))],s.cool,0,line=False)
    def suitcase(s,x,y,w,h,col=None): s.ln([(x+w*.36,y),(x+w*.36,y-13),(x+w*.64,y-13),(x+w*.64,y)],s.w0*1.2); s.rec(x,y,w,h,col or s.acc2,s.w0,r=6); [s.ln([(x+w*t,y+2),(x+w*t,y+h-2)],s.w0*.6) for t in(.25,.75)]; s.rec(x+w*.42,y+h*.42,w*.16,8,s.acc,s.w0*.6)
    # ---------- each world's own nods (all drawn by us)
    def tower(s,x,y,h):
        "Vice: the radio tower with the painted egg"
        c=mix(s.cream,s.sky2,.35) if s.nt else s.near; w=h*.13
        s.ln([(x-w,y),(x-3,y-h)],2.6,c,taper=1); s.ln([(x+w,y),(x+3,y-h)],2.6,c,taper=1); n=7
        for i in range(n): t0,t1=i/n,(i+1)/n; a,b=w*(1-t0)+3*t0,w*(1-t1)+3*t1; s.ln([(x-a,y-h*t0),(x+b,y-h*t1)],1.5,c,taper=1); s.ln([(x+a,y-h*t0),(x-b,y-h*t1)],1.5,c,taper=1)
        s.shp([(x-9,y-h-9),(x-6,y-h-21),(x,y-h-25),(x+6,y-h-21),(x+9,y-h-9),(x+5,y-h-1),(x-5,y-h-1)],s.acc,s.w0*.7); s.ln([(x-8,y-h-13),(x-3,y-h-9),(x+3,y-h-13),(x+8,y-h-9)],2.6,s.acc2); s.ln([(x-7,y-h-5),(x+7,y-h-5)],2.4,s.cool); s.glow(x,y-h-12,34,s.acc,.5*(.6+.4*s.osc()) if s.nt else 0)
    def ufo(s,x,y,k=1):
        x+=8*s.osc()*k; y+=3*s.osc(1,.25)*k; s.c.save(); s.path([(x-10*k,y+4*k),(x+10*k,y+4*k),(x+30*k,y+70*k),(x-30*k,y+70*k)]); s.c.set_source_rgba(*rgb(s.lite),.20); s.c.fill(); s.c.restore()
        s.shp([(x-12*k,y-3*k),(x-9*k,y-13*k),(x,y-16*k),(x+9*k,y-13*k),(x+12*k,y-3*k)],s.waterl,s.w0*.7); s.shp([(x-30*k,y+1*k),(x-14*k,y-6*k),(x+14*k,y-6*k),(x+30*k,y+1*k),(x+12*k,y+7*k),(x-12*k,y+7*k)],mix(s.cream,s.sky2,.4),s.w0*.8); [s.ell(x+a*k,y+1.5*k,2.4*k,2.2*k,s.acc,0,line=False,n=7) for a in(-17,-6,6,17)]
    def gator(s,x,y,k=1,d=1):
        f=lambda a,b:(x+a*k*d,y+b*k); g=mix(s.leaf,s.cool,.15); s.shp([f(-52,-2),f(-34,-10),f(-12,-19),f(14,-19),f(26,-16),f(34,-17),f(56,-10),f(58,-5),f(34,-3),f(10,-1),f(-20,-1)],g,s.w0*.85); [s.shp([f(a,-16-(3 if -12<a<12 else 0)),f(a+4,-25),f(a+9,-17)],s.leaf2,s.w0*.6,smooth=False) for a in(-26,-14,-2,10)]
        [s.shp([f(a,-4),f(a+10,-4),f(a+9,3),f(a+1,3)],g,s.w0*.7) for a in(-14,16)]; s.ln([f(34,-6),f(56,-7)],1.4); [s.shp([f(a,-7),f(a+2,-3.5),f(a+4,-7)],s.cream,.8,smooth=False) for a in(38,45,51)]; s.ell(*f(29,-20),4*k,4*k,s.cream,s.w0*.6,n=9); s.ell(*f(30,-20),1.5*k,2*k,s.ink,.3,n=7)
        s.shp([f(18,-24),f(40,-24),f(41,-21),f(17,-21)],s.acc2,s.w0*.7,smooth=False); s.shp([f(22,-24),f(24,-34),f(34,-34),f(36,-24)],s.acc2,s.w0*.7)
    def flamingo(s,x,y,k=1,col=None):
        c=col or s.acc2; s.neon([(x+2*k,y),(x+1*k,y-24*k)],c,2.6*k); s.neon([(x-14*k,y-30*k),(x-2*k,y-38*k),(x+12*k,y-34*k),(x+6*k,y-24*k),(x-8*k,y-24*k),(x-14*k,y-30*k)],c,2.6*k); s.neon([(x+10*k,y-35*k),(x+14*k,y-46*k),(x+6*k,y-54*k),(x+10*k,y-64*k),(x+18*k,y-62*k),(x+20*k,y-55*k)],c,2.6*k)
    def web(s,x,y,r,a0=0,a1=PI2/4,n=5,a=.8):
        c=s.lite if s.nt else mix(s.ink,s.wall,.35); A=[a0+(a1-a0)*i/(n-1) for i in range(n)]
        for q in A: s.ln([(x,y),(x+r*math.cos(q),y+r*S_(q))],1.4,c,a=a,j=.2,taper=1)
        for j in range(1,5):
            R=r*j/4.4
            for i in range(n-1): p,q=A[i],A[i+1]; m=(p+q)/2; s.ln([(x+R*math.cos(p),y+R*S_(p)),(x+R*.87*math.cos(m),y+R*.87*S_(m)),(x+R*math.cos(q),y+R*S_(q))],1.2,c,a=a,j=.15,taper=1)
    def spider(s,x,y0,y,k=1):
        y+=5*s.osc(); c=s.lite if s.nt else s.ink; s.ln([(x,y0),(x+s.osc(1,.2),(y0+y)/2),(x,y-8*k)],1.2,c,a=.8,taper=1)
        for d in(-1,1):
            for i,(a,b) in enumerate(((13,-10),(16,-3),(16,5),(12,12))): s.ln([(x+d*5*k,y),(x+d*(a*.7)*k,y+(b-5)*k),(x+d*a*k,y+b*k)],1.7,s.ink if not s.nt else mix(s.ink,s.acc2,.35))
        s.ell(x,y,8.5*k,8.5*k,s.acc2,s.w0*.7); [s.ell(x+a*k,y-1*k,3*k,3.4*k,s.cream,.8,n=8) for a in(-3.2,3.2)]; [s.ell(x+a*k,y-.5*k,1.1*k,1.5*k,s.ink,.2,n=6) for a in(-2.8,3.6)]
    def polaroid(s,x,y,z,rot_=0,kind=0):
        f=lambda a,b:(x+(a*math.cos(rot_)-b*S_(rot_))*z,y+(a*S_(rot_)+b*math.cos(rot_))*z); s.box([f(-12,-14),f(12,-14),f(12,15),f(-12,15)],s.cream if not s.nt else mix(s.cream,s.wall,.08),s.w0*.6); s.box([f(-9.5,-11),f(9.5,-11),f(9.5,6),f(-9.5,6)],(s.sky2,s.cool,s.soft)[kind%3],s.w0*.5)
        if kind%3==0: s.ell(*f(3,-6),2.6*z,2.6*z,s.moon,0,line=False,n=7); s.shp([f(-9.5,6),f(-6,-2),f(-1,1),f(3,-3),f(9.5,6)],s.near,0,line=False,smooth=False)
        elif kind%3==1: s.heart(*f(0,-2),4*z)
        else: s.ell(*f(0,-4),4*z,4*z,s.acc,.8,n=8)
        s.ell(*f(0,-14),2*z,2*z,s.acc2,.6,n=7)
    def swinger(s,x,y,k=1,dress=0):
        "Skyline: somebody swings past between the towers"
        a=.55*s.osc(); px,py=x,y; L=92*k; hx,hy=px+L*S_(a),py+L*math.cos(a); c=s.lite if s.nt else s.ink; f=lambda u,v:(hx+(u*math.cos(-a)-v*S_(-a))*k,hy+(u*S_(-a)+v*math.cos(-a))*k)
        s.ln([(px,py),(hx,hy)],1.3,c,a=.9,taper=1); col=mix(s.ink,s.sky2,.12) if s.nt else s.near
        s.ln([f(0,0),f(-1,10)],3*k,col,taper=1); s.shp([f(-5,9),f(5,9),f(4,26),f(-4,26)],s.acc2,s.w0*.5); s.ell(*f(4,5),4.6*k,5*k,s.hc_ if hasattr(s,'hc_') else '#3b3542',s.w0*.5,n=8); s.ln([f(1,25),f(9,33),f(4,42)],3.4*k,s.soft2 if s.th!='sky' else '#4a72b8',taper=.9); s.ln([f(-2,25),f(-9,34),f(-15,40)],3.4*k,s.soft2 if s.th!='sky' else '#4a72b8',taper=.9)
    def briefcase(s,x,y,k=1,glow=1):
        s.ln([(x-8*k,y-28*k),(x-8*k,y-36*k),(x+8*k,y-36*k),(x+8*k,y-28*k)],s.w0*1.1); s.rec(x-24*k,y-28*k,48*k,28*k,s.wood2,s.w0,r=4); s.ln([(x-24*k,y-16*k),(x+24*k,y-16*k)],s.w0*.7); s.rec(x-5*k,y-20*k,10*k,8*k,s.acc,s.w0*.6); glow and s.nt and s.glow(x,y-16*k,44*k,s.acc,.22+.12*s.osc()); [s.rec(x+a*k,y-28*k,5*k,5*k,s.acc,s.w0*.5) for a in(-23,18)]
    def coupe(s,x,y,k=1,col=None):
        f=lambda a,b:(x+a*k,y+b*k); c=col or mix(s.cream,s.cool,.18); s.shade(x,y+2,78*k,5,.3); s.shp([f(-74,-14),f(-72,-26),f(-46,-32),f(-28,-46),f(8,-48),f(30,-34),f(64,-28),f(76,-20),f(76,-10),f(60,-6),f(-66,-6)],c,s.w0); s.shp([f(-34,-33),f(-22,-43),f(-6,-44),f(-6,-32)],s.sky2,s.w0*.7); s.shp([f(0,-44),f(9,-43),f(22,-33),f(0,-32)],s.sky2,s.w0*.7); s.ln([f(-3,-32),f(-4,-10)],1.5); s.ln([f(-72,-18),f(74,-18)],1.4); s.ell(*f(71,-20),4*k,4*k,s.acc,1.2,n=8); s.nt and s.glow(x+80*k,y-18*k,50*k,s.glow_c,.6)
        for a in(-44,46): s.ell(*f(a,-6),13*k,13*k,s.ink,s.w0*.6); s.ell(*f(a,-6),7*k,7*k,s.cream,s.w0*.5); [s.ln([f(a,-6),f(a+6*math.cos(q),-6+6*S_(q))],1) for q in(0,1.57,3.14,4.7)]
    def lasers(s,L):
        for a,b in L: s.neon([a,b],'#ff5a4a',1.7,flick=0)
    def scan(s,x,y,w,h,col=None):
        c=col or s.acc; l=min(w,h)*.22
        for X,Y,dx,dy in((x,y,1,1),(x+w,y,-1,1),(x,y+h,1,-1),(x+w,y+h,-1,-1)): s.ln([(X+dx*l,Y),(X,Y)],2.6,c,taper=1,j=.2); s.ln([(X,Y),(X,Y+dy*l)],2.6,c,taper=1,j=.2)
    def jetski(s,x,y,k=1):
        x+=10*s.osc()*k; f=lambda a,b:(x+a*k,y+(b+2*s.osc(2))*k); [s.ell(*f(-34-i*9,2-i*1.5),5-i,4-i*.8,s.waterl,0,line=False,n=7) for i in range(3)]; s.shp([f(-28,-2),f(-22,-9),f(4,-10),f(12,-16),f(32,-4),f(24,3),f(-22,3)],s.acc,s.w0*.8); s.ln([f(8,-14),f(3,-22),f(8,-23)],2.2)
        D='#2d2936'; s.shp([f(-14,-9),f(-16,-22),f(-8,-27),f(0,-21),f(-2,-9)],D,s.w0*.75); s.shp([f(-10,-24),f(-10,-36),f(0,-39),f(12,-33),f(11,-28),f(0,-24)],D,s.w0*.75); s.shp([f(-9,-37),f(-15,-31),f(-14,-22),f(-9,-26)],'#1c1926',s.w0*.6); s.ell(*f(11,-32),2.4*k,2*k,s.ink,.4,n=7); s.ln([f(-3,-34),f(8,-34)],3.6*k,s.acc2); s.ln([f(-12,-20),f(-9,-24),f(-3,-23)],1.6*k,'#8f8ab0'); s.ln([f(-2,-19),f(6,-21)],3.4*k,D)
    def convertible(s,x,y,k=1,col=None,wheel=0,front=1,back=1):
        "his car: long nose, tail fin, white tyres"
        f=lambda a,b:(x+a*k,y+b*k); c=col or dict(vice=s.acc2,sky=s.acc,fl='#3b7f68')[s.th]
        if front:
            s.shp([f(-104,-22),f(-108,-50),f(-96,-60),f(-60,-54),f(-34,-52),f(-28,-40),f(28,-40),f(36,-52),f(70,-50),f(104,-40),f(118,-26),f(116,-10),f(100,-4),f(-98,-4)],c,s.w0*1.1); s.ln([f(-100,-30),f(-40,-28),f(40,-28),f(112,-24)],s.w0*.8,s.cream); s.ln([f(-26,-40),f(-20,-8)],s.w0*.8); s.ln([f(30,-40),f(26,-8)],s.w0*.8); s.ln([f(-16,-30),f(-6,-30)],s.w0*1.1); s.ell(*f(108,-28),5*k,6*k,s.cream,s.w0*.7,n=9); s.rec(*f(-110,-36),7*k,10*k,s.acc if c!=s.acc else s.acc2,s.w0*.6); s.rec(*f(96,-10),24*k,6*k,s.cream,s.w0*.6); s.rec(*f(-114,-10),22*k,6*k,s.cream,s.w0*.6); s.nt and s.glow(*f(116,-26),60*k,s.glow_c,.7)
            for a in(-66,72): s.shp([f(a-24,-6),f(a-20,-22),f(a,-30),f(a+20,-22),f(a+24,-6)],mix(c,s.ink,.55),0,line=False); s.wheel(*f(a,-6),20*k,wheel)
    def wheel(s,x,y,r,a=0,spokes=6): s.ell(x,y,r,r,mix(s.ink,s.near,.12),s.w0*.8); s.ell(x,y,r*.74,r*.74,s.cream,s.w0*.5); s.ell(x,y,r*.52,r*.52,mix(s.cream,s.ink,.25),s.w0*.6); [s.ln([(x+r*.12*math.cos(a+i*PI2/spokes),y+r*.12*S_(a+i*PI2/spokes)),(x+r*.48*math.cos(a+i*PI2/spokes),y+r*.48*S_(a+i*PI2/spokes))],1.5) for i in range(spokes)]; s.ell(x,y,r*.13,r*.13,s.acc,.8,n=7)
    def cyclewheel(s,x,y,r,a=0,n=12):
        s.ell(x,y,r,r,None,s.w0*1.7,j=.35,n=20); s.ell(x,y,r*.87,r*.87,None,1.1,ink=mix(s.ink,s.cream,.45) if s.nt else None,j=.25,n=20)
        for i in range(n): q=a+i*PI2/n; s.ln([(x,y),(x+r*.86*math.cos(q),y+r*.86*S_(q))],.95,s.lite if s.nt else s.ink,j=.1,taper=1,a=.75)
        s.ell(x,y,r*.09,r*.09,s.cream,1,n=8)
    def nodwall(s,x,y,k=1):
        "one small wall piece per world"
        if s.th=='vice': s.flamingo(x,y+30*k,k)
        elif s.th=='sky': [s.polaroid(x+a*k,y+b*k,.95*k,r,i) for i,(a,b,r) in enumerate(((-15,-8,-.12),(14,-4,.10),(0,24,-.03)))]
        else: s.rec(x-26*k,y-26*k,52*k,50*k,s.cream,s.w0*.8); s.ln([(x-20*k,y+10*k),(x-6*k,y-4*k),(x+6*k,y+6*k),(x+18*k,y-14*k)],1.8,s.acc2); [s.ell(x+a*k,y+b*k,3*k,3*k,s.acc2,.7,n=7) for a,b in((-20,10),(18,-14))]; s.ln([(x-22*k,y-20*k),(x-4*k,y-20*k)],1.6); s.ln([(x-22*k,y-15*k),(x-9*k,y-15*k)],1.4)
    def corner(s):
        "a nod high up in a room"
        if s.th=='sky': s.web(s.X0,112,58,0,PI2/4)
# ---------- clothes
from rig import DN,tl_,hs_,cm_,isfem,TL,TZ
def look(s,who,kind):
    "-> wear, body style, body options, sleeve, legs"
    t=s.th
    if who=='ro':
        if kind=='sport': return dict(top=dict(vice='#19a596',sky='#e8412f',fl='#2f8f8a')[t],leg=dict(vice='#ff7a59',sky='#2b4a8f',fl='#2b2a38')[t],shoe='sneaker',oc=s.cream if t!='vice' else '#ff7a59'),'tank' if t=='vice' else 'tee',{},'short','shorts'
        if kind=='wedding': return dict(top=s.cream if t!='sky' else '#24467f',sl=s.cream if t!='sky' else '#24467f',leg='#e9dcc0',shoe='dress',oc='#8a4a2a'),'kurta',{},'long','slim'
        if kind=='pyjama': return dict(top=dict(vice='#19a596',sky='#4a72b8',fl='#a3344b')[t],leg='#e9dcc0',shoe='bare'),'long',{},'long','trousers'
        if t=='vice': return dict(print=['#0d7a70','#ffd9a0','#ff8f7a'],shoe='sneaker' if kind!='home' else 'slide',leg='#f3e7d2' if kind!='beach' else '#ff7a59'),'camp',{},'short','trousers' if kind!='beach' else 'shorts'
        if t=='sky': 
            if kind=='home': return dict(shoe='sneaker'),'hoodie',{},'long','trousers'
            return dict(top='#2b4a8f',sl='#2b4a8f',cuff=s.cream,shoe='sneaker'),'jacket',{'in':'#e8412f'},'rolled','trousers'
        if kind=='home': return dict(shoe='dress'),'shirt',dict(tie='#2b2330',loose=1),'rolled','trousers'
        return dict(shoe='dress',cuff=s.cream),'blazer',dict(tie='#241a22',rose='#c8364e'),'long','trousers'
    if kind=='home': return dict(top=dict(vice='#ffc23f',sky='#f7f1e3',fl='#a3344b')[t],leg=dict(vice='#e8587f',sky='#3f63b0',fl='#2b2a38')[t],shoe='bare'),'sweater',{},'long','slim'
    if kind=='wedding': return dict(top=s.acc2 if t!='fl' else '#a3344b',leg=s.ar['skin'],shoe='heel',oc=s.acc),'lehenga',{},'short','bare'
    if t=='vice': return dict(top='#ffc23f',shoe='slide',oc='#ff7a59'),'sundress',{},'strap','bare'
    if t=='sky': return dict(top='#f7f1e3',leg='#3f63b0',shoe='sneaker',oc='#ffc93c'),'dungarees',{},'short','slim'
    return dict(top='#f6ead2',leg='#f6ead2',shoe='heel',oc='#d9a441',cuff='#f6ead2'),'blazer',{'in':'#a3344b'},'long','slim'
def skirt(m,col,L=1750,w1=420,w0=260,folds=5,sway=0,trim=None,dots=None):
    q=[(-w0+30,860),(30,840),(w0+60,860),(w0+130,1050),(w1+60+sway,L-60),(w1+20+sway,L),(30+sway,L+34),(-w1+sway,L),(-w1-30+sway,L-60),(-w0-60,1050)]; g=m.curve(q); m.fill(g,col,.14,sd=(24,8)); m.clipto(g)
    if dots: [m.s.ell(*m.G(m.T(a+(b//130%2)*70,b)),15*m.k,15*m.k,dots,0,line=False,n=8) for a in range(-500,560,140) for b in range(920,int(L),130)]
    for i in range(folds): t=(i+.7)/folds; m.line([(-w0+(2*w0)*t+30,1000),(-w1+2*w1*t+20+sway,L+10)],m.lw*.55)
    if trim: m.line([(-w1-20+sway,L-70),(30+sway,L-34),(w1+30+sway,L-70)],m.lw*2.4,col=trim,taper=1)
    m.s.unclip()
def dress(m,style,wear,o):
    s=m.s; c=wear.get('top',m.cl['T']); w=m.wd; q=lambda U:[((rig.slim(a,b,m.fem)-22)*w*(m.tw*.86+.14)+22,b) for a,b in U]; k=m.k
    if style in('camp','hoodie','shirt','jacket','blazer','tee','tank','long','stripes'): m.body(style,**o); return
    if style=='sweater':
        m.body('tee'); g=m.torso; m.clipto(g); [m.s.ln([m.G(m.T(a+(b//110%2)*50,b)),m.G(m.T(a+(b//110%2)*50+26,b+14))],m.lw*1.0,s.ink if s.th=='vice' else (s.acc if s.th=='fl' else '#3f63b0'),j=.1,taper=.8) for a in range(-300,400,105) for b in range(200,930,110)]; s.unclip(); m.fill(m.curve(q([(-112,20),(-84,120),(30,158),(146,120),(178,20),(120,84),(30,104),(-58,84)])),mix(c,(1,1,1),.25),.06,w=m.lw*.8); return
    if style=='kurta':
        m.body('tee',hem=990); g=m.torso; g2=g.buffer(-4*k); low=m.curve(q([(-268,840),(-286,1000),(-304,1240),(-296,1560),(30,1590),(386,1560),(396,1240),(382,1000),(362,840)])); m.fill(low,c,.13,sd=(22,8),skip=lambda z:g2.contains(rig.Point(z)),free=g); m.line([(32,1000),(34,1580)],m.lw*.7)
        m.fill(m.poly(q([(-14,120),(76,120),(80,980),(-6,980)])),mix(c,s.acc,.35),.05,w=m.lw*.6); [s.ell(*m.G(m.T(*z)),11*k,11*k,s.acc,m.lw*.4,n=8) for z in q([(32,y) for y in range(200,980,120)])]; m.fill(m.curve(q([(-112,10),(-118,70),(-30,150),(26,130),(-60,66)])),mix(c,s.acc,.35),.05,w=m.lw*.7); m.fill(m.curve(q([(178,10),(182,70),(96,150),(36,130),(124,66)])),mix(c,s.acc,.35),.05,w=m.lw*.7)
        m.fill(m.curve(q([(214,60),(330,110),(338,700),(300,1300),(226,1300),(236,700),(200,300)])),s.acc2 if s.th!='sky' else s.acc,.12,w=m.lw*.9); m.line(q([(230,1250),(300,1250)]),m.lw*1.2,col=s.acc if s.th!='sky' else s.cream); return
    if style=='lehenga':
        m.fill(m.curve(q([(-216,560),(-226,760),(-250,960),(300,960),(318,760),(318,560)])),m.p['skin'],.1); skirt(m,c,L=2140,w1=560,w0=250,folds=8,trim=s.acc,dots=s.acc); m.body('tee',hem=640); m.fill(m.curve(q([(-240,60),(-150,60),(40,360),(300,760),(380,1300),(420,1900),(250,1900),(230,1300),(140,860),(-120,420)])),mix(s.acc,s.cream,.35),.10,w=m.lw*.9); [s.ell(*m.G(m.T(*z)),12*k,12*k,s.acc,m.lw*.4,n=8) for z in q([(-40,130),(0,150),(30,158),(62,150),(100,130)])]; return
    if style=='sundress':
        skirt(m,c,L=1680,w1=385,w0=214,folds=5,dots=s.cream); bare=dict(wear); m.wear=dict(m.wear,top=m.p['skin']); m.body('tank',hem=900); m.wear=wear
        g=m.curve(q([(-268,260),(-150,210),(30,262),(214,210),(352,260),(338,430),(300,620),(318,900),(30,930),(-250,900),(-212,620),(-250,430)])); m.fill(g,c,.13,sd=(18,8)); m.clipto(g); [s.ell(*m.G(m.T(a+(b//120%2)*66,b)),14*k,14*k,s.cream,0,line=False,n=8) for a in range(-300,400,132) for b in range(280,900,120)]; s.unclip(); [m.line(q(U),m.lw*2.6,col=c,taper=1) for U in([(-160,60),(-176,240)],[(218,60),(232,240)])]; m.line(q([(-240,860),(30,886),(312,860)]),m.lw*1.6,col=s.acc2,taper=1); return
    if style=='dungarees':
        m.body('stripes',c2='#e8412f' if 1 else 0,hem=780); g=m.torso; b=m.wear['leg']; yb=m.T(0,925)[1]; m.fill(m.curve(q([(-250,990),(-256,840),(-246,720),(-140,690),(-128,420),(30,430),(200,420),(210,690),(300,724),(296,840),(258,985),(30,1010)])),b,.13,sd=(18,8),skip=lambda z:z[1]>yb); [m.fill(m.poly(q(U)),b,.05,w=m.lw*.8) for U in([(-190,60),(-140,56),(-88,430),(-134,430)],[(210,56),(262,60),(206,430),(160,430)])]; [s.ell(*m.G(m.T(*z)),15*k,15*k,s.acc,m.lw*.5,n=8) for z in q([(-108,452),(182,452)])]; m.fill(m.curve(q([(-50,520),(120,520),(116,660),(34,690),(-46,660)])),mix(b,s.ink,.1),.05,w=m.lw*.7); return
def fig(s,x,y,k,who='ro',kind='day',d=1,lean=0,tw=1,bend=0,A1=None,A2=None,F1=None,F2=None,h=('relax','relax'),ang=(None,None),up=(1,1),ab=(1,1),lb=(-1,-1),toe=(0,0),face='Cute',tilt=0,front2=0,over=None,over2=None,glasses=True,watch=True,legs=None,wear=None,style=None,blink=0,hipo=(0,0),nohead=0,cape=None,thumb=(1,1),headoff=(0,0),hip=None,sit=0,twist=0,shrug=0,last=None,fore=None,low=None):
    "one person: far arm, legs, clothes, head, near arm. A = wrists, F = ankles (page px); None = left out"
    if sit==0 and .6<tw<.86 and F1 and kind not in('sport',): sit=.9
    W,st,o,sl,lg=look(s,who,kind) if not isinstance(who,dict) else (who.get('wear',{}),who.get('style','tee'),who.get('o',{}),who.get('sl','short'),who.get('lg','trousers')); W=dict(W,**(wear or {})); st=style or st; lg=legs or lg; sk=None
    m=Man(s,x,y,k,who,d,lean,W,tw,bend,hip=hip,sit=sit,twist=twist,shrug=shrug); m.f2=front2; m.fore=dict(fore or {}); m.low=low;  full=st not in('lehenga','sundress')
    if sl=='strap': sl='none'
    if cape: cape(m)
    if A2 and not front2: m.arm(2,A2,ab[1],h[1],ang[1],up[1],sl,front=False,thumb=thumb[1])
    if F2: m.leg(2,F2,lb[1],lg,toe[1],hipo=hipo)
    if F1: m.leg(1,F1,lb[0],lg,toe[0],hipo=hipo,seat=full)
    if who=='ar' and kind=='day' and s.th=='sky': pass
    dress(m,st,W,o)
    if not nohead: m.head(face,tilt,glasses,blink=blink,off=headoff)
    if over2: over2(m)
    if A2 and front2: m.arm(2,A2,ab[1],h[1],ang[1],up[1],sl,front=True,thumb=thumb[1])
    if over: over(m)
    if A1: m.arm(1,A1,ab[0],h[0],ang[0],up[0],sl,front=True,watch=watch and who=='ro',thumb=thumb[0])
    if last: last(m)
    return m
def stride(t,A,lift):
    "one foot of a walk: page offset from under the hip, and how much the foot tips"
    p=t%1
    if p<.56: q=p/.56; return A*(1-2*q),0,(-.22*(1-q/.18) if q<.18 else (.42*(q-.72)/.28 if q>.72 else 0))
    q=(p-.56)/.44; e=q*q*(3-2*q); return -A+2*A*e,-lift*S_(math.pi*q)**1.0,.55*(1-q)-.25*q
def stroll(s,x,ground,k,who='ro',kind='day',d=1,ph=0,A=250,A1=None,A2=None,face='Cute',tl=None,**kw):
    "walk on the spot"
    tl=tl or rig.tl_(who); t=s.t+ph; b=abs(S_(PI2*t))*16*k; hipy=ground-(2*rig.TH*.975*tl+124)*k; y=hipy-rig.TL*k*tl-b+10*k; g=ground-118*k
    f1=stride(t,A*k,120*k); f2=stride(t+.5,A*k,120*k); c=x+d*40*k; sw=S_(PI2*(t+.02))
    q=dict(F1=(c-d*62*k+d*f1[0],g+f1[1]),F2=(c+d*62*k+d*f2[0],g+f2[1]),toe=(f1[2],f2[2]),A1=A1 or (x+d*(-235-205*sw)*k,y+(800-60*abs(sw))*k*tl),A2=A2 or (x+d*(300+205*sw)*k,y+(800-60*abs(sw))*k*tl),face=face,lean=.03); q.update(kw)
    return fig(s,x,y,k,who,kind,d,**q)
def stand(s,x,ground,k,who='ro',kind='day',d=1,A1=None,A2=None,wide=110,face='Cute',**kw):
    tl=rig.tl_(who); br=5*k*s.osc(); hipy=ground-(2*rig.TH*.996*tl+122)*k; y=hipy-rig.TL*k*tl+8*k+br; c=x+d*40*k
    q=dict(F1=(c-d*wide*k,ground-112*k),F2=(c+d*(wide+20)*k,ground-122*k),A1=A1 or (x-d*266*k,y+1000*k*tl),A2=A2 or (x+d*326*k,y+996*k*tl),face=face,lean=.03+.006*s.osc(),hip=-.035,twist=10,toe=(0,-.02)); q.update(kw)
    return fig(s,x,y,k,who,kind,d,**q)
FR=[dict(cm=177,hair='Afro',skin='#8a5434',hc='#2a2030',cl=dict(T='#ffc23f',J='#ffc23f',C='#fff3df',P='#ef6a5a',O='#fff3df',X='#fff',D='#fff3df'),style='shirt',sl='short'),
 dict(cm=165,hair='BunCurly',skin='#d39a6c',hc='#4a2a22',fem=1,cl=dict(T='#ff7f9f',J='#ff7f9f',C='#fff3df',P='#3f63b0',O='#fff3df',X='#fff',D='#fff3df'),style='hoodie',sl='long',lg='slim'),
 dict(cm=183,wd=1.06,hair='Turban',skin='#c08254',hc='#e0823a',hairr=[1],cl=dict(T='#5b8fd6',J='#5b8fd6',C='#fff3df',P='#2b2a38',O='#fff3df',X='#fff',D='#fff3df'),beard='FullMedium',bc='#2a2030',style='stripes',sl='short'),
 dict(cm=173,wd=.96,hair='ShortCurly',skin='#a8683f',hc='#2a2030',cl=dict(T='#8fbf7a',J='#8fbf7a',C='#fff3df',P='#6a4a7a',O='#fff3df',X='#fff',D='#fff3df'),style='tee',sl='short'),
 dict(cm=162,hair='Hijab',skin='#d5a073',hc='#7a5fb0',fem=1,cl=dict(T='#e9dcc0',J='#e9dcc0',C='#7a5fb0',P='#2b2a38',O='#fff3df',X='#fff',D='#fff3df'),style='long',sl='long'),
 dict(cm=167,hair='Medium',skin='#b87449',hc='#2a2030',fem=1,cl=dict(T='#f2705c',J='#f2705c',C='#fff3df',P='#2b2a38',O='#fff3df',X='#fff',D='#fff3df'),style='tee',sl='short')]
