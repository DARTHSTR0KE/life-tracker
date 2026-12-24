from world import *
FR=[dict(hair='Afro',skin='#8a5434',hc='#2a2030',cl=dict(T='#ffc23f',J='#ffc23f',C='#fff3df',P='#ef6a5a',O='#fff',X='#fff',D='#fff3df')),
 dict(hair='BunCurly',skin='#d39a6c',hc='#4a2a22',cl=dict(T='#ff7f9f',J='#ff7f9f',C='#fff3df',P='#3f63b0',O='#fff',X='#fff',D='#fff3df')),
 dict(hair='Turban',skin='#c08254',hc='#e0823a',hairr=[1],cl=dict(T='#5b8fd6',J='#5b8fd6',C='#fff3df',P='#2b2a38',O='#fff',X='#fff',D='#fff3df'),beard='FullMedium',bc='#2a2030'),
 dict(hair='ShortCurly',skin='#a8683f',hc='#2a2030',cl=dict(T='#8fbf7a',J='#8fbf7a',C='#fff3df',P='#6a4a7a',O='#fff',X='#fff',D='#fff3df')),
 dict(hair='Hijab',skin='#d5a073',hc='#7a5fb0',cl=dict(T='#e9dcc0',J='#e9dcc0',C='#7a5fb0',P='#2b2a38',O='#fff',X='#fff',D='#fff3df')),
 dict(hair='Medium',skin='#b87449',hc='#2a2030',cl=dict(T='#f2705c',J='#f2705c',C='#fff3df',P='#2b2a38',O='#fff',X='#fff',D='#fff3df'))]
def outside(s,near=1):
    s.world(318,404,292 if s.th!='vice' else 262,176 if s.th!='vice' else 158,30)
    if s.th=='vice': near and s.palm(368,412,214,-14); s.palm(36,408,150,16)
    if s.th=='fl': s.rail(410)
STAND=dict(vice='standing/WalkingWB',sky='standing/EasingWB',fl='standing/BlazerPantsWB')
def skirt(s,x,y,k,col,flip=False,L=2180,w0=(175,640),w1=(60,760)):
    a=lambda X,Y:s.at(x,y,k,X,Y,flip); s.shp([a(w0[0],1330),a((w0[0]+w0[1])/2,1350),a(w0[1],1330),a(w1[1],L),a((w1[0]+w1[1])/2,L+40),a(w1[0],L)],col,s.w0,smooth=False)
    for t in(.3,.52,.74): s.ln([a(w0[0]+(w0[1]-w0[0])*t,1430),a(w1[0]+(w1[1]-w1[0])*t,L-20)],1.5)
def ar_stand(s,x,y,k,flip=False,fancy=0):
    if s.th=='vice' or fancy:
        col=s.ar['cl']['T'] if not fancy else s.acc2; s.man(x,y,k,'standing/PolkaDots','ar',flip,cols=dict(T=col,X=s.cream,P=s.ar['skin'],O=s.acc2,C=s.cream)); skirt(s,x,y,k,col,flip,L=2230 if not fancy else 2560,w1=(60,760) if not fancy else (-20,840))
    elif s.th=='sky': s.man(x,y,k,'standing/PolkaDots','ar',flip)
    else: s.man(x,y,k,'standing/BlazerPantsWB','ar',flip)
# ---- every day
def walk(s): outside(s); s.shade(186,446,66); s.man(178,196,.124,STAND[s.th])
def plan(s):
    s.w0=2.4; s.room(414); s.rec(196,138,172,196,s.wood,s.w0); s.rec(204,146,156,180,mix(s.wood,s.cream,.45),1.8)
    for i,(x,y,c,r,d) in enumerate(((232,178,s.acc,-.08,1),(284,174,s.cream,.06,1),(334,180,s.acc2,-.04,0),(234,234,s.cream,.05,0),(286,232,s.cool,-.06,0),(336,236,s.acc,.07,0),(236,290,s.acc2,-.05,0),(288,292,s.cream,.04,0))): s.note(x,y,21,c,r,d)
    s.plant(352,432,.95); s.shade(112,446,56); s.man(112,196,.124,'standing/PointingFingerWB')
def work(s):
    s.w0=2.8; s.room(400,(30,140,118,146)); D=404
    s.rec(292,150,74,8,s.wood,s.w0); s.books(326,150,3,.9); s.lamp(52,D+2); s.man(186,262,.236,'bust/Geek',cols=dict(D=s.cream)); s.desk(D+2); s.mug(352,D+4,1.05); s.rec(-10,D+16,410,60,mix(s.wood2,s.floor,.25),s.w0)
def call(s):
    s.w0=2.8; s.room(400); s.rec(28,140,64,82,s.acc,s.w0); s.ell(60,180,17,17,s.acc2,2.2); s.plant(36,406,1.1)
    s.man(150,262,.225,'bust/Explaining',face='Explaining',cols=dict(T=s.ro['cl']['T']))
    s.bubble(318,184,116,96,s.cream,(-34,16)); s.clip([(318+44*math.cos(a/10),184+38*math.sin(a/10)) for a in range(63)]); s.heads(312,200,.115,FR[1],flip=True); s.unclip()
    s.box([(254,322),(368,328),(356,404),(248,404)],s.cream,s.w0); s.ell(304,364,6,6,s.sheet,2); s.desk(404); s.rec(-10,418,410,60,mix(s.wood2,s.floor,.25),s.w0); s.mug(214,406,.9)
