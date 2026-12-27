"""The phone's icons in the new look: Ro's face in front of his world; nine moods, three worlds. Layers of 108 dp, 1080 px.
python3 appicons.py -> /home/claude/r3/icons/{background,foreground}-*.png"""
import sys; sys.argv=['x']
from wnow import *
import cast
OUTI='/home/claude/r3/icons/'; FILE=dict(vice='vice',sky='skyline',fl='first-light')
BG=dict(vice=dict(day='#ff9c86',sun='#ffd45e',sea='#35b5a9',night='#34175c'),sky=dict(day='#ffcb3d',sun='#fff1c4',sea='#e8412f',night='#152a55'),fl=dict(day='#8cc2b1',sun='#f3c25a',sea='#2f7f7c',night='#17383c'))
def cv(th,tm='day',seed=11): s=Sc(th,tm,540,540,2,seed); s.w0=5.2; return s
def rgba(s,key=None):
    a=np.ascontiguousarray(s.arr()); return a
def base(th,mood=''):
    night=mood in('movie','diwali','newyear'); s=cv(th,'night' if night else 'day'); b=BG[th]; s.rec(-20,-20,600,600,b['night'] if night else b['day'],0,line=False); L=mix(b['night'],s.lite,.13) if night else None
    if mood=='milestone':
        for i in range(12):
            a=i*PI2/12+.13; s.shp([(270,270),(270+520*math.cos(a),270+520*S_(a)),(270+520*math.cos(a+PI2/24),270+520*S_(a+PI2/24))],b['sun'],0,line=False,smooth=False)
        return s
    if mood=='holi':
        R=random.Random(4); 
        for i,c in enumerate(('#ff5f94','#ffd23f','#2cc4b4','#8a5cf0','#ff8a3d','#5bc85b')):
            for _ in range(3): x,y=R.uniform(70,470),R.uniform(70,470); s.ell(x,y,R.uniform(44,84),R.uniform(40,74),c,0,line=False,j=9)
        return s
    if not night: s.ell(338,214,122,122,b['sun'],s.w0*.8)
    if th=='vice':
        if night: s.ell(352,196,92,92,mix(b['night'],'#ff5f94',.35),0,line=False)
        s.rec(-20,392,600,200,b['sea'] if not night else mix(b['sea'],b['night'],.62),s.w0*.8); [s.ln([(x,y),(x+l,y-1)],4.4,s.waterl if not night else mix(b['night'],s.lite,.35)) for x,y,l in((92,418,46),(392,414,60),(430,436,34))]
        c='#17756f' if not night else '#1c0c36'; s.shp([(118,560),(112,420),(122,280),(136,190),(148,192),(140,290),(136,420),(146,560)],mix(c,'#5a2c1a',.35),s.w0*.7)
        for a,l in((-2.75,96),(-2.2,104),(-1.45,88),(-.75,104),(-.2,92),(.35,66),(2.8,70)): e=(141+l*math.cos(a),190+l*S_(a)+l*.18); m=(141+l*.55*math.cos(a),190+l*.55*S_(a)-14); s.shp([(141,186),(m[0],m[1]-13),e,(m[0]+3,m[1]+15),(141,198)],c,s.w0*.7)
    elif th=='sky':
        c=mix(b['day'],'#d9780f',.42) if not night else mix(b['night'],s.lite,.16); w=mix(b['day'],s.lite,.6) if not night else '#ffd98a'
        for x,y,ww in((70,250,74),(150,178,66),(334,150,72),(408,232,80)):
            s.rec(x,y,ww,400,c,s.w0*.8)
            for r in range(6):
                for q in range(2):
                    if (r*3+q*5+x)%4: s.rec(x+14+q*(ww-42),y+22+r*38,14,18,w,0,line=False)
        s.ln([(371,150),(371,104)],s.w0*.8)
    else:
        c=mix(b['day'],b['sea'],.45) if not night else mix(b['night'],s.lite,.13); c2=mix(b['day'],b['sea'],.8) if not night else mix(b['night'],s.lite,.06)
        s.shp([(-20,360),(70,268),(150,232),(240,300),(330,268),(430,226),(560,330),(560,600),(-20,600)],c,s.w0*.8); s.shp([(-20,420),(100,360),(230,392),(380,350),(560,408),(560,600),(-20,600)],c2,s.w0*.8)
        for x,y in((96,318),(122,302),(420,290),(446,310)): s.rec(x,y,20,17,s.cream if not night else '#ffd98a',s.w0*.45); s.shp([(x-4,y),(x+10,y-13),(x+24,y)],s.soft,s.w0*.45,smooth=False)
    if mood=='movie': s.c.save(); s.shp([(60,40),(600,250),(600,470)],mix(b['night'],'#fff1c4',.5),0,line=False,smooth=False,a=.55); s.c.restore()
    if mood=='newyear':
        for x,y,r,c in((150,170,70,'#ffd23f'),(400,150,84,'#ff5f94'),(436,320,50,'#5fe0d0'),(96,340,46,'#ff8a3d')):
            for i in range(12): a=i*PI2/12; s.ln([(x+r*.35*math.cos(a),y+r*.35*S_(a)),(x+r*math.cos(a),y+r*S_(a))],6.4,c,taper=.6); s.ell(x+r*1.16*math.cos(a),y+r*1.16*S_(a),4.2,4.2,c,0,line=False,n=7)
    if mood=='diwali':
        for i in range(9): x=84+i*46; y=132+26*S_(i/8*math.pi); s.glow(x,y+8,34,'#ffd98a',.6); s.ell(x,y+8,7.5,9,('#ffd23f','#ff8a5c','#8fe0d0')[i%3],0,line=False)
        s.ln([(84+i*46,132+26*S_(i/8*math.pi)) for i in range(9)],3.2,mix(b['night'],s.lite,.4))
    if mood=='birthday':
        R=random.Random(9)
        for i in range(26): x,y=R.uniform(84,456),R.uniform(84,330); a=R.uniform(0,3); s.ln([(x,y),(x+16*math.cos(a),y+16*S_(a))],9,R.choice(('#ff5f94','#ffffff','#2cc4b4','#8a5cf0','#e8412f')),taper=.05)
    return s
