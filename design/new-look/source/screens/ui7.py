from ui6 import *
import ui2,ui5,ui6,math
# ------------------------------------------------ game touches on the panels
ROAD={'vice':'#2a1145'}
def bar(t,p,big=0):
    H=40 if big else 32; x=30 if big else 20; b=10 if big else 5; w=1
    if t=='vice': # a road, and his car is where you are
        return f'<div class="ab" style="left:{x}px;right:{x}px;bottom:{b}px;height:{H}px"><div class="ab" style="left:0;right:0;bottom:2px;height:9px;border-radius:9px;background:color-mix(in srgb,var(--ink) 24%,transparent)"></div><div class="ab" style="left:0;width:{p}%;bottom:2px;height:9px;border-radius:9px;background:var(--acc)"></div><div class="ab" style="left:8px;right:8px;bottom:5.5px;height:2px;background:repeating-linear-gradient(90deg,#fff8ee 0 9px,transparent 9px 19px);opacity:.85"></div><img src="{u("x_car")}" alt="" class="ab" style="left:calc({p}% - {30 if big else 24}px);bottom:4px;width:{62 if big else 50}px"></div>'
    if t=='sky': # a thread, and the spider climbs along it
        wd=500 if big else 322; D=f'M1 {H-16} Q{wd/2} {H-3} {wd-1} {H-16}'; sv=lambda c,w,o:f'<svg width="{wd}" height="{H}" style="display:block" aria-hidden="true"><path d="{D}" fill="none" stroke="{c}" stroke-opacity="{o}" stroke-width="{w}" stroke-linecap="round"/></svg>'
        y=H-16+13*2*(p/100)*(1-p/100)
        return f'<div class="ab" style="left:{x}px;width:{wd}px;bottom:{b}px;height:{H}px">{sv("var(--ink)",2.4,.38)}<div class="ab" style="left:0;top:0;width:{p}%;overflow:hidden">{sv("var(--acc)",3.4,1)}</div><img src="{u("x_spider")}" alt="" class="ab" style="left:calc({p}% - 15px);top:{y-15:.0f}px;width:{34 if big else 30}px"></div>'
    ticks=''.join(f'<i style="position:absolute;left:{i*2.5}%;bottom:0;width:1.6px;height:{13 if i%5==0 else 7}px;background:{"var(--acc)" if i*2.5<=p else "color-mix(in srgb,var(--ink) 38%,transparent)"}"></i>' for i in range(41))
    return f'<div class="ab" style="left:{x}px;right:{x+2}px;bottom:{b+3}px;height:22px">{ticks}<i style="position:absolute;left:calc({p}% - 5px);bottom:15px;width:11px;height:11px;background:#a3344b;box-shadow:0 0 0 1.6px #f9e4b1;transform:rotate(45deg)"></i></div>'
def gstack(t,C,h=112,big=0,b='Done'):
    if big: h=max(h,164)
    r=''
    for k,(ti,sub,p) in enumerate(C):
        r+=f'<div class="crd g k{k}" style="z-index:{3-k};height:{h}px"><div class="in"><div class="ab" style="left:{30 if big else 20}px;top:{24 if big else 15}px;right:{190 if big else 124}px"><p style="{B(t,18 if big else 15.5,600)};color:var(--soft)">{sub}</p><h2 style="{T(t,33 if big else 23)};margin-top:{4 if big else 2}px">{ti}</h2></div><div class="ab" style="right:{28 if big else 16}px;top:{28 if big else 18}px"><button class="wb nxt" style="height:{56 if big else 48}px;width:{140 if big else 92}px;{B(t,19 if big else 17,700)}">{b}</button></div>{bar(t,p,big) if p else ""}</div></div>'
    return f'<div class="stk n0" style="height:{h+20}px">{r}</div>'
def shape(t,s,p,ic):
    "one habit: a dial, a web, a bezel"
    d=p>=1; ok={'vice':'#12806f','sky':'#1f7a4d','fl':'#c08f3e'}[t]; c=s/2; dim='color-mix(in srgb,var(--ink) 30%,transparent)'
    if t=='vice':
        R=c-3
        if d: P=' '.join(f'{c+(s*.56 if i%2==0 else s*.33)*math.sin(i*math.pi/5):.1f},{c+1.5-(s*.56 if i%2==0 else s*.33)*math.cos(i*math.pi/5):.1f}' for i in range(10)); g=f'<polygon points="{P}" fill="#ffb52e" stroke="#ffb52e" stroke-width="5" stroke-linejoin="round"/>'
        else:
            L=2*math.pi*R*.75; a=math.radians(135+270*p); g=f'<circle cx="{c}" cy="{c}" r="{R}" fill="none" stroke="{dim}" stroke-width="5" stroke-linecap="round" stroke-dasharray="{L:.0f} 400" transform="rotate(135 {c} {c})"/>'+(f'<circle cx="{c}" cy="{c}" r="{R}" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round" stroke-dasharray="{L*p:.0f} 400" transform="rotate(135 {c} {c})"/><circle cx="{c+R*math.cos(a):.1f}" cy="{c+R*math.sin(a):.1f}" r="5" fill="#ff5f94" stroke="#fff8ee" stroke-width="2"/>' if p else '')
        col='#3a1138'
    elif t=='sky':
        H=[(c+(c-2.5)*math.cos(math.radians(60*i-90)),c+(c-2.5)*math.sin(math.radians(60*i-90))) for i in range(6)]; P=' '.join(f'{x:.1f},{y:.1f}' for x,y in H)
        g=''.join(f'<line x1="{c}" y1="{c}" x2="{x:.1f}" y2="{y:.1f}" stroke="{dim}" stroke-width="1.3"/>' for x,y in H) if not d else ''
        g+=f'<polygon points="{P}" fill="{ok if d else "none"}" stroke="{ok if d else dim}" stroke-width="4" stroke-linejoin="round"/>'+(f'<polygon points="{P}" pathLength="100" fill="none" stroke="var(--acc)" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="{p*100:.0f} 200"/>' if p and not d else '')
        col='#fff'
    else:
        g=''.join(f'<line x1="{c+(c-1)*math.cos(q):.1f}" y1="{c+(c-1)*math.sin(q):.1f}" x2="{c+(c-(8 if i%6==0 else 5.5))*math.cos(q):.1f}" y2="{c+(c-(8 if i%6==0 else 5.5))*math.sin(q):.1f}" stroke="{"var(--acc)" if i/24<p else dim}" stroke-width="2"/>' for i in range(24) for q in(math.radians(15*i-90),)); g+=f'<circle cx="{c}" cy="{c}" r="{c-10}" fill="{ok if d else "none"}" stroke="{ok if d else dim}" stroke-width="1.6"/>'; col='#2b1a04'
    return f'<span class="rw" style="position:relative;width:{s}px;height:{s}px;justify-content:center;margin:0 auto"><svg width="{s}" height="{s}" class="ab" style="left:0;top:0;overflow:visible" aria-hidden="true">{g}</svg><span style="position:relative;display:flex;{"color:"+col if d else ""}">{icon("check" if d else ic,(17 if t=="fl" else 20) if s<50 else 24,"bold" if d else IW[t])}</span></span>'