def eat(s):
    s.w0=2.8; s.room(400,(258,142,104,132)); s.rec(34,138,62,78,s.acc2,s.w0); s.ell(65,174,17,12,s.cream,2.2); s.ell(65,174,8,6,s.acc,1.8); s.lamp(46,406,.95); s.man(182,262,.225,'bust/Coffee',face='EatingHappy',cols=dict(D=s.acc)); s.desk(404,col=s.cream if s.th=='fl' else None); s.rec(-10,418,410,60,mix(s.wood2,s.floor,.25),s.w0)
    s.shp([(258,376),(352,376),(340,402),(322,410),(288,410),(270,402)],s.acc2,s.w0,smooth=False); s.ell(305,376,47,11,s.cream,s.w0)
    for i in range(6): s.ln([(272+i*11,378),(280+i*10,371),(288+i*9,377)],2.4,s.acc)
    s.ell(322,374,8,5,s.leaf,1.6); s.ell(290,372,8,5,'#fff6e6',1.6); s.ln([(330,372),(378,318)],3,s.wood); s.ln([(322,370),(364,310)],3,s.wood); [s.ln([(x,360),(x+5,350),(x-2,340),(x+4,328)],1.9,s.lite if s.nt else s.ink,a=.8) for x in(290,308)]
def dog(s,x,y,k,col=None,flip=False):
    f=(lambda a,b:(x+(-a if flip else a)*k,y+b*k)); c=col or s.cream
    for a,b in((-26,-2),(-15,2),(20,2),(31,-2)): s.shp([f(a-4,-22),f(a+5,-22),f(a+6+(6 if a>0 else -6),b),f(a-3+(6 if a>0 else -6),b)],c,s.w0*.9,smooth=False)
    s.shp([f(-34,-40),f(-10,-46),f(20,-46),f(38,-40),f(40,-24),f(20,-16),f(-12,-17),f(-33,-20)],c,s.w0); s.shp([f(-32,-38),f(-46,-52),f(-52,-66),f(-44,-62),f(-28,-44)],c,s.w0)
    s.shp([f(28,-40),f(30,-62),f(44,-70),f(58,-64),f(74,-56),f(74,-47),f(56,-42),f(44,-34)],c,s.w0); s.shp([f(34,-66),f(26,-60),f(24,-42),f(33,-42),f(40,-58)],s.wood,s.w0*.9); s.ell(*f(73,-54),4*k,3.4*k,s.ink,1); s.ell(*f(52,-59),1.9*k,2.4*k,s.ink,.6); s.ell(*f(-4,-34),9*k,6*k,s.wood,0,line=False); s.ln([f(34,-37),f(44,-32)],3.6*k,s.acc2); s.ln([f(60,-45),f(68,-46)],1.4)
def steps(s):
    outside(s); s.shade(150,446,64); s.shade(318,446,50); s.man(132,196,.124,'standing/RoboDanceWB'); h=s.spot(132,196,.124,'standing/RoboDanceWB',3); dog(s,302,444,.95); s.ln([(h[0]+4,h[1]),(254,352),(334,408)],2.1,s.acc2)
    for i,(a,b) in enumerate(((52,300),(46,330),(54,360))): s.ln([(a,b),(a+26+i*4,b-1)],2.6,s.lite if s.nt else s.ink,a=.8)
def pushups(s):
    s.w0=2.7; s.room(394,(262,136,100,118)); s.shp([(14,436),(40,410),(372,408),(382,434)],s.acc2,s.w0,smooth=False); s.ell(28,424,13,13,s.acc2,s.w0); s.ell(28,424,5,5,None,2); s.shade(210,424,150,6,.25)
    q=s.ro['cl']; sk=s.ro['skin']
    s.shp([(148,330),(160,400),(172,404),(176,414),(150,416),(140,404),(128,340)],mix(sk,s.ink,.22),s.w0)
    s.shp([(220,318),(262,330),(318,362),(352,388),(340,404),(300,388),(252,374),(214,366)],q['P'],s.w0); s.shp([(338,384),(356,384),(368,398),(362,414),(346,414),(336,402)],q['O'],s.w0); s.ln([(344,414),(364,413)],3.4,q['X'])
    s.shp([(112,286),(140,276),(186,294),(230,314),(232,352),(216,370),(172,362),(128,344),(106,316)],q['T'],s.w0); s.ln([(222,320),(214,344),(216,366)],1.8)
    s.shp([(112,300),(146,304),(146,350),(140,404),(152,410),(150,418),(118,418),(116,404),(110,350)],sk,s.w0); s.shp([(106,292),(130,288),(150,304),(150,334),(108,332)],q['T'],s.w0); [s.ln([(122+i*8,412),(121+i*8,418)],1.5) for i in range(3)]
    s.heads(94,262,.205,'ro',flip=True,rot=.10,face='Driven'); [s.ln([(168+i*22,272+i*8),(174+i*22,256+i*8)],2.4,s.lite if s.nt else s.ink) for i in range(3)]
