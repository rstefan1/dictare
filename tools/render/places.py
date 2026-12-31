"""The places of the longer story. Usage: run.sh places.py <place> <scale%> <samples> <out.png>
class1, class1_hands, class3, class5, class5_two, class7, yard, yard_photo, bread, office, office_man, door, door_open,
door_father, living_night, living_a, living_b, living_top, meeting, meeting_hands, question, archive"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from inside import *
from bpy_extras.object_utils import world_to_camera_view as seen
import lib; C=lib.C
A=sys.argv[sys.argv.index('--')+1:]; WHERE,SCALE,SPP,OUT=A[0],int(A[1]),int(A[2]),A[3]
KIND=WHERE.split('_')[0]; VAR=WHERE.partition('_')[2]; expo=.4; MARKS=[]; W_,H_=1920,1080
shirt=mat('shirt',(.62,.61,.58),.9,.35,30,0,.08); wool.append(shirt); tie=mat('tie',(.40,.003,.006),.95,.5,30,.2,.35,emit=(1,.01,.01),es=.09); stone=mat('stone',(.22,.215,.205),.9,.5,6,0,.35)
tin=mat('tin',(.28,.28,.27),.35,.1,10,0,.2); night=mat('nightsky',(.02,.025,.035),1,emit=(.45,.55,.75),es=.05); day=mat('daysky',(.5,.55,.6),1,emit=(.86,.92,1),es=1.7)
def tied(o,Hm):
    """The back of a pioneer's scarf: a red triangle under the collar."""
    k=Hm/1.55; b=bmesh.new(); P=[(-.105,-.055,1.292),(-.05,-.095,1.298),(.05,-.095,1.298),(.105,-.055,1.292),(.012,-.148,1.13),(-.012,-.148,1.13)]
    v=[b.verts.new((x*k,(y-.012)*k,z*k)) for x,y,z in P]; b.faces.new(v[:4]+[v[4],v[5]]); me=bpy.data.meshes.new('tie'); b.to_mesh(me); b.free(); t=obj('tie',me,tie,o); s=t.modifiers.new('s','SOLIDIFY'); s.thickness=.014; return o
def raised(o,Hm,sleeve,lean=0,palm=None,up=0,big=1):
    """A right arm held up: sleeve, forearm, open hand. up: reach higher, big: a larger hand that reads from far away."""
    k=Hm/1.55; p=lambda x,y,z:Vector((x*k,y*k,z*k)); q=smooth_path([p(.13,.0,1.17),p(.185,.0,1.22+up*.2),p(.245+lean,.05,1.42+up*.6),p(.225+lean,.10,1.63+up)],5); n=len(q)
    b=bmesh.new(); m=int(n*.72); tube(b,q[:m],[(.062-.018*i/m)*k for i in range(m)]); finish(b,'sleeve',sleeve,o,.012,.012,3,Hm)
    b=bmesh.new(); tube(b,q[m-2:],[.031*k]*(n-m+2)); wrist=Vector((.222+lean,.105,1.63+up)); h=lambda x,z:p(*(wrist+Vector((x,.003,z))*big)); bmesh.ops.create_uvsphere(b,u_segments=14,v_segments=10,radius=1,matrix=Matrix.Translation(h(0,.06))@Matrix.Diagonal((.042*k*big,.02*k*big,.062*k*big,1)))
    fan=1+(big-1)*3
    for i in range(4): x=-.026+.017*i; s=(i-1.5)*fan; f=h(x,.105); tube(b,[f,h(x+s*.004,.14),h(x+s*.008,.171-.008*abs(i-1.5))],[.0105*k*big,.0095*k*big,.007*k*big],8)
    if big>1: tube(b,[h(-.03,.04),h(-.058,.075),h(-.072,.105)],[.012*k*big,.011*k*big,.008*k*big],8)
    finish(b,'palm',palm or skin,o,.0065); return o
def vote(o,Hm,sleeve,cuff,palm,seed=0,up=.17):
    """A right arm raised to vote: a full school sleeve with its folds, a white cuff, a flat hand with the fingers together."""
    r=random.Random(seed*7+1); k=Hm/1.55; p=lambda x,y,z:Vector((x*k,y*k,z*k)); lean=r.uniform(-.025,.035); up+=r.uniform(-.05,.015); out=r.uniform(.025,.075); turn=r.uniform(-.16,.12); roll=r.uniform(-.45,.35)
    top=Vector((.222+lean,.105,1.60+up)); E_=Vector((.222+lean+out,.045,1.37+up*.5)); S_=Vector((.15,.0,1.19+up*.1)); q=smooth_path([p(.10,-.01,1.15),p(*S_),p(*S_.lerp(E_,.55)),p(*S_.lerp(E_,.90)),p(*(E_+Vector((-.004,.006,.022)))),p(*E_.lerp(top,.30)),p(*E_.lerp(top,.65)),p(*top)],5); n=len(q)
    rad_=lambda t:(.070-.013*t if t<.55 else .063-.020*(t-.55)/.45)*(1+.045*math.sin(t*34+seed))
    b=bmesh.new(); tube(b,q,[rad_(i/(n-1))*k for i in range(n)],20); finish(b,'sleeve',sleeve,o,.009,.010,3+seed,Hm)
    d=(q[-1]-q[-3]).normalized(); base=q[-1]; b=bmesh.new(); tube(b,[base-d*.012*k,base+d*.016*k],[.037*k,.0365*k],20); finish(b,'cuff',cuff,o,.005)
    M=Matrix.Translation(base+d*.010*k)@Matrix.Rotation(turn,4,'Y')@Matrix.Rotation(roll,4,'Z')@Matrix.Scale(k*1.2,4); h=lambda x,y,z:M@Vector((x,y,z)); s=k*1.2; b=bmesh.new()
    loft(b,[(h(c,0,z),x*s,y*s) for z,x,y,c in((-.02,.0235,.018,0),(.010,.0235,.017,0),(.030,.0290,.017,.001),(.055,.0385,.017,.001),(.078,.0415,.0155,.001),(.092,.0400,.0135,.001),(.099,.0350,.0100,.001))],28)
    spread=r.uniform(.75,1.25)
    def finger(x,z,l,a,w,curl):                                                                           # three bones, thinner towards the tip, a little forward
        pts=[h(x-math.sin(a)*.02,0,z-.02)]; q_,b_=Vector((x,0,z)),0.
        for part in(.47,.30,.23): pts.append(M@q_); b_+=curl; q_=q_+Vector((math.sin(a)*math.cos(b_),math.sin(b_),math.cos(a)*math.cos(b_)))*l*part
        pts.append(M@q_); tube(b,smooth_path(pts,4),[w*s*(1-.20*i_/16)*(1+.05*math.sin(i_*.9)) for i_ in range(17)],14); bmesh.ops.create_uvsphere(b,u_segments=12,v_segments=8,radius=w*.80*s,matrix=Matrix.Translation(pts[-1]))
    for x,z,l,a in((-.0300,.090,.073,-.12),(-.0095,.096,.081,-.03),(.0115,.094,.075,.065),(.0318,.083,.058,.20)): finger(x,z,l,a*spread,.0104 if l>.07 else .0092,r.uniform(.02,.14))
    finger(-.0235,.034,.066,-.50*spread,.0138,.06); finish(b,'palm',palm,o,.0026); return o
