"""The yearly wrap in layers, so that the app can put the real numbers in.  python3 wrap_layers.py
art/wrap/<world>/: lights.webp (all windows dark), rocks-ro.webm + .webp (no stones), stone-1..4.webp, books-room.webp,
books-ro.webp (moving, see-through), books-ro-hold.webp; layers.json has every place in 390 x 844 units."""
import sys; sys.argv=['x']
from export import *
import wrap as WR, io
from PIL import Image
OUTW=os.environ.get('OUTW','../../../../art/wrap'); J={}; F2=2
def alpha(s):
    s.sf.flush(); H,W=844*2,390*2; a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(-1,s.sf.get_stride()//4,4)[:H,:W].astype(np.float32); al=np.maximum(a[...,3:],1); a=a.copy(); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); return a.astype(np.uint8)
def blank(th,tm,t=.12,boil=0): s=Sc(th,tm,seed=7,boil=boil,t=t); return s
def box(a,m=2): ys,xs=np.where(a[...,3]>8); return max(0,xs.min()-m),max(0,ys.min()-m),min(a.shape[1],xs.max()+1+m),min(a.shape[0],ys.max()+1+m)
def put(f,a,q=88): Image.fromarray(a[...,[2,1,0,3]] if a.shape[2]==4 else a[...,::-1]).save(f,'WEBP',quality=q,method=5)
ST_=[(262,378,66,1),(330,402,40,2),(196,412,33,3),(268,300,30,4)]
HU={'vice':('#8c78b8','#d98a7a','#6fa8a0','#c9a26a'),'sky':('#7d8fb5','#c27460','#6f93c9','#b8a07a'),'fl':('#8b8a72','#a86a5a','#6d8f88','#c0a064')}
def ro(s,mode,t):
    "him on top of the pile: hip at 190, the seat (top of the pile) at y 300"
    seat_=302; c=196; k=.098; br=s.osc(2); x,y=atHip(s,c-6,seat_-10,k,lean=-.02,hip=0,tw=.84); bx,by=x+34,y+66
    if mode=='hold': fig(s,x,y+.8*br,k,kind='home',lean=-.02,tw=.84,sit=1,A1=(c-52,seat_-8),A2=(c+54,seat_-8),F1=(c+42,seat_+66),F2=(c+62,seat_+62),h=('flat','flat'),ang=(.3,.1),front2=1,face='SmileLol')
    else:
        def bk(m): s.shp([(bx-21,by-13),(bx,by-9),(bx+21,by-13),(bx+21,by+13),(bx,by+18),(bx-21,by+13)],s.acc,s.w0*.8,smooth=False); s.shp([(bx-18,by-15),(bx,by-11),(bx+18,by-15),(bx+18,by-10),(bx-18,by-10)],s.cream,1.4,smooth=False)
        fig(s,x,y+.8*br,k,kind='home',lean=-.02,tw=.84,sit=1,A1=(bx-20,by+8),A2=(bx+22,by+8),F1=(c+42,seat_+66),F2=(c+62,seat_+62),h=('fist','fist'),ang=(-.3,-2.6),front2=1,face='Cute',tilt=.10,over=bk)
if __name__=='__main__':
    keep=(WR.txt,WR.pop,WR.fig)
    for th in('vice','sky','fl'):
        d=f'{OUTW}/{TW[th]}'; os.makedirs(d,exist_ok=True); j=J[TW[th]]={}
        # every window dark, the months readable
        s=Sc(th,'night',seed=7,t=0); WR.wr_lights(s); [WR.txt(s,24,424-26*m-8,'JFMAMJJASOND'[m],12,s.lite,s.sky,2.4,body=1) for m in range(12)]; put(f'{d}/lights.webp',np.ascontiguousarray(s.arr()[...,:3]).astype(np.uint8),86)
        # the road without stones: he waits, then a hand goes to his chin
        WR.txt=lambda *a,**k:0; WR.pop=lambda *a,**k:0; N=90; f=f'{d}/rocks-ro.webm'
        p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','780x1688','-r','15','-i','-','-c:v','libvpx-vp9','-b:v','0','-crf','44','-cpu-used','5','-g','90','-threads','1','-pix_fmt','yuv420p',f],stdin=subprocess.PIPE)
        for i in range(N):
            s=Sc(th,'day',seed=7,boil=(i//5)%3,t=i/N); WR.rocks_(s,WR.WHYS,0); a=np.ascontiguousarray(s.arr()[...,:3]).astype(np.uint8); p.stdin.write(a.tobytes())
            if i==72: put(f'{d}/rocks-ro.webp',a,86)
        p.stdin.close(); p.wait(); WR.txt,WR.pop=keep[:2]
        j['stones']=[]
        for i,(x,y,r,sd) in enumerate(ST_):
            s=blank(th,'day'); WR.boulder(s,x,y,r,mix(HU[th][i],s.cream,.12),sd,1); a=alpha(s); b=box(a); put(f'{d}/stone-{i+1}.webp',a[b[1]:b[3],b[0]:b[2]],90); j['stones'].append(dict(file=f'stone-{i+1}.webp',x=b[0]/2,y=b[1]/2,w=(b[2]-b[0])/2,h=(b[3]-b[1])/2,number=dict(x=x,baseline=round(y+r*.24,1),size=round(r*.86,1))))
        # the room without books, and him
        WR.fig=lambda *a,**k:None; s=Sc(th,'day',seed=7,t=0); WR.wr_books(s); put(f'{d}/books-room.webp',np.ascontiguousarray(s.arr()[...,:3]).astype(np.uint8),86); WR.fig=keep[2]
        fr=[]
        for i in range(24): s=blank(th,'day',t=i/24,boil=(i//2)%3); ro(s,'read',i/24); fr.append(alpha(s))
        s=blank(th,'day',t=0); ro(s,'hold',0); h=alpha(s); B=[box(a) for a in fr+[h]]; b=(min(q[0] for q in B),min(q[1] for q in B),max(q[2] for q in B),max(q[3] for q in B)); cut=lambda a:Image.fromarray(np.ascontiguousarray(a[b[1]:b[3],b[0]:b[2]])[...,[2,1,0,3]])
        P=[cut(a) for a in fr]; P[0].save(f'{d}/books-ro.webp','WEBP',save_all=True,append_images=P[1:],duration=167,loop=0,quality=82,method=4); cut(h).save(f'{d}/books-ro-hold.webp','WEBP',quality=88)
        j['books']=dict(ro=dict(x=b[0]/2,y=b[1]/2,w=(b[2]-b[0])/2,h=(b[3]-b[1])/2,seat=300)); print(th,[(f,os.path.getsize(f'{d}/{f}')//1000) for f in sorted(os.listdir(d))],flush=True)
    json.dump(J,open(f'{OUTW}/boxes.json','w'),indent=1)
