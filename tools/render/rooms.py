"""Interiors. Usage: run.sh rooms.py <evening|alone|dawn|class> <scale%> <samples> <out.png>"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
A=sys.argv[sys.argv.index('--')+1:]; WHERE,SCALE,SPP,OUT=A[0],int(A[1]),int(A[2]),A[3]; rad=math.radians
layer('room')
wallm=mat('wall',(.24,.225,.20),.95,.3,3,0,.22); floorm=mat('floor',(.10,.075,.055),.6,.3,6,0,.4); cloth=mat('oil',(.34,.33,.31),.5,.1,20,0,.1); enamel=mat('enamel',(.5,.5,.48),.35); page=mat('page',(.68,.66,.60),.9); redm=mat('redc',(.22,.002,.003),1,.2,20); green=mat('greenb',(.035,.045,.04),.8,.1,4,0,.3); desk=mat('desk',(.13,.085,.055),.55,.2,14,0,.35); white=mat('white',(.5,.49,.46),.8)
def cyl(x,y,z,r,h,m,r2=None,seg=32):
    b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h); me=bpy.data.meshes.new('c'); b.to_mesh(me); b.free()
    for f in me.polygons: f.use_smooth=len(f.vertices)==4
    o=obj('c',me,m); o.location=(x,y,z); return o
def table(x,y,sx,sy,h,m,top=.04):
    box(x,y,h-top/2,sx,sy,top,m,.006)
    for a in(-1,1):
        for b in(-1,1): box(x+a*(sx/2-.05),y+b*(sy/2-.05),(h-top)/2,.05,.05,h-top,m,.005)
def chair(x,y,m,back=.86):
    box(x,y,.45,.4,.38,.035,m,.008)
    for a in(-.17,.17): box(x+a,y-.17,back/2,.035,.035,back,m,.004); box(x+a,y+.16,.22,.035,.035,.44,m,.004)
    for z in(.62,.78): box(x,y-.175,z,.36,.02,.07,m,.005)
def pane(x,y,z,w,h,m,back):
    box(x,y+.02,z,w,.02,h,back)
    for a in(-w/2,0,w/2): box(x+a,y-.02,z,.055,.07,h+.05,m,.006)
    for b in(-h/2,h/2): box(x,y-.02,z+b,w+.05,.07,.055,m,.006)
if WHERE!='class':
    night=WHERE in ('evening','alone')      # alone: before Mother comes home
    box(0,2.6,1.35,6,.1,2.7,wallm); box(-3,.5,1.35,.1,6,2.7,wallm); box(0,.5,0,7,7,.04,floorm); box(0,.5,2.72,7,7,.06,wallm)
    box(2.62,2.6,1.35,1,.12,2.7,wallm); box(3,.2,1.35,.1,5,2.7,wallm)
    sky=mat('sky',(.02,.025,.035),1,emit=(.45,.55,.75),es=.05 if night else 1.6)
    pane(-.55,2.52,1.62,1.35,1.25,white,sky); box(-.55,2.4,.96,1.6,.3,.05,stone if 'stone' in globals() else white,.01)
    for s in(-1,1):       # curtains
        b=bmesh.new(); g=[[b.verts.new((-.55+s*(.62+.5*i/30),2.42+.03*math.sin(i*1.25),2.42-1.6*j/8)) for j in range(9)] for i in range(31)]
        for i in range(30):
            for j in range(8): b.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
        me=bpy.data.meshes.new('cu'); b.to_mesh(me); b.free(); obj('cu',me,cloth)
    # stove, pot, shelf, radio, calendar
    box(-2.4,2.15,.43,.62,.6,.86,enamel,.02); cyl(-2.4,2.1,.95,.15,.17,metal if 'metal' in globals() else dark); box(-2.4,1.84,.42,.46,.02,.4,dark,.01)
    box(1.08,2.42,1.45,.66,.24,.03,wood,.004); box(1.08,2.4,1.6,.46,.17,.27,wood,.015); box(.98,2.31,1.6,.22,.01,.19,cloth,.004); cyl(1.23,2.31,1.65,.035,.02,white).rotation_euler=(rad(90),0,0); cyl(1.23,2.31,1.55,.025,.02,white).rotation_euler=(rad(90),0,0)
    curve([(1.25,2.42,1.74),(1.32,2.42,2.0),(1.36,2.42,2.3)],.003,white)
    box(-1.7,2.44,1.95,.75,.22,.03,wood,.004)
    for i,x in enumerate((-1.95,-1.8,-1.62,-1.5)): cyl(x,2.42,2.03,.045+.01*(i%2),.13,white if i%2 else enamel)
    # door on the right, open on a dark hall
    box(2.05,2.53,1.05,.92,.06,2.1,dark); 
    for x in(1.56,2.54): box(x,2.5,1.06,.1,.12,2.16,white,.006)
    box(2.05,2.5,2.16,1.08,.12,.1,white,.006)
    table(.05,.95,1.35,.8,.76,desk); box(.05,.95,.775,1.42,.86,.012,cloth,.004); chair(.05,.12,desk)
    b_=person(31,1.55,1,hat='hair' ,m=2,boy=True,arms='desk',hunch=.14,sit=True) if night else person(31,1.55,1,hat='knit',m=2,boy=True,arms='down',hunch=.05,satchel=True)
    if night:
        place(b_,.05,.18,.0,1,-.28)
        for s in(-1,1): o=box(.05+s*.105,1.0,.792,.2,.28,.008,page,.002); o.rotation_euler=(0,s*.05,0)
        for i in range(9): box(.155,.90+i*.024,.80,.15,.0025,.0012,wallm)
        cyl(.52,1.08,.80,.06,.012,enamel); cyl(.52,1.08,.86,.014,.12,page)
        fl=mat('fl',(1,.8,.45),1,emit=(1,.78,.42),es=30); b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=12,v_segments=8,radius=1); bmesh.ops.scale(b,vec=(.008,.008,.024),verts=b.verts); me=bpy.data.meshes.new('f'); b.to_mesh(me); b.free(); o=obj('f',me,fl); o.location=(.52,1.08,.95)
        point(.52,1.08,1.0,30,.02,(1,.72,.38))
        mo=person(52,1.64,1.02,True,'scarf',1,('down','pocket'),.1,(-1,'net')); place(mo,1.95 if WHERE=='evening' else 40,1.75,-.55)
        world((.3,.38,.5),.035); area(-.55,2.4,1.7,1.2,1.1,5,(rad(90),0,0),(.6,.72,1)); expo=.55
    else:
        place(b_,.92,.30,-.5)
        mo=person(52,1.64,1.02,True,'scarf',1,('down','front'),.16,None); place(mo,1.42,-.05,.5)
        cyl(-.2,1.0,.83,.045,.09,enamel)
        world((.6,.66,.76),.12); area(-.55,2.35,1.65,1.3,1.2,150,(rad(100),0,0),(.86,.92,1)); area(-1.3,-.6,2.1,.8,1.2,46,(rad(70),0,rad(-78)),(.86,.92,1)); area(2.7,1.2,2.3,.7,1,38,(rad(66),0,rad(115)),(.86,.92,1)); expo=.7
    camera((-.35,-3.3,1.62),(.18,1.6,1.12),lens=30)
    fog(.02,(0,0,1.35),(8,9,2.9)); S.camera.data.dof.use_dof=True; S.camera.data.dof.focus_distance=3.8; S.camera.data.dof.aperture_fstop=4
else:
    box(0,8.6,1.7,9,.1,3.4,wallm); box(-4.3,3,.5,.1,13,1.0,wallm); box(-4.3,3,3.1,.1,13,.7,wallm); box(4.3,3,1.7,.1,13,3.4,wallm); box(0,3,0,9,13,.04,floorm); box(0,3,3.42,9,13,.06,wallm)
    sky=mat('sky',(.4,.45,.5),1,emit=(.72,.80,.92),es=1.5)
    for y in(-1.2,1.4,4.0,6.6): box(-4.42,y,1.88,.04,1.9,1.75,sky); box(-4.3,y+1.3,1.88,.1,.7,1.8,wallm); [box(-4.3,y+a,1.88,.07,.06,1.75,white,.005) for a in(-.93,0,.93)]; box(-4.3,y,2.35,.07,1.9,.05,white,.005)
    box(-.2,8.5,1.65,3.9,.06,1.35,green,.01); 
    for z in(.95,2.35): box(-.2,8.46,z,4.1,.08,.07,desk,.006)
    for x in(-2.2,1.8): box(x,8.46,1.65,.07,.08,1.45,desk,.006)
    # the official portrait: only a frame, with the glass full of light
    glass=mat('glass',(.6,.63,.66),.3,emit=(.8,.86,.95),es=.55); box(-.2,8.5,2.86,.5,.05,.62,desk,.01); box(-.2,8.465,2.86,.4,.01,.52,glass)
    for s in(-1,1): box(-.2+s*2.75,8.5,2.2,.55,.03,1.5,redm)
    box(2.2,7.4,.38,1.3,.65,.76,desk,.01); box(1.9,7.4,.79,.24,.32,.06,page,.004)
    te=person(61,1.66,1.02,True,'hair',4,('down','pocket'),.05); place(te,-1.15,7.75,.12)
    hats=['hair','braids','hair','braids','hair','hair','braids']; n=0
    for r in range(4):
        for c in range(3):
            x=-2.55+c*2.45; y=1.0+r*1.6
            box(x,y+.42,.73,1.25,.5,.035,desk,.005); box(x,y+.64,.45,1.2,.03,.5,desk,.004)
            for a in(-.58,.58): box(x+a,y+.42,.36,.04,.44,.72,desk,.004)
            box(x,y-.12,.44,1.2,.34,.035,desk,.005); box(x,y-.3,.72,1.2,.03,.24,desk,.006)
            for a in(-.58,.58): box(x+a,y-.22,.38,.04,.2,.76,desk,.004)
            for s in(-.3,.3):
                n+=1
                if (r,c,s)==(1,2,.3): continue           # an empty place
                h=hats[(n*3+r)%7]; o=person(70+n,1.52+.03*(n%3),1,h=='braids',h,(0,1,3)[n%3],'desk',.10+.05*(n%2),boy=True,sit=True,vox=1.25); place(o,x+s,y-.12,R.uniform(-.08,.08),1,-.31)
                box(x+s,y+.42,.752,.21,.29,.004,page).rotation_euler=(0,0,R.uniform(-.1,.1))
    # the man at the back, far too close to us
    m=person(21,1.84,1.05,hat='fedora',m=0,arms='pocket',hunch=.03,hem=.2); place(m,1.72,-1.35,.10)
    world((.6,.66,.76),.10)
    for y in(-1.2,1.4,4.0,6.6): area(-4.15,y,1.9,1.8,1.6,120,(0,rad(-90),0),(.88,.94,1))
    expo=.15; fog(.010,(0,3,1.7),(8.4,12.6,3.3)); camera((.62,-3.9,1.72),(.05,4.2,1.42),lens=27); S.camera.data.dof.use_dof=True; S.camera.data.dof.focus_distance=8; S.camera.data.dof.aperture_fstop=2.8
render(OUT,1920,1080,SPP,SCALE,exposure=expo); print('done')
