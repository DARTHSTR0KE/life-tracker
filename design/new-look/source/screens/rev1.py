# every screen of the app, numbered: page N in the PDF = video N
from ui10 import *
import ui2,ui6,ui7,ui8,ui9,ui10,os,json,re,subprocess
O2='/home/claude/hd/o2/'; FR3='/home/claude/hd/fr3/'
for f in os.listdir('/home/claude/n2/img'):
    if f.endswith('.png') and not f.startswith('B_'): ui2.IMG[f[:-4]]='file:///home/claude/n2/img/'+f
for f in os.listdir(O2):
    if f[:2] in('s_','w_','x_','f_') or f[:5]=='head_': ui2.IMG[f.rsplit('.',1)[0]]='file://'+O2+f
HK='/home/claude/hd/k/'
for t in('vice','sky','fl'):
    for a,b in(('mentor',f's_{t}_day_mentor'),('chai',f's_{t}_day_chai'),('chain',f's_{t}_night_chai')): ui2.IMG[f'kk_{a}_{t}']=ui2.IMG.get(b,'file://'+O2+b+'.jpg')
    ui2.IMG[f'ks_{t}']=ui2.IMG[f'kk_mentor_{t}']; ui2.IMG[f'ksn_{t}']=ui2.IMG[f'kk_chain_{t}']
    for n in('smile','talk','calm'): ui2.IMG[f'k_{t}_{n}']=f'file://{HK}k_{t}_{n}.png'
    for d in ui6.DAY: ui2.IMG[f'l_{t}_{d[0]}']=ui2.IMG[f's_{t}_{d[1]}_{d[0]}']
TH=('vice','sky','fl'); MNT=ui9.MN
ui2.CSS=re.sub(r'\.sh2\{[^}]*\}','',ui2.CSS)+'''
.kpl .kp:has(.kfoot) .klist{top:auto;bottom:82px;max-height:590px;padding:12px 18px}.ph .wb,.kp .wb{border:0}.kp .kcard,.kp .klist,.kp .ktalk{animation:none!important}
.sw{width:52px;height:30px;border-radius:30px;background:color-mix(in srgb,var(--ink) 22%,transparent);position:relative;flex:none}.sw i{position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff}.sw.on{background:var(--acc)}.sw.on i{left:25px}.sky .sw,.sky .sw i{border-radius:7px}.fl .sw,.fl .sw i{border-radius:8px}.ph.vice{--rb:99px}.ph.sky{--rb:12px}.ph.fl{--rb:10px}
.st1{display:flex;align-items:center;gap:0;flex:none}.st1 span{min-width:64px;text-align:center;font-weight:700}.st1 b{width:38px;height:38px;border-radius:var(--rb,99px);display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--ink) 9%,transparent)}
'''
SHOT={}
def nodes(L):
    "states of the mentor prototype; @btn = first big button, @opt = first choice"
    js='''const QQ=%s;console.log(JSON.stringify(QQ.map(q=>{let s=fresh(),d=[],a0='';for(let a of q){if(a[0]=='@'){const h=phone(s),r=a=='@btn'?/class="wb kbtn[^"]*" data-a="([^"]*)"/:/class="kopt" data-a="([^"]*)"/;a=(h.match(r)||[])[1]||'none'}a0=a;s=a.startsWith("left:")?{...s,left:+a.slice(5)}:act(s,a)}return [phone(s),panel(s),watch(s),a0]})))'''%json.dumps(L)
    return ui9.node(js)
class MS:
    "a mentor screen: base actions, then taps"
    def __init__(m,base,taps=(),show=0,what=0): m.b,m.t,m.show,m.w=list(base),list(taps),show,what; m.n=len(m.t)+1
    def __call__(m,t,s=0): return SHOT[(t,*m.b,*m.t[:s])][m.w]
    def seqs(m): return [(t,*m.b,*m.t[:s]) for t in TH for s in range(m.n)]
    def tap(m,t,s): a=SHOT[(t,*m.b,*m.t[:s+1])][3]; return f'[data-a="{a}"]'
