# three mentors, one per world. All ours: Dom Costa (the back room of his club), Doc Ila (robots she built), Colonel Rane (keeps time)
from sc3 import *
from pairs import *
NAMES=dict(vice='Dom Costa',sky='Doc Ila',fl='Colonel Rane')
ME=dict(vice=dict(hair='Short',skin='#c98d60',hc='#aaa4ae',cm=177,wd=1.06,cl=dict(T='#d9573f',J='#d9573f',C='#ffe3d3',P='#efe2c8',O='#8a4a2a',X='#fff3df',D='#fff3df')),
 sky=dict(hair='Bun',skin='#8f5a38',hc='#f1edf0',fem=1,cm=161,wd=1.10,cl=dict(T='#f0a63a',J='#f0a63a',C='#f7f1e3',P='#2f3a5c',O='#f7f1e3',X='#d8483c',D='#f7f1e3')),
 fl=dict(hair='Short',skin='#a9683f',hc='#f1ece2',cm=185,wd=1.02,cl=dict(T='#2f5a4b',J='#2f5a4b',C='#f2e6cc',P='#b59a68',O='#33201c',X='#1a1418',D='#f2e6cc')))
WEAR=dict(vice=(dict(top='#d9573f',sl='#d9573f',cuff='#ffe3d3',shoe='dress'),'blazer',{'in':'#ffe3d3','tie':'','collar':'#ffe3d3','rose':'#fff3df','lapel':'#b9432f'},'long','trousers'),sky=(dict(top='#f0a63a',sl='#f0a63a',cuff='#c9812a',shoe='sneaker'),'jacket',{'in':'#f2ead8'},'long','trousers'),fl=(dict(top='#2f5a4b',sl='#2f5a4b',cuff='#234539',shoe='dress'),'tee',{},'long','trousers'))
def hd(m,tilt=0):
    "a place on the head, following its tilt"
    n=m.G(m.T(0,0)); return lambda u,v:(lambda q:(n[0]+q[0]*m.d,n[1]+q[1]))(rot((u*m.k*m.hs,v*m.k*m.hs),tilt))
def mouth(s,m,t,talk,x=112,y=-112,w=1.0,smile=1):
    lw=m.lw
    if talk>.25: g=talk*20; s.shp([t(x-26*w,y-6),t(x+4*w,y-12),t(x+34*w,y-5),t(x+24*w,y+12+g),t(x-14*w,y+12+g)],'#5a2430',lw*.75); s.ln([t(x-16*w,y-3),t(x+24*w,y-2)],lw*.8,'#fff6ea',taper=1)
    elif smile: s.ln([t(x-28*w,y-8),t(x-10*w,y+8),t(x+14*w,y+10),t(x+36*w,y-8)],lw*1.05)
    else: s.ln([t(x-22*w,y),t(x+30*w,y-1)],lw*1.05)
def nose(s,m,t): s.ln([t(118,-198),t(134,-172),t(140,-154),t(124,-140),t(102,-146)],m.lw*1.05)
def eyebrow(s,m,t,col,brow,arch=1.0,lift=0):
    b=-16*brow; A=lambda q:q*arch; s.shp([t(4,-224+b),t(10,-250+b),t(44,-262-A(14)+b),t(86,-258-A(10)+b),t(112,-240+b),t(108,-224+b),t(76,-232-A(6)+b),t(40,-234-A(6)+b)],col,m.lw*.8); b-=lift; s.shp([t(142,-236+b),t(148,-258+b),t(178,-266-A(10)+b),t(204,-262-A(6)+b),t(222,-240+b),t(212,-228+b),t(184,-240-A(4)+b)],col,m.lw*.8)
def brows(s,m,t,col,brow,z=1.0): eyebrow(s,m,t,col,brow)
def dom(s,m,tilt,talk=0,brow=0):
    "a panama hat, a thin moustache, a smile on one side"
    t=hd(m,tilt); w=m.lw; W='#aaa4ae'; nose(s,m,t)
    if talk>.25: mouth(s,m,t,talk,126,-84,.95)
    else: s.ln([t(84,-92),t(104,-78),t(136,-76),t(170,-94),t(182,-112)],w*1.05); s.ln([t(180,-120),t(190,-104)],w*.6)
    s.shp([t(138,-126),t(108,-130),t(76,-112),t(66,-98),t(92,-104),t(124,-110),t(140,-112)],W,w*.75); s.shp([t(142,-126),t(170,-132),t(200,-116),t(212,-102),t(186,-108),t(158,-112),t(142,-112)],W,w*.75)
    eyebrow(s,m,t,W,brow,1.0,lift=14)
    c='#fbf0d6'; q=mix(c,s.ink,.28); s.shp([t(-128,-352),t(-146,-470),t(-104,-556),t(-30,-572),t(40,-540),t(112,-574),t(180,-552),t(208,-470),t(208,-360),t(40,-378)],c,w); s.ln([t(40,-540),t(28,-500),t(34,-462)],w*.7,q); s.ln([t(-96,-520),t(-104,-440)],w*.5,q); s.ln([t(166,-520),t(176,-450)],w*.5,q)
    s.shp([t(-136,-360),t(-142,-424),t(30,-444),t(210,-430),t(212,-362),t(40,-380)],'#4a2a5e',w*.9); s.shp([t(-300,-300),t(-282,-346),t(-160,-376),t(30,-394),t(220,-384),t(332,-352),t(356,-312),t(312,-296),t(210,-332),t(30,-346),t(-150,-318),t(-250,-286)],c,w); s.ln([t(-250,-316),t(-140,-346),t(30,-368),t(210,-358),t(310,-326)],w*.5,q)
