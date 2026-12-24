from ui3 import *
import ui2
P0,PH=48,79
px=lambda h:P0+(h-9)*PH
LD=[(10.5,.25,'Reply to Pritika',0),(11.5,1,'Website copy',0),(13,1,'Lunch',0),(14,.75,'Client call',1),(15,1.5,'Edit the event reel',0),(18,.17,'Call the bank',0),(20,1,'Dinner',0),(21.5,.33,'Pack for Alibaug',0)]
def hm(h): return f'{int(h)%24:02d}:{round((h%1)*60):02d}'
def street(t,now,D=LD,y=424,cur=None,new=()):
    r=''.join(f'<span class="ab" style="left:{px(h)-14:.0f}px;top:{y}px;width:28px;text-align:center;{B(t,14.5,600)};color:var(--soft)">{h%24 if h%24 else "0"}</span>' for h in range(9,27))
    ok={'vice':'#12806f','sky':'#1f7a4d','fl':'#b98336'}[t]; R={'vice':14,'sky':8,'fl':7}[t]
    for i,(a,d,ti,cal) in enumerate(D):
        w=max(18,d*PH-5); nx=D[i+1][0] if i+1<len(D) else 27; lw=min(150,(nx-a)*PH-9); done=a+d<=now and not new; c=(a==cur) or (ti in new)
        bg=now_bg(t).replace('border-radius:26px',f'border-radius:{R}px').replace('border-radius:14px',f'border-radius:{R}px').replace('border-radius:12px',f'border-radius:{R}px') if c else f'background:{ok};color:{"#fff" if t!="fl" else "#2b1a04"};border-radius:{R}px' if done else f'box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--soft) 60%,transparent);border-radius:{R}px' if cal else f'background:color-mix(in srgb,var(--soft) 34%,transparent);border-radius:{R}px'
        ic=icon('check',20,'bold') if done else icon('calendar-blank',20,IW[t]) if cal and w>40 else ''
        r+=f'<button class="ab rw" aria-label="{ti}" style="left:{px(a):.0f}px;top:{y+27}px;width:{w:.0f}px;height:46px;justify-content:center;{bg}">{ic if w>24 else ""}</button><div class="ab" style="left:{px(a):.0f}px;top:{y+80}px;width:{lw:.0f}px"><p style="{B(t,15.5,700 if c else 600)};line-height:1.2">{"Now" if (a==cur and lw<60) else ti}</p>{"" if (a==cur and lw<60) else f""}</div>'
    return r
def lnav(t,m,act='Today',pts='1,240'):
    dk=m in('evening','night'); top=TOK[t]['day'][0] if not dk else '#fff6ea'; R={'vice':999,'sky':12,'fl':10}[t]
    a=''.join(f'<button style="height:44px;padding:0 22px;border-radius:{R}px;{B(t,17,700 if n==act else 600)};{("background:#fff6ea;color:#2a1330" if dk else f"background:{TOK[t]["day"][0]};color:#fff") if n==act else ""}">{n}</button>' for n in('Today','Tasks','Us','Shelf'))
    return f'<div class="ab rw" style="left:50%;transform:translateX(-50%);top:36px;padding:4px;border-radius:{R}px;color:{top};background:{"#2a133066" if dk else "#ffffff8c"}">{a}</div><div class="ab rw" style="right:48px;top:38px;gap:22px;color:{top}"><button class="rw hb" style="gap:7px;height:44px;{B(t,17.5,700)}">{icon("star-four",20,"fill")}{pts}</button>{btn(t,"Add a task","plus",h=46)}</div>'
def lhead(t,m,a,b):
    top={'morning':TOK[t]['day'][0],'day':TOK[t]['day'][0],'evening':'#fff6ea','night':'#f6f2ff'}[m]
    return f'<div class="ab" style="left:48px;top:34px;color:{top}"><h1 style="{H(t,48)}">{a}</h1><p style="{B(t,19,600)};margin-top:4px">{b}</p></div>'
