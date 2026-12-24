from peep import *; import cairocffi as cairo
from brush import rgb,mix
MAP={ # which area is what: S skin T top J jacket P trousers O shoes X sole D prop C collar W white
'bust/Geek':dict(S=[1,5,6,7,9,13,14,15,16],T=[3,8,11],C=[2,10],D=[4,12],d='T',erase=[12]),
'bust/Device':dict(S=[1,5,8,9,10],T=[2,3,6,7],D=[4],d='T'),
'bust/Explaining':dict(S=[1,6,8+100,9,18,19],T=[],d='T'),
'bust/Coffee':dict(S=[1,7],T=[4,5,8],C=[2,3],D=[6,9],d='T'),
'bust/Gaming':dict(S=[1,4,5,7,9,10],T=[2,6,8],C=[3],d='T',kD=[1,2]),
'bust/Shirt':dict(S=[1,3,4],T=[2],d='T'),'bust/Hoodie':dict(S=[1],T=[2,3],C=[4,5],d='T'),
'bust/ButtonShirt':dict(S=[1],T=[4,5,6],C=[2,3],d='T'),
'bust/ShirtCoat':dict(S=[1],J=[2,3,4,5,10],d='T'),
'bust/Dress':dict(S=[1,3,4],C=[2,5],d='T',kT=[1]),
'bust/StripedShirt':dict(S=[1,10,12,18],d='T'),
'bust/PointingUp':dict(S=[1,2,3,4,5,6,7],d='C',kT=[1]),
'bust/SportyShirt':dict(S=[1,4,5],C=[2,3,6],d='C',kT=[1]),
'bust/BlazerBlackTee':dict(S=[1],J=[2,3,4,5,6,7],d='J',kT=[1]),
'bust/FurJacket':dict(S=[1],T=[5],C=[2,3,4],d='C',kJ=[1,2]),
'bust/Whatever':dict(S=[1,2,3,4,5,6,7],d='S',kT=[1]),
'bust/Paper':dict(S=[1,3,4,5,8],D=[2],d='C',kT=[1]),
'bust/Sweater':dict(S=[1,8,7,14,16,18,19,15,17],d='T',T=[3,9,10,20],C=[2,4,5,6,11,12,13]),
'bust/PoloSweater':dict(S=[1],d='C',kT=[1]),'bust/Thunder':dict(S=[1,2,3],d='C',kT=[1]),
'standing/WalkingWB':dict(S=[1,3,4,7,8],T=[2,5],O=[6,9],X=[10,11],d='P',kP=[3]),
'standing/EasingWB':dict(S=[1,8,9,11,12,24,25],J=[3,4,10],C=[2,6,7,13],T=[5],O=[14,15,16,17,18,19,20,26,27,28,29],X=[21,22,30],d='O',kP=[5,6]),
'standing/BlazerPantsWB':dict(S=[1,10,11,12,13,19,20],J=[2,3,4,5,7,16,17,18],C=[8,9],T=[6],O=[14,15],d='P',kP=[1]),
'standing/RestingWB':dict(S=[1,4,6,7,8,12,13,14],T=[2,3,5,11],O=[9,10],d='P',kP=[2],kX=[3,4]),
'standing/PointingFingerWB':dict(S=[1,3,4,8,9,10,11,12],T=[2],d='P',X=[5,6,7],kP=[6]),
'standing/RoboDanceWB':dict(S=[1,3,5,7,8,11,12,13],T=[2,6],C=[4],O=[9,10],X=[14,15],d='P',kP=[2]),
'standing/PolkaDots':dict(S=[1,9,10,11,12],T=[2,3,4,5,6,7,15],P=[8],X=[13,14,16,17],d='X',kO=[37,38],kC='rest'),
'standing/ShirtPantsWB':dict(S=[1,8,9,10,11],T=[4,5,7,16,17,18],C=[2,3,6],O=[12,13],X=[14,15,19],d='P',kP=[2]),
'sitting/MediumWB':dict(S=[2,3,4,10,13],T=[1],O=[6,8,14],X=[7,9,15],P=[5,11,12],d='S',kP=[3]),
'sitting/CrossedLegs':dict(S=[1,4,5,7,8,10,11],T=[2,3],O=[6,9],d='P',kP=[4],kT=[1]),
'sitting/Bike':dict(S=[1,6,10],J=[2,3,5],T=[4],D=list(range(18,60)),O=[29,30],X=[31],d='D',kP=[6],kD='rest'),
'sitting/HandsBackWB':dict(S=[1,3,4],T=[2],O=[5],d='P',kP=[1]),
'sitting/OneLegUpWB':dict(S=[1,3,4,7,10,11],T=[2,5],O=[6,8,14],X=[9,15,16],d='P',kP=[4]),
'sitting/ClosedLegWB':dict(S=[1,12,13,14],J=[2,3,4,5,8],O=[15,16],X=[17,18],d='T',kP=[3],kS=[2]),
}
LW=5.2
def _fill(rgba,mask,col,a=1.0):
    m=(mask*a)[...,None]; rgba[...,:3]=rgba[...,:3]*(1-m)+np.array(rgb(col),np.float32)*m; rgba[...,3]=np.maximum(rgba[...,3],mask)
