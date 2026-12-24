import re,html,glob
from art import PAGE
IMG={}
def u(n): return IMG[n]
TOK=dict(
 vice=dict(morning=('#3b1c3a','#7a566a','#b0264c'),day=('#2c2140','#6a5d76','#b0264c'),evening=('#fff0e2','#dcb9c6','#ffb390'),night=('#f4e9f5','#b3a6cc','#ff9fb8')),
 sky=dict(morning=('#15233a','#4f6177','#b8231f'),day=('#15233a','#4f6177','#b8231f'),evening=('#f6f3f0','#bcc3dc','#ffa598'),night=('#eef3fa','#9fb0cc','#ff958b')),
 fl=dict(morning=('#1c2b2e','#526568','#7a5312'),day=('#1c2b2e','#526568','#7a5312'),evening=('#f6ecdd','#cabdb9','#f0c27c'),night=('#f1ead9','#a9b3bb','#e8bf78')))
DF=dict(vice="'Sansita Swashed'",sky="'Bowlby One'",fl="'Bodoni Moda'"); BF=dict(vice='Figtree',sky='Barlow',fl='Jost'); DW=dict(vice=700,sky=400,fl=600); DS=dict(vice=1,sky=.80,fl=1.02); BS=dict(vice=1,sky=1.05,fl=1.05)
NAME=dict(vice='Vice Nights',sky='Skyline',fl='First Light')
IW=dict(vice='duotone',sky='bold',fl='regular')
def icon(n,s=24,w=None,c='currentColor',st=''):
    w=w or 'regular'; f=f'/home/claude/n2/node_modules/@phosphor-icons/core/assets/{w}/{n}{"" if w=="regular" else "-"+w}.svg'; x=open(f).read(); x=re.search(r'<svg[^>]*>(.*)</svg>',x,re.S).group(1)
    return f'<svg width="{s}" height="{s}" viewBox="0 0 256 256" fill="{c}" aria-hidden="true" style="flex:none;{st}">{x}</svg>'