def scarf(s,m):
    q=lambda a,b:m.G(m.T(a,b)); c=s.acc2; s.shp([q(-122,40),q(-60,18),q(30,62),q(140,18),q(186,44),q(140,126),q(40,166),q(-70,128)],c,m.lw*.9); s.shp([q(20,140),q(-14,250),q(28,300),q(56,214),q(92,284),q(104,236),q(64,146)],c,m.lw*.85); s.ln([q(-70,70),q(24,112),q(120,72)],m.lw*.55)
def ila(s,m,tilt,talk=0,brow=0):
    "big goggles pushed up into her white hair, two pencils lost in the bun"
    t=hd(m,tilt); w=m.lw
    for an,r0,r1,c in((-2.45,92,205,s.acc2),(.62,96,168,s.acc2),(-1.02,96,196,'#8fd0e6')):
        P=lambda r:t(-164+r*math.cos(an),-428+r*S_(an)); s.ln([P(r0),P(r1)],m.k*30+w*1.5,s.ink,taper=1,j=.2); s.ln([P(r0),P(r1)],m.k*30,c,taper=1,j=.2); s.ln([P(r1),P(r1+20)],m.k*24+w,s.ink,taper=1,j=.1); s.ln([P(r1),P(r1+18)],m.k*22,'#f4dcb0',taper=1,j=.1)
    nose(s,m,t); mouth(s,m,t,talk,122,-104,1.05); brows(s,m,t,'#efeaee',brow*.8)
    s.shp([t(-162,-318),t(-154,-362),t(30,-408),t(214,-390),t(226,-350),t(30,-362)],'#2a3558',w*.9); [(s.ell(*t(a,b),r*m.k,r*m.k,'#ffcb3d',w*.95,n=16),s.ell(*t(a,b),(r-17)*m.k,(r-17)*m.k,'#8fd0e6',w*.75,n=14),s.ln([t(a-24,b+8),t(a+4,b-24)],w*.95,'#ffffff'),s.ln([t(a-6,b+16),t(a+14,b-6)],w*.6,'#ffffff')) for a,b,r in((62,-398,66),(188,-388,56))]
def tools(s,m):
    "a pocket full of tools"
    w=m.wd*(m.tw*.86+.14); q=lambda a,b:m.G(m.T((rig.slim(a,b,m.fem)-22)*w+22,b)); lw=m.lw
    for a,b,c in((248,-30,s.acc2),(286,-54,'#8fd0e6'),(322,-26,'#fff0b8')): s.ln([q(a,430),q(a,330+b)],m.k*24+lw*1.4,s.ink,taper=1,j=.2); s.ln([q(a,430),q(a,330+b)],m.k*24,c,taper=1,j=.2)
    s.shp([q(214,392),q(352,384),q(350,520),q(284,552),q(218,528)],mix('#f0a63a',(1,1,1),.16),lw*.8,smooth=False); s.ln([q(216,420),q(350,412)],lw*.55)
def rane(s,m,tilt,talk=0,brow=0):
    "clipped white hair, a trimmed moustache, eyebrows that have seen drills"
    t=hd(m,tilt); w=m.lw; W='#f4efe4'; nose(s,m,t); mouth(s,m,t,talk,132,-74,.72,smile=0)
    s.shp([t(142,-122),t(112,-136),t(74,-130),t(38,-106),t(20,-92),t(40,-84),t(92,-92),t(142,-100)],W,w*.9); s.shp([t(142,-122),t(172,-136),t(206,-128),t(232,-106),t(246,-92),t(228,-84),t(186,-92),t(142,-100)],W,w*.9)
    eyebrow(s,m,t,W,brow,.55)
def watchface(s,x,y,r,a=0,q=1/3):
    "his stopwatch: a third of the dial is the twenty minutes"
    [s.rec(x-r*.16,y-r*1.55,r*.32,r*.5,'#c9b48a',s.w0*.6),s.rec(x-r*.30,y-r*1.75,r*.60,r*.28,s.acc,s.w0*.6)]; s.ell(x,y,r,r,s.acc,s.w0*.9,n=18); s.ell(x,y,r*.78,r*.78,s.cream,s.w0*.5,n=16)
    s.shp([(x,y)]+[(x+r*.66*math.cos(-PI2/4+q*PI2*i/8),y+r*.66*S_(-PI2/4+q*PI2*i/8)) for i in range(9)],'#c8364e',0,line=False,smooth=False); e=-PI2/4+a*PI2; s.ln([(x,y),(x+r*.62*math.cos(e),y+r*.62*S_(e))],max(1.5,r*.13),s.ink,taper=1); s.ell(x,y,r*.10,r*.10,s.ink,0,line=False,n=6)
