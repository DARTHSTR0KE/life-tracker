from rev3 import *
from ui12 import *
from PIL import Image
im_=Image.open('/home/claude/n2/appr/5 Heights.jpg').convert('RGB'); im_.crop((20,300,1180,1190)).save('/tmp/h1.png'); im_.crop((20,1345,1180,2150)).save('/tmp/h2.png')
FOLDER='https://drive.google.com/drive/folders/1vzg_ReMNmu0v_n1BbF1XC5ATCPBNjQT_'
IT=[]; KEY={}
class I_: pass
def it(key,sec,title,text,fn,taps=None,show=None,new=0,kind='phone',novid=0,tap=''):
    o=I_(); o.key,o.sec,o.title,o.text,o.fn,o.new,o.kind,o.novid,o.tap=key,sec,title,text,fn,new,kind,novid,tap
    if isinstance(fn,MS): o.n=fn.n; o.taps=fn.tap; o.show=fn.show if show is None else show
    else: o.taps=taps or []; o.n=len(o.taps)+1; o.show=show if show is not None else getattr(fn,'show',0)
    IT.append(o); KEY[key]=len(IT); o.num=len(IT); return o
W,HH=1680,940
SEC=['Start here','The three worlds','Your first day','Morning, with your mentor','During the day','Adding things','Tasks','Shelf','Us','You and settings','Evening','Phone home screen','Laptop','Windows pop-up','Watch','Every picture','The yearly wrap','Why things slip']
# ------- 1 start
it('cover','Start here','Life tracker','',None,kind='cover'); it('toc','Start here','What is inside','',None,kind='toc')
it('jday','Start here','Your day, end to end','',None,kind='jday'); it('jtask','Start here','A task, from thought to done','',None,kind='jtask'); it('jplan','Start here','A plan, from idea to the day','',None,kind='jplan'); it('map','Start here','Every screen, and how you get there','',None,kind='map')
# ------- 2 worlds
s='The three worlds'
it('worlds',s,'Three worlds','Same app, same words, same places. The world changes the picture, the letters, the colours, the buttons and your mentor.',None,kind='worlds')
it('cast',s,'Everyone in it','One line-up for all of them. Each line is 10 cm. Ro is 180 cm and Ar is 170.',None,kind='cast',novid=1)
it('follow',s,'The picture follows your day','Ten moments of one Thursday. You press Done, and the next picture arrives. You never pick a picture yourself.',None,kind='follow')
it('turn',s,'Turning to the next thing','Each world changes the picture in its own way: a car drives across, a web swings over, or a camera closes and opens.',None,kind='turn',tap='Press Done.')
it('finish',s,'Finishing something','The badge, the four daily habits and the progress line look different in each world. They mean the same.',None,taps=['','',''],show=3,kind='finish')
# ------- 3 first day
s='Your first day'
it('signin',s,'Sign in','One email, one link. No password to remember.',s_signin,['','.kbtn'],1,1,tap='The button wakes up once there is an email.')
it('world',s,'Pick a world','The first choice is a fun one. The picture behind changes as you tap.',s_world,new=1)
it('hours',s,'Your hours','Everything the app does fits inside these hours.',s_hours,[''],0,1,tap='Drag an end to move it.')
it('habits',s,'Your habits','Four small things, already filled in. You can leave this out.',s_habits,['[data-k=plus]'],0,1,tap='Plus and minus change the amount.')
it('perm',s,'What the app may use','Three switches, each with its reason next to it. All three can stay off.',s_perm,['[data-k=p1]','[data-k=p2]','[data-k=p3]'],2,1)
it('meet',s,'Meet your mentor','A different one in each world, with their own way of asking.',s_meet,new=1)
# ------- 4 morning
s='Morning, with your mentor'
it('look',s,'Morning','You see how much of the day is really free. The app plans about two thirds of it, never all.',LOOK)
it('empty',s,'Put it all down','Everything in your head, in any order. The times are guesses that you can tap to change.',EMPTY,tap='Tap a time to change it.')
it('quick',s,'Two-minute things first','Small things go right away, one at a time. A phone call asks what you want to say first.',QUICK)
it('ask',s,'What happens if it waits?','The one question that sorts the list. No stars, no priority numbers.',ASK)
it('one',s,'Which one first','One suggestion with its reason. “Another one” is always there.',ONE)
it('enough',s,'When is it enough?','You choose the finish line before you start, so “not good enough” cannot move it later.',ENOUGH)
# ------- 5 during
s='During the day'
it('today',s,'Today','What you are doing now, what comes next, and four small habits. One big button.',s_work,['[data-k=push]'],0,tap='Tap a habit when it is done.')
it('round',s,'A short clock','Twenty minutes, not a whole afternoon. “I’m stuck” and “Something came up” are always one tap away.',ROUND)
it('how',s,'How’s it going?','When the clock ends, someone asks. This also comes up on the laptop and the watch.',HOW)
it('stuck',s,'Stuck','Four reasons, and each one gets its own way out. Here: it’s not good enough.',STUCK)
it('came',s,'Something came up','Say when it should come back, before you leave it. One line so that you can find your way in again.',CAME)
it('held',s,'Coming back to it','It returns at the time you chose, with the line you left.',HELD)
it('last',s,'The last bit','Work that is nearly done gets a tiny list, so that it really goes out.',LAST)
it('done',s,'Done, and what next','One suggestion, or ten minutes off.',DONE)
it('slip',s,'When the day slips','No red marks. The old plan is gone and there is one small thing to pick up.',SLIP)
it('free',s,'Nothing left','The day is done early. The app stops asking.',s_free,new=1)
# ------- 6 adding
s='Adding things'
it('add',s,'Add a task','Type it, say roughly how long, and today or later. Nothing else is asked.',s_add,['',''],2)
it('fit',s,'Where it lands','The app finds the first gap and shows it to you before it saves.',s_fitx,['.kbtn'],0)
it('note',s,'Quick note','For a thought on the go. It can stay unsorted.',s_note,['',''],2,1)
# ------- 7 tasks
s='Tasks'
it('tasks',s,'Tasks','Three lists: today, this week, someday.',s_tasks,['[data-k=t1]'],0)
it('sort',s,'Sorting notes','One note at a time, with four places it can go.',s_sort,['[data-k=week]'],0,1)
it('task',s,'One task, with steps','Big things come apart into small steps, each with its own time.',s_task,['[data-k=t2]'],0,1)
# ------- 8 shelf
s='Shelf'
it('shelf',s,'Shelf','Games and books on the go, with how far you are.',s_shelf,['[data-k=five]'],0)
it('book',s,'A book','Where you are, and when you finish at ten pages a day.',s_book,['[data-k=plus]'],0,1)
it('game',s,'A game','How long it takes most people, and a limit for tonight if you want one.',s_game,['[data-k=plus]'],0,1)
it('pick',s,'Find me one','Two questions, then one suggestion from your own shelf.',s_pick,['.kbtn'],0,1)
it('addshelf',s,'Add a game or a book','Type a few letters. The cover and the length fill in.',s_addshelf,[''],1,1)
# ------- 9 us
s='Us'
it('us',s,'Us','The next plan, and everything about the two of you.',s_us)
it('up',s,'Coming up','The month and the next plans. A heart means both of you.',s_up,new=1)
it('what',s,'Add a plan: what','One tap, or type it.',s_what,['[data-k=cin]'],0)
it('who',s,'Add a plan: who and when','A wedding starts as just you. Tap “Both of us” and Ar walks in. Tap “Friends” and the whole circle dances.',s_who,['[data-k=both]','[data-k=fr]'],2)
it('mwho',s,'Movie night: where','One extra question, only here: the same sofa, or each at home.',s_moviewho,['[data-k=apart]'],0)
it('plantoday',s,'A plan on the day','The title is only “Cinema”. The picture shows who is there.',s_plantoday)
it('dayout',s,'The day, stop by stop','And the time you need to leave the house.',s_dayout,new=1)
it('live',s,'While you are out','The app goes quiet. You can tick stops off and add photos.',s_live,['[data-k=lunch]'],0,1)
it('mlive',s,'Movie night, each at home','The app counts you in, so you both press play on the same second.',s_movielive,['.kbtn','','',''],0,1)
it('trip',s,'A trip','Leave by, tickets, packing. An example from another week.',s_trip,new=1)
it('days',s,'Special days','Counted from 17 May 2026.',s_days,new=1)
it('ar',s,'Things about Ar','Small things you want to remember. They turn into ideas for presents and days out.',s_ar,['[data-k=add]'],0,1)
# ------- 10 you
s='You and settings'
it('me',s,'You','Points to spend, and the way to everything about you.',s_me)
it('treats',s,'Treats','You decide what points buy.',s_treats,['[data-k=take]'],0,1)
it('badges',s,'Badges','Some reward coming back after a break.',s_badges,new=1)
it('week',s,'Your week','Where the hours went, and what got in the way. Your evening answers fill this in.',s_week,new=1)
it('secrets',s,'Little secrets','Small things hidden in the pictures.',s_secrets,new=1)
it('set',s,'Settings','Eight short pages instead of one long one.',s_setx,['[data-k=look]'],0)
it('setlook',s,'How it looks','World, day and night, movement and sound.',s_look,['[data-k=snd]'],0,1)
it('myday',s,'My day','Your hours, lunch, weekends, and how much of the day may be planned.',s_myday,new=1)
it('every',s,'Every day','After three days off, each habit comes back at half its size.',s_every,new=1)
it('rem',s,'Reminders and focus','How often you get asked, and where.',s_rem,['[data-k=ph]'],0,1)
it('cal',s,'Calendars','What the app may see, and work events you can keep as tasks.',s_cal,['[data-k=b]'],0,1)
it('phone',s,'This phone','Permissions, a copy of your data, and signing out.',s_phone,['[data-k=loc]'],0,1)
it('watchset',s,'Watch settings','What the watch shows, and when it buzzes.',s_watchset,['[data-k=c]'],0,1)
it('fresh',s,'Start fresh','It says what goes and what stays, keeps a copy, and asks twice.',s_fresh,['.kbtn'],0,1)
# ------- 11 evening
s='Evening'
it('night',s,'Close the day','Tick what got done. Whatever is left gets a time.',NIGHT)
it('why',s,'What got in the way','One tap. The answer changes how tomorrow is planned.',WHY)
it('sleep',s,'Good night','The app rests until you wake up.',s_sleep)
# ------- 12 home screen
s='Phone home screen'
it('widgets',s,'Widgets','Now, the next plan, your habits, and a quick note. The picture is the same one as inside the app.',s_widgets,new=1,novid=1)
it('notes',s,'Notifications','Each one says something useful and can be answered right there. Six a day at most.',s_notes,['',''],2)
# ------- 13 laptop
s='Laptop'
it('lwork',s,'Today','The room fills the window. The sun moves along your day, and after sunset it is the moon.',l_work,['.stk .k0 button'],0,kind='lap')
it('lgame',s,'A free evening','The same page at night, with a game on.',l_game,kind='lap')
it('lplan',s,'Plan your day','Tick up to three and they drop into the day. Drag to move them.',l_plan,['[data-k=bank]'],0,kind='lap')
it('lfind',s,'Add or find anything','Ctrl K from anywhere. Type it, press Enter, done.',l_findx,['',''],1,1,kind='lap')
it('ltasks',s,'Tasks','All three lists next to each other.',l_tasks,['[data-k=pl]'],0,kind='lap')
it('lus',s,'Us','The next plan, the month and the special days on one page.',l_us,new=1,kind='lap')
it('lshelf',s,'Shelf','On the go, up next, and one for tonight.',l_shelf,['[data-k=five]'],0,1,kind='lap')
it('lset',s,'Settings','The same pages as on the phone, side by side.',l_set,['[data-k=snd]'],0,1,kind='lap')
it('lclose',s,'Close the day','The same minute as on the phone.',l_close,['[data-k=deck]'],0,1,kind='lap')
# ------- 14 pop-up
s='Windows pop-up'
it('popen',s,'Open','It floats above your other windows, with the step you are on.',p_open,['[data-k=st]'],0,kind='pop')
it('psmall',s,'Small','A strip in the corner. Now and then Ro says something.',p_small,[''],1,kind='pop')
it('pask',s,'How’s it going?','The mentor asks when the clock ends. One tap answers.',PASK,kind='pop')
it('phold',s,'Holding something for you','It says what it holds, until when, and brings it back.',PHOLD,kind='pop')
# ------- 15 watch
s='Watch'
it('wday',s,'Your day on the watch','The ring is your day, from waking up to sleep. The picture changes with what you do.',w_day,['']*4,0,kind='wday')
it('woff',s,'Wrist down','Only the time and what is next, to save the battery.',w_off,[''],1,kind='watch')
it('wask',s,'How’s it going?','A buzz, and one tap.',WASK,kind='watch')
it('whold',s,'Back into it','Two minutes to get in, or later.',WHOLD,kind='watch')
it('wleave',s,'Time to leave','For plans that start somewhere else.',w_leave,['[data-k=go]'],0,1,kind='watch')
# ------- 16 pictures
s='Every picture'
SOLO=[('walk','day','A walk, music on'),('coffee','night','A walk with coffee'),('steps','night','A walk with the dog'),('plan','day','At the board'),('work','day','Working'),('call','day','On a call'),('eat','day','Eating'),('pushups','night','Push-ups and plank'),('gym','night','Gym'),('read','night','Reading'),('game','night','Gaming'),('home','day','Around the house'),('rest','night','All done'),('sleep','night','Good night'),('mentor','day','Your mentor plans with you'),('chai','night','Your mentor asks'),('friends','night','Friends'),('pack','night','Packing'),('date','night','Day out, both of you'),('dinner','night','Dinner, both of you'),('apart','night','Movie night, each at home')]
PAIRS=[('wedding_1','wedding_2','day','Wedding'),('cinema_1','cinema_2','night','Cinema'),('show','show_2','night','Concert or show'),('comic','comic_2','day','Comic con'),('movie_1','movie','night','Movie night'),('bike','bike_2','night','On the bike'),('car','car_2','night','Road trip'),('bus','bus_2','day','Bus'),('train','train_2','night','Train'),('flight','flight_2','day','Flight'),('ferry','ferry_2','day','Ferry')]
for a,tm,n in SOLO: o=it('p_'+a,s,n,'',None,kind='solo'); o.a=(a,tm)
for a,b,tm,n in PAIRS: o=it('p_'+a,s,n,'Just you above, both of you below. The app picks by who is going.',None,kind='pair'); o.a=(a,b,tm)
o=it('p_wfriends',s,'Wedding with friends','One on the dhol, everybody dancing, and you in the middle.',None,kind='solo'); o.a=('wedding_3','day')
o=it('dayline',s,'The day line','On the laptop, the sun travels along the top of your day. It sets, and the moon takes over. The thin line shows where you are.',None,kind='dayline')
s='The yearly wrap'
it('wrap',s,'The yearly wrap','',None,kind='wover')
WT={'open':'It opens by itself on 31 December, and stays on your You page.','lights':'The windows light up one after another, January at the bottom.','work':'With the hours in which you get things done.','rocks':'Each stone is a reason you tapped. The bigger the stone, the more often.','slabs':'The same stones, cut into steps. It compares before and after.','back':'It counts the times you started again, not the days you missed.','map':'He walks as far as your steps really went.','push':'And your longest plank.','sleep':'From your watch, if you allow it.','game':'Hours for each game, and the ones you finished.','books':'Every book you finish slides in under you.','ar':'Living photos of what you two did most.','day':'The day you marked with a heart.','name':'Picked by a plain rule from your own numbers.','next':'Your answer comes back in January as the first note.','keep':'For your phone, or a second one for Ar with only your days together.'}
for c in CARDS:
    if c[0]!='world': o=it('w_'+c[0],s,c[1],WT[c[0]],None,kind='wrap'); o.ck=c[0]
