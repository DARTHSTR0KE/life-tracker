# the yearly wrap, as the app shows it: full pictures, one number each, tap to go on
from rev3 import *
import cv2, numpy as np
O2_='/home/claude/hd/o2/'
def fmt(n): return f'{n:,}' if n<100000 else f'{n//100000},{n%100000//1000:02d},{n%1000:03d}'
def lum(c): c=[(v/255/12.92 if v/255<=.03928 else ((v/255+.055)/1.055)**2.4) for v in c]; return .2126*c[0]+.7152*c[1]+.0722*c[2]
def hx(c): c=c.lstrip('#'); return tuple(int(c[i:i+2],16) for i in(0,2,4))
def ratio(a,b): a,b=sorted((lum(a),lum(b)),reverse=True); return (a+.05)/(b+.05)
_T={}
def tone(t,tm,n):
    """ink for the words under the picture, and a shade when the floor alone is not calm or dark enough"""
    k=(t,tm,n)
    if k not in _T:
        a=cv2.imread(f'{O2_}s_{t}_{tm}_{n}.jpg')[1000:1620]; f=tuple(np.median(a.reshape(-1,3),0)[::-1]); dkk={'vice':'#241433','sky':'#14223c','fl':'#16272a'}[t]; lt={'vice':'#fff2e4','sky':'#f7f9fc','fl':'#fbf3de'}[t]
        rd,rl=ratio(f,hx(dkk)),ratio(f,hx(lt))
        if rd>=6.5: _T[k]=(dkk,None)
        elif rl>=6.5: _T[k]=(lt,None)
        else: # darken the floor with its own colour
            z=f; q=0
            while ratio(z,hx(lt))<7.2 and q<.9: q+=.04; z=tuple(v*(1-q) for v in f)
            _T[k]=(lt,'#%02x%02x%02x'%tuple(int(v) for v in z))
    return _T[k]
NUMC={'vice':'#ff6f9c','sky':'#ffc93c','fl':'#e6b85c'}; OUTL={'vice':'#241433','sky':'#101c33','fl':'#14272a'}
HUE={'vice':('#8c78b8','#d98a7a','#6fa8a0','#c9a26a'),'sky':('#7d8fb5','#c27460','#6f93c9','#b8a07a'),'fl':('#8b8a72','#a86a5a','#6d8f88','#c0a064')}
def num(t,n,size,at=.35,dur=1.3,unit='',frm=0):
    z=size*DS[t]*(.94 if t=='sky' else 1); return f'<div class="wn" style="display:flex;align-items:baseline;gap:12px;white-space:nowrap"><span data-n="{n}" data-f="{frm}" data-a="{at}" data-d="{dur}" style="font-family:{DF[t]};font-weight:{DW[t]};font-size:{z:.0f}px;line-height:.98;letter-spacing:{-1 if t!="sky" else 0}px;color:{NUMC[t]};-webkit-text-stroke:{8 if size>70 else 6}px {OUTL[t]};paint-order:stroke fill;font-variant-numeric:lining-nums">{fmt(n)}</span>{f"<span data-in={at+.1} style=font-size:27px;font-weight:700;>{unit}</span>" if unit else ""}</div>'