def mark(name,p): MARKS.append((name,Vector(p)))
def frame(x,y,z,w,h,m,inner): box(x,y,z,w+.08,.04,h+.08,m,.008); return box(x,y-.024,z,w,.01,h,inner)
def lamp_cord(x,y,z,top,e,col=(1,.8,.5),shade=True):
    curve([(x,y,top),(x,y,(top+z)/2),(x,y,z+.1)],.006,black); b=glow('bulb',(1,.86,.6),24); s=cyl(x,y,z,.03,.08,b)
    if shade: cyl(x,y,z+.12,.17,.13,tin,.05)
    point(x,y,z-.07,e,.03,col)

if WHERE.startswith('class'):
    cold=WHERE=='class3'; late=WHERE.startswith('class5'); last=WHERE=='class7'; hands=WHERE in('class1_hands','class1_photo')
    box(0,8.6,1.7,9,.1,3.4,wallm); box(-4.3,3,.5,.1,13,1.0,wallm); box(-4.3,3,3.1,.1,13,.7,wallm); box(4.3,3,1.7,.1,13,3.4,wallm); box(0,3,0,9,13,.04,floorm); box(0,3,3.42,9,13,.06,wallm)
    for y in(-1.2,1.4,4.0,6.6):
        box(-4.42,y,1.88,.04,1.9,1.75,day); box(-4.3,y+1.3,1.88,.1,.7,1.8,wallm); [box(-4.3,y+a,1.88,.07,.06,1.75,white,.005) for a in(-.93,0,.93)]; box(-4.3,y,2.35,.07,1.9,.05,white,.005)
    box(-.2,8.5,1.65,3.9,.06,1.35,green,.01)
    for z in(.95,2.35): box(-.2,8.46,z,4.1,.08,.07,desk,.006)
    for x in(-2.2,1.8): box(x,8.46,1.65,.07,.08,1.45,desk,.006)
    glass=mat('glass',(.6,.63,.66),.3,emit=(.8,.86,.95),es=.55); frame(-.2,8.5,2.86,.4,.52,desk,glass)
    for s in(-1,1): box(-.2+s*2.75,8.5,2.2,.55,.03,1.5,redm)
    box(2.2,7.2,.38,1.3,.65,.76,desk,.01); box(1.9,7.2,.79,.24,.32,.06,page,.004)
    box(3.75,7.7,1.0,.7,1.3,2.0,desk,.012); box(3.38,7.7,1.0,.02,.03,1.9,black)           # the cupboard with the key
    if not last: te=person(61,1.66,1.02,True,'hair',4 if not cold else 1,('down','pocket'),.05); place(te,1.15 if late else -1.15,7.6,.12)
    hats=['hair','braids','hair','braids','hair','hair','braids']; n=0
    for r in range(4):
        for c in range(3):
            x=-2.55+c*2.45; y=1.0+r*1.6
            box(x,y+.42,.73,1.25,.5,.035,desk,.005); box(x,y+.64,.45,1.2,.03,.5,desk,.004)
            for a in(-.58,.58): box(x+a,y+.42,.36,.04,.44,.72,desk,.004)
            box(x,y-.12,.44,1.2,.34,.035,desk,.005); box(x,y-.3,.72,1.2,.03,.24,desk,.006)
            for a in(-.58,.58): box(x+a,y-.22,.38,.04,.2,.76,desk,.004)
            for s in(-.3,.3):
                n+=1; turn=R.uniform(-.08,.08); mine=(r,c)==(0,1); edith=(r,c,s)==(1,1,-.3)
                if edith and (late or last): continue
                if last and not (mine and s<0): continue
                if WHERE=='class5_alone' and mine and s>0: continue
                h=hats[(n*3+r)%7]; Hm=1.52+.03*(n%3)
                if mine: h='hair'; Hm=1.55 if s<0 else 1.6
                if edith: h='braids'; Hm=1.5
                if cold: hat=('knit','fur','flaps','knit')[n%4] if h=='hair' else 'scarf'; m=(0,1,3)[n%3]
                else: hat=h; m=5 if not (late or last) else (0,1,3)[n%3]
                up=hands
                o=person(70+n,Hm,1,h=='braids',hat,m,('desk','front') if up else 'desk',.10+.05*(n%2),boy=True,sit=True,vox=1.2 if not mine else .9); place(o,x+s,y-.12,turn,1,-.31)
                if up: raised(o,Hm,wool[m],.02*(n%3))
                if not cold: tied(o,Hm)
                mark('%d%d%d'%(r,c,s>0),(x+s+.23,y-.02,1.42))
                box(x+s,y+.42,.752,.21,.29,.004,page).rotation_euler=(0,0,R.uniform(-.1,.1))
    world((.6,.66,.76),.10)
    warm=not(cold or late or last); e={True:150,False:95}[warm] if not (late or last) else 62
    for y in(-1.2,1.4,4.0,6.6): area(-4.15,y,1.9,1.8,1.6,e,(0,rad(-90),0),(1,.93,.80) if warm else (.86,.93,1))
    if warm:                                    # September sun in long bars across the room
        l=bpy.data.lights.new('sun','SUN'); l.energy=5.5; l.angle=.01; l.color=(1,.90,.72); o=bpy.data.objects.new('sun',l); S.collection.objects.link(o); o.rotation_euler=(rad(8),rad(-58),0)
        for y in(-1.2,1.4,4.0,6.6): bpy.data.objects.remove([q for q in C.objects if q.name.startswith('b') and abs(q.location.x+4.42)<.001 and abs(q.location.y-y)<.001][0])
        box(-14,3,2,.1,60,24,mat('brightsky',(.6,.65,.7),1,emit=(.9,.95,1),es=1.1)).visible_shadow=False
    if last: spot(-3.4,-.6,3.2,(-.4,1.0,.6),300,26,.8,.3,(.9,.95,1))
    expo=.25 if warm else .15 if cold else .1; fog(.018 if warm else .012,(0,3,1.7),(8.4,12.6,3.3)); camera((.02,-2.35,1.86),(-.12,3.6,1.12),lens=25); S.camera.data.dof.use_dof=True; S.camera.data.dof.focus_distance=4.2; S.camera.data.dof.aperture_fstop=3.2
    if WHERE=='class1_photo': S.camera.location=(-3.7,-2.7,3.05); S.camera.rotation_euler=(Vector((.6,3.4,.5))-S.camera.location).to_track_quat('-Z','Y').to_euler(); S.camera.data.lens=24; expo=.05