def face_layer(th,k=1.1,dx=0,dy=0):
    a=cv2.imread(f'/home/claude/r3b/art/icons/ro-face-{FILE[th]}.png',-1); n=int(720*k); f=cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA); C=np.zeros((1080+400,1080+400,4),np.uint8); x=200+540-int(n*.44)+dx; y=200+186+dy; C[y:y+n,x:x+n]=f[:C.shape[0]-y]; C[y+n-3:, x:x+n]=f[-4]; C[y:, :x+3]=C[y:, x+3:x+4]; return C,(x-200,y-200,n)
def ontop(a,b):
    al=b[...,3:]/255.; o=a.astype(float); oa=al+o[...,3:]/255.*(1-al); rgb_=(b[...,:3]*al+o[...,:3]*(o[...,3:]/255.)*(1-al))/np.maximum(oa,1e-4); return np.dstack([rgb_,oa*255]).clip(0,255).astype(np.uint8)
def props(th,mood,pos):
    x0,y0,n=pos; s=cv(th,'day'); s.c.set_operator(cast.cairo.OPERATOR_CLEAR); s.c.paint(); s.c.set_operator(cast.cairo.OPERATOR_OVER); f=lambda u,v:((x0+u/1024*n)/2,(y0+v/1024*n)/2); hx=60 if th=='fl' else 0
    if mood=='christmas':
        s.shp([f(108,300),f(120,120),f(250,-40),f(480,-120),f(700,-60),f(880,130),f(960,330),f(905,352),f(800,200),f(748+hx,150),f(735+hx,230)],'#e23b3b',s.w0); s.ell(*f(935,372),24*n/1024*1.5,24*n/1024*1.5,'#fffaf2',s.w0)
        s.shp([f(70,330),f(66,250),f(160,205),f(420,150),f(690+hx,140),f(780+hx,170),f(790+hx,240),f(700+hx,268),f(430,282),f(200,345),f(110,375)],'#fffaf2',s.w0)
    if mood=='birthday':
        c=dict(vice='#2cc4b4',sky='#4f8fe0',fl='#a83a4d')[th]; A,B,T=f(225,190),f(615,118),f(338,-215); s.shp([A,T,B],c,s.w0,smooth=False)
        for t in(.28,.55,.8): p=lambda P,Q,t:(P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t); s.ln([p(A,T,t),p(B,T,t)],8,'#ffd45e',taper=.02)
        s.ln([A,((A[0]+B[0])/2,(A[1]+B[1])/2+9),B],s.w0*1.2); s.ell(T[0],T[1],15,15,'#ff5f94',s.w0)
    if mood=='movie':
        q=lambda u,v:(318+u,352+v); [s.ell(*q(u,v),r,r*.92,'#fff6dc',s.w0*.8) for u,v,r in((10,-2,20),(40,-16,21),(70,-14,20),(98,0,19),(28,8,20),(58,2,22),(84,10,19))]
        s.shp([q(-6,12),q(116,12),q(100,150),q(10,150)],'#fffaf2',s.w0,smooth=False); [s.shp([q(-6+122*t,12),q(-6+122*(t+.143),12),q(10+90*(t+.143),150),q(10+90*t,150)],'#e23b3b',0,line=False,smooth=False) for t in(.143,.43,.715)]; s.shp([q(-6,12),q(116,12),q(100,150),q(10,150)],None,s.w0,smooth=False)
    if mood=='diwali':
        q=lambda u,v:(372+u,398+v); s.glow(*q(0,-34),92,'#ffd45e',.75); s.shp([q(-62,-8),q(0,6),q(62,-8),q(40,30),q(0,40),q(-40,30)],'#d9602f',s.w0); s.shp([q(-62,-8),q(0,-18),q(62,-8),q(0,6)],'#ffb347',s.w0*.8); s.shp([q(0,-76),q(17,-36),q(0,-14),q(-17,-36)],'#ffd23f',s.w0*.9); s.shp([q(0,-50),q(8,-31),q(0,-19),q(-8,-31)],'#ff7a3d',0,line=False)
    if mood=='milestone':
        q=lambda u,v:(372+u,386+v); [s.shp([q(d*8,20),q(d*40,20),q(d*50,86),q(d*28,70),q(d*12,88)],'#e8412f',s.w0*.9,smooth=False) for d in(-1,1)]; s.ell(*q(0,0),50,50,'#ffd45e',s.w0); s.ell(*q(0,0),38,38,None,s.w0*.55); P=[]
        for i in range(10): a=-math.pi/2+i*math.pi/5; r=28 if i%2==0 else 12.5; P.append(q(r*math.cos(a),r*S_(a)))
        s.shp(P,'#fffaf2',s.w0*.7,smooth=False)
    if mood=='holi':
        for u,v,rx,ry,c in((250,175,70,34,'#ff5f94'),(560,150,62,30,'#ffd23f'),(400,250,40,20,'#2cc4b4'),(330,640,56,40,'#ff5f94'),(655,520,34,46,'#2cc4b4'),(255,800,46,30,'#ffd23f'),(560,700,38,24,'#8a5cf0')): s.ell(*f(u,v),rx*n/2048*1.6,ry*n/2048*1.6,c,0,line=False,j=5,a=.86)
        R=random.Random(3); [s.ell(*f(R.uniform(150,720),R.uniform(120,850)),R.uniform(3,6),R.uniform(3,6),R.choice(('#ff5f94','#ffd23f','#2cc4b4','#8a5cf0')),0,line=False,n=7) for _ in range(34)]
    if mood=='date': s.heart(276,122,30)
    s.sf.flush(); b=np.frombuffer(bytes(s.sf.get_data()),np.uint8).reshape(s.sf.get_height(),s.sf.get_stride()//4,4).astype(float); al=b[...,3:]/255.; return np.dstack([(b[...,:3]/np.maximum(al,1e-4)).clip(0,255),b[...,3]]).astype(np.uint8)
MOODS=['','date','movie','birthday','milestone','diwali','holi','christmas','newyear']
def crop(C): return C[200:1280,200:1280]
def heads(th):
    C=np.zeros((1080,1080,4),np.uint8); ink={'vice':'#2b1436','sky':'#14213d','fl':'#1c2b2e'}[th]; q=1.04; TOP={'vice':('#ff5f94','#2cc4b4'),'sky':('#ffffff','#3f63c4'),'fl':('#f0b65a','#a83a4d')}[th]
    for who,(d,flip,cx,cy) in enumerate(((cast.AR,True,730,632),(cast.RO,False,350,622))):
        p=d[th]; h,vb=cast.head(p,ink=ink); h=np.asarray(h); h=(h*255 if h.max()<=1.5 else h).clip(0,255).astype(np.uint8)[...,[2,1,0,3]]
        face=np.abs(h[...,:3].astype(int)-np.array(rgb(p['skin']))[::-1]*1.).max(2)<14; face&=h[...,3]>200
        if face.sum()<500: face=np.abs(h[...,:3].astype(int)-np.array(rgb(p['skin']))*1.).max(2)<14
        ys,xs=np.where(face); fx,fy=np.median(xs),np.median(ys); s=cv(th,'day'); s.c.set_operator(cast.cairo.OPERATOR_CLEAR); s.c.paint(); s.c.set_operator(cast.cairo.OPERATOR_OVER); X=cx/2; Y=cy/2; g=-1 if flip else 1
        nx=X-g*16; s.shp([(nx-112,600),(nx-100,Y+82),(nx-48,Y+62),(nx+48,Y+62),(nx+100,Y+82),(nx+112,600)],TOP[who],s.w0); s.shp([(nx-27,Y-10),(nx-28,Y+58),(nx,Y+76),(nx+28,Y+58),(nx+27,Y-10)],p['skin'],s.w0)
        s.sf.flush(); bb=np.frombuffer(bytes(s.sf.get_data()),np.uint8).reshape(s.sf.get_height(),s.sf.get_stride()//4,4).astype(float); al=bb[...,3:]/255.; body=np.dstack([(bb[...,:3]/np.maximum(al,1e-4)).clip(0,255),bb[...,3]]).astype(np.uint8); C=ontop(C,body)
        if flip: h=h[:,::-1]; fx=h.shape[1]-1-fx
        M=np.float32([[q,0,cx-fx*q],[0,q,cy-fy*q]]); al=h[...,3:]/255.; pm=np.dstack([h[...,:3]*al,h[...,3]]).astype(np.float32); w=cv2.warpAffine(pm,M,(1080,1080),flags=cv2.INTER_CUBIC).clip(0,255); wa=w[...,3:]/255.; w=np.dstack([(w[...,:3]/np.maximum(wa,1e-4)).clip(0,255),w[...,3]]).astype(np.uint8); C=ontop(C,w)
    return C
def make(th,mood):
    if mood=='date': fg=heads(th); return ontop(fg,props(th,mood,(0,0,720)))
    k,dx,dy={'christmas':(.97,-26,86),'birthday':(.93,14,138),'movie':(1.02,-70,20),'diwali':(1.02,-66,16),'milestone':(1.02,-66,16)}.get(mood,(1.1,0,0)); C,pos=face_layer(th,k,dx,dy); return ontop(crop(C),props(th,mood,pos))
if __name__=='__main__':
    row=[]
    m=np.zeros((720,720),np.uint8); yy,xx=np.mgrid[:720,:720]; u,v=abs(xx-359.5)/360,abs(yy-359.5)/360; m=((u**4+v**4)**.25<1).astype(np.uint8)*255; m=cv2.GaussianBlur(m,(0,0),1.1)
    for th in W3:
        r=[]
        for o in MOODS:
            bg=np.ascontiguousarray(base(th,o).arr())[...,:3].astype(np.uint8); fg=make(th,o); n=W3[th]+('-'+o if o else ''); cv2.imwrite(OUTI+f'background-{n}.png',bg); cv2.imwrite(OUTI+f'foreground-{n}.png',fg)
            al=fg[...,3:]/255.; c=(bg*(1-al)+fg[...,:3]*al)[180:900,180:900]; c=(c*(m[...,None]/255.)+np.array([236,232,240])*(1-m[...,None]/255.)).astype(np.uint8); r.append(cv2.copyMakeBorder(cv2.resize(c,(200,200),interpolation=cv2.INTER_AREA),12,12,12,12,cv2.BORDER_CONSTANT,value=(236,232,240)))
        row.append(np.hstack(r))
    cv2.imwrite('/home/claude/r3/icons-sheet.png',np.vstack(row))
