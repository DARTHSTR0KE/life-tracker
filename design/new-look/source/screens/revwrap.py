# the wrap as a film, one per world: revwrap.py vice|sky|fl
import sys; W0=sys.argv[1]; sys.argv=['x']
from ui11 import *
import subprocess, glob, json; t=W0
from playwright.sync_api import sync_playwright
src=open('/home/claude/n2/prev2.py').read(); i=src.index("R='/home"); j=src.index("with sync"); exec(src[i:j])
FR='/home/claude/hd/fr3/'; OUT='/home/claude/n2/rev/wrap/'; os.makedirs(OUT,exist_ok=True); S=2; TR=.62
CH=[c[6] for c in CARDS]; SEC=[c[5] for c in CARDS]
ST=[0]
for i in range(len(CARDS)): ST.append(ST[-1]+SEC[i])
seqs=sorted({k for c in CARDS for k in re.findall(r'data-seq="([^"]+)"',wcard(t,c[0]))}); NF={k:len(glob.glob(FR+k+'/*.jpg')) for k in seqs}; assert all(NF.values()),NF
fx=dict(vice=f'<img id="spr" src="{u("x_cardrive")}" style="position:absolute;top:262px;left:-400px;width:330px;z-index:9">',sky='<svg id="gl" width="390" height="844" style="position:absolute;left:0;top:0;z-index:8;display:none"><path id="p1" stroke="#101c33" stroke-width="11" fill="none"/><path id="p2" stroke="#fffaf0" stroke-width="6" fill="none"/></svg>'+f'<img id="spr" src="{u("x_swing")}" style="position:absolute;top:-20px;left:-300px;width:170px;z-index:9">',fl='<svg id="gl" width="390" height="844" style="position:absolute;left:0;top:0;z-index:8;display:none"><path id="p1" fill="#0c1a1c" fill-rule="evenodd"/><circle id="p2" cx="195" cy="330" fill="none" stroke="#e6b85c" stroke-width="5"/></svg>')[t]
HTML=f'<!doctype html><meta charset=utf-8><style>{ff()}*{{box-sizing:border-box;animation:none!important;transition:none!important}}body{{margin:0;background:#000}}{ui2.CSS}.wc{{border-radius:0!important}}</style><div class="nl kboard kpl" style="position:relative;display:block;width:390px;height:844px;padding:0;overflow:hidden;background:#000">'+''.join(f'<div class="wk" data-i="{i}" style="position:absolute;left:0;top:0;display:none">{wcard(t,c[0])}</div>' for i,c in enumerate(CARDS))+fx+f'<div id="tap" style="position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;z-index:12;display:none;box-shadow:0 0 0 3px {OUTL[t]};background:#ffffffb0"></div></div>'
TAPXY={'open':(195,755),'next':(150,594),'keep':(195,681)}
JS="""()=>{const K=%s,FR=%s,NF=%s,ST=%s,CH=%s,TR=%f,W='%s',NUM='%s',OUT='%s',TX=%s;
const C=x=>x<0?0:x>1?1:x,S=x=>{x=C(x);return x*x*(3-2*x)},E=x=>1-Math.pow(1-C(x),3),$=(e,q)=>[...e.querySelectorAll(q)];
const wk=$(document,'.wk'),one=q=>document.getElementById(q);const fmt=n=>n.toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,',');
wk.forEach(w=>{w.N=$(w,'[data-n]');w.I=$(w,'[data-in]');w.B=$(w,'[data-bar]');w.Q=$(w,'[data-seq]');w.P=$(w,'[data-prog="0"]')});
const card=async(i,s,L)=>{const w=wk[i],d=ST[i+1]-ST[i];
 w.N.forEach(e=>{const a=+e.dataset.a,q=E((s-a)/+e.dataset.d),f=+e.dataset.f,n=+e.dataset.n;const v=fmt(Math.round(f+(n-f)*q));if(e.textContent!==v)e.textContent=v;e.style.opacity=S((s-a+.12)/.16)});
 w.I.forEach(e=>{const q=E((s-e.dataset.in)/.42);e.style.opacity=C((s-e.dataset.in)/.24);if(e.dataset.swing!==undefined){const k=+e.dataset.swing,r=+e.dataset.r+2.2*Math.sin(s*1.9+k*1.7)*(1+3*(1-q));e.style.transform='translateY('+(-60*(1-q))+'px) rotate('+r+'deg)'}else e.style.transform='translateY('+(16*(1-q))+'px)'});
 if(!w.S)w.S=$(w,'[data-strip]');if(w.S.length){const q=S((s-.5)/1.3),L0=[130,130,130],W1=w.S.map(e=>+e.dataset.w);let x=0;w.S.forEach((e,j)=>{const v=L0[j]+(W1[j]-L0[j])*q;e.style.left=x+'px';e.style.width=v+'px';e.firstElementChild.style.left=(v/2-[188,194,208][j])+'px';x+=v})}
 w.B.forEach(e=>{e.style.transformOrigin='50%% 100%%';e.style.transform='scaleY('+E((s-e.dataset.bar)/.5)+')'});
 w.P.forEach(e=>{e.style.width=(100*C(s/d))+'%%'});
 if(K[i]=='next'){const e=w.querySelector('[data-k=o0]');if(s>3.3){e.style.background=NUM;e.style.color=OUT}else{e.style.background='';e.style.color=''}}
 for(const e of w.Q){const k=e.dataset.seq,n=NF[k];let f=Math.floor(Math.max(0,s)*15);f=e.dataset.once=='1'?Math.min(n-1,f):f%%n;if(e._f!==f){e._f=f;e.src='file://'+FR+k+'/'+String(f).padStart(3,'0')+'.jpg';L.push(e.decode())}}};
window.at=async T=>{const n=K.length;let i=0;while(i<n-1&&T>=ST[i+1])i++;const L=[],s=T-ST[i],rest=ST[i+1]-T,tr=i<n-1&&rest<TR,q=tr?1-rest/TR:0;
 wk.forEach((w,j)=>{const on=j==i||(tr&&j==i+1);w.style.display=on?'block':'none';if(on){w.style.transform='';w.style.clipPath='';w.style.zIndex=j==i?1:2;w.style.opacity=1}});
 await card(i,s,L); if(tr)await card(i+1,-(rest)*.55+.0,L);
 const big=tr&&CH[i]!==CH[i+1],sp=one('spr'),gl=one('gl');if(sp)sp.style.display='none';if(gl)gl.style.display='none';
 if(tr&&!big){const e=S(q/.72);wk[i].style.transform='translateX('+(-390*e)+'px)';wk[i+1].style.transform='translateX('+(390*(1-e))+'px)'}
 if(big&&W=='vice'){const x=-340+760*(q*.8+.2*S(q));sp.style.display='block';sp.style.left=x+'px';wk[i+1].style.clipPath='inset(0 '+(390-Math.max(0,Math.min(390,x+120)))+'px 0 0)'}
 if(big&&W=='sky'){const e=S(q),x=-160+740*e;wk[i+1].style.clipPath='polygon(-10px 0,'+x+'px 0,'+(x-150)+'px 844px,-10px 844px)';gl.style.display='block';const m='M'+x+' -10L'+(x-150)+' 854';one('p1').setAttribute('d',m);one('p2').setAttribute('d',m);sp.style.display='block';sp.style.left=(x-120)+'px';sp.style.top=(-30+190*Math.sin(Math.PI*C((x+60)/520)))+'px';sp.style.transform='rotate('+(24-48*e)+'deg)'}
 if(big&&W=='fl'){const r=q<.46?620*Math.pow(1-q/.46,1.7):q>.54?620*Math.pow((q-.54)/.46,1.7):0;wk[i+1].style.opacity=q>.5?1:0;gl.style.display='block';one('p1').setAttribute('d','M0 0H390V844H0ZM'+(195-r)+' 330a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0Z');one('p2').setAttribute('r',r)}
 const tp=one('tap'),k=K[i],p=TX[k]||[318,640],t1=k=='next'?s-3.0:-(rest-TR)+.0,u=k=='next'?t1/.45:(t1+.45)/.45;if(u>0&&u<1&&!(k=='keep')){tp.style.display='block';tp.style.left=p[0]+'px';tp.style.top=p[1]+'px';const z=u<.5?1.3-.4*E(u/.5):.9+.5*E((u-.5)/.5);tp.style.transform='scale('+z+')';tp.style.opacity=u<.5?C(u*4):1-E((u-.5)/.5)}else tp.style.display='none';
 await Promise.all(L.map(x=>x.catch(()=>0)));return document.querySelector('.nl').innerHTML.length+'|'+wk.filter(w=>w.style.display=='block').map(w=>w.N.map(e=>e.textContent+e.style.opacity)+w.I.map(e=>e.style.opacity+e.style.transform)+w.B.map(e=>e.style.transform)+(w.S||[]).map(e=>e.style.width)+w.Q.map(e=>e._f)+w.style.transform+w.style.clipPath+w.P.map(e=>Math.round(parseFloat(e.style.width)/4))).join('|')+(tp.style.display=='block'?tp.style.transform:'')+(tr?T:'')}}"""%(json.dumps(CK),json.dumps(FR),json.dumps(NF),json.dumps(ST),json.dumps(CH),TR,t,NUMC[t],OUTL[t],json.dumps(TAPXY))