elif KIND=='yard':
    box(0,40,-.1,200,120,.1,stone); gy=mat('yardm',(.27,.26,.24),.95,.5,2.2,0,.25); grid(lambda x,y:.02*noise.noise(Vector((x*.7,y*.7,0))),-14,14,-10,22,120,130,gy)
    plaster2=mat('pl2',(.34,.33,.31),.95,.6,1.6,0,.25); box(-9.5,8,4.2,6,30,8.4,plaster2,.02)
    for f in range(2):
        for i in range(7): box(-6.46,-3+i*3.6,2.1+f*3.2,.06,2.1,1.7,dark); [box(-6.42,-3+i*3.6+a,2.1+f*3.2,.06,.07,1.75,white) for a in(-1,0,1)]
    FY=15.6
    for i in range(56): x=-6.4+i*.36; curve([(x,FY,0),(x,FY,1),(x,FY,2.0)],.018,black)          # the fence at the street
    for z in(.25,1.75): curve([(-6.5,FY,z),(4,FY,z),(13.6,FY,z)],.028,black)
    for x in(1.2,4.4): box(x,FY,1.25,.4,.4,2.5,plaster2,.02)
    block(-6,58,34,8,.1,set(),3); block(26,66,30,9,-.2,set(),4); tree(7.6,12,2.3,.15,6,-.03)
    a=person(31,1.55,1,hat='hair',m=5,boy=True,satchel=True,legs=((.42,.5,.1),(-.35,.1,-.3)),swing=((-.35,.2),(.4,.3)),drop=.03); place(a,.25,5.0,-.05); tied(a,1.55)
    b=person(44,1.6,1,hat='hair',m=5,boy=True,satchel=True,legs=((-.35,.1,-.3),(.42,.5,.1)),swing=((.4,.3),(-.35,.2)),drop=.03); place(b,1.0,5.35,.05); tied(b,1.6)
    man=person(21,1.84,1.05,hat='fedora',m=0,arms=('front','front'),hunch=.05,hem=.2); place(man,5.9,17.0,rad(155)); p=box(5.72,16.6,1.42,.78,.02,.56,page); p.rotation_euler=(0,0,rad(-25)); mark('man',(5.9,17,1.4))
    l=bpy.data.lights.new('sun','SUN'); l.energy=4.2; l.angle=.015; l.color=(1,.9,.74); o=bpy.data.objects.new('sun',l); S.collection.objects.link(o); o.rotation_euler=(rad(-66),rad(14),0)
    world((.7,.78,.9),.9); fog(.0035,(0,30,9),(120,100,18.4)); expo=-.2
    if VAR=='photo': camera((6.9,19.6,2.1),(.7,5.2,.9),lens=85); S.camera.data.dof.use_dof=True; S.camera.data.dof.focus_distance=15.6; S.camera.data.dof.aperture_fstop=1.4; man.location=(40,0,0); p.location=(40,0,0); a.rotation_euler[2]=rad(150); b.rotation_euler[2]=rad(165)
    else: camera((.5,-2.6,1.75),(1.3,9,1.55),lens=30)