def say(x,at=.5,s=27,w=700,mt=10,o=1): return f'<p data-in="{at}" style="font-size:{s}px;font-weight:{w};line-height:1.24;margin-top:{mt}px;text-wrap:balance;opacity:{o}">{x}</p>'
def ti(t,x,at=.3,s=44,mt=0): return f'<h1 data-in="{at}" style="font-family:{DF[t]};font-weight:{DW[t]};font-size:{s*DS[t]:.0f}px;line-height:1.12;margin-top:{mt}px;text-wrap:balance">{x}</h1>'
def small(x,at=1.4,mt=12): return say(x,at,19,500,mt,1)
def btn_(t,x,at=1.2,k='go',w=338,alt=0): return f'<button data-in="{at}" data-k="{k}" style="display:flex;align-items:center;justify-content:center;gap:10px;width:{w}px;height:58px;border-radius:{ {"vice":29,"sky":10,"fl":8}[t]}px;font-size:19px;font-weight:700;{"background:"+NUMC[t]+";color:"+OUTL[t]+";box-shadow:0 0 0 2.6px "+OUTL[t] if not alt else "box-shadow:inset 0 0 0 2.4px currentColor"}">{x}</button>'
HOURS=[2,3,6,9,14,20,24,18,27,34,43,47,52,44,33,28,18,9]  # 9 in the morning to 2 at night
CARDS=[ # key, title in the overview, picture, day or night, plays once?, seconds, chapter
 ('open','The start','wr_open','day',0,4.0,'The year'),('world','The world you lived in most','walk','day',0,5.4,'The year'),('lights','Every day of the year','wr_lights','night',1,6.0,'The year'),
 ('work','What you finished','work','day',0,4.8,'Work'),('rocks','What got in the way','wr_rocks','day',1,6.2,'Work'),('slabs','What helped','wr_slabs','day',0,4.8,'Work'),('back','Coming back','steps','night',0,4.4,'Work'),
 ('map','Your walks','wr_map','day',1,6.0,'You'),('push','Push-ups','pushups','night',0,4.2,'You'),('sleep','Sleep','sleep','night',0,4.4,'You'),
 ('game','Games','game','night',0,4.8,'Shelf'),('books','Books','wr_books','day',1,6.2,'Shelf'),
 ('ar','Days with Ar','x','night',0,5.4,'Together'),('day','One day to remember','date','day',0,4.6,'Together'),
 ('name','A name for the year','wr_hero','day',0,5.0,'Next year'),('next','One question','chai','night',0,5.6,'Next year'),('keep','One picture to keep','x2','day',0,5.4,'Next year')]
CK=[c[0] for c in CARDS]
WN_={'vice':'Vice Nights','sky':'Skyline','fl':'First Light'}; DAYSW=(198,96,71)
def strips(t):
    "the same walk in all three worlds, side by side; the world he used most takes the most room"
    O=[t]+[x for x in('vice','sky','fl') if x!=t]; W=[214,104,72]; r=''; x=0
    for i,(w,q) in enumerate(zip(W,O)):
        r+=f'<div data-strip="{i}" data-x="{x}" data-w="{w}" style="position:absolute;left:{x}px;top:0;width:{w}px;height:470px;overflow:hidden;{"box-shadow:inset 3.4px 0 0 "+OUTL[t] if i else ""}"><div data-mid="{i}" style="position:absolute;left:{w/2-(188,194,208)[i]:.0f}px;top:0;width:390px;height:844px">{seq(q,"day","walk",0,"position:absolute;left:0;top:0;width:390px;height:844px;max-width:none")}</div><i style="position:absolute;left:0;top:0;bottom:0;width:{4 if i else 0}px;background:{OUTL[t]}"></i></div>'; x+=w
    return f'<div style="position:absolute;left:0;top:0;width:390px;height:470px;overflow:hidden;border-bottom:4px solid {OUTL[t]};background:{OUTL[t]}">{r}</div>'