it('lwrap',s,'On the laptop','The same story, wide. Arrow keys or a click.',l_wrap,kind='lap',novid=1)
s='Why things slip'
it('slipwhy',s,'One tap when it happens','Six answers now, with “too big” on top. If the same thing slips twice, one more question. This replaces page 72.',s_slipwhy,['[data-k=w0]',''],0)
it('sun1',s,'Sunday, five minutes','Your mentor asks on Sunday evening. “Not today” is fine.',s_sun1)
it('sun2',s,'What it was, mostly','This week in stones.',s_sun2)
it('sun3',s,'What they have in common','The things behind the biggest stone, and one tap.',s_sun3,['[data-k=c0]'],0)
it('sun4',s,'One thing to try','Three ideas that fit your answer. The app then does it for you for a week.',s_sun4,['[data-k=t0]'],0)
it('sun5',s,'Did it help?','The next Sunday, with the count from both weeks.',s_sun5,['[data-k=h0]'],0)
it('reasons',s,'All of it in one place','On your You page. The dashed line is where you changed something.',s_reasons)
o=it('w_world','The yearly wrap','The world you lived in most','The second picture of the wrap. The world you used on most days takes the most room, and the whole wrap plays in it.',None,kind='wrap'); o.ck='world'
def dlstrip(t,now,k=1218/1440,top=392,h=272,night=None):
    tm=('night' if now>=18.5 else 'day') if night is None else ('night' if night else 'day'); cur=next((a for a,d,_,_ in DD if a<=now<a+d),None)
    x=ltoday(t,tm,'work' if tm=='day' else 'read',now,cur,'',[('Website copy','',None)]*3,(0,0,0,0),DD)
    return f'<div style="width:{1440*k:.1f}px;height:{h*k:.1f}px;overflow:hidden;border-radius:18px;box-shadow:0 10px 28px #2a1c3a22"><div style="transform:scale({k:.4f}) translateY(-{top}px);transform-origin:0 0;width:1440px;height:900px">{x}</div></div>'
