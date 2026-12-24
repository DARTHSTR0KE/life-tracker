from ui4 import *
import ui2,ui4
P0,PH=74,76
BR={'vice':26,'sky':14,'fl':12}
FCSS='''
.gx .g{background:var(--gl);-webkit-backdrop-filter:blur(22px) saturate(1.25) brightness(var(--gb));backdrop-filter:blur(22px) saturate(1.25) brightness(var(--gb));box-shadow:inset 0 0 0 1px var(--ge)}
.gx.fl .g{box-shadow:inset 0 0 0 1.2px var(--gz)}.gx.sky .g{box-shadow:inset 0 0 0 1.5px var(--ge)}
.gx.vice .g{border-radius:26px}.gx.sky .g{border-radius:14px}.gx.fl .g{border-radius:12px}.gx .g.pill{border-radius:999px}.gx.sky .g.pill{border-radius:12px}.gx.fl .g.pill{border-radius:10px}
.gx .wb{display:inline-flex;align-items:center;justify-content:center;gap:9px;white-space:nowrap;background:#fff;color:#2a1330;border-radius:999px;transition:transform .16s cubic-bezier(.3,1.6,.5,1),box-shadow .16s,filter .12s}.gx .wb:active{transform:scale(.94)}
.gx.vice .wb{background:#fff8ee;box-shadow:0 2px 14px #ffb98a66}.gx.vice .wb:active{box-shadow:0 0 0 5px #ffd9a855,0 0 30px 8px #ffb98ecc}
.gx.vice.lt .wb{background:#3a1138;color:#fff2e4;box-shadow:0 0 0 1.5px #ffd9a8,0 3px 14px #ff9f7a66}.gx.vice.lt .wb:active{box-shadow:0 0 0 2px #fff2d8,0 0 26px 6px #ffb98ecc}
.gx.sky .wb{border-radius:12px;color:#15233a;box-shadow:inset 0 0 0 2.5px #15233a,0 4px 0 #15233a}.gx.sky .wb:active{transform:translateY(4px);box-shadow:inset 0 0 0 2.5px #15233a}
.gx.fl .wb{border-radius:10px;color:#2b1a04;background:linear-gradient(165deg,#f9e4b1,#dcb066 48%,#bf8d3d);box-shadow:inset 0 1px 0 #fff3cf,inset 0 -1.5px 0 #8a5c1e,0 4px 12px #1c2b2e40}.gx.fl .wb:active{filter:brightness(.92)}
.gx .ob{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;border-radius:999px;box-shadow:inset 0 0 0 2px currentColor;transition:transform .16s cubic-bezier(.3,1.6,.5,1)}.gx .ob:active{transform:scale(.94)}.gx.sky .ob{border-radius:12px}.gx.fl .ob{border-radius:10px;box-shadow:inset 0 0 0 1.5px currentColor}
.gx .crd{border-radius:inherit}
'''
ui2.CSS+=FCSS
def T(t,s,ex=''): return f'font-size:{s*BS[t]:.1f}px;font-weight:700;line-height:1.16;letter-spacing:-.2px;{ex}'
def isd(m): return m in('evening','night')
def full(t,m,body,w=390,h=844,img=None,sc=1.0,rx=930,at=230,gy=430,clock=None,shade='',status=True,x=None,extra=''):
    "picture fills everything; gy = where the ground line sits"
    dk=isd(m); ink='#fff8f0' if dk else TOK[t]['day'][0]; soft={'vice':'#ffd9c4','sky':'#cfdcf2','fl':'#f3dcb4'}[t] if dk else {'vice':'#5c4d62','sky':'#3f5168','fl':'#43575b'}[t]; acc={'vice':'#ffc08f','sky':'#ffcf4a','fl':'#f0c878'}[t] if dk else TOK[t]['day'][2]
    gl={'vice':'#3d1a4a4d','sky':'#1a254a59','fl':'#26202c59'}[t] if dk else '#ffffffa6'; gb='.80' if dk else '1.08'
    if m=='night': gl={'vice':'#1c123c66','sky':'#0c172e66','fl':'#10161e66'}[t]
    if t=='vice' and m=='night' and x is None: at=88
    X=x if x is not None else at-rx*sc; Y=gy-542*sc
    top=f'<div class="ab" style="left:0;right:0;top:0;height:{190 if h==844 else 230}px;background:linear-gradient(180deg,{"#24103ab0,#24103a66 55%,transparent" if dk else "#ffffff66,#ffffff2e 60%,transparent"})"></div>'
    st=f'<div class="ab rw" style="left:28px;right:24px;top:15px;justify-content:space-between;{B(t,14.5,600)}"><span>{clock or {"morning":"10:37","day":"15:40","evening":"18:44","night":"21:38"}[m]}</span>{icon("battery-high",21,"fill")}</div>' if status else ''
    return f'<div class="ph gx {t} {"dk" if dk else "lt"}" style="width:{w}px;height:{h}px;background:{PAGE[t][m]};color:{ink};--ink:{ink};--soft:{soft};--acc:{acc};--pg:{PAGE[t][m]};--gl:{gl};--nb:{'#fff8ee' if dk else ink};--nk:{'#2a1330' if dk else '#fff'};--gb:{gb};--ge:{"#ffffff30" if dk else "#ffffffb0"};--gz:{"#e8bf7880" if dk else "#b9833680"};font-family:{BF[t]},sans-serif;{extra}"><img src="{u(img or f"f_{t}_{m}")}" alt="" class="ab" style="left:{X:.0f}px;top:{Y:.0f}px;width:{1440*sc:.0f}px;height:{1340*sc:.0f}px;max-width:none">{top}{shade}{st}{body}</div>'