def jumper(s,m,held=None):
    "a wool jumper with patches, a collar and tie, a stopwatch on a cord"
    held=getattr(s,'hold',0) if held is None else held; w=(m.wd)*(m.tw*.86+.14); k=m.k; q=lambda U:[((rig.slim(a,b,m.fem)-22)*w+22,b) for a,b in U]; g=m.torso; dk='#234539'; m.clipto(g); m.fill(m.curve(q([(-330,250),(-330,40),(-90,20),(-96,110),(-150,214),(-226,262)])),dk,.05,w=m.lw*.8); m.fill(m.curve(q([(400,240),(390,40),(150,20),(156,110),(216,206),(296,252)])),dk,.05,w=m.lw*.8)
    [m.line(q([(-300+i*48,890),(-298+i*48,980)]),m.lw*.5) for i in range(15)]; m.line(q([(-300,884),(30,908),(400,884)]),m.lw*.6); s.unclip()
    [m.fill(m.poly(q(U)),'#f2e6cc',.05,w=m.lw*.8) for U in([(-104,18),(-132,100),(-34,172),(30,128),(-58,62)],[(166,18),(192,100),(96,172),(30,128),(120,62)])]; m.fill(m.poly(q([(4,120),(58,120),(66,196),(30,222),(-6,196)])),'#8c2f3f',.08,w=m.lw*.75)
    c='#d9a441'; e=q([(150,470)])[0]
    if held==2: return
    if not held: m.line(q([(-100,120),(-40,300),(118,420)]),m.lw*1.1,col=c,taper=1); m.line(q([(168,110),(190,280),(160,420)]),m.lw*1.1,col=c,taper=1); p=m.G(m.T(*e)); watchface(s,p[0],p[1]+30*k,max(4.6,56*k),(.12+s.t)%1)
    else: m.line(q([(-100,120),(-80,220),(-150,330)]),m.lw*1.1,col=c,taper=1)
FACE=dict(vice=dom,sky=ila,fl=rane); CLOTH=dict(vice=lambda s,m:None,sky=tools,fl=jumper)
FN=lambda f:{'Smile':'SmileNM','Calm':'CalmNM'}.get(f,f)
def whiskers(s,m,tilt,talk=0,brow=0): CLOTH[s.th](s,m) if 0 else FACE[s.th](s,m,tilt,talk,brow)
def hat(s,m,tilt): pass
def stick(s,a,b,w=4.6):
    d=math.hypot(b[0]-a[0],b[1]-a[1]); u=((b[0]-a[0])/d,(b[1]-a[1])/d); n=(-u[1],u[0]); P=lambda q,o=0:(a[0]+u[0]*q+n[0]*o,a[1]+u[1]*q+n[1]*o)
    if s.th=='vice':
        s.shp([P(-30,3.6),P(-30,-3.6),P(d,-1.5),P(d,1.5)],'#d9a25e',1.7,smooth=False); s.shp([P(-30,3.6),P(-30,-3.6),P(44,-3.0),P(44,3.0)],'#4a2a5e',1.5,smooth=False); s.ln([P(46,-3),P(46,3)],1.6,s.cream,taper=1); s.ln([P(d-5),P(d)],3.4,s.cream,taper=1,j=.1); s.ln([P(d),P(d+3)],3.6,'#4fb3e8',taper=1,j=.1)
    elif s.th=='sky':
        for i in range(3): q0,q1=-10+(d+10)*i/3,-10+(d+10)*(i+1)/3; o=1.6*(-1)**i; s.ln([P(q0,o),P(q1,o)],w+3,s.ink,taper=1,j=.2); s.ln([P(q0,o),P(q1,o)],w+.6,'#ffd34d',taper=1,j=.2); s.ell(*P(q1-2,0),1.9,1.9,s.ink,0,line=False,n=7)
    else: s.ln([P(-16),P(d)],w+2.2,s.ink,taper=1,j=.2); s.ln([P(-16),P(d)],w,'#6b3f28',taper=1,j=.2); s.ell(*P(-19),6,6,s.acc,1.7,n=10); s.ln([P(d-7),P(d)],w+.4,'#d8d2c4',taper=1,j=.1)
def kaka(s,x,ground,k,d=1,A1=None,A2=None,h=('fist','fist'),ang=(None,None),face='Calm',tilt=.02,lean=.10,hip=-.05,talk=0,brow=0,F=(-90,120),over=None,over2=None,front2=1,x_is_hip=0,**kw):
    who=dict(ME[s.th]); W,st,o,sl,lg=WEAR[s.th]; who.update(wear=W,style=st,o=o,sl=sl,lg=lg); tl=tl_(who); H0=2*TH*.991*tl; y=ground-(118+H0+(TL-4)*tl)*k+1.0*k*10*s.osc(2)
    m=Man(s,x,y,k,who,d,lean,None,1,0,hip=hip); hx=m.G(lerp(m.H1,m.H2,.5))[0]
    def top(m): whiskers(s,m,tilt,talk,brow); over2 and over2(m)
    return fig(s,x,y,k,who=who,d=d,lean=lean,hip=hip,F1=(hx+d*F[0]*k,ground-112*k),F2=(hx+d*F[1]*k,ground-122*k),A1=A1,A2=A2,h=h,ang=ang,face=FN(face),tilt=tilt,over2=top,over=lambda m:(CLOTH[s.th](s,m),over and over(m)),front2=front2,watch=False,**kw)
