from rev1 import *
def s_signin(t,s=0):
    return card(t,'day','rest','Keep it safe',f'<div class="kadd" style="margin-top:14px"><span class="kin" style="{"" if s else "color:var(--soft)"}">{"ro@example.com" if s else "Your email"}</span></div>'+KB_('Send me a link' if s<2 else 'Check your email',c='' if s else 'dim'),'I send one link, no password. Then your phone, laptop and watch all show the same day.' if s<2 else 'The link is on its way. Tap it on any of your devices.',clock='10:29',back=0)
# ================================================== 5 shelf
def s_shelf(t,s=0):
    row=lambda n,a,p,k,b:f'<div class="rw" style="height:104px;gap:16px">{cover(n,66)}<span style="flex:1"><span style="display:block;{T(t,19)}">{n}</span><span style="display:block;{B(t,15.5,600)};color:var(--soft);margin:3px 0 9px">{a}</span>{meter(p)}</span><button class="ob" data-k="{k}" style="height:44px;padding:0 16px;{B(t,16,700)}">{b}</button></div>'
    b=pan(356,232,row('Low Orbit','12 of about 28 hours',43,'play','Play')+row('The Long Tide',f'Page {142+5*s} of 310',46+s,'five','+5'),'10px 18px')
    b+=pan(598,152,f'<div class="rw" style="height:86px;gap:14px;margin-top:4px"><span style="flex:1"><span style="display:block;{T(t,18)}">Up next</span><span style="{B(t,15.5,600)};color:var(--soft)">2 on the shelf</span></span>{cover("Paper Moons",54)}{cover("Small Hours",54)}</div><button class="rw" data-k="pick" style="height:44px;width:100%;gap:10px;color:var(--acc);{B(t,16.5,700)}">{icon("shuffle",22,"bold")}Find me one for tonight</button>','8px 18px')
    return scr(t,'night','read','Shelf','2 on the go',b,'Shelf',clock='22:05',pts='1,240' if not s else '1,245')
def s_book(t,s=0):
    p=142+10*s
    return card(t,'night','read','The Long Tide',f'<div class="rw" style="gap:18px;margin-top:16px">{cover("The Long Tide",96)}<div style="flex:1"><p style="font-size:17px;font-weight:700">Page {p} of 310</p><div style="margin:9px 0 12px">{meter(round(p/3.1),9)}</div><p class="kqs" style="line-height:1.4">Ten pages a day finishes it around {("10","9")[s]} January.</p></div></div>'+krows([krow('I’m on page',step(str(p),'plus'))])+KB_('Read for 20 min')+lk('Finished it'),clock='22:06')
def s_game(t,s=0):
    return card(t,'night','game','Low Orbit',f'<div class="rw" style="gap:18px;margin-top:16px">{cover("Low Orbit",96)}<div style="flex:1"><p style="font-size:17px;font-weight:700">12 of about 28 hours</p><div style="margin:9px 0 12px">{meter(43,9)}</div><p class="kqs" style="line-height:1.4">The story takes most people 28 hours. Everything in it, 45.</p></div></div>'+krows([krow('Tonight',step('1 h' if not s else '1 h 30','plus'),'I’ll say when it’s time to stop')])+KB_('Play')+lk('Put it back on the shelf'),clock='22:08')
def s_pick(t,s=0):
    if s==0: b=f'<p class="plab">How long have you got?</p>{chips(["30 min","1 hour","All evening"],(1,))}<p class="plab">How much is left in you?</p>{chips(["Not much","Plenty"],(0,))}{KB_("Find me one")}'; return card(t,'night','rest','What are you in the mood for?',b,clock='22:09')
    b=f'<div class="rw" style="gap:18px;margin-top:16px">{cover("Paper Moons",96)}<div style="flex:1"><p class="kqs" style="line-height:1.45;color:var(--ink)">Short puzzles, no losing. Six hours in all, and you can stop after any of them.</p></div></div>{KB_("Play this")}{lk("Another one")}'
    return card(t,'night','rest','Paper Moons',b,clock='22:09')
