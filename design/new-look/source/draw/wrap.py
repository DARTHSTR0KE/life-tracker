# the yearly wrap: six pictures drawn for it (each plays once, start to end)
from mentor import *
from sc3 import scene
import random as _r
FN={'vice':('Sansita Swashed Light',1,1.0),'sky':('Bowlby One',0,.84),'fl':('Bodoni Moda 11pt',0,1.04)}
BN={'vice':('Figtree Light',1,1.0),'sky':('Barlow',1,1.06),'fl':('Jost',1,1.02)}
def txt(s,x,y,t,size,col,out=None,ow=0,al=.5,body=0,rot_=0,a=1):
    "type inside the drawing"
    f,b,k=(BN if body else FN)[s.th]; c=s.c; c.save(); c.select_font_face(f,0,b); c.set_font_size(size*k); e=c.text_extents(t); c.translate(x,y); c.rotate(rot_); c.move_to(-e[2]*al-e[0],0); c.text_path(t)
    if out: c.set_line_join(1); c.set_line_width(ow*2); c.set_source_rgba(*rgb(out),a); c.stroke_preserve()
    c.set_source_rgba(*rgb(col),a); c.fill(); c.restore(); return e[2]
def pop(t,t0,d=.07):
    q=(t-t0)/d
    if q<=0: return 0
    if q<1: return 1.16*ez(q)
    return 1+.16*max(0,1-(q-1)/.7)
def plain(s,y=G): s.cn=30000; s.ground_(y)
DAYS_=[31,28,31,30,31,30,31,31,30,31,30,31]
def lit_days():
    R=_r.Random(27); L=[]; on=1
    for d in range(365):
        on=(R.random()<.86) if on else (R.random()<.40); L.append(on)
    n=sum(L)
    while n!=268:
        i=R.randrange(365)
        if L[i]!=(n<268): L[i]=(n<268); n+=1 if n<268 else -1
    return L