def seq(t,tm,n,once,style,a=0,d=0): return f'<img alt="" src="file://{O2_}s_{t}_{tm}_{n}.jpg" data-seq="{t}_{tm}_{n}" data-once="{once}" data-a="{a}" style="{style}">'
FULL='position:absolute;left:0;top:0;width:390px;height:844px;max-width:none'
def polas(t):
    P=[('cinema_2','night','Cinema','9 times',26,100,-5),('ferry_2','day','The sea','6 times',206,84,4),('dinner','night','Dinner','14 times',40,300,4),('bike_2','night','On the bike','12 times',214,288,-4)]; r=''
    for i,(n,tm,a,b,x,y,ro) in enumerate(P):
        oy={'cinema_2':176,'ferry_2':140,'dinner':150,'bike_2':170}[n]
        r+=f'<div data-in="{.25+i*.22:.2f}" data-swing="{i}" data-r="{ro}" style="position:absolute;left:{x}px;top:{y}px;width:158px;height:186px;background:#fffaf0;border-radius:5px;box-shadow:0 8px 22px #0006,0 0 0 2px {OUTL[t]};transform:rotate({ro}deg);transform-origin:50% -20px"><div style="position:absolute;left:9px;top:9px;width:140px;height:130px;overflow:hidden;border-radius:2px">{seq(t,tm,n,0,f"position:absolute;left:-24px;top:{-oy*.482:.0f}px;width:188px;height:407px;max-width:none")}</div><p style="position:absolute;left:10px;right:10px;top:143px;font-size:16.5px;font-weight:700;color:#241b2e;display:flex;justify-content:space-between"><span>{a}</span></p><p style="position:absolute;left:10px;top:162px;font-size:14.5px;font-weight:600;color:#5d5568">{b}</p></div>'
    return r
