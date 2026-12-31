"""The three walls. Usage: run.sh street.py <place> <layer> <scale%> <samples> <out.png>
Places: fence, school, square, morning. Layers: far, near, front, window (the square seen from a window)."""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
A=sys.argv[sys.argv.index('--')+1:]; WHERE,PASS,SCALE,SPP,OUT=A[0],A[1],int(A[2]),int(A[3]),A[4]
rad=math.radians; DAY=WHERE=='morning'; W_M=26.6667
plaster2=mat('plaster2',(.27,.265,.25),.95,.6,1.6,0,.28); fencem=mat('fence',(.25,.25,.245),.95,.6,1.4,0,.3); fresh=mat('fresh',(.56,.55,.52),.75,.15,9,0,.06); redm=mat('banner',(.55,.008,.01),.9,.3,8,.2,emit=(1,.01,.01),es=.10); white=mat('white',(.6,.58,.54),.9); metal=mat('metal',(.05,.05,.055),.5,.2,20); stone=mat('stone',(.22,.215,.205),.9,.5,6,0,.35); paperm=mat('paper',(.42,.41,.38),.95,.2,12,0,.25); board=mat('board',(.125,.125,.122),.95,.5,2.2,0,.22); leaf=mat('leaf',(.10,.075,.05),.9)
def ground(tile=0,cut=.5):
    grid(lambda x,y:.03*noise.noise(Vector((x*.5,y*.5,0)))+.012*noise.noise(Vector((x*2.2,y*2.2,3))) if y<.9 else .10,-17,17,-9,1.05,300,90,wet('wet',(.12,.12,.125),.6,cut,tile))
    box(0,1.0,.05,36,.14,.17,stone,.02); box(0,2.6,.06,36,3.2,.1,stone)
    q=random.Random(4)
    for _ in range(240):
        x,y=q.uniform(-13,13),q.uniform(-6,.8); o=box(x,y,.05+.03*noise.noise(Vector((x*.5,y*.5,0))),q.uniform(.05,.09),q.uniform(.04,.07),.006,leaf); o.rotation_euler=(q.uniform(-.3,.3),q.uniform(-.3,.3),q.uniform(0,3))
def window(x,z,w,h,y,lit=None,shut=False,m=wood):
    """A window on a facade at depth y, with frame, sill and, when lit, a thin curtain."""
    box(x,y-.02,z,w,.05,h,lit or dark)
    for a in(-w/2,0,w/2): box(x+a,y-.06,z,.06,.07,h+.06,m,.008)
    for b in(-h/2,h*.22,h/2): box(x,y-.06,z+b,w+.06,.07,.055,m,.008)
    box(x,y-.12,z-h/2-.05,w+.24,.26,.06,stone,.01)
    if lit:
        for i in range(9): box(x-w/2+w*(i+.5)/9,y-.052,z,.02,.01,h,curt_m)
curt_m=mat('curt',(.25,.2,.14),1)
def lamp(x,y,h=5.6,arm=-1.1,on=False):
    curve([(x,y,0),(x,y,h*.6),(x,y,h),(x+arm*.35,y-.05,h+.5),(x+arm,y-.1,h+.55)],.055,metal); box(x+arm*1.15,y-.1,h+.52,.5,.22,.1,metal,.03)
    if on: box(x+arm*1.15,y-.1,h+.455,.34,.15,.02,glow('bulb',(1,.85,.6),14)); spot(x+arm*1.15,y-.1,h+.4,(x+arm*1.15,y-.1,0),1500,78,.8,.12)
def houses(spec,y=2.2):
    """The bottom of tall blocks close to the pavement: (x0, x1, height, [(x, lit)])."""
    for x0,x1,h,ws in spec:
        box((x0+x1)/2,y+4,h/2,x1-x0,8,h,plaster2,.02); box((x0+x1)/2,y-.03,.35,x1-x0+.06,.14,.7,stone,.01)
        for z in(3.05,5.8): box((x0+x1)/2,y-.03,z,x1-x0+.04,.1,.1,stone,.01)
        n=max(1,round((x1-x0)/2.7))
        for a in range(n+1): box(x0+(x1-x0)*a/n,y-.02,h/2,.06,.06,h,stone)
        for x,l in ws:
            window(x,1.95,1.15,1.35,y,GL if l else None); window(x,4.65,1.15,1.35,y)
        for x,l in ws[1::2]: box(x,y-.55,3.75,2.3,.08,.9,plaster2,.01); box(x,y-.3,3.22,2.4,.65,.12,stone,.01)
        curve([(x1-.25,y-.12,0),(x1-.25,y-.12,3),(x1-.25,y-.12,h)],.055,metal)
        curve([(x0,y-.06,3.35),((x0+x1)/2,y-.06,3.22),(x1,y-.06,3.4)],.014,black)