def ghab(t,st,s=44):
    r=''
    for (n,i),p in zip(((f'{st[0]*10:.1f}'.replace('.0','')+'k','sneaker-move'),('Push-ups','barbell'),('Plank','timer'),('Read','book-open')),st): r+=f'<button class="hb" style="width:78px;text-align:center">{shape(t,s,p,i)}<span style="display:block;margin-top:3px;{B(t,14,600)}">{n}</span></button>'
    return f'<div class="rw" style="justify-content:space-between">{r}</div>'
PI_=dict(vice='star',sky='lightning',fl='diamond')
def subline(t,sub,k=1):
    if t=='sky': return f'<p style="display:inline-block;margin-top:{7*k:.0f}px;background:#ffcf4a;color:#15233a;box-shadow:0 0 0 2px #15233a,3px 3px 0 1px #15233a55;padding:2px 9px 3px;transform:rotate(-1.4deg);{B(t,15.5*k,700)}">{sub}</p>'
    if t=='fl': return f'<p class="rw" style="gap:9px;margin-top:{5*k:.0f}px;{B(t,16*k,600)}"><i style="width:8px;height:8px;background:var(--acc);transform:rotate(45deg)"></i>{sub}</p>'
    return f'<p style="{B(t,16.5*k,600)};margin-top:4px">{sub}</p>'
def ghead(t,title,sub,pts='1,240'):
    return f'<div class="ab" style="left:24px;right:18px;top:46px"><div class="rw" style="justify-content:space-between;align-items:flex-start"><h1 style="{H(t,38)};white-space:nowrap">{title}</h1>'+(f'<button class="rw g pill hb" aria-label="{pts} points. Open your page" style="gap:7px;height:40px;padding:0 14px;margin-top:2px;{B(t,16,700)}"><span style="display:flex;color:var(--acc)">{icon(PI_[t],17,"fill")}</span>{pts}</button>' if pts else '')+f'</div>{subline(t,sub)}</div>'
for m_ in(ui6,):
    m_.gstack,m_.ghab,m_.ghead=gstack,ghab,ghead
def hday(t,i,n=0,name=None,rows=1.0,force=None):
    sc,tm,ck,sub,ti,su,p,L,st,_=DAY[i]; tm=force or tm; m='day' if tm=='day' else 'night'
    b=ghead(t,'Friday 25' if i==9 else 'Thursday 24',sub)+f'<div class="ab" style="left:14px;right:14px;top:446px">{ui6.hcard(t,i,n)}</div>'
    b+=f'<div class="ab g" style="left:14px;right:14px;top:588px;height:168px;padding:4px 0 0"><div style="padding:0 20px;height:74px;opacity:{rows}">{grow(t,L,37)}</div><div style="padding:9px 8px 0">{ghab(t,st,44)}</div></div>'
    return hfull(t,m,b+gnav(t),name or f's_{t}_{tm}_{sc}',clock=ck)
def hlate(t):
    b=ghead(t,'Thursday 24','2 things left')+f'<div class="ab" style="left:14px;right:14px;top:446px">{gstack(t,[("Finish the site copy","Now, 24 min left",52),("Pack for Alibaug","Then",None),("Read 10 pages","Then",None)])}</div>'
    b+=f'<div class="ab g" style="left:14px;right:14px;top:588px;height:168px;padding:4px 0 0"><div style="padding:0 20px;height:74px">{grow(t,[("22:30","Pack for Alibaug"),("Then","Read 10 pages")],37)}</div><div style="padding:9px 8px 0">{ghab(t,(1,1,1,0),44)}</div></div>'
    return hfull(t,'night',b+gnav(t),f's_{t}_night_work',clock='21:41')
