"""Music and effects made from nothing but numbers. Usage: python tools/audio/make.py [name ...]
Loops hold a whole number of seconds after a 0.1 s lead-in, followed by a copy of their start."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; OUT='assets/audio/'; rng=np.random.default_rng(1985)
t_=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x,axis=-1)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=-1)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=-1)
def noise(d): return rng.standard_normal(int(d*SR))
def slow(d,f,lo=0,hi=1):
    n=int(d*SR); m=max(4,int(d*f)); p=rng.random(m); p=np.r_[p,p[:3]]; x=np.arange(n)/n*m; i=x.astype(int); u=x-i; u=u*u*(3-2*u); return lo+(hi-lo)*(p[i]*(1-u)+p[i+1]*u)
def hall(x,d=2.6,wet=.35,dark=3200):
    x=np.atleast_2d(x); x=np.vstack([x[0],x[-1]]); n=int(d*SR); e=np.exp(-np.arange(n)/SR*6.0/d); out=[]
    for c in x: ir=lp(rng.standard_normal(n),dark)*e; ir/=np.sqrt((ir**2).sum()); out.append(np.r_[c,np.zeros(n)]*(1-wet)+fftconvolve(c,ir)[:len(c)+n]*wet if False else (1-wet)*np.r_[c,np.zeros(n)]+wet*np.r_[fftconvolve(c,ir),np.zeros(1)][:len(c)+n])
    return np.array(out)
def wrap(x,d):
    """Fold the tail back onto the beginning, so that the end meets the start."""
    x=np.atleast_2d(x); n=int(d*SR); o=x[:,:n].copy(); r=x[:,n:]
    while r.shape[1]: m=min(n,r.shape[1]); o[:,:m]+=r[:,:m]; r=r[:,m:]
    a=int(.1*SR); return np.hstack([o[:,-a:],o,o[:,:int(.4*SR)]])
SMALL={'drone':.55,'pulse':1.1,'hit':2.2,'theme_low':.9,'watch':3}
def save(name,x,peak=.8,rate='96k'):
    """Low sounds also get their own overtones, because the speakers of a laptop cannot play the lowest notes."""
    x=np.atleast_2d(x)
    if name in SMALL: x=x/(np.abs(x).max()+1e-9); x=x+SMALL[name]*bp(np.tanh(x*5),170,1000)
    x=x/(np.abs(x).max()+1e-9)*peak; raw=(np.vstack([x[0],x[-1]]).T*32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a',rate,OUT+name+'.mp3'],input=raw,check=True)
    rms=np.sqrt((x**2).mean()); print(f'{name:12s} {x.shape[1]/SR:6.2f}s  peak {np.abs(x).max():.2f}  rms {20*np.log10(rms+1e-9):6.1f} dB')
def bowed(f,d,vib=.004,bright=900,att=2.,rel=2.):
    """A string section on one note: several players, never quite together."""
    t=t_(d); o=np.zeros((2,len(t)))
    for v in range(5):
        dt=2**(rng.normal(0,5)/1200); ph=2*np.pi*np.cumsum(f*dt*(1+vib*np.sin(2*np.pi*(4.6+rng.random())*t+rng.random()*6)*np.clip(t/2,0,1)))/SR
        s=sum(np.sin(k*ph+rng.random()*6)/k*np.exp(-f*k/(bright*2.2)) for k in range(1,14)); g=rng.random(); o[0]+=s*g**.5; o[1]+=s*(1-g)**.5
    o+=bp(noise(d),f*2,min(9000,f*7))*.05; env=np.clip(t/att,0,1)**1.5*np.clip((d-t)/rel,0,1); return o*env
def piano(f,d,vel=1,dull=0,off=0):
    t=t_(d); f=f*2**(off/1200); o=0
    for k in range(1,11):
        fk=f*k*np.sqrt(1+.0004*k*k); 
        if fk>9000: break
        o=o+np.sin(2*np.pi*fk*t+k)*np.exp(-t*(1.1+.55*k*(1+dull)))/k**(1.5+dull)
        o=o+.5*np.sin(2*np.pi*fk*1.0011*t)*np.exp(-t*(.9+.5*k))/k**(1.7+dull)
    o=o*np.clip(t/.006,0,1)+lp(noise(d),500)*np.exp(-t*60)*.25; return o*vel
def place(buf,x,at,g=1,pan=.5):
    x=np.atleast_2d(x); x=np.vstack([x[0],x[-1]]); i=int(at*SR); n=min(x.shape[1],buf.shape[1]-i); buf[0,i:i+n]+=x[0,:n]*g*np.cos(pan*np.pi/2)*1.4; buf[1,i:i+n]+=x[1,:n]*g*np.sin(pan*np.pi/2)*1.4
D1=36.708; n_=lambda s:D1*2**(s/12)     # semitones above low D
M={}
def make(f): M[f.__name__]=f; return f
@make
def drone():
    d=24; b=np.zeros((2,int((d+4)*SR)))
    for at,s,l in((0,0,10),(7,0,11),(15,-2,10),(0,12,14),(12,10,13),(4,7,12),(16,5,9)): place(b,bowed(n_(s+12),l,.002,240,3.5,3.5),at,.6 if s else 1,rng.uniform(.3,.7))
    t=t_(d+4); b+=np.sin(2*np.pi*D1*t)*(.5+.3*np.sin(2*np.pi*t/12))*.8; b+=lp(noise(d+4),130)*slow(d+4,.4)*2.0
    save('drone',wrap(hall(b,3,.35,900),d),.8)
@make
def strings():
    d=24; b=np.zeros((2,int((d+4)*SR)))
    for at,s,l,g in((0,36,9,.7),(5,37,9,.8),(11,36,8,.7),(15,42,9,.55),(18,37,8,.8),(8,49,7,.28),(19,48,6,.25)):
        x=bowed(n_(s),l,.006,1500,3.4,2.4); tr=1-.45*(.5+.5*np.sin(2*np.pi*(9.5+rng.random())*t_(l)))*np.clip(t_(l)/3,0,1); place(b,x*tr,at,g,rng.uniform(.2,.8))
    save('strings',wrap(hall(b,3.2,.45,4200),d),.62)
@make
def pulse():
    d=5; b=np.zeros(int((d+1)*SR))
    for k in range(6):
        for dt,g,f in((0,1,52),(.27,.62,62)):
            t=t_(.34); x=np.sin(2*np.pi*(f*t+18*(1-np.exp(-t*26))/26*3))*np.exp(-t*15)*np.clip(t/.004,0,1); i=int((k*d/6+dt)*SR); b[i:i+len(x)]+=x*g
    save('pulse',wrap(hall(lp(b,240),.7,.16,400),d),.85,'64k')
TUNE=[(0,31),(.75,34),(1.5,36),(3,34),(3.75,31),(4.5,29),(6,31),(7.5,27),(8.25,29),(9,31),(10.5,26),(12,24)]
@make
def theme():
    b=np.zeros((2,int(20*SR)))
    for at,s in TUNE: place(b,piano(n_(s),4,.9+.2*rng.random(),.2),at+rng.normal(0,.012),.8,.45)
    for at,s in((0,12),(3,8),(6,3),(9,10),(12,12)): place(b,piano(n_(s),6,.6,.6),at,.7,.55); place(b,piano(n_(s+7),6,.4,.6),at+.38,.6,.6); place(b,bowed(n_(s+12),4,.004,500,1.4,1.6),at,.10)
    save('theme',hall(b[:,:int(17*SR)],2.2,.25,3000),.7)
@make
def theme_low():
    b=np.zeros((2,int(26*SR)))
    for i,(at,s) in enumerate(TUNE):
        if i in(4,8): continue
        place(b,piano(n_(s-12),5,.8,.9,rng.normal(-14,16)),at*1.55+(.25 if i in(5,9) else 0),.9,.5)
    place(b,bowed(n_(0+12),22,.002,220,6,6),1,.4); save('theme_low',hall(b,3.4,.4,1500),.7)
@make
def watch():
    t=t_(3.2); x=np.sin(2*np.pi*(49*t-1.2*t*t))*np.exp(-t*1.5)*np.clip(t/.012,0,1)+.5*np.sin(2*np.pi*73.4*t)*np.exp(-t*2.2)*np.clip(t/.01,0,1); y=np.zeros_like(t)
    for f,g in((233,.10),(247,.09),(622,.03)): y+=np.sin(2*np.pi*f*t+f)*np.exp(-t*2.1)*g
    save('watch',hall(x+y,2.6,.35,1400),.85)
@make
def hit():
    t=t_(3.5); x=np.sin(2*np.pi*(38*t+30*(1-np.exp(-t*22))/22))*np.exp(-t*2)+lp(noise(3.5),700)*np.exp(-t*11)*1.4; save('hit',hall(x,3.4,.4,900),.92)
@make
def riser():
    d=5.5; t=t_(d); b=np.zeros((2,len(t)))
    for v in range(12):
        f0=n_(24+v*1.1); f=f0*2**(np.clip(t/d,0,1)**1.7*rng.uniform(.6,1.1)); ph=2*np.pi*np.cumsum(f)/SR; s=sum(np.sin(k*ph)/k**1.2 for k in range(1,8)); p=rng.random(); b[0]+=s*p; b[1]+=s*(1-p)
    b*=(t/d)**2.4*(1-.35*(.5+.5*np.sin(2*np.pi*11*t))); b*=np.clip((d-t)/.35,0,1)**.7; b=hp(b,70); save('riser',np.stack([hall(b[0],1.4,.3,2600)[0],hall(b[1],1.4,.3,2600)[1]]),.6)
def friction(d,lo,hi,rough):
    t=t_(d); e=np.clip(t/.012,0,1)*np.clip((d-t)/.05,0,1); g=np.abs(lp(noise(d),rough)); g/=g.max(); return bp(noise(d),lo,hi)*(.35+g)*e
def room(x,g=.12): return hall(np.r_[x,np.zeros(int(.05*SR))],.5,g,5000)
@make
def chalk():
    for i in range(5):
        d=rng.uniform(.17,.30); t=t_(d); x=friction(d,1700,6500,95)+.5*friction(d,500,1300,60)
        x[:int(.012*SR)]+=bp(noise(.012),900,4000)*2.2*np.exp(-t_(.012)*300)           # the tap when chalk meets wall
        save(f'chalk{i+1}',room(x),.62,'64k')
@make
def squeal():
    d=.42; t=t_(d); f=2350-500*t/d+60*np.sin(2*np.pi*31*t); am=np.clip(np.sin(2*np.pi*np.cumsum(75+30*np.sin(9*t))/SR),0,1)**.6
    x=(np.sin(2*np.pi*np.cumsum(f)/SR)+.4*np.sin(2*np.pi*np.cumsum(f*2.02)/SR))*am*np.clip(t/.02,0,1)*np.clip((d-t)/.08,0,1)+friction(d,2000,7000,120)*.5; save('squeal',room(x,.25),.55,'64k')
@make
def nib():
    for i in range(4):
        d=rng.uniform(.10,.20); save(f'nib{i+1}',room(friction(d,2600,9000,70),.10),.34,'64k')
@make
def rain():
    d=14; n=d+1; x=np.vstack([hp(lp(noise(n),5200),700)*slow(n,.5,.6,1) for _ in range(2)])*.12; b=np.pad(x,((0,0),(0,SR)))
    for _ in range(260):
        q=.05; t=t_(q); f=rng.uniform(700,3600); place(b,np.sin(2*np.pi*f*t*(1+2*t))*np.exp(-t*rng.uniform(90,200)),rng.uniform(0,d),rng.uniform(.02,.15),rng.random())
    save('rain',wrap(b[:,:int(d*SR)],d),.5)
@make
def growl():
    d=2.4; t=t_(d); f=62+9*np.sin(2*np.pi*.7*t)+5*slow(d,6); ph=np.cumsum(f)/SR; p=np.clip(np.sin(2*np.pi*ph),0,1)**3; x=bp(noise(d)*p,120,900)*2+bp(p-p.mean(),60,420); x*=np.clip(t/.3,0,1)*np.clip((d-t)/.6,0,1)*slow(d,5,.6,1); save('growl',room(x,.2),.7,'64k')
@make
def chain():
    d=1.3; b=np.zeros((1,int(d*SR)))
    for _ in range(26):
        q=.16; t=t_(q); x=sum(np.sin(2*np.pi*f*t)*np.exp(-t*rng.uniform(40,90)) for f in rng.uniform(1900,7600,5)); i=int(rng.beta(1.6,2.4)*(d-q)*SR); b[0,i:i+len(x)]+=x*rng.uniform(.2,1)
    save('chain',room(b[0],.2),.4,'64k')
@make
def stamp():
    t=t_(.5); x=np.sin(2*np.pi*(70*t))*np.exp(-t*26)+lp(noise(.5),1800)*np.exp(-t*60)*1.2; save('stamp',room(x,.25),.9,'64k')
@make
def lift():
    x=np.zeros(int(1.6*SR))
    for at,g in((0,1),(.055,.6),(.5,.5),(.56,.25)):
        t=t_(.09); i=int(at*SR); x[i:i+len(t)]+=(bp(noise(.09),700,4200)*np.exp(-t*90)+np.sin(2*np.pi*410*t)*np.exp(-t*70)*.6)*g
    save('lift',hall(bp(x,250,3400),1.2,.4,1600),.6,'64k')
@make
def knock():
    x=np.zeros(int(2.2*SR))
    for at,g in((.02,1),(.58,.92),(1.16,1.08)):
        t=t_(.32); y=(np.sin(2*np.pi*98*t)*np.exp(-t*24)+.7*np.sin(2*np.pi*171*t)*np.exp(-t*34)+.35*np.sin(2*np.pi*330*t)*np.exp(-t*60)+bp(noise(.32),250,1500)*np.exp(-t*85)*1.1)*g; i=int(at*SR); x[i:i+len(t)]+=y
    save('knock',hall(x,1.1,.22,2200),.95)
@make
def elevator():
    """The lift of a block of flats, heard through a wall: relay, motor, the clack of each floor, stop."""
    d=9; t=t_(d); run=np.clip((t-.5)/.5,0,1)*np.clip((8-t)/.35,0,1); f=49*(.7+.3*np.clip((t-.5)/.9,0,1)); ph=2*np.pi*np.cumsum(f)/SR
    x=(np.sin(ph)+.5*np.sin(2*ph+1)+.3*np.sin(4*ph)+.14*np.sin(9*ph))*run*.35+lp(noise(d),260)*run*.9+bp(noise(d),300,900)*run*slow(d,7)*.12
    for at,g in((.35,1),(2.2,.45),(3.9,.45),(5.6,.45),(7.3,.45),(8.05,1.2)):
        q=t_(.16); i=int(at*SR); x[i:i+len(q)]+=(bp(noise(.16),300,2600)*np.exp(-q*70)*1.6+np.sin(2*np.pi*130*q)*np.exp(-q*38))*g
    save('elevator',hall(lp(x,1500),1.6,.3,1100),.8)
@make
def key():
    x=np.zeros(int(1.1*SR))
    for at,f,g in((0,2900,.4),(.07,2300,.35),(.34,900,1),(.41,1500,.5),(.74,2600,.3)):
        t=t_(.12); i=int(at*SR); x[i:i+len(t)]+=(bp(noise(.12),f*.5,min(9000,f*2.2))*np.exp(-t*75)+np.sin(2*np.pi*f*t)*np.exp(-t*60)*.4)*g
    save('key',room(x,.22),.6,'64k')
@make
def slice():
    d=.9; x=np.concatenate([friction(d/3,500,3600,48)*np.hanning(int(d/3*SR))*g for g in(.8,1,.7)]); q=t_(.12); save('slice',room(np.r_[x,(np.sin(2*np.pi*150*q)*np.exp(-q*40))*2],.12),.5,'64k')
@make
def claps():
    """A classroom that claps, and stops."""
    d=4.2; b=np.zeros((2,int(d*SR)))
    for who in range(30):
        at=rng.uniform(0,.5); gap=rng.uniform(.19,.27); f=rng.uniform(900,2100); pan=rng.random(); g=rng.uniform(.3,1)
        while at<d-.6:
            q=t_(.05); place(b,bp(noise(.05),f*.6,f*2)*np.exp(-q*rng.uniform(90,150)),at,g,pan); at+=gap*rng.uniform(.93,1.07)
    save('claps',hall(b,.9,.22,3600),.75)
want=sys.argv[1:] or list(M)
for w in want: M[w]()