def colour(key,cols,ink,edge=True,erase=True):
    "returns float RGBA (straight colour) for one part"
    s=seg(key); L,TL=s['lab'],s['tl']; m=MAP.get(key,{}); out=np.zeros(L.shape+(4,),np.float32); ins=s['inside']
    role={}
    for r in 'STJPOXDCW':
        for i in m.get(r,[]): role[i]=r
    base=np.zeros(L.shape+(3,),np.float32); d=m.get('d','T')
    lut=np.array([rgb(cols.get(role.get(i,d),cols['T'])) for i in range(L.max()+1)],np.float32); base=lut[L]
    out[...,:3]=base; out[...,3]=cv2.GaussianBlur((ins>.3).astype(np.float32),(0,0),.7)
    ink_=s['ink'].copy()
    if erase:
        for i in m.get('erase',[]):
            q=cv2.dilate((L==i).astype(np.uint8),np.ones((3,3)),iterations=13)>0; ink_[q]=0
    big=np.zeros(L.shape,bool)
    for r in 'STJPOXDCW':
        ks=m.get('k'+r,[])
        if ks=='rest': ks=[i for i in range(1,TL.max()+1) if not any(i in (m.get('k'+q) or []) for q in 'STJPOXDCW' if m.get('k'+q)!='rest')]
        for i in ks:
            t=TL==i; big|=t
            out[t,:3]=rgb(cols.get(r,cols['T']))
    if big.any() and edge:
        dd=cv2.distanceTransform(big.astype(np.uint8),cv2.DIST_L2,5); e=np.clip(LW+1-dd,0,1)*big
        out[...,:3]=out[...,:3]*(1-e[...,None])+np.array(rgb(ink),np.float32)*e[...,None]
    thin=np.where(big,0,ink_)[...,None]; out[...,:3]=out[...,:3]*(1-thin)+np.array(rgb(ink),np.float32)*thin; out[...,3]=np.maximum(out[...,3],np.where(big,1,ink_))
    return out
def over(dst,src,x,y):
    h,w=src.shape[:2]; x,y=int(round(x)),int(round(y)); X0,Y0=max(0,x),max(0,y); X1,Y1=min(dst.shape[1],x+w),min(dst.shape[0],y+h)
    if X1<=X0 or Y1<=Y0: return
    a=src[Y0-y:Y1-y,X0-x:X1-x]; b=dst[Y0:Y1,X0:X1]; al=a[...,3:4]; na=al+b[...,3:4]*(1-al); b[...,:3]=(a[...,:3]*al+b[...,:3]*b[...,3:4]*(1-al))/np.maximum(na,1e-4); b[...,3:4]=na
def streaks(rgba,mask,col,n=26,seed=3,ang=-.35):
    "salt and pepper: light hand-drawn strands inside the dark hair"
    ys,xs=np.where(mask); r=np.random.default_rng(seed); lay=np.zeros(mask.shape,np.uint8)
    y0,x0,x1=ys.min(),xs.min(),xs.max()
    for _ in range(n):
        i=r.integers(len(xs)); x,y=xs[i],ys[i]; l=r.uniform(26,64); a=ang+r.uniform(-.25,.25)+(x-(x0+x1)/2)/(x1-x0+1)*.9; P=[(x+l*t*math.cos(a),y+l*t*math.sin(a)+l*.22*(t-.5)**2*4) for t in np.linspace(-.5,.5,9)]
        for k in range(8): cv2.line(lay,tuple(int(v) for v in P[k]),tuple(int(v) for v in P[k+1]),255,int(1+3*math.sin(math.pi*(k+.5)/8)),cv2.LINE_AA)
    er=cv2.erode(mask.astype(np.uint8),np.ones((3,3)),iterations=7); m=cv2.GaussianBlur(lay.astype(np.float32)/255*er,(0,0),.6)[...,None]; rgba[...,:3]=rgba[...,:3]*(1-m)+np.array(rgb(col),np.float32)*m