GL=glow('inside',(1,.70,.38),.95)
if WHERE=='fence':
    layer('far'); box(0,60,-.1,260,110,.1,stone)
    block(-26,62,40,9,.22,{(2,3),(5,5),(9,2)},1); block(8,56,32,7,-.08,set(),2,bare=True); block(20,92,60,11,0,{(3,6),(8,3),(14,8)},4); block(40,58,30,9,-.35,{(1,4)},5)
    spot(3.6,16,9.5,(7,9,0),9000,95,.9,.3,(1,.93,.8)); box(3.6,16.1,9.7,.7,.3,.5,glow('flood',(1,.95,.85),9))
    for i in range(9): box(-4+i*2.1,13+i%3,.5+i%2*.3,1.7,1,1+i%2*.6,stone,.03)
    # an idle crane over the unfinished blocks
    x,y=.4,36
    for a in(-.45,.45): curve([(x+a,y,0),(x+a,y,10),(x+a,y,20)],.09,metal)
    for i in range(20): curve([(x-.45,y,i),(x,y,i+.5),(x+.45,y,i+1)],.045,metal)
    curve([(x-7,y,14.2),(x,y,14.2),(x+16,y,14.2)],.1,metal); curve([(x,y,16.4),(x+8,y,14.3)],.04,metal); curve([(x+11,y,14.2),(x+11,y,9),(x+11,y,7.5)],.03,metal)
    layer('near'); ground()
    houses([(-15,-2.6,9,[(-11.6,True),(-9.1,False),(-7.0,True),(-4.4,True)])])
    for i in range(6):                             # concrete fence panels
        x=-1.1+i*2.05
        if i==4: continue
        box(x,2.2,1.15,1.98,.12,2.3,fencem,.02); box(x+1.02,2.15,1.25,.16,.24,2.5,fencem,.02)
        for z in(.55,1.75): box(x,2.13,z,1.7,.03,.05,fencem,.01)
    box(2.0,2.03,1.2,4.1,.05,2.1,board,.01)       # the smooth place where Matei writes
    # pipes to hide in, beyond the gap in the fence
    def ring(x,y,z,r=.62,l=2.2):
        b=bmesh.new(); n=40
        rows=[[b.verts.new((x+math.cos(2*math.pi*i/n)*q,yy,z+math.sin(2*math.pi*i/n)*q)) for i in range(n)] for yy,q in((y,r),(y,r*.82),(y+l,r*.82),(y+l,r))]
        for a,c in((0,1),(1,2),(2,3),(3,0)):
            for i in range(n): b.faces.new((rows[a][i],rows[a][(i+1)%n],rows[c][(i+1)%n],rows[c][i]))
        bmesh.ops.recalc_face_normals(b,faces=b.faces); me=bpy.data.meshes.new('r'); b.to_mesh(me); b.free()
        for f in me.polygons: f.use_smooth=len(f.vertices)==4
        obj('r',me,stone)
    ring(6.7,1.3,.72); ring(8.0,1.35,.72); ring(7.35,1.4,1.82)
    houses([(11.6,16,9,[])]); lamp(5.2,1.25)
    layer('front'); tree(-8.6,-5.2,2.2,.12,5); lamp(9.6,-5,5.4,1.1)