def board(s,x,y,w,h,n=0):
    "the day as a line with three stops: a sea chart, a circuit, a map with flags"
    X=lambda q:x+20+(w-40)*q; Y=y+h*.62; cr=s.cream; C3=(s.acc2,s.acc,s.cool); Q=(.16,.50,.80)
    if s.th=='vice': # his town after dark, and three balls: which one first?
        s.rec(x,y,w,h,s.wood,s.w0); c='#3a2a63' if not s.nt else '#2a1c4e'; s.rec(x+8,y+8,w-16,h-16,c,s.w0*.8); s.clip([(x+9,y+9),(x+w-9,y+9),(x+w-9,y+h-9),(x+9,y+h-9)]); L=mix(c,s.acc2,.62); L2=mix(c,s.cream,.34)
        s.shp([(x-4,y+h*.86),(x+w*.25,y+h*.80),(x+w*.55,y+h*.88),(x+w*.8,y+h*.80),(x+w+6,y+h*.86),(x+w+6,y+h+6),(x-4,y+h+6)],mix(c,s.cool,.75),1.5); [s.ln([(x+w*a,y+h*b),(x+w*(a+.06),y+h*(b-.02)),(x+w*(a+.12),y+h*b)],1.2,L2) for a,b in((.12,.90),(.42,.94),(.72,.89))]
        for a,b in((.10,.13),(.30,.33),(.52,.55),(.72,.75),(.90,.93)): s.ln([(x+w*a,y),(x+w*b,y+h*.80)],1.5,L2,j=.3)
        for a in(.22,.42,.64): s.ln([(x,y+h*a),(x+w*.5,y+h*(a-.03)),(x+w,y+h*(a+.02))],1.5,L2,j=.3)
        [s.rec(x+w*a,y+h*b,w*ww,h*hh,mix(c,s.leaf if i%3==0 else s.cream,.22),1.0) for i,(a,b,ww,hh) in enumerate(((.15,.26,.11,.10),(.36,.46,.12,.12),(.57,.24,.11,.12),(.77,.46,.10,.12),(.36,.12,.11,.07),(.16,.67,.10,.08),(.78,.12,.09,.08)))]
        P=[(X(-.08),Y+20),(X(.16),Y-24),(X(.33),Y+2),(X(.50),Y-24),(X(.66),Y-2),(X(.80),Y-24)]; s.neon(P,L if not s.nt else s.acc2,2.6); s.unclip()
        for i,(q,c_) in enumerate(zip(Q,('#ffcf4a','#ff6a4d','#2fb8a6'))): r=17 if i==n else 13.5; bx,by=X(q),Y-24+(1.2*s.osc(2,i*.3)); i==n and s.glow(bx,by,44,c_,.55); s.ell(bx,by,r,r,c_,2.0,n=18); s.ell(bx-r*.02,by-r*.02,r*.54,r*.54,'#fff8ea',1.1,n=14); s.ln([(bx-r*.66,by-r*.42),(bx-r*.36,by-r*.72)],1.8,'#ffffff'); numeral(s,bx,by,r*.30,i+1)
    elif s.th=='sky': # her crew: every robot carries one task
        c='#1f4f8c' if not s.nt else '#173a68'; s.rec(x+4,y-14,w-8,84,s.wood,s.w0); s.rec(x+11,y-7,w-22,70,c,s.w0*.8); G_=mix(cr,c,.78); [s.ln([(x+14,y+6+i*14),(x+w-14,y+6+i*14)],.9,G_,j=.1) for i in range(5)]; [s.ln([(x+28+i*20,y-4),(x+28+i*20,y+60)],.9,G_,j=.1) for i in range(7)]; L=mix(cr,c,.25); s.ell(x+w*.5,y+12,9,9,None,1.6,ink=L); [s.ln([(x+w*.5+9*math.cos(a),y+12+9*S_(a)),(x+w*.5+14*math.cos(a),y+12+14*S_(a))],1.6,L) for a in(0,1.05,2.1,3.14,4.2,5.25)]; s.ln([(x+26,y+4),(x+58,y+4)],1.5,L); s.ln([(x+26,y+11),(x+48,y+11)],1.5,L); s.ln([(x+w-60,y+20),(x+w-44,y+4),(x+w-28,y+20)],1.5,L)
        s.rec(x-8,y+h-10,w+16,11,s.wood,s.w0)
        for i,(q,kd) in enumerate(zip(Q,('toast','clock','tin'))): bot(s,X(q),y+h-10-(5*abs(s.osc(2)) if i==n else 0),kd,C3[i],1.10 if i==n else 1.0,on=i==n,card=1 if i==0 else 2,ph=i*.3)
    else:
        s.rec(x,y,w,h,s.wood,s.w0); c='#e9dcb8' if not s.nt else '#cfc199'; s.rec(x+8,y+8,w-16,h-16,c,s.w0*.8); s.clip([(x+9,y+9),(x+w-9,y+9),(x+w-9,y+h-9),(x+9,y+h-9)]); g=mix(c,s.leaf,.42); s.shp([(x-6,y+h*.2),(x+w*.2,y+h*.10),(x+w*.38,y+h*.24),(x+w*.30,y+h*.46),(x+w*.08,y+h*.44)],g,1.5); s.shp([(x+w*.55,y+h*1.05),(x+w*.58,y+h*.80),(x+w*.80,y+h*.72),(x+w*1.04,y+h*.84),(x+w*1.04,y+h*1.05)],g,1.5); s.shp([(x+w*.72,y-4),(x+w*.70,y+h*.18),(x+w*.88,y+h*.26),(x+w*1.04,y+h*.16),(x+w*1.04,y-4)],mix(c,s.cool,.45),1.5); [s.ln([(x+w*a,y+h*b),(x+w*(a+.06),y+h*(b-.05)),(x+w*(a+.13),y+h*b)],1.3,mix(c,s.ink,.35)) for a,b in((.12,.80),(.24,.86),(.46,.22))]; s.unclip()
        P=[(X(q),Y-38) for q in Q]; s.ln([(X(-.05),Y-4),P[0]],1.7,'#c8364e',taper=1); s.ln(P,1.9,'#c8364e',taper=1); s.ln([P[2],(X(1.05),Y-6)],1.7,'#c8364e',taper=1)
        for i,(q,c_) in enumerate(zip(Q,(s.acc2,s.acc,s.cool))): z=1.2 if i==n else 1.0; bx=X(q); f=2*s.osc(1,i*.3); s.ln([(bx,Y),(bx,Y-40*z)],2.6,s.ink,taper=1); s.shp([(bx,Y-40*z),(bx+24*z,Y-(33+f)*z),(bx,Y-22*z)],c_,1.8,smooth=False); s.ell(bx,Y,3.4,3.4,s.ink,0,line=False,n=8); i==0 and s.ln([(bx-7,Y+9),(bx-2,Y+14),(bx+8,Y+4)],2.6,s.ink)