def s_addshelf(t,s=1):
    f=('','paper mo')[min(s,1)]; res='' if not s else f'<div class="krow" style="min-height:84px;gap:14px">{cover("Paper Moons",48)}<span class="kt">Paper Moons<small>Game, about 6 hours</small></span><span style="color:var(--acc);display:flex">{icon("check-circle",26,"fill")}</span></div><p class="plab">Where does it go?</p>{seg(["Next","Now","Finished"],0)}'
    return kph(t,'dk',im(t,'night','game'),f'<div class="g kcard"><p class="ksay">What’s it called?</p><div class="kadd" style="margin:14px 0 6px"><span class="kin" style="background:color-mix(in srgb,var(--ink) 10%,transparent);{"" if f else "color:var(--soft)"}">{f or "A game or a book"}</span></div>{res}{KB_("Put it on the shelf",c="" if s else "dim")}</div>','22:11')
# ================================================== 6 us
def s_us(t,s=0):
    b=pan(356,166,f'<p style="{B(t,16,600)};color:var(--soft)">Next, Saturday 26 at 11:00</p><h2 style="{T(t,25)};margin:3px 0 4px">Day out</h2><p style="{B(t,16,600)}">Ferry, lunch, the beach</p><div class="rw" style="gap:10px;margin-top:14px">{wb(t,"See the day",150,44,None,16.5)}{ob(t,"Change",96,44,16.5)}</div>','18px 20px')
    b+=pan(532,222,lnk(t,'calendar-blank','Coming up','4 plans','up',51)+lnk(t,'heart','Special days','Day 250 is next','days',51)+lnk(t,'note-pencil','Things about Ar','11','ar',51)+lnk(t,'lightbulb','Ideas for a day out','6','',51),'9px 18px')
    return scr(t,'day','date','Us','Day 221 together',b,'Us',pts=None)
def month(t,sel=26):
    w=''.join(f'<span style="text-align:center;{B(t,14.5,600)};color:var(--soft)">{x}</span>' for x in 'MTWTFSS'); c='<span></span>'+''.join(f'<span style="width:42px;height:38px;margin:0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;{B(t,16,700 if d==24 else 600)};{"background:var(--nb);color:var(--nk,#fff)" if d==24 else ""}">{d}<i style="width:6px;height:6px;border-radius:6px;margin-top:1px;background:{"#e0486b" if d in(26,31) else "var(--acc)" if d in(12,18,27) else "transparent"}"></i></span>' for d in range(1,32))
    return f'<div style="display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px">{w}{c}</div>'
def s_up(t,s=0):
    r=lambda d,a,b,h=0:f'<div class="rw" style="height:46px;gap:14px;{B(t,17,600)}"><span style="width:62px;color:var(--soft)">{d}</span><span style="flex:1;font-weight:700">{a}</span><span style="{B(t,15,600)};color:var(--soft)">{b}</span>{icon("heart",18,"fill","#e0486b") if h else ""}</div>'
    b=pan(150,310,f'<div class="rw" style="justify-content:space-between;height:34px"><h2 style="{T(t,20)}">December</h2><span class="rw" style="gap:16px">{icon("caret-left",20,"bold")}{icon("caret-right",20,"bold")}</span></div>'+month(t),'12px 18px')+pan(470,284,r('Sat 26','Day out','11:00',1)+r('Sun 27','Friends','19:30')+r('Thu 31','Dinner','20:30',1)+r('Sat 2','Comic con','all day')+wb(t,'Add a plan',None,50,'plus',18).replace('<button','<button data-k="add"',1).replace('style="','style="width:100%;margin-top:14px;',1),'10px 18px')
    return scr(t,'day','date','Coming up','4 plans',b,'Us',pts=None,calm=1)
def s_what(t,s=0):
    if s: return p_who(t,'dk',im(t,'night','cinema_2'),'Cinema',1,(['Tonight','Sat 26','Pick a day','21:00'],(0,3)))
    h=p_what(t); return h.replace('<button class="ptile">','<button class="ptile" data-k="cin">',1)
WN=(['Sat 26','Sun 27','Pick a day','19:00'],(0,3))
def s_who(t,s=0): h=p_who(t,'lt',im(t,'day','wedding_'+'123'[s]),'Wedding',s,WN); return h.replace('<button class="">Both of us','<button class="" data-k="both">Both of us').replace('<button class="">Friends','<button class="" data-k="fr">Friends')
def s_moviewho(t,s=0):
    return p_who(t,'dk',im(t,'night',('movie','apart')[s]),'Movie night',1,(['Tonight','Tomorrow','Pick a day','21:30'],(0,3)),'<p class="plab">Where?</p>'+seg(['Same sofa','Each at home'],s)).replace('<button class="">Each','<button class="" data-k="apart">Each')
