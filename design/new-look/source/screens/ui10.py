from ui9 import *
import ui9,ui6
IC=lambda n,z=24:icon(n,z,'bold')
KP_CSS='''.kpl .kseg3{display:flex;gap:8px;margin-top:10px}.kpl .kseg3 button{flex:1;height:52px;border-radius:calc(var(--r)*.7);font-size:16.5px;font-weight:700;text-align:center!important;background:color-mix(in srgb,var(--ink) 8%,transparent);box-shadow:inset 0 0 0 1.4px var(--ln)}.kpl .kseg3 button.on{background:var(--ink);color:#fff;box-shadow:none}.kpl .dk .kseg3 button.on{color:#241130}
.kpl .ptile{display:flex;align-items:center;gap:11px;height:58px;padding:0 14px;border-radius:calc(var(--r)*.7);font-size:17px;font-weight:600;background:color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:inset 0 0 0 1.3px var(--ln)}.kpl .ptile .ki{color:var(--acc)}.kpl .plab{font-size:16px;font-weight:700;color:var(--soft);margin-top:16px}.kpl .klist{top:auto;max-height:none;bottom:18px;padding:22px 18px}.kpl .kin{display:flex;align-items:center}'''
ui2.CSS+=KP_CSS
def kph(t,tone,img,body,clock='20:14',blur=0,back=1): return f'<div class="kp gx {t} {tone}"><img class="kbg{" kblur" if blur else ""}" alt="" src="{u(img)}">{"<div class=kveil></div>" if blur else "<div class=kshade></div>"}<div class="ktop"><span class="kclock">{clock}</span>{"<button class=kback aria-label=Back>"+IC("arrow-left",22)+"</button>" if back else ""}</div>{body}</div>'
KINDS=[('film-slate','Cinema'),('popcorn','Movie night'),('fork-knife','Dinner'),('sun-horizon','Day out'),('airplane-tilt','Trip'),('microphone-stage','Concert or show'),('flower-lotus','Wedding'),('mask-happy','Comic con'),('users-three','Friends'),('barbell','Gym')]
def p_what(t='vice'):
    tiles=''.join(f'<button class="ptile"><span class="ki">{IC(i)}</span><span>{n}</span></button>' for i,n in KINDS)
    return kph(t,'lt',f'ks_{t}',f'<div class="g klist"><p class="ksay">What’s the plan?</p><div class="kadd" style="margin-top:14px"><span class="kin" style="color:var(--soft)">Or type it: cinema Saturday 9 pm</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">{tiles}</div><button class="ptile" style="width:100%;margin-top:10px"><span class="ki">{IC("dots-three")}</span><span>Something else</span></button></div>',blur=1)
def seg(L,on): return '<div class="kseg3">'+''.join(f'<button class="{"on" if i==on else ""}">{x}</button>' for i,x in enumerate(L))+'</div>'
def chips(L,on): return '<div class="kchips">'+''.join(f'<button class="kchip{" on" if i in on else ""}">{x}</button>' for i,x in enumerate(L))+'</div>'
def p_who(t,tone,img,title,who,when,extra='',clock='20:14'):
    return kph(t,tone,img,f'<div class="g kcard"><p class="ksay">{title}</p><p class="plab">Who’s going?</p>{seg(["Just me","Both of us","Friends"],who)}{extra}<p class="plab">When?</p>{chips(when[0],when[1])}<button class="wb kbtn">Save</button></div>',clock)
def p_today(t='fl'):
    D=ui6.DAY; old=D[6]; D[6]=('cinema_2','night','21:05','Nearly done','Cinema','Now, until 23:45',14,[('Then','Read 10 pages'),('Last','Close the day')],(1,1,1,0),'Done'); h=hday(t,6); D[6]=old; return h
