"""Figures cut out for walking scenes. Usage: run.sh figures.py <out dir> [set ...]"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
A=sys.argv[sys.argv.index('--')+1:]; OUT=A[0]; WANT=A[1:]
PX=200; W,H=400,440           # pixels per metre, cell
rad=math.radians
def gait(ph,A,K,B,E,lean=0,up=0):
    """One moment of a walk: hip, knee and foot for each leg, shoulder and elbow for each arm."""
    legs=[];arms=[]
    for off in(0,math.pi):
        p=ph+off; sw=max(0,math.sin(p-math.pi)); hip=A*math.cos(p)+lean*.3; knee=.09+K*sw+.16*max(0,math.sin(p))**2
        foot=.26*max(0,math.cos(p))**5-.62*max(0,math.sin(p-math.pi+.75))**2
        legs.append((hip,knee,foot)); arms.append((-B*math.cos(p),E+.25*max(0,-math.cos(p))))
    return legs,arms
def drop_for(legs,Hm):
    L=.235*Hm; return max(0,.0)+(.5*Hm-max(L*math.cos(h)+L*math.cos(h-k) for h,k,f in legs))-.085*Hm/1.7
def boy(**k): return person(31,1.55,1,hat='knit',m=2,boy=True,satchel=True,**{'hunch':.05,**k})
def pal(**k): return person(44,1.6,1.04,hat='flaps',m=1,boy=True,satchel=True,**{'hunch':.05,**k})
def man(**k): return person(21,1.82,1.03,hat='fedora',m=0,**{'hunch':.03,'hem':.2,**k})
def guard(**k): return person(27,1.74,1.12,hat='cap',m=3,**{'hunch':.08,'hem':.24,**k})
SETS={}
def walkset(name,make,n,A,K,B,E,lean=0,rz=-62,hgt=1.55,fix=None):
    def go(i):
        l,a=gait(2*math.pi*i/n,A,K,B,E,lean); 
        if fix: a=fix(a)
        o=make(legs=l,swing=a,drop=drop_for(l,hgt),bend=lean,sway=.35*A*math.cos(2*math.pi*i/n)); o.rotation_euler=(0,0,rad(rz)); return o
    SETS[name]=(n,go)
walkset('walk',boy,12,.42,.95,.38,.22)
walkset('run',boy,10,.72,1.5,.8,1.35,lean=.24)
walkset('pal',pal,12,.42,.95,.36,.22,hgt=1.6)
walkset('man',man,12,.40,.85,.28,.15,hgt=1.82)
walkset('guard',guard,12,.40,.85,.3,.15,hgt=1.74)
def still(name,make,rz,frames): SETS[name]=(len(frames),lambda i:(lambda o:(setattr(o,'rotation_euler',(0,0,rad(rz))),o)[1])(make(**frames[i])))
st=((.04,.05,0),(-.05,.05,0))
still('idle',boy,-62,[dict(legs=st,swing=((.03,.12),(-.02,.12)),drop=.0),dict(legs=st,swing=((.03,.13),(-.02,.13)),drop=.004,hunch=.06)])
still('write',boy,-14,[dict(legs=((.05,.06,0),(-.06,.05,0)),reach=(.30+dx,.36,1.30+dz),hunch=.04) for dx,dz in((0,0),(.03,.07),(.06,-.02),(.02,-.07))])
hid=((1.75,2.55,-.1),(1.45,2.5,-.35))
still('hide',boy,-150,[dict(legs=hid,swing=((.35,.75),(.42,.8)),drop=drop_for(hid,1.55),bend=b,hunch=.12) for b in(.62,.66)])
still('manstill',man,-25,[dict(arms='pocket')]); still('manaway',man,8,[dict(arms='pocket')])
still('palstill',pal,-40,[dict(legs=st,swing=((.03,.12),(-.02,.12)))])
layer('a')
camera((0,-14,1.35),(0,0,1.05),ortho=W/PX*1.0)
S.camera.data.sensor_fit='HORIZONTAL'
area(-3,2.5,4,1.4,1.4,210,(rad(-50),rad(-35),0),(.9,.95,1)); area(3.2,2.2,3.6,1.2,1.2,260,(rad(-50),rad(38),0),(.9,.95,1)); area(-1,-5,4,4,4,55,(rad(45),0,0),(.9,.95,1)); world((.5,.55,.6),.10)
for name,(n,go) in SETS.items():
    if WANT and name not in WANT: continue
    for i in range(n):
        for o in list(LAYERS['a'].objects): bpy.data.objects.remove(o)
        go(i); render(f'{OUT}/{name}_{i:02d}.png',W,H,16,clear=True,exposure=.3,bounces=2)
if not WANT or 'car' in WANT:
    for o in list(LAYERS['a'].objects): bpy.data.objects.remove(o)
    car(0,0,math.pi); S.camera.location=(0,-14,1.9); S.camera.rotation_euler=(Vector((0,0,.80))-S.camera.location).to_track_quat('-Z','Y').to_euler(); S.camera.data.ortho_scale=5.0
    render(f'{OUT}/car_00.png',1000,330,32,clear=True,exposure=.3)
print('done')