def load(L):
    S=[q for m in L for q in m.seqs() if q not in SHOT]; S=list(dict.fromkeys(S)); R=nodes([['world:'+q[0],*q[1:]] for q in S]) if S else []
    for q,r in zip(S,R): SHOT[q]=r
# ---- small parts
def im(t,tm,n): return f's_{t}_{tm}_{n}'
def dk(tm): return 'dk' if tm=='night' else 'lt'
def card(t,tm,n,say,body,sub='',clock='20:14',back=1): return kph(t,dk(tm),im(t,tm,n),f'<div class="g kcard"><p class="ksay">{say}</p>{f"<p class=ksub>{sub}</p>" if sub else ""}{body}</div>',clock,back=back)
def KB_(l,k='b1',c=''): return f'<button class="wb kbtn {c}" data-k="{k}">{l}</button>'
def lk(l,k='l1'): return f'<button class="klink" data-k="{k}">{l}</button>'
def kopt(i,a,b='',k='',on=0): return f'<button class="kopt" data-k="{k}" style="{"box-shadow:inset 0 0 0 2.4px var(--acc)" if on else ""}"><span class="ki">{icon(i,22,"bold")}</span><span style="flex:1">{a}{f"<small>{b}</small>" if b else ""}</span>{icon("check",22,"bold","var(--acc)") if on else ""}</button>'
def sw(on,k=''): return f'<span class="sw{" on" if on else ""}" data-k="{k}"><i></i></span>'
def krow(l,r='',s='',k=''): return f'<div class="krow" data-k="{k}" style="min-height:54px"><span class="kt">{l}{f"<small>{s}</small>" if s else ""}</span>{r}</div>'
def krows(x): return '<div class="krows" style="margin-top:12px">'+''.join(x)+'</div>'
def step(v,k=''): return f'<span class="st1"><b>{icon("minus",17,"bold")}</b><span>{v}</span><b data-k="{k}">{icon("plus",17,"bold")}</b></span>'
WASH={'vice':'#ffdcc8','sky':'#dcebf8','fl':'#eef0e2'}
def wash(t,tm,n,h=170): return f'<div class="ab" style="left:0;right:0;top:0;height:{h}px;background:linear-gradient({WASH[t]}f5,{WASH[t]}d0 60%,{WASH[t]}00)"></div>' if tm=='day' and t=='vice' and n in('date','coffee','walk','rest','steps') else ''
def scr(t,tm,n,title,sub,body,nav='Today',clock='15:40',pts='1,240',calm=0):
    h=hfull(t,'day' if tm=='day' else 'night',wash(t,tm,n)+ghead(t,title,sub,pts)+body+(gnav(t,nav) if nav else ''),im(t,tm,n),clock=clock)
    if calm: h=h.replace('height:844px;max-width:none">','height:844px;max-width:none;filter:blur(9px);transform:scale(1.07)"><div class="ab" style="inset:0;background:'+WASH[t]+'99"></div>',1)
    return h