elif KIND=='bread':
    oil=mat('oilcloth',(.30,.29,.27),.45,.1,20,0,.12); box(0,0,-.02,3,2.4,.04,oil)
    for i in range(-9,10): box(i*.16,0,.0012,.006,2.4,.0006,wallm); box(0,i*.16,.0012,3,.006,.0006,wallm)
    box(0,.02,.012,.56,.30,.024,desk,.01)
    if VAR!='board':
        crust=mat('crust',(.40,.215,.095),.62,.22,70,0,.22); crumb=mat('crumb',(.80,.74,.62),1,1,75,0,.16)
        nt=crust.node_tree; bs=nt.nodes['Principled BSDF']; mx=nt.nodes.new('ShaderNodeMixRGB'); at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='pale'; old=bs.inputs['Base Color'].links[0].from_socket       # paler where the crust opened
        nt.links.new(old,mx.inputs[1]); mx.inputs[2].default_value=(.58,.38,.20,1); nt.links.new(at.outputs['Fac'],mx.inputs[0]); nt.links.new(mx.outputs[0],bs.inputs['Base Color'])
        b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=260,v_segments=150,radius=1)
        for v in b.verts:
            x,y,z=v.co; x,z=z,-x; q=(1-abs(x)**2.7)**.5 if abs(x)<1 else 0; r=math.hypot(y,z) or 1; X=x*.245; Y=y/r*q*.098; Z=z/r*q*.080           # a long loaf, full almost to the ends
            if Z<-.045: Z=-.045+(Z+.045)*.12
            n=noise.noise(Vector((X*9,Y*9,Z*9)))*.006+noise.noise(Vector((X*28,Y*28,Z*28)))*.0016; k=0
            if Z>.0:
                for c in(-.165,-.085,-.005,.075):                                                                                                # the baker's cuts, which opened in the oven
                    u=(X-c)*.86-Y*.50; w=(X-c)*.50+Y*.86; f=max(0,1-(w/.062)**2); d=abs(u); k+=f*(-.0055*math.exp(-(d/.010)**2)+.004*math.exp(-((d-.0175)/.008)**2))
            s=1+(n+k)/max(.03,math.sqrt(Y*Y+Z*Z)); v.co=(X+.03,Y*s+.02,Z*s+.069)
        b.faces.ensure_lookup_table()
        pale=b.verts.layers.float.new('pale')
        for v in b.verts:
            X,Y=v.co.x-.03,v.co.y-.02; v[pale]=max([max(0,1-(((X-q)*.86-Y*.50)/.017)**4)*max(0,1-(((X-q)*.50+Y*.86)/.056)**4) for q in(-.165,-.085,-.005,.075)]) if v.co.z>.075 else 0
        for f in b.faces: f.smooth=True
        g=bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(.150,.02,.07),plane_no=(.80,-.20,.56),clear_outer=True)     # the shop cut it in two
        e=[x for x in g['geom_cut'] if isinstance(x,bmesh.types.BMEdge)]; cap=bmesh.ops.contextual_create(b,geom=e)['faces']
        for f in cap: f.material_index=1; f.smooth=False
        me=bpy.data.meshes.new('loaf'); b.to_mesh(me); b.free(); o=obj('loaf',me); [me.materials.append(m) for m in(crust,crumb)]
    for i,(x,y) in enumerate(((-.62,.33),(-.31,.43),(0,.46),(.31,.43),(.62,.33))): cyl(x,y,.006,.10,.012,enamel,.125,48); cyl(x,y,.0135,.082,.003,tin,.08,48); mark('p%d'%i,(x,y,.02))
    for x in(-.21,.16): mark('l%.2f'%x,(x,.02,.075))
    mark('top',(0,.115,.075)); mark('bottom',(0,-.075,.075))
    world((.6,.66,.76),.06); area(-1.3,.9,1.1,.5,.5,26,(rad(-38),rad(-50),0),(1,.86,.62)); area(1.0,-.3,.9,.7,.7,7,(rad(18),rad(48),0),(1,.88,.68)); expo=.5; camera((0,-.42,1.42),(0,.12,0),lens=34)
    if VAR=='mask':                                                                    # the same loaf, white on black, for cutting it out
        white=mat('white',(0,0,0),1,emit=(1,1,1),es=5); [me.materials.__setitem__(i,white) for i in range(2)]; world((0,0,0),0); [setattr(x,'hide_render',True) for x in bpy.data.objects if x.type in('MESH','LIGHT') and x!=o]