def s_setx(t,s=0): return s_look(t) if s else s_set(t)
def s_fitx(t,s=0): return s_added(t) if s else s_fit(t)
def s_plantoday(t,s=0): return day_(t,('cinema_2','night','21:05','Nearly done','Cinema','Now, until 23:45',14,[('Then','Read 10 pages'),('Last','Close the day')],(1,1,1,0),'Done'))
def s_dayout(t,s=0):
    R=[('11:00','Ferry','2 tickets',0),('13:00','Lunch by the water','',0),('16:00','The beach','sunset 18:06',0),('20:15','Ferry back','',0)]
    r=''.join(f'<div class="krow tl"><span class="kh1">{a}</span><span class="kt">{b}</span><span class="kd">{c}</span></div>' for a,b,c,_ in R)
    return card(t,'day','date','Day out',f'<div style="margin-top:10px">{r}</div><div class="knext"><span>10:20</span><div><b>Leave the house</b><small>Traffic is slow on Saturdays. I’ll ask at 10:00.</small></div></div>{KB_("That’s the day")}{lk("Add a stop")}','Saturday 26, both of you',clock='15:52')
def s_live(t,s=0):
    b=pan(356,398,f'<p style="{B(t,16,600)};color:var(--soft)">Next, at 13:00</p><h2 style="{T(t,25)};margin:3px 0 8px">Lunch by the water</h2>'+tl_(t,'Ferry','11:00',0,1,'',50)+tl_(t,'Lunch by the water','13:00',0,s,'lunch',50)+tl_(t,'The beach','16:00',0,0,'',50)+tl_(t,'Ferry back','20:15',0,0,'',50)+f'<p style="{B(t,16,600)};color:var(--soft);margin:10px 0 0;line-height:1.4">No reminders today. Work waits till Monday.</p><div class="rw" style="gap:10px;margin-top:12px">{wb(t,"Add a photo",176,46,"camera",17)}{ob(t,"End the day",128,46,16.5)}</div>','18px 20px 0')
    return hfull(t,'day',wash(t,'day','date')+ghead(t,'Day 223','Day out, just the two of you',None)+b,im(t,'day','date'),clock='12:40')
def s_movielive(t,s=0):
    if s==0: b=f'<div class="rw" style="gap:12px;margin-top:16px">{"".join(f"<div class=rw style=flex:1;gap:10px;height:52px><img src={u(chr(104)+chr(101)+chr(97)+chr(100)+chr(95)+t+chr(95)+w)} style=width:44px;height:46px;object-fit:cover;object-position:top><b style=font-size:17px>{n}</b></div>" for w,n in(("ro","Ready"),("ar","Ready")))}</div>{KB_("Count us in")}{lk("Wait, getting snacks")}'; return card(t,'night','apart','Press play together',b,'Pick the film and pause at the very start. I count, you both press play.',clock='21:29')
    if s in(1,2,3): return card(t,'night','apart',f'<span style="display:block;text-align:center;font-size:96px;line-height:1">{4-s}</span>',f'<p class="ksub" style="text-align:center">Press play on one</p>',clock='21:30',back=0)
    return card(t,'night','apart','Playing for both of you',f'<div style="margin:18px 0 4px">{meter(22,9)}</div><p class="kqs">26 min in, until 23:28</p>{KB_("Pause for both")}{lk("Stop here for tonight")}',clock='21:56',back=0)
def s_trip(t,s=0):
    return card(t,'day','flight_2','Goa, tomorrow',krows([krow('Leave by 05:40',icon('car',24,'bold','var(--acc)'),'Flight at 08:10, terminal 1'),krow('Tickets and IDs',sw(1),'Kept on this phone'),krow('Pack',f'<span class="kd">{6+s} of 9</span>','Chargers, sunscreen, book')])+KB_('Finish packing')+lk('Change the plan'),'Four days, both of you',clock='19:10')
def s_days(t,s=0):
    r=lambda a,b,c,on=0:f'<div class="krow" style="min-height:58px"><span class="kt">{a}<small>{b}</small></span><span class="kd" style="{"color:var(--acc);font-weight:700" if on else ""}">{c}</span></div>'
    return card(t,'night','date','Special days',krows([r('Day 250','Friday 22 January','in 29 days',1),r('Ar’s birthday','I ask for ideas three weeks before','in spring'),r('One year','Monday 17 May','in 144 days'),r('Day 1','Sunday 17 May 2026','221 days ago')])+KB_('Add a day'),clock='21:12')