def pan(top,h,body,pad='10px 18px',ex=''): return f'<div class="ab g" style="left:14px;right:14px;top:{top}px;{f"height:{h}px;" if h else ""}padding:{pad};{ex}">{body}</div>'
def lnk(t,i,a,b='',k='',h=52): return f'<button class="rw" data-k="{k}" style="height:{h}px;width:100%;gap:14px;text-align:left">{icon(i,25,IW[t],"var(--acc)")}<span style="flex:1;{B(t,17.5,700)}">{a}</span><span style="{B(t,15.5,600)};color:var(--soft)">{b}</span>{icon("caret-right",17,"bold")}</button>'
def tk(on,k=''): return tick(on,'Done').replace('<button','<button data-k="%s"'%k)
def tl_(t,ti,ex='',star=0,on=0,k='',h=56): return f'<div class="rw" style="height:{h}px;gap:14px">{tk(on,k)}<span style="flex:1"><span style="display:block;{B(t,17.5,700)};{"color:var(--soft);text-decoration:line-through" if on else ""}">{ti}</span>{f"<span style=\'{B(t,14.5,600)};color:var(--soft)\'>{ex}</span>" if ex else ""}</span>{icon("star",20,"fill","var(--acc)") if star else ""}</div>'
def cover(n,w=92):
    "covers of two made-up games and two made-up books"
    h=w*1.39; V='viewBox="0 0 92 128"'
    A={'Low Orbit':'<rect width="92" height="128" fill="#12224a"/><circle cx="58" cy="84" r="25" fill="#ffcf4a"/><ellipse cx="58" cy="84" rx="42" ry="10" fill="none" stroke="#ff7a5c" stroke-width="5" transform="rotate(-18 58 84)"/><path d="M35 79a25 25 0 0 1 48 0" fill="#ffcf4a"/><g fill="#fff"><circle cx="16" cy="58" r="1.8"/><circle cx="30" cy="112" r="1.6"/><circle cx="80" cy="50" r="1.8"/><circle cx="12" cy="92" r="1.4"/></g>',
       'The Long Tide':'<rect width="92" height="128" fill="#f3e3c3"/><circle cx="62" cy="58" r="13" fill="#e8624a"/><path d="M0 78q12-9 23 0t23 0 23 0 23 0v50H0Z" fill="#2f8f8a"/><path d="M0 94q12-9 23 0t23 0 23 0 23 0v34H0Z" fill="#1d5f66"/><path d="M0 110q12-9 23 0t23 0 23 0 23 0v18H0Z" fill="#123f49"/>',
       'Paper Moons':'<rect width="92" height="128" fill="#5a2a6b"/><path d="M58 60a26 26 0 1 0 10 42a22 22 0 0 1-10-42Z" fill="#fff3dc"/><path d="M12 54l18 8-10 12Z" fill="#ff8fb0"/><path d="M70 108l14-4-4 14Z" fill="#ffcf4a"/>',
       'Small Hours':'<rect width="92" height="128" fill="#1f3f45"/><rect x="26" y="56" width="40" height="52" rx="3" fill="#f0c878"/><path d="M46 56v52M26 82h40" stroke="#1f3f45" stroke-width="4"/><path d="M0 128V108h92v20Z" fill="#132a2f"/>'}[n]
    c='#fff' if n!='The Long Tide' else '#241b2e'; ti=n.split(' '); L=[' '.join(ti[:-1]),ti[-1]]
    return f'<svg width="{w}" height="{h:.0f}" {V} style="flex:none;border-radius:{w*.11:.0f}px;box-shadow:0 6px 16px #1a102055;display:block">{A}<text x="9" y="22" font-family="Figtree" font-weight="700" font-size="14.5" fill="{c}">{L[0]}</text><text x="9" y="38" font-family="Figtree" font-weight="700" font-size="14.5" fill="{c}">{L[1]}</text></svg>'
def meter(p,h=7): return f'<div style="height:{h}px;border-radius:{h}px;background:color-mix(in srgb,var(--ink) 20%,transparent)"><div style="height:100%;border-radius:{h}px;width:{p}%;background:var(--acc)"></div></div>'
def toast(t,l,r='Undo',top=690): return f'<div class="ab rw" style="left:14px;right:14px;top:{top}px;height:56px;padding:0 10px 0 18px;justify-content:space-between;background:var(--nb);color:var(--nk);border-radius:{BR[t]}px;z-index:5"><span class="rw" style="gap:10px;{B(t,17,600)}">{icon("check-circle",24,"fill")}{l}</span><button style="height:44px;padding:0 12px;{B(t,17,700)}">{r}</button></div>'
def badge(t,x=None,y=404,k=1.0): return f'<div class="ab" style="left:{x if x is not None else {"vice":226,"sky":208,"fl":222}[t]}px;top:{y}px;z-index:20">{ui7.donebadge(t,k)}</div>'
def day_(t,item,badge_=0):
    old=ui6.DAY[1]; ui6.DAY[1]=item; h=ui7.hday(t,1); ui6.DAY[1]=old; return h