elif WHERE=='queue':
    Y=6; inner=mat('inner',(.55,.5,.42),.9,.1,6,0,.2)
    grid(lambda x,y:.05*noise.noise(Vector((x*.9,y*.9,0)))+.02*noise.noise(Vector((x*4,y*4,3))),-9,9,-6,Y,180,120,snow)
    for x0,x1,z0,z1 in((-9,-2.05,0,4.6),(-1.0,-.35,0,4.6),(3.35,9,0,4.6),(-2.05,-1.0,2.35,4.6),(-.35,3.35,2.5,4.6),(-.35,3.35,0,.85)): box((x0+x1)/2,Y+.15,(z0+z1)/2,x1-x0,.3,z1-z0,plaster)
    for x in(-.35,.88,2.12,3.35): box(x,Y+.05,1.67,.07,.1,1.66,wood,.008)
    for z in(.88,2.0,2.47): box(1.5,Y+.05,z,3.7,.1,.07,wood,.008)
    for x in(-2.02,-1.03): box(x,Y+.05,1.17,.08,.12,2.35,wood,.008)
    box(-1.52,Y+.05,2.32,1.05,.12,.08,wood,.008); box(1.5,Y-.06,3.18,3.0,.08,.72,signm,.01); box(1.5,Y-.05,3.18,3.1,.06,.82,wood,.01); text('PÎINE',1.5,Y-.115,3.16,.62,black,sx=.92,space=1.18)
    box(.6,Y+2.6,1.6,7,.1,3.4,inner); box(.6,Y+1.4,3.05,7,2.6,.1,inner); box(.6,Y+1.4,0,7,2.6,.1,wood); [box(x,Y+1.4,1.6,.1,2.6,3.4,inner) for x in(-2.8,4.0)]
    for z in(1.12,1.55,1.98): box(1.7,Y+2.3,z,3.4,.4,.04,wood)
    for x,z in((.75,1.2),(1.12,1.2),(2.55,1.63)): b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=20,v_segments=12,radius=1); bmesh.ops.scale(b,vec=(.17,.11,.075),verts=b.verts); bmesh.ops.translate(b,vec=(x,Y+2.25,z),verts=b.verts); finish(b,'loaf',bread,None,.012)
    se=person(4,1.6,1.15,True,'scarf',4,'front',.05); place(se,1.0,Y+1.7,.1); box(.9,Y+1.0,.5,3.6,.4,1.0,wood,.01)
    for i,(x,y,hat,m_,w) in enumerate(((-1.45,5.2,'fur',0,0),(-1.35,4.3,'scarf',1,1),(-1.05,3.5,'flaps',2,0),(-.85,2.75,'scarf',4,1),(-.5,1.95,'cap',3,0),(-1.75,3.9,'knit',2,1),(-.05,1.25,'fur',1,0))): q=person(1+i,(1.76,1.62)[w],1.06,bool(w),hat,m_,('pocket','down')[i%2],.09); place(q,x,y,R.uniform(-.2,.1))
    ma=person(31,1.55,1,hat='knit',m=2,arms='down',hunch=.07,bag=(-1,'net'),boy=True,satchel=True); place(ma,.42,.25,-.05)
    man=person(21,1.84,1.03,hat='fedora',m=0,arms='pocket',hunch=.03,hem=.2); place(man,3.9,3.0,.9)
    area(1.5,Y+1.2,2.95,3,1,200,(0,0,0)); area(1.5,Y+.6,2.3,3.2,.5,800,(rad(-66),0,0)); area(-1.5,Y+.8,2.2,.8,.5,240,(rad(-64),0,0)); area(1.5,Y-.75,3.75,2.4,.1,13,(rad(48),0,0))
    world((.35,.42,.55),.05); area(-4,-3,9,9,9,170,(0,rad(-14),0),(.6,.7,.9)); fog(.007,(0,2,3),(17,15.6,6.4)); expo=.35; camera((.75,-3.1,1.72),(.55,5,1.62),lens=30)

elif KIND=='office':
    box(0,4.2,1.5,6,.1,3,wallm); box(-2.6,1,1.5,.1,7,3,wallm); box(2.6,1,1.5,.1,7,3,wallm); box(0,1,0,6,7,.04,floorm); box(0,1,3,6,7,.06,wallm)
    sky=mat('sk',(.5,.55,.6),1,emit=(.8,.87,1),es=2.2); box(-.75,4.13,1.75,1.7,.03,1.6,sky)
    for a in(-.85,0,.85): box(-.75+a,4.08,1.75,.07,.07,1.66,white,.006)
    for z in(.95,2.1,2.55): box(-.75,4.08,z,1.76,.07,.06,white,.006)
    for s in(-1,1): box(-.75+s*1.12,4.0,1.65,.42,.06,2.2,redm)
    glass=mat('glass',(.6,.63,.66),.3,emit=(.8,.86,.95),es=.3); frame(1.35,4.12,2.2,.52,.68,desk,glass)
    box(1.75,3.85,.95,1.2,.45,1.9,desk,.01); [box(1.75,3.61,.3+i*.36,1.1,.02,.3,desk,.006) for i in range(5)]
    box(0,1.75,.73,2.1,.95,.05,desk,.01); box(0,1.32,.36,2.0,.04,.7,desk,.006); box(0,1.55,.758,1.5,.42,.004,black)
    box(.1,1.5,.764,.22,.31,.004,page).rotation_euler=(0,0,.05); box(-.7,1.85,.80,.24,.2,.1,black,.03); box(-.7,1.85,.88,.26,.07,.05,black,.02)
    cyl(.72,1.9,.77,.08,.02,black); curve([(.72,1.9,.78),(.74,1.92,1.0),(.6,1.82,1.15)],.009,tin); cyl(.52,1.76,1.13,.10,.1,black,.04); spot(.52,1.74,1.12,(.12,1.5,.76),32,82,.6,.02,(1,.85,.6))
    di=person(17,1.74,1.16,hat='hair',m=0,arms='desk',hunch=.10,sit=True,hem=.3); place(di,0,2.62,math.pi,1,-.34); box(0,2.95,.75,.6,.06,.7,desk,.02)
    ma=person(31,1.55,1,hat='hair',m=2,boy=True,arms='down',hunch=.07); place(ma,-.55,-.15,-.12); tied(ma,1.55)
    if VAR=='man': m=person(21,1.86,1.08,hat='fedora',m=0,arms='pocket',hunch=.03,hem=.2); place(m,1.05,.55,.35)
    world((.6,.66,.76),.05); area(-.75,3.95,1.75,1.6,1.5,120,(rad(90),0,0),(.86,.92,1)); fog(.03,(0,1,1.5),(5,6.2,2.9)); expo=.45 if not VAR else .25; camera((.18,-2.35,1.62),(-.02,2.2,1.18),lens=30)