def numeral(s,x,y,z,n):
    L={1:[(-.35,-.5),(.1,-1),(.1,1)],2:[(-.6,-.55),(0,-1),(.6,-.5),(-.6,1),(.7,1)],3:[(-.6,-.9),(.5,-.8),(0,-.1),(.65,.45),(0,1),(-.65,.7)]}[n]; s.ln([(x+a*z,y+b*z) for a,b in L],max(1.6,z*.42),s.ink,taper=1,j=.1)
def bot(s,x,y,kind,col,k=1.0,on=0,card=0,ph=0,d=1):
    "one of her helpers, made from things in the kitchen; x,y = between the feet"
    w=s.w0*.8; f=lambda a,b:(x+a*k*d,y+b*k); eye=lambda a,b:(s.ell(*f(a,b),3.3*k,3.6*k,s.cream,1.2,n=9),s.ell(*f(a+.8,b+.2),1.5*k,1.9*k,s.ink,.2,n=6)); br=1.2*s.osc(2,ph)
    if card: # held up high with both hands
        for a in(-1,1): s.ln([f(a*11,-14),f(a*17,-26),f(a*13,-40+br)],3.0*k,s.ink,taper=1); s.ell(*f(a*13,-41+br),2.6*k,2.6*k,s.cream,1.1,n=7)
        s.shp([f(-19,-66+br),f(19,-67+br),f(19,-41+br),f(-19,-40+br)],'#fff8ea',w,smooth=False)
        if card==1: s.ln([f(-7,-54+br),f(-2,-48+br),f(9,-61+br)],3.4*k,s.acc2 if s.th!='sky' else '#2b8a5a',taper=1)
        else: s.ln([f(-12,-59+br),f(11,-59+br)],2.0*k,s.ink,taper=1); s.ln([f(-12,-53+br),f(6,-53+br)],1.7*k,mix(s.ink,s.cream,.45),taper=1); s.ln([f(-12,-47+br),f(9,-47+br)],1.7*k,mix(s.ink,s.cream,.45),taper=1)
    else: [s.ln([f(a*11,-14),f(a*18,-10+br*a)],3.0*k,s.ink,taper=1) for a in(-1,1)]
    [(s.ln([f(a,-5),f(a,-1)],3.4*k,s.ink,taper=1),s.shp([f(a-4,0),f(a-3,-4),f(a+4,-4),f(a+6,0)],s.ink,.6)) for a in(-6,6)]
    if kind=='toast':
        not card and s.shp([f(-7,-26),f(-8,-34),f(0,-38),f(8,-34),f(7,-26)],'#f0c98a',w); s.shp([f(-15,-5),f(-16,-20),f(-11,-28),f(11,-28),f(16,-20),f(15,-5)],col,w); s.ln([f(-9,-25),f(9,-25)],2.2*k,s.ink,taper=1); eye(-5,-16); eye(5,-16); s.ln([f(-3,-9.5),f(0,-8),f(4,-9.5)],1.4*k)
    elif kind=='clock':
        [s.ell(*f(a,-30),5*k,4.2*k,s.cream,w*.8,n=9) for a in(-8,8)]; s.ln([f(0,-30),f(0,-36)],2.2*k,s.ink); s.ell(*f(0,-17),14.5*k,14*k,col,w,n=16); s.ell(*f(0,-17),10.5*k,10*k,'#fff8ea',w*.6,n=14); s.ell(*f(-3.5,-18.5),1.7*k,2.2*k,s.ink,.2,n=6); s.ell(*f(4.5,-18.5),1.7*k,2.2*k,s.ink,.2,n=6); s.ln([f(-3.5,-13),f(.5,-11),f(5,-13)],1.4*k)
    else:
        s.shp([f(-11,-5),f(-11,-31),f(11,-31),f(11,-5)],col,w,smooth=False); s.ell(*f(0,-31),11*k,3.4*k,mix(col,(1,1,1),.35),w*.7,n=12); s.ln([f(-10.5,-11),f(10.5,-11)],1.4*k); s.ln([f(5,-31),f(8,-39)],1.9*k,s.ink); s.ell(*f(8,-40),2.4*k,2.4*k,s.acc,1.1,n=7); eye(-4,-21); eye(5,-21); s.ln([f(-2,-15),f(4,-15)],1.4*k)
    if on: s.glow(*f(0,-54),44*k,s.acc,.35)
