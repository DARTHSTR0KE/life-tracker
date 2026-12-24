# the sun and the moon that travel along the day line on the laptop
from sprites import *
def disc(s): s.ell(40,40,15.5,15.5,fill={'vice':'#ffc23f','sky':'#ffcf3a','fl':'#e9b44c'}[s.th],w=2.4)
def rays(s):
    for i in range(12): a=i*math.pi/6; r=1 if i%2 else 1.10; s.ln([(40+math.cos(a)*21,40+math.sin(a)*21),(40+math.cos(a)*27.5*r,40+math.sin(a)*27.5*r)],3.0,{'vice':'#ff8a3c','sky':'#e8a01c','fl':'#c98a2b'}[s.th])
def moon(s):
    P=[(40+16*math.cos(a/12),40+16*math.sin(a/12)) for a in range(76)]; s.ell(40,40,16,16,fill='#fff1cf',w=2.4); [s.ell(40+x,40+y,r,r*.92,fill='#e6cfa6',w=0,line=False,n=9) for x,y,r in((5,-4,3.6),(-6,5,2.7),(-2,-8,1.9),(7,7,1.7))]
for t in('vice','sky','fl'):
    print(sp('disc_'+t,t,80,80,disc,S=4,tm='day',crop=False),sp('rays_'+t,t,80,80,rays,S=4,tm='day',crop=False),sp('moon_'+t,t,80,80,moon,S=4,tm='day',crop=False))