def ghead(t,title,sub,pts='1,240'):
    return f'<div class="ab" style="left:24px;right:18px;top:46px"><div class="rw" style="justify-content:space-between;align-items:flex-start"><h1 style="{H(t,38)};white-space:nowrap">{title}</h1>'+(f'<button class="rw g pill hb" aria-label="{pts} points. Open your page" style="gap:7px;height:40px;padding:0 14px;margin-top:2px;{B(t,16,700)}">{icon("star-four",17,"fill")}{pts}</button>' if pts else '')+f'</div><p style="{B(t,16.5,600)};margin-top:4px">{sub}</p></div>'
def gnav(t,act='Today'):
    r=''
    for n,i in(('Today','sun-horizon'),('Tasks','list-checks'),(None,None),('Us','heart'),('Shelf','books')):
        if not n: r+=f'<button class="wb" aria-label="Add a task" style="width:48px;height:48px;padding:0">{icon("plus",24,"bold")}</button>'; continue
        a=n==act; r+=f'<button style="width:62px;text-align:center;color:{"var(--acc)" if a else "var(--ink)"}">{icon(i,25,"fill" if a else IW[t])}<span style="display:block;{B(t,13,700 if a else 600)}">{n}</span></button>'
    return f'<div class="ab rw g" style="left:14px;right:14px;bottom:16px;height:66px;padding:0 8px;justify-content:space-between">{r}</div>'
def wb(t,l,w=None,h=48,ic=None,fs=17): return f'<button class="wb" style="height:{h}px;{f"width:{w}px;" if w else "padding:0 24px;"}{B(t,fs,700)}">{icon(ic,20,"bold") if ic else ""}{l}</button>'
def ob(t,l,w=None,h=48,fs=17): return f'<button class="ob" style="height:{h}px;{f"width:{w}px;" if w else "padding:0 20px;"}{B(t,fs,700)}">{l}</button>'
def gstack(t,C,h=100,big=0,b='Done'):
    r=''
    for k,(ti,sub,p) in enumerate(C):
        prog=f'<div class="ab" style="left:{30 if big else 20}px;right:{30 if big else 20}px;bottom:{26 if big else 0}px;height:{8 if big else 4}px;border-radius:8px;background:color-mix(in srgb,var(--ink) 20%,transparent)"><div style="width:{p}%;height:100%;border-radius:8px;background:var(--acc)"></div></div>' if p else ''
        r+=f'<div class="crd g k{k}" style="z-index:{3-k};height:{h}px"><div class="in"><div class="ab" style="left:{30 if big else 20}px;top:{26 if big else 20}px;right:{190 if big else 124}px"><p style="{B(t,18 if big else 15.5,600)};color:var(--soft)">{sub}</p><h2 style="{T(t,34 if big else 23)};margin-top:{5 if big else 3}px">{ti}</h2></div><div class="ab" style="right:{28 if big else 16}px;top:{30 if big else 26}px"><button class="wb nxt" style="height:{58 if big else 48}px;width:{132 if big else 92}px;{B(t,19 if big else 17,700)}">{b}</button></div>{prog}</div></div>'
    return f'<div class="stk n0" style="height:{h+20}px">{r}</div>'
