from scenes import *
def shelfunit(s,x,y,w,h,rows=3):
    s.rec(x,y,w,h,s.wood,s.w0); s.rec(x+6,y+6,w-12,h-12,mix(s.wood2,s.ink,.25 if s.nt else .05),1.8); rh=(h-12)/rows
    for r in range(rows):
        Y=y+6+rh*(r+1); s.rec(x+4,Y-4,w-8,7,s.wood,1.8) if r<rows-1 else None; X=x+12
        while X<x+w-26:
            if s.R.random()<.72: bw=s.R.uniform(7,12); bh=rh*s.R.uniform(.55,.82); s.rec(X,Y-4-bh,bw,bh,s.R.choice((s.acc,s.acc2,s.cream,s.cool,s.leaf)),1.7); X+=bw+1
            else: X+=s.R.uniform(12,26)
def armchair(s,x,y,k=1): 
    f=lambda a,b:(x+a*k,y+b*k); s.shp([f(-62,0),f(-66,-110),f(-54,-206),f(-30,-222),f(52,-222),f(80,-206),f(88,-110),f(84,0)],s.soft,s.w0); s.shp([f(-84,6),f(-88,-84),f(-72,-104),f(-52,-100),f(-42,-80),f(-44,6)],s.soft2,s.w0); s.shp([f(70,6),f(66,-80),f(76,-100),f(96,-104),f(112,-84),f(108,6)],s.soft2,s.w0); s.shp([f(-40,-70),f(20,-80),f(70,-70),f(68,-40),f(-42,-40)],s.soft,s.w0)
def w_work(s):
    work(s); s.w0=2.4; shelfunit(s,-214,152,128,258,3); s.plant(-52,410,1.5); s.plant(-262,412,1.9); s.rec(-352,150,70,92,s.acc,s.w0); s.ell(-317,196,19,19,s.acc2,2.4)
    s.window(440,136,150,150); armchair(s,520,414,.72); s.ln([(650,414),(648,190)],4,s.ink,taper=1); s.glow(636,204,130,s.glow_c,.6); s.shp([(618,196),(630,150),(668,150),(682,196)],s.acc,s.w0,smooth=False)
def w_steps(s): steps(s); 
def w_read(s):
    read(s); s.w0=2.4; shelfunit(s,420,140,170,274,3); s.plant(640,414,1.7); s.window(-190,130,170,160); s.plant(-250,414,1.6); s.rec(-340,150,66,84,s.acc,s.w0); s.ell(-307,192,17,17,s.acc2,2.4); s.ell(-110,404,56,12,s.wood,s.w0); s.ln([(-140,408),(-150,440)],3); s.ln([(-80,408),(-70,440)],3); s.mug(-122,402,1); s.books(-86,402,2,.9)
def w_date(s):
    date(s)
    if s.th=='vice': s.palm(-190,412,230,18); s.palm(520,412,250,-20); s.palm(640,410,180,14)
def w_game(s):
    game(s); s.w0=2.6; s.window(-210,136,150,140); s.plant(-60,402,1.5); shelfunit(s,440,150,150,250,3); s.plant(650,404,1.8); s.rec(-330,150,72,92,s.acc2,s.w0); s.ell(-294,196,18,18,s.acc,2.4)
W={'work':w_work,'steps':w_steps,'read':w_read,'date':w_date,'game':w_game}
J=[('vice','night','work'),('sky','night','game'),('fl','night','read'),('vice','day','work'),('sky','day','steps'),('fl','night','date')]
def go(a):
    th,tm,n=a; s=St(th,tm,1440,900,2,7,zoom=1.3,ox=384); s.c.translate(0,-36 if n in('steps','date','read') else -14); W[n](s); im=paper(s.arr(),4); cv2.imwrite(f'out/w_{th}_{tm}_{n}.jpg',im,[1,90]); return cv2.resize(im,None,fx=.35,fy=.35,interpolation=3)
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(2) as p: R=p.map(go,J)
    cv2.imwrite('t.png',np.vstack([np.hstack(R[i:i+2]) for i in(0,2,4)]))
    for t in('vice','sky','fl'):
        for who,D in(('ro',RO),('ar',AR)):
            C,vb=head(D[t],'Smile',True,PAL[t]['night']['ink']); f=Fig(C,vb); a=np.frombuffer(bytes(f.buf),np.uint8).reshape(f.h,f.w,4).astype(np.float32); al=np.maximum(a[...,3:],1); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); cv2.imwrite(f'out/head_{t}_{who}.png',cv2.resize(a.astype(np.uint8),None,fx=.6,fy=.6,interpolation=3))
