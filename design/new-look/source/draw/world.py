from brush import *; from cast import *
PAL=dict(
 vice=dict(night=dict(sky='#2b1248',sky2='#4b1f63',far='#6b2c74',mid='#8f3a77',near='#3a1a55',water='#1d3f6b',waterl='#7fb7c9',ground='#54265c',ground2='#6b3167',lite='#ffd9c0',moon='#fff0d2',wall='#3d1c57',wall2='#4e2568',floor='#5e2a5e',floor2='#703567',wood='#c4623f',wood2='#8f3f3a',soft='#ef6a5a',soft2='#c44a55',cream='#fff1de',acc='#ffb52e',acc2='#ff5f94',leaf='#17877c',leaf2='#0f5f66',glow='#ffb85c',ink='#1a0a2c',cool='#19a596',sheet='#ffd6c4'),
  day=dict(sky='#ffe3cf',sky2='#ffc9ae',far='#f7b2a3',mid='#f0938f',near='#e97f7c',water='#5cc3bd',waterl='#fff6ea',ground='#f6d29c',ground2='#eebd82',lite='#ffffff',moon='#ffc845',wall='#ffe9d8',wall2='#ffd9c2',floor='#f3c39d',floor2='#e9b088',wood='#d9774f',wood2='#b4553c',soft='#f2705c',soft2='#d0524f',cream='#fffaf0',acc='#ffb52e',acc2='#ff5f94',leaf='#1f9d8e',leaf2='#137a75',glow='#ffd98a',ink='#2b1436',cool='#19a596',sheet='#fff0e4')),
 sky=dict(night=dict(sky='#0f1f3f',sky2='#1b3260',far='#1f3a6c',mid='#33588f',near='#16294f',water='#1a3a6b',waterl='#9cc0ea',ground='#7e3230',ground2='#98413a',lite='#dfe9ff',moon='#fff3cf',wall='#1d315c',wall2='#28406f',floor='#5d3440',floor2='#70404a',wood='#c0663f',wood2='#8a4433',soft='#3f6fc4',soft2='#2d5296',cream='#f8f2e2',acc='#ffcb3d',acc2='#e8412f',leaf='#3f8f6a',leaf2='#2b6a55',glow='#ffd267',ink='#0a1226',cool='#4f8fe0',sheet='#cfe0fb'),
  day=dict(sky='#dcebf5',sky2='#c6dff0',far='#a9c6dd',mid='#8fb0cd',near='#d98d6c',water='#7fb2d6',waterl='#ffffff',ground='#c65f4b',ground2='#b04f40',lite='#ffffff',moon='#ffcb3d',wall='#eaf1f6',wall2='#d7e5ef',floor='#e2b796',floor2='#d4a27e',wood='#cc7a4c',wood2='#a65a3a',soft='#4a7dcf',soft2='#3862ad',cream='#fffaf0',acc='#ffcb3d',acc2='#e8412f',leaf='#4f9f74',leaf2='#357a5b',glow='#ffe39a',ink='#14213d',cool='#4f8fe0',sheet='#ffffff')),
 fl=dict(night=dict(sky='#12303a',sky2='#1d4650',far='#2a5a5e',mid='#356b66',near='#1a3b41',water='#1b4a5e',waterl='#a7cfd0',ground='#6a5140',ground2='#7d614b',lite='#f6e7c8',moon='#fff2cc',wall='#1f3f45',wall2='#2a5056',floor='#5c4335',floor2='#6e5241',wood='#a8653a',wood2='#79452b',soft='#9c3347',soft2='#7a2638',cream='#fbf1dc',acc='#e3b04b',acc2='#c9515f',leaf='#5f8f5a',leaf2='#3f6d4a',glow='#ffd27a',ink='#0b1a20',cool='#4aa3a0',sheet='#f3e3c4'),
  day=dict(sky='#eef0e2',sky2='#dce8df',far='#b5cbbd',mid='#9db99f',near='#c9b48a',water='#67aeb3',waterl='#ffffff',ground='#ead7b2',ground2='#dcc398',lite='#ffffff',moon='#f0be55',wall='#f4eedd',wall2='#e8dfc6',floor='#dcc09a',floor2='#cfae84',wood='#b8763f',wood2='#8f5630',soft='#a83a4d',soft2='#872c3e',cream='#fffbf0',acc='#d9a441',acc2='#c9515f',leaf='#6f9f63',leaf2='#4c7a50',glow='#ffe2a0',ink='#1c2b2e',cool='#3f9c99',sheet='#ffffff')))