if WHERE in('school','morning'):
    layer('far')
    for f in range(3):
        for i in range(9): window(-1+i*3.1,2.4+f*3.3,2.1,1.9,9,GL if (i,f)==(6,0) and not DAY else None,m=white)
    box(11,11,5.4,30,4,10.8,plaster2); box(11,8.9,10.9,30.6,.6,.2,stone)
    box(0,60,-.1,260,110,.1,stone); block(-34,60,44,9,.2,{(4,5),(10,3)} if not DAY else {(1,2),(4,5),(3,1)},3); block(20,95,90,11,0,{(9,6)},6)
    if not DAY: spot(-4.4,14,8,(-3,8,0),5000,100,.9,.3,(1,.93,.8)); tree(-3.6,6,3,.15,6); tree(4.6,5.5,2.6,.12,6)
    layer('near'); ground(cut=.54)
    houses([(-8.7,-1.6,9,[(-7.0,True),(-3.3,True)])]); box(-5.15,2.08,1.15,1.0,.12,2.3,wood,.01); box(-5.15,1.7,2.55,1.5,.9,.1,stone,.01)
    # the yard with the dog: a wire fence, a kennel
    for i in range(6): curve([(-13.6+i,2.2,0),(-13.6+i,2.2,1.5)],.035,metal)
    for i in range(34): curve([(-13.7+i*.15,2.2,.1),(-13.7+i*.15+(.12 if i%2 else -.12),2.2,1.45)],.007,metal)
    for z in(.15,.8,1.45): curve([(-13.7,2.2,z),(-8.7,2.2,z)],.014,metal)
    box(-10.7,4.1,.5,1.1,1.0,1.0,wood,.02); box(-10.7,3.58,.42,.5,.06,.62,black); box(-10.7,4.1,1.06,1.4,1.3,.08,wood,.02); box(-11.5,6,1.3,5,.2,2.6,stone)
    # the school wall
    for x0,x1 in((-.4,8.6),(10.9,14)):
        box((x0+x1)/2,2.2,1.2,x1-x0,.3,2.4,board,.02); box((x0+x1)/2,2.18,2.46,x1-x0+.1,.44,.12,stone,.02); box((x0+x1)/2,2.02,.25,x1-x0,.1,.5,stone,.01)
    for x in(8.6,10.9): box(x,2.15,1.45,.42,.5,2.9,plaster2,.02); box(x,2.15,2.95,.56,.62,.14,stone,.02)
    for i in range(12): curve([(8.9+i*.16,2.25,.12),(8.9+i*.16,2.25,1.4),(8.9+i*.16,2.25,2.35)],.014,metal)
    for z in(.2,1.3,2.2): curve([(8.8,2.25,z),(10.7,2.25,z)],.02,metal)
    box(12.3,2.0,1.75,1.3,.04,.62,paperm,.01); text('ȘCOALA NR. 4',12.3,1.965,1.75,.17,black)
    # the advertising column, with the dark side for hiding
    b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=48,radius1=.62,radius2=.62,depth=2.9); me=bpy.data.meshes.new('ad'); b.to_mesh(me); b.free(); o=obj('ad',me,paperm); o.location=(-.95,.55,1.5)
    b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=48,radius1=.78,radius2=.2,depth=.5); me=bpy.data.meshes.new('ad2'); b.to_mesh(me); b.free(); o=obj('ad2',me,metal); o.location=(-.95,.55,3.2)
    if DAY:
        box(3.9,2.04,1.32,4.9,.012,1.75,fresh); q=random.Random(3)
        for i in range(26): x=q.uniform(1.6,6.2); l=q.uniform(.08,.42); box(x,2.035,.5-l/2,.03,.012,l,fresh)
        for i in range(30): x=1.45+q.choice((0,4.9))+q.uniform(-.1,.1); z=q.uniform(.5,2.1); box(x,2.035,z,q.uniform(.08,.3),.012,q.uniform(.03,.09),fresh)
        box(7.3,1.5,.2,.3,.3,.32,metal,.02); curve([(7.5,1.7,.1),(7.62,1.9,.8),(7.72,2.0,1.5)],.018,wood)
    layer('front'); tree(8.4,-5.3,2.3,.13,5,-.05); tree(-11.8,-5.4,2.0,.1,5)