CSS='''
.stk{position:relative}.in{transition:opacity .25s ease-out .08s}.stk.n0 .k1 .in{opacity:0}.stk.n0 .k2 .in{opacity:0}.stk.n1 .k2 .in{opacity:0}.crd{position:absolute;left:0;right:0;top:0;transform-origin:50% 100%;transition:transform .55s cubic-bezier(.3,1.5,.5,1) .12s,opacity .3s ease-out}.stk.n0 .k0{transform:translateY(0px) scale(1.000)}.stk.n0 .k1{transform:translateY(12px) scale(0.945)}.stk.n0 .k2{transform:translateY(24px) scale(0.890)}.stk.n1 .k0{transform:translate(118%,-14px) rotate(9deg);opacity:0;pointer-events:none;transition:transform .6s cubic-bezier(.45,.05,.35,1),opacity .22s linear .36s}.stk.n1 .k1{transform:translateY(0px) scale(1.000)}.stk.n1 .k2{transform:translateY(12px) scale(0.945)}.stk.n2 .k0{transform:translate(118%,-14px) rotate(9deg);opacity:0;pointer-events:none;transition:transform .6s cubic-bezier(.45,.05,.35,1),opacity .22s linear .36s}.stk.n2 .k1{transform:translate(118%,-14px) rotate(9deg);opacity:0;pointer-events:none;transition:transform .6s cubic-bezier(.45,.05,.35,1),opacity .22s linear .36s}.stk.n2 .k2{transform:translateY(0px) scale(1.000)}
@media(prefers-reduced-motion:reduce){.crd,.in,.tk,.tk::after,.bt{transition:none!important}}
.pn{background:var(--pn)}.vice .pn{border-radius:24px}.sky .pn{border-radius:14px}.fl .pn{border-radius:12px}

.nl{font-synthesis:none}.nl *{box-sizing:border-box}.nl p,.nl h1,.nl h2,.nl h3{margin:0}.nl button{font:inherit;border:0;cursor:pointer;color:inherit;background:none;padding:0}
.ph{position:relative;overflow:hidden;border-radius:44px;box-shadow:0 18px 50px #2a1c3a24}.ab{position:absolute}.rw{display:flex;align-items:center}
.nl .tk{margin:0;flex:none;cursor:pointer;width:30px;height:30px;position:relative;transition:transform .18s cubic-bezier(.3,1.6,.5,1),background .12s}
.tk:active{transform:scale(.82)}.nl .tk::after{content:"";position:absolute;left:10px;top:5px;width:8px;height:14px;border:solid var(--tick);border-width:0 3px 3px 0;transform:rotate(42deg) scale(0);transition:transform .22s cubic-bezier(.3,1.9,.5,1) .05s}.tk.on::after{transform:rotate(42deg) scale(1)}
.vice .tk{border-radius:50%;box-shadow:inset 0 0 0 2px var(--soft)}.vice .tk.on{background:#12806f;box-shadow:0 0 0 4px #12806f38;--tick:#fff}
.sky .tk{border-radius:7px;box-shadow:inset 0 0 0 2.5px var(--ink)}.sky .tk.on{background:#1f7a4d;--tick:#fff}
.fl .tk{border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--acc)}.fl .tk.on{background:linear-gradient(150deg,#f1d08c,#b98336);--tick:#2a1a05;box-shadow:inset 0 0 0 1px #8a5c1e}
.bt{display:inline-flex;align-items:center;justify-content:center;gap:9px;white-space:nowrap;transition:transform .12s,box-shadow .12s,filter .12s}
.vice .pri{border-radius:999px;background:#3a1138;color:#ffe9d6;box-shadow:0 0 0 2px #ffd9a8,0 0 16px 2px #ff9f7a88}.vice .pri:active{transform:scale(.96);box-shadow:0 0 0 2px #fff2d8,0 0 30px 8px #ffb98ecc}
.sky .pri{border-radius:12px;background:#fff;color:#15233a;box-shadow:inset 0 0 0 2.5px #15233a,0 5px 0 #15233a}.sky .pri:active{transform:translateY(5px);box-shadow:inset 0 0 0 2.5px #15233a,0 0 0 #15233a}
.fl .pri{border-radius:10px;color:#2b1a04;background:linear-gradient(165deg,#f7dfa6,#d8aa5b 46%,#b98336);box-shadow:inset 0 1px 0 #fff3cf,inset 0 -1.5px 0 #8a5c1e,0 4px 10px #1c2b2e40}.fl .pri:active{filter:brightness(.92);box-shadow:inset 0 3px 7px #6b430c99}
.vice .sec{border-radius:999px;box-shadow:inset 0 0 0 2px currentColor}.sky .sec{border-radius:12px;box-shadow:inset 0 0 0 2.5px currentColor}.fl .sec{border-radius:10px;box-shadow:inset 0 0 0 1.5px currentColor}.sec:active{transform:scale(.96)}
.hb{transition:transform .16s cubic-bezier(.3,1.6,.5,1)}.hb:active{transform:scale(.9)}
'''
def H(t,s,ex=''): return f'font-family:{DF[t]},serif;font-weight:{DW[t]};font-size:{s*DS[t]:.1f}px;line-height:1.12;{ex}'
def B(t,s,w=500,ex=''): return f'font-size:{s*BS[t]:.1f}px;font-weight:{w};line-height:1.3;{ex}'
def now_bg(t):
    return {'vice':'background:linear-gradient(118deg,#ffb27a,#ff8c86 52%,#ff7fa3);color:#3a1138;border-radius:26px','sky':'background:#cf2a27;color:#fff;border-radius:14px;box-shadow:inset 0 0 0 2.5px #15233a','fl':'background:#17363c;color:#f7ecd6;border-radius:12px;box-shadow:inset 0 0 0 1.5px #c99a4c'}[t]
def btn(t,label,ic=None,w=None,h=46,k='pri',fs=16.5): 
    return f'<button class="bt {k}" style="height:{h}px;{f"width:{w}px;" if w else "padding:0 20px;"}{B(t,fs,700)}">{icon(ic,20,"bold" if t!="fl" else "bold") if ic else ""}<span>{label}</span></button>'