FC=dict(morning=[('Reply to Pritika','Now, 8 min left',46),('Website copy','Next, at 11:30',None),('Lunch','At 13:00',None)],day=[('Edit the reel','Now, 50 min left',44),('Call the bank','Next, at 18:00',None),('Dinner','At 20:00',None)],evening=[('Call the bank','Now, 6 min left',40),('Dinner','Next, at 20:00',None),('Pack for Alibaug','At 21:30',None)],night=[('Pack for Alibaug','Now, 12 min left',40),('Plank','Then, 60 seconds',None),('Close the day','Last thing',None)])
FL_=dict(morning=[('11:30','Website copy'),('13:00','Lunch')],day=[('18:00','Call the bank'),('20:00','Dinner')],evening=[('20:00','Dinner'),('21:30','Pack for Alibaug')],night=[('Then','Plank'),('Last','Close the day')])
FS=dict(morning=('3 big things today',(.10,0,0,0)),day=('4 things left',(.62,1,0,.5)),evening=('3 things left',(.86,1,1,.5)),night=('Nearly done',(1,1,0,.7)))
def grow(t,L,h=40): return ''.join(f'<div class="rw" style="height:{h}px;{B(t,17,600)}"><span style="width:62px;color:var(--soft)">{a}</span><span>{b}</span></div>' for a,b in L)
def ghab(t,st,s=44):
    r=''; ok={'vice':'#12806f','sky':'#1f7a4d','fl':'#c08f3e'}[t]
    for (n,i),p in zip(((f'{st[0]*10:.1f}'.replace('.0','')+'k','sneaker-move'),('Push-ups','barbell'),('Plank','timer'),('Read','book-open')),st):
        c=2*3.14159*(s/2-3); d=p>=1
        r+=f'<button class="hb" style="width:78px;text-align:center"><span class="rw" style="position:relative;width:{s}px;height:{s}px;justify-content:center;margin:0 auto"><svg width="{s}" height="{s}" class="ab" style="left:0;top:0" aria-hidden="true"><circle cx="{s/2}" cy="{s/2}" r="{s/2-3}" fill="{ok if d else "none"}" stroke="{ok if d else "color-mix(in srgb,var(--ink) 26%,transparent)"}" stroke-width="4"/>'+('' if d or not p else f'<circle cx="{s/2}" cy="{s/2}" r="{s/2-3}" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="{c*p:.0f} {c:.0f}" transform="rotate(-90 {s/2} {s/2})"/>')+f'</svg><span style="position:relative;display:flex;{"color:"+("#fff" if t!="fl" else "#2b1a04") if d else ""}">{icon("check" if d else i,21,"bold" if d else IW[t])}</span></span><span style="display:block;margin-top:3px;{B(t,14,600)}">{n}</span></button>'
    return f'<div class="rw" style="justify-content:space-between">{r}</div>'
AT=dict(vice=165,sky=250,fl=235)
def ftoday(t,m,later=None,habs=True,pts='1,240'):
    sub,st=FS[m]
    b=ghead(t,'Thursday 24',sub,pts)+f'<div class="ab" style="left:14px;right:14px;top:446px">{gstack(t,FC[m])}</div>'
    b+=f'<div class="ab g" style="left:14px;right:14px;top:578px;height:{176 if habs is True else 92}px;padding:7px 0 0"><div style="padding:0 20px">{later or grow(t,FL_[m],39)}</div>'+(f'<div style="padding:10px 8px 0">{ghab(t,st,42)}</div></div>' if habs is True else '</div>'+habs)
    return full(t,m,b+gnav(t),at=AT[t])
def bars(n,k): return '<div class="ab" style="left:22px;right:22px;top:46px;display:flex;gap:5px">'+''.join(f'<span style="flex:1;height:4px;border-radius:4px;background:color-mix(in srgb,var(--ink) {95 if i<k else 30}%,transparent)"></span>' for i in range(n))+'</div>'
def low_shade(t,m,h=430,a='f0'):
    c={'vice':{'evening':'#3a1744','night':'#150f2e','day':'#fff3e2','morning':'#fff0e4'},'sky':{'evening':'#232c4c','night':'#0c1526','day':'#f3f7f9','morning':'#eef3f7'},'fl':{'evening':'#2a2530','night':'#10151c','day':'#f7f3e8','morning':'#f6f1e4'}}[t][m]
    return f'<div class="ab" style="left:0;right:0;bottom:0;height:{h}px;background:linear-gradient(180deg,{c}00,{c}{"b8" if h>400 else "a0"} 34%,{c}{a} 62%)"></div>'
def focus(t,m,ti,sub,n=6,k=4):
    b=bars(n,k)+f'<div class="ab" style="left:24px;right:24px;bottom:132px"><p style="{B(t,18,600)}">{sub}</p><h1 style="{H(t,45)};margin-top:4px">{ti}</h1></div><div class="ab" style="left:24px;right:24px;bottom:42px;display:flex;gap:12px">{wb(t,"Done",224,60,None,19)}{ob(t,"Later",106,60,18)}</div>'
    return full(t,m,b,sc=1.18,gy=560,at={'vice':88,'sky':210,'fl':200}[t],shade=low_shade(t,m))
def fchip(t,l,on=False,h=48): return f'<button class="{"wb" if on else "g pill hb"}" style="height:{h}px;padding:0 16px;{B(t,16.5,700 if on else 600)}">{l}</button>'
def ask(t,m,n,k,q,sub,body,go,back=None,clock=None,gy=300,img=None,ic='arrow-right',rx=930,sc=1.0):
    b=bars(n,k)+f'<div class="ab" style="left:24px;right:24px;top:{gy+36}px"><h1 style="{H(t,33)}">{q}</h1>'+(f'<p style="{B(t,17,600)};color:var(--soft);margin-top:7px">{sub}</p>' if sub else '')+f'</div><div class="ab" style="left:14px;right:14px;bottom:{120 if go else 40}px">{body}</div>'+(f'<div class="ab" style="left:14px;right:14px;bottom:36px;display:flex;gap:12px">{wb(t,go,362 if not back else 246,58,ic,18)}{ob(t,back,104,58,17) if back else ""}</div>' if go else '')
    return full(t,m,b,gy=gy,at=AT[t],sc=sc,rx=rx,clock=clock,img=img,shade=low_shade(t,m,600,'d8'))