LIT=lit_days()
@scene(6.0,.99)
def wr_lights(s):
    "a house with twelve floors, a window for every day of the year"
    s.bg(s.sky); s.stars(34,330); s.moonset(296,42,17)
    if s.th=='vice': s.rec(-20,330,430,120,s.water,0,line=False); [s.ln([(x,y),(x+l,y)],1.8,s.waterl,a=.6) for x,y,l in((4,346,16),(366,352,18),(2,372,14),(370,380,16))]; s.palm(10,G,214,-14); s.palm(384,G,250,14)
    elif s.th=='sky': [s.bldg(x,G,w,h,c,1,1.5,on=.25) for x,w,h,c in((-14,44,210,s.far),(356,50,250,s.far))]
    else: s.shp([(-20,330),(60,268),(150,300),(240,262),(330,296),(410,266),(410,G),(-20,G)],s.far,s.w0*.8); [s.bldg(x,y,14,14,s.mid,1,1.2,on=.6) for x,y in((6,330),(20,346),(372,318),(364,340))]
    plain(s); X,W,T,H=36,318,112,312; wall={'vice':'#ff8fa8','sky':'#c4553f','fl':'#e8d3a6'}[s.th]; wall=mix(wall,s.sky,.34); dk=mix(wall,s.ink,.30)
    if s.th=='vice': # rounded top, fins, a sign
        s.shp([(X+88,T+4),(X+92,T-26),(X+W/2-20,T-44),(X+W/2+20,T-44),(X+W-92,T-26),(X+W-88,T+4)],mix(wall,s.cream,.18),s.w0); [s.rec(X+W/2+d-4,T-60,8,60,s.cool,s.w0*.8) for d in(-22,0,22)]
    elif s.th=='sky': s.rec(X+70,T-26,W-140,30,mix(wall,s.ink,.12),s.w0); [s.ln([(X+106+d,T-24),(X+106+d*.8,T-40)],2.6,mix(s.cream,s.sky,.3),taper=1) for d in(-9,-3,4,10)]; s.tank(X+106,T-24,.86); s.rec(X+W-120,T-44,22,20,dk,s.w0*.8)
    else: s.shp([(X+8,T+2),(X+30,T-34),(X+W-30,T-34),(X+W-8,T+2)],s.acc,s.w0,smooth=False); [(s.rec(x-9,T-30,18,24,wall,s.w0*.8),s.shp([(x-12,T-30),(x,T-42),(x+12,T-30)],s.acc,s.w0*.8,smooth=False)) for x in(X+70,X+W/2,X+W-70)]
    s.rec(X,T,W,H+16,wall,s.w0); t=s.t; fh=H/12; n=0; P=ez(min(1,t/.62)); up=P*365
    for m in range(12):
        y=T+H-fh*(m+1); s.ln([(X+2,y+fh),(X+W-2,y+fh)],1.2,dk,j=.2)
        for d in range(DAYS_[m]):
            x=X+7+d*9.85; on=LIT[n] and n<up; q=max(0,min(1,(up-n)/14)); c=mix(s.ink,wall,.34)
            if on: c=mix(c,'#ffd66b' if (n*7)%5 else '#fff0b8',.35+.65*q if t<.99 else 1); 
            if on and up-n<10 and t<.62: s.glow(x+3.4,y+13,9,'#ffd66b',.5)
            s.c.set_source_rgb(*rgb(c)); s.c.rectangle(x,y+6.5,6.6,13.5); s.c.fill(); n+=1
    [txt(s,24,T+H-fh*m-8,'JFMAMJJASOND'[m],12,s.lite,s.sky,2.4,body=1,a=.35+.65*max(0,min(1,(up-sum(DAYS_[:m]))/12))) for m in range(12)]
    s.glow(X+W/2,T+H*.5,190,'#ffcf6b',.16*P)
    # the door, and him looking up at it
    s.rec(X+W/2-22,G-34,44,36,dk,s.w0); s.rec(X+W/2-16,G-28,14,30,'#ffd66b',1.6); s.rec(X+W/2+2,G-28,14,30,'#ffd66b',1.6); s.shp([(X+W/2-32,G-34),(X+W/2-26,G-44),(X+W/2+26,G-44),(X+W/2+32,G-34)],s.acc if s.th!='fl' else s.acc2,s.w0*.9,smooth=False)
    s.shade(94,G+35,20,4,.35); stand(s,94,G+34,.035,face='Awe',tilt=-.16,kind='day'); lab(s,138,G+36,.46,p=0,look_=-.35,tongue=0)
def boulder(s,x,y,r,col,seed,q=1,cut=0):
    R=_r.Random(seed); P=[(x+r*q*(1+R.uniform(-.13,.10))*math.cos(a),y+r*q*.84*(1+R.uniform(-.12,.10))*math.sin(a)) for a in [i*PI2/9 for i in range(9)]]; s.cn=22000+seed*50; s.shp(P,col,s.w0,smooth=True); s.clip(cat(P,True)); s.shp([(x-r*1.2*q,y+r*.30*q),(x-r*.2*q,y+r*.52*q),(x+r*.9*q,y+r*.16*q),(x+r*1.3*q,y+r*1.2*q),(x-r*1.3*q,y+r*1.2*q)],mix(col,s.ink,.20),0,line=False); s.unclip(); s.ln([(x-r*.62*q,y-r*.18*q),(x-r*.40*q,y-r*.46*q),(x-r*.1*q,y-r*.58*q)],1.8,mix(col,s.cream,.5)); s.shp(P,None,s.w0)