def lap(t,m,body,img): return frame(t,m,body,w=1440,h=900,img=img,sc=1,x=0,y=-62,status=False).replace('class="ph ','class="ph lp ').replace('height:176px;background:linear-gradient(180deg,#2a123aa0,#2a123a70 58%,transparent)','height:210px;background:linear-gradient(180deg,#2a123a96,#2a123a60 50%,transparent)')
def col(x,w,b,y=590): return f'<div class="ab" style="left:{x}px;top:{y}px;width:{w}px">{b}</div>'
def ll(t,a,b,r): return f'<div class="rw" style="height:52px;gap:14px"><span style="flex:1;{B(t,18,600)}">{a}<span style="{B(t,15.5,500)};color:var(--soft);padding-left:9px">{b}</span></span>{r}</div>'
def ltoday(t,m):
    D={'evening':(18.73,'3 things left','Call the bank','until 18:50','Ask about the new card','6 min left',40,(.86,1,1,.5)),'day':(15.67,'4 things left','Edit the event reel','until 16:30','Add the captions, step 3 of 4','50 min left',44,(.62,1,0,.5)),'morning':(11.1,'3 big things today','Reply to Pritika','until 11:15','Dates for the next shoot','8 min left',46,(.1,0,0,0))}[m]
    L=[list(x) for x in LD]; cur={'evening':18.6,'day':15,'morning':10.95}[m]
    if m=='evening': L[5][0]=18.6; L[5][1]=.3
    if m=='morning': L[0][0]=10.95; L[0][1]=.3
    s=street(t,D[0],[tuple(x) for x in L],cur=cur)
    c1=stack(t,[(a,b,c,p,ic,x) for a,b,c,p,ic,x in CARDS[m]],h=248,big=1).replace('Now, until 10:45','Now, until 11:15')
    c2=f'{sec(t,"No time yet","Add")}<div style="height:8px"></div>{ll(t,"Water the plants","",tick(False,"Water the plants"))}{ll(t,"Order the present","",tick(False,"Order the present"))}<p style="{B(t,16,500)};color:var(--soft);margin-top:14px;line-height:1.4">Drag one onto the street to give it a time.</p>'
    S=D[7]; st=(f'{S[0]*10:.1f}').replace('.0','')
    c3=f'{sec(t,"Every day","")}<div style="height:8px"></div>{ll(t,f"{st}k steps","",tick(S[0]>=1,"Steps"))}{ll(t,"Push-ups","",tick(bool(S[1]),"Push-ups"))}{ll(t,"Plank","",tick(bool(S[2]),"Plank"))}{ll(t,"Read 10 pages","",tick(False,"Read"))}'
    pn=lambda x,w_,b:f'<div class="ab pn" style="left:{x}px;top:572px;width:{w_}px;height:290px;padding:22px 26px">{b}</div>'
    return lap(t,m,lhead(t,m,'Thursday 24',D[1])+lnav(t,m)+s+col(54,560,c1,572)+pn(672,340,c2)+pn(1036,356,c3),t+'_lap')
def lplan(t,m):
    N=('Website copy','Edit the event reel','Call the bank'); D=[(11.25,1,'Website copy',0),(13,1,'Lunch',0),(14,.75,'Client call',1),(15,1.5,'Edit the event reel',0),(18,.17,'Call the bank',0),(20,1,'Dinner',0)]
    r=lambda on,ti,ex,ln:f'<label class="rw" style="height:58px;gap:16px;cursor:pointer">{tick(on,ti)}<span style="flex:1;{B(t,19,600)}">{ti}<span style="{B(t,16,500)};color:var(--soft);padding-left:10px">{ex}</span></span><span style="{B(t,17,600)};color:{"var(--ink)" if on else "var(--soft)"}">{ln}</span></label>'
    c1=f'<h2 style="{H(t,30)}">What matters most today?</h2><p style="{B(t,17.5,500)};color:var(--soft);margin:5px 0 8px">Tick up to three. Each one drops into a free part of your day.</p>'+r(1,'Website copy','due tomorrow','1 hour')+r(1,'Edit the event reel','from yesterday','1 hr 30')+r(1,'Call the bank','this week','10 min')+r(0,'Reply to Pritika','noted last night','15 min')
    c2=f'<h2 style="{H(t,30)}">A good day</h2><p style="{B(t,18.5,500)};margin-top:10px;line-height:1.5">Nearly 3 hours of work. 5 hours are still free, and dinner is safe at 20:00.</p><div style="margin-top:26px">{btn(t,"Start with Website copy","play",h=56,fs=18)}</div><p style="{B(t,16.5,500)};color:var(--soft);margin-top:20px">Drag anything on the street to move it. Pull its edge to make it longer.</p>'
    return lap(t,m,lhead(t,m,'Plan your day','Two minutes, then you can forget about planning')+lnav(t,m)+street(t,0,D,new=N)+col(48,720,c1)+col(900,470,c2),t+'_lap')