import math
HBASE=(225,0); OFF={'face':(159,186),'facialHair':(123,338),'accessories':(47,241)}
def head(p,face='Smile',glasses=True,ink='#1a0f2a'):
    "p: hair, skin, hair colour, streak colour, glasses, frame, lens"
    vb=(-300,-420,1500,1700); W,H=int(vb[2]*SC),int(vb[3]*SC); C=np.zeros((H,W,4),np.float32); o=lambda ox,oy:((ox-vb[0])*SC,(oy-vb[1])*SC)
    k='hair/'+p['hair']; hv=VB['hair']; s=seg(k); L,TL=s['lab'],s['tl']; a=np.zeros(L.shape+(4,),np.float32); big=TL>0
    skin=p.get('skinr',None); a[...,:3]=np.array(rgb(p['skin']),np.float32); a[...,3]=cv2.GaussianBlur((s['inside']>.3).astype(np.float32),(0,0),.7)
    for i in p.get('hairr',[]): a[L==i,:3]=rgb(p['hc'])
    ii=s['ink'][...,None]*(~big)[...,None]; a[...,:3]=a[...,:3]*(1-ii)+np.array(rgb(ink),np.float32)*ii; a[...,3]=np.maximum(a[...,3],s['ink'])
    if big.any():
        a[big,:3]=rgb(p['hc']); dd=cv2.distanceTransform(big.astype(np.uint8),cv2.DIST_L2,5); e=(np.clip(LW-dd,0,1)*big)[...,None]; a[...,:3]=a[...,:3]*(1-e)+np.array(rgb(ink),np.float32)*e
    if p.get('st'): streaks(a,big if big.any() else np.isin(L,p.get('hairr',[1])),p['st'],p.get('sn',26))
    over(C,a,*o(HBASE[0]+hv[0]*1-0,hv[1]))
    def part(key,ox,oy,scl=1,cx=0,cy=0,col=ink,lens=None,mn=500):
        v=VB[key.split('/')[0]]; ik,wh=raster(key,v,SC*scl); r=np.zeros(ik.shape+(4,),np.float32); r[...,:3]=rgb(col); r[...,3]=ik; X=HBASE[0]+ox+cx-cx*scl+v[0]*scl; Y=oy+cy-cy*scl+v[1]*scl
        if lens:
            f=nd.binary_fill_holes(ik>.4)&~(ik>.4); lb,n=nd.label(f); q=np.zeros_like(r); q[...,:3]=rgb(lens[0]); z=np.zeros(ik.shape,np.float32)
            for i in range(1,n+1):
                if (lb==i).sum()>mn*scl*scl: z[lb==i]=1
            q[...,3]=cv2.GaussianBlur(cv2.dilate(z,np.ones((3,3)),iterations=2 if mn>100 else 1),(0,0),.6)*lens[1]; over(C,q,*o(X,Y))
        if key[:3]=='acc': xs_=int((p.get('cut',322)-X)*SC); r[:,:max(0,xs_)]=0
        over(C,r,*o(X,Y))
    if p.get('beard') and p.get('st'): # short beard: inked edge and a few grey strands, like the hair
        v=VB['facialHair']; ik,_=raster('facialHair/'+p['beard'],v,SC); m=ik>.5; r=np.zeros(ik.shape+(4,),np.float32); r[...,:3]=rgb(p['hc']); r[...,3]=ik
        dd=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5); ys,xs=np.where(m); xm=xs.min(); yy,xx=np.mgrid[:ik.shape[0],:ik.shape[1]]
        solid=nd.binary_fill_holes(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3)))); do=cv2.distanceTransform(solid.astype(np.uint8),cv2.DIST_L2,5); low=np.clip((yy-ys.min()-.45*(ys.max()-ys.min()))/30,0,1)
        e=(np.clip(LW-.6-do,0,1)*m*low)[...,None]; r[...,:3]=r[...,:3]*(1-e)+np.array(rgb(ink),np.float32)*e
        g=np.random.default_rng(5); lay=np.zeros(ik.shape,np.uint8); yb,xb=np.where(dd>5)
        for _ in range(p.get('bn',15)):
            i=g.integers(len(xb)); x,y=xb[i],yb[i]; l=g.uniform(9,17); a=1.15+g.uniform(-.25,.25)-(x-xm)/(xs.max()-xm+1)*.5
            cv2.line(lay,(int(x-l/2*math.cos(a)),int(y-l/2*math.sin(a))),(int(x+l/2*math.cos(a)),int(y+l/2*math.sin(a))),255,2,cv2.LINE_AA)
        q=(cv2.GaussianBlur(lay.astype(np.float32)/255*(dd>3),(0,0),.6)*.85)[...,None]; r[...,:3]=r[...,:3]*(1-q)+np.array(rgb(p['st']),np.float32)*q
        over(C,r,*o(HBASE[0]+OFF['facialHair'][0]+v[0],OFF['facialHair'][1]+v[1]))
    elif p.get('beard'): part('facialHair/'+p['beard'],*OFF['facialHair'],col=p.get('bc',p['hc']))
    part('face/'+face,*OFF['face'],1.06,180,150,lens=('#fffaf2',1.0),mn=26)
    if glasses and p.get('gl'): part('accessories/'+p['gl'],OFF['accessories'][0]+p.get('gx',0),OFF['accessories'][1]+p.get('gy',0),p.get('gs',1.22),250,70,col=p.get('fr',ink),lens=(p.get('lens','#ffffff'),p.get('la',.35)))
    return C,vb