if WHERE=='square':
    layer('far')
    # the big building: steps, columns, dark windows, one of them lit
    Y=13
    for f in range(5):
        for i in range(11): window(-15+i*3,3.4+f*3.1,1.5,2.1,Y,GL if (i,f)==(8,1) else None,m=stone)
    box(0,Y+3,9,40,6,18,stone); 
    for i in range(6): box(-7.5+i*3,Y-1.6,5,.85,.85,10,plaster2,.06)
    box(0,Y-1.4,10.4,18,1.8,.9,stone,.04)
    for i in range(4): box(0,Y-3-i*.5,.6-i*.17,20+i,.7,.2,stone,.02)
    for x in(-6.0,6.0): box(x,Y-2.15,5.6,1.7,.04,7.2,redm)
    box(0,60,-.1,260,110,.1,stone); block(-42,52,40,9,.4,{(2,3),(9,5)},7); block(42,52,40,9,-.4,{(3,6)},8)
    for x in(-6.0,6.0): spot(x*1.05,Y-6,.4,(x,Y-2.1,7),900,60,.8,.2,(1,.93,.82))
    spot(0,Y-7,.4,(0,Y-1,9),2200,90,.9,.3,(1,.93,.82))
    layer('near'); ground(3.2,.5)
    # the monument is far too big for the picture: a plinth and two boots
    box(1.5,3.4,.35,9.4,3.2,.7,stone,.04); box(1.5,3.5,1.85,7.2,2.6,2.4,board,.05); box(1.5,3.5,3.12,7.7,3,.22,stone,.04)
    for s in(-1,1):
        b=bmesh.new(); cx=1.5+s*1.05; loft(b,[(Vector((cx+s*.1,2.7,3.2)),.55,1.15),(Vector((cx+s*.1,2.7,3.5)),.56,1.12),(Vector((cx+s*.08,3.0,3.85)),.54,.85),(Vector((cx,3.4,4.3)),.56,.62),(Vector((cx-s*.02,3.5,5.4)),.66,.72),(Vector((cx-s*.05,3.5,7)),.72,.8)],32); finish(b,'giant',stone,None,.05,.05,s+3,6)
    lamp(-7.2,1.6,5.4,-1.1,on=True)
    # phone booth
    for dx in(-.45,.45):
        for dy in(0,.9): box(-10.4+dx,1.5+dy,1.12,.07,.07,2.24,metal,.01)
    box(-10.4,1.95,2.3,1.08,1.08,.16,metal,.03); box(-10.4,2.35,1.25,.4,.18,.55,black,.02); box(-10.4,2.42,.5,.9,.03,.9,metal)
    for z in(.9,): 
        for dx in(-.45,.45): box(-10.4+dx,1.95,z,.03,.85,.05,metal)
    # benches
    for x in(8.6,11.2): 
        for z,y in((.45,1.7),(.45,1.88),(.75,2.02),(.92,2.05)): box(x,y,z,1.9,.13,.045,wood,.01)
        for a in(-.75,.75): box(x+a,1.85,.24,.07,.4,.48,metal)
    layer('front'); tree(11.4,-5.3,2.3,.13,5,-.06); curve([(-12.4,-5,0),(-12.4,-5,3),(-12.4,-5,7)],.07,metal)
# ---------- light ----------
if DAY:
    world((.62,.68,.78),.85); fog(.012); area(0,-12,16,40,16,2600,(rad(38),0,0),(.86,.92,1)); expo=.2
else:
    world((.35,.42,.55),.05); fog(.026); area(-19,-10,13,5,5,3600,(rad(40),rad(-42),0),(.62,.72,.92)); area(0,40,45,120,40,30000,(0,0,0),(.6,.7,.9)); expo=1.0
    if WHERE=='square': area(0,8,16,24,6,900,(rad(-30),0,0),(.7,.76,.9))
if PASS=='window':
    # the square from a dark window on the second floor
    layer('people')
    o=person(31,1.55,1,hat='knit',m=2,boy=True,satchel=True,legs=((.05,.06,0),(-.06,.05,0)),reach=(.30,.36,1.30),hunch=.04); place(o,1.15,1.25,-.05); spot(-3.5,-3,4.5,(1.15,1.25,.9),420,16,.9,.3,(.9,.93,1))
    co=camera((-5.2,-13.2,7.1),(1.0,2.6,1.6),lens=34); co.data.dof.use_dof=True; co.data.dof.focus_distance=17; co.data.dof.aperture_fstop=1.8
    def fg(x,y,z,sx,sy): return box(x,y,z,sx,sy,.01,black,0,co)
    b=bmesh.new(); col=[]
    for i in range(61):
        t=i/60; col.append([b.verts.new((-.75+t*(-.235+.06*math.sin(v*2.2/40+.3)-.05*(v/40)**3+.75),.36-.76*v/40,-.62-.018*math.sin(t*46+v/40*1.4)-.01*math.sin(t*19))) for v in range(41)])
    for i in range(60):
        for j in range(40): b.faces.new((col[i][j],col[i+1][j],col[i+1][j+1],col[i][j+1]))
    me=bpy.data.meshes.new('cur'); b.to_mesh(me); b.free()
    for f in me.polygons: f.use_smooth=True
    obj('cur',me,curtain_material(),co); fg(0,.222,-.6,1.4,.05); fg(.385,0,-.6,.05,1)
    render(OUT,1920,1080,SPP,SCALE,exposure=expo+.1)
else:
    cam=stage(W_M)
    only(PASS); clear=PASS!='far'
    if clear:
        for o in [o for c in LAYERS.values() for o in c.objects if o.data and getattr(o.data,'materials',None) and o.data.materials[0].name=='fog']: bpy.data.objects.remove(o)
    if PASS=='front': expo-=.9
    render(OUT,4800,1080,SPP,SCALE,clear=clear,exposure=expo)
print('done')