def s_ar(t,s=0):
    n=lambda a,b:f'<div class="krow" style="min-height:56px"><span class="kt">{a}<small>{b}</small></span></div>'
    L=([n('Liked the blue lamp at the corner shop','just now')] if s else [])+[n('Filter coffee, no sugar','drinks'),n('Wants to see the new museum wing','places')]+([] if s else [n('Hates coriander','food')])+[n('Left headphone keeps cutting out','present ideas')]
    return card(t,'day','date','Things about Ar',f'<div class="kadd" style="margin-top:14px"><span class="kin" style="color:var(--soft)">Something to remember</span><span class="kplus" data-k="add">{icon("plus",24,"bold")}</span></div>'+krows(L)+KB_('Ideas from these'),clock='16:21')
# ================================================== 7 you
AWARD={'vice':'points','sky':'points','fl':'points'}
def s_me(t,s=0):
    b=pan(356,122,f'<div class="rw" style="gap:16px;height:100%"><span style="{H(t,46)};color:var(--acc)">1,240</span><span style="flex:1;{B(t,16.5,600)};line-height:1.35">points to spend<br><span style="color:var(--soft)">6 good days this month</span></span></div>','0 20px')
    b+=pan(488,266,lnk(t,'gift','Treats','3 you can get','treats',50)+lnk(t,'medal','Badges','14 of 40','badges',50)+lnk(t,'chart-bar','Your week','','week',50)+lnk(t,'magnifying-glass','Little secrets','4 of 12','',50)+lnk(t,'gear-six','Settings','','set',50),'7px 18px')
    return scr(t,'day','coffee','You','Six days in a row',b,'',pts=None)
def s_treats(t,s=0):
    P=1240-600*s; r=lambda i,a,c,k='':f'<div class="rw" style="height:60px;gap:14px">{icon(i,26,IW[t],"var(--acc)")}<span style="flex:1"><span style="display:block;{B(t,17.5,700)}">{a}</span><span style="{B(t,15,600)};color:var(--soft)">{c:,} points</span></span>'+(f'<button class="ob" data-k="{k}" style="height:44px;padding:0 16px;{B(t,16,700)}">{"Get it" if not(k=="take" and s) else "Yours"}</button>' if c<=P or k=='take' else f'<span style="{B(t,15,600)};color:var(--soft)">{c-P:,} to go</span>')+'</div>'
    b=pan(356,392,r('fork-knife','Takeaway night',600,'take')+r('ice-cream','Ice cream',150)+r('bed','A slow Sunday',400)+r('game-controller','A new game',2000)+r('ticket','Two concert tickets',3500)+f'<button class="rw" style="height:50px;gap:12px;color:var(--acc);{B(t,16.5,700)}">{icon("plus",22,"bold")}Add your own treat</button>','14px 18px')
    return scr(t,'day','eat','Treats',f'{P:,} points to spend',b,'',pts=None)
def s_badges(t,s=0):
    A=[('First day',1,'flag'),('Ten walks',1,'sneaker-move'),('Back again',1,'arrow-u-up-left'),('Slept by one',1,'moon'),('First book',1,'book-open'),('Clear desk',1,'check'),('Fifty pages',.7,'book-open'),('Date day',.5,'heart'),('100 push-ups',.4,'barbell')]
    g=''.join(f'<div style="width:33.3%;height:120px;text-align:center;padding-top:14px">{ui7.shape(t,62,p,i)}<p style="{B(t,15,600)};margin-top:9px">{n}</p></div>' for n,p,i in A)
    b=pan(356,398,f'<div style="display:flex;flex-wrap:wrap">{g}</div>','12px 10px')
    return scr(t,'night','walk','Badges','14 of 40',b,'',pts=None,clock='21:20')