def person(p,pose,face='Smile',tilt=0,ink='#1a0f2a',headoff=(0,0),cols=None,glasses=True,mirrorhead=False,hs=1.0):
    "whole figure as a cairo surface; origin info for placing"
    cl=dict(S=p['skin'],**p['cl']); cl.update(cols or {}); b=colour(pose,cl,ink); bv=VB[pose.split('/')[0]]
    vb=(min(bv[0],-420),-460,0,0); x1=max(bv[0]+bv[2],1300); y1=bv[1]+bv[3]; W,H=int((x1-vb[0])*SC),int((y1-vb[1])*SC); C=np.zeros((H,W,4),np.float32); over(C,b,(bv[0]-vb[0])*SC,(bv[1]-vb[1])*SC)
    h,hv=head(p,face,glasses,ink); px,py=(430-hv[0])*SC,(500-hv[1])*SC
    if tilt or mirrorhead or hs!=1:
        if mirrorhead: h=h[:,::-1].copy(); px=h.shape[1]-px
        M=cv2.getRotationMatrix2D((px,py),-tilt,hs); pm=h.copy(); pm[...,:3]*=pm[...,3:4]; pm=cv2.warpAffine(pm,M,(h.shape[1],h.shape[0]),flags=cv2.INTER_CUBIC); pm=np.clip(pm,0,1); h=pm; h[...,:3]/=np.maximum(h[...,3:4],1e-3)
    ox=(430+headoff[0]-vb[0])*SC-px; oy=(500+headoff[1]-vb[1])*SC-py; over(C,h,ox,oy)
    return Fig(C,vb)
class Fig:
    def __init__(s,C,vb):
        ys,xs=np.where(C[...,3]>.05); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; C=C[y0:y1,x0:x1]; s.w,s.h=C.shape[1],C.shape[0]; s.u=lambda X,Y:((X-vb[0])*SC-x0,(Y-vb[1])*SC-y0); s.C=C
        P=np.zeros((s.h,s.w,4),np.uint8); P[...,3]=np.clip(C[...,3]*255,0,255); P[...,:3]=np.clip(C[...,2::-1]*C[...,3:4]*255,0,255); s.buf=bytearray(P.tobytes()); s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,s.w,s.h,s.buf,s.w*4)
    def tint(s,t): 
        s.C=s.C.copy(); s.C[...,:3]*=np.array(rgb(t) if isinstance(t,str) else t,np.float32); q=np.zeros((s.h,s.w,4),np.uint8); q[...,3]=np.clip(s.C[...,3]*255,0,255); q[...,:3]=np.clip(s.C[...,2::-1]*s.C[...,3:4]*255,0,255); s.buf=bytearray(q.tobytes()); s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,s.w,s.h,s.buf,s.w*4); return s