def ltasks(t,m):
    def cl(x,ti,ex,L): return col(x,390,f'<div class="rw" style="justify-content:space-between;margin-bottom:8px"><h2 style="{H(t,27)}">{ti}</h2><span style="{B(t,16,500)};color:var(--soft)">{ex}</span></div>'+''.join(f'<div class="rw" style="height:58px;gap:15px">{tick(o,a)}<span style="flex:1"><span style="display:block;{B(t,18,600)}">{a}</span><span style="{B(t,15,500)};color:var(--soft)">{b}</span></span>{icon("star",22,"fill","var(--acc)") if s else ""}</div>' for a,b,s,o in L),452)
    b=cl(48,'Today','2 hours',[('Edit the event reel','15:00, now',1,0),('Call the bank','18:00',1,0),('Pack for Alibaug','21:30',0,0),('Water the plants','any time',0,0),('Website copy','done at 12:20',1,1)])+cl(525,'This week','3 hours',[('Finish the site copy','before Sunday',1,0),('Pay the electricity bill','before Monday',0,0),('Order the present','10 min',0,0),('Clean up the photo folder','45 min',0,0)])+cl(1002,'Someday','no rush',[('Learn three songs on the uke','',0,0),('Sort the cable drawer','20 min',0,0),('Fix the desk lamp','noted today',0,0)])
    return frame(t,m,lhead(t,m,'Tasks','Star up to three big things a day')+lnav(t,m,'Tasks')+b+f'<p class="ab" style="left:48px;bottom:34px;{B(t,16.5,500)};color:var(--soft)">Drag a task to another list, or straight onto your day.</p>',w=1440,h=900,img=t+'_'+m,sc=1,x=0,y=-62,status=False).replace('class="ph ','class="ph lp ')
def lboard(ti,su,L,h): return f'<div class="nl" style="width:1560px;height:{h}px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">{ti}</h2><p style="font-size:19px;color:#5d5568;margin-top:8px;line-height:1.45">{su}</p>'+''.join(f'<h3 style="font-size:24px;font-weight:700;margin:38px 0 14px">{a}</h3>{b}' for a,b in L)+'</div>'
def b_lap(): return lboard('Today on your laptop','Your day is the street. Ro stands at the time it is now, and each block is as wide as the time it takes. Below it, only three calm sections.',[('Vice Nights',ltoday('vice','evening')),('Skyline',ltoday('sky','day')),('First Light',ltoday('fl','morning'))],3140)
def b_lap2(): return lboard('Planning and Tasks on your laptop','When you sit down at 11:00, this comes first. Two minutes, and the street is full of the right things.',[('Plan your day, First Light',lplan('fl','morning')),('Tasks, Vice Nights',ltasks('vice','day'))],2160)
def b_parts():
    I=('sun-horizon','list-checks','heart','books','star-four','barbell','timer','book-open','sneaker-move','film-slate','cake','boat','gift','medal','game-controller','moon-stars')
    def rowt(t,m):
        b=f'<div class="ab" style="left:36px;top:30px"><h2 style="{H(t,34)}">{NAME[t]}</h2><p style="{B(t,17,500)};color:var(--soft);margin-top:6px;max-width:300px">{ {"vice":"Glows when you press it.","sky":"Sinks when you press it.","fl":"Metal that gives a little."}[t] }</p></div><div class="ab rw" style="left:380px;top:34px;gap:16px">{btn(t,"Done","check",w=140,h=54,fs=18)}{btn(t,"Start","play",w=140,h=54,fs=18)}{btn(t,"Later",w=112,h=54,k="sec",fs=18)}<span style="width:14px"></span>{tick(False)}{tick(True)}{tick(False)}<span style="width:14px"></span>{chip(t,"Today",True)}{chip(t,"This week")}</div><div class="ab rw" style="left:380px;top:132px;gap:20px">{"".join(icon(i,34,"duotone" if t=="vice" else "bold" if t=="sky" else "light") for i in I)}</div>'
        return frame(t,m,b,w=1290,h=210,img='none',status=False)
    return f'<div class="nl" style="width:1410px;height:900px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">Press these yourself</h2><p style="font-size:19px;color:#5d5568;margin-top:8px">The buttons and circles work here. Each theme feels different under your finger.</p><div style="display:grid;gap:26px;margin-top:34px">{rowt("vice","evening")}{rowt("sky","day")}{rowt("fl","morning")}</div></div>'
ui2.CSS+='.lp{border-radius:22px}'
ui2.BOARDS.update(lap=(b_lap,1560,3140),lap2=(b_lap2,1560,2160),parts=(b_parts,1410,900))
