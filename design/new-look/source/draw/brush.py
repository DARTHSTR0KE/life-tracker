# hand-drawn brush: wobbly ink lines with changing thickness, loose colour underneath
import cairocffi as cairo,math,random,numpy as np,cv2
def rgb(c):
    if isinstance(c,tuple): return c
    c=c.lstrip('#'); c=''.join(x*2 for x in c) if len(c)==3 else c; return tuple(int(c[i:i+2],16)/255 for i in(0,2,4))
def mix(a,b,t): a,b=rgb(a),rgb(b); return tuple(x+(y-x)*t for x,y in zip(a,b))
def cat(P,closed=False,step=3.0,tens=.5):
    if len(P)==2 and not closed: (x0,y0),(x1,y1)=P; n=max(2,int(math.hypot(x1-x0,y1-y0)/step)); return [(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n) for i in range(n+1)]
    Q=[P[-1]]+list(P)+[P[0],P[1]] if closed else [P[0]]+list(P)+[P[-1]]; o=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]; n=max(2,int(math.hypot(c[0]-b[0],c[1]-b[1])/step))
        for k in range(n):
            t=k/n; t2,t3=t*t,t*t*t
            o.append(tuple(tens*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(-a[j]+3*b[j]-3*c[j]+d[j])*t3) for j in(0,1)))
    if not closed: o.append(tuple(P[-1]))
    return o
