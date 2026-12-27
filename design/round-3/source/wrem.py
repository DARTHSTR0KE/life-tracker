import sys; sys.path.insert(0,'/home/claude/n2')
from wday import *
import glob
LK={'vice':('#2a1145','#ffd9c4'),'sky':('#0f1f3f','#cfdcf2'),'fl':('#132428','#f3dcb4')}
M={'vice':'vice','sky':'skyline','fl':'firstlight'}
def rem(t,a,b,title2=''):
    bg,soft=LK[t]; k=1 if t=='vice' else 1.05; f=glob.glob(f'/home/claude/pr17/android/wear/src/main/res/drawable*/*mentor*{M[t]}*'); 
    bt=lambda x,ic,fill,ink,lab:f'<div class="ab" style="left:{x-46}px;top:300px;width:92px;text-align:center"><div style="width:92px;height:92px;border-radius:50%;background:{fill};display:grid;place-items:center;color:{ink}">{icon(ic,46,"fill")}</div></div><p class="ab" style="left:{x-70}px;top:396px;width:140px;text-align:center;color:{soft};{B(t,17,600)}">{lab}</p>'
    return f'<div class="gx {t}" style="position:relative;width:450px;height:450px;border-radius:50%;overflow:hidden;background:{bg};color:#fff8f0;font-family:{BF[t]},sans-serif"><img src="file://{f[0]}" class="ab" style="left:155px;top:34px;width:140px;height:140px;object-fit:contain"><p class="ab" style="left:40px;right:40px;top:184px;text-align:center;{B(t,38*k,700)};line-height:1.1">{a}</p><p class="ab" style="left:40px;right:40px;top:234px;text-align:center;color:{soft};{B(t,26*k,600)}">{b}</p>{bt(167,"play","#fff8f0",bg,"Start")}{bt(283,"clock-clockwise","#ffffff26","#fff8f0","In 1 hour")}</div>'
if __name__=='__main__':
    with sync_playwright() as p:
        X=''.join(''.join(f'<div style="width:300px;height:300px"><div style="transform:scale({300/450});transform-origin:0 0">{rem(t,"Call the bank",w)}</div></div>' for w in('in 10 minutes','now')) for t in TH)
        page(p,f'<div style="background:#e8e4ee;padding:26px;display:flex;gap:26px;width:max-content">{X}</div>','/home/claude/r3/watchrem.png',2008,352)