ui6.hday,ui6.hlate=hday,hlate
def b_h3(): return board('Today on your phone','The same Ro everywhere. Each world dresses him, and shows progress, in its own way.',[(cap('Vice Nights','Your task is a road. Habits light up as stars'),hlate('vice')),(cap('Skyline','Your task is a thread. Habits are webs'),hday('sky',5)),(cap('First Light','Your task is a dial. Habits are bezels'),hday('fl',6))],1410,1160)
ui2.BOARDS['h3']=(b_h3,1410,1160)
# laptop: brief line under the date follows the world too
_hl=ui6.hlap
def hlap(t,*a,**k):
    s=_hl(t,*a,**k); m=re.search(r'<p style="[^"]*;margin-top:3px">([^<]*)</p>',s); return s.replace(m.group(0),subline(t,m.group(1),1.1),1)
ui6.hlap=hlap

WL=dict(vice='#3d1c57',sky='#1d315c',fl='#1f3f45'); AC=dict(vice='#ffc08f',sky='#ffcf4a',fl='#f0c878')
def vars_(t): return f'--ink:#fff8f0;--soft:{ {"vice":"#ffd9c4","sky":"#cfdcf2","fl":"#f3dcb4"}[t]};--acc:{AC[t]};color:#fff8f0;font-family:{BF[t]},sans-serif'
def spr(n,w,ex=''): return f'<img src="{u("x_"+n)}" alt="" style="width:{w}px;{ex}">'
def burst(n,R,r,cx,cy): return ' '.join(f'{cx+(R if i%2==0 else r)*(1+.10*math.sin(i*2.4))*math.sin(i*math.pi/n):.1f},{cy-(R if i%2==0 else r)*(1+.10*math.sin(i*2.4))*math.cos(i*math.pi/n):.1f}' for i in range(2*n))
def donebadge(t,k=1):
    if t=='vice': P=' '.join(f'{60+(58 if i%2==0 else 34)*math.sin(i*math.pi/5):.1f},{62-(58 if i%2==0 else 34)*math.cos(i*math.pi/5):.1f}' for i in range(10)); return f'<svg width="{120*k}" height="{120*k}" viewBox="0 0 120 120" style="overflow:visible"><polygon points="{P}" fill="#ffb52e" stroke="#ff5f94" stroke-width="6" stroke-linejoin="round"/><text x="60" y="73" text-anchor="middle" font-family="Sansita Swashed" font-weight="700" font-size="30" fill="#3a1138">+40</text></svg>'
    if t=='sky': return f'<svg width="{150*k}" height="{120*k}" viewBox="0 0 150 120" style="overflow:visible"><polygon points="{burst(11,72,46,75,60)}" transform="translate(4 5)" fill="#15233a"/><polygon points="{burst(11,72,46,75,60)}" fill="#ffcf4a" stroke="#15233a" stroke-width="4" stroke-linejoin="round"/><text x="75" y="69" text-anchor="middle" font-family="Bowlby One" font-size="25" fill="#e8412f" stroke="#15233a" stroke-width="1" transform="rotate(-6 75 60)">Done!</text></svg>'
    return f'<svg width="{124*k}" height="{124*k}" viewBox="0 0 124 124" style="overflow:visible"><g transform="rotate(-13 62 62)" fill="none" stroke="#f0c878"><circle cx="62" cy="62" r="57" stroke-width="4"/><circle cx="62" cy="62" r="49" stroke-width="1.6"/><text x="62" y="70" text-anchor="middle" font-family="Bodoni Moda" font-weight="600" font-size="29" fill="#f0c878" stroke="none">Done</text><path d="M34 82H90M34 42H90" stroke-width="1.6"/></g></svg>'
def turn(t,w=270,h=206,k=.69):
    "one still from the moment the page turns"
    im=lambda n,ex='',l=0:f'<img src="{u(n)}" alt="" class="ab" style="left:{l}px;top:{-92*k:.0f}px;width:{390*k:.0f}px;{ex}">'; A,Bi=f's_{t}_night_work',f's_{t}_night_walk'
    if t=='vice': r=im(A)+f'<div class="ab" style="left:0;top:0;width:44%;height:100%;overflow:hidden">{im(Bi,l=-150)}</div>'+f'<img src="{u("x_cardrive")}" alt="" class="ab" style="left:20px;bottom:6px;width:216px">'
    elif t=='sky': r=im(A)+f'<div class="ab" style="left:0;top:0;width:100%;height:100%;clip-path:polygon(0 0,62% 0,36% 100%,0 100%)">{im(Bi,l=-96)}</div><svg class="ab" style="left:0;top:0" width="{w}" height="{h}"><path d="M{w*.62} -4L{w*.36} {h+4}" stroke="#15233a" stroke-width="17"/><path d="M{w*.62} -4L{w*.36} {h+4}" stroke="#fff" stroke-width="10"/></svg><img src="{u("x_swing")}" alt="" class="ab" style="left:104px;top:-8px;width:90px">'
    else: r=im(A)+f'<svg class="ab" style="left:0;top:0" width="{w}" height="{h}"><path fill="#0d1a1e" fill-rule="evenodd" d="M0 0H{w}V{h}H0ZM46 98a66 66 0 1 0 132 0a66 66 0 1 0 -132 0Z"/><circle cx="112" cy="98" r="68" fill="none" stroke="#f0c878" stroke-width="4"/>'+''.join(f'<line x1="{112+74*math.cos(q):.1f}" y1="{98+74*math.sin(q):.1f}" x2="{112+(84 if i%6==0 else 80)*math.cos(q):.1f}" y2="{98+(84 if i%6==0 else 80)*math.sin(q):.1f}" stroke="#f0c878" stroke-width="2"/>' for i in range(48) for q in(math.radians(7.5*i),))+'</svg>'
    return f'<div style="position:relative;width:{w}px;height:{h}px;overflow:hidden;border-radius:18px">{r}</div>'