SK,HC,GR='#a2643a','#2f2a36','#c9c5d2'; SKA='#f3cbb0'
RO=dict(vice=dict(hair='ShortVolumed',beard='Full',skin=SK,hc=HC,st=GR,gl='GlassClubmaster',fr='#ffb52e',lens='#ffe9a8',la=.45,gs=1.32,gx=-8,gy=6,cl=dict(T='#19a596',J='#19a596',C='#fff3df',P='#f3e7d2',O='#ff7a59',X='#fff3df',D='#fff3df')),
 sky=dict(hair='ShortMessy',beard='Full',skin=SK,hc=HC,st=GR,gl='GlassRoundThick',fr='#e8412f',lens='#ffffff',la=.35,gs=1.34,gx=-8,gy=4,cl=dict(T='#e8412f',J='#2b4a8f',C='#f7f1e3',P='#4a72b8',O='#f7f1e3',X='#ffffff',D='#f7f1e3')),
 fl=dict(hair='Pomp',beard='Full',skin=SK,hc=HC,st=GR,gl='GlassRoundThick',fr='#d9a441',lens='#fff3d0',la=.35,gs=1.34,gx=-8,gy=4,cl=dict(T='#fbf3e2',J='#fbf3e2',C='#e9dcc0',P='#2b2a38',O='#5b2a2e',X='#2b2a38',D='#fbf3e2')))
AR=dict(vice=dict(hair='Long',skin=SKA,hc='#231a2c',gl='GlassButterfly',fr='#ff5f94',lens='#ffd0e0',la=.45,gs=1.22,gx=-14,cut=345,gy=6,cl=dict(T='#ffc23f',J='#ffc23f',C='#fff3df',P='#ffc23f',O='#ff7a59',X='#fff3df',D='#fff3df')),
 sky=dict(hair='BangsFilled',skin=SKA,hc='#231a2c',gl='GlassRoundThick',fr='#e8412f',lens='#ffffff',la=.3,gs=1.12,gx=-14,cut=365,gy=4,cl=dict(T='#f7f1e3',J='#f7f1e3',C='#3f63b0',P='#3f63b0',O='#ffc93c',X='#ffffff',D='#f7f1e3')),
 fl=dict(hair='LongBangs',skin=SKA,hc='#231a2c',gl='GlassAviator',fr='#d9a441',lens='#fff3d0',la=.3,gs=1.15,gx=-18,cut=350,gy=4,cl=dict(T='#a3344b',J='#f6ead2',C='#e9dcc0',P='#f6ead2',O='#d9a441',X='#7a4a1c',D='#f6ead2')))
if __name__=='__main__':
    from brush import Pad
    P=Pad(1500,1180,1); P.c.set_source_rgb(*rgb('#efe6da')); P.c.paint(); P.ink='#1a0f2a'
    for r,(who,n) in enumerate(((RO,'ro'),(AR,'ar'))):
        for i,t in enumerate(('vice','sky','fl')):
            f=person(who[t],'bust/Shirt' if t!='fl' else 'bust/BlazerBlackTee'); P.put(f.sf,20+i*250,20+r*380,.5)
    for i,(t,ps) in enumerate((('vice','standing/WalkingWB'),('sky','standing/EasingWB'),('fl','standing/BlazerPantsWB'))): f=person(RO[t],ps); P.put(f.sf,790+i*230,10,.38)
    for i,(t,ps) in enumerate((('vice','standing/RestingWB'),('sky','standing/PolkaDots'),('fl','standing/ShirtPantsWB'))): f=person(AR[t],ps); P.put(f.sf,790+i*230,590,.38)
    for i,(t,ps) in enumerate((('vice','bust/Geek'),('sky','bust/Gaming'),('fl','bust/Coffee'))): f=person(RO[t],ps); P.put(f.sf,20+i*250,790,.42)
    cv2.imwrite('cast.png',P.arr())
