from rev2 import *
W3='w_{}_{}_{}'
def big(t): return {'vice':34,'sky':30,'fl':34}[t]
def lw(t,tm,n,title,sub,act,body,shade=''):
    b=(f'<div class="ab" style="left:0;right:0;top:0;height:170px;background:linear-gradient({WASH[t]}f0,{WASH[t]}c0 55%,{WASH[t]}00)"></div>' if tm=='day' and t=='vice' and n in('steps','date') else '')+f'<div class="ab" style="left:48px;top:28px"><h1 style="{H(t,46)}">{title}</h1><p style="{B(t,18.5,600)};margin-top:3px">{sub}</p></div>'+fnav(t,tm,act)+shade+body
    h=hfull(t,'day' if tm=='day' else 'night',b,f'w_{t}_{tm}_{n}',w=1440,h=900,status=False).replace('class="ph ','class="ph lp ')
    return h.replace(icon('star-four',18,'fill'),icon(ui7.PI_[t],18,'fill'))
def bx(x,y,w,h,body,pad='22px 24px',ex=''): return f'<div class="ab g" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;padding:{pad};{ex}">{body}</div>'
def lh(t,a,b='',k=''): return f'<div class="rw" style="justify-content:space-between;height:32px"><h2 style="{T(t,23)}">{a}</h2><span data-k="{k}" style="{B(t,16,700)};color:var(--acc)">{b}</span></div>'
def lr(t,a,b='',star=0,on=0,k='',h=58): return f'<div class="rw" style="height:{h}px;gap:14px">{tk(on,k)}<span style="flex:1"><span style="display:block;{B(t,18,700)};{"color:var(--soft);text-decoration:line-through" if on else ""}">{a}</span>{f"<span style=\'{B(t,15,600)};color:var(--soft)\'>{b}</span>" if b else ""}</span>{icon("star",20,"fill","var(--acc)") if star else ""}</div>'
DD=[(10.8,.4,'Plan',0),(11.5,1,'Website copy',0),(13,1,'Lunch',0),(14,.75,'Client call',1),(15,1.5,'Edit the event reel',0),(18,.17,'Call the bank',0),(20,1,'Dinner',0),(21.5,.33,'Pack for Alibaug',0)]
import ui4 as _u4
def ltoday(t,tm,n,now,cur,sub,C,st,D,btn='Done'):
    old=ui6.LD if hasattr(ui6,'LD') else None; ui6.LD=D; h=ui7.hlap(t,tm,f'w_{t}_{tm}_{n}',now,cur,sub,C,st,D[-1])
    if old: ui6.LD=old
    h=h.replace(icon('star-four',18,'fill'),icon(ui7.PI_[t],18,'fill'))
    return h.replace('>Done</button>',f'>{btn}</button>',1) if btn!='Done' else h
def l_work(t,s=0):
    D=DD if not s else DD[:2]+DD[2:]
    if s: return ltoday(t,'day','work',12.1,13,'4 things left',[('Lunch','Next, 13:00',None),('Client call','14:00',None),('Edit the event reel','15:00',None)],(.2,0,0,0),DD)
    return ltoday(t,'day','work',11.87,11.5,'5 things left',[('Website copy','Now, 38 min left',40),('Lunch','13:00',None),('Client call','14:00',None)],(.2,0,0,0),DD)
def l_game(t,s=0): return ltoday(t,'night','game',22.1,21.9,'Free evening',[('Low Orbit','Playing, 25 min so far',42),('Read 10 pages','Then',None),('Close the day','Last',None)],(1,1,1,0),DD[:-1]+[(21.5,.33,'',0),(21.9,1,'Low Orbit',0)],'Stop')
def l_plan(t,s=0):
    N=('Website copy','Edit the event reel','Call the bank')[:2+s]; D=[(11.25,1,'Website copy',0),(13,1,'Lunch',0),(14,.75,'Client call',1),(15,1.5,'Edit the event reel',0)]+([(18,.17,'Call the bank',0)] if s else [])+[(20,1,'Dinner',0)]
    o=lambda ti,ex,on,k='':f'<div class="rw g" style="width:322px;height:76px;padding:0 20px;gap:12px"><span style="flex:1"><span style="display:block;{B(t,17.5,700)}">{ti}</span><span style="{B(t,15,600)};color:var(--soft)">{ex}</span></span>{tk(on,k)}</div>'
    b=fstreet(t,0,D,new=N)+f'<div class="ab rw" style="left:48px;right:48px;top:674px;justify-content:space-between;gap:30px"><div class="rw" style="gap:18px"><img src="{u(f"k_{t}_talk")}" alt="" style="width:92px;height:92px;margin:-18px 0 -10px"><div><h2 style="{T(t,27)}">Which ones matter today?</h2><p style="{B(t,17,600)};margin-top:4px">Up to three. They drop into your day. Drag to move, pull an edge to make one longer.</p></div></div>{wb(t,"Start with Website copy",None,56,"play",18)}</div><div class="ab" style="left:48px;top:782px;width:1344px;display:flex;justify-content:space-between">{o("Website copy","1 hour",1)}{o("Edit the event reel","1 h 30",1)}{o("Call the bank","10 min",s,"bank")}{o("Water the plants","5 min",0)}</div>'
    return lw(t,'day','plan','Plan your day','Two minutes, then it is sorted','Today',b)
