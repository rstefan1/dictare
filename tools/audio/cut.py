"""Effects cut from real recordings. Usage: python tools/audio/cut.py <dir with the recordings, named <freesound id>.mp3> [name ...]
The recordings and their licences are listed in assets/audio/CREDITS.md."""
import sys, subprocess, numpy as np
from pathlib import Path
DIR=Path(sys.argv[1]); want=sys.argv[2:]; sys.argv=['make.py','none']
src=(Path(__file__).parent/'make.py').read_text().split("want=sys.argv")[0]; exec(src)            # the same filters, rooms and way of saving
M.clear()
def rec(i,a,b,rate=1.,cut=60):
    """Seconds a to b of a recording, in mono; rate below 1 makes it slower and lower."""
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(DIR/f'{i}.mp3'),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout; x=np.frombuffer(raw,'<f4').astype(float); x=hp(x,cut)[int(a*SR):int(b*SR)]
    if rate!=1: n=int(len(x)/rate); x=np.interp(np.arange(n)*rate,np.arange(len(x)),x)
    return x/(np.abs(x).max()+1e-9)
def edge(x,a=.004,b=.05):
    x=x.copy(); n,m=int(a*SR),int(b*SR); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m)**1.5; return x
def lay(d,*parts):
    o=np.zeros(int(d*SR))
    for at,g,x in parts: i=int(at*SR); x=x[:len(o)-i]; o[i:i+len(x)]+=x*g
    return o
def level(x,amount=.6):
    """Bring the quiet parts closer to the loud ones."""
    e=np.sqrt(lp(x**2,6).clip(1e-9)); return x/(e/e.max()+.05)**amount
def firm(x,g=4):
    """Round off the first tap, so that what follows it can be heard."""
    return np.tanh(x*g)/np.tanh(g)
@make
def growl(): save('growl',room(edge(level(rec(479633,36.0,38.2,.86,70),.5),.18,.5),.14),.85,'80k')
@make
def dog():
    a=rec(418108,0,1.85,.88,70); b=rec(418108,0,1.2,.92,70); s=rec(479633,44.0,45.4,.86,70)
    save('dog',hall(lay(6.0,(0,1,edge(a)),(2.05,.5,edge(s,.1,.3)),(3.05,.95,edge(b)),(4.25,.8,edge(a[:int(.62*SR)],.004,.15))),1.3,.14,2600),.95,'96k')
@make
def chain(): save('chain',room(edge(firm(rec(763084,.0,1.6,1,200),2.5),.01,.3),.12),.55,'80k')
@make
def chalk():
    for i,(f,a,b) in enumerate(((377837,.09,.36),(377838,.03,.26),(377841,.06,.30),(377839,.36,.62),(377844,.13,.36))): save(f'chalk{i+1}',room(edge(lp(firm(rec(f,a,b,1,150),(8,5,5,6,1.6)[i]),(7000,7000,7000,7000,4200)[i]),.002,.07),.10),(.8,.7,.7,.75,.55)[i],'80k')
@make
def squeal(): save('squeal',room(edge(rec(332290,1.16,1.78,1,300),.01,.18),.14),.5,'80k')
@make
def elevator():
    """A lift of a block of flats: it starts, passes three floors, stops at 8.05 s."""
    ride=rec(846899,.45,12.2,1,35); a=ride[:int(4.6*SR)]; b=ride[int(6.84*SR):]; n=int(.6*SR); u=np.linspace(0,np.pi/2,n)      # the middle of the ride is left out
    x=np.r_[a[:-n],a[-n:]*np.cos(u)+b[:n]*np.sin(u),b[n:]]; x=level(x,.7); x/=np.abs(x).max(); tick=edge(rec(841263,46.02,46.35,1,60),.01,.2); x=x[:int(9.4*SR)]; y=lay(len(x)/SR,*[(at-.08,g,tick) for at,g in((2.2,.5),(3.9,.42),(5.6,.5),(7.3,.42))]); print('stop at',round(np.abs(x[int(6*SR):]).argmax()/SR+6,2)); save('elevator',hall(lp(edge(firm((x+y)/np.abs(x+y).max(),3.5),.25,.5),3200),1.6,.18,1500),.9)
@make
def lift(): save('lift',room(edge(firm(rec(616840,.12,1.3,1,150)),.01,.3),.18),.75,'80k')
@make
def knob(): save('knob',room(edge(firm(rec(629301,.33,.95,.92,120),2.5),.01,.2),.12),.7,'80k')
@make
def switch(): save('switch',room(edge(firm(rec(163500,.34,.62,.95,120),2),.006,.1),.16),.75,'80k')
@make
def knock(): save('knock',hall(edge(rec(119833,.33,1.35,.94,45),.004,.2),1.1,.16,2200),.97,'96k')
@make
def key(): save('key',room(edge(firm(rec(776567,8.68,9.95,1,150),3),.01,.2),.14),.8,'80k')
@make
def stamp(): save('stamp',room(edge(firm(rec(514486,3.05,3.62,.9,45),3),.004,.12),.16),.95,'80k')
@make
def claps(): save('claps',hall(edge(rec(484513,1.0,5.2,1,90),.05,.45),.9,.14,3600),.8)
@make
def rain():
    d=14; x=np.vstack([rec(380651,8,8+d+1,1,120),rec(380651,26,26+d+1,1,120)]); r=np.linspace(0,1,SR); x[:,:SR]*=np.sqrt(r); x[:,-SR:]*=np.sqrt(1-r); save('rain',firm(wrap(x,d)/np.abs(x).max(),3),.36)
@make
def nib():
    for i,(a,b) in enumerate(((3.62,3.80),(3.86,4.10),(4.68,4.90),(6.84,7.06))): save(f'nib{i+1}',room(edge(lp(firm(rec(843922,a,b,1,350),2.5),8000),.008,.08),.10),.34,'64k'),
@make
def slice(): save('slice',room(edge(firm(rec(835792,6.76,8.35,1,120),2),.03,.35),.12),.55,'80k')
for w in want or list(M): M[w]()
