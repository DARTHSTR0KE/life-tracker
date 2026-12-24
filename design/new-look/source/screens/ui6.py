from ui5 import *
import ui2,ui5,re
def hp(html,name,w,h):
    "swap the old picture for a hand-drawn one"
    return re.sub(r'<img src="[^"]*" alt="" class="ab" style="[^"]*">',f'<img src="{u(name)}" alt="" class="ab" style="left:0;top:0;width:{w}px;height:{h}px;max-width:none">',html,count=1)
def hfull(t,m,body,name,w=390,h=844,**k): return hp(full(t,m,body,w=w,h=h,img='f_sky_day',**k),name,w,h)
DAY=[('plan','day','11:05','Three big things','Plan your day','2 minutes',30,[('11:30','Website copy'),('13:00','Lunch')],(.1,0,0,0),'Start'),
 ('work','day','11:52','5 things left','Website copy','Now, 38 min left',40,[('13:00','Lunch'),('14:00','Client call')],(.2,0,0,0),'Done'),
 ('eat','day','13:10','4 things left','Lunch','Now, until 14:00',25,[('14:00','Client call'),('17:30','Gym')],(.3,0,0,0),'Done'),
 ('call','day','14:12','4 things left','Client call','Now, 33 min left',30,[('17:30','Gym'),('20:00','Dinner')],(.35,0,0,0),'Done'),
 ('gym','night','17:46','3 things left','Gym','Now, 1 hr 10 left',18,[('20:00','Dinner'),('21:30','Pack for Alibaug')],(.5,1,0,0),'Done'),
 ('steps','night','19:20','3 things left','Evening walk','1,400 steps to go',86,[('20:00','Dinner'),('21:30','Pack for Alibaug')],(.86,1,1,0),'Done'),
 ('dinner','night','20:15','2 things left','Dinner','Now, until 21:30',30,[('21:30','Pack for Alibaug'),('Then','Read 10 pages')],(1,1,1,0),'Done'),
 ('pack','night','21:38','2 things left','Pack for Alibaug','Now, 12 min left',60,[('Then','Read 10 pages'),('Last','Close the day')],(1,1,1,0),'Done'),
 ('read','night','22:40','Nearly done','The Long Tide','5 of 10 pages',50,[('Last','Close the day')],(1,1,1,.5),'+5'),
 ('sleep','night','00:52','All done','Good night','Five things today',None,[('11:00','Update the tracker')],(1,1,1,1),'Close')]
NX={d[4]:i for i,d in enumerate(DAY)}
def hcard(t,i,n=0):
    C=[(DAY[(i+k)%len(DAY)][4],DAY[(i+k)%len(DAY)][5],DAY[(i+k)%len(DAY)][6] if k==0 else None) for k in range(3)]
    g=gstack(t,C)
    for k in range(3): g=g.replace('>Done</button>',f'>{DAY[(i+k)%len(DAY)][9]}\u200b</button>',1)
    return g.replace('stk n0',f'stk n{n}')
def hday(t,i,n=0,name=None,rows=1.0,force=None):
    sc,tm,ck,sub,ti,su,p,L,st,_=DAY[i]; tm=force or tm; m='day' if tm=='day' else 'night'
    b=ghead(t,'Friday 25' if i==9 else 'Thursday 24',sub)+f'<div class="ab" style="left:14px;right:14px;top:446px">{hcard(t,i,n)}</div>'
    b+=f'<div class="ab g" style="left:14px;right:14px;top:578px;height:176px;padding:7px 0 0"><div style="padding:0 20px;height:78px;opacity:{rows}">{grow(t,L,39)}</div><div style="padding:10px 8px 0">{ghab(t,st,42)}</div></div>'
    return hfull(t,m,b+gnav(t),name or f's_{t}_{tm}_{sc}',clock=ck)
def small(x,w=250): k=w/390; return f'<div style="width:{w}px;height:{844*k:.0f}px;overflow:hidden;border-radius:{44*k:.0f}px;box-shadow:0 14px 40px #2a1c3a26"><div style="transform:scale({k:.4f});transform-origin:0 0">{x}</div></div>'
def b_hday(t):
    c=''.join(f'<div style="width:250px"><p style="font-size:18px;font-weight:700;margin-bottom:9px">{DAY[i][2]}</p>{small(hday(t,i))}</div>' for i in range(10))
    return f'<div class="nl" style="width:1500px;height:1420px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">The picture follows you, {NAME[t]}</h2><p style="font-size:19px;color:#5d5568;margin:8px 0 26px;line-height:1.45">Whatever is on the card is what Ro is doing. Finish it, and the page turns to the next one.</p><div style="display:grid;grid-template-columns:repeat(5,250px);gap:30px 32px">{c}</div></div>'