if __name__=='__main__':
    f=f'/tmp/wrap_{t}.html'; open(f,'w').write(HTML); D=ST[-1]; fn=OUT+f'{t}.mp4'
    with sync_playwright() as pw:
        b=pw.chromium.launch(); g=b.new_page(viewport=dict(width=390,height=844),device_scale_factor=S); g.goto('file://'+f); g.evaluate('()=>document.fonts.ready'); g.evaluate(JS); g.wait_for_timeout(300)
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','19','-threads','1','-pix_fmt','yuv420p','-movflags','+faststart',fn],stdin=subprocess.PIPE); last=None; q=None; n=0
        only=[float(x) for x in os.environ.get('AT','').split(',') if x]
        if only:
            for x in only: g.evaluate('T=>at(T)',x); g.screenshot(path=f'/tmp/at_{t}_{x:.2f}.jpg',type='jpeg',quality=88)
            sys.exit()
        for k in range(int(D*30)):
            z=g.evaluate('T=>at(T)',k/30)
            if z!=last: q=g.screenshot(type='jpeg',quality=93); last=z; n+=1
            p.stdin.write(q)
        for _ in range(20): p.stdin.write(q)
        p.stdin.close(); p.wait(); b.close(); print(t,D,n,os.path.getsize(fn)/1e6)
