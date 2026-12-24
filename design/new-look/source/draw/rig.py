# one jointed body for everybody: fixed bone lengths, so the build never changes; drawn with the same ink brush
import math,numpy as np
from shapely.geometry import Polygon,Point,LineString,MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
from cast import *; from cast import head as _head
from functools import lru_cache
from brush import *
V=lambda a,b:(a[0]+b[0],a[1]+b[1])
def rot(p,a,c=(0,0)): x,y=p[0]-c[0],p[1]-c[1]; return (c[0]+x*math.cos(a)-y*math.sin(a),c[1]+x*math.sin(a)+y*math.cos(a))
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def ik(a,b,l1,l2,sgn):
    dx,dy=b[0]-a[0],b[1]-a[1]; d=math.hypot(dx,dy) or 1e-6; D=min(d,(l1+l2)*.999); D=max(D,abs(l1-l2)*1.02+1)
    if d!=D: b=(a[0]+dx/d*D,a[1]+dy/d*D)
    q=(l1*l1+D*D-l2*l2)/(2*l1*D); t=math.acos(max(-1,min(1,q))); base=math.atan2(dy,dx); return (a[0]+l1*math.cos(base+sgn*t),a[1]+l1*math.sin(base+sgn*t)),b
def chain(P,R,flat=True,cap0=True,n=7,soft_=.44,bul=0):
    "limb: 3 centre points and half widths -> one smooth outline, the joint is a curve and never a corner"
    if len(P)==3:
        a,b,c=P; t=soft_; p0,p1=lerp(b,a,t),lerp(b,c,t); Q,W=[],[]
        for u in np.linspace(0,1,6)[:-1]: Q.append(lerp(a,p0,u)); q=u*(1-t); W.append(R[0]+(R[1]-R[0])*(q*q*(3-2*q)*.5+q*.5)+bul*math.sin(math.pi*min(1,q*1.3))*.6)
        for u in np.linspace(0,1,9): Q.append(((1-u)**2*p0[0]+2*u*(1-u)*b[0]+u*u*p1[0],(1-u)**2*p0[1]+2*u*(1-u)*b[1]+u*u*p1[1])); q=(1-t)+u*2*t; r=R[0]+(R[1]-R[0])*q if q<1 else R[1]+(R[2]-R[1])*(q-1); W.append(r)
        for u in np.linspace(0,1,7)[1:]: Q.append(lerp(p1,c,u)); q=t+u*(1-t); W.append(R[1]+(R[2]-R[1])*q+bul*math.sin(math.pi*min(1,q*1.15)))
    else: Q,W=list(P),list(R)
    S=[]
    for i in range(len(Q)-1):
        (x0,y0),(x1,y1)=Q[i],Q[i+1]; d=math.hypot(x1-x0,y1-y0) or 1; nx,ny=-(y1-y0)/d,(x1-x0)/d; S.append(Polygon([(x0+nx*W[i],y0+ny*W[i]),(x1+nx*W[i+1],y1+ny*W[i+1]),(x1-nx*W[i+1],y1-ny*W[i+1]),(x0-nx*W[i],y0-ny*W[i])]).buffer(0))
        if i>0 or cap0: S.append(Point(x0,y0).buffer(W[i],16))
    if not flat: S.append(Point(*Q[-1]).buffer(W[-1],16))
    return unary_union(S)
def big(g): return max(g.geoms,key=lambda q:q.area) if hasattr(g,'geoms') and len(g.geoms) else g
def soft(g,r): return big(g.buffer(r).buffer(-2*r).buffer(r))
def ring(g,step=2.4):
    g=big(g)
    if g.is_empty or g.geom_type!='Polygon': return []
    L=g.exterior; n=max(12,int(L.length/step)); return [L.interpolate(i/n,normalized=True).coords[0] for i in range(n)]
@lru_cache(maxsize=48)
def _headfig(pk,face,glasses,ink,blink):
    p=dict(_HP[pk]); C,vb=_head(p,face,glasses,ink) if not blink else _head(dict(p,blink=1),face,glasses,ink); return Fig(C,vb)
_HP={}
UA,FA,TH,SH=425,400,611,611
# ---- the line-up: 15 units = 1 cm. Neck to ground is NG, crown of the head CR above the neck. Legs are close to half the height.
TZ=.92; TL=1010*TZ; LZ=611/575; NG=2269; CR=431
CM=dict(ro=180,ar=170)
def isfem(who): return who=='ar' or (isinstance(who,dict) and bool(who.get('fem')))
def cm_(who): return CM[who] if isinstance(who,str) else who.get('cm',170 if who.get('fem') else 178)
def hs_(who): return (.5+.5*cm_(who)/180)*(.98 if isfem(who) else 1.0)
def tl_(who): return (cm_(who)*15-CR*hs_(who))/NG
def DN(k,who='ro'): return 1010*k*((.935 if isfem(who) else 1.0)-tl_(who)*TZ)   # older pictures give the neck; this keeps the same hips
# the chest is narrow and the arms hang at its sides: how much narrower the old outline gets at each height
_WV=(-300,20,72,130,214,330,470,640,820,950,1100,1300,1600); _WM=(1,1,1.0,.985,.865,.79,.785,.79,.815,.83,.85,.90,.96); _WF=(1,1,1.0,.97,.84,.77,.77,.785,.86,.90,.93,.95,.98)
def slim(a,b,fem=0):
    M=_WF if fem else _WM
    for i in range(len(_WV)-1):
        if b<=_WV[i+1] or i==len(_WV)-2: q=min(1,max(0,(b-_WV[i])/(_WV[i+1]-_WV[i]))); return 30+(a-30)*(M[i]+(M[i+1]-M[i])*q)