def gull(s,x,y,k=1,d=1):
    f=lambda a,b:(x+a*k*d,y+b*k); [s.ln([f(a,-1),f(a+1,-9)],1.8,s.acc) for a in(-2,4)]; s.shp([f(-20,-14),f(-8,-22),f(6,-22),f(12,-34),f(20,-36),f(25,-30),f(21,-22),f(14,-12),f(0,-7),f(-12,-9)],s.cream,s.w0*.8); s.shp([f(-20,-14),f(-6,-19),f(8,-16),f(-2,-10)],mix(s.cream,s.ink,.35),s.w0*.6); s.shp([f(24,-32),f(35,-29),f(24,-27)],s.acc,s.w0*.6,smooth=False); s.ell(*f(20,-31),1.5*k,1.7*k,s.ink,.2,n=6)
def dock(s):
    "the back room of his club: a hanging lamp, a flamingo, records, a string of lights"
    s.room(404); s.lights(128,18); s.flamingo(40,186,.80); s.shelf(6,250,74,('books','pot')) if 0 else None
    # a jukebox
    x,y=2,404; c='#6a4396' if not s.nt else '#7d4fae'; s.c.save(); s.c.translate(-34,404); s.c.scale(1.72,1.72); s.c.translate(0,-404); w1,s.w0=s.w0,s.w0/1.55; s.nt and s.glow(x+26,322,86,s.acc,.35); s.shp([(x-4,y),(x-4,322),(x+4,292),(x+26,280),(x+48,292),(x+56,322),(x+56,y)],c,s.w0); s.shp([(x+5,y-52),(x+5,324),(x+11,302),(x+26,294),(x+41,302),(x+47,324),(x+47,y-52)],s.acc,s.w0*.7); s.shp([(x+11,342),(x+11,322),(x+17,308),(x+26,303),(x+35,308),(x+41,322),(x+41,342)],s.cool,s.w0*.7); s.ell(x+26,326,9,9,s.ink,.8,n=12); s.ell(x+26,326,3,3,s.acc2,.5,n=7); a=PI2*s.t*4; s.ln([(x+26+5*math.cos(a),326+5*S_(a)),(x+26+8*math.cos(a),326+8*S_(a))],1.4,s.cream); [s.rec(x+12+i*10,350,7,6,s.cream,1) for i in range(3)]; [s.ln([(x+12+i*9,366),(x+12+i*9,392)],1.6,s.ink) for i in range(4)]; s.w0=w1; s.c.restore()
def rooftop(s):
    outside(s,near=0,nod=0); s.lights(118,22); s.shp([(-10,404),(400,404),(400,392),(-10,392)],mix(s.cream,s.ground,.5),s.w0,smooth=False)
    # half-finished things: a crate with a gear and a spring, a rocket that will fly one day
    s.rec(322,374,56,34,s.wood,s.w0) if 0 else None
    cx,cy=366,300; s.ln([(cx,404),(cx,cy)],6,s.ink,taper=1); s.ln([(cx,404),(cx,cy)],3.4,s.cream,taper=1)
    for i in range(3): a=PI2*(s.t*2+i/3); e=(cx+36*math.cos(a),cy+36*S_(a)); n=(-S_(a)*5,math.cos(a)*5); s.shp([(cx,cy),(cx+16*math.cos(a)+n[0],cy+16*S_(a)+n[1]),e],s.acc2,s.w0*.8,smooth=False)
    s.ell(cx,cy,5,5,s.acc,s.w0*.7,n=10); s.web(390,112,40,PI2/4,PI2/2)
    gx,gy=20,404; s.rec(gx-28,gy-30,62,32,s.wood,s.w0); [s.ln([(gx-26,gy-30+q),(gx+32,gy-30+q)],1.5,s.wood2) for q in(10,20)]; r=15; A=s.t*PI2; s.shp([(gx-8+(r+(3 if j%2 else -1))*math.cos(A+j*PI2/20),gy-40+(r+(3 if j%2 else -1))*S_(A+j*PI2/20)) for j in range(20)],s.acc,s.w0*.8,smooth=False); s.ell(gx-8,gy-40,5,5,s.cream,1.3,n=9); s.ln([(gx+20+(5 if j%2 else -5),gy-32-j*4-1.5*s.osc(2)*j/6) for j in range(7)],2.4,mix(s.cream,s.ink,.25),j=.1)
def clockroom(s):
    s.room(404); cx,cy,r=346,150,28; s.shelf(16,236,92,('books','clock')); s.nt and s.glow(196,150,220,s.glow_c,.35); s.frame(30,132,52,52,None,3)
    s.ell(cx,cy,r,r,s.acc,s.w0,n=20); s.ell(cx,cy,r-6,r-6,s.cream,s.w0*.7,n=20); [s.ln([(cx+(r-10)*math.cos(i*PI2/12),cy+(r-10)*S_(i*PI2/12)),(cx+(r-13)*math.cos(i*PI2/12),cy+(r-13)*S_(i*PI2/12))],1.6) for i in range(12)]; a=-1.3; s.ln([(cx,cy),(cx+14*math.cos(a),cy+14*S_(a))],2.4); a=-.2; s.ln([(cx,cy),(cx+10*math.cos(a),cy+10*S_(a))],3)
    # globe
    gx,gy=34,352; s.ln([(gx,378),(gx,402)],5,s.ink,taper=1); s.ell(gx,404,20,6,s.wood,s.w0*.9); s.ell(gx,gy,25,25,s.cool,s.w0,n=20); q=4*S_(PI2*s.t); s.shp([(gx-14+q,gy-12),(gx-2+q,gy-18),(gx+8+q,gy-8),(gx+2+q,gy+4),(gx-8+q,gy+2)],s.leaf,s.w0*.6); s.shp([(gx+4+q,gy+8),(gx+14+q,gy+4),(gx+12+q,gy+16)],s.leaf,s.w0*.6); s.ln([(gx-20,gy-22),(gx-30,gy),(gx-20,gy+22),(gx,gy+31)],3.2,s.acc); s.briefcase(360,G+2,1.25)