def gym(s):
    s.w0=2.6; s.room(410); s.rec(24,134,342,132,s.sky2,s.w0); s.clip([(26,136),(364,136),(364,264),(26,264)]); q=St(s.th,s.tm,340,130,2,3,s.boil); q.w0=1.6; q.world(104,136 if s.th=='sky' else 124,264,40,12,.6,ground=False); s.put(q.sf,25,135,.5); s.unclip(); s.rec(24,134,342,132,None,s.w0); [s.ln([(x,134),(x,266)],3,s.cream if not s.nt else mix(s.cream,s.wall,.4)) for x in(138,252)]
    Y=330; s.ln([(4,Y),(195,Y-2),(386,Y)],6.5,mix(s.lite,s.ink,.25),taper=1); [s.rec(x,Y-h/2,w,h,c,s.w0,r=4) for x,w,h,c in((22,15,112,s.acc2),(40,11,82,s.acc),(353,15,112,s.acc2),(338,11,82,s.acc))]; [s.ln([(x,Y+40),(x,432)],5,s.wall2,taper=1) for x in(80,310)]
    s.shade(196,440,100,9); s.man(196,250,.155,'sitting/MediumWB',face='Driven',cols=dict(T=s.ro['cl']['T'] if s.th!='fl' else s.cool)); 
    for x,k in((326,1),(66,.85)): s.ell(x,418,18*k,17*k,s.near if s.nt else s.mid,s.w0); s.shp([(x-11*k,404),(x-9*k,384),(x+9*k,384),(x+11*k,404),(x+6*k,404),(x+5*k,392),(x-5*k,392),(x-6*k,404)],s.near if s.nt else s.mid,s.w0,smooth=False)
def read(s):
    s.w0=2.4; s.room(410,(36,140,84,110)); s.ln([(344,430),(342,190)],4,s.ink,taper=1); s.glow(330,204,120,s.glow_c,.6); s.shp([(312,196),(324,152),(360,152),(374,196)],s.acc,s.w0,smooth=False); s.ell(344,431,20,5,s.ink,1)
    s.shp([(106,440),(100,330),(112,214),(140,196),(236,194),(266,212),(276,330),(270,440)],s.soft,s.w0); s.shp([(90,446),(84,346),(98,326),(118,330),(128,352),(126,446)],s.soft2,s.w0)
    x,y,k=178,230,.150; s.man(x,y,k,'sitting/CrossedLegs',face='Calm'); a=s.spot(x,y,k,'sitting/CrossedLegs',4)
    s.box([(a[0]-46,a[1]-34),(a[0]-4,a[1]-24),(a[0]-2,a[1]+22),(a[0]-42,a[1]+12)],s.acc2,s.w0); s.box([(a[0]-4,a[1]-24),(a[0]+36,a[1]-38),(a[0]+36,a[1]+8),(a[0]-2,a[1]+22)],s.acc2,s.w0); s.box([(a[0]-42,a[1]-38),(a[0]-4,a[1]-28),(a[0]+32,a[1]-42),(a[0]-3,a[1]-22)],s.cream,1.7); s.ln([(a[0]-4,a[1]-24),(a[0]-2,a[1]+22)],2)
    s.shp([(a[0]+16,a[1]+18),(a[0]+20,a[1]+2),(a[0]+30,a[1]+2),(a[0]+34,a[1]+18)],s.ro['skin'],1.8); s.books(54,440,5,1.15); s.mug(54,394,.8)
def game(s):
    s.w0=2.8; s.room(396); s.rec(40,146,66,84,s.sky2,s.w0); s.moonset(80,176,13); s.rec(290,136,58,74,s.acc,s.w0); s.ell(319,170,15,15,s.acc2,2.2); s.sofa(4,386,346); s.man(190,250,.235,'bust/Gaming',face='Awe' if s.th=='vice' else 'Smile',cols=dict(D='#2a2436')); s.sofafront(4,386,346); s.popcorn(304,392,.8) ; s.glow(195,520,320,s.cool,.42)
def home(s):
    s.w0=2.4; s.room(414,(222,140,140,150)); x,y,k=196,196,.124; s.shade(200,446,58); s.plant(56,436,1.25); s.plant(330,438,1.55); f=s.man(x,y,k,'standing/EasingWB'); h=s.spot(x,y,k,'standing/EasingWB',24); cx,cy=h[0]-6,h[1]+28
    s.ln([(cx-8,cy-12),(cx-2,cy-27),(cx+15,cy-24),(cx+18,cy-6)],3.4); s.box([(cx-13,cy-12),(cx+17,cy-12),(cx+20,cy+16),(cx-16,cy+16)],s.cool,s.w0); s.box([(cx-13,cy+2),(cx-42,cy-14),(cx-45,cy-9),(cx-14,cy+12)],s.cool,s.w0)
    for i in range(6): a,b=cx-46-i*3.4,cy-8+(i%3)*5; s.ln([(a,b),(a-3,b+13+i)],2,s.waterl if s.nt else s.water)
def rest(s):
    outside(s); s.shp([(56,452),(92,424),(330,422),(356,450)],s.acc2,s.w0,smooth=False); s.man(190,252,.155,'sitting/OneLegUpWB',face='Calm'); s.mug(92,440,.95); s.books(326,440,2,.9)
def sleep(s):
    s.w0=2.8; s.room(420,(236,134,124,132)); s.rec(-10,250,46,200,s.wood,s.w0,r=12); s.shp([(20,346),(60,322),(140,324),(156,350),(140,384),(40,388)],s.cream,s.w0); s.heads(104,322,.20,'ro',rot=-1.12,face='Contempt',glasses=False)
    s.rec(20,398,380,50,s.wood,s.w0); s.shp([(120,362),(150,330),(214,320),(262,306),(330,322),(420,330),(420,424),(116,424),(104,390)],s.soft,s.w0); s.shp([(120,362),(150,330),(172,328),(158,366),(158,424),(116,424),(104,390)],s.cream,s.w0)
    for i in range(12): a,b=s.R.uniform(186,380),s.R.uniform(346,412); s.ln([(a-5,b),(a+5,b)],2,s.cream); s.ln([(a,b-5),(a,b+5)],2,s.cream)
    [s.zed(*z) for z in((146,270,7),(164,240,9),(186,204,12))]