def opt(t,ti,ex,on=0): return f'<div class="rw g" style="height:62px;padding:0 18px;margin-top:9px;gap:14px"><span style="flex:1"><span style="display:block;{B(t,18,700)}">{ti}</span>'+(f'<span style="{B(t,14.5,600)};color:var(--soft)">{ex}</span>' if ex else '')+f'</span>{tick(on,ti)}</div>'
def fslot(t,a,b,new=0,ex=''): return f'<div class="rw" style="height:50px;padding:0 16px;margin:0 -2px;{B(t,17.5,700 if new else 600)};{"background:var(--nb);color:var(--nk);border-radius:"+str(BR[t]-6)+"px" if new else ""}"><span style="width:64px;{"" if new else "color:var(--soft)"}">{a}</span><span style="flex:1">{b}</span><span style="{B(t,15,600)}">{ex}</span></div>'
def b_ftoday(): return board('Today on your phone','The scene is the screen. One thing to do, what comes after it, and your four habits. Press Done and the next one slides in.',[(cap('Vice Nights','Evening'),ftoday('vice','evening')),(cap('Skyline','Afternoon'),ftoday('sky','day')),(cap('First Light','Morning'),ftoday('fl','morning'))],1410,1130)
def b_ffocus(): return board('When you start something','Tap the task and everything else goes away. Just the picture, the time you have left, and Done.',[(cap('Vice Nights',''),focus('vice','night','Call the bank','6 minutes left')),(cap('Skyline',''),focus('sky','evening','Edit the reel','50 minutes left',7,5)),(cap('First Light',''),focus('fl','evening','Reply to Pritika','8 minutes left',6,2))],1410,1100)
def b_fday():
    R=''
    for t in('vice','sky','fl'):
        cells=''.join(f'<div style="width:304px"><p style="font-size:17px;font-weight:600;margin-bottom:10px">{n}</p><div style="width:304px;height:658px;overflow:hidden;border-radius:35px;box-shadow:0 14px 40px #2a1c3a22"><div style="transform:scale(.7795);transform-origin:0 0">{ftoday(t,m)}</div></div></div>' for m,n in(('morning','Morning, 10:37'),('day','Afternoon, 15:40'),('evening','Evening, 18:44'),('night','Night, 21:38')))
        R+=f'<div style="margin-top:44px"><h3 style="font-size:25px;font-weight:700;margin-bottom:14px">{NAME[t]}</h3><div style="display:flex;gap:26px">{cells}</div></div>'
    return f'<div class="nl" style="width:1414px;height:2560px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">Morning to night</h2><p style="font-size:19px;color:#5d5568;margin-top:8px;line-height:1.45">Everything stays in the same place. Only the light changes.</p>{R}</div>'
def fadd1(t,m):
    lab=lambda x:f'<p style="{B(t,16,600)};color:var(--soft);margin:20px 0 9px">{x}</p>'
    b=ghead(t,'Thursday 24','4 things left')+f'<div class="ab g" style="left:14px;right:14px;bottom:16px;height:452px;padding:24px 20px"><p style="{B(t,16,600)};color:var(--soft)">What needs doing?</p><p style="{T(t,29)};margin-top:8px;padding-bottom:12px;border-bottom:2.5px solid var(--ink)">Call the plumber<span style="display:inline-block;width:2.5px;height:28px;background:var(--acc);margin-left:3px;vertical-align:-4px"></span></p>{lab("How long, roughly?")}<div style="display:flex;gap:8px">{fchip(t,"10 min",1)}{fchip(t,"30 min")}{fchip(t,"1 hour")}</div>{lab("When?")}<div style="display:flex;gap:8px">{fchip(t,"Today",1)}{fchip(t,"This week")}{fchip(t,"Someday")}</div><div style="margin-top:24px">{wb(t,"Find me a time",322,56,"arrow-right",18)}</div></div>'
    return full(t,m,b,gy=360,at=AT[t])
def fadd2(t,m): return ask(t,m,2,2,'It fits at 16:40','Right after your reel',f'<div class="g" style="padding:8px 8px">{fslot(t,"15:00","Edit the reel")}{fslot(t,"16:40","Call the plumber",1,"10 min")}{fslot(t,"18:00","Call the bank")}{fslot(t,"20:00","Dinner")}</div><p style="{B(t,16,600)};text-align:center;margin-top:14px;color:var(--soft)">Hold and drag it to change the time</p>','Put it there','Not today',ic='check')
def fadd3(t,m):
    toast=f'<div class="ab rw" style="left:14px;right:14px;top:688px;height:58px;padding:0 8px 0 18px;justify-content:space-between;background:var(--ink);color:#fff;border-radius:{BR[t]}px"><span class="rw" style="gap:10px;{B(t,17,600)}">{icon("check-circle",24,"fill")}Added at 16:40</span><button style="height:44px;padding:0 14px;{B(t,17,700)}">Undo</button></div>'
    return ftoday(t,m,later=grow(t,[('16:40','Call the plumber')]).replace('style="','style="font-weight:700;',1)+grow(t,[('18:00','Call the bank')]),habs=toast)