def s_week(t,s=0):
    D=[('F',5.5,1.2,1),('S',2,3,5),('S',1.2,2.5,4),('M',6.5,.8,0),('T',7,.6,1),('W',6,1.5,0),('T',4.2,1,0)]; C=('var(--acc)','#e9a23b','#e0486b')
    bars=''.join(f'<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:126px;gap:3px">'+''.join(f'<i style="width:24px;height:{v*11:.0f}px;border-radius:6px;background:{c}"></i>' for v,c in reversed(list(zip((w,p,o),C))) if v)+f'<span style="{B(t,15,600)};margin-top:4px">{d}</span></div>' for d,w,p,o in D)
    lg=''.join(f'<span class="rw" style="gap:7px"><i style="width:13px;height:13px;border-radius:4px;background:{c}"></i>{n}</span>' for n,c in zip(('Work','Games and books','Together'),C))
    b=pan(356,206,f'<div style="display:flex">{bars}</div><div class="rw" style="justify-content:space-between;margin-top:12px;{B(t,15,600)}">{lg}</div>','16px 18px')
    b+=pan(572,182,f'<h2 style="{T(t,19)}">What got in the way</h2>'+''.join(f'<div class="rw" style="height:36px;gap:12px;{B(t,16.5,600)}"><span style="flex:1">{a}</span><span style="width:96px">{meter(c*20,8)}</span><span style="width:16px;text-align:right">{c}</span></div>' for a,c in(('Something came up',4),('It took longer',2),('I forgot about it',1)))+'','16px 18px 0')
    return scr(t,'day','home','Your week','32 hours of work, 11 together',b,'',pts=None)
def s_secrets(t,s=0):
    r=lambda a,b,on:f'<div class="rw" style="height:62px;gap:14px">{icon("eye" if on else "eye-slash",26,IW[t],"var(--acc)" if on else "var(--soft)")}<span style="flex:1"><span style="display:block;{B(t,17.5,700)};{"" if on else "color:var(--soft)"}">{a}</span><span style="{B(t,15.5,600)};color:var(--soft)">{b}</span></span></div>'
    F={'vice':'The flamingo on the wall','sky':'The spider on a thread','fl':'The case by the bench'}[t]
    b=pan(356,398,r(F,'Found on 12 December',1)+r('A light in the sky','Found on a late walk',1)+r('The dog’s name','Found by tapping him twice',1)+r('Midnight snack','Found at 00:41',1)+r('Not found yet','It only comes out in the rain',0)+r('Not found yet','Someone on the ferry knows',0),'12px 18px')
    return scr(t,'night','walk','Little secrets','4 of 12 found',b,'',pts=None,clock='21:22')
SETL=[('palette','How it looks','look'),('clock','My day','myday'),('sneaker-move','Every day','every'),('bell','Reminders and focus','rem'),('calendar-blank','Calendars','cal'),('device-mobile','This phone','phone'),('watch','Watch','watch')]
def s_set(t,s=0):
    V={'look':NAME[t],'myday':'9:00 to 2:00','every':'4 habits','rem':'Six a day','cal':'2 on','phone':'','watch':'Connected'}
    b=pan(150,604,''.join(lnk(t,i,a,V[k],k,66) for i,a,k in SETL)+f'<div style="border-top:1.3px solid color-mix(in srgb,var(--ink) 16%,transparent);margin:12px 0 6px"></div>'+lnk(t,'arrow-counter-clockwise','Start fresh','','',60)+f'<p style="{B(t,15,500)};color:var(--soft);line-height:1.4;padding-left:39px">Keeps your books, games and photos. Asks twice.</p>','8px 18px')
    return scr(t,'day','home','Settings','Everything can wait',b,'',pts=None,calm=1)
def s_look(t,s=0):
    w=''.join(f'<div style="flex:1;text-align:center"><div style="height:112px;border-radius:16px;overflow:hidden;box-shadow:{"0 0 0 3.5px var(--acc)" if q==t else "none"}"><img src="{u(im(q,"day","walk"))}" alt="" style="width:100%;margin-top:-46px"></div><p style="{B(t,15.5,700)};margin-top:9px">{n}</p></div>' for q,n in NAME.items())
    b=pan(150,204,f'<h2 style="{T(t,19)};margin-bottom:12px">World</h2><div style="display:flex;gap:12px">{w}</div>','16px 18px')
    b+=pan(364,316,krow('Day and night','<span class="kd">Follows the sun</span>')+krow('Pictures move',sw(1),'For 30 seconds, then they rest')+krow('Little secrets',sw(1))+krow('Sounds',sw(s,'snd'),'A small one when you finish')+krow('Bigger words',sw(0)),'10px 18px')
    return scr(t,'day','home','How it looks',NAME[t],b,'',pts=None,calm=1)