class Pad:
    def __init__(s,W,H,S=2,seed=1,boil=0):
        s.W,s.H,s.S=W,H,S; s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W*S,H*S); s.c=cairo.Context(s.sf); s.c.scale(S,S); s.R=random.Random(seed); s.J=random.Random(seed*77+boil); s.w0=2.3; s.ink='#1a0f2a'; s.auto=0; s.cn=0; s.sd=seed*77+boil*100003
    def _j(s): s.cn+=1; s.J.seed(s.cn*7919+s.sd)
    def noise(s,n,k=9):
        m=max(3,n//k+3); v=[s.J.uniform(-1,1) for _ in range(m+2)]; o=[]
        for i in range(n): x=i/max(1,n-1)*(m-1); j=int(x); t=x-j; t=t*t*(3-2*t); o.append(v[j]*(1-t)+v[j+1]*t)
        return o
    def wob(s,pts,j=.8,k=12):
        n=len(pts); a,b=s.noise(n,k),s.noise(n,k); return [(x+a[i]*j,y+b[i]*j) for i,(x,y) in enumerate(pts)]
    def path(s,pts,closed=True):
        s.c.new_path(); s.c.move_to(*pts[0]); [s.c.line_to(*p) for p in pts[1:]]; closed and s.c.close_path()
    def fillp(s,pts,col,a=1): s.path(pts); s.c.set_source_rgba(*rgb(col),a); s.c.fill()
    def stroke(s,pts,w,col,taper=.35,a=1,vary=.35,closed=False):
        n=len(pts)
        if n<3: return
        nz=s.noise(n,14); L,Rr=[],[]
        for i in range(n):
            p,q=pts[max(0,i-1)],pts[min(n-1,i+1)]
            if closed: p,q=pts[i-1],pts[(i+1)%n]
            dx,dy=q[0]-p[0],q[1]-p[1]; d=math.hypot(dx,dy) or 1; t=i/(n-1); e=1 if closed else min(1,taper+(1-taper)*min(t,1-t)*n*3/ (16+w*3))
            h=w*.5*(1+vary*nz[i])*e; L.append((pts[i][0]-dy/d*h,pts[i][1]+dx/d*h)); Rr.append((pts[i][0]+dy/d*h,pts[i][1]-dx/d*h))
        s.c.set_source_rgba(*rgb(col),a)
        if closed:
            s.c.new_path(); s.c.move_to(*L[0]); [s.c.line_to(*p) for p in L[1:]]; s.c.close_path(); s.c.move_to(*Rr[-1]); [s.c.line_to(*p) for p in Rr[-2::-1]]; s.c.close_path(); s.c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); s.c.fill(); s.c.set_fill_rule(cairo.FILL_RULE_WINDING)
        else: s.path(L+Rr[::-1]); s.c.fill()
    def tone(s,p,col):
        "soft shadow on the lower right and a little light on the upper left of any filled shape"
        xs=[q[0] for q in p]; ys=[q[1] for q in p]; w,h=max(xs)-min(xs),max(ys)-min(ys)
        if min(w,h)<7: return
        d=min(9,min(w,h)*.13); c=s.c
        for sx,sy,k,a in((-1,-1,mix(col,s.ink,.75),.17),(1,1,mix(col,(1,1,1),.8),.13)):
            c.save(); s.path(p); c.clip(); c.new_path(); c.rectangle(min(xs)-40,min(ys)-40,w+80,h+80); q=[(x+sx*d,y+sy*d*.8) for x,y in p]; c.move_to(*q[0]); [c.line_to(*z) for z in q[1:]]; c.close_path(); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.set_source_rgba(*rgb(k),a); c.fill(); c.set_fill_rule(cairo.FILL_RULE_WINDING); c.restore()
    # --- public: line, curve shape, straight shape, circle
    def ln(s,P,w=None,col=None,j=.7,a=1,taper=.35,over=0):
        s._j(); p=cat(P)
        s.stroke(s.wob(p,j),w or s.w0,col or s.ink,taper,a)
    def shp(s,P,fill=None,w=None,ink=None,j=.8,a=1,smooth=True,off=0,line=True):
        s._j(); p=s.wob(cat(P,True) if smooth else [q for i in range(len(P)) for q in cat([P[i],P[(i+1)%len(P)]])[:-1]],j)
        if fill: s.fillp([(x+off,y+off*.7) for x,y in p],fill,a); (s.auto and line and a==1) and s.tone(p,fill)
        if line and w!=0: s.stroke(p+p[:3],w or s.w0,ink or s.ink,.5)
        return p
    def box(s,P,fill=None,w=None,ink=None,j=.6,a=1,over=1.5,line=True):
        "corners kept, every side its own stroke"; s._j()
        if fill:
            p=s.wob([q for i in range(len(P)) for q in cat([P[i],P[(i+1)%len(P)]])[:-1]],j*.6); s.fillp(p,fill,a); (s.auto and line and a==1) and s.tone(p,fill)
        if line and w!=0:
            for i in range(len(P)):
                (x0,y0),(x1,y1)=P[i],P[(i+1)%len(P)]; d=math.hypot(x1-x0,y1-y0) or 1; ux,uy=(x1-x0)/d*over,(y1-y0)/d*over; s.stroke(s.wob(cat([(x0-ux,y0-uy),(x1+ux,y1+uy)]),j,22),w or s.w0,ink or s.ink,.6)
    def rec(s,x,y,w,h,fill=None,lw=None,ink=None,r=0,**k):
        if r: 
            P=[]
            for cx,cy,a0 in((x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)):
                for q in range(0,91,18): P.append((cx+r*math.cos(math.radians(a0+q)),cy+r*math.sin(math.radians(a0+q))))
            return s.shp(P,fill,lw,ink,smooth=False,**k)
        return s.box([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],fill,lw,ink,**k)
    def ell(s,cx,cy,rx,ry=None,fill=None,w=None,ink=None,rot=0,j=.7,a=1,line=True,n=14):
        ry=ry or rx; c_,s_=math.cos(rot),math.sin(rot); P=[]
        for i in range(n): t=i/n*6.2832-1.2; x,y=rx*math.cos(t),ry*math.sin(t); P.append((cx+x*c_-y*s_,cy+x*s_+y*c_))
        return s.shp(P,fill,w,ink,j=j,a=a,line=line)
    def glow(s,x,y,r,col,a=.5,ry=None):
        s.c.save(); s.c.translate(x,y); s.c.scale(1,(ry or r)/r); g=cairo.RadialGradient(0,0,0,0,0,r); c=rgb(col)
        for t in(0,.25,.5,.75,1): g.add_color_stop_rgba(t,*c,a*(1-t)**2)
        s.c.set_source(g); s.c.arc(0,0,r,0,6.2832); s.c.fill(); s.c.restore()
    def clip(s,P): s.c.save(); s.path(P); s.c.clip()
    def unclip(s): s.c.restore()
    def hatch(s,x0,y0,x1,y1,n,w=1.3,col=None,dx=10,a=1):
        for i in range(n):
            t=(i+.5)/n; X=x0+(x1-x0)*t; Y=y0+(y1-y0)*t; s.ln([(X-dx/2,Y+s.R.uniform(-1,1)),(X+dx/2,Y-dx*.35+s.R.uniform(-1,1))],w,col,a=a)
    def put(s,surf,x,y,sc,ax=0,ay=0,rot=0,flip=False,a=1):
        "paste a drawn person: (ax,ay) in its own pixels lands on (x,y)"
        s.c.save(); s.c.translate(x,y); s.c.rotate(rot); s.c.scale(-sc if flip else sc,sc); s.c.translate(-ax,-ay); s.c.set_source_surface(surf,0,0); s.c.get_source().set_filter(cairo.FILTER_BEST); s.c.paint_with_alpha(a); s.c.restore()
    def arr(s):
        s.sf.flush(); return np.frombuffer(s.sf.get_data(),np.uint8).reshape(s.H*s.S,s.sf.get_stride()//4,4)[:,:s.W*s.S,:3].copy()
_g=None
def paper(im,amt=6,seed=4):
    "a little paper grain so flat colour feels painted"
    global _g
    h,w=im.shape[:2]
    if _g is None or _g.shape[:2]!=(h,w):
        r=np.random.default_rng(seed); n=r.normal(0,1,(h,w)).astype(np.float32); f=cv2.GaussianBlur(n,(0,0),1.1); m=cv2.resize(r.normal(0,1,(h//24+1,w//24+1)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); _g=(f/f.std()*.8+m/m.std()*.45)[...,None]
    return np.clip(im.astype(np.float32)+_g*amt,0,255).astype(np.uint8)