def l_tasks(t,s=0):
    c=lambda x,ti,ex,L:bx(x,528,432,324,lh(t,ti,ex)+''.join(lr(t,*a) for a in L),'20px 24px')
    b=c(48,'Today','2 h left',[('Edit the event reel','now',1),('Call the bank','18:00',1),('Pack for Alibaug','21:30',0),('Water the plants','any time',0,s,'pl')])+c(504,'This week','3 h',[('Finish the site copy','before Sunday',1),('Pay the electricity bill','before Monday'),('Order the present','10 min'),('Clean up the photo folder','45 min')])+c(960,'Someday','no rush',[('Learn three songs on the uke',''),('Sort the cable drawer','20 min'),('Fix the desk lamp','noted today')])
    return lw(t,'day','home','Tasks','Star up to three big things a day','Tasks',b)
def l_us(t,s=0):
    b=bx(48,528,432,324,f'<p style="{B(t,17,600)};color:var(--soft)">Next, Saturday 26 at 11:00</p><h2 style="{T(t,32)};margin:4px 0 10px">Day out</h2>'+''.join(f'<div class="rw" style="height:40px;gap:16px;{B(t,17.5,600)}"><span style="width:58px;color:var(--soft)">{a}</span>{c}</div>' for a,c in(('11:00','Ferry'),('13:00','Lunch by the water'),('16:00','The beach')))+f'<div class="rw" style="gap:10px;margin-top:18px">{wb(t,"See the day",170,50,None,17.5)}{ob(t,"Change",110,50,17)}</div>','24px 26px')
    b+=bx(504,528,432,324,lh(t,'December','Add a plan')+month(t),'16px 28px')
    b+=bx(960,528,432,324,lh(t,'Special days')+''.join(f'<div class="rw" style="height:44px;justify-content:space-between;{B(t,17,600)}"><b>{a}</b><span style="color:var(--soft)">{c}</span></div>' for a,c in(('Day 250','in 29 days'),('One year','17 May')))+f'<div style="height:14px"></div>'+lh(t,'Things about Ar','11')+''.join(f'<p style="{B(t,17,600)};line-height:42px">{a}</p>' for a in('Filter coffee, no sugar','The new museum wing')),'20px 26px')
    return lw(t,'night','date','Us','Day 221 together','Us',b)
def l_shelf(t,s=0):
    r=lambda n,a,p,k,bt:f'<div class="rw" style="height:128px;gap:20px">{cover(n,82)}<span style="flex:1"><span style="display:block;{T(t,22)}">{n}</span><span style="display:block;{B(t,16.5,600)};color:var(--soft);margin:4px 0 12px">{a}</span>{meter(p,8)}</span><button class="ob" data-k="{k}" style="height:48px;padding:0 20px;{B(t,17,700)}">{bt}</button></div>'
    b=bx(48,528,660,324,lh(t,'On the go','2')+r('Low Orbit','12 of about 28 hours',43,'','Play')+r('The Long Tide',f'Page {142+5*s} of 310',46+s,'five','+5'),'20px 26px')
    b+=bx(732,528,318,324,lh(t,'Up next','Add')+f'<div class="rw" style="gap:20px;margin-top:22px">{cover("Paper Moons",112)}{cover("Small Hours",112)}</div>','20px 26px')
    b+=bx(1074,528,318,324,lh(t,'For tonight')+f'<p style="{B(t,17,600)};margin:16px 0 8px;color:var(--soft)">How long have you got?</p>{chips(["1 hour","All evening"],(0,))}<p style="{B(t,17,600)};margin:14px 0 8px;color:var(--soft)">Easy, or a proper one?</p>{chips(["Easy","Proper"],(0,))}'+f'<div style="margin-top:20px">{wb(t,"Find me one",266,50,None,17.5)}</div>','20px 26px')
    return lw(t,'night','read','Shelf','2 on the go, 2 waiting','Shelf',b)