def s_rem(t,s=0):
    b=pan(150,262,krow('How’s it going?',sw(1),'At the end of a clock, or after a quiet hour')+krow('At most',step('6 a day'))+krow('Never before',step('9:30'))+krow('Quiet in meetings',sw(1)),'8px 18px')
    b+=pan(422,262,f'<h2 style="{T(t,19)};margin:6px 0 2px">Where I ask</h2>'+krow('The pop-up on the laptop',sw(1))+krow('A buzz on the watch',sw(1))+krow('A note on this phone',sw(s,'ph'),'Only if the other two are away')+krow('Clock',step('20 min')),'8px 18px')
    return scr(t,'day','home','Reminders','Six a day at most',b,'',pts=None,calm=1)
def s_cal(t,s=0):
    b=pan(150,250,f'<h2 style="{T(t,19)};margin:6px 0 2px">What I can see</h2>'+krow('Work',sw(1),'Meetings only. Never the notes')+krow('Personal',sw(1))+krow('Birthdays',sw(s,'b')),'8px 18px')
    b+=pan(410,250,f'<h2 style="{T(t,19)};margin:6px 0 2px">From your work calendar</h2><p style="{B(t,16,500)};color:var(--soft);line-height:1.4;margin:4px 0 6px">Keep any of these as a task, with time to do it.</p>'+krow('Send notes after the client call','<button class="ktime" style="height:44px">Add</button>','Today, 15:00')+krow('Review the cut','<button class="ktime" style="height:44px">Add</button>','Tomorrow'),'8px 18px')
    return scr(t,'day','home','Calendars','Read only',b,'',pts=None,calm=1)
def s_watchset(t,s=0):
    F=[ui7.watch(face(t,n),66) for n in('work','steps','sleep')]
    b=pan(150,220,f'<h2 style="{T(t,19)};margin-bottom:14px">Face</h2><div style="display:flex;justify-content:space-between">{"".join(F)}</div>','16px 18px')
    b+=pan(380,296,krow('Same world as the phone',sw(1))+krow('Buzz for “How’s it going?”',sw(1))+krow('Buzz when it’s time to leave',sw(1))+krow('Buzz when a clock ends',sw(s,'c'))+krow('Steps','<span class="kd">Read a minute ago</span>'),'8px 18px')
    return scr(t,'day','home','Watch','Connected',b,'',pts=None,calm=1)
def s_myday(t,s=0):
    lab=lambda a,b,m=0:f'<div style="display:flex;justify-content:space-between;margin-top:{m}px;{B(t,17.5,700)}"><span>{a}</span><span style="color:var(--acc)">{b}</span></div>'
    b=pan(150,250,lab('Awake','9:00 to 2:00',4)+hbar(9,26,'color-mix(in srgb,var(--acc) 45%,transparent)')+lab('Work','11:00 to 23:00',20)+hbar(11,23)+f'<div class="khrs" style="margin-top:10px"><span>6</span><span>12</span><span>18</span><span>0</span><span>6</span></div>','16px 18px')
    b+=pan(410,300,krow('Lunch',step('13:30'))+krow('Weekends',sw(1),'Later start, no work unless you add it')+krow('Plan at most',step('70%'),'Of the free time. The rest is for life')+krow('Ask me to close the day',step('23:15')),'8px 18px')
    return scr(t,'day','home','My day','Everything follows these hours',b,'',pts=None,calm=1)
def s_every(t,s=0):
    b=pan(150,420,krow('Steps',step('10,000'),'From your watch')+krow('Push-ups',step('20'))+krow('Plank',step('1 min'))+krow('Read',step('10 pages'))+krow('Rest day',step('Sunday'),'Nothing counts against you')+krow('Start small again',sw(1),'After three days off, half of each')+f'<button class="rw" style="height:52px;gap:12px;color:var(--acc);{B(t,16.5,700)}">{icon("plus",22,"bold")}Add another</button>','8px 18px')
    return scr(t,'day','home','Every day','4 habits',b,'',pts=None,calm=1)
def s_phone(t,s=0):
    b=pan(150,430,krow('Steps from your watch',sw(1))+krow('Notifications',sw(1))+krow('Where I am',sw(s,'loc'),'Only to say when to leave')+krow('Use it without internet','<span class="kd">Always</span>','It catches up when you are back')+krow('Everything saved','<span class="kd">2 min ago</span>')+krow('Save a copy','<button class="ktime" style="height:44px">Save</button>','A file you can keep')+krow('Sign out','','Nothing is lost'),'8px 18px')
    return scr(t,'day','home','This phone','Signed in',b,'',pts=None,calm=1)