SHX,SHX2,SHY=-222,280,204
HX=1.17   # a hand is about as long as the face
class Man:
    """x,y neck on the page (px); k size; d=1 looks right, -1 left; lean of the back; wear = clothes"""
    def __init__(m,s,x,y,k,who='ro',d=1,lean=0,wear=None,tw=1.0,bend=0,f=None,lw=None,hip=None,sit=0,twist=0,shrug=0):
        m.s,m.x,m.y,m.k,m.d,m.lean,m.tw,m.bend=s,x,y,k,d,lean,tw,bend; m.p=who if isinstance(who,dict) else (s.ro if who=='ro' else s.ar); m.fem=who=='ar' or (isinstance(who,dict) and who.get('fem')); m.w=.90 if m.fem else 1.0; m.wd=m.p.get('wd',1.0)*m.w
        m.lw=lw or max(1.9,min(3.3,k*15.5)); m.cl=dict(m.p['cl']); m.cl['S']=m.p['skin']; m.wear=wear or {}; m.tl=tl_(who); m.hs=hs_(who)
        m.sit=0; m.hip=lean if hip is None else hip; m._spine(); sh=SHY-shrug
        t_=min(1,max(0,(1-tw)/.45)); in_=58*t_*m.wd; m.S1,m.S2=m.T(SHX*m.wd*tw+22*(1-tw)+twist+in_,sh),m.T(SHX2*m.wd*tw+22*(1-tw)-twist-in_,sh-6); h=1010; h2=166 if sit else 104; m.H1,m.H2=m.T(-72*tw+48*(1-tw)-twist*.45,h),m.T(h2*tw+48*(1-tw)+twist*.45,h); m.sit=sit; m._far=None
    # --- frames (all in page px, unflipped around the neck)
    def _spine(m):
        "the back is a curve: the chest has one angle, the hips another, and it bends smoothly between them"
        P=[(0.,0.)]; m._a=[]
        for i in range(24):
            q=min(1,max(0,(i*50+25-90)/820)); q=q*q*(3-2*q); a=m.lean+(m.hip-m.lean)*q; m._a.append(a); x,y=P[-1]; P.append((x-50*math.sin(a),y+50*math.cos(a)))
        m._p=P
    def T(m,u,v):
        "torso frame -> local px"
        if m.sit and v>640: # a sitting shirt: low over the seat, rucked up on the lap
            w=min(1,(v-640)/300); f=max(-1,min(1,(u-30)/330)); u=u+m.sit*w*(95*max(0,f)-26*max(0,-f)); v=v-m.sit*w*(105*max(0,f)-70*max(0,-f))
        if v<=0: a=m.lean; x,y=-v*math.sin(a),v*math.cos(a); return ((x*m.hs+u*math.cos(a))*m.k,(y*m.hs+u*math.sin(a))*m.k)
        else:
            v=v*TZ if v<=1010 else TL+(v-1010)*LZ; i=min(23,int(v/50)); q=v/50-i; x0,y0=m._p[i]; a=m._a[i]; a2=m._a[min(23,i+1)]; x,y=x0-50*q*math.sin(a),y0+50*q*math.cos(a); a=a+(a2-a)*q
        z=m.tl; return ((x*z+u*math.cos(a))*m.k,(y*z+u*math.sin(a))*m.k)
    def L(m,P): return ((P[0]-m.x)*m.d,P[1]-m.y)       # page -> local
    def G(m,P): return (m.x+P[0]*m.d,m.y+P[1])         # local -> page
    def poly(m,U): return Polygon([m.T(*u) for u in U]).buffer(0)
    def curve(m,U): return Polygon([m.T(*u) for u in cat(U,True,step=18)]).buffer(0)
    # --- paint
    def fill(m,g,col,shade=.16,line=True,skip=None,w=None,sd=(13,9),step=2.4,hi=0,free=None):
        s=m.s; s._j(); R=ring(g,step)
        if not R: return
        P=[m.G(q) for q in s.wob(R,.45)]; s.path(P); s.c.set_source_rgb(*rgb(col)); s.c.fill()
        if shade:
            sh=big(g).difference(affinity.translate(big(g),-sd[0]*m.k*(1),-sd[1]*m.k)); sh=sh.difference(free) if free is not None else sh; 
            for q in (sh.geoms if hasattr(sh,'geoms') else [sh]):
                if q.geom_type=='Polygon' and q.area>6*m.k: s.path([m.G(z) for z in q.exterior.coords]); s.c.set_source_rgba(*rgb(mix(col,s.ink,.55)),shade*1.7); s.c.fill()
        if line:
            if skip is None: s.stroke(P+P[:4],w or m.lw,s.ink,.6)
            else:
                keep=[not skip(q) for q in R]
                if all(keep): s.stroke(P+P[:4],w or m.lw,s.ink,.6); return
                if not any(keep): return
                i0=next(i for i in range(len(R)) if keep[i] and not keep[i-1]); run=[]
                for j in range(len(R)+1):
                    i=(i0+j)%len(R)
                    if j<len(R) and keep[i]: run.append(P[i])
                    else:
                        if len(run)>5: s.stroke(run,w or m.lw,s.ink,.35)
                        run=[]
    def line(m,U,w=None,a=1,col=None,tors=True,taper=.3): m.s.ln([m.G(m.T(*u) if tors else u) for u in U],w or m.lw*.72,col,j=.35,a=a,taper=taper)
    def clipto(m,g): m.s.clip([m.G(z) for z in big(g).exterior.coords])
    def near(m,c,r): return lambda q:math.hypot(q[0]-c[0],q[1]-c[1])<r
    # --- hands: wrist at 0, pointing along +x, thumb side = +1 up
    HAND=dict(
     relax=([(0,-42),(55,-56),(105,-56),(160,-46),(196,-30),(204,-10),(196,12),(170,34),(110,46),(50,46),(0,40)],[(40,-50),(66,-82),(104,-98),(122,-86),(108,-66),(92,-48)],[[(204,-10),(140,-8)],[(192,14),(136,14)],[(186,-34),(134,-28)]]),
     fist=([(0,-42),(46,-58),(100,-64),(140,-46),(152,-8),(142,34),(104,54),(46,52),(0,40)],[(46,-40),(80,-60),(120,-46),(124,-18),(92,-10),(58,-16)],[[(150,-14),(112,-12)],[(146,16),(108,14)]]),
     open=([(0,-42),(60,-54),(120,-58),(196,-74),(214,-60),(206,-46),(158,-30),(222,-34),(236,-16),(222,-2),(160,2),(214,14),(220,32),(204,42),(150,30),(176,54),(166,72),(146,68),(96,50),(0,42)],[(36,-46),(50,-92),(82,-126),(102,-116),(94,-84),(88,-50)],[]),
     point=([(0,-42),(50,-56),(108,-58),(212,-50),(236,-38),(226,-22),(142,-22),(150,6),(140,38),(100,54),(46,52),(0,40)],[(48,-20),(82,-34),(116,-22),(112,4),(84,8),(56,2)],[[(146,8),(110,8)]]),
     type=([(0,-42),(60,-54),(118,-46),(160,-18),(178,22),(170,54),(150,56),(140,34),(136,62),(118,66),(106,38),(98,62),(80,62),(70,40),(0,40)],[(48,-6),(78,18),(92,50),(76,62),(56,44),(36,20)],[]),
     flat=([(0,-40),(70,-46),(150,-40),(214,-22),(222,-6),(206,6),(120,18),(50,34),(0,40)],[(40,-38),(80,-66),(128,-70),(134,-54),(100,-42)],[[(214,-12),(146,-12)]]))
    REST=([(0,-40),(52,-50),(104,-50),(158,-40),(190,-22),(198,-2),(188,18),(160,33),(106,40),(50,42),(0,39)],[(34,-44),(62,-60),(104,-68),(136,-60),(120,-48),(82,-40)])
    def shape(m,kind,ang):
        "a hand that hangs down closes: the thumb lies along the fingers instead of sticking out"
        A,B,Ls=m.HAND[kind]
        if kind!='relax': return A,B,Ls
        q=min(1,max(0,(math.sin(ang)-.55)/.33)); q=q*q*(3-2*q); mx=lambda P,R:[(a+(c-a)*q,b+(d-b)*q) for (a,b),(c,d) in zip(P,R)]; return mx(A,m.REST[0]),mx(B,m.REST[1]),Ls
    def hand(m,W,ang,kind='relax',up=1,skin=None,thumb=1,z=1.0):
        A,B,Ls=m.shape(kind,ang); k=m.k*(1.0 if not m.fem else .93)*z*HX; f=lambda P:[ (W[0]+(p[0]*math.cos(ang)-p[1]*up*math.sin(ang))*k,W[1]+(p[0]*math.sin(ang)+p[1]*up*math.cos(ang))*k) for p in P]
        g=Polygon(cat(f(A),True,step=1.5)).buffer(0); c=skin or m.p['skin']; w0=W; r=48*k
        m.fill(g,c,.14,skip=m.near(w0,r),w=m.lw*.9,step=1.6)
        for l in Ls: m.s.ln([m.G(q) for q in f(l)],m.lw*.55,j=.2,taper=.5)
        if thumb: t=Polygon(cat(f(B),True,step=1.5)).buffer(0); b=f([(70,-40)])[0]; m.fill(t,c,0,skip=m.near(b,26*k),w=m.lw*.8,step=1.6)
    # --- arms
    def handpoly(m,W,ang,kind,up,z):
        A,B,Ls=m.shape(kind,ang); k=m.k*(1.0 if not m.fem else .93)*z*HX; f=lambda P:[(W[0]+(p[0]*math.cos(ang)-p[1]*up*math.sin(ang))*k,W[1]+(p[0]*math.sin(ang)+p[1]*up*math.cos(ang))*k) for p in P]
        return Polygon(cat(f(A),True,step=1.5)).buffer(0),Polygon(cat(f(B),True,step=1.5)).buffer(0),[f(l) for l in Ls],f([(70,-40)])[0],k
    def reach(m,side,hand,bend):
        "hand on the page, or ('fk', upper, elbow, hand) angles: 0 hangs straight down, + swings forward"
        S=m.S1 if side==1 else m.S2; k=m.k*m.tl; m.fold=0
        if hand[0]=='fk':
            _,u,e,h=hand; E=(S[0]+UA*k*math.sin(u),S[1]+UA*k*math.cos(u)); f=u+e; W=(E[0]+FA*k*math.sin(f),E[1]+FA*k*math.cos(f)); return S,E,W,math.pi/2-f-h
        if hand[0]=='pt': return S,m.T(*hand[1]),m.T(*hand[2]),None
        # an arm that reaches never locks: a little longer rather than dead straight, so the elbow always shows
        W=m.L(hand); L_=(UA+FA)*k; o=(W[0]-S[0])/L_*(1 if side==1 else -1); o=min(1,max(0,(o-.10)/.5)); o=o*o*(3-2*o)*34*m.k*(1 if side==1 else -1); S=(S[0]+o*math.cos(m.lean),S[1]+o*math.sin(m.lean)) # reaching across, the shoulder comes along
        d=math.hypot(W[0]-S[0],W[1]-S[1])
        # an arm hanging in front of the body points a little towards us, so it looks shorter; without this the elbow jumps out as a lump
        q=min(1,max(0,((W[1]-S[1])/L_-.18)/.30)); q=q*q*(3-2*q); lo=1-(1-getattr(m,'fore',{}).get(side,.76 if side==2 and getattr(m,'f2',0) else .90))*q; f=min(1.13,max(lo,d/(L_*.94)))
        E,W=ik(S,W,UA*k*f,FA*k*f,bend)
        # a hand that goes to the face: in real life the elbow stays low and points at us, so both halves of the arm look shorter. Left to the
        # bones alone it would swing out sideways like a wing. q = how much the hand is at the face; the elbow glides there, it never jumps
        u,v=W[0]/m.k,W[1]/m.k; sm=lambda x:(lambda z:z*z*(3-2*z))(min(1,max(0,x))); lo_=getattr(m,'low',None) or (540,200); v0=lo_[0]+(60*sm((u-215)/120) if side==2 else (-150 if not getattr(m,'low',None) else 0)); q=sm((v0-v)/lo_[1])*sm((v+420)/160)*sm((470-abs(u-70))/130)*getattr(m,'face_arm',1)
        if q>0:
            S0=m.S1 if side==1 else m.S2; ca,sa=math.cos(m.lean),math.sin(m.lean); w3=sm((v-60)/260); ox=lo_[2] if len(lo_)>2 else None
            o=((150-40*w3) if ox is None else ox,262+150*w3) if side==2 else (18 if ox is None else ox,268); L=(S0[0]+(o[0]*ca-o[1]*sa)*k,S0[1]+(o[0]*sa+o[1]*ca)*k); S=lerp(S,S0,q)
            # keep the forearm about its own length: slide the elbow a little towards or away from the hand
            d=math.hypot(W[0]-L[0],W[1]-L[1]); r=min(FA*k*1.06,max(FA*k*(.80 if ox is None else .62),d)); L=(W[0]+(L[0]-W[0])/d*r,W[1]+(L[1]-W[1])/d*r) if d else L; E=lerp(E,L,q)
        m.fold=q if W[1]<E[1]+20*k else 0
        return S,E,W,None
    def arm(m,side,hand,bend=1,kind='relax',ang=None,up=1,sleeve='short',front=True,z=1.0,watch=False,thumb=1,cuff=True,over=None):
        "side 1 near, 2 far; hand = wrist target on the page, or angles"
        k=m.k; w=m.wd; S,E,W,ha=m.reach(side,hand,bend); fa=math.atan2(W[1]-E[1],W[0]-E[0]); a=(ha if ha is not None else fa) if ang is None else (fa+ang[1] if isinstance(ang,tuple) else ang); sk=m.p['skin']; T=m.wear.get('sl',m.wear.get('top',m.cl['T'])); g_t=getattr(m,'torso',None)
        ff=side==2 and front; dk=.0 if side==1 or ff else .10; rs=((300 if sleeve=='short' else 235) if ff else 215)*k; sk2=mix(sk,m.s.ink,dk); T2=mix(T,m.s.ink,dk*.8); m.lw0=m.lw
        inner=(lambda q:g_t is not None and front and g_t.contains(Point(q)) and math.hypot(q[0]-S[0],q[1]-S[1])<215*k); innerT=(lambda q:g_t is not None and front and g_t.contains(Point(q)) and math.hypot(q[0]-S[0],q[1]-S[1])<rs)
        def watchon():
            c=lerp(E,W,.86); m.fill(chain([lerp(E,W,.80),lerp(E,W,.92)],[53*k*w,51*k*w],cap0=False),m.s.ink,0,w=m.lw*.6); q=m.G(c); m.s.ell(q[0],q[1],24*k,24*k,m.s.acc,m.lw*.6,n=9)
        def skinarm():
            g=chain([S,E,W],[80*k*w,64*k*w,42*k*w],flat=False,bul=7*k)
            if kind:
                A,B,Ls,b,hk=m.handpoly(W,a,kind,up,z); g=big(unary_union([g,A]).buffer(9*k).buffer(-9*k)); m.fill(g,sk2,.15,skip=inner)
                for l in Ls: m.s.ln([m.G(q) for q in l],m.lw*.55,j=.2,taper=.5)
                if thumb: m.fill(B,sk2,0,skip=m.near(b,30*hk),w=m.lw*.8,step=1.6)
            else: m.fill(g,sk2,.15,skip=inner)
        if sleeve in('short','none'):
            skinarm(); watch and watchon()
            if sleeve=='short':
                c=lerp(S,E,.66); n=rot((0,1),math.atan2(E[1]-S[1],E[0]-S[0])); g=chain([S,lerp(S,E,.33),c],[102*k*w,104*k*w,110*k*w]); g=soft(g,10*k); m.fill(g,T2,.16,skip=innerT,free=g_t if front else None); u=lerp(S,E,.57); r=103*k*w; bow_=rot((14*k,0),math.atan2(E[1]-S[1],E[0]-S[0])); m.s.ln([m.G(V(u,(n[0]*r,n[1]*r))),m.G(V(u,bow_)),m.G(V(u,(-n[0]*r,-n[1]*r)))],m.lw*.55,j=.25)
                if m.wear.get('print'): m.printlimb(S,c,g)
                if getattr(m,'fold',0)>.35 and front:
                    g=chain([E,lerp(E,W,.5),W],[66*k*w,58*k*w,42*k*w],flat=False,bul=5*k); ne=lambda q:math.hypot(q[0]-E[0],q[1]-E[1])<64*k*w and (q[0]-E[0])*(S[0]-E[0])+(q[1]-E[1])*(S[1]-E[1])>14*k*math.hypot(S[0]-E[0],S[1]-E[1])
                    if kind:
                        A,B,Ls,b,hk=m.handpoly(W,a,kind,up,z); g=big(unary_union([g,A]).buffer(9*k).buffer(-9*k)); m.fill(g,sk2,.15,skip=ne)
                        for l in Ls: m.s.ln([m.G(q) for q in l],m.lw*.55,j=.2,taper=.5)
                        if thumb: m.fill(B,sk2,0,skip=m.near(b,30*hk),w=m.lw*.8,step=1.6)
                    else: m.fill(g,sk2,.15,skip=ne)
                    watch and watchon()
        else:
            if kind and front: m.hand(W,a,kind,up,sk2,thumb,z)
            if sleeve=='rolled':
                g=chain([S,E,W],[78*k*w,64*k*w,43*k*w]); m.fill(g,sk2,.15,skip=lambda q:math.hypot(q[0]-W[0],q[1]-W[1])<47*k or inner(q)); watch and watchon()
                c=lerp(E,W,.16); g=soft(chain([S,E,c],[106*k*w,90*k*w,88*k*w]),12*k); m.fill(g,T2,.16,skip=innerT,free=g_t if front else None); q=chain([lerp(E,W,.06),lerp(E,W,.25)],[95*k*w,91*k*w],cap0=False); m.fill(soft(q,6*k),mix(T2,m.s.ink,.06),.1,w=m.lw*.8)
            else:
                watch and watchon(); c=lerp(E,W,.90); g=soft(chain([S,E,c],[106*k*w,92*k*w,72*k*w]),12*k); m.fill(g,T2,.16,skip=innerT,free=g_t if front else None)
                if cuff: q=chain([lerp(E,W,.80),lerp(E,W,.95)],[76*k*w,71*k*w],cap0=False); m.fill(soft(q,5*k),m.wear.get('cuff',T2),.1,w=m.lw*.8)
            if getattr(m,'fold',0)>.35 and front:
                if kind: m.hand(W,a,kind,up,sk2,thumb,z)
                ne=lambda q:math.hypot(q[0]-E[0],q[1]-E[1])<78*k*w and (q[0]-E[0])*(S[0]-E[0])+(q[1]-E[1])*(S[1]-E[1])>16*k*math.hypot(S[0]-E[0],S[1]-E[1])
                if sleeve=='rolled':
                    g=chain([E,lerp(E,W,.5),W],[64*k*w,58*k*w,43*k*w]); m.fill(g,sk2,.15,skip=lambda q:math.hypot(q[0]-W[0],q[1]-W[1])<47*k or ne(q)); watch and watchon(); c=lerp(E,W,.20); q=soft(chain([E,c],[90*k*w,90*k*w]),6*k); m.fill(q,T2,.14,skip=ne); q=chain([lerp(E,W,.10),lerp(E,W,.27)],[94*k*w,90*k*w],cap0=False); m.fill(soft(q,6*k),mix(T2,m.s.ink,.06),.1,w=m.lw*.8)
                else:
                    c=lerp(E,W,.90); g=soft(chain([E,lerp(E,c,.5),c],[90*k*w,84*k*w,72*k*w]),10*k); m.fill(g,T2,.16,skip=ne)
                    if cuff: q=chain([lerp(E,W,.80),lerp(E,W,.95)],[76*k*w,71*k*w],cap0=False); m.fill(soft(q,5*k),m.wear.get('cuff',T2),.1,w=m.lw*.8)
            v=(E[0]-(S[0]+W[0])/2,E[1]-(S[1]+W[1])/2); d=math.hypot(*v) or 1
            if d>40*k: # folds where the elbow bends
                v=(v[0]/d,v[1]/d); t=(-v[1],v[0]); b0=V(lerp(E,((S[0]+W[0])/2,(S[1]+W[1])/2),min(.35,60*k/d)),(0,0))
                for o,l in((-18,44),(16,30)): b=V(b0,(-v[0]*26*k+t[0]*o*k,-v[1]*26*k+t[1]*o*k)); m.s.ln([m.G(b),m.G(V(b,(v[0]*l*k+t[0]*o*.7*k,v[1]*l*k+t[1]*o*.7*k)))],m.lw*.6,j=.2,taper=.4)
            if kind and not front: m.hand(W,a,kind,up,sk2,thumb,z)
        m.hang=math.atan2(math.sin(a),math.cos(a)*m.d)
        if side==2: m.far=(m.G(W),m.hang)
        m.E,m.W=m.G(E),m.G(W); return m.G(W)
    # --- legs
    def seat(m):
        "hips: a round shape the legs grow out of, always tucked under the shirt"
        k=m.k; w=m.wd if not m.fem else 1.03; z=m.sit; m.sit=0; t=m.tw*.86+.14; X=lambda u:(u-40)*w*t+40
        g=unary_union([Point(*m.H1).buffer(162*k*w,16),Point(*m.H2).buffer(158*k*w,16),Polygon([m.T(X(-216),800),m.T(X(292),800),m.T(X(304),1010),m.T(X(-228),1010)]).buffer(0)]).convex_hull; m.sit=z; return g
    def hips(m,w):
        "standing: round behind, flat in front"
        t=m.tw*.86+.14; X=lambda u:(u-40)*w*t+40; z=.84 if m.fem else 1; return Polygon(cat([m.T(X(40+(a-40)*(z if b<960 else 1)),b) for a,b in((-158,800),(212,800),(232,930),(206,1020),(120,1086),(48,1134),(-60,1150),(-156,1128),(-208,1080),(-212,1000),(-172,910))],True,step=3)).buffer(0)
    def leg(m,side,foot,bend=-1,kind='trousers',toe=0,shoe=None,hipo=(0,0),seat=False):
        "foot = ankle target on the page; toe = turn of the foot"
        k=m.k; H=V(m.H1 if side==1 else m.H2,(hipo[0]*k,hipo[1]*k)); A=m.L(foot); K,A=ik(H,A,TH*k*m.tl,SH*k*m.tl,bend); w=m.wd if not m.fem else 1.0; dk=0 if side==1 else .12; P=mix(m.wear.get('leg',m.cl['P']),m.s.ink,dk); sk=mix(m.p['skin'],m.s.ink,dk); a=math.atan2(A[1]-K[1],A[0]-K[0])
        m.shoe(A,toe,a,dk,shoe); st=m.seat() if seat else None; dn=m.T(0,1010); d0=m.T(0,900); tv=(dn[0]-d0[0],dn[1]-d0[1]); lv=(K[0]-H[0],K[1]-H[1]); up_=m.sit==0 and (tv[0]*lv[0]+tv[1]*lv[1])/(math.hypot(*tv)*math.hypot(*lv)+1e-6)>.80; st=m.hips(w) if (seat and up_) else st; join=lambda g:big(unary_union([g,st]).buffer(26*k).buffer(-26*k)) if st is not None else g
        if kind=='bare': g=chain([H,K,A],[122*k*w,82*k*w,44*k*w],bul=12*k); m.fill(join(g) if 0 else g,sk,.14,skip=lambda q:math.hypot(q[0]-A[0],q[1]-A[1])<44*k); m.K,m.A=m.G(K),m.G(A); return m.G(A)
        g=chain([lerp(H,K,.55),K,A],[84*k*w,80*k*w,45*k*w],bul=13*k); m.fill(g,sk,.14,skip=lambda q:math.hypot(q[0]-A[0],q[1]-A[1])<42*k)
        r=dict(trousers=(152,112,94,.87),slim=(142,100,72,.90),wide=(156,122,118,.90),shorts=(156,132,126,None))[kind]; th=math.atan2(K[1]-H[1],K[0]-H[0])
        if kind=='shorts':
            c=lerp(H,K,.84); g=soft(chain([H,lerp(H,K,.4),c],[156*k*w,146*k*w,132*k*w]),10*k); m.fill(soft(join(g),6*k),P,.16); n=rot((0,128*k*w),th); u=lerp(H,K,.76); m.s.ln([m.G(V(u,n)),m.G(V(u,rot((16*k,0),th))),m.G(V(u,(-n[0],-n[1])))],m.lw*.55,j=.2)
        else:
            c=lerp(K,A,r[3]); g=soft(chain([H,K,c],[r[0]*k*w,r[1]*k*w,r[2]*k*w]),12*k); far=m._far if (up_ and seat and side==1) else None; cz=m.T((30-40)*w+40,1146); sk_=(lambda q:far is not None and far.contains(Point(q)) and math.hypot(q[0]-cz[0],q[1]-cz[1])>120*k and q[1]<cz[1]+10*k); m.fill(soft(join(g),4*k),P,.16,**(dict(skip=sk_) if far is not None else {})); m._far=soft(g,4*k).buffer(-3*k) if side==2 else m._far
            v=(K[0]-(H[0]+A[0])/2,K[1]-(H[1]+A[1])/2); d=math.hypot(*v)
            if d>60*k:
                v=(v[0]/d,v[1]/d); t=(-v[1],v[0])
                for o,l in((-20,54),(16,36)): b=V(K,(-v[0]*(r[1]*w-24)*k+t[0]*o*k,-v[1]*(r[1]*w-24)*k+t[1]*o*k)); m.s.ln([m.G(b),m.G(V(b,(v[0]*l*k+t[0]*o*.8*k,v[1]*l*k+t[1]*o*.8*k)))],m.lw*.6,j=.2,taper=.4)
            u=lerp(K,A,r[3]-.07); n=rot((0,(r[2]-2)*k*w),a); m.s.ln([m.G(V(u,n)),m.G(V(u,rot((12*k,0),a))),m.G(V(u,(-n[0],-n[1])))],m.lw*.5,j=.2)
        if st is not None and kind!='bare': # a fold where the leg meets the body
            f=V(H,rot((60*k,-118*k*w),th)) if not up_ else None; f and m.s.ln([m.G(f),m.G(V(f,rot((-52*k,64*k),th)))],m.lw*.6,j=.2,taper=.4); up_ and m.s.ln([m.G(V(H,rot((178*k,128*k*w),th))),m.G(V(H,rot((192*k,70*k*w),th)))],m.lw*.55,j=.2,taper=.4)
        m.K,m.A=m.G(K),m.G(A); return m.G(A)
    def shoe(m,A,toe,shin,dk,kind=None):
        k=m.k; kind=kind or m.wear.get('shoe','sneaker'); s=m.s; c=mix(m.wear.get('oc',m.cl['O']),s.ink,dk); X=mix(m.cl.get('X','#ffffff'),s.ink,dk); z=.9 if m.fem else 1.0; f=lambda P:[V(A,rot(((p[0]*1.13+6)*k*z,p[1]*k*z),toe)) for p in P]; pg=lambda P:Polygon(cat(f(P),True,step=1.5)).buffer(0)
        if kind=='bare': m.fill(pg([(-50,-20),(-58,60),(-40,108),(40,112),(150,112),(204,96),(196,66),(120,40),(52,10),(46,-20)]),mix(m.p['skin'],s.ink,dk),.12,w=m.lw*.9); return
        if kind in('sneaker','boot','dress'):
            top=-40 if kind!='boot' else -110
            up=pg([(-62,top),(-72,40),(-74,92),(40,98),(236,98),(244,70),(214,38),(130,14),(66,-16),(56,top)]) if kind!='dress' else pg([(-54,-18),(-72,40),(-70,92),(40,98),(250,98),(262,82),(232,54),(140,28),(58,-10)])
            sole=pg([(-84,86),(-82,122),(30,126),(236,126),(262,112),(258,86),(120,92)]) if kind!='dress' else pg([(-80,88),(-80,126),(-10,126),(4,106),(120,110),(250,112),(266,92),(120,92)])
            m.fill(sole,X if kind!='dress' else mix(s.ink,c,.25),0,w=m.lw*.85); m.fill(up,c,.14,w=m.lw*.95)
            if kind=='sneaker':
                for i in range(3): m.s.ln([m.G(q) for q in f([(66+i*30,-2+i*13),(92+i*30,26+i*10)])],m.lw*.6,s.cream if False else None,j=.2)
                m.s.ln([m.G(q) for q in f([(168,96),(176,60),(212,42)])],m.lw*.55,j=.2)
            if kind=='dress': m.s.ln([m.G(q) for q in f([(130,96),(150,56),(176,40)])],m.lw*.55,j=.2)
        if kind=='slide':
            m.fill(pg([(-50,-30),(-62,60),(-40,96),(60,100),(176,98),(214,88),(204,62),(120,36),(50,0),(46,-30)]),mix(m.p['skin'],s.ink,dk),.12,w=m.lw*.85); m.fill(pg([(-80,88),(-78,122),(30,126),(220,126),(240,108),(236,92),(100,98)]),X,0,w=m.lw*.85); m.fill(pg([(54,20),(60,98),(168,100),(184,60),(120,30)]),c,.12,w=m.lw*.85)
        if kind=='heel': m.fill(pg([(-60,-10),(-66,40),(-64,60),(10,82),(150,118),(238,118),(228,92),(120,60),(50,6),(40,-14)]),c,.12,w=m.lw*.9); m.s.ln([m.G(q) for q in f([(-52,50),(-46,120)])],m.lw*1.3,j=.2)
    # --- body
    def body(m,style='tee',**o):
        o.setdefault('hem',950); s=m.s; w=m.wd*(m.tw*.86+.14); k=m.k; c=m.wear.get('top',m.cl['T']); lw=m.lw; X=lambda u:(u-22)*w+22; q=lambda U:[(X(slim(a,b,m.fem)),b) for a,b in U]; h=o['hem']
        # neck
        m.fill(m.curve([(-86,-120),(-88,20),(-120,78),(20,150),(170,80),(132,20),(128,-110)]),mix(m.p['skin'],s.ink,.08),.1,skip=lambda z:z[1]>10*k,w=lw*.95)
        B=[(-104,34),(-196,72),(-272,130),(-306,214),(-304,330),(-286,470),(-268,640),(-270,820),(-284,h-6),(-120,h+18),(60,h+24),(250,h+16),(376,h-6),(368,800),(360,640),(362,460),(366,320),(362,210),(332,130),(256,72),(166,34),(120,92),(30,112),(-60,92)]
        if m.fem: B=[(-104,34),(-190,70),(-256,128),(-284,210),(-280,330),(-258,460),(-222,610),(-238,780),(-280,h-10),(-120,h+14),(60,h+20),(250,h+12),(378,h-10),(340,780),(322,610),(348,460),(356,320),(346,206),(316,128),(248,70),(160,34),(118,100),(30,122),(-56,100)]
        g=m.curve(q(B)); m.torso=g; m.fill(g,c,.15,sd=(20,8))
        T=m.T
        if m.wear.get('print'): m.printbody(g,c)
        if style=='tee': m.line(q([(-112,40),(-64,116),(30,140),(124,114),(178,40)]),lw*.7); m.line(q([(-262,h-46),(-80,h-24),(60,h-20),(364,h-46)]),lw*.55); 
        if style in('tee','camp','hoodie','long'): m.line(q([(-236,560),(-176,600),(-140,602)]),lw*.6); m.line(q([(338,700),(286,742),(250,744)]),lw*.6)
        if style=='stripes':
            m.clipto(g); [s.ln([m.G(T(*z)) for z in q([(-340,y+18),(30,y+34),(400,y+18)])],62*k,o.get('c2',s.cream),j=.3,taper=1) for y in range(190,1000,150)]; s.unclip(); m.fill(g,c,0,line=True) if 0 else s.stroke([m.G(z) for z in ring(g)]+[m.G(z) for z in ring(g)[:4]],lw,s.ink,.6); m.line(q([(-112,40),(-64,116),(30,140),(124,114),(178,40)]),lw*.7)
        if style=='camp': # open collar, buttons, a pocket
            m.fill(m.poly(q([(-70,60),(30,330),(128,62),(30,130)])),o.get('in',s.cream),0,line=False); m.line(q([(-60,96),(30,340)]),lw*.6); 
            m.fill(m.curve(q([(-118,28),(-186,120),(-84,196),(30,336),(-26,150),(-74,66)])),mix(c,(1,1,1),.10),.1,w=lw*.85); m.fill(m.curve(q([(178,28),(236,120),(150,196),(30,336),(94,150),(134,66)])),mix(c,(1,1,1),.10),.1,w=lw*.85)
            m.line(q([(32,336),(40,640),(46,h+10)]),lw*.75); [s.ell(*m.G(T(*z)),9*k,9*k,s.cream,lw*.5,n=8) for z in q([(70,440),(76,600),(80,760),(84,900)])]; 
        if style=='shirt':
            m.fill(m.poly(q([(-60,70),(30,260),(120,72),(30,120)])),mix(m.p['skin'],s.ink,.04),0,line=False); [m.fill(m.poly(q(U)),c,.08,w=lw*.85) for U in([(-112,20),(-150,120),(-40,232),(30,214),(-60,70)],[(174,20),(206,120),(104,232),(30,214),(122,70)])]
            m.line(q([(32,222),(40,640),(46,h+10)]),lw*.7); [s.ell(*m.G(T(*z)),8*k,8*k,s.cream,lw*.5,n=8) for z in q([(66,330),(70,480),(74,630),(78,780),(82,910)])]; m.fill(m.poly(q([(170,400),(290,392),(292,520),(232,556),(172,526)])),c,.06,w=lw*.7)
            if o.get('tie'): m.bow(o['tie'],q,loose=o.get('loose'))
        if style=='hoodie':
            m.fill(m.curve(q([(-128,10),(-216,70),(-160,170),(30,236),(214,170),(272,70),(186,8),(130,110),(30,150),(-74,110)])),mix(c,s.ink,.10),.1,w=lw*.9); m.line(q([(-20,210),(-26,330),(-18,390)]),lw*.95,col=s.cream); m.line(q([(78,210),(86,320),(80,400)]),lw*.95,col=s.cream)
            m.fill(m.curve(q([(-120,900),(-90,690),(150,690),(190,900),(40,914)])),mix(c,s.ink,.05),.06,w=lw*.7)
            m.line(q([(-262,h-60),(-80,h-36),(60,h-32),(364,h-60)]),lw*.6)
        if style in('jacket','blazer'):
            tee=o.get('in',s.cream); m.fill(m.curve(q([(-104,34),(-150,300),(-140,h+6),(30,h+24),(210,h+6),(220,300),(166,34),(120,92),(30,118),(-60,92)])),tee,.08,line=False); m.line(q([(-104,40),(-60,108),(30,134),(122,108),(172,40)]),lw*.7)
            if style=='jacket':
                for U in([(-118,20),(-214,60),(-296,112),(-330,190),(-320,330),(-292,480),(-282,h+30),(-120,h+46),(-104,700),(-112,300),(-86,80)],[(182,20),(274,60),(356,112),(388,190),(386,320),(372,470),(382,h+30),(210,h+46),(196,700),(192,300),(150,80)]): m.fill(m.curve(q(U)),c,.15,w=lw)
                for U in([(-120,14),(-180,66),(-196,176),(-108,150),(-70,60)],[(184,14),(236,66),(254,176),(172,150),(134,60)]): m.fill(m.poly(q(U)),mix(c,(1,1,1),.12),.08,w=lw*.85)
                [m.line(q(U),lw*.6) for U in([(-250,720),(-150,736)],[(232,736),(336,720)])]
            else:
                if o.get('tie') is not None: m.fill(m.poly(q([(-60,70),(30,160),(122,72),(30,120)])),mix(m.p['skin'],s.ink,.04),0,line=False); [m.fill(m.poly(q(U)),o.get('collar',s.cream),.05,w=lw*.75) for U in([(-100,24),(-120,104),(-30,190),(30,150),(-60,66)],[(164,24),(182,104),(90,190),(30,150),(122,66)])]; [s.ell(*m.G(T(*z)),7*k,7*k,s.ink,0,n=7,line=False) for z in q([(32,300),(34,420)])]
                for U in([(-118,20),(-214,60),(-296,112),(-330,190),(-320,330),(-290,480),(-290,h+60),(-40,h+72),(38,900),(40,640),(-40,440),(-92,200),(-92,80)],[(182,20),(274,60),(356,112),(388,190),(386,320),(368,470),(392,h+60),(120,h+72),(38,900),(40,640),(110,440),(154,200),(156,80)]): m.fill(m.curve(q(U)),c,.13,w=lw)
                lp=o.get('lapel',mix(c,s.ink,.10)); [m.fill(m.poly(q(U)),lp,.06,w=lw*.8) for U in([(-108,24),(-168,150),(-210,250),(-150,262),(-170,300),(36,640),(-30,420),(-88,190),(-90,90)],[(172,24),(230,150),(270,250),(212,262),(232,300),(42,640),(104,420),(150,190),(154,90)])]
                s.ell(*m.G(T(*q([(52,700)])[0])),10*k,10*k,s.ink,lw*.4,n=8); m.line(q([(-236,760),(-120,748)]),lw*.65); m.line(q([(180,748),(312,760)]),lw*.65)
                if o.get('rose'): a=m.G(T(*q([(-166,330)])[0])); s.ell(a[0],a[1],30*k,28*k,o['rose'],lw*.55,n=9); s.ln([(a[0]-8*k,a[1]),(a[0]+6*k,a[1]-6*k),(a[0]+10*k,a[1]+6*k)],lw*.4,j=.1)
                if o.get('tie'): m.bow(o['tie'],q,loose=o.get('loose'))
        if style=='tank': m.line(q([(-112,40),(-64,150),(30,190),(124,150),(178,40)]),lw*.7)
        return g
    def bow(m,col,q,loose=0):
        k=m.k; s=m.s; T=m.T
        if loose: [m.fill(m.curve(q(U)),col,.08,w=m.lw*.7) for U in([(-58,130),(-86,330),(-40,350),(-8,170)],[(112,130),(128,360),(84,370),(66,170)])]; return
        [m.fill(m.curve(q(U)),col,.08,w=m.lw*.75) for U in([(30,168),(-76,112),(-92,168),(-76,230)],[(30,168),(136,112),(152,168),(136,230)])]; a=m.G(T(*q([(30,170)])[0])); s.ell(a[0],a[1],19*k,24*k,col,m.lw*.7,n=8)
    def printbody(m,g,c):
        s=m.s; w=m.wear['print']; m.clipto(g)
        for i,(u,v) in enumerate(((-210,250),(-120,420),(-226,590),(-110,760),(-215,900),(200,300),(300,440),(180,560),(310,700),(200,850),(-40,560),(330,900))): m.leafy(m.G(m.T(u*m.wd,v)),92*m.k,.5+i*1.9,w[i%len(w)])
        s.unclip(); R=ring(g); P=[m.G(z) for z in R]; s.stroke(P+P[:4],m.lw,s.ink,.6)
    def printlimb(m,a,b,g):
        m.clipto(g); [m.leafy(m.G(V(lerp(a,b,t),(o*m.k,0))),78*m.k,1+t*5,m.wear['print'][i%len(m.wear['print'])]) for i,(t,o) in enumerate(((.25,-50),(.6,40),(.95,-30)))]; m.s.unclip()
    def leafy(m,p,r,a,col):
        for d in(-.9,-.3,.3,.9): e=(p[0]+r*math.cos(a+d),p[1]+r*math.sin(a+d)); m.s.ln([p,((p[0]+e[0])/2+r*.10*math.sin(a+d),(p[1]+e[1])/2-r*.10*math.cos(a+d)),e],r*.26,col,j=.1,taper=.3)
    # --- head
    def head(m,face='Smile',tilt=0,glasses=True,off=(0,0),blink=0):
        pk=repr([(a,m.p[a]) for a in sorted(m.p) if a not in('cl','wear','style','o','sl','lg','tall','wd','fem')]); _HP[pk]=m.p; f=_headfig(pk,face,glasses,m.s.ink,blink); n=m.G(m.T(off[0],off[1])); m.s.put(f.sf,n[0],n[1],m.k*m.hs/SC,*f.u(430,500),rot=(tilt+(-m.lean*0))*m.d,flip=m.d<0)