def b_fadd(): return board('Adding a task','You type it. The app finds the first gap, shows you exactly where it lands, and puts it there.',[(cap('1. Say what it is','Two easy choices, already filled in'),fadd1('vice','day')),(cap('2. See where it lands','No guessing where a task went'),fadd2('vice','day')),(cap('3. It is in your day','With Undo, in case'),fadd3('vice','day'))],1410,1130)
def b_fplan():
    t,m='fl','morning'
    a=ask(t,m,3,1,'What matters most today?','Pick up to three',opt(t,'Website copy','due tomorrow',1)+opt(t,'Edit the event reel','from yesterday',1)+opt(t,'Call the bank','this week',1)+opt(t,'Reply to Pritika','noted last night'),'Next',clock='11:02',gy=250)
    b_=ask(t,m,3,2,'How long will the website copy take?','A rough guess is fine','<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+''.join(f'<button class="{"wb" if o else "g hb"}" style="height:84px;{B(t,22,700)}{";border-radius:12px" if o else ""}">{l}</button>' for l,o in(('15 min',0),('30 min',0),('1 hour',1),('2 hours',0)))+'</div>','Next',clock='11:02',gy=330)
    c=ask(t,m,3,3,'Here is your day','3 hours of work, 5 hours free',f'<div class="g" style="padding:8px">{fslot(t,"11:15","Website copy",0,"1 hour")}{fslot(t,"13:00","Lunch")}{fslot(t,"14:00","Client call",0,"calendar")}{fslot(t,"15:00","Edit the event reel",0,"1 hr 30")}{fslot(t,"18:00","Call the bank",0,"10 min")}{fslot(t,"20:00","Dinner")}</div>','Start with Website copy',clock='11:03',gy=230,ic='play')
    return board('Plan your day','At 11:00 it asks you three small questions, one screen at a time. Then your day is ready.',[(cap('1. Choose',''),a),(cap('2. Give it a length',''),b_),(cap('3. Done',''),c)],1410,1100)
def b_fclose():
    t,m='vice','night'; ch=lambda s:'<div style="display:grid;gap:10px">'+''.join(f'<button class="{"wb" if x==s else "g hb"}" style="width:100%;height:60px;{B(t,18.5,700)}">{x}</button>' for x in('Tomorrow','This week','Let it go'))+'</div>'
    a=ask(t,m,3,1,'Update the tracker','You did not get to it. Where should it go?',ch('Tomorrow'),'',clock='23:41',gy=430)
    b_=ask(t,m,3,2,'Order the present','And this one?',ch('This week'),'',clock='23:41',gy=430)
    r=lambda i,x,y:f'<div class="rw" style="height:48px;gap:14px">{icon(i,26,IW[t],"var(--acc)")}<span style="{B(t,18.5,700)}">{x}<span style="{B(t,16.5,600)};color:var(--soft);padding-left:8px">{y}</span></span></div>'
    c=ask(t,m,3,3,'You did five things','',f'<div class="g" style="padding:10px 20px">{r("star-four","130 points","today")}{r("flame","6 days","in a row")}{r("sneaker-move","10,240","steps")}</div><p style="{B(t,17,600)};margin:18px 10px 0">Tomorrow starts with the tracker, at 11:00.</p>','Good night',clock='23:42',gy=430,ic='moon-stars')
    return board('Close the day','One thing at a time. Tap where it goes and the next one comes up. No list of what you missed.',[(cap('1. First one',''),a),(cap('2. Next one',''),b_),(cap('3. Good night',''),c)],1410,1100)
def ftl(t,ti,ex,star=0): return f'<div class="rw" style="height:57px;gap:14px">{tick(0,ti)}<span style="flex:1"><span style="display:block;{B(t,17.5,700)}">{ti}</span><span style="{B(t,14.5,600)};color:var(--soft)">{ex}</span></span>{icon("star",20,"fill","var(--acc)") if star else ""}</div>'
def ftasks(t,m):
    tb=''.join(f'<button class="{"wb" if x=="This week" else "hb"}" style="flex:1;height:44px;{B(t,16.5,700 if x=="This week" else 600)}">{x}</button>' for x in('Today','This week','Someday'))
    b=ghead(t,'Tasks','5 this week')+f'<div class="ab g rw" style="left:14px;right:14px;top:290px;height:54px;padding:0 5px;gap:4px">{tb}</div><div class="ab g" style="left:14px;right:14px;top:354px;padding:10px 18px">{ftl(t,"Pack for Alibaug","2 hours, in 4 steps",1)}{ftl(t,"Finish the site copy","before Sunday",1)}{ftl(t,"Order the present","10 min")}{ftl(t,"Pay the electricity bill","before Monday")}{ftl(t,"Clean up the photo folder","45 min")}</div><button class="ab g rw" style="left:14px;right:14px;top:674px;height:62px;padding:0 18px;gap:12px;{B(t,17,700)}">{icon("note-pencil",25,IW[t],"var(--acc)")}3 quick notes to sort{icon("caret-right",18,"bold",st="margin-left:auto")}</button>'
    return full(t,m,b+gnav(t,'Tasks'),gy=278,at=AT[t],sc=.86)
def fus(t,m):
    P={'vice':('Dinner by the beach','Saturday, 20:00'),'sky':('Photo walk, pizza','Saturday, 18:30'),'fl':('Black tie by the bay','Saturday, 20:00')}[t]
    C=[(P[0],P[1],None),('Movie night','Saturday 26, 21:30',None),('Alibaug','18 January, 2 nights',None)]
    b=ghead(t,'Us','221 days together')+f'<div class="ab" style="left:14px;right:14px;top:526px">{gstack(t,C,b="Open")}</div><div class="ab g" style="left:14px;right:14px;top:656px;height:92px;padding:6px 20px">{grow(t,[("10 Jan","Pritika&#39;s birthday"),("18 Jan","Alibaug, 2 nights")]).replace("width:62px","width:74px")}</div>'
    return full(t,m,b+gnav(t,'Us'),gy=512,sc=1.2,img=f'f_{t}_us',rx=816 if t=='vice' else 930,at=160 if t=='vice' else 190)
def fcover(k,x,y,sc,ti): return f'<div style="position:relative;width:92px;height:128px;flex:none;border-radius:10px;overflow:hidden;box-shadow:0 6px 16px #1a102055"><img src="{u(k)}" alt="" class="ab" style="left:{x}px;top:{y}px;width:{1440*sc:.0f}px;max-width:none"><div class="ab" style="left:0;right:0;top:0;height:64px;background:linear-gradient(180deg,#000a,transparent)"></div><p class="ab" style="left:10px;right:6px;top:9px;color:#fff;font-weight:700;font-size:15px;line-height:1.15">{ti}</p></div>'
def fshelf(t,m):
    def it(c,a,b,p,q): return f'<div class="g rw" style="padding:14px;gap:16px;margin-top:10px;align-items:stretch">{c}<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:2px 4px 0 0"><div><h2 style="{T(t,21)}">{a}</h2><p style="{B(t,15.5,600)};color:var(--soft);margin-top:3px">{b}</p><div style="height:6px;border-radius:6px;margin-top:10px;background:color-mix(in srgb,var(--ink) 20%,transparent)"><div style="height:6px;border-radius:6px;width:{p}%;background:var(--acc)"></div></div></div><div>{wb(t,q,None,44,None,16)}</div></div></div>'
    b=ghead(t,'Shelf','5 finished this year')+f'<div class="ab" style="left:14px;right:14px;top:300px">{it(fcover("f_sky_night",-300,-120,.46,"Low Orbit"),"Low Orbit","12 of 30 hours",40,"+30 min")}{it(fcover("f_fl_day",-20,-110,.46,"The Long Tide"),"The Long Tide","Page 142 of 320",44,"+5 pages")}<div class="g" style="margin-top:10px;padding:4px 20px">{grow(t,[("Next","Paper Moons"),("Then","Small Hours")])}</div></div>'
    return full(t,m,b+gnav(t,'Shelf'),gy=290,at=AT[t],sc=.88)
def fme(t,m):
    ln=lambda i,a,b:f'<button class="rw" style="height:52px;width:100%;gap:14px;text-align:left">{icon(i,25,IW[t],"var(--acc)")}<span style="flex:1;{B(t,17.5,700)}">{a}</span><span style="{B(t,15.5,600)};color:var(--soft)">{b}</span>{icon("caret-right",17,"bold")}</button>'
    b=ghead(t,'You','Level 3',None)+f'<div class="ab g" style="left:14px;right:14px;top:332px;height:148px;padding:18px 20px"><p style="{B(t,15.5,600)};color:var(--soft)">Saving for a new game</p><p style="{T(t,44)};margin-top:4px">1,240<span style="{B(t,17,600)};color:var(--soft);letter-spacing:0;padding-left:8px">of 4,000 points</span></p><div style="height:9px;border-radius:9px;margin-top:18px;background:color-mix(in srgb,var(--ink) 20%,transparent)"><div style="height:9px;border-radius:9px;width:31%;background:var(--acc)"></div></div></div><div class="ab g" style="left:14px;right:14px;top:490px;padding:8px 18px">{ln("flame","5 days in a row","best yet")}{ln("gift","Treats","5")}{ln("medal","Badges","4 of 18")}{ln("gear","Settings","")}</div>'
    return full(t,m,b+gnav(t,'You'),gy=320,at=AT[t],sc=.9)
def ftrio(f,title,sub,ms): return lambda: board(title,sub,[(cap(NAME[t],''),f(t,m)) for t,m in zip(('vice','sky','fl'),ms)],1410,1100)
# ---- laptop
def fnav(t,m,act='Today',pts='1,240'):
    a=''.join(f'<button class="{"wb" if n==act else "hb"}" style="height:44px;padding:0 22px;{B(t,17,700 if n==act else 600)}">{n}</button>' for n in('Today','Tasks','Us','Shelf'))
    return f'<div class="ab" style="left:0;right:0;top:32px;display:flex;justify-content:center"><div class="g pill rw" style="padding:5px;gap:2px">{a}</div></div><div class="ab rw" style="right:48px;top:36px;gap:14px"><button class="g pill rw hb" style="gap:7px;height:46px;padding:0 18px;{B(t,17,700)}">{icon("star-four",18,"fill")}{pts}</button>{wb(t,"Add a task",None,46,"plus",17)}</div>'
def fstreet(t,now,D,cur=None,new=()):
    y=0; r=''.join(f'<span class="ab" style="left:{(h-9)*PH+26-14:.0f}px;top:12px;width:28px;text-align:center;{B(t,14.5,600)};color:var(--soft)">{h%24}</span>' for h in range(9,27))
    ok={'vice':'#12806f','sky':'#1f7a4d','fl':'#c08f3e'}[t]; R={'vice':12,'sky':7,'fl':6}[t]
    for i,(a,d,ti,cal) in enumerate(D):
        w=max(18,d*PH-5); nx=D[i+1][0] if i+1<len(D) else 27; lw=min(150,(nx-a)*PH-9); done=a+d<=now and not new; c=(a==cur) or (ti in new)
        bg=f'background:var(--acc);color:#2a1330' if c else f'background:{ok};color:{"#fff" if t!="fl" else "#2b1a04"}' if done else 'box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--ink) 50%,transparent)' if cal else 'background:color-mix(in srgb,var(--ink) 30%,transparent)'
        ic=icon('check',18,'bold') if done else icon('calendar-blank',18,IW[t]) if cal and w>40 else ''
        r+=f'<button class="ab rw" aria-label="{ti}" style="left:{(a-9)*PH+26:.0f}px;top:40px;width:{w:.0f}px;height:34px;justify-content:center;border-radius:{R}px;{bg}">{ic if w>24 else ""}</button><p class="ab" style="left:{(a-9)*PH+26:.0f}px;top:80px;width:{lw:.0f}px;{B(t,15,700 if c else 600)};line-height:1.15">{"Now" if (a==cur and lw<60) else ti}</p>'
    return f'<div class="ab g" style="left:48px;top:528px;width:1344px;height:124px">{r}</div>'
def fltoday(t,m):
    now,cur,st={'evening':(18.73,18.6,(.86,1,1,.5)),'day':(15.67,15,(.62,1,0,.5)),'morning':(11.1,10.95,(.1,0,0,0))}[m]; L=[list(x) for x in LD]
    if m=='evening': L[5][0]=18.6; L[5][1]=.3
    if m=='morning': L[0][0]=10.95; L[0][1]=.3
    b=f'<div class="ab" style="left:48px;top:28px"><h1 style="{H(t,46)}">Thursday 24</h1><p style="{B(t,18.5,600)};margin-top:3px">{FS[m][0]}</p></div>'+fnav(t,m)+fstreet(t,now,[tuple(x) for x in L],cur)
    b+=f'<div class="ab" style="left:48px;top:668px;width:560px">{gstack(t,FC[m],h=164,big=1)}</div>'
    hd=lambda x,y='':f'<div class="rw" style="justify-content:space-between;height:28px"><h2 style="{T(t,19)}">{x}</h2><button style="height:28px;{B(t,15.5,700)};color:var(--acc)">{y}</button></div>'
    b+=f'<div class="ab g" style="left:632px;top:668px;width:368px;height:184px;padding:20px 24px">{hd("No time yet","Add")}<div style="height:6px"></div>'+''.join(f'<div class="rw" style="height:50px;justify-content:space-between;{B(t,17.5,600)}">{x}{tick(0,x)}</div>' for x in('Water the plants','Order the present'))+'</div>'
    b+=f'<div class="ab g" style="left:1024px;top:668px;width:368px;height:184px;padding:20px 18px"><div style="padding:0 6px">{hd("Every day")}</div><div style="margin-top:18px">{ghab(t,st,58)}</div></div>'
    return full(t,m,b,w=1440,h=900,img=f'f_{t}_lap',x=0,gy=512,status=False).replace('class="ph ','class="ph lp ')
def flplan(t,m):
    N=('Website copy','Edit the event reel','Call the bank'); D=[(11.25,1,'Website copy',0),(13,1,'Lunch',0),(14,.75,'Client call',1),(15,1.5,'Edit the event reel',0),(18,.17,'Call the bank',0),(20,1,'Dinner',0)]
    o=lambda ti,ex,on,w:f'<div class="rw g" style="width:{w}px;height:76px;padding:0 20px;gap:12px"><span style="flex:1"><span style="display:block;{B(t,17.5,700)}">{ti}</span><span style="{B(t,15,600)};color:var(--soft)">{ex}</span></span>{tick(on,ti)}</div>'
    b=f'<div class="ab" style="left:48px;top:28px"><h1 style="{H(t,46)}">Plan your day</h1><p style="{B(t,18.5,600)};margin-top:3px">Two minutes, then it is sorted</p></div>'+fnav(t,m)+fstreet(t,0,D,new=N)
    b+=f'<div class="ab rw" style="left:48px;right:48px;top:668px;justify-content:space-between"><div><h2 style="{T(t,27)}">What matters most today?</h2><p style="{B(t,17,600)};color:var(--soft);margin-top:4px">Tick up to three and they drop into your day. Drag to move, pull an edge to make it longer.</p></div>{wb(t,"Start with Website copy",None,58,"play",18)}</div><div class="ab" style="left:48px;top:772px;width:1344px;display:flex;justify-content:space-between">{o("Website copy","1 hour",1,322)}{o("Edit the event reel","1 hr 30",1,322)}{o("Call the bank","10 min",1,322)}{o("Reply to Pritika","15 min",0,322)}</div>'
    return full(t,m,b,w=1440,h=900,img=f'f_{t}_lap',x=0,gy=512,status=False,shade=low_shade(t,m,420,'c0')).replace('class="ph ','class="ph lp ')
def fltasks(t,m):
    def cl(x,ti,ex,L): return f'<div class="ab g" style="left:{x}px;top:462px;width:432px;height:372px;padding:22px 24px"><div class="rw" style="justify-content:space-between;margin-bottom:8px"><h2 style="{T(t,24)}">{ti}</h2><span style="{B(t,16,600)};color:var(--soft)">{ex}</span></div>'+''.join(f'<div class="rw" style="height:70px;gap:15px">{tick(0,a)}<span style="flex:1"><span style="display:block;{B(t,18,700)}">{a}</span><span style="{B(t,15,600)};color:var(--soft)">{b}</span></span>{icon("star",21,"fill","var(--acc)") if s else ""}</div>' for a,b,s in L)+'</div>'
    b=f'<div class="ab" style="left:48px;top:28px"><h1 style="{H(t,46)}">Tasks</h1><p style="{B(t,18.5,600)};margin-top:3px">Star up to three big things a day</p></div>'+fnav(t,m,'Tasks')
    b+=cl(48,'Today','2 hours',[('Edit the event reel','now',1),('Call the bank','18:00',1),('Pack for Alibaug','21:30',0),('Water the plants','any time',0)])+cl(504,'This week','3 hours',[('Finish the site copy','before Sunday',1),('Pay the electricity bill','before Monday',0),('Order the present','10 min',0),('Clean up the photo folder','45 min',0)])+cl(960,'Someday','no rush',[('Learn three songs on the uke','',0),('Sort the cable drawer','20 min',0),('Fix the desk lamp','noted today',0)])
    return full(t,m,b,w=1440,h=900,x=0,gy=446,sc=1,status=False).replace('class="ph ','class="ph lp ').replace('style="left:0px;top:-182px','style="left:0px;top:-182px')
def b_flap(): return lboard('Today on your laptop','The picture fills the window. Your day runs along it, Ro stands at the time it is now, and everything sits on glass.',[('Vice Nights',fltoday('vice','evening')),('Skyline',fltoday('sky','day')),('First Light',fltoday('fl','morning'))],3140)
def b_flap2(): return lboard('Planning and Tasks on your laptop','When you sit down at 11:00, planning comes first.',[('Plan your day, First Light',flplan('fl','morning')),('Tasks, Vice Nights',fltasks('vice','day'))],2160)
ui2.BOARDS.update(ftoday=(b_ftoday,1410,1130),ffocus=(b_ffocus,1410,1100),fday=(b_fday,1414,2560),fadd=(b_fadd,1410,1130),fplan=(b_fplan,1410,1100),fclose=(b_fclose,1410,1100),ftasks=(ftrio(ftasks,'Tasks','One short list. Star the big ones, up to three a day.',('day','evening','day')),1410,1100),fus=(ftrio(fus,'Us','The two of you, and what is next.',('evening','day','evening')),1410,1100),fshelf=(ftrio(fshelf,'Shelf','Add time or pages with one press.',('night','day','evening')),1410,1100),fme=(ftrio(fme,'You','Open it from your points at the top of any screen.',('day','night','evening')),1410,1100),flap=(b_flap,1560,3140),flap2=(b_flap2,1560,2160))