def l_set(t,s=0):
    side=''.join(f'<button class="rw" style="height:52px;width:100%;gap:14px;padding:0 16px;border-radius:14px;text-align:left;{B(t,17.5,700 if k=="look" else 600)};{"background:color-mix(in srgb,var(--ink) 10%,transparent)" if k=="look" else ""}">{icon(i,24,IW[t],"var(--acc)")}{a}</button>' for i,a,k in SETL+[('arrow-counter-clockwise','Start fresh','')])
    w=''.join(f'<div data-k="w{q}" style="flex:1"><div style="height:188px;border-radius:18px;overflow:hidden;box-shadow:{"0 0 0 4px var(--acc)" if q==t else "none"}"><img src="{u(im(q,"day","walk"))}" alt="" style="width:100%;margin-top:-90px"></div><p style="{B(t,18,700)};margin-top:12px">{n}</p></div>' for q,n in NAME.items())
    b=bx(48,150,320,702,side,'22px 16px')+bx(392,150,1000,310,lh(t,'World')+f'<div style="display:flex;gap:22px;margin-top:14px">{w}</div>','20px 28px')+bx(392,484,1000,368,krow('Day and night','<span class="kd">Follows the sun</span>')+krow('Pictures move',sw(1),'For 30 seconds, then they rest')+krow('Little secrets',sw(1))+krow('Sounds',sw(s,'snd'),'A small one when you finish')+krow('The pop-up starts with Windows',sw(1)),'14px 28px')
    return lw(t,'day','home','Settings','Same settings on every device','',b).replace('height:900px;max-width:none">','height:900px;max-width:none;filter:blur(14px);transform:scale(1.07)">',1)
def l_find(t,s=1):
    base=l_work(t,0); q=('','call the plumber 10 min')[min(s,1)]
    r=lambda i,a,b_,on=0:f'<div class="rw" style="height:60px;gap:16px;padding:0 18px;border-radius:14px;{"background:color-mix(in srgb,var(--acc) 16%,transparent)" if on else ""}">{icon(i,25,IW[t],"var(--acc)")}<span style="flex:1;{B(t,18.5,700)}">{a}</span><span style="{B(t,16,600)};color:var(--soft)">{b_}</span></div>'
    L=r('calendar-check','Put “Call the plumber” at 16:40','10 min, Enter',1)+r('tray','Keep it for later','')+r('magnifying-glass','Look for “plumber”','2 notes') if s else r('play','Start Website copy','now',1)+r('note-pencil','Jot something down','')+r('heart','Day out, Saturday 26','')
    box=f'<div class="ab" style="inset:0;z-index:50;background:#1a102f59"></div><div class="ab" style="z-index:51;left:380px;top:170px;width:680px;background:{ {"vice":"#fff9f3","sky":"#fbfdff","fl":"#fffaee"}[t]};border-radius:{BR[t]}px;box-shadow:0 30px 80px #1a0f2a66;padding:14px"><div class="rw" style="height:70px;gap:16px;padding:0 18px;border-bottom:1.5px solid color-mix(in srgb,var(--ink) 14%,transparent);margin-bottom:10px">{icon("plus",27,"bold","var(--acc)")}<span style="flex:1;{B(t,23,600)};{"" if q else "color:var(--soft)"}">{q or "Add or find anything"}<i style="display:inline-block;width:2.5px;height:26px;background:var(--acc);margin-left:3px;vertical-align:-4px"></i></span><span style="{B(t,15,600)};color:var(--soft)">Ctrl K</span></div>{L}</div>'
    return base[:base.rindex('</div>')]+box+'</div>'
def l_added(t):
    D=DD[:5]+[(16.67,.17,'Call the plumber',0)]+DD[5:]; return ltoday(t,'day','work',11.9,11.5,'6 things left',[('Website copy','Now, 36 min left',42),('Lunch','13:00',None),('Client call','14:00',None)],(.2,0,0,0),D)
