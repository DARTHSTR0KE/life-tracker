# colour hand-drawn (public domain, CC0) people: split each drawing into areas between the ink lines
import json,subprocess,os,pickle,numpy as np,cv2,re
from scipy import ndimage as nd
PARTS=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/lib/parts.json')); os.makedirs(os.path.dirname(os.path.abspath(__file__))+'/seg',exist_ok=True)
SC=.62
def raster(key,vb,sc=SC):
    s=PARTS[key]
    if s.startswith('<svg'): s=re.sub(r'^<svg[^>]*>|</svg>$','',s)
    w,h=int(vb[2]*sc),int(vb[3]*sc)
    def rend(a):
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}">{a}</svg>'
        return cv2.imdecode(np.frombuffer(subprocess.run(['rsvg-convert','-f','png'],input=svg.encode(),stdout=subprocess.PIPE).stdout,np.uint8),cv2.IMREAD_UNCHANGED)
    im=rend(s) # BGRA premult-free
    a=im[...,3].astype(np.float32)/255; ink=im[...,0].astype(np.float32)/255*a; ink[(im[...,2]>128)]*=0
    white=np.clip(a,0,1)
    return ink,white
VB={'bust':(-160,360,1500,960),'standing':(-620,420,1800,3100),'sitting':(-1200,420,3100,2300),'hair':(-260,-330,1500,1300),'face':(-40,-40,420,420),'accessories':(-40,-40,520,320),'facialHair':(-60,-60,520,420),'doodle':(0,0,1024,768)}
def seg(key,r=6,thick=8,minA=150):
    fn=os.path.dirname(os.path.abspath(__file__))+'/seg/'+key.replace('/','_')+f'_{r}_{thick}.pkl'
    if os.path.exists(fn): return pickle.load(open(fn,'rb'))
    vb=VB[key.split('/')[0]]; sc=SC if key[:6]!='doodle' else 1.0
    ink,wh=raster(key,vb,sc); K=ink>.45; inside=(wh>.4)
    if key[:6]=='doodle': # no white fill in these: close the outline and fill it
        inside=nd.binary_fill_holes(nd.binary_closing(np.pad(K,20),iterations=9))[20:-20,20:-20]
    free=inside&~K; d=cv2.distanceTransform(free.astype(np.uint8),cv2.DIST_L2,5)
    lab,n=nd.label(d>r); sizes=nd.sum(np.ones_like(lab),lab,range(1,n+1))
    for i,s in enumerate(sizes):
        if s<minA: lab[lab==i+1]=0
    lab2,n2=nd.label((d>2.2)&(cv2.dilate((lab>0).astype(np.uint8),np.ones((3,3)),iterations=r+3)==0)); s2=nd.sum(np.ones_like(lab2),lab2,range(1,n2+1)); m=lab.max()
    for i,s in enumerate(s2):
        if s>90: m+=1; lab[lab2==i+1]=m
    idx=nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True); full=lab[idx[0],idx[1]]*inside
    # thick ink = filled areas, thin ink = lines
    dk=cv2.distanceTransform(K.astype(np.uint8),cv2.DIST_L2,5); core=dk>thick; th=cv2.dilate(core.astype(np.uint8),cv2.getStructuringElement(2,(2*thick+5,2*thick+5)))>0; th&=K; tl,tn=nd.label(th)
    u=np.unique(full); re_={v:i for i,v in enumerate(u)}; full=np.vectorize(re_.get)(full).astype(np.int32)
    out=dict(ink=ink,inside=np.where(inside,np.maximum(wh,.0),0).astype(np.float32),lab=full,tl=tl.astype(np.int32),vb=vb,sc=sc)
    pickle.dump(out,open(fn,'wb')); return out
def sheet(keys,fn,cols=4,cell=(480,520),crop=True):
    import colorsys; R=[]
    for k in keys:
        s=seg(k); L=s['lab']; T=s['tl']; im=np.full(L.shape+(3,),238,np.uint8)
        for i in range(1,L.max()+1): c=colorsys.hls_to_rgb((i*.381)%1,.78,.75); im[L==i]=[int(255*x) for x in c]
        for i in range(1,T.max()+1): c=colorsys.hls_to_rgb((i*.27+.1)%1,.38,.6); im[T==i]=[int(255*x) for x in c]
        thin=(s['ink']>.45)&(T==0); im[thin]=(40,20,30)
        ys,xs=np.where((L>0)|(s['ink']>.4)); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max(); f=min((cell[0]-10)/(x1-x0+1),(cell[1]-40)/(y1-y0+1)); im=cv2.resize(im[y0:y1+1,x0:x1+1],None,fx=f,fy=f,interpolation=3)
        def put(M,pre,col):
            for i in range(1,M.max()+1):
                m=M==i
                if m.sum()<60: continue
                dd=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5); yy,xx=np.unravel_index(dd.argmax(),dd.shape); cv2.putText(im,f'{pre}{i}',(int((xx-x0)*f)-9,int((yy-y0)*f)+6),0,.5,col,1,cv2.LINE_AA)
        put(L,'',(0,0,0)); put(T,'k',(255,255,255))
        c=np.full((cell[1],cell[0],3),255,np.uint8); c[34:34+im.shape[0],4:4+im.shape[1]]=im; cv2.putText(c,k,(6,22),0,.65,(0,0,0),1,cv2.LINE_AA); R.append(c)
    while len(R)%cols: R.append(np.full((cell[1],cell[0],3),255,np.uint8))
    cv2.imwrite(fn,np.vstack([np.hstack(R[i:i+cols]) for i in range(0,len(R),cols)]))
if __name__=='__main__':
    sheet(['bust/'+k for k in('Geek','Device','Explaining','Coffee','Gaming','Shirt','Hoodie','ShirtCoat','ButtonShirt','Dress','StripedShirt','PointingUp')],'l1.png',4,(400,330))
    sheet(['standing/'+k for k in('WalkingWB','EasingWB','BlazerPantsWB','RestingWB','PointingFingerWB','RoboDanceWB','CrossedArmsWB','ShirtPantsWB')],'l2.png',4,(400,760))
    sheet(['sitting/'+k for k in('MediumWB','CrossedLegs','Bike','HandsBackWB','OneLegUpWB','ClosedLegWB')],'l3.png',3,(520,470))
    sheet(['hair/'+k for k in('ShortWavy','ShortMessy','ShortVolumed','Pomp','GrayShort','Long','LongBangs','Buns','BangsFilled','MediumStraight','Beanie','HatHip')],'l4.png',6,(260,330))