PLACE=dict(vice=dock,sky=rooftop,fl=clockroom)
def pooltable(s):
    for x,c in((262,s.acc),(342,s.acc2)): s.rec(x-24,150,48,48,s.wood,s.w0*.9); s.rec(x-19,155,38,38,s.cream if not s.nt else mix(s.cream,s.wall,.25),s.w0*.6); s.ell(x,174,15,15,c,1.6,n=16); s.ell(x,174,10,10,None,1.0,n=14); s.ell(x,174,4.6,4.6,s.cream,1.1,n=8); s.ell(x,174,1.3,1.4,s.ink,0,line=False,n=5)
    felt='#1f8f80' if not s.nt else '#17695f'; w=s.wood; [s.shp([(a,310),(a+26,310),(a+21,440),(a+5,440)],s.wood2,s.w0,smooth=False) for a in(244,352)]; s.shp([(236,280),(400,280),(400,300),(226,300)],felt,s.w0,smooth=False); s.shp([(222,294),(400,294),(400,318),(226,318)],w,s.w0,smooth=False); [s.shp([(a,302),(a+4,306),(a,310),(a-4,306)],s.cream,.9,smooth=False) for a in(256,300,344)]
    s.ln([(243,331),(390,300)],0.1,felt) if 0 else None
    for i,(x,y,c) in enumerate(((352,284,'#ffcf4a'),(343,288,'#ff6a4d'),(362,287,'#4a7ad8'),(335,291,'#6a3f8a'),(353,292,'#2fb8a6'),(371,291,'#ff8fb0'))): s.ell(x,y-3,5.4,5.4,c,1.4,n=12); s.ln([(x-2.8,y-5),(x-1.3,y-6.4)],1.1,'#ffffff')
    s.ell(286,288,5.4,5.4,'#fff8ea',1.4,n=12)
@scene(6.0,.24)
def mentor(s):
    "he shows the day on his board, looks at us, strokes his beard"
    PLACE[s.th](s); s.rug(36,220,G+3,s.acc2 if s.th!='sky' else s.cool); t=s.t; bx,by=dict(vice=(172,186),sky=(176,170),fl=(168,180))[s.th]
    board(s,bx,by,178,136,0 if t<.40 else 1); [s.ln([(bx+a,by+136),(bx+a+(a-89)*.10,G)],5,s.wood2,taper=1) for a in(30,148)]; s.shade(110,G+3,48)
    p=kp(t,(.02,(.1,0)),(.14,(.16,0)),(.20,(.16,1)),(.24,(.16,0)),(.42,(.16,0)),(.54,(.50,0)),(.60,(.50,1)),(.64,(.50,0)),(.86,(.50,0)),(1.0,(.1,0))); X=lambda q:bx+20+138*q; tip=(X(p[0])-6-3*p[1]*0,by+136*.62-24+5*(1-p[1])-1); talk=max(0,math.sin(2*math.pi*8*t))*(1 if .18<t<.40 or .56<t<.74 else 0)
    k=.114; tl=tl_(ME[s.th]); ny=G-(118+(2*TH*.991+TL-4)*tl)*k; st=kp(t,(.74,0),(.80,1),(.92,1),(.98,0)); wr=(150+14*p[0],292-6*p[0]); up_=dict(vice=(141,ny-24),sky=(122,248),fl=(126,ny+62))[s.th]; a1=lerp((79,318),up_,st); s.hold=s.th=='fl' and st>.3
    def inhand(m): s.hold and (s.ln([(m.W[0]+2,m.W[1]-2),(m.W[0]+9,m.W[1]-12)],2.2,'#d9a441',taper=1),watchface(s,m.W[0]+11,m.W[1]-16,9.6,(.10+t*2)%1))
    def pointer(m): W=m.W; an=math.atan2(tip[1]-(W[1]-5),tip[0]-(W[0]+8)); q_=112 if s.th=='vice' else 30; b0=(W[0]+9-q_*math.cos(an),W[1]-5-q_*math.sin(an)); stick(s,b0,tip)
    kaka(s,104,G,k,A2=wr,A1=a1,h=('relax' if st<.4 else 'fist','fist'),ang=(None if st<.4 else -.9,-.35),over=pointer,last=inhand,face='Calm' if .80<t<.92 or blink(t,.3,.5) else 'Smile',tilt=.03+kp(t,(0,0),(.16,.05),(.30,.05),(.40,-.02),(.60,.05),(.76,-.03),(1,0)),talk=talk,brow=kp(t,(.2,0),(.28,1),(.38,0),(.58,1),(.70,0)))