def hlate(t):
    b=ghead(t,'Thursday 24','2 things left')+f'<div class="ab" style="left:14px;right:14px;top:446px">{gstack(t,[("Finish the site copy","Now, 24 min left",52),("Pack for Alibaug","Then",None),("Read 10 pages","Then",None)])}</div>'
    b+=f'<div class="ab g" style="left:14px;right:14px;top:578px;height:176px;padding:7px 0 0"><div style="padding:0 20px;height:78px">{grow(t,[("22:30","Pack for Alibaug"),("Then","Read 10 pages")],39)}</div><div style="padding:10px 8px 0">{ghab(t,(1,1,1,0),42)}</div></div>'
    return hfull(t,'night',b+gnav(t),f's_{t}_night_work',clock='21:41')
def b_h3(): return board('Today, hand-drawn','The same screens as before. Only the picture is new.',[(cap('Vice Nights','Working'),hlate('vice')),(cap('Skyline','Out for steps'),hday('sky',5)),(cap('First Light','Reading'),hday('fl',8))],1410,1130)
def daymark(t,now,x0=48,y0=528,turn=0,dark=None):
    """where you are in the day: the sun travels along the top edge of the line, sets at half past six, and the moon takes over.
    A thin line drops from it through what is planned."""
    X=x0+26+(now-9)*PH; SET=18.5; up=lambda q:max(0,min(1,q)); night=now>=SET
    k=up((SET-now)/.7) if not night else up((now-SET)/.7); k=k*k*(3-2*k); im=lambda n,r=0:f'<img src="{u(n)}" alt="" class="ab" style="left:0;top:0;width:98px;height:98px;transform:rotate({r}deg)">'
    a=im('x_moon_'+t) if night else im('x_rays_'+t,turn)+im('x_disc_'+t)
    return f'<div class="ab" role="img" aria-label="Now" style="left:{X-49:.1f}px;top:{y0-98}px;width:98px;height:98px;overflow:hidden"><div class="ab" style="left:0;top:{17+58*(1-k):.1f}px;width:98px;height:98px">{a}</div></div>'
def dayline(t,now,x0=48,y0=528):
    X=x0+26+(now-9)*PH; return f'<div class="ab" style="left:{X-1:.1f}px;top:{y0+33}px;width:3px;height:48px;border-radius:2px;background:var(--acc);opacity:.9;pointer-events:none"></div>'
def hlap(t,m,scene,now,cur,sub,C,st,last):
    L=[list(x) for x in LD][:-1]+[list(last)]
    b=f'<div class="ab" style="left:48px;top:28px"><h1 style="{H(t,46)}">Thursday 24</h1><p style="{B(t,18.5,600)};margin-top:3px">{sub}</p></div>'+fnav(t,m)
    b+=daymark(t,now)+fstreet(t,now,[tuple(x) for x in L],cur)+dayline(t,now)
    b+=f'<div class="ab" style="left:48px;top:668px;width:560px">{gstack(t,C,h=164,big=1)}</div>'
    hd=lambda x,y='':f'<div class="rw" style="justify-content:space-between;height:28px"><h2 style="{T(t,19)}">{x}</h2><button style="height:28px;{B(t,15.5,700)};color:var(--acc)">{y}</button></div>'
    b+=f'<div class="ab g" style="left:632px;top:668px;width:368px;height:184px;padding:20px 24px">{hd("No time yet","Add")}<div style="height:6px"></div>'+''.join(f'<div class="rw" style="height:50px;justify-content:space-between;{B(t,17.5,600)}">{x}{tick(0,x)}</div>' for x in('Water the plants','Order the present'))+'</div>'
    b+=f'<div class="ab g" style="left:1024px;top:668px;width:368px;height:184px;padding:20px 18px"><div style="padding:0 6px">{hd("Every day")}</div><div style="margin-top:18px">{ghab(t,st,58)}</div></div>'
    return hfull(t,m,b,scene,w=1440,h=900,status=False).replace('class="ph ','class="ph lp ')
