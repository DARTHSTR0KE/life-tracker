from mentor import *
def sp(name,th,W,H,fn,S=3,tm='night',crop=True):
    s=Sc(th,tm,W,H,S,5,t=.12); s.w0=2.4; fn(s); s.sf.flush(); a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(H*S,s.sf.get_stride()//4,4)[:,:W*S].astype(np.float32); al=np.maximum(a[...,3:],1); a[...,:3]=np.clip(a[...,:3]*255/al,0,255); a=a.astype(np.uint8)
    if crop: ys,xs=np.where(a[...,3]>8); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    cv2.imwrite(f'o2/x_{name}.png',a); return a.shape
def swing(s,x=110,y=120,k=.112):
    s.ln([(x+58,-4),(x+20,y-86)],2,s.cream,taper=1); m=fig(s,x,y,k,kind='day',lean=-.42,tw=.8,A1=(x+20,y-80),A2=(x+70,y+66),F1=(x-34,y+196),F2=(x-70,y+150),h=('fist','relax'),ang=(-1.4,None),ab=(1,1),lb=(-1,-1),toe=(.6,.7),face='SmileLol',tilt=-.05); s.ln([(x+58,-4),(x+20,y-86)],2,s.cream,taper=1)
def ringface(s,t): pass
if __name__=='__main__':
    P=print
    P(sp('car','vice',300,120,lambda s:(setattr(s,'nt',False),s.convertible(140,90,1.0,wheel=.4))[0]))
    P(sp('cardrive','vice',420,300,lambda s:(setattr(s,'nt',False),fig(s,176,96,.118,kind='day',lean=.05,tw=.8,A2=(238,164),A1=(216,170),h=('fist','fist'),ang=(-.6,-.7),up=(1,1),ab=(1,1),front2=1,face='Cute'),s.ell(236,162,11,19,None,3.2,rot=.35),s.convertible(202,250,1.62,wheel=.4))))
    P(sp('swing','sky',260,340,swing)); P(sp('spider','sky',60,60,lambda s:s.spider(30,30,30,1.3))); P(sp('coupe','fl',220,90,lambda s:(setattr(s,'nt',False),s.coupe(100,70,1.1))))
    P(sp('tower','vice',90,190,lambda s:(setattr(s,'nt',False),s.tower(45,180,140)),tm='night')); P(sp('ufo','vice',120,110,lambda s:s.ufo(60,24,1.3))); P(sp('gator','vice',180,70,lambda s:s.gator(88,56,1.4))); P(sp('jet','vice',160,80,lambda s:s.jetski(84,52,1.4))); P(sp('flamingo','vice',110,130,lambda s:s.flamingo(52,110,1.4)))
    P(sp('web','sky',130,130,lambda s:s.web(4,4,118))); P(sp('polas','sky',150,130,lambda s:s.nodwall(75,58,1.6))); P(sp('mini','sky',300,260,lambda s:(s.clip([(0,118),(300,118),(300,260),(0,260)]),swinghero(s,.27),s.unclip()))); P(sp('pizza','sky',120,80,lambda s:(s.box([(10,70),(90,70),(96,52),(6,52)],s.cream,s.w0),s.box([(10,52),(26,14),(108,22),(90,52)],s.cream,s.w0),s.shp([(24,51),(38,34),(62,34),(74,51)],s.acc,s.w0*.8),[s.ell(x,44,3,2.6,s.acc2,.7,n=7) for x in(42,54,62)])))
    P(sp('case','fl',110,90,lambda s:s.briefcase(55,78,1.7))); P(sp('lasers','fl',170,110,lambda s:s.lasers([((6,10),(164,60)),((6,80),(164,20)),((6,100),(164,92))]))); P(sp('map','fl',120,110,lambda s:s.nodwall(60,54,1.7)))
    P(sp('bow','fl',90,60,lambda s:(s.shp([(45,30),(16,12),(10,30),(16,50)],'#a3344b',s.w0),s.shp([(45,30),(74,12),(80,30),(74,50)],'#a3344b',s.w0),s.ell(45,30,7,9,'#7c2338',s.w0))))
    for t in('vice','sky','fl'): P(sp('ro_'+t,t,200,380,lambda s:stand(s,92,366,.135,kind='day',face='Smile')))