def body(t,k,s=0):
    P=lambda y,x,ex='':f'<div style="position:absolute;left:26px;right:26px;top:{y}px;{ex}">{x}</div>'
    if k=='open': return P(478,ti(t,'That was your year',.6,46)+say('Seventeen pictures. Tap when you are ready for the next one.',.9,21,500,14))+P(726,btn_(t,'Start',1.3))
    if k=='world':
        O=[t]+[x for x in('vice','sky','fl') if x!=t]; rows=''.join(f'<div data-in="{1.7+i*.18:.2f}" style="display:flex;align-items:center;gap:13px;height:38px;font-size:20px;font-weight:600"><i style="width:21px;height:17px;border-radius:9px 11px 8px 10px;background:{NUMC[q]};box-shadow:0 0 0 2px {OUTL[t]}"></i><span style="flex:1">{WN_[q]}</span><b>{n}</b></div>' for i,(q,n) in enumerate(zip(O[1:],DAYSW[1:])))
        return strips(t)+P(488,num(t,DAYSW[0],100,.35,1.3)+say('days in '+WN_[t],.7)+small('So this is the world your wrap plays in.',1.2,8))+P(690,rows)
    if k=='lights': return P(486,num(t,268,116)+say('days with something finished',.7)+small('Every window is a day and every floor is a month. August is your brightest floor.',2.2))
    if k=='work':
        mx=max(HOURS); bars=''.join(f'<i data-bar="{.9+i*.03:.2f}" style="display:block;flex:1;height:{h/mx*58:.0f}px;border-radius:3px 3px 0 0;background:{NUMC[t] if h>40 else "currentColor"};{"box-shadow:0 0 0 1.8px "+OUTL[t] if h>40 else "opacity:.34"}"></i>' for i,h in enumerate(HOURS))
        return P(486,num(t,431,116)+say('things done',.7)+small('Most of them after five. Tuesday was your day.',1.2))+P(704,f'<div data-in=".7" style="display:flex;gap:4px;align-items:flex-end;height:60px;border-bottom:2.4px solid currentColor">{bars}</div><div data-in=".8" style="display:flex;justify-content:space-between;font-size:15px;font-weight:600;margin-top:6px"><span>9:00</span><span>18:00</span><span>2:00</span></div>')
    if k=='rocks': return P(480,num(t,148,100,.3,2.6)+say('things slipped',.6))+P(630,''.join(f'<div data-in="{(.17,.29,.40,.51)[i]*6+.2:.2f}" style="display:flex;align-items:center;gap:13px;height:39px;font-size:20px;font-weight:600"><i style="width:21px;height:17px;border-radius:9px 11px 8px 10px;background:{HUE[t][i]};box-shadow:0 0 0 2px {OUTL[t]}"></i><span style="flex:1">{a}</span><b>{b}</b></div>' for i,(a,b) in enumerate((('It was too big',52),('Something came up',41),('I forgot about it',30),('I didn’t feel like it',25)))))
    if k=='slabs': return P(486,ti(t,'What helped: smaller steps',.3,40)+f'<div style="display:flex;gap:30px;margin-top:20px"><div>{num(t,97,76,.7,.7)}{say("slipped before July",.9,17.5,600,4)}</div><div>{num(t,51,76,1.5,.9,"",97)}{say("slipped after July",1.7,17.5,600,4)}</div></div>'+small('You started cutting big things into steps in June.',2.3,16))
    if k=='back': return P(486,num(t,23,116)+say('times you came back',.7)+small('You stopped for a few days, and then you started again. That counts for more than a long streak.',1.3))
    if k=='map': return P(496,num(t,2070,104,.35,4.0,'km')+say('on foot',.7)+small('2.9 million steps. That is Mumbai to Goa, three and a half times.',3.4))
    if k=='push': return P(486,num(t,4180,104)+say('push-ups, on 209 days',.7)+small('Your longest plank was 2 minutes 10.',1.3))
    if k=='sleep': return P(486,num(t,143,116)+say('nights asleep by one',.7)+small('In January it was 4 nights. In November it was 21.',1.3))
    if k=='game': return P(476,num(t,186,100)+say('hours of play',.6))+P(626,'<div style="display:flex;gap:24px">'+''.join(f'<div data-in="{1.1+i*.25}" style="display:flex;gap:12px;align-items:center">{cover(n,78)}<div><p style="font-size:18px;font-weight:700;line-height:1.2;width:72px">{n}</p><p style="font-size:17px;font-weight:600;margin-top:6px">{h} h</p></div></div>' for i,(n,h) in enumerate((('Low Orbit',64),('Paper Moons',41))))+'</div>'+small('Low Orbit is finished. You played it most in March.',1.8,18))
    if k=='books': return P(486,num(t,11,116,.24,3.8)+say('books, and 3,240 pages',.7)+small('You read most between eleven and midnight.',4.2))
    if k=='ar': return polas(t)+P(514,num(t,41,104)+say('days out together',.8)+small('And 23 movie nights, 9 of them each at home.',1.5))
    if k=='day': return P(486,ti(t,'Saturday 14 August',.3,42)+say('You gave this day a heart.',.7,24,600,12)+small('The ferry, lunch by the water, the beach until seven.',1.1))
    if k=='name': return P(476,say('Every year gets a name. Yours is',.4,20,600,0)+ti(t,'The one who comes back',1.0,50,10)+small('For the 23 times.',1.9,14))
    if k=='next':
        O=['Days out','Early nights','Finished things','Nothing, it was good']; c=lambda i:'<button data-k="o%d" data-in="%.2f" style="height:56px;border-radius:%dpx;padding:0 18px;text-align:left;font-size:18.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;%s">%s%s</button>'%(i,.7+i*.12,{'vice':28,'sky':10,'fl':8}[t],f'background:{NUMC[t]};color:{OUTL[t]}' if s and i==0 else 'box-shadow:inset 0 0 0 2.2px currentColor',O[i],icon('check',22,'bold') if s and i==0 else '')
        return P(478,ti(t,'More of what next year?',.3,{'vice':34,'sky':34,'fl':32}[t]))+P(560,f'<div style="display:grid;gap:11px">{"".join(c(i) for i in range(4))}</div>')+(P(824-8,'') if 1 else '')
    if k=='keep':
        S=[('268','days'),('431','done'),('2,070','km'),('186','hours'),('11','books'),('41','with Ar')]
        F=f'font-family:{DF[t]};font-weight:{DW[t]};font-variant-numeric:lining-nums'.replace("'",'&#39;')
        st=''.join(f'<div><p style="{F};font-size:{27*DS[t]:.0f}px;color:{NUMC[t]};line-height:1.1">{a}</p><p style="font-size:15.5px;font-weight:600;margin-top:2px">{b}</p></div>' for a,b in S)
        po=f'<div data-in=".3" style="position:absolute;left:41px;top:72px;width:308px;height:560px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 3px {OUTL[t]},0 18px 44px #0006;background:{OUTL[t]}"><div style="position:absolute;left:0;top:0;width:308px;height:372px;overflow:hidden">{seq(t,"day","wr_hero",0,"position:absolute;left:0;top:0;width:308px;height:667px;max-width:none")}</div><p style="position:absolute;left:0;right:0;top:14px;text-align:center;{F};font-size:{ {"vice":70,"sky":54,"fl":74}[t]}px;line-height:1;color:#fff6e4;-webkit-text-stroke:7px {OUTL[t]};paint-order:stroke fill">2027</p><div style="position:absolute;left:0;right:0;top:372px;bottom:0;padding:16px 18px;border-top:3px solid {OUTL[t]};color:#fff6e4"><p style="{F};font-size:{ {'vice':24,'sky':17.6,'fl':22.5}[t]}px;line-height:1.3;white-space:nowrap">The one who comes back</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px 8px;margin-top:14px">{st}</div></div></div>'
        return po+P(652,btn_(t,icon('download-simple',22,'bold')+'Save this picture',.9)+f'<div style="height:12px"></div>'+btn_(t,icon('heart',22,'bold')+'Make one for Ar',1.05,'ar',338,1)+f'<p data-in="1.3" style="text-align:center;font-size:16px;font-weight:600;margin-top:12px">Only your days together go on hers</p>')