class St(Pad):
    def __init__(s,th,tm='night',W=390,H=844,S=2,seed=1,boil=0,zoom=1.0,ox=0):
        super().__init__(W,H,S,seed,boil); s.boil=boil; s.c.scale(zoom,zoom); s.c.translate(ox,0); s.X0=-ox; s.zoom=zoom; s.VW=W/zoom; s.VH=H/zoom; s.blink=False; s.th,s.tm=th,tm; s.p=PAL[th][tm]; s.ink=s.p['ink']; s.nt=tm=='night'; s.ro=RO[th]; s.ar=AR[th]; s.figs={}
    def __getattr__(s,k):
        p=s.__dict__.get('p') or {}
        if k in p: return p[k]
        raise AttributeError(k)
    def bg(s,col): s.c.set_source_rgb(*rgb(col)); s.c.paint()
    def man(s,x,y,k,pose,who='ro',flip=False,rot=0,**kw):
        "x,y = where the neck sits; k = size"
        p=who if isinstance(who,dict) else (s.ro if who=='ro' else s.ar)
        if s.blink and not isinstance(who,dict): kw['face']='Calm' if kw.get('face') not in('SmileLol','Explaining') else kw['face']
        f=person(p,pose,ink=s.ink,**kw); s.put(f.sf,x,y,k/SC,*f.u(430,500),rot=rot,flip=flip); return f
    def spot(s,x,y,k,pose,i,flip=False,rot=0):
        "where area number i of a pose lands on the page"
        g=seg(pose); ys,xs=np.where(g['lab']==i) if not isinstance(i,str) else np.where(g['tl']==int(i[1:])); X=(xs.mean()/SC+g['vb'][0]-430)*k*(-1 if flip else 1); Y=(ys.mean()/SC+g['vb'][1]-500)*k; return x+X*math.cos(rot)-Y*math.sin(rot),y+X*math.sin(rot)+Y*math.cos(rot)
    def at(s,x,y,k,ux,uy,flip=False): return x+(ux-430)*k*(-1 if flip else 1),y+(uy-500)*k
    def heads(s,x,y,k,who='ro',flip=False,rot=0,face='Smile',glasses=True):
        p=who if isinstance(who,dict) else (s.ro if who=='ro' else s.ar); C,vb=head(p,face,glasses,s.ink); f=Fig(C,vb); s.put(f.sf,x,y,k/SC,*f.u(430,300),rot=rot,flip=flip)
    def shade(s,x,y,rx,ry=7,a=.35):
        s.c.save(); s.c.translate(x,y); s.c.scale(1,ry/rx); s.c.arc(0,0,rx,0,6.2832); s.c.restore(); s.c.set_source_rgba(*rgb(s.ink),a); s.c.fill()
    def lights(s,y,sag=22,n=None,x0=None,x1=None,col=None):
        x0=s.X0-10 if x0 is None else x0; x1=x1 or s.X0+s.VW+10; n=n or max(9,int((x1-x0)/44)); P=[(x0+(x1-x0)*i/n,y+sag*4*(i/n)*(1-i/n)) for i in range(n+1)]; s.ln(P,1.5,s.lite if s.nt else s.ink)
        for i,(a,b) in enumerate(P[1:-1]): c=(s.acc,s.acc2,s.cream)[i%3] if col is None else col; s.glow(a,b+8,24,c,.5 if s.nt else 0); s.ell(a,b+8,4.6,5.6,c,1.5,n=8)
    def bubble(s,x,y,w,h,col,tail=(0,0)):
        s.shp([(x-w/2,y),(x-w*.38,y-h/2),(x,y-h*.55),(x+w*.38,y-h/2),(x+w/2,y),(x+w*.38,y+h/2),(x,y+h*.53),(x-w*.38,y+h/2)],col,s.w0); s.shp([(x+tail[0]*.35-7,y+h*.42),(x+tail[0],y+h/2+tail[1]),(x+tail[0]*.35+9,y+h*.40)],col,0,line=False,smooth=False); s.ln([(x+tail[0]*.35-8,y+h*.47),(x+tail[0],y+h/2+tail[1]),(x+tail[0]*.35+10,y+h*.45)],s.w0,taper=.8)
    def sofa(s,x0,x1,y,h=92,arms=1):
        s.shp([(x0+20,y),(x0+22,y-h*.78),(x0+52,y-h),((x0+x1)/2,y-h*1.04),(x1-52,y-h),(x1-22,y-h*.78),(x1-20,y),(x1-22,y+80),(x0+22,y+80)],s.soft,s.w0); s.ln([((x0+x1)/2,y-h*.75),((x0+x1)/2,y)],2)
    def sofafront(s,x0,x1,y):
        s.rec(x0+26,y+44,x1-x0-52,54,s.soft,s.w0); s.ln([((x0+x1)/2,y+46),((x0+x1)/2,y+96)],2)
        for f in(0,1):
            X=lambda d:x0+d if not f else x1-d
            s.shp([(X(-8),y+104),(X(-6),y-10),(X(10),y-28),(X(34),y-26),(X(48),y-6),(X(50),y+104)],s.soft2,s.w0)
    def popcorn(s,x,y,k=1):
        for _ in range(16): s.ell(x+s.R.uniform(-17,17)*k,y-36*k+s.R.uniform(-9,5)*k,5.4*k,4.8*k,s.cream if s.R.random()<.6 else s.acc,1.5,n=7)
        s.box([(x-20*k,y-32*k),(x+20*k,y-32*k),(x+14*k,y),(x-14*k,y)],s.cream,s.w0); [s.box([(x+d*k,y-31*k),(x+(d+7)*k,y-31*k),(x+(d*.72+5)*k,y-1),(x+d*.72*k,y-1)],s.acc2,0,line=False) for d in(-17,-3,10)]
    def note(s,x,y,z,col,rot=0,done=0):
        c_,s_=math.cos(rot),math.sin(rot); f=lambda a,b:(x+a*c_-b*s_,y+a*s_+b*c_); s.box([f(-z,-z),f(z,-z),f(z,z),f(-z,z)],col,s.w0*.8)
        for i in range(3): s.ln([f(-z*.65,-z*.45+i*z*.42),f(z*(.6-.25*(i%2)),-z*.45+i*z*.42)],1.7)
        if done: s.ln([f(-z*.5,z*.1),f(-z*.1,z*.55),f(z*.8,-z*.7)],3.2,s.leaf2)
    def pendant(s,x,y,k=1,col=None):
        s.glow(x,y+16*k,130*k,s.glow_c,.5); s.ln([(x,-5),(x+1,y-26*k)],1.9,s.lite if s.nt else s.ink); s.shp([(x-7*k,y-26*k),(x+7*k,y-26*k),(x+30*k,y+2*k),(x-30*k,y+2*k)],col or s.acc,s.w0,smooth=False); s.ell(x,y+3*k,13*k,5*k,s.cream,1.6)
    def zed(s,x,y,z,a=1): s.ln([(x-z,y-z),(x+z,y-z)],2.4,s.lite if s.nt else s.ink,a=a,taper=.8); s.ln([(x+z,y-z),(x-z,y+z)],2.4,s.lite if s.nt else s.ink,a=a,taper=.8); s.ln([(x-z,y+z),(x+z,y+z)],2.4,s.lite if s.nt else s.ink,a=a,taper=.8)
    def heart(s,x,y,z,col=None): s.shp([(x,y-z*.35),(x+z*.55,y-z*.95),(x+z*1.05,y-z*.3),(x+z*.6,y+z*.35),(x,y+z),(x-z*.6,y+z*.35),(x-z*1.05,y-z*.3),(x-z*.55,y-z*.95)],col or s.acc2,s.w0*.8)
    # ---- small things
    def stars(s,n,y1,x0=0,x1=None):
        x1=x1 or s.W
        for _ in range(n):
            x,y=s.R.uniform(x0,x1),s.R.uniform(6,y1); r=s.R.random()
            if r<.25: s.ln([(x-4,y),(x+4,y)],1.4,s.lite,a=.85); s.ln([(x,y-4),(x,y+4)],1.4,s.lite,a=.85)
            else: s.ell(x,y,1.1+r*.7,fill=s.lite,line=False,n=6,j=.2,a=.85)
    def moonset(s,x,y,r):
        if s.nt:
            s.glow(x,y,r*3.4,s.moon,.32); s.ell(x,y,r,fill=s.moon,w=0,line=False); s.ell(x+r*.28,y-r*.1,r*.2,fill=mix(s.moon,s.glow_,.35) if False else mix(s.moon,'#c9a58a',.35),line=False,n=8); s.ell(x-r*.35,y+r*.3,r*.14,fill=mix(s.moon,'#c9a58a',.35),line=False,n=8); s.ell(x-r*.1,y-r*.45,r*.1,fill=mix(s.moon,'#c9a58a',.35),line=False,n=8)
        else:
            s.ell(x,y,r,fill=s.moon,w=2.2)
            for i in range(11): a=i*.571; s.ln([(x+math.cos(a)*r*1.3,y+math.sin(a)*r*1.3),(x+math.cos(a)*r*1.62,y+math.sin(a)*r*1.62)],2.2)
    def palm(s,x,y,h,lean=20,z=1):
        n=9; T=[(x+lean*(i/n)**1.7,y-h*i/n) for i in range(n+1)]; w=h*.045
        s.shp([(a-w*(1-.4*i/n),b) for i,(a,b) in enumerate(T)]+[(a+w*(1-.4*i/n),b) for i,(a,b) in list(enumerate(T))[::-1]],mix(s.wood2,s.near,.25),s.w0*.9,smooth=False)
        for i in range(1,n): a,b=T[i]; s.ln([(a-w*.8,b+2),(a+w*.8,b-1)],1.4)
        tx,ty=T[-1]; L=h*.46
        for q,a in enumerate((-2.75,-.42,-2.25,-.9,-3.2,.08)):
            l=L*(1+.1*math.sin(q*2.3)); ex,ey=tx+math.cos(a)*l,ty+math.sin(a)*l*.62+l*.40; mx,my=tx+math.cos(a)*l*.55,ty+math.sin(a)*l*.72-l*.05; C=cat([(tx,ty),(mx,my),(ex,ey)],step=l/13); up=[]; lo=[]; n2=len(C)
            for i,(x,y) in enumerate(C):
                t=i/(n2-1); w=h*.060*math.sin(math.pi*min(1,t*.92+.10))**.7; up.append((x,y-w*.55)); lo.append((x+(2.2 if i%2 else -1)*h*.006,y+w*(2.1 if i%2 else .75)))
            s.shp(up+lo[::-1],s.leaf if q%2 else s.leaf2,s.w0*.8,smooth=False,j=.4); s.ln(C,1.3)
        for d in(-1,1): s.ell(tx+d*h*.022,ty+h*.03,h*.022,fill=s.wood,w=1.4,n=8)
    def boat(s,x,y,k):
        s.shp([(x-16*k,y-3*k),(x+17*k,y-4*k),(x+11*k,y+5*k),(x-11*k,y+5*k)],s.acc2,s.w0*.8,smooth=False); s.shp([(x-1*k,y-5*k),(x-1*k,y-38*k),(x-15*k,y-8*k)],s.cream,s.w0*.8,smooth=False); s.shp([(x+2*k,y-6*k),(x+2*k,y-34*k),(x+14*k,y-8*k)],s.cream,s.w0*.8,smooth=False)
        if s.nt: s.ell(x-1*k,y-40*k,2.2*k,fill=s.glow_c,line=False,n=6)
    @property
    def glow_c(s): return s.p['glow']
    def lit(s,x,y,w,h,on=.5):
        if s.R.random()<on: s.rec(x,y,w,h,s.glow_c if s.nt else s.cream,0,line=False,j=.5)
        else: s.rec(x,y,w,h,mix(s.near,s.ink,.25) if s.nt else mix(s.mid,s.ink,.2),0,line=False,j=.5)
    def bldg(s,x,y,w,h,col,win=1,lw=None,top=None,on=.45):
        s.rec(x,y-h,w,h+4,col,lw or s.w0*.85)
        if win:
            nx=max(1,int(w/15)); ny=max(1,int(h/20)); gx,gy=w/nx,(h-10)/ny
            for i in range(nx):
                for j in range(ny): s.lit(x+gx*(i+.28),y-h+9+gy*j,gx*.42,min(10,gy*.5),on)
    def tank(s,x,y,k):
        for d in(-10,-3,4,11): s.ln([(x+d*k,y),(x+d*k*.8,y-14*k)],1.8)
        s.rec(x-14*k,y-38*k,28*k,24*k,s.wood,s.w0*.9); s.shp([(x-18*k,y-37*k),(x,y-54*k),(x+18*k,y-37*k)],s.wood2,s.w0*.9,smooth=False)
        for d in(-6,1,8): s.ln([(x+d*k,y-36*k),(x+d*k,y-16*k)],1.1)
    def world(s,hy,gy,mx=300,my=175,mr=30,close=1,ground=True):
        "outdoors: horizon at hy, ground from gy down"
        W=s.VW; X=s.X0; s.bg(s.sky); s.shp([(X-20,hy-95),(X+W*.2,hy-120),(X+W*.45,hy-92),(X+W*.7,hy-112),(X+W+20,hy-90),(X+W+20,hy+20),(X-20,hy+20)],s.sky2,0,line=False)
        if s.nt: s.stars(int(26*W/390),hy-120,X,X+W)
        s.moonset(mx,my,mr)
        for cx,cy,k in((X+W*.24,my+18,1),(X+W*.86,my+62,.8)):
            if s.nt: s.ln([(cx-26*k,cy),(cx,cy-3),(cx+24*k,cy)],2.4,s.lite,a=.35); s.ln([(cx-10*k,cy+7),(cx+32*k,cy+6)],2.0,s.lite,a=.28)
            else: s.shp([(cx-34*k,cy+6),(cx-24*k,cy-8),(cx-6*k,cy-15),(cx+12*k,cy-9),(cx+30*k,cy-4),(cx+36*k,cy+7)],s.cream,s.w0*.8)
        if s.th=='vice':
            x=X-8
            while x<X+W*.62: w=s.R.uniform(18,34); h=s.R.uniform(22,72 if W<600 else 110)*(1-(x-X)/W*.7); s.bldg(x,hy,w,h,s.far if s.R.random()<.5 else s.mid,1,1.6,on=.55); x+=w+s.R.uniform(-2,4)
            s.rec(X-20,hy,W+40,gy-hy+10,s.water,0,line=False); s.ln([(X-10,hy),(X+W*.5,hy-1),(X+W+10,hy+1)],1.8)
            for i in range(int(16*W/390)): x,y=X+s.R.uniform(0,W),hy+6+(gy-hy-14)*s.R.random()**1.2; l=s.R.uniform(8,24); s.ln([(x,y),(x+l*.5,y-1.6),(x+l,y)],1.6,s.waterl,a=.75)
            for i in range(7): y=hy+5+i*(gy-hy)/8; l=14+i*4; s.ln([(mx-l+s.R.uniform(-5,5),y),(mx+l,y)],2.2,s.moon if s.nt else s.waterl,a=.85)
        elif s.th=='sky':
            for col,hh,ww in((s.far,(80,165),(26,44)),(s.mid,(45,112),(30,52))):
                x=X-14
                while x<X+W+10:
                    w=s.R.uniform(*ww); h=s.R.uniform(*hh); s.bldg(x,gy,w,h+gy-hy,col,1,1.6,on=.4 if col!=s.far else .22)
                    if s.R.random()<.22: s.ln([(x+w/2,gy-h-(gy-hy)),(x+w/2+1,gy-h-(gy-hy)-24)],1.8)
                    x+=w+s.R.uniform(-3,3)
            x=X-6
            while x<X+W: w=s.R.uniform(52,84); h=s.R.uniform(16,46); c=s.near if s.nt else s.R.choice((s.near,mix(s.near,s.cream,.4),mix(s.near,s.acc2,.25))); s.bldg(x,gy,w,h+8,c,1,on=.5); (s.R.random()<.5) and s.tank(x+w*.5,gy-h-8,.72); x+=w+2
        else:
            z_=1 if W<600 else 1.5
            s.shp([(X-30,hy+4),(X-20,hy-58*z_),(X+W*.12,hy-78*z_),(X+W*.3,hy-50*z_),(X+W*.42,hy-22*z_),(X+W*.52,hy+4)],s.mid,s.w0*.85); s.shp([(X+W*.38,hy+4),(X+W*.55,hy-28),(X+W*.7,hy-52),(X+W*.86,hy-34),(X+W+30,hy-46),(X+W+30,hy+4)],s.far,s.w0*.85)
            for i in range(int(20*W/390)): x=X+s.R.uniform(-4,W*.38); y=hy-4-s.R.random()*52*z_*(1-abs((x-X)/W-.14)*1.9); w=s.R.uniform(9,15); s.rec(x,y-9,w,10,s.cream if not s.nt else mix(s.sheet,s.mid,.45),1.4); s.shp([(x-2,y-8),(x+w/2,y-15),(x+w+2,y-8)],s.wood,1.3,smooth=False); s.lit(x+w*.35,y-6,3.4,4,.8)
            for i in range(5): x=X+s.R.uniform(0,W*.4); s.shp([(x-4,hy+1),(x,hy-24),(x+4,hy+1)],s.leaf2,1.3)
            s.rec(X-20,hy,W+40,gy-hy+10,s.water,0,line=False); s.ln([(X-10,hy),(X+W*.5,hy-1),(X+W+10,hy+1)],1.8)
            for i in range(int(14*W/390)): x,y=X+s.R.uniform(0,W),hy+6+(gy-hy-14)*s.R.random()**1.2; l=s.R.uniform(8,24); s.ln([(x,y),(x+l*.5,y-1.6),(x+l,y)],1.6,s.waterl,a=.7)
            for i in range(6): y=hy+5+i*(gy-hy)/7; l=13+i*4; s.ln([(mx-l,y),(mx+l,y)],2.2,s.moon if s.nt else s.waterl,a=.85)
            s.boat(X+W*.60,hy+22,.8*close); s.boat(X+W*.9,hy+36,1.05*close)
        if ground: s.ground_(gy)
    def ground_(s,gy):
        W=s.VW; X=s.X0; s.rec(X-20,gy,W+40,s.VH-gy+90,s.ground,0,line=False)
        if s.th=='vice':
            s.shp([(X-20,gy+3),(X+W*.25,gy-4),(X+W*.6,gy+4),(X+W+20,gy-3),(X+W+20,gy+30),(X-20,gy+30)],s.ground,0,line=False); s.ln([(X-10,gy+3),(X+W*.25,gy-4),(X+W*.6,gy+4),(X+W+10,gy-3)],s.w0)
            s.dots(gy+14,s.VH,int(60*W/390),s.ground2)
        elif s.th=='sky':
            s.rec(X-20,gy-5,W+40,13,mix(s.cream,s.ground,.35 if not s.nt else .55),s.w0); R=s.R
            for j in range(int((s.VH-gy)/17)):
                for i in range(int(W/40)+2):
                    if R.random()<.23: x=X+i*40+(j%2)*20-10; y=gy+16+j*17; s.rec(x,y,34,12,s.ground2,1.2,ink=mix(s.ground,s.ink,.45),a=.8)
        else:
            k=0; y=gy
            s.rec(X-20,gy,W+40,s.VH-gy+90,s.ground,0,line=False)
            for i in range(9): s.ln([(X-10,y),(X+W+10,y+s.R.uniform(-1,1))],1.3,mix(s.ground,s.ink,.35)); y+=10+i*9
            for i in range(-30,31): s.ln([(X+W*.6+i*36,gy),(X+W*.6+i*118,s.VH)],1.3,mix(s.ground,s.ink,.35))
    def dots(s,y0,y1,n,col):
        for _ in range(n): x,y=s.X0+s.R.uniform(0,s.VW),s.R.uniform(y0,y1); l=s.R.uniform(3,9); s.ln([(x,y),(x+l,y-1)],1.8,col)
    def rail(s,gy,h=44):
        "the balustrade / wall behind the walker, First Light"
        c=s.cream if not s.nt else mix(s.cream,s.near,.42); X=s.X0; n=int(s.VW/17)+2
        for i in range(n): x=X+i*17-6; s.shp([(x-3,gy-h+9),(x-5.5,gy-h*.45),(x-2.5,gy-6),(x+2.5,gy-6),(x+5.5,gy-h*.45),(x+3,gy-h+9)],c,1.7)
        s.rec(X-20,gy-h,s.VW+40,10,c,s.w0); s.rec(X-20,gy-7,s.VW+40,9,c,s.w0)
    def window(s,x,y,w,h,mullion=1):
        "a window with the theme's view in it"
        q=St(s.th,s.tm,int(w)+2,int(h)+2,s.S,s.R.randint(1,99),s.boil); q.w0=1.6; q.world(h*.66,h*.90 if s.th!='sky' else h*1.02,w*.68,h*.27,max(9,h*.1),.6,ground=s.th!='sky')
        if s.th=='vice': q.palm(w*.16,h*.98,h*.62,w*.06)
        P=[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]; s.clip(P); s.put(q.sf,x,y,1/s.S); s.unclip()
        f=s.cream if not s.nt else mix(s.cream,s.wall,.30); t=7
        for a in((x-t,y-t,w+2*t,t),(x-t,y+h,w+2*t,t),(x-t,y,t,h),(x+w,y,t,h)): s.rec(*a,f,s.w0*.8)
        if mullion: s.rec(x+w/2-2.5,y,5,h,f,s.w0*.7); s.rec(x,y+h*.45-2,w,4.5,f,s.w0*.7)
        s.rec(x-t-6,y+h+t-1,w+2*t+12,7,f,s.w0*.8)
    def room(s,fy,win=None):
        s.bg(s.wall); W=s.VW; X=s.X0
        for i in range(int(26*W/390)): x,y=X+s.R.uniform(0,W),s.R.uniform(20,fy-20); s.ln([(x,y),(x+s.R.uniform(4,10),y+s.R.uniform(-3,3))],1.7,s.wall2)
        s.rec(X-20,fy,W+40,s.VH-fy+90,s.floor,0,line=False); s.rec(X-20,fy-11,W+40,11,s.wall2,s.w0*.8)
        y=fy+26
        for i in range(8): s.ln([(X-10,y),(X+W+10,y+s.R.uniform(-2,2))],1.3,s.floor2); [s.ln([(x,y),(x+s.R.uniform(-2,2),y+22+i*7)],1.3,s.floor2) for x in [X+s.R.uniform(0,W) for _ in range(3)]]; y+=24+i*7
        if win: s.window(*win)
    def plant(s,x,y,k=1,kind=0):
        for i,a in enumerate((-2.5,-2.05,-1.7,-1.35,-1.0,-.6)):
            l=(62+10*math.sin(i*2.1))*k; ex,ey=x+math.cos(a)*l*.72,y-26*k+math.sin(a)*l; nx,ny=-math.sin(a),math.cos(a); w=9*k
            s.shp([(x,y-24*k),((x+ex)/2+nx*w,(y-24*k+ey)/2+ny*w),(ex,ey),((x+ex)/2-nx*w,(y-24*k+ey)/2-ny*w)],s.leaf if i%2 else s.leaf2,s.w0*.85); s.ln([(x,y-26*k),(ex,ey)],1.2)
        s.box([(x-17*k,y-28*k),(x+17*k,y-28*k),(x+12*k,y),(x-12*k,y)],s.wood,s.w0); s.ln([(x-15*k,y-20*k),(x+15*k,y-20*k)],1.4)
    def lamp(s,x,y,k=1,flip=1):
        s.glow(x+34*k*flip,y-54*k,120*k,s.glow_c,.55); s.ell(x,y-3,15*k,5*k,s.acc2,s.w0*.9); s.ln([(x,y-4),(x-12*k*flip,y-40*k),(x+16*k*flip,y-74*k)],3.2*k)
        s.shp([(x+8*k*flip,y-84*k),(x+30*k*flip,y-80*k),(x+44*k*flip,y-54*k),(x+12*k*flip,y-58*k)],s.acc2,s.w0,smooth=False); s.ell(x+28*k*flip,y-55*k,11*k,4*k,s.cream,1.4)
    def mug(s,x,y,k=1,col=None,steam=True):
        s.ell(x+11*k,y-9*k,6*k,6*k,None,2.6*k); s.box([(x-10*k,y-19*k),(x+10*k,y-19*k),(x+8*k,y),(x-8*k,y)],col or s.acc,s.w0)
        if steam:
            for d in(-3,4): s.ln([(x+d*k,y-24*k),(x+(d+4)*k,y-31*k),(x+(d-1)*k,y-38*k),(x+(d+3)*k,y-46*k)],1.8,s.lite if s.nt else s.ink,a=.8)
    def books(s,x,y,n=4,k=1,cols=None):
        cols=cols or (s.acc2,s.cream,s.cool,s.acc)
        for i in range(n): w=(38+6*math.sin(i*2.4))*k; h=8*k; s.rec(x-w/2+3*math.sin(i*1.7)*k,y-h*(i+1),w,h,cols[i%4],s.w0*.8); s.ln([(x-w/2+8*k,y-h*(i+1)+2),(x-w/2+8*k,y-h*i-2)],1.2)
    def desk(s,y,x0=-10,x1=400,th=13,col=None):
        s.rec(x0,y,x1-x0,th,col or s.wood,s.w0)
        for i in range(5): x=s.R.uniform(x0+10,x1-60); s.ln([(x,y+th*.5),(x+s.R.uniform(20,50),y+th*.5+1)],1.2,s.wood2)
    def cap(s,out): cv2.imwrite(out,paper(s.arr(),4))