def b_hlap(): return lboard('Today on your laptop, hand-drawn','The room fills the window. The little head on the timeline shows where you are in the day.',[('Vice Nights, working late',hlap('vice','night','w_vice_night_work',21.7,21.5,'2 things left',[('Finish the site copy','Now, 24 min left',52),('Pack for Alibaug','Then',None),('Close the day','Last',None)],(1,1,1,0),(21.5,.8,'Finish the site copy',0))),('Skyline, gaming',hlap('sky','night','w_sky_night_game',22.1,21.6,'Free evening',[('Low Orbit','Playing, 25 min so far',None),('Read 10 pages','Then',None),('Close the day','Last',None)],(1,1,1,0),(21.6,1,'Low Orbit',0)).replace('>Done</button>','>Stop</button>',1)),('First Light, reading',hlap('fl','night','w_fl_night_read',22.7,22.5,'Nearly done',[('The Long Tide','5 of 10 pages',50),('Close the day','Last',None),('Plank','Then',None)],(1,1,1,.5),(22.5,.5,'The Long Tide',0)).replace('>Done</button>','>+5 pages</button>',1))],3140)
SITS=[('Every day',[('walk','Nothing on'),('plan','Planning the day'),('work','Working'),('call','On a call'),('eat','Eating'),('steps','Steps'),('pushups','Push-ups, plank'),('gym','Gym'),('read','Reading'),('game','Gaming'),('home','Around the house'),('rest','All done'),('sleep','Good night')]),('You two',[('date','Date day'),('dinner','Dinner'),('movie','Movie night'),('apart','Movie night apart')]),('Out and about',[('friends','Friends'),('cinema','Cinema'),('show','Concert or show'),('wedding','Wedding'),('comic','Comic con'),('pack','Packing'),('flight','Flight'),('train','Train'),('bus','Bus'),('car','Road trip'),('bike','Two-wheeler'),('ferry','Ferry')])]
def b_all(t):
    A=[x for _,g in SITS for x in g]; c=''.join(f'<div style="width:270px"><div style="width:270px;height:304px;border-radius:26px;overflow:hidden;background:url({u(f"s_{t}_night_{k}")}) 0 -44px/270px auto"></div><p style="font-size:19px;font-weight:600;margin:10px 4px 0">{i+1}. {n}</p></div>' for i,(k,n) in enumerate(A))
    return f'<div class="nl" style="width:1560px;height:2716px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">Every situation, {NAME[t]}</h2><p style="font-size:19px;color:#5d5568;margin:8px 0 28px">32 pictures. The app picks one from what you are doing, your plans and the time.</p><div style="display:grid;grid-template-columns:repeat(5,270px);gap:26px 22px">{c}</div></div>'
def b_dn():
    c=''
    for t in('vice','sky','fl'):
        c+=f'<h3 style="font-size:24px;font-weight:700;margin:30px 0 12px">{NAME[t]}</h3><div style="display:flex;gap:22px">'+''.join(f'<div style="width:218px;height:300px;border-radius:24px;background:url({u(f"s_{t}_{tm}_{k}")}) 0 -20px/218px auto"></div>' for k in('work','steps','date') for tm in('day','night'))+'</div>'
    return f'<div class="nl" style="width:1540px;height:1330px;padding:52px 60px;background:#faf7f3;color:#241b2e;font-family:Figtree,sans-serif"><h2 style="font-size:38px;font-weight:700;letter-spacing:-.4px">Day and night</h2><p style="font-size:19px;color:#5d5568;margin-top:8px">The same drawing in daylight and after dark.</p>{c}</div>'
ui2.BOARDS.update(h3=(b_h3,1410,1130),hday_vice=(lambda:b_hday('vice'),1500,1420),hday_sky=(lambda:b_hday('sky'),1500,1420),hday_fl=(lambda:b_hday('fl'),1500,1420),hlap=(b_hlap,1560,3140),all_vice=(lambda:b_all('vice'),1560,2716),all_sky=(lambda:b_all('sky'),1560,2716),all_fl=(lambda:b_all('fl'),1560,2716),dn=(b_dn,1540,1330))
def _one(t,i):
    a=hday(t,i); n=(i+1)%10; d=DAY[n]
    a=a.replace('height:844px;max-width:none">',f'height:844px;max-width:none" data-im="1"><img src="{u(f"s_{t}_{d[1]}_{d[0]}")}" alt="" class="ab im2" style="left:0;top:0;width:390px;height:844px;max-width:none">',1)
    return a.replace('data-im="1"','data-im="1"').replace('class="ab" style="left:0;top:0;width:390px;height:844px;max-width:none" data-im="1"','class="ab im1" style="left:0;top:0;width:390px;height:844px;max-width:none"',1)
def b_live(): return board('Try it','Press the button on any card. The picture changes with it, all the way to bedtime.',[(cap(NAME[t],'Starts at 11:05'),'<div class="seq">'+''.join(f'<div class="{"on" if i==0 else ""}">{_one(t,i)}</div>' for i in range(10))+'</div>') for t in('vice','sky','fl')],1410,1130)
ui2.CSS+='''.seq{position:relative;width:390px;height:844px;border-radius:44px;overflow:hidden;box-shadow:0 14px 40px #2a1c3a26}.seq>div{position:absolute;left:0;top:0;width:390px;height:844px;opacity:0;visibility:hidden;pointer-events:none}.seq>div.on{opacity:1;visibility:visible;pointer-events:auto}.seq>div.nx{opacity:1;visibility:visible;transition:opacity .26s ease-out;z-index:2}.seq .im2{transform:translateX(100%)}.seq>div.go{pointer-events:none}.seq>div.go .im1{transform:translateX(-100%);transition:transform .62s cubic-bezier(.45,0,.25,1)}.seq>div.go .im2{transform:none;transition:transform .62s cubic-bezier(.45,0,.25,1)}@media(prefers-reduced-motion:reduce){.seq>div.go .im1,.seq>div.go .im2{transition:none}}'''
ui2.BOARDS['live']=(b_live,1410,1130)
