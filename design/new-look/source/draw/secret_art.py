"""The little drawings of the secrets, for art/ui/ (docs/DESIGN.md "The little secrets").
python3 secret_art.py <folder>   writes secret-*.webp, three pixels for one of the page"""
from sprites import *
import sys
def out(name,th,W,H,fn,flip=False,day=False):
    s=Sc(th,'night',W,H,3,5,t=.12); s.w0=2.4
    if day: s.nt=False
    fn(s); s.sf.flush(); a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(H*3,s.sf.get_stride()//4,4)[:,:W*3].astype(np.float32)
    al=np.maximum(a[...,3:],1); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); a=a.astype(np.uint8); ys,xs=np.where(a[...,3]>8); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    if flip: a=a[::-1]
    cv2.imwrite(f'{sys.argv[1]}/secret-{name}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,88]); print(name,a.shape[1]//3,a.shape[0]//3)
def gator(s,hat):
    "a new hat every week: bowler, top hat, cap, party hat, crown"
    k=1.4; x,y=88,66; f=lambda a,b:(x+a*k,y+b*k); o=s.shp
    def shp(p,*a,**q):
        if p[0] in(f(18,-24),f(22,-24)): return
        return o(p,*a,**q)
    s.shp=shp; s.gator(x,y,k); s.shp=o; w=s.w0
    if hat==0: o([f(18,-24),f(40,-24),f(41,-21),f(17,-21)],s.acc2,w*.7,smooth=False); o([f(22,-24),f(24,-34),f(34,-34),f(36,-24)],s.acc2,w*.7)
    if hat==1: o([f(17,-24),f(41,-24),f(42,-21),f(16,-21)],s.ink,w*.7,smooth=False); o([f(21,-24),f(20,-42),f(38,-42),f(37,-24)],'#4a3a78',w*.7,smooth=False); o([f(21,-27),f(37,-27),f(37,-24),f(21,-24)],s.acc,w*.5,smooth=False)
    if hat==2: o([f(20,-23),f(22,-32),f(30,-35),f(37,-31),f(38,-23)],s.cool,w*.7); o([f(36,-26),f(50,-24),f(50,-21),f(36,-22)],s.cool,w*.7)
    if hat==3: o([f(20,-23),f(29,-46),f(38,-23)],s.acc,w*.7,smooth=False); s.ell(*f(29,-46),3.6*k,3.6*k,s.acc2,w*.5); [s.ell(*f(a,b),1.7*k,1.7*k,s.acc2,0,line=False,n=7) for a,b in((26,-28),(32,-27),(29,-35))]
    if hat==4: o([f(19,-23),f(18,-36),f(24,-30),f(29,-39),f(34,-30),f(40,-36),f(39,-23)],s.acc,w*.7,smooth=False); [s.ell(*f(a,-26.5),1.5*k,1.5*k,s.acc2,.6,n=7) for a in(24,29,34)]
def hang(s): fig(s,110,120,.112,kind='day',lean=-.42,tw=.8,A1=(48,44),A2=(196,60),F1=(76,316),F2=(40,270),h=('relax','relax'),ab=(-1,1),lb=(-1,-1),toe=(.6,.7),face='SmileLol',tilt=-.05)
def two():
    "Skyline, a date day: the two of them, he in red and she in yellow"
    P=[]
    for q in(.27,.33):
        s=Sc('sky','night',300,260,3,5,t=.12); s.w0=2.4; swinghero(s,q); s.sf.flush(); a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(780,s.sf.get_stride()//4,4)[:,:900].astype(np.float32)
        al=np.maximum(a[...,3:],1); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); ys,xs=np.where(a[...,3]>8); P.append(a[ys.min():ys.max()+1,xs.min():xs.max()+1])
    b=P[1]; red=(b[...,2]>150)&(b[...,1]<95)&(b[...,0]<90); b[red,:3]=(76,180,232)
    w=P[0].shape[1]+P[1].shape[1]-40; h=max(x.shape[0] for x in P)+36; o=np.zeros((h,w,4),np.float32)
    for x,X,Y in((P[1],w-P[1].shape[1],36),(P[0],0,0)):
        r=o[Y:Y+x.shape[0],X:X+x.shape[1]]; k=x[...,3:]/255; r[...,:3]=x[...,:3]*k+r[...,:3]*(1-k); r[...,3:]=np.maximum(r[...,3:],x[...,3:])
    cv2.imwrite(f'{sys.argv[1]}/secret-two.webp',o.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88]); print('two',w//3,h//3)
if __name__=='__main__':
    for h in range(5): out(f'gator-{h}','vice',190,110,lambda s,h=h:gator(s,h))
    out('tower','vice',90,190,lambda s:s.tower(45,180,140),day=True); out('ufo','vice',120,110,lambda s:s.ufo(60,24,1.3)); out('jet','vice',160,80,lambda s:s.jetski(84,52,1.4))
    out('hang','sky',260,340,hang,flip=True); two()
    out('polas','sky',150,130,lambda s:s.nodwall(75,58,1.6),day=True)
    out('pizza','sky',120,80,lambda s:(s.box([(10,70),(90,70),(96,52),(6,52)],s.cream,s.w0),s.box([(10,52),(26,14),(108,22),(90,52)],s.cream,s.w0),s.shp([(24,51),(38,34),(62,34),(74,51)],s.acc,s.w0*.8),[s.ell(x,44,3,2.6,s.acc2,.7,n=7) for x in(42,54,62)]))
    out('case','fl',110,90,lambda s:s.briefcase(55,78,1.7,glow=0),day=True); out('coupe','fl',220,90,lambda s:s.coupe(100,70,1.1),day=True); out('lasers','fl',170,110,lambda s:s.lasers([((6,10),(164,60)),((6,80),(164,20)),((6,100),(164,92))]))