elif KIND=='door':
    box(-1.15,1,1.3,.1,7,2.6,wallm); box(1.15,1,1.3,.1,7,2.6,wallm); box(0,1,0,2.3,7,.04,floorm); box(0,1,2.6,2.3,7,.06,wallm)
    for s in(-1,1): box(s*.83,3.4,1.3,.66,.12,2.6,wallm)
    box(0,3.4,2.36,1.0,.12,.5,wallm); [box(s*.5,3.33,1.05,.09,.1,2.12,white,.008) for s in(-1,1)]; box(0,3.33,2.14,1.09,.1,.09,white,.008)
    leaf=lambda x,y,rz:[(lambda q:(setattr(q,'location',(x,y,0)),setattr(q,'rotation_euler',(0,0,rz))))(root) for root in [bpy.data.objects.new('leaf',None)] if C.objects.link(root) is None and [box(.45,0,1.085,.9,.05,2.07,desk,.006,root),box(.45,-.03,1.55,.62,.02,.75,wood,.01,root),box(.45,-.03,.55,.62,.02,.75,wood,.01,root),cyl(.82,-.06,1.03,.022,.10,tin),box(.45,-.045,1.62,.05,.02,.05,tin,.01,root)]]
    leaf(-.45,3.4,rad(-104) if VAR=='open' else 0)
    if VAR=='open':
        knob=[q for q in C.objects if q.location.z>1.02 and q.location.z<1.04 and abs(q.location.x-.82)<.001]; [setattr(q,'location',(50,0,0)) for q in knob]
    else:
        for q in C.objects:
            if abs(q.location.x-.82)<.001 and abs(q.location.z-1.03)<.001: q.location=(.37,3.34,1.03); q.rotation_euler=(rad(90),0,0)
    cor=mat('stair',(.3,.3,.29),.9,.3,4,0,.2); box(0,6.4,1.3,5,.1,2.8,cor); box(0,5,-.0,5,3,.04,cor); box(0,5,2.7,5,3,.06,cor)
    area(0,4.6,2.55,1.2,.8,55 if VAR!='open' else 60,(0,0,0),(1,.88,.66))
    for i,(z,m_) in enumerate(((1.35,1),(1.3,0),(1.42,3))): c=person(80+i,1.5,.75,hat='cap',m=m_,arms='down',hunch=.02,sit=True); place(c,-1.0+.02*i,1.4+i*.42,rad(90),.8,.28); [q.__setattr__('location',(q.location.x+60,0,0)) for q in c.children if q.name.startswith(('hat','head','hand'))]
    box(-1.08,1.85,1.62,.04,1.5,.1,desk,.006); chair(.82,2.35,desk)
    if VAR=='father':
        f=person(12,1.76,1.05,hat='fur',m=0,arms='desk',hunch=.2,sit=True,hem=.26); place(f,.80,2.30,rad(100),1,-.36); lamp_cord(.1,1.9,2.25,2.6,17)
    if VAR=='open':
        for i,(x,y,hh) in enumerate(((-.17,4.0,1.86),(.29,4.10,1.76))): q=person(21+i,hh,1.08,hat='fedora' if i==0 else 'fur',m=0,arms='pocket',hunch=.03,hem=.2); place(q,x,y,math.pi)
        spot(0,6.2,2.3,(0,1.0,.2),700,60,.5,.05,(1,.9,.72))
    world((.35,.42,.55),.03); area(0,-1.9,2.3,1.2,.8,5 if VAR!='open' else 3,(rad(40),0,0),(.62,.72,.92)); fog(.05 if VAR!='open' else .022,(0,2.2,1.3),(4.8,8.2,2.5)); expo=1.0 if VAR!='open' else .5
    mark('gapL',(-.45,3.36,.02)); mark('gapR',(.45,3.36,.02)); camera((.05,-1.75,1.42),(0,3.4,1.12),lens=30)