# ---- us
def date(s):
    outside(s,0); s.th!='vice' and s.lights(122,26); s.shade(132,446,56); s.shade(256,446,56)
    s.man(140,196,.124,STAND[s.th],flip=s.th=='vice',face='Cute' if s.th!='sky' else 'Smile'); ar_stand(s,250,206,.121,flip=True)
    if s.th=='sky': s.rec(120,262,26,18,s.ink,1.4,r=3); s.ell(133,271,6,6,s.cream,1.6); s.ln([(122,262),(132,206)],1.8); s.ln([(144,262),(148,206)],1.8)
    if s.th=='fl': [ (s.ln([(x,y),(x,y-16)],2.2,s.cream),s.shp([(x-6,y-28),(x+6,y-28),(x+3,y-16),(x-3,y-16)],s.acc,1.7,smooth=False)) for x,y in((186,404),(200,404))]
    s.heart(196,164,9)
def movie(s):
    s.w0=2.6; s.room(396); s.lights(116,20); s.rec(140,150,110,66,s.sky2,s.w0); s.moonset(222,176,11); s.palm(166,214,46,5) if s.th=='vice' else None; s.sofa(-6,396,346); s.man(118,262,.205,'bust/Hoodie',face='Cute'); s.man(276,268,.2,'bust/Sweater','ar',flip=True,face='Cute'); s.sofafront(-6,396,346); s.shp([(40,404),(90,382),(196,392),(300,380),(352,404),(352,450),(40,450)],s.cool,s.w0); [s.ln([(60+i*24,396+(i%3)*4),(66+i*24,446)],1.7) for i in range(12)]; s.popcorn(196,400,1.05); s.glow(195,540,330,s.lite,.38)
def apart(s):
    s.w0=2.6; s.bg(s.wall); s.c.save(); s.path([(196,-5),(420,-5),(420,900),(172,900)]); s.c.set_source_rgb(*rgb(mix(s.soft2,s.wall,.45))); s.c.fill(); s.c.restore()
    s.window(22,142,72,92); s.window(300,142,66,86); D=404
    s.clip([(-5,-5),(196,-5),(178,900),(-5,900)]); s.man(92,268,.19,'bust/Hoodie',face='Cute'); s.unclip(); s.clip([(196,-5),(420,-5),(420,900),(180,900)]); s.man(300,272,.186,'bust/Sweater','ar',flip=True,face='Cute'); s.unclip()
    s.ln([(196,-5),(188,430),(172,900)],4,s.lite,taper=1); s.desk(D,-10,186); s.desk(D,190,400); s.rec(-10,D+13,196,60,mix(s.wood2,s.floor,.25),s.w0); s.rec(190,D+13,210,60,mix(s.wood2,s.floor,.25),s.w0)
    for x in(96,292): s.box([(x-44,344),(x+44,344),(x+40,403),(x-40,403)],s.cream,s.w0); s.heart(x,374,7)
    s.popcorn(22,406,.62); s.popcorn(370,406,.62); s.ln([(140,214),(168,188),(196,182),(224,188),(250,216)],2.4,s.acc2); s.heart(196,170,11); s.glow(96,470,120,s.lite,.25); s.glow(292,470,120,s.lite,.25)
def friends(s):
    s.w0=2.4; s.room(400); s.lights(116,24); s.glow(196,170,190,s.glow_c,.42); s.rec(160,150,72,52,s.acc,s.w0); s.ell(196,176,14,14,s.acc2,2.2); s.man(58,282,.16,'bust/StripedShirt',FR[2]); s.man(334,284,.16,'bust/ButtonShirt',FR[0],flip=True,face='SmileLol'); s.man(150,266,.17,'bust/Shirt' if s.th!='fl' else 'bust/BlazerBlackTee',face='Cute'); s.man(244,272,.165,'bust/Hoodie',FR[1],flip=True,face='Cute')
    s.shp([(-10,396),(60,386),(196,382),(330,386),(400,396),(400,470),(-10,470)],s.wood,s.w0); s.ell(196,410,56,16,s.cream,s.w0); s.ell(196,407,47,12,s.acc,2); [s.ell(196+a,406+b,5,3.4,s.acc2,1.3,n=7) for a,b in((-26,0),(-8,5),(10,-4),(26,3),(-14,-6))]; [s.ln([(196,407),(196+47*math.cos(a),407+12*math.sin(a))],1.4) for a in(.3,1.4,2.5,3.6,4.6,5.6)]
    s.mug(92,424,.8,s.cool,0); s.mug(302,424,.8,s.acc2,0); [s.rec(x,y,17,12,c,1.6) for x,y,c in((30,414,s.cream),(52,420,s.acc2),(348,412,s.cream))]