def s_fresh(t,s=0):
    if not s: return card(t,'day','chai','Start fresh?',krows([krow('Goes','','Tasks, points, badges, old days'),krow('Stays','','Books, games, photos, things about Ar'),krow('A copy first',sw(1),'Kept for 30 days, in case')])+KB_('Yes, start fresh')+lk('Keep everything'),'Nothing here is a punishment. A clean board can be nice.',clock='15:47')
    return card(t,'day','chai','Are you sure?',f'<p class="plab">Type FRESH to go on</p><div class="kadd"><span class="kin">FRE</span></div>{KB_("Start fresh",c="dim")}{lk("Keep everything")}','You can bring it all back until 23 January.',clock='15:47')
# ================================================== watch faces
ST9=[(9.75,'done'),(10.9,'done'),(13,'next'),(14,'later'),(18,'later'),(20,'later'),(21.5,'later')]; ST2=[(9.75,'done'),(10.9,'done'),(13,'done'),(14,'done'),(18,'done'),(20,'next'),(21.5,'later')]; ST3=[(a,'done') for a,_ in ST2]
def face(t,n,off=0):
    F=dict(work=('11:52','Thu 24 Dec','Lunch, 13:00','5 left','2,140',11.87,ST9),steps=('19:20','Thu 24 Dec','Dinner, 20:00','3 left','8,600',19.33,ST2),date=('20:15','Date day','Day 221 together','','10,320',20.25,[(19,'done'),(21.5,'later')]),game=('22:06','Thu 24 Dec','Free evening','All done','10,320',22.1,ST3),sleep=('00:52','Fri 25 Dec','Good night','All done','10,320',24.87,ST3))[n]
    if off: return ui7.wface(t,n,F[0],'',F[2],'','',F[5],F[6],off=1)
    return ui7.wface(t,n,*F)
# ================================================== 8 phone extras
def wid(t,tm,n,w,h,x,y,body,z=1.0,oy=-60): 
    ink='#fff8f0'; return f'<div class="ab gx {t} {dk(tm)}" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;border-radius:26px;overflow:hidden;color:{ink if tm=="night" else TOK[t]["day"][0]};font-family:{BF[t]},sans-serif;--acc:{AC[t]};box-shadow:0 6px 18px #0003"><img src="{u(im(t,tm,n))}" alt="" class="ab" style="left:{(w-w*z)/2:.0f}px;top:{oy}px;width:{w*z:.0f}px;height:auto;max-width:none">{body}</div>'
