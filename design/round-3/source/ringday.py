"""Rings by day. Same drawing as watchparts.ring, other colours."""
import sys; sys.path.insert(0,'/home/claude/n2')
import watchparts as wp, re
from watchparts import *
DAY={'vice':('#f7d9b8','#3a1d52'),'sky':('#dfe9f6','#1b2f57'),'fl':('#f2e8d2','#1c2b2e')}
def ringday(t):
    s=ring(t); ink={'vice':'#2a1145','sky':'#0e1c38','fl':'#17262a'}[t]; bg,li=DAY[t]
    s=s.replace(f'stroke="{ink}" stroke-width="36"',f'stroke="{bg}" stroke-width="36"')
    s=s.replace('#fff8ee',li).replace('#dfe9ff',li).replace('#f4eee4',li)
    s=s.replace('stroke="#f0c878" stroke-width="2"','stroke="#b8893a" stroke-width="2"').replace('stroke-opacity=".5"','stroke-opacity=".55"')
    s=s.replace(f'fill="{ink}"/></g>',f'fill="{bg}"/></g>').replace('fill="#fff0d2"','fill="#8f86a8"')
    if t!='fl': s=s.replace('</svg>',f'<circle cx="225" cy="225" r="190" fill="none" stroke="{li}" stroke-width="1.8" opacity=".55"/></svg>')
    return s
if __name__=='__main__':
    out='/home/claude/r3/ring/'; os.makedirs(out,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport=dict(width=450,height=450),device_scale_factor=480/450)
        for t in TH:
            for n,h in(('day',ringday(t)),('night',ring(t))):
                g.set_content(f'<style>body{{margin:0;background:none}}</style>{h}'); g.screenshot(path=out+f'{T3[t]}-ring-{n}.png',omit_background=True)
        b.close()