def tick(on=False,lab='Done'): return f'<button class="tk{" on" if on else ""}" aria-label="{lab}"></button>'
def frame(t,m,body,w=390,h=844,img=None,sc=.70,x=None,y=-32,rx=930,at=262,status=True,clock=None):
    ink,soft,acc=TOK[t][m]; pg=PAGE[t][m]; pic=''
    if img!='none':
        X=x if x is not None else -(rx*sc-at); pic=f'<img src="{u(img or t+"_"+m)}" alt="" class="ab" style="left:{X:.0f}px;top:{y}px;width:{1440*sc:.0f}px;height:{560*sc:.0f}px;max-width:none">'
        if m in('evening','night'): pic+='<div class="ab" style="left:0;right:0;top:0;height:176px;background:linear-gradient(180deg,#2a123aa0,#2a123a70 58%,transparent)"></div>'
    if status: pic+=f'<div class="ab rw" style="left:28px;right:24px;top:15px;justify-content:space-between;{B(t,14.5,600)};color:{ {"evening":"#fff6ea","night":"#f6f2ff"}.get(m,TOK[t]["day"][0]) }"><span>{ clock or {"morning":"10:37","day":"15:40","evening":"18:44","night":"21:38"}[m] }</span>{icon("battery-high",21,"fill")}</div>'
    return f'<div class="ph {t}" style="width:{w}px;height:{h}px;background:{pg};color:{ink};--ink:{ink};--soft:{soft};--acc:{acc};--pg:{pg};--pn:{'#ffffff12' if m in('evening','night') else '#ffffffb8'};font-family:{BF[t]},sans-serif">{pic}{body}</div>'
def nav(t,act='Today',m=None):
    r=''
    for n,i in(('Today','sun-horizon'),('Tasks','list-checks'),(None,None),('Us','heart'),('Shelf','books')):
        if not n: r+=f'<button class="bt pri" aria-label="Add a task" style="width:58px;height:52px;{"border-radius:50%;width:56px;height:56px" if t!="sky" else ""}">{icon("plus",26,"bold")}</button>'; continue
        a=n==act; r+=f'<button style="width:62px;text-align:center;color:{"var(--acc)" if a else "var(--soft)"}">{icon(i,27,"fill" if a else IW[t])}<span style="display:block;{B(t,13,700 if a else 500)}">{n}</span></button>'
    return f'<div class="ab rw" style="left:0;right:0;bottom:0;height:84px;padding:0 14px 12px;justify-content:space-between;background:linear-gradient(180deg,transparent,var(--pg) 22%)">{r}</div>'
def head(t,m,title,sub,pts='1,240',s=38):
    top={'morning':TOK[t]['day'][0],'day':TOK[t]['day'][0],'evening':'#fff6ea','night':'#f6f2ff'}[m]
    return f'<div class="ab" style="left:24px;right:20px;top:48px;color:{top}"><div class="rw" style="justify-content:space-between;align-items:flex-start"><div><h1 style="{H(t,s)};white-space:nowrap">{title}</h1><p style="{B(t,16.5,600)};margin-top:3px;white-space:nowrap">{sub}</p></div>'+(f'<button class="rw hb" aria-label="{pts} points. Open your page" style="gap:7px;height:44px;{B(t,17,700)}">{icon("star-four",19,"fill")}{pts}</button>' if pts else '')+'</div></div>'
DAY=[('10:30','Reply to Pritika','15 min',0),('11:30','Website copy','1 hour',0),('13:00','Lunch','',0),('14:00','Client call','until 14:45',1),('15:00','Edit the event reel','1 hr 30',0),('18:00','Call the bank','10 min',0),('20:00','Dinner','',0),('21:30','Pack for Alibaug','20 min',0)]
def line(t,tm,ti,ex='',cal=0,on=False,last=False,h=45,new=False):
    r=icon('calendar-blank',22,IW[t],'var(--soft)','margin-right:4px') if cal else tick(on,ti)
    st='background:color-mix(in srgb,var(--acc) 14%,transparent);margin:0 -12px;padding:0 12px;border-radius:12px;' if new else ''
    return f'<div class="rw" style="height:{h}px;{st}"><span style="width:58px;{B(t,16,600)};color:var(--soft);font-variant-numeric:tabular-nums">{tm}</span><span style="flex:1;{B(t,17,600)};{"color:var(--soft);text-decoration:line-through;text-decoration-thickness:1.5px" if on else ""}">{ti}{f"<span style=\'{B(t,14.5,500)};color:var(--soft);padding-left:9px\'>{ex}</span>" if ex else ""}</span>{r}</div>'
