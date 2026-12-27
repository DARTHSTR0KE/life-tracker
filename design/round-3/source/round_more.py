import sys; sys.argv=['x']
from wnow import *
R2=dict(date=(230,275,240),movie=(225,285,215),apart=(225,285,235),movie_1=(225,285,215),wedding_1=(225,290,250),wedding_2=(225,290,250),wedding_3=(225,290,250),walk=(215,285,240),show=(225,300,230),show_2=(225,300,230),comic=(225,280,230),comic_2=(225,280,230),flight_2=(228,275,235),train_2=(222,278,235),bus_2=(215,290,290),car_2=(200,318,260),ferry_2=(222,270,235),bike_2=(245,300,260))
out='/home/claude/r3/repo/art/round'
for th in W3:
    for n,(x,y,z) in R2.items():
        for tm in(('night',) if n in('show','show_2') else ('day','night')):
            a=np.ascontiguousarray(face(th,tm,n,t=STILL.get(n,.12),cx=CX.get(n,196)).arr()[...,:3].astype(np.uint8)); k=a.shape[0]/450; x0,y0=int((x-z/2)*k),int((y-z/2)*k); c=a[max(0,y0):y0+int(z*k),max(0,x0):x0+int(z*k)]; cv2.imwrite(f'{out}/{W3[th]}-{n}-{tm}.webp',cv2.resize(c,(176,176),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
X=[]
for th,tm in(('vice','day'),('sky','night'),('fl','day')):
    r=[]
    for n in R2:
        a=cv2.imread(f'{out}/{W3[th]}-{n}-{"night" if n[:4]=="show" else tm}.webp'); m=np.zeros((176,176),np.uint8); cv2.circle(m,(88,88),87,255,-1,16); r.append(cv2.resize((a*(m[...,None]/255.)).astype(np.uint8),(110,110)))
    X.append(np.hstack(r))
cv2.imwrite('/tmp/rm.jpg',np.vstack(X),[1,90])