elif KIND=='living':
    dayl=VAR in('a','b'); box(0,2.6,1.35,6,.1,2.7,wallm); box(-2.7,.5,1.35,.1,6,2.7,wallm); box(2.7,.5,1.35,.1,6,2.7,wallm); box(0,.3,0,6,6,.04,floorm)
    if VAR!='top': box(0,.3,2.72,6,6,.06,wallm)
    box(-1.75,2.52,1.6,1.2,.04,1.25,day if dayl else night); [box(-1.75+a,2.48,1.6,.055,.07,1.3,white,.006) for a in(-.6,0,.6)]; [box(-1.75,2.48,1.6+b,1.25,.07,.055,white,.006) for b in(-.62,.62)]
    for s in(-1,1): [cyl(-1.75+s*(.68+.05*i),2.42+.02*(i%2),1.5,.035,1.9,cloth) for i in range(5)]
    # the chest of drawers, the photograph, the clock
    box(.25,2.25,.45,1.5,.5,.9,wood,.012)
    for r in range(3):
        for s in(-1,1):
            out=.26 if (VAR=='b' and r==1 and s==1) else 0; box(.25+s*.365,1.99-out,.75-r*.28,.69,.03,.24,desk,.006); out and [box(.25+s*.365,1.99-out/2,.75-r*.28-.05,.66,out,.12,wood),box(.25+s*.365-.05,1.99-out/2,.75-r*.28+.045,.44,out*.8,.07,page),box(.25+s*.365+.2,1.99-out/2+.02,.75-r*.28+.06,.2,out*.7,.05,cloth)]; cyl(.25+s*.365,1.965-out-0,.75-r*.28,.018,.03,tin).rotation_euler=(rad(90),0,0)
    ph=box(-.18,2.2,1.10,.27,.025,.36,desk,.006); pi=box(-.18,2.184,1.10,.21,.006,.30,page)
    man=[box(-.18,2.18,1.035,.10,.004,.15,black,.02),box(-.18,2.18,1.145,.052,.004,.065,black,.02)]
    if VAR=='b':
        for q in[ph,pi]+man: q.location.x+=.62
    cl=box(.72,2.22,1.02,.3 if VAR!='b' else .3,.12,.22,desk,.02) if VAR!='b' else box(.86,2.22,1.02,.3,.12,.22,desk,.02); cx=cl.location.x; f_=cyl(cx,2.155,1.03,.075,.01,page); f_.rotation_euler=(rad(90),0,0)
    # the small table with the typewriter, under its cover or not
    table(1.95,1.75,.9,.6,.74,desk); ty=mat('ty',(.05,.05,.052),.45); box(1.95,1.75,.80,.36,.34,.10,ty,.02); box(1.95,1.86,.89,.40,.12,.08,ty,.03); cyl(1.95,1.86,.95,.022,.44,black).rotation_euler=(0,rad(90),0)
    for i in range(3): [cyl(1.83+k*.03,1.62+i*.035,.862-.0+.008*i,.010,.012,page) for k in range(9)]
    if VAR=='b': cv=box(2.28,1.62,.77,.24,.42,.05,cloth,.02); cv.rotation_euler=(0,0,.2)
    else: box(1.95,1.77,.88,.48,.44,.26,cloth,.05)
    box(2.35,2.1,1.65,.5,.7,.03,wood,.004); [box(2.2+.07*i,2.1,1.77+.01*(i%3),.05,.2,.2+.02*(i%3),(desk,wallm,dark)[i%3],.004) for i in range(5)]
    # the radio, on a stool by the armchair
    table(-.95,1.56,.62,.42,.47,desk); ra=box(-.95,1.55,.62,.5,.2,.3,wood,.02); box(-1.05,1.445,.62,.24,.01,.2,cloth,.004)
    dial=mat('dial',(.5,.4,.2),1,emit=(1,.72,.34),es=9 if VAR=='night' else 0); box(-.80,1.443,.68,.14,.008,.05,dial if VAR=='night' else page,.002); cyl(-.80,1.44,.57,.022,.02,white).rotation_euler=(rad(90),0,0)
    if VAR=='night':
        g=person(12,1.68,1.02,hat='hair',m=3,arms='front',hunch=.22,sit=True); place(g,-1.35,.55,-.35,1,-.33); chair(-1.35,.5,desk); mm=person(31,1.55,1,hat='hair',m=2,boy=True,arms='front',hunch=.22,sit=True); place(mm,-.55,.62,.32,1,-.36); chair(-.55,.58,desk)
        point(-.80,1.2,.72,9,.05,(1,.72,.36)); world((.3,.38,.5),.03); area(-1.75,2.4,1.6,1.1,1.1,5,(rad(90),0,0),(.6,.72,1)); expo=.9; mark('radio',(-.95,1.45,.62)); camera((-.35,-2.55,1.5),(-.45,1.8,1.02),lens=30)
    elif dayl:
        world((.6,.66,.76),.10); area(-1.75,2.3,1.6,1.2,1.2,75,(rad(96),0,0),(.9,.94,1)); area(-2.2,-1.6,2.3,1.2,.8,44,(rad(62),0,rad(-42)),(.9,.94,1)); expo=.5
        for nm,p in(('drawer',(.615,1.95,.75)),('photo',(-.18,2.2,1.10)),('cover',(1.95,1.7,.88)),('clock',(.72,2.2,1.02)),('radio',(-.95,1.45,.62)),('books',(2.35,2.0,1.78))): mark(nm,p)
        camera((.15,-2.6,1.55),(.15,2.2,1.12),lens=30)
    else:
        table(.1,-.35,1.3,.85,.76,desk); box(.1,-.35,.772,1.36,.9,.01,cloth,.004); [cyl(.1+x,-.35+y,.785,.09,.012,enamel,.11) for x,y in((-.4,.2),(.4,.2),(-.4,-.2),(.4,-.2),(0,.0))]
        for i,(x,y,rz,sd,hh,ht,m_,by) in enumerate(((-.95,-.3,-90,12,1.68,'hair',3,False),(1.15,-.35,90,15,1.76,'hair',0,False),(.35,.45,180,52,1.64,'scarf',1,False),(-.25,-1.1,0,31,1.55,'hair',2,True),(-.3,.42,180,9,1.12,'braids',4,True))): q=person(sd,hh,1,ht=='scarf',ht,m_,'desk',.14,boy=by,sit=True); place(q,x,y,rad(rz),1,-.33 if hh>1.3 else -.1); chair(x,y,desk,.8)
        lamp_cord(.1,-.35,1.95,2.6,20); world((.3,.38,.5),.02); expo=.7; camera((2.35,-2.25,2.62),(-.15,.35,.55),lens=20)