def pg_dayline(o,s):
    return shell(left(o)+''.join(capw(t,418,24+j*292,1218)+at(418,52+j*292,dlstrip(t,n)) for j,(t,n) in enumerate((('vice',11.87),('sky',16.3),('fl',21.9)))))
CHC={'The year':'#a23a1c','Work':'#2b4a8f','You':'#1f7a4d','Shelf':'#7a4fb0','Together':'#b0264c','Next year':'#7a5312'}
def pg_wover(o,s):
    r=''; CW={'The year':'vice','Work':'sky','You':'fl','Shelf':'vice','Together':'sky','Next year':'fl'}
    for i,c in enumerate(CARDS):
        x=44+(i%9)*177; y=146+(i//9)*396; k=.402
        r+=at(x,y,f'<p style="font-size:16px;font-weight:700;color:{CHC[c[6]]}">{c[6] if i==0 or CARDS[i-1][6]!=c[6] or i==9 else "&nbsp;"}</p>'+go('w_'+c[0],f'<div style="position:relative;margin-top:4px">{scaled(wcard(CW[c[6]],c[0]),390,844,k,"border-radius:19px;box-shadow:0 8px 20px #2a1c3a26")}<div style="position:absolute;left:50%;bottom:-13px;transform:translateX(-50%)">{badge_("w_"+c[0],15)}</div></div>'),'width:157px')
    return shell(big_t(o,'Seventeen pictures in six parts. You tap through them; it takes about a minute and a half. All numbers here are made up.')+r)
def pg_wrap(o,s): return shell(left(o)+''.join(capw(t,X0[j])+at(X0[j],56,f'<div style="border-radius:44px;box-shadow:0 14px 40px #2a1c3a26"><div data-w="{j}">{wcard(t,o.ck,1 if o.ck=="next" else 0)}</div></div>') for j,t in enumerate(TH)))
def pname(tm): return 'night' if tm=='night' else 'day'
N3=lambda k:f'{KEY[k]:03d}'
def hasvid(o): return not(o.novid or o.kind in('wover','cover','toc','jday','jtask','jplan','map','worlds') or (o.n==1 and o.key in('up','myday','every')))
INK='#241b2e'; SOFT='#5d5568'
# ------- the page around it
def left(o,extra=''):
    vid=f'<div style="display:flex;align-items:center;gap:12px;margin-top:22px;font-size:18px;font-weight:700"><span style="width:38px;height:38px;border-radius:50%;background:{INK};color:#fff;display:flex;align-items:center;justify-content:center">{icon("play",18,"fill")}</span>Video {o.num:03d}</div>' if hasvid(o) else ''
    return f'<div style="position:absolute;left:44px;top:52px;width:336px"><p style="font-size:18px;font-weight:600;color:{SOFT}">{o.sec}</p><p style="font-size:78px;font-weight:700;letter-spacing:-2px;line-height:1;margin-top:10px">{o.num}</p><h2 style="font-size:32px;font-weight:700;line-height:1.14;letter-spacing:-.3px;margin-top:12px;text-wrap:balance">{o.title}</h2><p style="font-size:19px;line-height:1.46;color:#3f364c;margin-top:14px">{o.text}</p>{f"<p style=font-size:19px;line-height:1.46;color:#3f364c;margin-top:10px>{o.tap}</p>" if o.tap else ""}{vid}{f"<p style=display:inline-block;margin-top:20px;font-size:16px;font-weight:700;color:#8a2a12;background:#ffe3d6;border-radius:99px;padding:7px_15px>".replace("7px_15px","7px&#32;15px") if 0 else ""}{NEWT if o.new else ""}{extra}</div>'
NEWT='<p style="display:inline-block;margin-top:20px;font-size:16.5px;font-weight:700;color:#8a2a12;background:#ffe3d6;border-radius:99px;padding:7px 15px">You have not seen this one yet</p>'
def shell(x): return f'<div class="nl kboard kpl" style="position:relative;display:block;width:{W}px;height:{HH}px;padding:0;overflow:hidden;background:#faf7f3;color:{INK};font-family:Figtree,sans-serif">{x}</div>'
X0=[418+j*414 for j in range(3)]
def capw(t,x,y=24,w=390): return f'<p style="position:absolute;left:{x}px;top:{y}px;width:{w}px;text-align:center;font-size:16px;font-weight:600;color:{SOFT}">{NAME[t]}</p>'
def at(x,y,h,ex=''): return f'<div style="position:absolute;left:{x}px;top:{y}px;{ex}">{h}</div>'
def scaled(h,w,hh,k,ex=''): return f'<div style="width:{w*k:.1f}px;height:{hh*k:.1f}px;overflow:hidden;{ex}"><div style="transform:scale({k:.4f});transform-origin:0 0;width:{w}px;height:{hh}px">{h}</div></div>'
def crop(t,tm,n,w,h,top,r=22,cls=''): return f'<div class="crd" style="position:relative;width:{w}px;height:{h}px;border-radius:{r}px;overflow:hidden"><img class="{cls}" src="{u(im(t,tm,n))}" alt="" style="position:absolute;left:0;top:{-top*w/390:.1f}px;width:{w}px;height:{w*844/390:.1f}px;max-width:none"></div>'
def page(o,s=None):
    s=o.show if s is None else s; k=o.kind; f=o.fn
    if k=='phone': return shell(left(o)+''.join(capw(t,X0[j])+at(X0[j],56,f'<div style="width:390px;height:844px;border-radius:44px;box-shadow:0 14px 40px #2a1c3a26"><div data-w="{j}">{f(t,s)}</div></div>') for j,t in enumerate(TH)))
    if k in('pop','watch') and not getattr(o,'vid',0) and o.key!='popen':
        K=(['x']*0) or {'pask':(0,1),'phold':(0,2,3,4),'psmall':(0,1),'woff':(0,1),'wask':(0,1),'whold':(0,1,2),'wleave':(0,1)}[o.key]; hh=844/len(K); kk=min(1,(hh-14)/{'pop':190,'watch':385}[k]) if k=='watch' else 1
        return shell(left(o)+''.join(capw(t,X0[j])+''.join(at(X0[j],56+q*hh,f'<div style="width:390px;height:{hh:.0f}px;display:flex;align-items:center;justify-content:center"><div style="flex:none;transform:scale({kk:.3f})">{f(t,z).replace("height:844px","height:260px")}</div></div>') for q,z in enumerate(K)) for j,t in enumerate(TH)))
    if k in('pop','watch'): return shell(left(o)+''.join(capw(t,X0[j])+at(X0[j],56,f'<div style="width:390px;height:844px;display:flex;align-items:center;justify-content:center"><div data-w="{j}">{f(t,s)}</div></div>') for j,t in enumerate(TH)))
    if k=='lap':
        i=[q.key for q in IT if q.kind=='lap'].index(o.key)%3; T3=[TH[(i+q)%3] for q in range(3)]
        sm=''.join(f'<p style="position:absolute;left:44px;top:{474+q*224}px;font-size:16px;font-weight:600;color:{SOFT}">{NAME[t]}</p>'+at(44,498+q*224,scaled(f'<div data-w="{q+1}">{f(t,s)}</div>',1440,900,.2056,'border-radius:9px;box-shadow:0 8px 22px #2a1c3a22')) for q,t in enumerate(T3[1:]))
        return shell(left(o)+capw(T3[0],418,24,1218)+at(418,56,scaled(f'<div data-w="0">{f(T3[0],s)}</div>',1440,900,1218/1440,'border-radius:20px;box-shadow:0 14px 40px #2a1c3a26'))+sm)
    if k=='wday':
        r=''
        for j,t in enumerate(TH):
            for q,n in enumerate(FN): r+=at(418+q*246,60+j*292,ui7.watch(face(t,n),200))
        lab=''.join(f'<p style="position:absolute;left:{418+q*246}px;top:24px;width:234px;text-align:center;font-size:16px;font-weight:600;color:{SOFT}">{n}</p>' for q,n in enumerate(('Working','Evening walk','Day out','Playing','Asleep')))
        return shell(left(o)+lab+r) if not getattr(o,'vid',0) else shell(left(o)+''.join(capw(t,X0[j],150)+at(X0[j],220,f(t,s)) for j,t in enumerate(TH)))
    if k=='solo':
        a,tm=o.a; ot={'day':'night','night':'day'}[tm]
        o.text={'wedding_3':o.text,'mentor':'Dom Costa, Doc Ila and Colonel Rane.','chai':'For check-ins and the evening.'}.get(a,'')
        return shell(left(o)+''.join(capw(t,X0[j])+at(X0[j],56,crop(t,tm,a,390,560,60,30))+at(X0[j],636,crop(t,'day',a,187,250,100,20,'st'))+at(X0[j]+203,636,crop(t,'night',a,187,250,100,20,'st'))+f'<p style="position:absolute;left:{X0[j]}px;top:894px;width:187px;text-align:center;font-size:16px;font-weight:600;color:{SOFT}">Day</p><p style="position:absolute;left:{X0[j]+203}px;top:894px;width:187px;text-align:center;font-size:16px;font-weight:600;color:{SOFT}">Night</p>' for j,t in enumerate(TH)))
    if k=='pair':
        a,b,tm=o.a
        return shell(left(o)+''.join(capw(t,X0[j])+at(X0[j],56,crop(t,tm,a,390,412,95,28))+at(X0[j],488,crop(t,tm,b,390,412,95,28)) for j,t in enumerate(TH)))
    return globals()['pg_'+k](o,s)
# ------- special pages
MNX={'vice':('Dom Costa','plays pool, thinks in shots'),'sky':('Doc Ila','an inventor who tests things'),'fl':('Colonel Rane','maps, tea and good manners')}
def pg_worlds(o,s):
    c=''
    for j,t in enumerate(TH):
        P=[TOK[t]['day'][0],TOK[t]['day'][2],WASH[t],ui7.WL[t],{'vice':'#1fa294','sky':'#ffcf4a','fl':'#e2bd73'}[t]]
        c+=capw(t,X0[j])+at(X0[j],56,crop(t,'day','walk',187,300,100,22,'st'))+at(X0[j]+203,56,crop(t,'night','walk',187,300,100,22,'st'))
        c+=at(X0[j],384,f'<p style="font-family:{DF[t]};font-weight:{DW[t]};font-size:{46*DS[t]:.0f}px;line-height:1.1">{NAME[t]}</p><p style="font-family:{BF[t]};font-size:20px;font-weight:600;margin-top:10px;width:390px;line-height:1.4">Big words look like this. Everything you read looks like this line.</p><div style="display:flex;gap:10px;margin-top:20px">{"".join(f"<i style=width:52px;height:52px;border-radius:14px;background:{q};box-shadow:inset#0#0#0#1px#2413301f></i>".replace("inset#0#0#0#1px#2413301f","none") for q in P)}</div>','width:390px')
        c+=at(X0[j],616,f'<div class="gx {t} lt kp still" style="width:390px;height:64px;background:none;overflow:visible;display:flex;gap:12px;font-family:{BF[t]};--ink:{TOK[t]["day"][0]};--nb:{TOK[t]["day"][0]};--nk:#fff;--acc:{TOK[t]["day"][2]};border-radius:0">{wb(t,"Done",130,54,None,19)}{ob(t,"Later",116,54,18)}</div>')
        c+=at(X0[j],704,f'<div style="display:flex;gap:16px;align-items:center"><img src="{u(f"k_{t}_talk")}" style="width:170px;height:170px;margin-left:-18px"><div><p style="font-size:21px;font-weight:700">{MNX[t][0]}</p><p style="font-size:18px;color:{SOFT};margin-top:4px;line-height:1.35;width:180px">{MNX[t][1]}</p></div></div>','width:390px')
    return shell(left(o)+c)
def pg_cast(o,s): return shell(left(o)+at(420,56,f'<p style="font-size:20px;font-weight:700;margin-bottom:12px">You, Ar and the mentors</p><img src="file:///tmp/h1.png" style="width:600px">')+at(1036,56,f'<p style="font-size:20px;font-weight:700;margin-bottom:12px">Friends and people around you</p><img src="file:///tmp/h2.png" style="width:600px">'))
def pg_follow(o,s):
    r=''
    for j,t in enumerate(TH):
        for i in range(10): r+=at(418+i*123,56+j*292,scaled(ui7.hday(t,i),390,844,.297,'border-radius:14px;box-shadow:0 6px 16px #2a1c3a22'))
    return shell(left(o)+''.join(f'<p style="position:absolute;left:{418+i*123}px;top:24px;width:116px;text-align:center;font-size:16px;font-weight:600;color:{SOFT}">{ui6.DAY[i][2]}</p>' for i in range(10))+r)
def pg_turn(o,s): return shell(left(o)+''.join(capw(t,X0[j],110)+at(X0[j],146,scaled(ui7.turn(t,270,400,.69),270,400,390/270,'border-radius:26px')) for j,t in enumerate(TH)))
def pg_finish(o,s):
    st=[(0,0,0,0),(.6,0,0,0),(1,1,0,0),(1,1,1,.5)][s]; pr=(10,35,62,88)[s]; c=''
    for j,t in enumerate(TH):
        V=f'--ink:{TOK[t]["day"][0]};--soft:{SOFT};--acc:{TOK[t]["day"][2]};--nb:{TOK[t]["day"][0]};--nk:#fff;font-family:{BF[t]}'
        c+=capw(t,X0[j],120)+at(X0[j],180,f'<div class="gx {t} lt" style="{V};width:390px;height:230px;display:flex;align-items:center;justify-content:center">{ui7.donebadge(t,1.5) if s>1 else ""}</div><div class="gx {t} lt" style="{V};width:390px;margin-top:20px">{ghab(t,st,66)}</div><div class="gx {t} lt" style="{V};width:390px;margin-top:64px">{ui7.bar(t,pr,1)}</div>','width:390px')
    return shell(left(o)+c)
def go(k,x,ex=''): return f'<a data-go="{KEY[k]}" style="color:inherit;text-decoration:none;{ex}">{x}</a>'
def badge_(k,z=16): return go(k,f'<b style="display:inline-block;min-width:34px;text-align:center;background:{INK};color:#fff;border-radius:99px;padding:3px 9px;font-size:{z}px">{KEY[k]}</b>')
def th_ph(k,t,w=112,s=None): o=IT[KEY[k]-1]; h=o.fn(t,o.show if s is None else s); return go(k,f'<div style="position:relative;width:{w}px">{scaled(h,390,844,w/390,"border-radius:%dpx;box-shadow:0 6px 16px #2a1c3a26"%(44*w/390))}<div style="position:absolute;left:50%;bottom:-13px;transform:translateX(-50%)">{badge_(k,15)}</div></div>')
def th_lp(k,t,w=118): o=IT[KEY[k]-1]; return go(k,f'<div style="position:relative;width:{w}px">{scaled(o.fn(t,o.show),1440,900,w/1440,"border-radius:7px;box-shadow:0 6px 16px #2a1c3a26")}<div style="position:absolute;left:50%;bottom:-13px;transform:translateX(-50%)">{badge_(k,15)}</div></div>')
def th_x(k,h,w): return go(k,f'<div style="position:relative;width:{w}px">{h}<div style="position:absolute;left:50%;bottom:-13px;transform:translateX(-50%)">{badge_(k,15)}</div></div>')
def smw(t,n,off=0): return ui7.watch(face(t,n,off),66).replace('padding:17px','padding:6px').replace('width:100px;height:100px','width:78px;height:78px')
def big_t(o,sub,w=1500): return f'<div style="position:absolute;left:44px;top:40px;width:{w}px;display:flex;gap:26px;align-items:baseline"><span style="font-size:54px;font-weight:700;letter-spacing:-1px">{o.num}</span><div><h2 style="font-size:36px;font-weight:700;letter-spacing:-.4px">{o.title}</h2><p style="font-size:19px;color:{SOFT};margin-top:6px">{sub}</p></div></div>'
def pg_cover(o,s):
    ph=''.join(at(700+j*318,96+(j%2)*36,scaled(h,390,844,.78,'border-radius:34px;box-shadow:0 20px 50px #2a1c3a33')) for j,h in enumerate((s_work('vice'),STUCK('sky',0),s_us('fl'))))
    return shell(f'<div style="position:absolute;left:64px;top:200px;width:560px"><h1 style="font-size:84px;font-weight:700;letter-spacing:-2px;line-height:1">Life tracker</h1><p style="font-size:30px;font-weight:600;margin-top:18px;line-height:1.3">Every screen on the phone, laptop and watch</p><p style="font-size:20px;color:{SOFT};margin-top:26px;line-height:1.55">For review, 24 December 2026.<br>{len(IT)} pages, {sum(map(hasvid,IT))} videos.</p><p style="font-size:20px;margin-top:26px;line-height:1.55"><b>Page 24 goes with video 024.</b> To change something, just tell me its number.</p><p style="font-size:20px;font-weight:700;margin-top:26px"><a data-go="0" style="color:#a23a1c;text-decoration:underline;text-underline-offset:4px">Open the folder with the videos</a></p></div>{ph}')
SB={'Start here':'The journey and the map','The three worlds':'Looks, people, movement','Your first day':'Six screens, once','Morning, with your mentor':'From a full head to one thing','During the day':'Doing, stopping, coming back','Adding things':'A task or a note','Tasks':'Lists and steps','Shelf':'Games and books','Us':'Plans and days together','You and settings':'Points, badges, all settings','Evening':'Close the day','Phone home screen':'Widgets and notifications','Laptop':'The Windows app','Windows pop-up':'Always on top','Watch':'Faces and buzzes','Every picture':'32 situations, day and night','The yearly wrap':'Seventeen pictures of 2027','Why things slip':'Five minutes on Sunday'}
def pg_toc(o,s):
    c=''
    for i,x in enumerate(SEC):
        L=[q for q in IT if q.sec==x]; a,b=L[0].num,L[-1].num
        rg=f'{a} to {b}' if x!='The yearly wrap' else f'{a} to {L[-2].num}, {b}'
        c+=at(44+(i%4)*404,176+(i//4)*140,go(L[0].key,f'<div style="width:372px;height:122px;border-top:2.5px solid {INK};padding-top:14px"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:22px">{x}</b><b style="font-size:20px;color:#a23a1c">{rg}</b></div><p style="font-size:18px;color:{SOFT};margin-top:6px">{SB[x]}</p></div>'))
    return shell(big_t(o,'Tap a part to jump to it. Each video in the Drive folder starts with the number of its page.')+c+at(44,884,f'<p style="font-size:18px;color:{SOFT}">Tasks, films, books, times and points are made up.</p>'))
def pg_jday(o,s):
    C=[('9:00','Waking up','Only the widgets',th_ph('widgets','fl'),'',''),
       ('10:46','Choosing','“I just begin somewhere”',th_ph('one','fl'),th_lp('lplan','fl'),''),
       ('11:00','Starting','Two minutes is enough',th_ph('round','vice'),th_lp('lwork','vice'),('wday','work')),
       ('11:20','Staying on it','Someone asks',th_ph('how','vice'),('pask',''),('wask','')),
       ('12:07','Interrupted','It gets a time to return',th_ph('came','vice'),('phold',''),('whold','')),
       ('15:40','A new thought','Down in ten seconds',th_ph('add','sky'),th_lp('lfind','sky'),''),
       ('14:40','The day slips','One small thing, no red',th_ph('slip','sky'),'',''),
       ('19:05','A walk','Steps count by themselves',th_ph('notes','sky',2) if 0 else th_ph('notes','fl'),'',('wday','steps')),
       ('21:05','Together','The app goes quiet',th_ph('live','vice') if 0 else th_ph('plantoday','vice'),'',('wday','date')),
       ('22:05','Winding down','A game or ten pages',th_ph('shelf','sky'),th_lp('lgame','sky'),('wday','game')),
       ('23:10','Finishing','What is left gets a time',th_ph('night','fl'),th_lp('lclose','fl'),''),
       ('00:52','Sleep','It is all kept',th_ph('sleep','fl'),'',('wday','sleep'))]
    C=C[:5]+[C[6],C[5]]+C[7:]
    x0,dx=146,127; r=''
    lane=lambda y,h,n:f'<div style="position:absolute;left:44px;top:{y}px;width:1592px;height:{h}px;border-top:1.5px solid #e6dcda"></div><p style="position:absolute;left:44px;top:{y+14}px;font-size:18px;font-weight:700">{n}</p>'
    r+=lane(268,300,'Phone')+lane(578,150,'Laptop')+lane(738,170,'Watch')
    for i,(a,b,c,p,l,w) in enumerate(C):
        x=x0+i*dx; t=('fl','fl','vice','vice','vice','sky','sky','fl','vice','sky','fl','fl')[i]
        r+=at(x,144,f'<p style="font-size:17px;font-weight:700;color:#a23a1c">{a}</p><p style="font-size:18px;font-weight:700;line-height:1.15;margin-top:2px">{b}</p><p style="font-size:15px;color:{SOFT};line-height:1.25;margin-top:4px">{c}</p>','width:118px')+at(x,286,p)
        if isinstance(l,tuple): l=th_x(l[0],f'<div style="width:118px;height:78px;overflow:hidden;border-radius:9px"><div class="kboard" style="transform:scale(.31);transform-origin:0 0;width:380px;height:auto;padding:0;background:none;display:block">{SHOT[(t,*IT[KEY[l[0]]-1].fn.b,*IT[KEY[l[0]]-1].fn.t[:IT[KEY[l[0]]-1].show])][1]}</div></div>',118)
        if l: r+=at(x,604,l)
        if w:
            k,n=w; h=smw(t,n) if k=='wday' else smw(t,'work',1) if k=='woff' else f'<div style="width:78px;height:78px"><div class="kboard" style="transform:scale(.31);transform-origin:0 0;width:252px;height:252px;padding:0;background:none;display:block">{SHOT[(t,*IT[KEY[k]-1].fn.b,*IT[KEY[k]-1].fn.t[:IT[KEY[k]-1].show])][2].replace("kdv kwat","kdv kwat nom")}</div></div>'
            r+=at(x+16,762,th_x(k,h,78))
    return shell(big_t(o,'One Thursday, and what each device does for you. The number under a picture is its page and its video.')+r)
ARR=f'<span style="display:flex;color:{SOFT}">{icon("arrow-right",26,"bold")}</span>'
def flow(o,sub,L,w=232):
    k=w/390; r=''
    for i,(key,t,a,b,s) in enumerate(L):
        x=44+(i%6)*270; y=(150,540)[i//6] if len(L)>6 else 210
        o2=IT[KEY[key]-1]; h=o2.fn(t,o2.show if s is None else s)
        pic=scaled(h,390,844,w/390,'border-radius:26px;box-shadow:0 10px 26px #2a1c3a26') if o2.kind=='phone' else f'<div style="width:{w}px;height:{844*k:.0f}px;display:flex;align-items:center;justify-content:center">{scaled(h,390,420,k)}</div>'
        r+=at(x,y,f'<p style="font-size:20px;font-weight:700">{a}</p><p style="font-size:17px;color:{SOFT};margin:3px 0 12px;line-height:1.3;height:44px">{b}</p>'+go(key,f'<div style="position:relative">{pic}<div style="position:absolute;left:50%;bottom:-14px;transform:translateX(-50%)">{badge_(key,17)}</div></div>'),f'width:{w}px')
        if i<len(L)-1: r+=at(x+w+5,y+320,ARR)
    return shell(big_t(o,sub)+r)
def pg_jtask(o,s): return flow(o,'The way of one task. Nothing asks for more than one decision at a time.',[('note','vice','1. A thought','You are out, you jot it down.',2),('sort','vice','2. It gets a place','Later, one note at a time.',None),('fit','vice','3. It gets a time','The first gap that is long enough.',0),('round','vice','4. A short clock','Twenty minutes, then a question.',None),('last','vice','5. The last bit','A tiny list so it really goes out.',None),('done','vice','6. Done','The picture changes, and one next thing.',None)])
def pg_jplan(o,s): return flow(o,'The way of one plan for the two of you.',[('what','sky','1. What','One tap or a few words.',0),('who','sky','2. Who and when','Just you, both of you, or friends.',1),('dayout','sky','3. Stop by stop','And when to leave the house.',None),('wleave','sky','4. Time to leave','A buzz on the watch.',None),('live','sky','5. While you are out','The app stays quiet.',None),('days','sky','6. Afterwards','It counts for your days together.',None)])
def pg_map(o,s):
    G=[('Always there',[('today','The four pages at the bottom, and the plus')],['today','tasks','add','us','shelf']),]
    col=lambda x,y,ti,sub,ks,w=236:at(x,y,f'<p style="font-size:21px;font-weight:700">{ti}</p><p style="font-size:16px;color:{SOFT};margin:2px 0 8px;line-height:1.3">{sub}</p>'+''.join(go(k,f'<div style="display:flex;gap:11px;align-items:center;height:35.5px;font-size:17px;font-weight:600;border-top:1.3px solid #e6dcda"><b style="width:36px;text-align:right;color:#a23a1c">{KEY[k]}</b><span style="white-space:nowrap">{IT[KEY[k]-1].title}</span></div>') for k in ks),f'width:{w}px')
    K=lambda sec:[q.key for q in IT if q.sec==sec]
    r=col(44,150,'First day','Once, then never again',K('Your first day'),300)+col(44,508,'Evening','From 23:15, or from Today',K('Evening'),300)+col(44,720,'Outside the app','On the home screen',K('Phone home screen'),300)
    r+=col(376,150,'Today','The first page. It opens the rest',['today','free','plantoday'],300)+col(376,356,'Your mentor','From Today, or when they ask',K('Morning, with your mentor')+['round','how','stuck','came','held','last','done','slip'],300)
    r+=col(708,150,'The plus button','On every page',['add','fit','what','note','addshelf'],300)+col(708,440,'Tasks','',K('Tasks'),300)+col(708,632,'Shelf','',K('Shelf')[:4],300)
    r+=col(1040,150,'Us','',[k for k in K('Us') if k not in('plantoday',)],300)+col(1040,632,'Watch','Beside the phone',K('Watch'),300)
    r+=col(1372,150,'You','Tap your points, top right',['me','treats','badges','week','secrets','set'],280)+col(1372,452,'Settings','',[],280)+at(1372,484,f'<div style="width:280px;display:grid;grid-template-columns:1fr 1fr;column-gap:12px">'+''.join(go(k,f'<div style="display:flex;gap:8px;align-items:center;height:34px;font-size:15.5px;font-weight:600;border-top:1.3px solid #e6dcda;white-space:nowrap;overflow:hidden"><b style="color:#a23a1c">{KEY[k]}</b>{ {"rem":"Reminders","watchset":"Watch"}.get(k,IT[KEY[k]-1].title)}</div>') for k in('setlook','myday','every','rem','cal','phone','watchset','fresh'))+'</div>')
    r+=col(1372,640,'Laptop and pop-up','',[],280)+at(1372,672,f'<div style="width:290px;display:grid;grid-template-columns:1fr 1fr;column-gap:12px">'+''.join(go(k,f'<div style="display:flex;gap:8px;align-items:center;height:34px;font-size:15.5px;font-weight:600;border-top:1.3px solid #e6dcda;white-space:nowrap;overflow:hidden"><b style="color:#a23a1c">{KEY[k]}</b>{ {"lfind":"Add or find","lgame":"Free evening","popen":"Pop-up","psmall":"Small pop-up","pask":"It asks","phold":"It holds","lplan":"Plan","lwork":"Today"}.get(k,IT[KEY[k]-1].title)}</div>') for k in K('Laptop')+K('Windows pop-up'))+'</div>')
    return shell(big_t(o,'Tap a name to jump to its page.')+r)
if __name__=='__main__':
    print(len(IT),sum(map(hasvid,IT))); [print(o.num,o.key,o.title,'V' if hasvid(o) else '') for o in IT]