def wcard(t,k,s=0,z=1):
    i=CK.index(k); _,_,n,tm,once,sec,_=CARDS[i]
    flat={'x':{'vice':'#3d1c57','sky':'#1d315c','fl':'#1f3f45'}[t],'x2':{'vice':'#ffdcc8','sky':'#dcebf8','fl':'#eef0e2'}[t]}
    if n in flat: ink={'x':'#fff6e6','x2':OUTL[t]}[n]; bg=f'<div style="{FULL};background:{flat[n]}'+(f' url(file://{O2_}s_{t}_night_pushups.jpg) 0 -1270px/975px auto' if n=='x' else '')+'"></div>'
    else:
        ink,sh=tone(t,tm,n); bg=(seq(t,tm,n,once,FULL) if k!='world' else f'<img alt="" src="file://{O2_}s_{t}_{tm}_{n}.jpg" style="{FULL}">')+(f'<div style="position:absolute;left:0;right:0;bottom:0;height:{374 if k=="map" else 430}px;background:linear-gradient({sh}00,{sh}e8 13%,{sh} 30%)"></div>' if sh else '')
    top=OUTL[t] if n in('x2',) or (tm=='day' and n!='wr_hero') else '#ffffff'
    pr=''.join(f'<i style="flex:1;height:4px;border-radius:3px;background:color-mix(in srgb,{top} 28%,transparent);overflow:hidden"><b data-prog="{j-i}" style="display:block;height:100%;width:{100 if j<=i else 0}%;background:{top}"></b></i>' for j in range(len(CARDS)))
    return f'<div class="wc" data-card="{k}" data-sec="{sec}" style="position:relative;width:390px;height:844px;overflow:hidden;border-radius:44px;background:#000;color:{ink};font-family:{BF[t]},sans-serif;zoom:{z}">{bg}<div style="position:absolute;left:24px;right:24px;top:20px;display:flex;gap:4px;z-index:5">{pr}</div><span style="z-index:5;position:absolute;right:14px;top:34px;width:44px;height:44px;display:flex;align-items:center;justify-content:center" aria-label="Close"><b style="width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:{"#fffaf0d0" if top==OUTL[t] else OUTL[t]+"99"};color:{top}">{icon("x",20,"bold")}</b></span>{body(t,k,s)}</div>'