# ================================================== 1 first day
def s_world(t,s=0):
    L=[('vice','Vice Nights','Warm coast, neon after dark'),('sky','Skyline','Comic-book city, high up'),('fl','First Light','A quiet coast, dressed up')]
    r=''.join(f'<button class="kopt" data-k="w{q}" style="min-height:66px;padding:6px 14px;{"box-shadow:inset 0 0 0 2.6px var(--acc)" if q==t else ""}"><img src="{u("head_"+q+"_ro")}" alt="" style="width:46px;height:48px;object-fit:cover;object-position:50% 12%;border-radius:50%;background:{ {"vice":"#ffd3bd","sky":"#ffdf8a","fl":"#d8e6d4"}[q]}"><span style="flex:1"><span style="font-family:{DF[q]};font-weight:{DW[q]};font-size:{20*DS[q]:.0f}px">{n}</span><small>{e}</small></span>{icon("check-circle",26,"fill","var(--acc)") if q==t else ""}</button>' for q,n,e in L)
    return card(t,'day','walk','Which world feels like you?',f'<div class="kopts">{r}</div>{KB_("This one")}','You can change it any day.',clock='10:30',back=0)
def hbar(a,b,c='var(--acc)'): x=lambda h:(h-6)/24*100; return f'<div style="position:relative;height:36px;margin-top:8px;border-radius:10px;background:color-mix(in srgb,var(--ink) 9%,transparent)"><div style="position:absolute;top:0;bottom:0;left:{x(a):.1f}%;width:{x(b)-x(a):.1f}%;border-radius:9px;background:{c}"></div>'+''.join(f'<i style="position:absolute;top:-4px;width:14px;height:44px;left:calc({x(h):.1f}% - 7px);border-radius:8px;background:#fff;box-shadow:0 0 0 2.4px var(--ink)"></i>' for h in(a,b))+'</div>'
def s_hours(t,s=0):
    e=(23,22)[s]; lab=lambda a,b,m=0:f'<div style="display:flex;justify-content:space-between;margin-top:{m}px;font-size:17.5px;font-weight:700"><span>{a}</span><span style="color:var(--acc)">{b}</span></div>'
    return card(t,'day','plan','When is your day?',lab('Awake','9:00 to 2:00',18)+hbar(9,26,'color-mix(in srgb,var(--acc) 45%,transparent)')+lab('Work',f'11:00 to {e}:00',22)+hbar(11,e)+'<div class="khrs" style="margin-top:8px"><span>6</span><span>12</span><span>18</span><span>0</span><span>6</span></div>'+KB_('Next'),'Everything follows these hours. Drag an end to move it.',clock='10:31')
def s_habits(t,s=0):
    return card(t,'day','steps','What do you want to do every day?',krows([krow('Steps',step('10,000')),krow('Push-ups',step('20' if not s else '25','plus')),krow('Plank',step('1 min')),krow('Read',step('10 pages'))])+KB_('Next')+lk('Not every day. Skip this'),clock='10:32')
def s_perm(t,s=0):
    return card(t,'day','coffee','What may I use?',krows([krow('Your steps',sw(s>0,'p1'),'From your watch, read only'),krow('Your calendars',sw(s>1,'p2'),'So a plan never lands on a meeting'),krow('Notifications',sw(s>2,'p3'),'Six a day at most, never in a meeting')])+KB_('Done' if s else 'Not now'),clock='10:33')
def s_meet(t,s=0):
    Q={'vice':'He asks one question at a time and never raises his voice.','sky':'She asks what you are testing, and what you learnt.','fl':'He asks what has to be done, and when it is enough.'}[t]
    return card(t,'day','mentor',f'Meet {MNT[t]}',KB_('Start my first day'),Q+' No lists, no pep talk, no red marks.',clock='10:34')
