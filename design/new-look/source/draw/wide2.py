from mentor import *
from wide import shelfunit
def gal(s,x,y): s.frame(x,y,58,72,s.acc,1); s.frame(x+70,y+14,44,52,None,3)
def art(s,x,y,k=1.4):
    if s.th=='vice': s.flamingo(x,y+30*k,k)
    elif s.th=='sky': s.web(x-20,112,90,0,PI2/2) if 0 else s.nodwall(x,y,k)
    else: s.nodwall(x,y,k)
def chair_(s,x,y,k=1):
    f=lambda a,b:(x+a*k,y+b*k); s.shp([f(-62,0),f(-66,-110),f(-54,-196),f(-30,-212),f(52,-212),f(80,-196),f(88,-110),f(84,0)],s.soft,s.w0); s.shp([f(-40,-70),f(20,-80),f(70,-70),f(72,0),f(-46,0)],s.soft,s.w0); s.shp([f(-84,6),f(-88,-84),f(-72,-104),f(-52,-100),f(-42,-80),f(-44,6)],s.soft2,s.w0); s.shp([f(70,6),f(66,-80),f(76,-100),f(96,-104),f(112,-84),f(108,6)],s.soft2,s.w0)
def floorlamp(s,x): s.ln([(x,430),(x-2,196)],4,s.ink,taper=1); s.glow(x-10,206,130,s.glow_c,.6); s.shp([(x-26,200),(x-16,158),(x+14,158),(x+26,200)],s.acc,s.w0,smooth=False); s.ell(x,432,18,5,s.ink,1)
def w_work(s): work(s); shelfunit(s,-214,152,128,258,3); s.plant(-52,412,1.4); s.plant(-262,414,1.8); gal(s,-370,150); s.window(440,132,150,140); chair_(s,520,420,.74); floorlamp(s,648); s.th=='vice' and s.gator(-140,146,.8)
def w_read(s): read(s); shelfunit(s,440,140,170,274,3); s.plant(656,416,1.6); s.window(-196,130,170,150); s.plant(-262,416,1.5); gal(s,-370,150); s.table(-150,-40,372,64); s.cup(-124,372); s.books(-84,372,3,.9); None
def w_game(s): game(s); s.window(-216,132,150,140); s.plant(-64,406,1.4); shelfunit(s,440,150,150,256,3); s.plant(650,410,1.7); gal(s,-370,150); art(s,-262,176,1.1) if s.th=='vice' else None; s.th=='sky' and s.spider(-250,0,190)
def w_date(s):
    date(s)
    if s.th=='vice': s.palm(-190,412,230,18); s.palm(560,412,250,-20); s.jetski(-60,350,.8)
    if s.th=='fl': s.briefcase(-60,440,1)
def w_steps(s): steps(s)
W={'work':w_work,'steps':w_steps,'read':w_read,'date':w_date,'game':w_game}
WJ=[('vice','night','work'),('sky','night','game'),('fl','night','read'),('vice','day','work'),('sky','day','steps'),('fl','night','date')]
def wide(th,tm,n,t=None,boil=0): t=STILL.get(n,.12) if t is None else t; s=Sc(th,tm,1440,900,2,7,zoom=1.26,ox=384,boil=boil,t=t); s.c.translate(0,-34); W[n](s); return s
def gow(a): im=paper(wide(*a).arr(),4); cv2.imwrite('o2/w_%s_%s_%s.jpg'%a,im,[1,90]); return cv2.resize(im,None,fx=.35,fy=.35,interpolation=3)
def go(a):
    th,tm,n,b=a; im=paper(render(th,tm,n,boil=b).arr(),4); cv2.imwrite(f'o2/s_{th}_{tm}_{n}{"" if not b else "_b"+str(b)}.jpg',im,[1,90]); return cv2.resize(im[180:940],None,fx=.4,fy=.4,interpolation=3)
def sheet(R,c,fn): 
    while len(R)%c: R.append(np.full_like(R[0],255))
    cv2.imwrite(fn,np.vstack([np.hstack(R[i:i+c]) for i in range(0,len(R),c)]),[1,88])
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(2,maxtasksperchild=12) as p:
        sheet(p.map(gow,WJ),2,'tw.jpg')
        for tm in('night','day'):
            for t in('vice','sky','fl'): sheet(p.map(go,[(t,tm,n,0) for n in ALL]),8,f't_{t}_{tm}.jpg')
    for t in('vice','sky','fl'):
        for who,D in(('ro',RO),('ar',AR)):
            C,vb=head(D[t],'Smile',True,PAL[t]['night']['ink']); f=Fig(C,vb); a=np.frombuffer(bytes(f.buf),np.uint8).reshape(f.h,f.w,4).astype(np.float32); al=np.maximum(a[...,3:],1); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); cv2.imwrite(f'o2/head_{t}_{who}.png',cv2.resize(a.astype(np.uint8),None,fx=.6,fy=.6,interpolation=3))