HID=dict(vice=[('tower',34,'Painted egg'),('ufo',74,'Visitor at 2:00'),('jet',92,'Dog on a jet ski'),('gator',98,'Gator, new hat weekly')],sky=[('spider',54,'Drops in when you pause'),('mini',40,'Someone swings past'),('polas',74,'Photo of a good day'),('pizza',84,'Pizza on the ledge')],fl=[('case',72,'Weekly briefcase'),('lasers',100,'Laser hallway'),('coupe',108,'Getaway car'),('bow',70,'Tie comes loose at 20:00')])
def b_touch():
    r=''
    for t in('vice','sky','fl'):
        tile=lambda ti,x:f'<div style="width:270px"><div style="width:270px;height:206px;border-radius:18px;background:#ffffff14;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden">{x}</div><p style="{B(t,17,600)};margin:11px 4px 0;line-height:1.3">{ti}</p></div>'
        say=dict(vice=('Your task is a road and his car is you','Dials fill up, then turn into stars','He drives the next picture in','Hidden in the pictures','A star when you finish'),sky=('Your task is a thread and the spider climbs it','Webs that fill as you go','He swings to the next comic panel','Hidden in the pictures','A comic burst when you finish'),fl=('Your task is a dial with a red marker','Watch bezels that turn gold','A lens closes and opens on the next','Hidden in the pictures','A stamp when you finish'))[t]
        A=f'<div style="position:relative;width:230px;height:60px;transform:scale(1.02)">'+bar(t,62).replace('left:20px;right:20px','left:0;right:0').replace('left:20px;right:22px','left:0;right:0').replace('left:20px;width:322px','left:0;width:230px').replace('width="322"','width="230"').replace('Q161.0','Q115').replace(' 321 ',' 229 ')+'</div>'
        S=f'<div class="rw" style="gap:15px">{shape(t,62,0.0,"book-open")}{shape(t,62,.62,"sneaker-move")}{shape(t,62,1,"barbell")}</div>'
        G='<div style="display:grid;grid-template-columns:1fr 1fr;width:100%;height:100%;padding:8px 6px 8px">'+''.join(f'<div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;overflow:hidden">{spr(n,w,"max-height:62px;object-fit:contain")}<span style="font-size:13px;font-weight:600;text-align:center;line-height:1.1;height:28px">{l}</span></div>' for n,w,l in HID[t])+'</div>'
        r+=f'<div class="gx {t} dk" style="{vars_(t)};background:{WL[t]};border-radius:30px;padding:26px 30px 28px;margin-top:22px"><h3 style="{H(t,32)};margin-bottom:18px">{NAME[t]}</h3><div style="display:flex;gap:17px">{tile(say[0],A)}{tile(say[1],S)}{tile(say[2],turn(t))}{tile(say[3],G)}{tile(say[4],donebadge(t))}</div></div>'
    return f'<div class="nl" style="box-sizing:border-box;width:1600px;height:1330px;padding:50px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">What makes each world feel like its game</h2><p style="font-size:19px;color:#5d5568;margin-top:8px">All drawn by us. No game names, logos or characters.</p>{r}</div>'
