"""Whole watch faces in the new way: the picture he is in, and the ring by day or by night."""
import sys; sys.path.insert(0,'/home/claude/n2')
from ringday import *
import json
DN={'vice':dict(bg='#f7d9b8',ink='#2a1145',mark='#3a1d52',acc='#d8336f',txt='#241433'),'sky':dict(bg='#dfe9f6',ink='#0e1c38',mark='#1b2f57',acc='#d8342c',txt='#15233a'),'fl':dict(bg='#f2e8d2',ink='#17262a',mark='#1c2b2e',acc='#a06a1c',txt='#1c2b2e')}
def dface(t,light,scene,ck,d,nx,st,now,dots):
    ui2.IMG[f'f_{t}_{scene}']=f'file:///home/claude/r3/watch/{T3[t]}-{scene}-{light}.webp'
    h=wface(t,scene,ck,d,nx,'',st,now,dots); h=re.sub(r'<div class="ab" style="left:0;right:0;top:0;height:230px;background:linear-gradient[^"]*"></div>','',h)
    night={'vice':'#241433','sky':'#15233a','fl':'#1c2b2e'}[t]
    if light=='night': return h.replace(f'text-align:center;color:{night}','text-align:center;color:#fff8f0')
    c=DN[t]; ink=c['ink']; h=h.replace('text-align:center;color:#fff8f0','text-align:center;color:'+c['txt'])
    h=h.replace(f'stroke="{ink}" stroke-width="36"',f'stroke="{c["bg"]}" stroke-width="36"').replace('#fff8ee',c['mark']).replace('#dfe9ff',c['mark']).replace('#f4eee4',c['mark']).replace('gap:6px;color:#fff8f0','gap:6px;color:'+c['txt'])
    if t=='fl': h=h.replace('stroke="#f0c878" stroke-width="2"','stroke="#b8893a" stroke-width="2"').replace('stroke="#f0c878"',f'stroke="{c["acc"]}"')
    else: h=h.replace(f'stroke="{AC[t]}"',f'stroke="{c["acc"]}"')
    h=h.replace('#5ce0a4','#1f9a72').replace('fill="#fff0d2"','fill="#8f86a8"').replace(f'r="8" fill="{ink}"/></g>',f'r="8" fill="{c["bg"]}"/></g>')
    return h.replace(f'overflow:hidden;background:{ink}',f'overflow:hidden;background:{c["bg"]}')
def page(p,h,f,w,hh,s=1,al=False):
    b=p.chromium.launch(); g=b.new_page(viewport=dict(width=w,height=hh),device_scale_factor=s); open('/tmp/wd.html','w').write(f'<!doctype html><meta charset=utf-8><style>{ff()}{ui2.CSS}body{{margin:0;background:none}}p{{margin:0}}</style>{h}'); g.goto('file:///tmp/wd.html'); g.evaluate('()=>document.fonts.ready'); g.wait_for_timeout(250); g.screenshot(path=f,omit_background=al); b.close()
DD=[(9.75,'done'),(10.5,'next'),(13,'later'),(16,'later'),(20,'later')]
D16=[(9.75,'done'),(10.5,'done'),(13,'done'),(16,'done'),(20,'later')]
DN_=[(9.75,'done'),(10.5,'done'),(13,'done'),(16,'done'),(20,'done')]
ROWS=[('day','work','10:41','Tue 22 Dec','Lunch, 13:00','4,210',10.68,DD),('day','rest','16:20','Tue 22 Dec','All done','7,840',16.33,D16),('day','eat','13:10','Tue 22 Dec','Call, 16:00','5,120',13.17,D16[:3]+[(16,'next'),(20,'later')]),('day','steps','17:35','Tue 22 Dec','Dinner, 20:00','8,300',17.58,D16),('night','steps','19:12','Tue 22 Dec','Dinner, 20:00','8,960',19.2,D16),('night','game','23:05','Tue 22 Dec','All done','10,320',23.08,DN_)]
if __name__=='__main__':
    with sync_playwright() as p:
        X=''.join('<div style="display:flex;gap:26px">'+''.join(f'<div style="width:300px;height:300px"><div style="transform:scale({300/450});transform-origin:0 0">{dface(t,*r)}</div></div>' for r in ROWS)+'</div>' for t in TH)
        page(p,f'<div style="background:#e8e4ee;padding:26px;display:grid;gap:26px;width:max-content">{X}</div>','/home/claude/r3/watchfaces.png',2008,1030)