def l_findx(t,s=1): return l_added(t) if s==2 else l_find(t,s)
l_findx.show=1
def l_close(t,s=0):
    R=[('Annual report, second draft',1,''),('Send the film invoice',1,''),('Call the printer',1,''),('Pitch deck for the foundation',s,'deck')]
    b=bx(48,528,660,324,f'<div class="rw" style="gap:20px;align-items:flex-start"><img src="{u(f"k_{t}_calm")}" alt="" style="width:120px;height:120px;margin:-14px 0 0 -14px"><div style="flex:1"><h2 style="{T(t,28)};line-height:1.2">What got done today?</h2><p style="{B(t,18,600)};margin-top:8px;line-height:1.4">One minute. Whatever is left gets a time, so you can stop thinking about it.</p></div></div><div class="krow" style="margin-top:18px;min-height:64px"><span class="kt">I’m holding: the cut list<small>You were at: shot 14</small></span><span class="kd">Tomorrow, 11:00</span></div>','28px 30px')
    b+=bx(732,528,660,324,''.join(lr(t,a,'',0,o,k,52) for a,o,k in R)+f'<div style="margin-top:12px">{wb(t,"Good night" if s else "That was the day",604,52,None,18)}</div>','20px 28px')
    return lw(t,'night','chai','Close the day','23:10','Today',b)
# ================================================== windows pop-up
def desk(x,w=390,h=844,ex=''): return f'<div style="position:relative;width:{w}px;height:{h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;{ex}">{x}</div>'
def pz(x,w,h,k): return f'<div style="width:{w*k:.0f}px;height:{h*k:.0f}px;flex:none"><div style="transform:scale({k});transform-origin:0 0;width:{w}px;height:{h}px">{x}</div></div>'
def p_open(t,s=0): return desk(pz(ui7.pop(t,f's_{t}_night_work','Finish the site copy','Now, 24 min left',52,f'Step {2+s} of 3: {("check the links","send it")[s]}',[('Then','Pack for Alibaug')]).replace('>Step done<',' data-k="st">Step done<'),360,576,1.08))
def p_small(t,s=0):
    m=ui7.mini(t,'Finish the site copy','24 min left',52)
    return desk((ui7.nudge(t,'You have been at it for an hour. Water, and a stretch?','Ten minutes off','Keep going') if s else '<div style="height:150px"></div>')+m)
p_small.show=1
class PN(MS):
    def __call__(m,t,s=0): x=SHOT[(t,*m.b,*m.t[:s])][1]; return desk(f'<div class="kboard" style="width:380px;height:auto;padding:0;background:none;display:block">{x}</div>',h=260)
class WN2(MS):
    def __call__(m,t,s=0): x=SHOT[(t,*m.b,*m.t[:s])][2]; return desk(f'<div style="transform:scale(1.46);transform-origin:50% 50%"><div class="kboard" style="width:252px;height:252px;padding:0;background:none;display:block">{x.replace("kdv kwat","kdv kwat nom")}</div></div>',h=420)
PASK=PN(['mode:work'],['skip','more'],show=1); PHOLD=PN(['mode:came'],['when:1','hold','jump','go2'],show=3)
WASK=WN2(['mode:work'],['skip','more'],show=1); WHOLD=WN2(['mode:came','when:1','hold'],['jump','go2'],show=1)
def wt(t,n,off=0,w=330): return desk(ui7.watch(face(t,n,off),w),h=420)
FN=('work','steps','date','game','sleep')
def w_day(t,s=0): return wt(t,FN[s])
def w_off(t,s=0): return wt(t,'work',s)
w_off.show=1
def w_leave(t,s=0):
    v=ui7.vars_(t); bg={'vice':'#2a1145','sky':'#0f1f3f','fl':'#132428'}[t]
    a=(f'<p style="{H(t,58)};line-height:1">Leave<br>now</p><p style="{B(t,24,600)};color:var(--soft);margin-top:16px">Ferry at 11:00</p><div class="rw" style="gap:16px;margin-top:24px;justify-content:center"><span data-k="go" style="width:84px;height:84px;border-radius:50%;background:#fff8f0;color:{bg};display:flex;align-items:center;justify-content:center">{icon("check",40,"bold")}</span><span style="width:84px;height:84px;border-radius:50%;background:#ffffff26;display:flex;align-items:center;justify-content:center">{icon("clock",40,"bold")}</span></div>' if not s else f'<p style="{H(t,60)}">10:21</p><p style="{B(t,26,600)};color:var(--soft);margin-top:14px;line-height:1.35">On the way.<br>39 min to the ferry</p>')
    return desk(ui7.watch(f'<div class="gx {t}" style="position:relative;width:450px;height:450px;border-radius:50%;background:{bg};{v};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">{a}</div>',330),h=420)
ui2.CSS+='.nom{margin:0!important;animation:none!important}.kpan{animation:none}'