def s_widgets(t,s=0):
    BG={'vice':'linear-gradient(#ffd2b8,#ff9a8e 60%,#c86a9a)','sky':'linear-gradient(#a8cdf0,#5f8fc9)','fl':'linear-gradient(#e9ecd8,#a9c2b4)'}[t]; col=TOK[t]['day'][0]
    plate=lambda a,b,c='':f'<div class="ab" style="left:10px;right:10px;bottom:10px;background:{ {"vice":"#fff6ee","sky":"#f7fafd","fl":"#fbf5e6"}[t]}ee;color:{col};border-radius:18px;padding:9px 13px"><p style="{B(t,14.5,600)};opacity:.8">{a}</p><p style="{B(t,16.5,700)};white-space:nowrap">{b}</p>{c}</div>'
    done=f'<span class="ab" style="right:12px;top:14px;width:40px;height:40px;border-radius:50%;background:{col};color:#fff;display:flex;align-items:center;justify-content:center">{icon("check",20,"bold")}</span>'
    A=wid(t,'day','work',350,222,20,70,f'<div class="ab" style="left:10px;right:10px;bottom:10px;background:{ {"vice":"#fff6ee","sky":"#f7fafd","fl":"#fbf5e6"}[t]}ee;color:{col};border-radius:18px;padding:9px 13px"><p style="{B(t,14.5,600)};opacity:.8">Now, 38 min left</p><p style="{T(t,20)}">Website copy</p>{done}</div>',1,-130)
    Bq=wid(t,'night','date',168,168,20,308,plate('Saturday','Day out').replace('color:'+col,'color:'+col),1,-62)
    C=f'<div class="ab" style="left:202px;top:308px;width:168px;height:168px;border-radius:26px;background:{ {"vice":"#fff6ee","sky":"#f7fafd","fl":"#fbf5e6"}[t]};color:{col};--ink:{col};--acc:{TOK[t]["day"][2]};padding:14px 8px;font-family:{BF[t]},sans-serif;box-shadow:0 6px 18px #0002"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 0">'+''.join(f'<div style="text-align:center">{ui7.shape(t,42,p,i)}<p style="{B(t,14,600)};margin-top:3px">{n}</p></div>' for n,p,i in(('2k',.2,'sneaker-move'),('Push-ups',0,'barbell'),('Plank',0,'timer'),('Read',0,'book-open')))+'</div></div>'
    note=f'<div class="ab rw" style="left:20px;top:492px;width:350px;height:62px;border-radius:31px;background:{ {"vice":"#fff6ee","sky":"#f7fafd","fl":"#fbf5e6"}[t]};color:{col};padding:0 9px 0 20px;justify-content:space-between;{B(t,17,600)};box-shadow:0 6px 18px #0002"><span style="opacity:.8">Jot something down</span><span style="width:44px;height:44px;border-radius:50%;background:{col};color:#fff;display:flex;align-items:center;justify-content:center">{icon("plus",22,"bold")}</span></div>'
    apps=''.join(f'<div style="width:74px;text-align:center;{B(t,14,600)}"><div style="width:60px;height:60px;margin:0 auto 6px;border-radius:18px;{q}"></div>{n}</div>' for n,q in(('Phone','background:#ffffff88'),('Camera','background:#ffffff88'),('Music','background:#ffffff88'),('Life',f'background:url({u("head_"+t+"_ro")}) 50% 60%/56px auto no-repeat,{ {"vice":"#ff9fb4","sky":"#ffcf4a","fl":"#cfe0cf"}[t]}')))
    return f'<div class="ph gx {t} lt" style="width:390px;height:844px;background:{BG};color:{col};font-family:{BF[t]},sans-serif"><div class="ab rw" style="left:28px;right:24px;top:18px;justify-content:space-between;{B(t,14.5,600)}"><span>11:52</span>{icon("battery-high",21,"fill")}</div>{A}{Bq}{C}{note}<div class="ab" style="left:20px;right:20px;bottom:40px;display:flex;justify-content:space-between">{apps}</div></div>'
def s_notes(t,s=2):
    N={'vice':[('Website copy in 10 minutes','First step: open last week’s draft. You kept 90 minutes for it.',('Start now','Move 1 hour'),'11:20'),('How’s it going?','20 min on the report.',('Good','Stuck','Done'),'11:13'),('Leave in 15 minutes','Dinner is 25 minutes away tonight.',('On my way',),'10:58')],
       'sky':[('Still on the client call?','It was meant to end at 14:45.',('Done','30 more min'),'14:55'),('Free until 17:30','Call the plumber takes 10 minutes. It has waited longest.',('Do it now','Tomorrow'),'14:50'),('I’m holding the report','You were at: page 12, the numbers table.',('Get back in',),'14:40')],
       'fl':[('1,400 steps to go','A 15 minute walk does it, with time to spare before dinner.',('I’m walking',),'19:05'),('Pack for Alibaug tonight?','Two hours in four steps. The ferry is at 11:00 on Saturday.',('Tonight','Tomorrow'),'18:40'),('Day out on Saturday','Leave the house at 10:20.',('Got it',),'18:00')]}[t]
    ck={'vice':'11:20','sky':'14:55','fl':'19:05'}[t]; tm='night' if t=='fl' else 'day'
    ns=''.join(ui8.note(t,a,b,c,w) for a,b,c,w in N[2-s:])
    return f'<div class="ph gx {t} {dk(tm)}" style="width:390px;height:844px;font-family:{BF[t]},sans-serif;color:{"#fff8f0" if tm=="night" else TOK[t]["day"][0]}"><img src="{u(im(t,tm,"rest"))}" alt="" class="ab" style="left:0;top:0;width:390px;height:844px;max-width:none">{f'<div class="ab" style="left:0;right:0;top:0;height:230px;background:linear-gradient({WASH[t]},{WASH[t]}e8 64%,{WASH[t]}00)"></div>' if tm=="day" else ""}<div class="ab" style="left:0;right:0;top:52px;text-align:center"><p style="{H(t,74)};line-height:1">{ck}</p><p style="{B(t,18,600)};margin-top:6px">Thursday 24 December</p></div><div class="ab" style="left:14px;right:14px;bottom:30px;color:#241b2e;font-family:Figtree">{ns}</div></div>'