def habits(t,st=(.62,1,0,.5)):
    r=''; rd=(f'{st[3]*10:.0f} pages' if st[3] else 'Read'); val=(f'{st[0]*10:.1f}'.replace('.0',''))+'k steps'
    for (n,i,a),p in zip(((val,'sneaker-move',''),('Push-ups','barbell',''),('Plank','timer',''),(rd,'book-open','')),st):
        c=2*3.14159*25; done=p>=1; ok={'vice':'#12806f','sky':'#1f7a4d','fl':'#b98336'}[t]
        ring=f'<svg width="58" height="58" viewBox="0 0 58 58" class="ab" style="left:0;top:0" aria-hidden="true"><circle cx="29" cy="29" r="25" fill="{ok if done else "none"}" stroke="{ok if done else "color-mix(in srgb,var(--soft) 34%,transparent)"}" stroke-width="{2 if t=="fl" else 4}"/>'+('' if done or not p else f'<circle cx="29" cy="29" r="25" fill="none" stroke="var(--acc)" stroke-width="{2.5 if t=="fl" else 4.5}" stroke-linecap="round" stroke-dasharray="{c*p:.0f} {c:.0f}" transform="rotate(-90 29 29)"/>')+'</svg>'
        r+=f'<button class="hb" style="width:84px;text-align:center"><span class="rw" style="position:relative;width:58px;height:58px;justify-content:center;margin:0 auto">{ring}<span style="position:relative;display:flex;color:{"#fff" if done and t!="fl" else "#2b1a04" if done else "var(--ink)"}">{icon("check" if done else i,26,"bold" if done else IW[t])}</span></span><span style="display:block;margin-top:5px;{B(t,14.5,600)}">{n}{" "+a if a else ""}</span></button>'
    return f'<div class="rw" style="justify-content:space-between;margin:0 -6px">{r}</div>'
SK=dict(vice=(now_bg('vice'),'background:#ffd062;color:#3a1138;border-radius:26px','background:#35c3b1;color:#0c2f2d;border-radius:26px'),
 sky=(now_bg('sky'),'background:#ffcb45;color:#15233a;border-radius:14px;box-shadow:inset 0 0 0 2.5px #15233a','background:#2c6ab0;color:#fff;border-radius:14px;box-shadow:inset 0 0 0 2.5px #15233a'),
 fl=(now_bg('fl'),'background:#cfa256;color:#2b1a04;border-radius:12px;box-shadow:inset 0 0 0 1.5px #a87a30','background:#74303d;color:#fbeed8;border-radius:12px;box-shadow:inset 0 0 0 1.5px #c99a4c'))
def stack(t,C,h=142,big=0):
    "one bold card, the next ones peek out behind it; Done sends the front one away"
    r=''
    for k,(ti,sub,left_,p,ic,b) in enumerate(C):
        dk=k==1 or t=='vice'; bar=('#00000026','currentColor'); ex='background:#17363c;color:#f7ecd6;box-shadow:none' if (t=='fl' and k==1) else ''
        bt=btn(t,b,'check' if b=='Done' else None,w=(150 if big else 112),h=(54 if big else 46),fs=(18 if big else 16.5)); bt=bt.replace('style="','style="'+ex+';',1) if ex else bt
        bt=bt.replace('class="bt pri"','class="bt pri nxt"')
        prog=f'<div style="height:{9 if big else 7}px;border-radius:9px;background:{bar[0]}"><div style="height:100%;border-radius:9px;width:{p}%;background:{bar[1]}"></div></div>' if p is not None else ''
        r+=f'<div class="crd k{k}" style="z-index:{3-k};height:{h}px;padding:{"22px 28px 0" if big else "15px 18px 0"};{SK[t][k]}"><div class="in"><span class="ab" style="right:{26 if big else 16}px;top:{20 if big else 12}px;opacity:.92">{icon(ic,84 if big else 54,"duotone")}</span><p style="{B(t,17.5 if big else 15,600)}">{sub}</p><h2 style="{H(t,40 if big else 25)};margin-top:3px;max-width:{"82%" if big else "270px"}">{ti}</h2><div class="ab rw" style="left:{28 if big else 18}px;right:{28 if big else 18}px;bottom:{24 if big else 16}px;gap:16px;align-items:flex-end"><div style="flex:1"><p style="{B(t,17 if big else 14.5,600)};margin-bottom:7px">{left_}</p>{prog}</div>{bt}</div></div></div>'
    return f'<div class="stk n0" style="height:{h+24}px;margin:0 -6px">{r}</div>'