# ------------------------------------------------ watch
def ang(h): return math.radians(210+(h-9)/17*300-90)
def wface(t,scene,clock,date,nxt,left,steps,now,dots,off=0,hearts=0,name=None):
    R=205; C=225; pt=lambda h,r=R:(C+r*math.cos(ang(h)),C+r*math.sin(ang(h))); acc=AC[t]; g=''
    arc=lambda a,b,r=R:(lambda p,q:f'M{p[0]:.1f} {p[1]:.1f}A{r} {r} 0 {1 if (b-a)/17*300>180 else 0} 1 {q[0]:.1f} {q[1]:.1f}')(pt(a,r),pt(b,r)); dim='#6d6684'
    if off:
        g+=f'<path d="{arc(9,26)}" fill="none" stroke="{dim}" stroke-width="2.4" stroke-dasharray="3 12"/>'; x,y=pt(now); g+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="{acc}" opacity=".85"/>'+''.join(f'<circle cx="{pt(h)[0]:.1f}" cy="{pt(h)[1]:.1f}" r="4.5" fill="none" stroke="{dim}" stroke-width="2.4"/>' for h,k in dots if h>now)
        tx=f'<div class="ab" style="left:0;right:0;top:158px;text-align:center;color:#cfc9de"><p style="{H(t,86)};font-weight:{ {"vice":700,"sky":400,"fl":600}[t]}">{clock}</p><p style="{B(t,24,600)};margin-top:12px;color:#8f88a6">{nxt}</p></div><div class="ab rw" style="left:0;right:0;bottom:34px;justify-content:center;gap:8px;color:#7a7391;{B(t,20,600)}">{icon("battery-high",24)}64%</div>'
        return f'<div class="gx {t}" style="position:relative;width:450px;height:450px;border-radius:50%;overflow:hidden;background:#000;font-family:{BF[t]},sans-serif"><svg class="ab" style="left:0;top:0" width="450" height="450">{g}</svg>{tx}</div>'
    ink={'vice':'#2a1145','sky':'#0e1c38','fl':'#17262a'}[t]
    if t=='vice':
        g+=f'<circle cx="225" cy="225" r="208" fill="none" stroke="{ink}" stroke-width="36"/><path d="{arc(9,now)}" fill="none" stroke="{acc}" stroke-width="10" stroke-linecap="round"/><path d="{arc(9,26)}" fill="none" stroke="#fff8ee" stroke-width="2.6" stroke-dasharray="11 11" opacity=".9"/>'
    elif t=='sky':
        g+=f'<circle cx="225" cy="225" r="208" fill="none" stroke="{ink}" stroke-width="36"/>'+''.join(f'<path d="M{pt(9+i*17/24,190)[0]:.1f} {pt(9+i*17/24,190)[1]:.1f}L{pt(9+i*17/24,224)[0]:.1f} {pt(9+i*17/24,224)[1]:.1f}" stroke="#dfe9ff" stroke-width="1.5" opacity=".6"/>' for i in range(25))
        for r in(196,216): g+=''.join(f'<path d="M{pt(9+i*17/24,r)[0]:.1f} {pt(9+i*17/24,r)[1]:.1f}Q{pt(9+(i+.5)*17/24,r-7)[0]:.1f} {pt(9+(i+.5)*17/24,r-7)[1]:.1f} {pt(9+(i+1)*17/24,r)[0]:.1f} {pt(9+(i+1)*17/24,r)[1]:.1f}" fill="none" stroke="#dfe9ff" stroke-width="1.5" opacity=".6"/>' for i in range(24))
        g+=f'<path d="{arc(9,now)}" fill="none" stroke="{acc}" stroke-width="5" stroke-linecap="round"/>'
    else:
        g+=f'<circle cx="225" cy="225" r="208" fill="none" stroke="{ink}" stroke-width="36"/><circle cx="225" cy="225" r="189.5" fill="none" stroke="#f0c878" stroke-width="2"/>'
        for i in range(69):
            h=9+i/4; big_=i%4==0; a,b=pt(h,221),pt(h,205 if big_ else 213); g+=f'<path d="M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}" stroke="{"#f0c878" if h<=now else "#f4eee4"}" stroke-opacity="{1 if h<=now else .5}" stroke-width="{3.4 if big_ else 1.8}"/>'
    for h,k in dots:
        x,y=pt(h)
        if t=='sky' or t=='vice' or 1: g+={'done':f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8" fill="#5ce0a4" stroke="{ink}" stroke-width="3"/>','next':f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9.5" fill="{ink}" stroke="#ffc23d" stroke-width="6"/>','later':f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6.5" fill="#fff" stroke="{ink}" stroke-width="3"/>'}[k]
    x,y=pt(now); d=math.degrees(ang(now))+90
    mk={'vice':f'<img src="{u("x_car")}" alt="" class="ab" style="left:{x-34:.0f}px;top:{y-13:.0f}px;width:68px;transform:rotate({d:.0f}deg) translateY(-7px)">','sky':f'<img src="{u("x_spider")}" alt="" class="ab" style="left:{x-21:.0f}px;top:{y-18:.0f}px;width:42px;transform:rotate({d+90:.0f}deg)">','fl':f'<div class="ab" style="left:{x-11:.0f}px;top:{y-11:.0f}px;width:22px;height:22px;transform:rotate({d:.0f}deg)"><svg width="22" height="22" viewBox="0 0 22 22" style="overflow:visible"><path d="M-2 -4H24L11 24Z" fill="#c8364e" stroke="#f9e4b1" stroke-width="3" stroke-linejoin="round"/></svg></div>'}[t]
    sun,moon=pt(9,205),pt(26,205); g+=f'<circle cx="{sun[0]:.1f}" cy="{sun[1]:.1f}" r="11" fill="#ffc23d" stroke="{ink}" stroke-width="3"/><g transform="translate({moon[0]:.1f} {moon[1]:.1f})"><circle r="11" fill="#fff0d2" stroke="{ink}" stroke-width="3"/><circle cx="4.5" cy="-3" r="8" fill="{ink}"/></g>'
    lt=scene.endswith('work'); tc='#241433' if lt and t=='vice' else '#15233a' if lt and t=='sky' else '#1c2b2e' if lt else '#fff8f0'; veil='255,250,243' if lt else {'vice':'36,16,58','sky':'14,28,56','fl':'16,34,40'}[t]
    tx=f'<div class="ab" style="left:0;right:0;top:0;height:230px;background:linear-gradient(180deg,rgba({veil},.9),rgba({veil},.72) 60%,transparent)"></div>'
    tt=f'<div class="ab" style="left:0;right:0;top:50px;text-align:center;color:{tc}"><p style="{B(t,19,700)}">{date}</p><p style="{H(t,68)};line-height:1;margin-top:2px">{clock}</p><p style="{B(t,20.5,700)};margin-top:7px">{nxt}</p></div><div class="ab rw" style="left:0;right:0;bottom:14px;justify-content:center;gap:6px;color:#fff8f0;{B(t,20,700)}">{icon("sneaker-move",22,"fill")}{steps}</div>'
    return f'<div class="gx {t}" style="position:relative;width:450px;height:450px;border-radius:50%;overflow:hidden;background:{ink};font-family:{BF[t]},sans-serif"><img src="{u(f"f_{t}_{scene}")}" alt="" class="ab" style="left:0;top:0;width:450px;height:450px">{tx}<svg class="ab" style="left:0;top:0" width="450" height="450">{g}</svg>{mk}{tt}</div>'
def watch(x,w=300):
    k=w/450; p=17
    return f'<div style="position:relative;width:{w+2*p}px;height:{w+2*p}px;border-radius:50%;background:linear-gradient(145deg,#3a3a42,#17171c);padding:{p}px;box-shadow:0 14px 34px #2a1c3a33"><div style="width:{w}px;height:{w}px;overflow:hidden;border-radius:50%"><div style="transform:scale({k:.4f});transform-origin:0 0">{x}</div></div></div>'
def b_watch():
    r=''; D1=[(9.75,'done'),(10.9,'done'),(13,'next'),(14,'later'),(18,'later'),(20,'later'),(21.5,'later')]; D2=[(9.75,'done'),(10.9,'done'),(13,'done'),(14,'done'),(18,'done'),(20,'next'),(21.5,'later')]
    for t in('vice','sky','fl'):
        F=[wface(t,'work','11:52','Thu 24 Dec','Lunch, 13:00','5 left','2,140',11.87,D1),wface(t,'steps','19:20','Thu 24 Dec','Dinner, 20:00','3 left','8,600',19.33,D2),wface(t,'date','20:15','Date day','Day 221 together','','10,320',20.25,[(19,'done'),(21.5,'later')]),wface(t,'work','11:52','','Lunch, 13:00','','',11.87,D1,off=1)]
        r+=f'<h3 style="font-size:24px;font-weight:700;margin:{26 if r else 30}px 0 14px">{NAME[t]}</h3><div style="display:flex;gap:28px">'+''.join(f'<div>{watch(f)}</div>' for f in F)+'</div>'
    cap_=''.join(f'<p style="width:334px;font-size:18px;font-weight:600;color:#5d5568;text-align:center">{x}</p>' for x in('At work','Out for steps','Date day','Wrist down'))
    return f'<div class="nl" style="box-sizing:border-box;width:1540px;height:1420px;padding:50px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">Watch faces in the new look</h2><p style="font-size:19px;color:#5d5568;margin-top:8px">Your day still runs round the edge from 9:00 to 2:00, with a dot for each plan. Inside, Ro does what you are doing.</p>{r}<div style="display:flex;gap:28px;margin-top:16px">{cap_}</div></div>'
# ------------------------------------------------ Windows pop-up
def pop(t,scene,ti,sub,p,step,nxt,h=576):
    k=360/390; hd=f'<div class="ab rw" style="left:14px;right:10px;top:10px;justify-content:space-between;height:34px"><span class="g rw pill" style="height:32px;padding:0 12px;gap:7px;{B(t,14.5,700)}"><span style="display:flex;color:var(--acc)">{icon(PI_[t],15,"fill")}</span>1,240</span><span class="g rw pill" style="height:32px;padding:0 5px;gap:2px"><button aria-label="Make it small" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center">{icon("minus",17,"bold")}</button><button aria-label="Hide for 30 minutes" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center">{icon("x",16,"bold")}</button></span></div>'
    card=f'<div class="ab g" style="left:12px;right:12px;top:318px;height:168px"><div style="padding:15px 18px 0"><p style="{B(t,15,600)};color:var(--soft)">{sub}</p><h2 style="{T(t,22)};margin-top:2px;white-space:nowrap">{ti}</h2><p style="{B(t,15,600)};margin-top:5px">{step}</p></div><div class="ab rw" style="left:16px;right:16px;bottom:14px;gap:8px"><button class="wb" style="flex:1;height:42px;padding:0;{B(t,16,700)}">Step done</button><button class="ob" aria-label="Pause" style="width:46px;height:42px;padding:0">{icon("pause",19,"fill")}</button><button class="ob" style="height:42px;padding:0 13px;{B(t,15.5,700)}">+10 min</button></div></div>'
    low=f'<div class="ab g" style="left:12px;right:12px;top:494px;height:{h-506}px;padding:5px 18px 0">{grow(t,nxt,25)}<div class="rw" style="height:30px;gap:8px;{B(t,15,600)};color:var(--soft)">{icon("pencil-simple",17)}Jot something down</div></div>'
    b=hfull(t,'night',hd+card+low,scene,w=360,h=h,status=False); b=re.sub(r'left:0;top:0;width:360px;height:\d+px;max-width:none',f'left:0;top:-90px;width:360px;height:779px;max-width:none',b,1)
    b=re.sub(r'<div class="ab" style="left:0;right:0;top:0;height:\d+px;background:linear-gradient[^>]*></div>','',b,1); return b.replace('class="ph ','class="ph pp ')
def mini(t,ti,sub,p):
    return f'<div style="position:relative;width:360px;height:98px"><div class="gx {t} dk" style="{vars_(t)};position:absolute;left:0;right:0;bottom:0;height:72px;background:{WL[t]};border-radius:{BR[t]}px;box-shadow:0 12px 30px #1a0f2a40,inset 0 0 0 1.5px #ffffff2b"><div style="position:absolute;left:104px;top:9px"><p style="{B(t,14,600)};color:var(--soft)">{sub}</p><p style="{T(t,18.5)};white-space:nowrap">{ti}</p></div><button class="wb" aria-label="Done" style="position:absolute;right:12px;top:14px;width:44px;height:44px;padding:0">{icon("check",21,"bold")}</button><div style="position:absolute;left:104px;right:70px;bottom:9px;height:4px;border-radius:4px;background:#ffffff33"><div style="width:{p}%;height:4px;border-radius:4px;background:var(--acc)"></div></div></div><img src="{u(f"head_{t}_ro")}" alt="" style="position:absolute;left:8px;bottom:0;height:92px"></div>'
def nudge(t,txt,a,b_):
    return f'<div class="gx {t} lt" style="position:relative;width:360px;font-family:{BF[t]},sans-serif;color:#241433;--ink:#241433;--soft:#5c4d62;--acc:#a8313f"><div style="background:#fffaf3;border-radius:{BR[t]}px;padding:16px 18px 16px;box-shadow:0 12px 30px #1a0f2a30"><p style="{B(t,17,600)};line-height:1.35">{txt}</p><div class="rw" style="gap:9px;margin-top:12px"><button class="wb" style="height:42px;padding:0 20px;{B(t,16,700)}">{a}</button><button class="ob" style="height:42px;padding:0 18px;{B(t,16,700)}">{b_}</button></div></div><div style="position:absolute;left:44px;bottom:-9px;width:20px;height:20px;background:#fffaf3;transform:rotate(45deg)"></div></div>'
def b_pop():
    X=[('vice','s_vice_night_work','Finish the site copy','24 min left',52,'Step 2 of 4: the About page',[('22:30','Pack for Alibaug')],'52 minutes in one go. Water and a stretch?'),('sky','s_sky_night_call','Client call','33 min left',30,'Ask about the launch date',[('17:30','Gym')],'You are free until 14:00. Reply to Pritika takes 10 minutes.'),('fl','s_fl_night_read','The Long Tide','5 of 10 pages',50,'Chapter 7',[('Last','Close the day')],'Gym at 17:30. Leave in 15 minutes.')]
    cs=''.join(f'<div style="width:360px"><h3 style="font-size:24px;font-weight:700">{NAME[t]}</h3><p style="font-size:17px;color:#5d5568;margin:3px 0 12px">Open</p>{pop(t,sc,ti,su,p,st,nx)}<p style="font-size:17px;color:#5d5568;margin:26px 0 4px">Small, so you can work</p>{mini(t,ti,su,p)}<p style="font-size:17px;color:#5d5568;margin:24px 0 10px">When it has something to say</p>{nudge(t,tx,a,b)}<div style="height:2px"></div>{mini(t,ti,su,p)}</div>' for (t,sc,ti,su,p,st,nx,tx),(a,b) in zip(X,(('Take 5','Not now'),('Start it','Later'),('Pack my bag','Not today'))))
    return f'<div class="nl" style="box-sizing:border-box;width:1410px;height:1300px;padding:50px 60px;background:#e9e4ec;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">The Windows pop-up in the new look</h2><p style="font-size:19px;color:#5d5568;margin:8px 0 28px">It stays on top while you work. Ro does what the task is, and the small one shows only his head.</p><div style="display:flex;justify-content:space-between">{cs}</div></div>'
# ------------------------------------------------ notifications
def note(t,ti,body,btn=(),when='now',old=0):
    ic=f'<img src="{u(f"head_{t}_ro")}" alt="" style="width:46px;height:46px;object-fit:cover;object-position:50% 12%;border-radius:50%;background:{ {"vice":"#ffd3bd","sky":"#ffdf8a","fl":"#d8e6d4"}[t]};flex:none">' if not old else '<div style="width:46px;height:46px;border-radius:50%;background:#d9d3dc;flex:none"></div>'
    bt=''.join(f'<span style="font-size:16px;font-weight:700;color:#a8313f;margin-right:26px">{b}</span>' for b in btn)
    return f'<div style="display:flex;gap:14px;background:{"#fff" if not old else "#efebee"};border-radius:22px;padding:15px 18px 15px 15px;margin-bottom:12px;box-shadow:{"0 6px 18px #2a1c3a14" if not old else "none"}">{ic}<div style="flex:1"><div style="display:flex;justify-content:space-between;gap:12px"><p style="font-size:17.5px;font-weight:700">{ti}</p><span style="font-size:14.5px;color:#7a7183;white-space:nowrap">{when}</span></div><p style="font-size:16.5px;color:#4d4558;line-height:1.36;margin-top:2px">{body}</p>{f"<p style=margin-top:9px>{bt}</p>" if btn else ""}</div></div>'
def b_note():
    old=note('vice','Life Tracker','Five minutes on Website copy. If it sucks, stop after five.',old=1,when='12:00')+note('vice','Life Tracker','The board\'s waiting. Pick the top card and roll.',old=1,when='13:30')+note('vice','Life Tracker','Quick one: open it, look at it, that counts as starting.',old=1,when='15:00')
    A=note('vice','Website copy in 10 minutes','First step: open last week\'s draft. You kept 90 minutes for it.',('Start now','Move 1 hour'),'11:20')+note('vice','Free until 14:00','Reply to Pritika takes about 10 minutes. It is the oldest thing on your list.',('Do it now','Tomorrow'),'12:10')+note('sky','Still on the client call?','It was meant to end at 14:45.',('Done','30 more minutes'),'14:55')+note('sky','1,400 steps to go','A 15 minute walk does it, with time to spare before dinner.',('I\'m walking',),'19:05')
    C=note('fl','Leave in 20 minutes','Dinner is at 20:00. You wanted to leave at 19:35.',('On my way',),'19:15')+note('fl','Two habits left','Push-ups and plank. Four minutes for both, and day 23 of your streak is safe.',('Start both','Skip today'),'22:15')+note('vice','That is everything for today','Five things done by 17:40. The evening is yours.',(),'17:40')+note('vice','Tomorrow already has 4 things','Client call is at 14:00. Want to pick your three big ones now?',('Pick three','In the morning'),'23:30')
    return f'<div class="nl" style="box-sizing:border-box;width:1600px;height:770px;padding:50px 60px;background:#f4eff3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">Notifications worth getting</h2><p style="font-size:19px;color:#5d5568;margin:8px 0 28px">Each one names the thing, says why now, and has a button. If there is nothing useful to say, it stays quiet.</p><div style="display:flex;gap:34px"><div style="width:400px"><h3 style="font-size:22px;font-weight:700;margin-bottom:14px;color:#6d6476">What you get today</h3>{old}</div><div style="width:506px"><h3 style="font-size:22px;font-weight:700;margin-bottom:14px">What you would get</h3>{A}</div><div style="width:506px;padding-top:41px">{C}</div></div></div>'
ui2.BOARDS.update(touch=(b_touch,1600,1330),watch=(b_watch,1540,1420),pop=(b_pop,1410,1300),note=(b_note,1600,770))

ui2.CSS+='.ph.pp{border-radius:22px!important}.gx.pp .g{border-radius:15px}.gx.sky.pp .g,.gx.fl.pp .g{border-radius:11px}.gx.pp .g.pill{border-radius:99px}'
MV=[('Tap Done','The card flies off. A star, a burst or a stamp pops up, and the points go up.'),('The next task','He drives in, swings in, or a lens opens on it.'),('Tick a habit','The dial fills and turns into a star, a web or a gold bezel, with a tiny tap you can feel.'),('Start a timer','Ro starts doing it. His car, the spider or the red marker moves along as time passes.'),('Pause too long','Ro looks at you and waves. In Skyline the spider drops in too.'),('Pull down','The sky moves a little, slower than the panels, so the picture feels deep.'),('Finish the day','He switches off the lamp, the windows go dark, and he sleeps.'),('Leave it alone','After 30 seconds everything stops moving, to save battery. Reduce motion keeps still pictures.')]
MG=[('work','vice','Types, coffee steams'),('steps','sky','Walks, the dog trots'),('bike','fl','Pedals, wheels turn'),('gym','vice','Lifts and breathes'),('game','vice','Leans in, thumbs busy'),('date','sky','Hand in hand'),('read','fl','Turns a page'),('show','vice','Everybody jumps')]
def b_move():
    g=''.join(f'<div style="width:345px"><img src="{u(f"m_{t}_{n}")}" alt="" style="width:345px;height:323px;border-radius:24px;display:block;object-fit:cover"><p style="font-size:18px;font-weight:600;margin:10px 4px 0">{c}</p></div>' for n,t,c in MG)
    r=''.join(f'<div style="width:345px"><p style="font-size:19px;font-weight:700">{a}</p><p style="font-size:17px;color:#4d4558;line-height:1.42;margin-top:4px">{b}</p></div>' for a,b in MV)
    return f'<div class="nl" style="box-sizing:border-box;width:1560px;height:1240px;padding:50px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">How things move</h2><p style="font-size:19px;color:#5d5568;margin:8px 0 26px">Ro has a small two-second loop for every situation. These pictures move.</p><div style="display:flex;flex-wrap:wrap;gap:22px 20px">{g}</div><h3 style="font-size:25px;font-weight:700;margin:34px 0 16px">When you touch something</h3><div style="display:flex;flex-wrap:wrap;gap:20px 20px">{r}</div></div>'
ui2.BOARDS['move']=(b_move,1560,1240)
_hl2=ui6.hlap
def hlap(t,*a,**k): return _hl2(t,*a,**k).replace(icon('star-four',17,'fill'),icon(PI_[t],17,'fill'),1)
ui6.hlap=hlap
IMS='left:0;top:0;width:390px;height:844px;max-width:none'
def _one(t,i):
    n=(i+1)%10; d,e=DAY[i],DAY[n]; a=hday(t,i,name=f'l_{t}_{d[0]}'); day=d[1]=='day'
    turn_=dict(vice=f'<img src="{u("x_cardrive")}" alt="" class="ab sp" style="left:-400px;top:276px;width:300px;max-width:none">',sky=f'<svg class="ab sg" width="390" height="844" style="left:0;top:0;display:none" aria-hidden="true"><path class="p1" stroke="#15233a" stroke-width="22"/><path class="p2" stroke="#fff" stroke-width="13"/></svg><img src="{u("x_swing")}" alt="" class="ab sp" style="left:-300px;top:60px;width:150px;max-width:none">',fl=f'<svg class="ab sg" width="390" height="452" style="left:0;top:0;display:none" aria-hidden="true"><path class="p1" fill="{"#f4eedd" if day else "#0d1a1e"}" fill-rule="evenodd"/><circle class="p2" cx="180" cy="270" r="0" fill="none" stroke="#f0c878" stroke-width="5"/></svg>')[t]
    a=a.replace('class="ab" style="left:0;top:0;width:390px;height:844px;max-width:none">',f'class="ab im1" style="{IMS}"><img src="{u(f"l_{t}_{e[0]}")}" alt="" class="ab im2" style="{IMS}">{turn_}',1)
    return a+f'<div class="ab bdg" style="left:{ {"vice":226,"sky":208,"fl":222}[t]}px;top:404px;z-index:20">{donebadge(t)}</div>'
def b_live(): return board('Try it','Press the button on any card. The pictures move, and each world turns the page its own way.',[(cap(NAME[t],s),f'<div class="seq" data-t="{t}">'+''.join(f'<div class="{"on" if i==0 else ""}">{_one(t,i)}</div>' for i in range(10))+'</div>') for t,s in(('vice','He drives to the next thing'),('sky','He swings to the next thing'),('fl','A lens opens on the next thing'))],1410,1130)
ui2.CSS=re.sub(r'\.seq \.im2\{transform:translateX\(100%\)\}.*?@media\(prefers-reduced-motion:reduce\)\{[^}]*\}\}','',ui2.CSS,flags=re.S)+'.seq .im2{opacity:0}.seq .bdg{opacity:0;pointer-events:none}.seq>div.go{pointer-events:none}'
ui2.BOARDS['live']=(b_live,1410,1130)