def b_kplan():
    P=[('1. What','One tap, or type it',p_what()),('2. Who, and when','A wedding starts as just you',p_who('sky','lt','s_sky_day_wedding_1','Wedding',0,(['Sat 26','Sun 27','Pick a day','19:00'],(0,3)))),('Tap “Both of us”','The picture changes with it',p_who('sky','lt','s_sky_day_wedding_2','Wedding',1,(['Sat 26','Sun 27','Pick a day','19:00'],(0,3)))),('Movie night','One more question for this one',p_who('vice','dk','s_vice_night_movie','Movie night',1,(['Tonight','Tomorrow','Pick a day','21:30'],(0,3)),'<p class="plab">Where?</p>'+seg(['Same sofa','Each at home'],0))),('On the day','Only “Cinema”. You see who',p_today())]
    c=''.join(f'<div style="width:300px"><p style="font-size:20px;font-weight:700">{a}</p><p style="font-size:17px;color:#5d5568;margin:2px 0 12px">{b}</p>{mini(h,300) if "class=\"kp" in h else small(h,300)}</div>' for a,b,h in P)
    N=[('Movie night with {partner}','Movie night'),('Date day with {partner}','Day out'),('Dinner with {partner}, 20:30','Dinner, 20:30'),('Goa with {partner}','Goa')]
    nm=''.join(f'<div style="display:flex;gap:20px;padding:13px 0;border-top:1.5px solid #e6dcda;font-size:18px"><span style="width:270px;color:#7a7183;text-decoration:line-through;text-decoration-thickness:1.5px">{a}</span><b>{b}</b></div>' for a,b in N)
    B=['Ar is in the picture, on the phone, the watch and the widget','It shows on your Us page, and counts in the yearly wrap','The day becomes a date day by itself. No separate thing to add','Your mentor stays quiet while it is on']
    J=['Only Ro is in the picture','It stays off the Us page','Weddings, comic con and the gym start here. Cinema, dinner and movies start with both of you','It remembers your last answer for each kind']
    li=lambda L:''.join(f'<p style="font-size:18px;line-height:1.42;padding:11px 0;border-top:1.5px solid #e6dcda">{x}</p>' for x in L); h3=lambda t:f'<h3 style="font-size:23px;font-weight:700;margin:0 0 12px">{t}</h3>'
    return f'<div class="nl kboard kpl" style="{PG};display:block;width:1780px;height:1250px;padding:52px 60px">{hd("Plans, simpler","One place to add any plan. It asks who is going, and the picture shows the answer. The title never needs a name.",1200)}<div style="display:flex;justify-content:space-between;margin:30px 0 46px">{c}</div><div style="display:flex;gap:56px"><div style="width:520px">{h3("Names get shorter")}{nm}</div><div style="flex:1">{h3("Both of us")}{li(B)}</div><div style="flex:1">{h3("Just me")}{li(J)}</div></div></div>'
import sys as _s; _s.path.insert(0,'/home/claude/hd')
PAIR=[('wedding','Wedding'),('cinema','Cinema'),('show','Concert or show'),('comic','Comic con'),('movie','Movie night'),('bike','On the bike'),('car','Road trip'),('train','Train'),('flight','Flight'),('ferry','Ferry')]
ONE={'wedding':'wedding_1','cinema':'cinema_1','movie':'movie_1'}; TWO={k:k+'_2' for k,_ in PAIR}; TWO['movie']='movie'
PW=('vice','sky','fl','sky','vice','fl','vice','sky','fl','vice'); PT=('night','night','night','day','night','day','day','night','day','day')
def pair_cells(): return [(f's_{PW[i]}_{PT[i]}_{ONE.get(k,k) if j==0 else TWO[k]}') for i,(k,_) in enumerate(PAIR) for j in(0,1)]
def b_kpair():
    img=lambda n:f'<div class="sh2" style="background-position:{-(n%4)*171}px {-(n//4)*204}px"></div>'
    c=''.join(f'<div style="width:352px"><div style="display:flex;gap:10px">{img(i*2)}{img(i*2+1)}</div><p style="font-size:19px;font-weight:700;margin:12px 4px 0">{n}</p></div>' for i,(k,n) in enumerate(PAIR))
    return f'<div class="nl" style="{PG};width:1970px;height:760px;padding:52px 60px">{hd("Just you, or both of you","Ten plans, each drawn both ways. The picture follows your answer.")}<div style="display:grid;grid-template-columns:repeat(5,352px);gap:34px 22px;margin-top:30px">{c}</div></div>'
ui2.CSS+='.sh2{width:171px;height:204px;border-radius:22px;background-size:684px 1020px;background-image:url('+u('sheet_pair')+')}' if 'sheet_pair' in ui2.IMG else '.sh2{width:171px;height:204px;border-radius:22px;background-size:684px 1020px;background-image:url(file:///home/claude/n2/up5/sheet_pair.jpg)}'
ui2.BOARDS.update(kplan=(b_kplan,1780,1250),kpair=(b_kpair,1970,760))
# in the list of all pictures the wedding is his alone
ui6.SITS[2][1][:]=[({'wedding':'wedding_1'}.get(a,a),b) for a,b in ui6.SITS[2][1]]