def sec(t,a,b=''): return f'<div class="rw" style="justify-content:space-between;height:30px"><h2 style="{H(t,20)}">{a}</h2><button style="height:30px;{B(t,15.5,600)};color:var(--acc)">{b}</button></div>'
CARDS=dict(morning=[('Reply to Pritika','Now, until 10:45','8 min left',46,'chat-circle-dots','Done'),('Website copy','Next, at 11:30','1 hour',0,'pencil-line','Done'),('Lunch','At 13:00','',None,'fork-knife','Done')],
 day=[('Edit the event reel','Now, until 16:30','50 min left',44,'film-slate','Done'),('Call the bank','Next, at 18:00','10 min',0,'phone-call','Done'),('Dinner','At 20:00','',None,'fork-knife','Done')],
 evening=[('Call the bank','Now, until 18:50','6 min left',40,'phone-call','Done'),('Dinner','Next, at 20:00','',None,'fork-knife','Done'),('Pack for Alibaug','At 21:30','20 min',0,'suitcase-rolling','Done')],
 night=[('Pack for Alibaug','Now, until 21:50','12 min left',40,'suitcase-rolling','Done'),('Plank','Then','60 seconds',0,'timer','Done'),('Close the day','Last thing','1 minute',None,'moon-stars','Open')])
def today(t,m,extra=None):
    sub,st={'morning':('3 big things today',(.10,0,0,0)),'day':('4 things left',(.62,1,0,.5)),'evening':('3 things left',(.86,1,1,.5)),'night':('Nearly done',(1,1,0,.7))}[m]
    L={'morning':[('11:30','Website copy',0),('13:00','Lunch',0),('14:00','Client call',1)],'day':[('18:00','Call the bank',0),('20:00','Dinner',0),('21:30','Pack for Alibaug',0)],'evening':[('20:00','Dinner',0),('21:30','Pack for Alibaug',0),('','Water the plants',0)],'night':[]}[m]
    more={'morning':'All 6','day':'All 5','evening':'All 4','night':''}[m]
    if m=='night': body=sec(t,'Done today','')+line(t,'15:00','Edit the event reel','',0,True)+line(t,'18:40','Call the bank','',0,True)+line(t,'20:00','Dinner','',0,True)
    else: body=sec(t,'Later',more)+''.join(line(t,a,b,'',c) for a,b,c in L)
    if extra: body=extra
    c=f'<div class="ab" style="left:24px;right:24px;top:288px">{stack(t,CARDS[m])}<div style="margin-top:22px">{body}</div></div><div class="ab pn" style="left:14px;right:14px;bottom:92px;padding:13px 14px 11px">{habits(t,st)}</div>'
    return frame(t,m,head(t,m,'Thursday 24',sub)+c+nav(t),y=-50)
def cap(a,b,w=390): return f'<div style="width:{w}px"><h3 style="font-size:21px;font-weight:700">{a}</h3><p style="font-size:16px;color:#5d5568;margin-top:3px;line-height:1.4">{b}</p></div>'
def board(title,sub,cols,w,h,gap=60,foot=''):
    c=''.join(f'<div style="display:flex;flex-direction:column;gap:18px;justify-content:space-between">{a}{b}</div>' for a,b in cols)
    return f'<div class="nl" style="width:{w}px;height:{h}px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">{title}</h2><p style="font-size:19px;color:#5d5568;margin-top:8px;max-width:1080px;line-height:1.45">{sub}</p><div style="display:flex;gap:{gap}px;margin-top:34px">{c}</div>{foot}</div>'
def b_today(): return board('Today on your phone','One bold card for now, with the next ones peeking out behind it. Press Done and the next card slides forward.',[(cap('Vice Nights','Warm printed poster, neon buttons'),today('vice','evening')),(cap('Skyline','Comic book, solid buttons that press down'),today('sky','day')),(cap('First Light','Painted, with brass and deep green'),today('fl','morning'))],1410,1130)
BOARDS={'today':(b_today,1410,1130)}