@scene(5.0,.30)
def chai(s):
    "he sits, blows on his tea, sips, nods"
    PLACE[s.th](s); s.rug(60,330,G+3,s.acc2 if s.th!='sky' else s.cool); t=s.t; k=.124; s.hold=2; s.stool(150,360,80,s.acc2 if s.th=='vice' else s.wood); pooltable(s) if s.th=='vice' else s.table(228,352,306,134); s.shade(180,G+4,90,6,.25)
    u=kp(t,(.18,0),(.34,1),(.50,1),(.64,0)); who=dict(ME[s.th]); W,st,o,sl,lg=WEAR[s.th]; who.update(wear=W,style=st,o=o,sl=sl,lg=lg); ln=.10+.03*u; x,y=atHip(s,150,346,k,who=who,lean=ln,hip=-.06,tw=.84); y+=.8*s.osc(2); g=lerp((212,276),(x+44,y+2),u); a=-.6*max(0,u-.5)*2
    def glass(m):
        f=lambda p,q:rot((g[0]+p,g[1]-9+q),a,g); c=dict(vice=s.cream,sky=s.cool,fl=s.cream)[s.th]
        if s.th!='fl': s.ln([f(8,-7),f(15,-5),f(14,4),f(7,6)],3.2,s.ink); s.shp([f(-8,-12),f(8,-12),f(7,9),f(-7,9)],c,1.9,smooth=False); s.th=='vice' and s.ln([f(-8,-9),f(8,-9)],2.4,'#d9573f')
        else: s.ln([f(8,-5),f(14,-4),f(12,3),f(6,4)],2.4,s.ink); s.shp([f(-10,-9),f(10,-9),f(7,5),f(3,9),f(-3,9),f(-7,5)],c,1.9); s.ln([f(-9,-4),f(9,-4)],2.0,'#8c2f3f')
        u<.5 and s.steam(g[0],g[1]-24,18,2)
    tl=.03+.05*u+.05*kp(t,(.70,0),(.76,1),(.82,0),(.88,1),(.94,0))
    def top(m): CLOTH[s.th](s,m); whiskers(s,m,tl,0,kp(t,(.6,0),(.7,1),(.95,0)))
    if s.th=='sky': bot(s,262,306,'toast',s.acc2,.92,ph=.2,d=-1); bot(s,296,306,'clock',s.cool,.92,ph=.5,d=-1); bot(s,330,306-7*abs(s.osc(2)),'tin',s.leaf,.92,on=1,ph=.1,d=-1)
    elif s.th=='vice': pass
    else: # a teapot
        s.c.save(); s.c.translate(312,306); s.c.scale(.82,.82); s.c.translate(-300,-353); c_=s.cream; s.shp([(314,336),(326,330),(332,316),(338,317),(334,334),(320,346)],c_,s.w0*.9); s.ln([(276,330),(264,328),(262,342),(274,346)],4.4,s.ink); s.shp([(272,353),(268,338),(278,325),(296,321),(314,326),(322,339),(318,353)],c_,s.w0); s.ln([(272,341),(320,341)],2.4,'#8c2f3f'); s.shp([(284,324),(288,317),(304,317),(308,324)],mix(c_,s.ink,.12),s.w0*.8); s.ell(296,314,3.4,3.4,s.wood,1.3,n=8); s.steam(337,312,18,2); s.c.restore(); watchface(s,256,296,8.6,(.05+t)%1)
    fig(s,x,y,k,who=who,lean=ln,hip=-.06,tw=.84,sit=1,F2=(236,425),F1=(200,428),A2=(216,296 if s.th!='vice' else 285),A1=(g[0]-13,g[1]+3),h=('fist','flat'),ang=(-.3-.5*u,.2),front2=1,over2=top,over=glass,face=FN('Calm' if .26<t<.6 else 'Smile'),tilt=tl,watch=False)
def kbust(th,face='Smile',talk=0,brow=0,tm='night',point=0,size=(300,300),k=.30):
    "head and shoulders on nothing, for cards and messages"
    s=Sc(th,tm,size[0],size[1],2,7,t=.12); s.sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,size[0]*2,size[1]*2); s.c=cairo.Context(s.sf); s.c.scale(2,2); who=dict(ME[th]); W,st,o,sl,lg=WEAR[th]; who.update(wear=W,style=st,o=o,sl=sl,lg=lg); x,y=size[0]*.44,size[1]*.70
    fig(s,x,y,k,who=who,lean=.02,face=FN(face),tilt=.03,A1=(x-230*k*1.3,y+1100*k),A2=(x+300*k*1.1,y+1100*k),over2=lambda m:(CLOTH[s.th](s,m),whiskers(s,m,.03,talk,brow)),watch=False)
    s.sf.flush(); a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(size[1]*2,s.sf.get_stride()//4,4)[:,:size[0]*2].astype(np.float32); al=np.maximum(a[...,3:],1); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); return a.astype(np.uint8)
def render(th,tm,n,t=None,boil=0,seed=7):
    tm='night' if n in('cinema','show') else tm; s=Sc(th,tm,seed=seed,boil=boil,t=STILL.get(n,.12) if t is None else t); globals()[n](s); return s
ALL=['walk','coffee','steps','plan','work','call','eat','pushups','gym','read','game','home','rest','sleep','mentor','chai','date','dinner','movie','apart','friends','cinema','show','wedding','comic','pack','flight','train','bus','car','bike','ferry','wedding_1','wedding_2','cinema_1','cinema_2','movie_1','show_2','comic_2','flight_2','train_2','bus_2','car_2','bike_2','ferry_2']