# ---- out
def flight(s):
    s.w0=2.8; s.bg(s.wall); s.shp([(-10,96),(400,92),(400,120),(-10,124)],s.wall2,s.w0); 
    for x,w in((268,112),(-34,96)):
        s.rec(x-14,146,w+28,196,s.cream if not s.nt else mix(s.cream,s.wall,.35),s.w0,r=52); q=[(x+w/2+w/2*math.cos(a/10),244+82*math.copysign(abs(math.sin(a/10))**.8,math.sin(a/10))) for a in range(63)]; s.path(q); s.c.set_source_rgb(*rgb(s.sky)); s.c.fill(); s.clip(q); s.stars(9,240,x,x+w); s.moonset(x+w*.62,206,17); [s.shp([(x-20+i*44,300+j*18),(x+i*44,282+j*18),(x+26+i*44,284+j*18),(x+44+i*44,304+j*18)],s.cream if not s.nt else mix(s.cream,s.sky,.35),1.8) for j in(0,1) for i in range(4)]; s.shp([(x+w+6,296),(x+w*.36,268),(x+w*.30,276),(x+w+6,322)],s.acc2,2) if x>0 else None; s.unclip(); s.shp(q,None,s.w0,smooth=False)
    s.shp([(56,470),(60,250),(80,204),(120,190),(196,190),(236,204),(254,250),(258,470)],s.soft,s.w0); s.shp([(88,222),(120,200),(196,200),(228,222),(226,252),(90,252)],s.cream,2); s.man(156,290,.215,'bust/Paper',face='Smile',cols=dict(T=s.ro['cl']['T'],C=s.cream,D=s.acc)); s.box([(258,410),(400,402),(400,422),(258,430)],s.cream,s.w0); s.mug(330,404,.85,steam=False); s.rec(-10,430,300,40,s.soft2,s.w0)
def train(s):
    s.w0=2.8; s.bg(s.wall); q=St(s.th,s.tm,372,190,2,8,s.boil); q.w0=2; q.world(118,150,290,48,18,.8); q.th=='vice' and q.palm(70,160,96,10); s.clip([(20,158),(372,158),(372,330),(20,330)]); s.put(q.sf,14,146,.5); [s.ln([(x,y),(x+58,y)],2.4,s.lite,a=.7) for x,y in((40,304),(120,316),(230,308),(300,318),(20,320))]; s.unclip()
    f=s.cream if not s.nt else mix(s.cream,s.wall,.35); s.rec(20,158,352,172,None,s.w0,r=14); s.rec(12,150,368,188,None,s.w0,r=18); s.rec(192,158,8,172,f,2); s.ln([(-10,140),(400,138)],5,f,taper=1); s.rec(250,108,92,30,s.acc2,s.w0,r=5); s.rec(280,100,30,9,None,2.4,r=4); s.rec(196,116,42,23,s.cool,s.w0,r=5)
    s.shp([(24,470),(26,270),(48,244),(150,240),(196,252),(206,470)],s.soft,s.w0); s.man(130,286,.215,'bust/Coffee',cols=dict(D=s.cream)); s.box([(196,404),(400,398),(400,416),(196,424)],s.wood,s.w0); s.books(330,402,2,.95); s.rec(-10,424,410,60,s.wall2,s.w0)
def bus(s):
    s.world(300,404,300,164,26); s.th=='vice' and s.palm(360,408,220,-22); 
    s.shp([(16,400),(14,220),(24,198),(330,196),(352,206),(364,300),(372,400)],s.acc,s.w0+.4,smooth=False); s.rec(14,312,356,14,s.cream,2); X=[30,104,178,252]
    for i,x in enumerate(X): s.rec(x,218,64,74,mix(s.sky2,s.glow_c,.30) if s.nt else s.sky2,s.w0,r=7)
    s.clip([(104,219),(168,219),(168,291),(104,291)]); s.man(128,288,.105,'bust/Shirt',face='Cute'); s.unclip(); s.clip([(178,219),(242,219),(242,291),(178,291)]); s.man(208,292,.1,'bust/Shirt',FR[4]); s.unclip(); s.clip([(30,219),(94,219),(94,291),(30,291)]); s.man(58,294,.1,'bust/Shirt',FR[3]); s.unclip(); [s.rec(x,218,64,74,None,s.w0,r=7) for x in X]
    s.box([(324,218),(346,218),(356,300),(324,300)],s.sky2,s.w0); s.ell(364,362,7,9,s.cream,2); s.glow(372,362,60,s.glow_c,.7); 
    for x in(92,288): s.ell(x,402,30,30,s.ink,2); s.ell(x,402,14,14,s.cream,2)
    [s.ln([(-4,y),(30+y%23,y)],2.6,s.lite if s.nt else s.ink,a=.8) for y in(250,336,372)]
def car(s):
    s.world(300,392,292,168,28); s.th=='vice' and (s.palm(40,404,180,14),s.palm(364,402,220,-22)); s.th=='fl' and s.rail(398,36); s.shade(196,438,170,8)
    col=dict(vice=s.acc2,sky=s.acc,fl='#2f6b57' if not s.nt else '#3b7f68')[s.th]; q=.128
    s.shp([(222,326),(236,276),(243,276),(238,326)],mix(s.lite,s.sky,.4),2.2,smooth=False,a=.8); s.man(166,262,q,'bust/Shirt' if s.th!='fl' else 'bust/BlazerBlackTee',face='Cute'); s.rec(66,300,56,34,s.wood,s.w0,r=5); s.rec(82,292,24,9,None,2.2,r=4)
    s.shp([(12,372),(18,338),(60,326),(128,326),(136,344),(212,344),(222,324),(300,328),(356,342),(378,366),(378,402),(360,414),(24,414),(12,400)],col,s.w0+.4); s.ln([(134,346),(140,408)],2); s.ln([(218,346),(212,408)],2); s.ln([(148,362),(164,362)],3); s.ln([(20,392),(370,392)],2,s.cream); s.ell(366,366,8,9,s.cream,2); s.glow(382,366,90,s.glow_c,.7)
    s.ell(204,330,13,19,None,3.2,rot=.35)
    for x in(82,306): s.ell(x,412,31,31,s.ink,2); s.ell(x,412,16,16,s.cream,2.2); [s.ln([(x,412),(x+14*math.cos(a),412+14*math.sin(a))],1.7) for a in(0,1.26,2.5,3.77,5.03)]
    [s.ln([(-6,y),(18+y%17,y)],2.6,s.lite if s.nt else s.ink,a=.8) for y in(280,304,350)]