# ================================================== 2 the day
AS=ui9.AS; LOOK=MS([],['go:empty']); EMPTY=MS(['go:empty'],['est:4']); QUICK=MS(['sort','quick:2','fin'],['call:0','call:1'],show=2); ASK=MS(AS,['ans:stuck']); ONE=MS([*AS,'ans:stuck','ans:matters'],['yes:1']); ENOUGH=MS([*AS,'ans:stuck','ans:matters','yes:1'],['enough:send'])
ROUND=MS(['mode:work'],['left:1199','left:1198','left:1197','skip']); HOW=MS(['mode:work','skip'],['go:stuck']); STUCK=MS(['mode:work','skip','go:stuck'],['fix:good','go10:bad']); CAME=MS(['mode:came'],['when:1','hold'],show=1); HELD=MS(['mode:came','when:1','hold'],['jump']); LAST=MS(['mode:work','fin'],['tk:0','tk:1','tk:2','gone'],show=2); DONE=MS(['mode:work','fin','tk:0','tk:1','tk:2','gone'],['@btn']); SLIP=MS(['mode:slip'],['@opt']); NIGHT=MS(['mode:night'],['did:4','go:why']); WHY=MS(['mode:night','go:why'],['why:long'])
def s_work(t,s=0):
    D=('work','day','11:52','5 things left','Website copy','Now, 38 min left',40,[('13:00','Lunch'),('14:00','Client call')],(.2,s,0,0),'Done'); h=day_(t,D); q='<button class="hb" style="width:78px;text-align:center">'; P=h.split(q); return P[0]+q+P[1]+q.replace('class="hb"','class="hb" data-k="push"')+q.join(P[2:])
def s_free(t,s=0): return day_(t,('rest','night','18:40','Nothing left to do','Free evening','Everything for today is done',None,[('20:30','Dinner'),('Last','Close the day')],(1,1,1,.5),'Ideas'))
def s_sleep(t,s=0): return ui7.hday(t,9)
# ================================================== 3 adding
def s_add(t,s=1):
    lab=lambda x,m=18:f'<p style="font-size:16.5px;font-weight:700;color:var(--soft);margin-top:{m}px">{x}</p>'; cur='<span style="display:inline-block;width:2.5px;height:27px;background:var(--acc);margin-left:3px;vertical-align:-4px"></span>'
    ty=['','Call the pl','Call the plumber'][min(s,2)]; ph='' if ty else '<span style="opacity:.55">Type it</span>'
    b=f'<div class="g kcard"><p style="font-size:16.5px;font-weight:700;color:var(--soft)">What needs doing?</p><p style="font-size:27px;font-weight:700;margin-top:6px;padding-bottom:10px;border-bottom:2.5px solid var(--ink)">{ty}{cur}{ph}</p>{lab("How long, roughly?")}{chips(["2 min","10 min","30 min","1 hour"],(1,) if s>1 else ())}{lab("When?")}{chips(["Today","This week","Someday"],(0,) if s>1 else ())}{KB_("Find me a time",c="" if s>1 else "dim")}</div>'
    return kph(t,'lt',im(t,'day','work'),b,'15:40')
def slot_(a,b,ex='',new=0): return f'<div class="krow tl{" on one" if new else ""}"><span class="kh1">{a}</span><span class="kt">{b}</span><span class="kd">{ex}</span></div>'
def s_fit(t,s=0):
    R=[slot_('15:00','Edit the event reel','until 16:30')]+([slot_('16:40','Call the plumber','10 min',1),slot_('18:00','Call the bank','10 min')] if not s else [slot_('18:00','Call the bank','10 min'),slot_('18:15','Call the plumber','10 min',1)])+[slot_('20:00','Dinner'),slot_('21:30','Pack for Alibaug','20 min')]
    return card(t,'day','call','It fits at 16:40' if not s else 'Or both calls together',f'<div style="margin-top:12px" data-k="list">{"".join(R)}</div>{KB_("Put it there")}{lk("Not today")}','Right after your reel. Hold and drag to move it.' if not s else 'At 18:15, one after the other.',clock='15:41')