WHYS=[('Too big',52),('Something came up',41),('I forgot',30),('Not in the mood',25)]
@scene(6.0,.62)
def wr_rocks(s): rocks_(s,WHYS,0)
@scene(6.0,.62)
def wk_rocks(s): rocks_(s,[('',5),('',3),('',2),('',1)])
def rocks_(s,WHYS,back=1):
    "what lay in the way, as stones on the road; the size is how often"
    s.world(262 if s.th=='vice' else 300,404,330,104,24,ground=False); s.rec(-20,404,430,540,s.ground,0,line=False); s.ln([(-10,405),(130,403),(280,406),(400,404)],s.w0)
    s.shp([(-20,470),(-20,424),(410,424),(410,470)],mix(s.ground,s.ink,.10 if not s.nt else .22),0,line=False); [s.ln([(x,447),(x+26,447)],3,mix(s.cream,s.ground,.35),taper=1) for x in range(-6,400,54)]
    t=s.t; C=[mix(c,s.sky if s.nt else s.cream,.12) for c in({'vice':('#8c78b8','#d98a7a','#6fa8a0','#c9a26a'),'sky':('#7d8fb5','#c27460','#6f93c9','#b8a07a'),'fl':('#8b8a72','#a86a5a','#6d8f88','#c0a064')}[s.th])]
    B=[(262,378,66,1,0),(330,402,40,2,1),(196,412,33,3,2),(268,300,30,4,3)]
    s.shade(262,440,112,9,.3)
    for (x,y,r,sd,i),t0 in zip(B,(.10,.22,.33,.44)):
        q=pop(t,t0); 
        if q<=0: continue
        fall=max(0,1-(t-t0)/.05)*60; yy=y-fall if i in(0,3) else y; xx=x+(max(0,1-(t-t0)/.07)*90 if i in(1,2) else 0)*(1 if i==1 else -1)
        boulder(s,xx,yy,r,C[i],sd,1); u=t-t0-.045
        if 0<u<.05: [s.ln([(x+d*r*(1+u*8),y+r*.7),(x+d*r*(1.22+u*8),y+r*.6)],2.4,s.cream,a=1-u/.05) for d in(-1,1)]
    for (x,y,r,sd,i),t0,(w,n) in zip(B,(.10,.22,.33,.44),WHYS):
        a=max(0,min(1,(t-t0-.05)/.05)); c=max(0,min(1,(t-t0-.03)/.12)); v=round(n*ez(c))
        if a>0: txt(s,x,y+r*.24,str(v),r*.86,s.cream,s.ink,2.2,a=a)
    # him, thinking about it
    st=.5-.5*math.cos(2*math.pi*2*t); br=s.osc(2); s.shade(92,G+4,44,6,.3); u=ez(max(0,min(1,(t-.44)/.09)))*(1-back*ez(max(0,min(1,(t-.94)/.055))))
    # both arms hang loose while the stones come; then one hand goes up to his chin
    kw=dict(front2=1,face='Contempt' if .12<t<.46 else 'Cute',lean=.01,tilt=.02+(.03+.04*st)*u)
    x0,y0=112,309; stand(s,84,G+2,.106,A2=(x0+(100-x0)*u+10*math.sin(math.pi*u),y0+(217+1.2*st-y0)*u),h=('relax','fist' if u>.6 else 'relax'),**kw)