def bike(s):
    outside(s); s.shade(196,446,130,7); s.man(170,190,.108,'sitting/Bike',face='Cute',cols=dict(D=s.acc2 if s.th!='sky' else s.cool,J=s.ro['cl']['J'],T=s.cream if s.th!='fl' else s.acc2)); [s.ln([(6+i*5,y),(44+i*9,y-1)],2.6,s.lite if s.nt else s.ink,a=.8) for i,y in enumerate((250,276,304))]
def ferry(s):
    W=s.VW; s.world(286,900,300,170,30,ground=False); s.rec(-20,286,W+40,600,s.water,0,line=False); s.ln([(-10,286),(400,287)],1.8)
    for _ in range(26): x,y=s.R.uniform(0,390),s.R.uniform(296,400); l=s.R.uniform(10,28); s.ln([(x,y),(x+l*.5,y-2.4),(x+l,y)],1.9,s.waterl,a=.8)
    for i in range(6): s.ln([(280-i*3,294+i*12),(320+i*3,294+i*12)],2.4,s.moon if s.nt else s.waterl,a=.9)
    s.boat(70,300,.9); [s.ln([(x-13,y-5),(x-5,y-9),(x,y),(x+6,y-9),(x+14,y-4)],2.6,s.lite if s.nt else s.ink) for x,y in((96,166),(142,140),(248,132))]
    s.rec(-20,428,W+40,600,s.wood,s.w0); [s.ln([(x,430),(195+(x-195)*2.6,844)],1.5,s.wood2) for x in range(-20,420,32)]
    s.shade(190,446,56); s.man(190,196,.124,'standing/ShirtPantsWB'); c=s.cream if not s.nt else mix(s.cream,s.water,.18)
    for y in(330,366,398): s.ln([(-10,y),(108,y)],4.6,c,taper=1); s.ln([(272,y),(400,y)],4.6,c,taper=1)
    for x in(12,60,106,274,322,372): s.ln([(x,326),(x,430)],4.6,c,taper=1)
    s.ell(326,372,25,25,s.acc2,s.w0); s.ell(326,372,12,12,s.water,s.w0); [s.shp([(326+13*math.cos(a-.28),372+13*math.sin(a-.28)),(326+24*math.cos(a-.24),372+24*math.sin(a-.24)),(326+24*math.cos(a+.24),372+24*math.sin(a+.24)),(326+13*math.cos(a+.28),372+13*math.sin(a+.28))],s.cream,1.5,smooth=False) for a in(.78,2.35,3.92,5.5)]
def pack(s):
    s.w0=2.5; s.room(400,(276,138,86,112)); s.rec(30,140,62,84,s.cream,s.w0); [ (s.rec(40,156+i*16,8,8,None,1.7),s.ln([(54,160+i*16),(80-(i%2)*7,160+i*16)],2),(i<2 and s.ln([(40,160+i*16),(44,164+i*16),(51,153+i*16)],2.4,s.leaf2))) for i in range(4)]
    s.shade(126,440,86,9); s.man(126,240,.15,'sitting/HandsBackWB')
    s.shp([(224,392),(236,300),(372,300),(384,392)],s.acc2,s.w0,smooth=False); s.shp([(236,384),(246,310),(362,310),(372,384)],s.cream,2,smooth=False); [s.ln([(262+i*28,312),(258+i*30,382)],1.4,s.sheet if not s.nt else mix(s.cream,s.ink,.25)) for i in range(4)]
    for x,y,w,h,c in((240,376,54,20,s.cool),(298,372,48,22,s.acc),(348,378,24,18,s.cream),(250,362,46,16,s.cream),(306,358,42,16,s.soft)): s.rec(x,y,w,h,c,s.w0*.9,r=6)
    s.box([(222,390),(386,390),(390,436),(218,436)],s.acc2,s.w0); s.ln([(222,412),(386,412)],2); s.rec(286,404,36,16,s.cream,2,r=5); s.ell(212,428,10,6,s.acc,2); s.shp([(26,434),(30,418),(58,420),(74,430),(72,438),(28,438)],s.cream,2.2); s.ln([(30,433),(72,433)],1.8)
def cinema(s):
    s.w0=2.5; s.bg(mix(s.wall,s.ink,.45) if s.nt else s.wall2); s.c.save(); s.path([(196,112),(-60,430),(450,430)]); s.c.set_source_rgba(*rgb(s.lite),.17); s.c.fill(); s.c.restore(); s.rec(172,98,48,28,s.ink,2,r=4); s.glow(196,120,60,s.lite,.8); s.ell(196,113,8,7,s.lite,1.6)
    def seat(x,y,k,c): s.shp([(x-42*k,y+80*k),(x-42*k,y-14*k),(x-30*k,y-34*k),(x,y-39*k),(x+30*k,y-34*k),(x+42*k,y-14*k),(x+42*k,y+80*k)],c,s.w0)
    for i,x in enumerate((40,118,196,274,352)): seat(x,226,.86,mix(s.soft2,s.ink,.30)); i in(0,1,3) and s.man(x+(i==3)*4,238,.105,'bust/Shirt',FR[(i+2)%6],flip=i>2)
    for i,x in enumerate((-8,94,196,298,400)): seat(x,320,1.15,s.soft2)
    s.man(140,284,.168,'bust/Shirt' if s.th!='fl' else 'bust/BlazerBlackTee',face='Awe'); s.man(252,290,.164,'bust/Sweater','ar',flip=True,face='Cute'); s.popcorn(197,392,1.05); [seat(x,424,1.35,s.soft) for x in(20,138,256,374)]; s.glow(196,560,330,s.lite,.30)