elif KIND=='meeting':
    box(0,9.5,2.4,16,.1,4.8,wallm); box(0,3,0,16,16,.04,floorm); box(0,3,4.8,16,14,.06,wallm); sky=mat('sk',(.5,.55,.6),1,emit=(.8,.87,1),es=3.2)
    for i in range(5):
        x=-6+i*3; box(x,9.42,2.6,1.9,.04,3.0,sky); [box(x+a,9.36,2.6,.08,.08,3.0,white) for a in(-.95,0,.95)]; [box(x,9.36,z,1.9,.08,.07,white) for z in(1.1,2.2,3.3,4.1)]
    lit_s=mat('lits',(.16,.16,.16),1,.4,60,.2,emit=(.9,.93,1),es=.035); lit_p=mat('litp',(.5,.45,.4),.8,emit=(1,.96,.9),es=.10); n=0
    for r in range(5):
        for c in range(9):
            n+=1; x=-4.0+c*1.0+(.45 if r%2 else 0)+R.uniform(-.06,.06); y=2.6+r*1.15; g=(n*7)%3
            if r==4 or (r==3 and c in(1,6)): o=person(200+n,1.74,1.05,g==0,'hair',(0,1,4)[g],'desk',.05,sit=True,vox=1.6); z=-.30; hh=1.74
            else: o=person(200+n,1.5+.03*g,1,g==1,'braids' if g==1 else 'hair',(0,1,3)[g],('desk','front') if VAR else 'desk',.05,boy=True,sit=True,vox=1.5); z=-.31; hh=1.5; VAR and (n*5)%11 and vote(o,1.5,lit_s,shirt,lit_p,n)
            place(o,x,y,math.pi,1,z+.05*r); box(x,y+.18,.62+.05*r,.42,.03,.35,desk,.01)
            if hh<1.7: mark('%d%d'%(r,c),(x-.23,y-.10,1.60+.05*r))
    ma=person(31,1.55,1,hat='hair',m=5,boy=True,arms='down',hunch=.10); place(ma,-.12,.25,-.04); tied(ma,1.55)
    spot(1.6,-2.2,3.4,(-.12,.25,1.1),240,30,.9,.4,(.95,.97,1)); world((.6,.66,.76),.03); area(0,9.2,2.6,13,2.9,520,(rad(90),0,0),(.88,.94,1)); fog(.028,(0,4,2.4),(15.8,10.6,4.7)); expo=.1; camera((.55,-2.3,1.62),(.12,4,1.30),lens=30)

elif WHERE=='question':
    box(0,3.2,1.6,7,.1,3.2,wallm); box(-2.9,0,1.6,.1,8,3.2,wallm); box(2.9,0,1.6,.1,8,3.2,wallm); box(0,0,0,7,8,.04,floorm)
    table(0,1.2,1.7,.8,.76,desk); box(-.15,1.05,.765,.22,.31,.004,page).rotation_euler=(0,0,.06); cyl(.35,1.3,.79,.03,.06,black); box(.55,1.25,.80,.3,.24,.07,mat('files',(.33,.27,.18),.9,.2,12,0,.2),.006)
    ma=person(31,1.55,1,hat='hair',m=2,boy=True,arms='desk',hunch=.16,sit=True); place(ma,-.12,.42,0,1,-.28); chair(-.12,.36,desk); lamp_cord(0,1.25,1.72,3.2,62); chair(.15,2.15,desk)
    of=person(21,1.86,1.12,hat='fedora',m=0,arms='pocket',hunch=.03,hem=.2); place(of,.95,.35,.2); [setattr(q,'visible_camera',False) for q in of.children]
    spot(1.35,-2.0,.9,(.75,3.2,1.9),420,58,.35,.03,(1,.9,.72)); clk=cyl(-1.55,3.12,2.35,.2,.04,page); clk.rotation_euler=(rad(90),0,0); cyl(-1.55,3.13,2.35,.225,.04,black).rotation_euler=(rad(90),0,0); mark('clock',(-1.55,3.1,2.35)); mark('r',(-1.35,3.1,2.35))
    world((.35,.42,.55),.015); fog(.03,(0,0,1.6),(5.7,6.3,3.1)); expo=.5; camera((-.45,-2.5,1.75),(.05,1.9,1.28),lens=28)

elif WHERE=='archive':
    box(0,6,1.6,9,.1,3.2,wallm); box(-3.75,2,1.6,.1,9,3.2,wallm); box(4.2,2,1.6,.1,9,3.2,wallm); box(0,1,0,9,12,.04,floorm); fm=[mat('f%d'%i,c,.9,.2,14,0,.25) for i,c in enumerate(((.34,.28,.19),(.28,.25,.2),(.4,.36,.28),(.22,.2,.17)))]
    for u in range(4):
        x0=-3.6+u*1.9; [box(x0+a,5.6,1.35,.04,.42,2.7,desk) for a in(0,1.8)]
        for z in range(6):
            box(x0+.9,5.6,.12+z*.5,1.8,.42,.03,desk); x=x0+.06
            while x<x0+1.72: w=R.uniform(.03,.10); hh=R.uniform(.30,.38); box(x+w/2,5.5,.14+z*.5+hh/2,w-.006,.28,hh,R.choice(fm),.003); x+=w
    table(0,1.35,2.6,1.0,.76,desk); fo=box(-.05,1.2,.80,.36,.48,.075,fm[0],.006); fo.rotation_euler=(0,0,.04)
    for a in(0,1): curve([(-.05-.2*(1-a),1.2-.26*a,.845),(-.05,1.2,.846),(-.05+.2*(1-a),1.2+.26*a,.845)],.004,string)
    me_=person(33,1.76,1.05,hat='hair',m=1,arms='desk',hunch=.14,sit=True,hem=.3); place(me_,-.05,.55,0,1,-.33); chair(-.05,.45,desk)
    cyl(.95,1.5,.775,.09,.02,black); curve([(.95,1.5,.78),(.98,1.52,1.1),(.7,1.4,1.28)],.011,tin); cyl(.62,1.36,1.25,.12,.11,black,.05); spot(.6,1.35,1.24,(0,1.2,.8),60,85,.7,.03,(1,.92,.78))
    world((.6,.66,.76),.06); area(-3.4,1,2.8,2,2,120,(rad(20),rad(-50),0),(.92,.96,1)); expo=.35; camera((.5,-2.0,1.72),(-.1,2.2,1.05),lens=30)

S.render.resolution_x,S.render.resolution_y=W_,H_; bpy.context.view_layer.update()
for n_,p in MARKS: q=seen(S,S.camera,p); print('done mark',n_,round(q.x*1920),round((1-q.y)*1080))
render(OUT,W_,H_,SPP,SCALE,exposure=expo); print('done',WHERE)