def s_added(t,s=0):
    h=day_(t,('work','day','15:41','5 things left','Edit the event reel','Now, 48 min left',46,[('16:40','Call the plumber'),('18:00','Call the bank')],(.62,1,0,.5),'Done')); return h.replace('</div>',"</div>",1).replace('<div class="ab rw g" style="left:14px;right:14px;bottom:16px',toast(t,'Added at 16:40',top=520)+'<div class="ab rw g" style="left:14px;right:14px;bottom:16px',1)
def s_note(t,s=2):
    ty=['','Blue lamp at the','Blue lamp at the corner shop'][min(s,2)]
    b=f'<div class="g kcard"><p class="ksay">Jot it down</p><div class="kadd" style="margin-top:14px"><span class="kin" style="{"" if ty else "color:var(--soft)"}">{ty or "Anything"}</span></div><p class="plab">Where does it go?</p>{chips(["Sort it later","A task","About Ar"],(2,) if s>2 else (0,))}{KB_("Keep it")}</div>'
    return kph(t,'lt',im(t,'day','coffee'),b,'16:20',blur=0,back=0)
# ================================================== 4 tasks
def s_tasks(t,s=0):
    tb=''.join(f'<button class="{"wb" if x=="This week" else "hb"}" style="flex:1;height:44px;padding:0;text-align:center;{B(t,16.5,700 if x=="This week" else 600)}">{x}</button>' for x in('Today','This week','Someday'))
    b=pan(356,54,tb,'0 5px','display:flex;align-items:center;gap:4px')+pan(420,276,tl_(t,'Pack for Alibaug','2 hours, in 4 steps',1,0,'',52)+tl_(t,'Finish the site copy','before Sunday',1,0,'',52)+tl_(t,'Order the present','10 min',0,s,'t1',52)+tl_(t,'Pay the electricity bill','before Monday',0,0,'',52)+tl_(t,'Clean up the photo folder','45 min',0,0,'',52),'8px 18px')+f'<button class="ab g rw" style="left:14px;right:14px;top:704px;height:50px;padding:0 18px;gap:12px;{B(t,16.5,700)}">{icon("note-pencil",24,IW[t],"var(--acc)")}3 quick notes to sort{icon("caret-right",17,"bold",st="margin-left:auto")}</button>'
    return scr(t,'day','plan','Tasks',f'{5-s} this week',b,'Tasks',pts='1,240' if not s else '1,250')
def s_sort(t,s=0):
    a,n=[('Ask about the January shoot','1 of 3'),('Blue lamp at the corner shop','2 of 3')][s]
    return card(t,'day','mentor','Where does this go?',f'<h3 class="kq" style="font-size:21px">{a}</h3><p class="kqs">{n}, noted today</p><div class="kopts">{kopt("sun-horizon","Today")}{kopt("calendar-blank","This week","","week")}{kopt("cloud","Someday")}{kopt("heart","Something about Ar")}</div>{lk("Throw it away")}',clock='15:44')
def s_task(t,s=0):
    b=pan(356,398,f'<p style="{B(t,15.5,600)};color:var(--soft)">Saturday 26, 2 hours in 4 steps</p><h2 style="{T(t,24)};margin:2px 0 6px">Pack for Alibaug</h2>'+tl_(t,'Clothes for two days','',0,1,'',46)+tl_(t,'Chargers and power bank','5 min',0,s,'t2',50)+tl_(t,'Book, camera, sunscreen','5 min',0,0,'',50)+tl_(t,'Print the ferry tickets','2 min',0,0,'',50)+f'<div class="rw" style="height:46px;gap:14px;{B(t,16.5,600)};color:var(--soft)">{icon("plus",22,"bold")}Add a step</div><div class="rw" style="gap:10px;margin-top:8px">{wb(t,"Start",196,52,"play",18)}{ob(t,"Move it",118,52,17)}</div>','18px 20px 0')
    return scr(t,'day','pack','Tasks','One task',b,'Tasks',pts='1,240' if not s else '1,245')