def show(s):
    s.w0=2.5; s.bg(mix(s.wall,s.ink,.35) if s.nt else s.sky2)
    for x,a,c in((70,.30,s.acc2),(150,.10,s.acc),(240,-.10,s.cool),(320,-.30,s.acc2)): s.c.save(); s.path([(x-6,128),(x+6,128),(x+math.tan(a)*300+60,360),(x+math.tan(a)*300-60,360)]); s.c.set_source_rgba(*rgb(c),.34); s.c.fill(); s.c.restore(); s.rec(x-9,114,18,16,s.ink,1.6,r=3)
    s.ln([(-10,114),(400,112)],5,s.ink,taper=1); s.rec(-10,262,410,30,s.wood,s.w0); s.man(196,196,.058,'standing/WalkingWB',FR[0]); s.ln([(214,262),(216,194)],2.4); s.ell(216,192,4,4,s.ink,1); s.ell(92,240,20,20,s.acc2,2.4); s.ell(120,248,13,13,s.acc,2.2); s.ln([(74,214),(94,212)],2.6); s.rec(286,214,44,48,s.ink,2,r=4); s.ell(308,228,8,8,s.cream,1.6); s.ell(308,247,11,11,s.cream,1.6)
    for _ in range(34): x,y=s.R.uniform(0,390),s.R.uniform(136,300); s.box([(x,y),(x+5,y+2),(x+3,y+7),(x-2,y+5)],s.R.choice((s.acc,s.acc2,s.cream,s.cool)),0,line=False)
    s.man(46,350,.145,'bust/PointingUp',FR[1],face='SmileLol',cols=dict(T='#ff7f9f')); s.man(352,354,.14,'bust/PointingUp',FR[3],flip=True,face='Cute',cols=dict(T='#8fbf7a')); s.man(186,312,.2,'bust/PointingUp',face='SmileLol',cols=dict(T=s.ro['cl']['T'],C=s.cream if s.th!='fl' else s.acc))
    dk=mix(s.wall,s.ink,.72) if s.nt else s.near
    for x,y,r in((-4,446,34),(64,452,30),(128,456,28),(196,452,30),(262,456,28),(326,450,32),(392,446,32)):
        s.shp([(x-r*1.5,520),(x-r*1.3,y+r*1.1),(x-r*.55,y+r*.75),(x-r*.62,y-r*.1),(x-r*.4,y-r*.62),(x,y-r*.78),(x+r*.42,y-r*.6),(x+r*.62,y-r*.05),(x+r*.55,y+r*.75),(x+r*1.3,y+r*1.1),(x+r*1.5,520)],dk,0,line=False)
    for x,y in((30,404),(100,414),(290,410),(356,402)): s.ln([(x,470),(x+3,y+14)],13,dk,taper=1); s.ell(x+4,y+8,9,10,dk,0,line=False); [s.ln([(x+4+d,y+6),(x+4+d*1.7,y-10)],4.4,dk,taper=.9) for d in(-6,-2,2,6)]
def dinner(s):
    s.w0=2.6; s.room(400,(146,142,98,124)); s.pendant(196,120,.01) if 0 else None; s.lights(112,16); s.man(94,270,.195,'bust/Shirt' if s.th!='fl' else 'bust/BlazerBlackTee',face='Cute'); s.man(300,274,.19,'bust/Dress' if s.th!='fl' else 'bust/BlazerBlackTee','ar',flip=True,face='Cute',cols=dict(C=s.ar['skin'])); s.glow(196,356,110,s.glow_c,.7)
    s.shp([(-10,398),(60,390),(196,387),(330,390),(400,398),(400,470),(-10,470)],s.cream,s.w0); [s.ln([(20+i*50,402),(14+i*50,466)],1.6,mix(s.cream,s.ink,.4)) for i in range(8)]
    s.rec(191,356,10,40,s.sheet,2); s.shp([(196,336),(201,348),(196,356),(191,348)],s.acc,2)
    for x in(96,298): s.ell(x,404,36,10,s.sheet,2.2); s.ell(x,402,20,6,s.acc2,2); s.ell(x+6,399,7,4,s.leaf,1.5)
    for x in(150,242): s.shp([(x-10,356),(x+10,356),(x+6,374),(x-6,374)],s.soft2,2); s.ln([(x,374),(x,394)],2.4); s.ln([(x-8,395),(x+8,395)],2.4)