@scene(5.3,.10)
def wr_slabs(s):
    "the same stones, cut into steps, and he walks over them"
    p=ST*s.t; off=LP*s.t; street(s,off,LP); C=[mix(c,s.sky if s.nt else s.cream,.12) for c in({'vice':('#8c78b8','#d98a7a','#6fa8a0','#c9a26a'),'sky':('#7d8fb5','#c27460','#6f93c9','#b8a07a'),'fl':('#8b8a72','#a86a5a','#6d8f88','#c0a064')}[s.th])]
    per=LP/8
    for i in range(-1,int(390/per)+3):
        x=i*per-off%per; j=(i+int(off//per))%8; s.cn=26000+j*40; w=per*.80; h=(15,12,17,13,14,12,16,13)[j]; P=[(x+3,G-3),(x+9,G-7),(x+w-8,G-7),(x+w-1,G-2),(x+w,G+h-4),(x+w-6,G+h),(x+7,G+h),(x,G+h-4)]
        s.shade(x+w/2,G+h+2,w*.5,4,.25); s.shp(P,mix(C[j%4],s.ink,.20),s.w0); s.shp([(x+3,G-3),(x+9,G-7),(x+w-8,G-7),(x+w-1,G-2),(x+w-8,G+2),(x+8,G+2)],mix(C[j%4],s.cream,.16),1.4)
    walker(s,180,G-3,K,p=p,face='SmileLol' if .3<s.t<.75 else 'Smile')
@scene(6.0,.80)
def wr_map(s):
    "the walks of a year, laid along the coast"
    s.bg(s.wall); plain(s,G+34); [s.ln([(x,-5),(x+2,G+34)],1.2,mix(s.wall,s.ink,.10),j=.4) for x in range(26,390,58)]
    X,Y,W,H=26,96,338,364; s.shp([(X+5,Y+10),(X+W+7,Y+10),(X+W+7,Y+H+8),(X+5,Y+H+8)],mix(s.wall,s.ink,.30),0,line=False,smooth=False); sea={'vice':'#7fd3cc','sky':'#9cc4ec','fl':'#a9cfc4'}[s.th]; land={'vice':'#ffe3b0','sky':'#ffe7ad','fl':'#efe0b4'}[s.th]
    if s.nt: sea,land=mix(sea,s.sky,.46),mix(land,s.sky,.30)
    s.rec(X,Y,W,H,sea,s.w0); s.clip([(X,Y),(X+W,Y),(X+W,Y+H),(X,Y+H)])
    coast=[(138,60),(132,112),(150,132),(140,158),(158,186),(150,218),(170,246),(164,282),(188,312),(184,344),(212,376),(206,404),(232,436),(238,480)]
    s.shp(cat(coast,step=5)+[(400,480),(400,60)],land,s.w0,smooth=False); [s.ln([(x-30-6*i,y+4),(x-16-6*i,y),(x-2-6*i,y+4)],1.6,mix(sea,s.cream,.6)) for i,(x,y) in enumerate(coast[1:-1:2])]
    for x,y in((286,146),(330,196),(250,222),(326,262),(292,322),(344,372),(300,420)): s.shp([(x-24,y+13),(x-6,y-12),(x+3,y-3),(x+11,y-15),(x+30,y+13)],mix(land,s.ink,.14),1.6,smooth=False)
    s.boat(74,300+2*s.osc(2),.8); s.boat(96,404+2*s.osc(2,.4),.6)
    way=cat([(150,122),(172,140),(174,168),(170,200),(190,232),(190,262),(212,290),(206,330),(234,366),(238,414)],step=2.0); D=[0]; [D.append(D[-1]+math.hypot(b[0]-a[0],b[1]-a[1])) for a,b in zip(way,way[1:])]; u=kp(s.t,(.06,0),(.74,1),(.999,1)); L=u*D[-1]; i=next((j for j,d in enumerate(D) if d>=L),len(D)-1)
    s.ln(way[::3],2.6,mix(land,s.ink,.45),taper=1,j=.2) if 0 else [s.ell(*way[j],1.7,1.7,mix(land,s.ink,.55),0,line=False,n=6) for j in range(0,len(way),6)]
    if i>2: s.ln(way[:i+1:2]+[way[i]],5.0,s.acc if s.th!='sky' else '#e8412f',taper=1,j=.3)
    s.unclip(); s.rec(X,Y,W,H,None,s.w0)
    for (x,y),n,q,al,dx in(((150,122),'Mumbai',0,1,-9),((174,168),'Alibaug',.17,0,14),((212,290),'Ratnagiri',.60,0,14),((238,414),'Goa',.98,0,22)):
        on=u>=q; s.ell(x,y,6.2,6.2,(s.acc2 if on else s.cream),s.w0*.8,n=12); txt(s,x+dx,y+5.5,n,16.5,s.ink if not s.nt else '#1a0f2a',mix(land if al==0 else sea,s.cream,.35),3,al=al,body=1)
    [(s.rec(x-9,y-6,18,12,s.acc2,1.4)) for x,y in((X+16,Y+5),(X+W-16,Y+5))]
    x,y=way[i]; mv=0<u<1; p=8*u*1.0; dr=1 if way[min(i+6,len(way)-1)][0]>=way[max(0,i-6)][0] else -1
    k=.034; s.shade(x,y+2,13,3,.4); walker(s,x-2,y+2,k,p=p,d=1,lean=.05) if mv else stand(s,x,y+2,k,A1=(x-13,y-86) if u>=1 else None,A2=(x+13,y-88) if u>=1 else None,h=('open','open') if u>=1 else ('relax','relax'),ang=(-1.8,-1.35) if u>=1 else (None,None),ab=(-1,1),face='SmileLol' if u>=1 else 'Smile')
BK=[('The Blue Door',.94),('The Long Tide',1.0),('Small Hours',.90),('Salt Road',.97),('Nine Lanterns',1.02),('A Quiet Engine',.92),('The Map Room',1.0),('Half a Mango',.95),('Low Tide',.89),('Letters North',.99),('The Tall Year',.93)]
@scene(6.0,.99)
def wr_books(s):
    "every book he finished slides in under him"
    s.room(404); s.window(26,120,92,110); s.rug(60,340,G+4,s.cool); s.corner() if s.th=='sky' else None; s.lamp(346,404,1.0) if 0 else None
    t=s.t; n=len(BK); h=20.5; f=max(0,min(n,(t-.04)/.62*n)); k0=int(f); fr=ez(min(1,(f-k0)/.75)) if k0<n else 0; c=196; base_=G-2; COL=[s.acc,s.cool,s.acc2,'#5b8fd6','#8fbf7a','#e07a2f',s.acc,'#7a5fb0',s.cool,s.acc2,'#c8364e']; COL=[mix(q,s.sky,.16) if s.nt else q for q in COL]
    s.shade(c,G+3,112,7,.3); jig=0
    up=(k0+fr)*h; top=base_-up; w0=176
    def book(i,yb,dx):
        b,z=BK[i]; w=w0*z; x=c-w/2+(-7,5,-3,8,-6,2,7,-4,5,-7,1)[i]+dx; s.cn=28000+i*60; s.shp([(x,yb-h+1),(x+w-7,yb-h+1),(x+w,yb-h/2),(x+w-7,yb-1),(x,yb-1),(x-5,yb-h/2)] if 0 else [(x,yb-h+1),(x+w,yb-h+1),(x+w,yb-1),(x,yb-1)],COL[i],s.w0*.9,smooth=False); [s.ln([(q,yb-h+3),(q,yb-3)],2,mix(COL[i],s.cream,.55),taper=1) for q in(x+9,x+w-9)]; dark=sum(rgb(COL[i]))>1.75; txt(s,x+w/2,yb-5.6,b,12.8,'#241b2e' if dark else '#fff6e6',body=1)
    # newest at the bottom
    y=base_
    if k0<n and fr>0: book(k0,base_+0,(1-fr)*(230 if k0%2 else -230)); 
    for j in range(k0-1,-1,-1): book(j,base_-(k0-1-j)*h-fr*h,0)
    k=.098; seat_=top+2; br=s.osc(2); L=(t-.70)/.30; bob=3*math.sin(math.pi*fr) if 0<fr<1 else 0
    x,y=atHip(s,c-6,seat_-10+bob,k,lean=-.02,hip=0,tw=.84); bx,by=x+34,y+66
    if L<0: # hands on the pile, holding on
        fig(s,x,y+.8*br,k,kind='home',lean=-.02,tw=.84,sit=1,A1=(c-52,seat_-8),A2=(c+54,seat_-8),F1=(c+42,seat_+66),F2=(c+62,seat_+62),h=('flat','flat'),ang=(.3,.1),front2=1,face='SmileLol' if 0<fr<1 else 'Smile',tilt=.05*math.sin(fr*math.pi))
    else:
        def bk(m): s.shp([(bx-21,by-13),(bx,by-9),(bx+21,by-13),(bx+21,by+13),(bx,by+18),(bx-21,by+13)],s.acc,s.w0*.8,smooth=False); s.shp([(bx-18,by-15),(bx,by-11),(bx+18,by-15),(bx+18,by-10),(bx-18,by-10)],s.cream,1.4,smooth=False)
        fig(s,x,y+.8*br,k,kind='home',lean=-.02,tw=.84,sit=1,A1=(bx-20,by+8),A2=(bx+22,by+8),F1=(c+42,seat_+66),F2=(c+62,seat_+62),h=('fist','fist'),ang=(-.3,-2.6),front2=1,face='Cute',tilt=.10,over=bk)
@scene(6.0,.40)
def wr_hero(s):
    "the poster picture: rays, him, the dog"
    A={'vice':('#ff5f8f','#ff9a4a'),'sky':('#ffc93c','#e8412f'),'fl':('#2b5a52','#d9a441')}[s.th]; a,b=[mix(q,s.sky,.30) if s.nt else q for q in A]; s.bg(a); cx,cy=195,300; t=s.t; n=14
    for i in range(n):
        q=(i+t*1.0)*PI2/n; s.c.move_to(cx,cy); s.c.line_to(cx+900*math.cos(q),cy+900*math.sin(q)); s.c.line_to(cx+900*math.cos(q+PI2/n/2),cy+900*math.sin(q+PI2/n/2)); s.c.close_path(); s.c.set_source_rgb(*rgb(b)); s.c.fill()
    s.ell(cx,cy-34,128,128,mix(s.cream,b,.08),s.w0,n=30); s.ell(cx,cy-34,116,116,None,1.6,ink=mix(b,s.ink,.2),n=30)
    s.shp([(-20,G+2),(80,G-8),(200,G-12),(310,G-8),(410,G+2),(410,900),(-20,900)],mix(s.ground,s.ink,.05),s.w0); br=s.osc(2); s.shade(156,G+3,54,6,.35); s.shade(268,G+6,52,6,.3)
    wn=.5-.5*math.cos(2*math.pi*2*t)
    stand(s,150,G,.118,A1=(120,266),A2=(189,266),h=('fist','fist'),ang=(.7,2.4),ab=(1,-1),front2=1,face='Smile',tilt=-.05+.02*br,lean=-.02,fore={1:1,2:1}); lab(s,268,G+5,1.10,p=0,look_=-.10+.06*br,wag=1.0,tongue=1)
@scene(5.3,.758)
def wr_open(s):
    "he walks past the year, which stands there as big as the trees"
    p=ST*s.t; street(s,LP*s.t,LP); b=2.0*s.osc(1)
    for i,(ch,x) in enumerate(zip('2027',{'vice':(66,146,232,316),'sky':(58,150,243,334),'fl':(60,148,240,328)}[s.th])):
        z={'vice':158,'sky':146,'fl':168}[s.th]; txt(s,x+4,212+2.2*s.osc(1,i*.22)+5,ch,z,s.ink,s.ink,5); txt(s,x,212+2.2*s.osc(1,i*.22),ch,z,{'vice':'#ff6f9c','sky':'#ffc93c','fl':'#e6b85c'}[s.th],s.ink,4.5)
    s.shade(196,G+3,48,6,.3); walker(s,190,G,K,p=p,face='Smile')
STILL.update(wk_rocks=.62,wr_lights=.99,wr_rocks=.62,wr_slabs=.10,wr_map=.80,wr_books=.99,wr_hero=.40)