def wedding(s):
    s.w0=2.3; s.bg(s.wall); s.glow(196,220,240,s.glow_c,.35); s.rec(-20,410,430,460,s.floor,0,line=False); s.rec(30,404,330,16,s.acc2,s.w0)
    for x in(40,336): s.rec(x,166,14,242,s.acc,s.w0); [s.ln([(x+1,180+i*22),(x+13,172+i*22)],2,s.acc2) for i in range(10)]
    s.shp([(20,168),(110,130),(196,112),(282,130),(372,168),(340,170),(196,142),(52,170)],s.acc2,s.w0,smooth=False); s.ell(196,107,7,8,s.acc,2)
    for x0 in range(58,340,34):
        l=5+int(4*abs((x0-196)/140)**1.0*1.6)
        for j in range(l): s.ell(x0,(148 if 110<x0<290 else 164)+j*9.5,5,4.8,s.acc if j%2 else '#ff8a3c',1.2,n=7)
    s.shade(136,446,56); s.shade(258,446,58); s.man(142,196,.124,'standing/BlazerPantsWB',face='Cute',cols=dict(J=s.cream,T=s.acc2,P=s.cream,C=s.acc,O=s.wood)); ar_stand(s,250,208,.121,True,1)
    for x in(16,374): s.shp([(x-13,440),(x-10,428),(x+10,428),(x+13,440)],s.wood,s.w0); s.shp([(x,406),(x+5,418),(x,427),(x-5,418)],s.acc,1.8); s.glow(x,416,46,s.glow_c,.8)
    [s.ell(s.R.uniform(60,330),s.R.uniform(424,446),3,2,s.acc,0,line=False,n=6) for _ in range(22)]
def comic(s):
    s.w0=2.4; s.room(408); s.ln([(-10,112),(400,110)],4,s.ink,taper=1)
    for x,w,c,t in((18,104,s.acc,0),(146,98,s.acc2,1),(268,106,s.cool,2)):
        s.ln([(x+14,112),(x+14,130)],1.8); s.ln([(x+w-14,112),(x+w-14,130)],1.8); s.rec(x,126,w,58,c,s.w0); cx,cy=x+w/2,155
        if t==0: P=[(cx+(24 if i%2 else 12)*math.cos(i*.3927),cy+(22 if i%2 else 11)*math.sin(i*.3927)) for i in range(16)]; s.shp(P,s.cream,2,smooth=False)
        elif t==1: s.shp([(cx+4,cy-22),(cx-14,cy+4),(cx-1,cy+4),(cx-6,cy+22),(cx+15,cy-6),(cx+2,cy-6)],s.acc,2,smooth=False)
        else: s.ell(cx,cy,19,17,s.cream,2); s.ell(cx-7,cy-3,3,4,s.ink,1); s.ell(cx+7,cy-3,3,4,s.ink,1); s.ln([(cx-8,cy+7),(cx,cy+10),(cx+8,cy+7)],2.2)
    s.man(48,268,.125,'bust/Hoodie',dict(FR[0],hair='Bear',skin='#d9a066')); s.man(342,268,.125,'bust/Thunder',dict(FR[3],hair='MohawkDino',skin='#8fbf7a'),flip=True,cols=dict(T=s.acc2,C=s.cream)); s.rec(-10,356,112,90,s.wood,s.w0); s.rec(296,356,104,90,s.wood,s.w0); s.books(36,356,3,.8); s.books(352,356,4,.8)
    s.shade(192,446,58); a=lambda X,Y:s.at(180,196,.124,X,Y); s.shp([a(250,560),a(620,560),a(900,1500),a(980,2360),a(520,2300),a(80,2380),a(-60,1500)],s.acc2,s.w0+.3); s.man(180,196,.124,'standing/PointingFingerWB',face='Driven',cols=dict(T=s.ro['cl']['T'],P=s.near if s.nt else s.mid)); 
    x,y=s.spot(180,196,.124,'standing/PointingFingerWB',3); s.ln([(x-1,y+10),(x+6,y-86)],7.5,s.acc,taper=1); s.ln([(x-10,y-6),(x+13,y-4)],6,s.ink,taper=1); s.shp([a(300,1000),a(400,960),a(500,1000),a(470,1120),a(400,1180),a(330,1120)],s.acc,2.2,smooth=False)
GROUPS=[('Every day',[('walk','Nothing on, just out'),('plan','Planning the day'),('work','Working'),('call','On a call'),('eat','Eating'),('steps','Steps'),('pushups','Push-ups and plank'),('gym','Gym'),('read','Reading'),('game','Gaming'),('home','Things around the house'),('rest','All done, resting'),('sleep','Good night')]),
 ('You two',[('date','Date day'),('dinner','Dinner'),('movie','Movie night together'),('apart','Movie night apart')]),
 ('Out and about',[('friends','Friends'),('cinema','Cinema'),('show','Concert or show'),('wedding','Wedding'),('comic','Comic con'),('pack','Packing'),('flight','Flight'),('train','Train'),('bus','Bus'),('car','Road trip'),('bike','Two-wheeler'),('ferry','Ferry')])]
ALL=[k for _,g in GROUPS for k,_ in g]
if __name__=='__main__':
    import sys; from multiprocessing import Pool
    names=ALL if sys.argv[1]=='all' else sys.argv[1].split(','); tm=sys.argv[2]; ths=sys.argv[3].split(','); cols=int(sys.argv[4]); G=globals()
    def one(a):
        th,n=a; s=St(th,tm,seed=7); G[n](s); im=paper(s.arr(),4); cv2.imwrite(f'out/{th}_{tm}_{n}.png',im); return cv2.resize(im[60:940],None,fx=.5,fy=.5,interpolation=3)
    import os; os.makedirs('out',exist_ok=True); J=[(t,n) for t in ths for n in names]
    with Pool(2) as p: R=p.map(one,J)
    while len(R)%cols: R.append(np.full_like(R[0],255))
    o=np.vstack([np.hstack(R[i:i+cols]) for i in range(0,len(R),cols)]); cv2.imwrite('t.png',o); print(o.shape)
