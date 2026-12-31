"""Shared Blender helpers: materials, cloth, people without faces, light, fog and render passes."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, noise, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
R=random.Random(11)
LAYERS={}
def layer(name):
    """New objects go to this layer. Layers are rendered one by one and move apart on screen."""
    global C
    if name not in LAYERS:
        LAYERS[name]=bpy.data.collections.new(name); S.collection.children.link(LAYERS[name])
    C=LAYERS[name]

# ---------- materials ----------
def mat(name,col,rough=.95,bump=0,bs=40,sheen=0,var=0,emit=None,es=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    if sheen: b.inputs['Sheen Weight'].default_value=sheen
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=es
    if bump or var:
        t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bs; t.inputs['Detail'].default_value=6
        c=n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'],t.inputs['Vector'])
        if bump:
            u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.02
            n.links.new(t.outputs['Fac'],u.inputs['Height']); n.links.new(u.outputs['Normal'],b.inputs['Normal'])
        if var:
            r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.7
            r.color_ramp.elements[0].color=(*[x*(1-var) for x in col],1); r.color_ramp.elements[1].color=(*[min(1,x*(1+var)) for x in col],1)
            n.links.new(t.outputs['Fac'],r.inputs['Fac']); n.links.new(r.outputs['Color'],b.inputs['Base Color'])
    return m
wool=[mat('w%d'%i,(g,g,g*1.03),1,.5,90,.25,.3) for i,g in enumerate((.022,.04,.065,.03,.09))]
fur=mat('fur',(.035,.033,.032),1,1,120,.6,.5); scarfm=[mat('kc%d'%i,(g,g,g),.9,.3,25,.2,.45) for i,g in enumerate((.16,.09,.24))]
leather=mat('leather',(.035,.028,.022),.45,.25,60); boot=mat('boot',(.012,.012,.012),.5)
red=mat('red',(.62,.012,.012),.7,.2,60,.3,emit=(1,.02,.02),es=.16); skin=mat('skin',(.2,.16,.13),.7)
plaster=mat('plaster',(.17,.165,.155),.95,.7,7,0,.45); conc=mat('conc',(.075,.077,.082),.95,.4,3,0,.3); dark=mat('dark',(.004,.004,.005),.25)
snow=mat('snow',(.62,.64,.68),.9,.5,22); wood=mat('wood',(.05,.035,.025),.7,.4,30); black=mat('black',(.002,.002,.002),1)
carm=mat('car',(.03,.032,.036),.3); bread=mat('bread',(.35,.15,.05),.7,.4,30,0,.4); signm=mat('sign',(.55,.53,.47),.8,.2,20,0,.15); string=mat('string',(.35,.33,.3),.9)

def obj(name,me,m=None,parent=None):
    o=bpy.data.objects.new(name,me); C.objects.link(o)
    if m: me.materials.append(m)
    if parent: o.parent=parent
    return o
def box(cx,cy,cz,sx,sy,sz,m,bev=0,parent=None):
    b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts)
    if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=3,affect='EDGES')
    me=bpy.data.meshes.new('b'); b.to_mesh(me); b.free(); o=obj('b',me,m,parent); o.location=(cx,cy,cz); return o
def loft(b,rings,seg=28,close=True):
    """rings: list of (center Vector, half x, half y, optional rotation matrix, power)"""
    rows=[]
    for r in rings:
        c,hx,hy=r[0],r[1],r[2]; M=r[3] if len(r)>3 and r[3] else None; p=r[4] if len(r)>4 else 1
        row=[]
        for i in range(seg):
            a=2*math.pi*i/seg; ca,sa=math.cos(a),math.sin(a)
            v=Vector((math.copysign(abs(ca)**p,ca)*hx,math.copysign(abs(sa)**p,sa)*hy,0))
            if M: v=M@v
            row.append(b.verts.new(Vector(c)+v))
        rows.append(row)
    for r0,r1 in zip(rows,rows[1:]):
        for i in range(seg): b.faces.new((r0[i],r0[(i+1)%seg],r1[(i+1)%seg],r1[i]))
    if close: b.faces.new(rows[0][::-1]); b.faces.new(rows[-1])
def tube(b,pts,rad,seg=16):
    pts=[Vector(p) for p in pts]; rings=[]; prev=None; M=None
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        # carry the frame along the tube, so it never twists where the direction passes the vertical
        M=d.to_track_quat('Z','Y').to_matrix() if prev is None else prev.rotation_difference(d).to_matrix()@M
        prev=d; rings.append((p,rad[i],rad[i],M))
    loft(b,rings,seg)
def smooth_path(pts,n=5):
    pts=[Vector(p) for p in pts]; o=[]
    for i in range(len(pts)-1):
        p0,p1,p2,p3=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        for k in range(n):
            t=k/n; o.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    o.append(pts[-1]); return o
def finish(b,name,m,parent,vox=.014,folds=0,seed=0,H=1.7,furry=0):
    bmesh.ops.recalc_face_normals(b,faces=b.faces); me=bpy.data.meshes.new(name); b.to_mesh(me); b.free(); o=obj(name,me,m,parent)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox
    s=o.modifiers.new('s','SMOOTH'); s.iterations=5; s.factor=.5
    dg=bpy.context.evaluated_depsgraph_get(); me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me2
    nrm=[v.normal.copy() for v in me2.vertices]
    for v,n in zip(me2.vertices,nrm):
        p=v.co; d=0
        if folds:
            z=p.z/H; low=max(0,min(1,(.62-z)/.35))
            a=math.atan2(p.y,p.x)
            # long folds falling from the waist, creases across back and sleeves
            d+=folds*(.8*low+.12)*noise.noise(Vector((math.cos(a)*2.6+seed,math.sin(a)*2.6,p.z*.55)))*1.5
            d+=folds*.55*(1-low*.6)*noise.noise(Vector((p.x*5+seed*3,p.y*5,p.z*9+p.x*4)))
            d+=folds*.28*noise.noise(Vector((p.x*13,p.y*13+seed,p.z*17)))
            q=1-abs(noise.noise(Vector((p.x*4.2+seed,p.y*4.2,p.z*3.4+abs(p.x)*5))))*2.2
            d-=folds*.5*max(0,q)**4
        if furry: d+=furry*(noise.noise(p*60)+.6*noise.noise(p*110))
        v.co=p+n*d
    for f in me2.polygons: f.use_smooth=True
    return o

# ---------- people, seen from behind (they face +y); there is never a face ----------
def limb(o,ang,ln):
    """A point ln metres from o; the angle is measured from straight down, forward is positive."""
    return Vector((o.x,o.y+math.sin(ang)*ln,o.z-math.cos(ang)*ln))
def person(seed,H=1.7,fat=1,woman=False,hat='fur',m=0,arms='down',hunch=.06,bag=None,hem=None,boy=False,legs=None,swing=None,drop=0,bend=0,sway=0,satchel=False,vox=1,reach=None,sit=False):
    """legs: ((hip, knee, foot), same) for left and right, in radians. swing: ((shoulder, elbow), same).
    reach: a target for the right hand, relative to the feet. drop: how far the hips sink. bend: forward lean."""
    r=random.Random(seed); root=bpy.data.objects.new('p%d'%seed,None); C.objects.link(root)
    w=wool[m]; hem=hem or (.2 if woman else r.uniform(.24,.33)); k=H/1.7
    def P(x,y,z):
        lean=hunch*max(0,(z-.5)/.4)**1.6
        q=Vector((x*k,(y+lean)*k,z*H)); piv=.5*H
        if q.z>piv:
            d=q.z-piv; ca,sa=math.cos(bend),math.sin(bend); yy=q.y; q.y=yy*ca+d*sa; q.z=piv+d*ca-yy*sa
        elif sway: q.y+=sway*(piv-q.z)*(1 if q.x>0 else -1)*min(1,abs(q.x)/.08)*.5
        q.z-=drop; return q
    b=bmesh.new(); f=fat
    prof=[(hem,.30,.235),(hem+.1,.285,.22),(.42,.265,.205),(.52,.245,.19),(.60,.23,.175),(.68,.24,.175),(.745,.245,.168),(.79,.232,.15),(.818,.19,.125),(.838,.125,.10),(.855,.092,.09)]
    if boy: prof=[(.36,.21,.165),(.44,.205,.155),(.54,.19,.14),(.62,.185,.135),(.70,.19,.135),(.76,.188,.125),(.795,.165,.11),(.82,.11,.09),(.84,.075,.075)]
    tilt=Matrix.Rotation(-bend,3,'X') if bend else None
    loft(b,[(P(0,0,z),x*k*f,y*k*f,tilt if z>.5 else None,.86) for z,x,y in prof],40)
    sh=(.215 if not boy else .165)*f; hands=[]; armr=[.075,.078,.068,.064,.058]
    if boy: armr=[x*.78 for x in armr]
    for i,s in enumerate((-1,1)):
        mode=arms if isinstance(arms,str) else arms[i]
        top=P(s*sh*.8,0,.8); sho=P(s*(sh+.03),0,.765); ln=.165*H
        if reach and s>0:
            tgt=Vector(reach); mid=(sho+tgt)/2; d=(tgt-sho).length; h=math.sqrt(max(0,(ln*1.04)**2-(d/2)**2)); mid+=Vector((.7,0,-.7)).normalized()*h
            path=smooth_path([top,sho,mid,tgt],5); mode='reach'
        elif swing:
            a,e=swing[i]; el=limb(sho,a+bend*.4,ln); el.x+=s*.045*k; ha=limb(el,a+e+bend*.4,ln*.98); path=smooth_path([top,sho,el,ha],5); mode='down'
        else:
            if mode=='down': pts=[(s*(sh+.035),.0,.76),(s*(sh+.075),-.01,.66),(s*(sh+.085),.02,.55),(s*(sh+.07),.06,.45)]
            elif mode=='pocket': pts=[(s*(sh+.04),-.01,.76),(s*(sh+.11),-.05,.66),(s*(sh+.12),-.03,.57),(s*(sh+.045),.09,.515)]
            elif mode=='desk': pts=[(s*(sh+.04),.02,.74),(s*(sh+.1),.08,.64),(s*(sh+.07),.24,.585),(s*(sh-.05),.36,.60)]
            else: pts=[(s*(sh+.03),0,.755),(s*(sh+.07),.02,.67),(s*(sh+.02),.14,.61),(s*(sh-.08),.2,.62)]
            path=smooth_path([top]+[P(*p) for p in pts],4)
        n=len(path)-1; rr=[]
        for q in range(n+1): t=q/n*4; j=min(3,int(t)); rr.append((armr[j]*(1-t+j)+armr[j+1]*(t-j))*k*(.6+.4*f))
        tube(b,path,rr); hands.append((path[-1],mode))
    finish(b,'coat',w,root,(.0135 if not boy else .011)*vox,.03 if not boy else .022,seed*1.7,H)
    b=bmesh.new(); z0=.825 if not boy else .81; cr=.098 if not boy else .08
    loft(b,[(P(0,y,z0+z),cr*u*k,cr*v*k,tilt) for y,z,u,v in((.005,0,1.25,1.12),(.005,.022,1.1,1.05),(-.002,.05,1.16,1.14),(-.004,.066,1.12,1.12))],32); finish(b,'collar',w,root,.009*vox,.012,seed,H)
    if not sit:
        b=bmesh.new(); bo=bmesh.new(); st=r.uniform(-.05,.05); lx=(.095 if not boy else .078)*k; lr=((.05 if woman else .072) if not boy else .056)*k; L=.235*H
        for i,s in enumerate((-1,1)):
            hip,knee,foot=legs[i] if legs else (s*st*1.3,.02,0)
            o=Vector((s*lx,0,.5*H-drop)); kn=limb(o,hip,L); an=limb(kn,hip-knee,L)
            tube(b,smooth_path([o,kn,an],4),[lr*(1.3-.45*q/8) for q in range(9)])
            M=Matrix.Rotation(foot,3,'X'); q=.86 if boy else 1
            def F(y,z): return an+M@Vector((s*.006,y*k*q,z*k))
            loft(bo,[(F(.05,-.085),.05*k,.135*k*q,M),(F(.05,-.05),.052*k,.132*k*q,M),(F(.012,-.002),.052*k,.085*k,M),(F(-.006,.07),.055*k,.064*k,M)],20)
            sd=(kn-an).normalized(); loft(bo,[(an+sd*.03,.054*k,.062*k),(an+sd*(.2 if boy else .13)*k,.061*k,.066*k)],20)
        finish(b,'legs',wool[0],root,.012*vox,.012,seed,H); finish(bo,'boots',boot,root,.0115*vox)
    hz=.922 if not boy else .915; hr=1 if not boy else .97; u=k*hr
    hd=P(r.uniform(-.012,.012),.028,hz); b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=24,v_segments=16,radius=1); bmesh.ops.scale(b,vec=(.077*u,.096*u,.115*u),verts=b.verts); bmesh.ops.translate(b,vec=hd,verts=b.verts); finish(b,'head',fur if hat!='scarf' else scarfm[0],root,.01*vox)
    T=Matrix.Translation(hd)@Matrix.Rotation(r.uniform(-.12,.12),4,'Y')@Matrix.Rotation(-r.uniform(.05,.22)-bend*.6,4,'X'); b=bmesh.new()
    def L(rows,seg=32): loft(b,[(Vector((x*u,y*u,z*u)),hx*u,hy*u) for x,y,z,hx,hy in rows],seg)
    if hat=='fur': L([(0,-.005,.0,.094,.11),(0,-.005,.03,.103,.118),(0,-.004,.08,.108,.121),(0,0,.135,.102,.114),(0,.004,.16,.075,.086),(0,.004,.168,.03,.035)])
    elif hat=='flaps': L([(0,-.012,-.075,.082,.09),(0,-.012,-.03,.098,.112),(0,-.005,.04,.104,.12),(0,0,.1,.104,.117),(0,.004,.15,.085,.096),(0,.004,.163,.03,.035)])
    elif hat=='fedora':
        L([(0,0,.045,.094,.112),(0,0,.09,.093,.111),(0,.004,.15,.082,.1),(0,.004,.168,.05,.075)]); L([(0,0,.038,.15,.172),(0,0,.046,.153,.176),(0,0,.053,.148,.17)])
    elif hat=='cap': L([(0,0,.04,.092,.11),(0,.01,.07,.12,.138),(0,.015,.1,.115,.135),(0,.01,.12,.05,.06)])
    elif hat=='knit': L([(0,-.004,-.03,.09,.107),(0,-.004,.01,.095,.111),(0,-.004,.05,.093,.109),(0,-.004,.055,.087,.103),(0,0,.1,.078,.092),(0,.002,.135,.045,.055),(0,.002,.147,.012,.015)])
    elif hat=='hair': L([(0,-.012,-.07,.066,.078),(0,-.012,-.03,.084,.1),(0,-.006,.03,.091,.108),(0,-.002,.08,.083,.1),(0,.002,.115,.055,.068),(0,.002,.13,.02,.025)])
    elif hat=='braids':
        L([(0,-.012,-.07,.066,.078),(0,-.012,-.03,.084,.1),(0,-.006,.03,.091,.108),(0,-.002,.08,.083,.1),(0,.002,.115,.055,.068),(0,.002,.13,.02,.025)])
        for s in(-1,1): tube(b,[Vector((s*.06,-.05,-.05))*u,Vector((s*.085,-.085,-.12))*u,Vector((s*.08,-.1,-.24))*u,Vector((s*.075,-.1,-.31))*u],[.028*u,.024*u,.019*u,.01*u])
    elif hat=='scarf':
        L([(0,-.03,-.13,.1,.085),(0,-.018,-.09,.092,.098),(0,-.006,-.04,.09,.108),(0,0,.03,.092,.112),(0,.004,.09,.075,.092),(0,.004,.125,.035,.045)])
        loft(b,[(Vector((0,-.098-.02*t+.045*max(0,.5-t),-.10-.2*t))*u,(.115*(1-t)+.006)*u,.016*u,Matrix.Rotation(1.35,3,'X')) for t in(0,.2,.45,.7,.95)],20)
    b.transform(T); hm=fur if hat in('fur','flaps','hair','braids') else (scarfm[seed%3] if hat=='scarf' else wool[(m+2)%5]); finish(b,'hat',hm,root,.0085*vox,.008 if hat in('scarf','knit') else 0,seed,H,.006 if hat in('fur','flaps') else (.003 if hat in('hair','braids') else 0))
    for (h,mode),s in zip(hands,(-1,1)):
        if mode not in('down','reach','desk'): continue
        b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=14,v_segments=10,radius=1); q=.75 if boy else 1; bmesh.ops.scale(b,vec=(.036*k*q,.045*k*q,.062*k*q),verts=b.verts); off=Vector((0,.01,-.045*k)) if mode=='down' else Vector((0,.03*k,.02*k)); bmesh.ops.translate(b,vec=h+off,verts=b.verts); finish(b,'hand',boot if mode!='reach' else skin,root,.009*vox)
        if bag and bag[0]==s:
            c=h+Vector((s*.01,.02,-.1*k))
            if bag[1]=='bag':
                box(c.x,c.y,c.z-.3*k,.12*k,.36*k,.27*k,leather,.02,root)
                for e in(-.09,.09): curve([(c.x,c.y+e,c.z-.17*k),(c.x,c.y+e*.6,c.z-.03),(c.x,c.y,c.z+.01)],.006,leather,root)
            elif bag[1]=='net': net(c,root,k,len(bag)>2)
    if satchel:
        g=bpy.data.objects.new('satchel',None); C.objects.link(g); g.parent=root; g.location=P(0,-.165,.625); g.rotation_euler=(.06-bend,0,0)
        box(0,-.045,0,.3*k,.115*k,.25*k,leather,.02,g); box(0,-.112*k,.045*k,.31*k,.018,.17*k,leather,.007,g)
        for s in(-1,1): box(s*.085*k,-.126*k,-.02*k,.026*k,.01,.16*k,wood,.003,g); box(s*.085*k,-.134*k,-.07*k,.034*k,.012,.03*k,string,.004,g)
    return root
def curve(pts,rad,m,parent=None):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=rad; cu.bevel_resolution=2; s=cu.splines.new('POLY'); P=smooth_path(pts,6); s.points.add(len(P)-1)
    for q,p in zip(s.points,P): q.co=(*p,1)
    cu.materials.append(m); o=bpy.data.objects.new('c',cu); C.objects.link(o); o.parent=parent; return o
def net(c,root,k,full):
    prof=[(0,.012),(-.1,.03),(-.2,.05),(-.3,.055),(-.36,.03),(-.38,.004)] if not full else [(0,.012),(-.1,.06),(-.2,.13),(-.28,.14),(-.35,.09),(-.38,.01)]
    for d in(-1,1):
        for i in range(9):
            curve([c+Vector((math.cos(2*math.pi*i/9+d*j*.42)*r*k,math.sin(2*math.pi*i/9+d*j*.42)*r*k,z*k)) for j,(z,r) in enumerate(prof)],.0028,string,root)
    if full: 
        b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=20,v_segments=12,radius=1); bmesh.ops.scale(b,vec=(.1,.15,.075),verts=b.verts); bmesh.ops.translate(b,vec=c+Vector((0,0,-.27*k)),verts=b.verts); finish(b,'loaf',bread,root,.012)


def place(o,x,y,rz=0,s=1,z=0): o.location=(x,y,z); o.rotation_euler=(0,0,rz); o.scale=(s,s,s); return o
def clone(o):
    n=bpy.data.objects.new(o.name+'c',None); C.objects.link(n)
    for ch in o.children: c=ch.copy(); C.objects.link(c); c.parent=n
    return n
def grid(fn,x0,x1,y0,y1,nx,ny,m):
    """A ground sheet; fn(x, y) gives its height."""
    b=bmesh.new(); V=[[b.verts.new((x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny,fn(x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny))) for i in range(nx+1)] for j in range(ny+1)]
    for j in range(ny):
        for i in range(nx): b.faces.new((V[j][i],V[j][i+1],V[j+1][i+1],V[j+1][i]))
    me=bpy.data.meshes.new('g'); b.to_mesh(me); b.free()
    for f in me.polygons: f.use_smooth=True
    return obj('ground',me,m)
def wet(name,dry=(.10,.10,.105),scale=.55,cut=.5,tile=0):
    """Asphalt with puddles: dark and smooth where water stands."""
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; k=n.links.new; tc=n.nodes.new('ShaderNodeTexCoord')
    t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=7; mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.55,1.6,1); k(tc.outputs['Object'],mp.inputs['Vector']); k(mp.outputs['Vector'],t.inputs['Vector'])
    r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=cut; r.color_ramp.elements[1].position=cut+.06; k(t.outputs['Fac'],r.inputs['Fac'])
    x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; k(r.outputs['Color'],x.inputs['Factor']); x.inputs['A'].default_value=(*dry,1); x.inputs['B'].default_value=(.012,.012,.014,1); k(x.outputs['Result'],b.inputs['Base Color'])
    g=n.nodes.new('ShaderNodeMapRange'); g.inputs['To Min'].default_value=.55; g.inputs['To Max'].default_value=.06; k(r.outputs['Color'],g.inputs['Value']); k(g.outputs['Result'],b.inputs['Roughness'])
    f=n.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=45; f.inputs['Detail'].default_value=5; k(tc.outputs['Object'],f.inputs['Vector'])
    h=f.outputs['Fac']
    if tile:
        v=n.nodes.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=tile; k(tc.outputs['Object'],v.inputs['Vector']); q=n.nodes.new('ShaderNodeMapRange'); q.inputs['From Max'].default_value=.08; k(v.outputs['Distance'],q.inputs['Value']); a=n.nodes.new('ShaderNodeMath'); a.operation='ADD'; k(q.outputs['Result'],a.inputs[0]); k(f.outputs['Fac'],a.inputs[1]); h=a.outputs[0]
    i=n.nodes.new('ShaderNodeMath'); i.operation='SUBTRACT'; i.inputs[0].default_value=1; k(r.outputs['Color'],i.inputs[1]); u=n.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.015; k(i.outputs[0],u.inputs['Strength']); k(h,u.inputs['Height']); k(u.outputs['Normal'],b.inputs['Normal'])
    return m
def area(x,y,z,sx,sy,e,rot,col=(1,.78,.5)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=rot; return o
def spot(x,y,z,to,e,deg=60,blend=.6,size=.15,col=(1,.85,.65)):
    l=bpy.data.lights.new('s','SPOT'); l.energy=e; l.spot_size=math.radians(deg); l.spot_blend=blend; l.shadow_soft_size=size; l.color=col; o=bpy.data.objects.new('s',l); S.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector(to)-o.location).to_track_quat('-Z','Y').to_euler(); return o
def point(x,y,z,e,size=.1,col=(1,.8,.55)):
    l=bpy.data.lights.new('p','POINT'); l.energy=e; l.shadow_soft_size=size; l.color=col; o=bpy.data.objects.new('p',l); S.collection.objects.link(o); o.location=(x,y,z); return o
def text(s,x,y,z,size,m,rot=(math.pi/2,0,0),bold=True,sx=1,space=1.1):
    t=bpy.data.curves.new('t','FONT'); t.body=s; t.size=size; t.align_x='CENTER'; t.align_y='CENTER'; t.extrude=.004; t.space_character=space
    f='/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if bold else ''); 
    if os.path.exists(f): t.font=bpy.data.fonts.load(f)
    t.materials.append(m); o=bpy.data.objects.new('t',t); C.objects.link(o); o.location=(x,y,z); o.rotation_euler=rot; o.scale=(sx,1,1); return o
def glow(name,col=(1,.72,.42),es=1.2): return mat(name,col,1,emit=col,es=es)
def block(cx,cy,w,fl,rz,lit,seed,depth=10,bare=False):
    """A block of flats made of concrete panels; lit is a set of (column, floor)."""
    root=bpy.data.objects.new('bl',None); C.objects.link(root); root.location=(cx,cy,0); root.rotation_euler=(0,0,rz); H=fl*2.75
    box(0,depth/2,H/2,w,depth,H,conc,0,root); n=int(w/3.1); cw=w/n
    bd,bl,bc=bmesh.new(),bmesh.new(),bmesh.new()
    def add(B,x,y,z,sx,sy,sz):
        g=bmesh.ops.create_cube(B,size=1)['verts']; bmesh.ops.scale(B,vec=(sx,sy,sz),verts=g); bmesh.ops.translate(B,vec=(x,y,z),verts=g)
    for j in range(fl):
        add(bc,0,-.03,j*2.75,w,.08,.09)
        for i in range(n):
            x=-w/2+(i+.5)*cw; z=j*2.75+1.5; add(bl if (i,j) in lit else bd,x,-.01,z,1.5,.06,1.35)
            if not bare: add(bc,x,-.06,z,.06,.06,1.35)
            if i%2 and not bare: add(bc,x,-.55,j*2.75+.75,2.6,.08,.95); add(bc,x,-.3,j*2.75+.25,2.7,.6,.12)
    for i in range(n+1): add(bc,-w/2+i*cw,-.03,H/2,.07,.08,H)
    lm=glow('lit%d'%seed,(1,.66,.32),.7)
    for B,m in((bd,dark),(bl,lm),(bc,conc)): me=bpy.data.meshes.new('q'); B.to_mesh(me); B.free(); obj('q',me,m,root)
    return root
def tree(x,y,h=2.4,r=.11,n=6,lean=.03,m=None):
    m=m or black
    def branch(p,d,l,r,n):
        q=p+d*l; mid=(p+q)/2+Vector((R.uniform(-.05,.05),R.uniform(-.05,.05),0))*l; curve([p,mid,q],r,m)
        if n:
            for _ in range(2 if n>2 else 3): v=(d+Vector((R.uniform(-.7,.7),R.uniform(-.7,.7),R.uniform(-.15,.55)))).normalized(); branch(q,v,l*R.uniform(.62,.82),r*.62,n-1)
    branch(Vector((x,y,0)),Vector((lean,0,1)),h,r,n)
def car(x0,y0,rz):
    """A Romanian saloon of the early 1980s, front towards +x, without a badge. Two people sit inside; only their shapes are seen."""
    cr=bpy.data.objects.new('car',None); C.objects.link(cr); cr.location=(x0,y0,0); cr.rotation_euler=(0,0,rz)
    paint=mat('paint',(.10,.105,.115),.24); chrome=mat('chrome',(.75,.76,.78),.22); glass=mat('glass',(.16,.18,.20),.08); tyre=mat('tyre',(.012,.012,.013),.9); rim=mat('rim',(.42,.43,.45),.35); inside=mat('inside',(.004,.004,.005),1); red=mat('tail',(.30,.01,.01),.2); lens=mat('lens',(.8,.8,.75),.1,emit=(1,.95,.85),es=1.2)
    def lerp(tab,x):
        for (a,u),(b,v) in zip(tab,tab[1:]):
            if a<=x<=b: f=(x-a)/(b-a); f=f*f*(3-2*f) if len(tab)<5 else f; return u+(v-u)*f
        return tab[0][1] if x<tab[0][0] else tab[-1][1]
    TOP=[(-2.13,.80),(-2.05,.875),(-1.9,.895),(-1.3,.925),(.86,.925),(1.0,.905),(1.6,.865),(2.0,.80),(2.12,.70)]; LOW=[(-2.13,.42),(-1.9,.30),(-1.5,.235),(1.6,.235),(1.95,.30),(2.12,.40)]; WID=[(-2.13,.70),(-1.95,.765),(-1.2,.81),(.9,.81),(1.7,.785),(2.0,.755),(2.12,.70)]
    PROF=[(0,0),(.90,0),(.975,.10),(1.0,.34),(1.0,.52),(.985,.60),(.975,.80),(.93,.96),(.86,1.0),(.45,1.022),(0,1.03)]          # across: part of the width, part of the height
    def side(x,z):
        a,b=lerp(LOW,x),lerp(TOP,x); f=(z-a)/(b-a); pts=[(v,u) for u,v in PROF]; return lerp(pts,f)*lerp(WID,x)
    def smooth(b,m,name,sub=0):
        me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
        for q in me.polygons: q.use_smooth=True
        o=obj(name,me,m,cr)
        if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
        return o
    b=bmesh.new(); xs=[-2.13,-2.115,-2.05,-1.95]+[-1.8+i*.1 for i in range(37)]+[1.95,2.05,2.105,2.12]; xs=sorted(set(round(x,3) for x in xs)); rows=[]
    for x in xs:
        z0,z1,w=lerp(LOW,x),lerp(TOP,x),lerp(WID,x); half=[(u*w,z0+v*(z1-z0)) for u,v in PROF]; rows.append([b.verts.new((x,-y,z)) for y,z in half]+[b.verts.new((x,y,z)) for y,z in half[-2:0:-1]])
    n=len(rows[0])
    for p_,q_ in zip(rows,rows[1:]):
        for i in range(n): b.faces.new((p_[i],p_[(i+1)%n],q_[(i+1)%n],q_[i]))
    b.faces.new(rows[0]); b.faces.new(rows[-1][::-1]); body=smooth(b,paint,'body')
    for x in(-1.14,1.30):                                                                             # wheel arches cut out of the body
        b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=48,radius1=.355,radius2=.355,depth=2.2); me=bpy.data.meshes.new('arch'); b.to_mesh(me); b.free(); cut=obj('arch',me,inside,cr); cut.location=(x,0,.315); cut.rotation_euler=(math.pi/2,0,0); cut.hide_render=True; q=body.modifiers.new('a','BOOLEAN'); q.object=cut; q.operation='DIFFERENCE'; q.solver='EXACT'
        box(x,0,.42,.66,1.30,.36,inside,.02,cr)
        for s in(-1,1):
            arch=[(x+.362*math.cos(a),s*(side(x+.362*math.cos(a),max(.30,.315+.362*math.sin(a)))+.004),.315+.362*math.sin(a)) for a in [math.pi*(-.05+1.1*i/20) for i in range(21)]]; o=curve(arch,.011,paint); o.parent=cr
            def disc(r,d,y,m,seg=48,r2=None):
                b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=d); o=smooth(b,m,'wheel'); o.location=(x,s*y,.295); o.rotation_euler=(math.pi/2*s,0,0); q=o.modifiers.new('b','BEVEL'); q.width=min(.02,d*.3); q.segments=3; return o
            disc(.295,.165,.70,tyre); disc(.205,.03,.775,rim); disc(.165,.02,.785,tyre); disc(.150,.03,.785,rim,48,.12); disc(.062,.05,.80,chrome,32,.045)
            for k in range(8): a=k*math.pi/4; b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=16,radius1=.017,radius2=.017,depth=.02); o=smooth(b,inside,'hole'); o.location=(x+.118*math.cos(a),s*.803,.295+.118*math.sin(a)); o.rotation_euler=(math.pi/2,0,0)
    # the cabin: rows from the belt line to the roof
    CAB=[(.90,-1.36,.92,.755),(.95,-1.30,.86,.742),(1.10,-1.17,.67,.690),(1.25,-1.03,.47,.640),(1.345,-.92,.32,.606),(1.385,-.82,.20,.575),(1.41,-.66,.05,.50),(1.425,-.45,-.12,.34)]
    b=bmesh.new(); g=[]
    for z,xa,xb,w in CAB:
        r=.07; g.append([b.verts.new((x,y,z)) for x,y in((xa,-w+r),(xa+r*.6,-w),(xb-r*.6,-w),(xb,-w+r),(xb+.03,0),(xb,w-r),(xb-r*.6,w),(xa+r*.6,w),(xa,w-r),(xa-.03,0))])
    for p_,q_ in zip(g,g[1:]):
        for i in range(10): b.faces.new((p_[i],p_[(i+1)%10],q_[(i+1)%10],q_[i]))
    b.faces.new(g[-1]); cab=smooth(b,paint,'cabin')
    wid=[(z,w) for z,_,_,w in CAB]; wy=lambda z: lerp(wid,z)
    def soft(points,r=.05,n=5):
        out=[]; m=len(points)
        for i in range(m):
            p0,p1,p2=(Vector(points[(i+k)%m]) for k in(-1,0,1)); a=p1+(p0-p1).normalized()*min(r,(p0-p1).length*.4); c=p1+(p2-p1).normalized()*min(r,(p2-p1).length*.4)
            for k in range(n+1): t_=k/n; out.append(a*(1-t_)**2+p1*2*t_*(1-t_)+c*t_*t_)
        return out
    def pane(points,s,m,off,r=.05,edge=True):
        q=[(x,s*(wy(z)+off),z) for x,z in soft(points,r)]; b=bmesh.new(); b.faces.new([b.verts.new(p) for p in q]); me=bpy.data.meshes.new('pane'); b.to_mesh(me); b.free(); obj('pane',me,m,cr)
        if edge: o=curve(q+q[:2],.0075,chrome); o.parent=cr
    for s in(-1,1):
        pane([(.70,.955),(.31,1.325),(-.17,1.345),(-.17,.955)],s,glass,.007); pane([(-.23,.955),(-.23,1.345),(-.74,1.325),(-.90,.955)],s,glass,.007); pane([(-.95,.955),(-.80,1.29),(-.90,1.22),(-1.12,.955)],s,glass,.007,.03)
        for x,k in((.12,1.0),(-.60,.98)):                                                              # two men in hats, only as dark shapes behind the glass
            c=lambda px,pz: (x+px*k,.955+pz*k); pane([c(-.17,0),c(-.16,.07),c(-.07,.125),c(.06,.125),c(.14,.06),c(.15,0)],s,inside,.010,.04,False); pane([c(-.07,.10),c(-.085,.25),c(.075,.25),c(.06,.10)],s,inside,.0104,.05,False); pane([c(-.145,.235),c(-.135,.255),c(.15,.255),c(.16,.232)],s,inside,.0108,.01,False); pane([c(-.085,.24),c(-.07,.335),c(.06,.335),c(.08,.24)],s,inside,.0112,.03,False)
        line=lambda pts,r,m: setattr(curve([(x,s*(side(x,z)+.0015),z) for x,z in pts],r,m),'parent',cr)
        line([(.76,.30+.06*i) for i in range(11)],.0055,inside); line([(-.20,.28+.06*i) for i in range(11)],.0055,inside); line([(-1.0+.0*i,.70+.04*i) for i in range(6)],.0055,inside); line([(.76-.08*i,.285) for i in range(20)],.006,inside)
        [line([(a+(b_-a)*i/12,.60) for i in range(13)],.011,chrome) for a,b_ in((-1.95,-1.53),(-.75,.91),(1.69,1.95))]; line([(-1.32+.1*i,.905) for i in range(23)],.007,chrome)
        for x in(-.08,-.86): box(x,s*(side(x,.79)+.018),.79,.15,.022,.024,chrome,.008,cr)
        box(.70,s*.835,.985,.05,.13,.09,paint,.02,cr); o=curve([(.70,s*.72,.93),(.70,s*.80,.965)],.012,chrome); o.parent=cr
        o=curve([(x,s*(wy(z)+.006),z) for x,z in((.80,.99),(.50,1.24),(.31,1.36),(-.2,1.384),(-.80,1.365),(-1.03,1.24),(-1.24,1.0))],.010,chrome); o.parent=cr
        box(-2.10,s*.60,.665,.09,.20,.19,red,.015,cr); box(2.08,s*.52,.655,.10,.32,.17,lens,.03,cr); box(1.93,s*(side(1.93,.68)),.68,.11,.02,.05,lens,.008,cr); box(-1.92,s*side(-1.92,.47),.465,.42,.05,.105,chrome,.02,cr); box(1.94,s*side(1.94,.46),.455,.38,.05,.105,chrome,.02,cr)
    box(-2.17,0,.465,.09,1.50,.11,chrome,.03,cr); box(2.16,0,.455,.09,1.46,.11,chrome,.03,cr); box(2.10,0,.655,.05,.80,.15,inside,.01,cr)
    o=curve([(.92,.66,.92),(.86,.67,1.55)],.005,chrome); o.parent=cr
    pane_=lambda pts,m: (lambda b:(b.faces.new([b.verts.new(p) for p in pts]),(lambda me:(b.to_mesh(me),b.free(),obj('ws',me,m,cr)))(bpy.data.meshes.new('ws'))))(bmesh.new()); pane_([(.905,-.62,.955),(.905,.62,.955),(.385,.52,1.335),(.385,-.52,1.335)],glass); pane_([(-1.345,-.60,.955),(-1.345,.60,.955),(-1.0,.50,1.315),(-1.0,-.50,1.315)],glass)
    return cr
def fog(density,loc=(0,30,10),size=(140,90,20.4)):
    v=box(*loc,*size,None); m=bpy.data.materials.new('fog'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); s=n.nodes.new('ShaderNodeVolumeScatter'); s.inputs['Density'].default_value=density; s.inputs['Anisotropy'].default_value=.35; n.links.new(s.outputs[0],o.inputs['Volume']); v.data.materials.append(m); return v
def world(col,e):
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; b=W.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=e
def camera(loc,target,lens=None,ortho=None,shift=(0,0),sensor=36):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.sensor_width=sensor
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    if lens: c.lens=lens
    c.shift_x,c.shift_y=shift; S.camera=o; return o
def stage(width_m,height_m=6.,dist=20.,eye=3.,low=-1.1):
    """The side view used while walking: the frame is width_m by height_m at y=0 and the bottom edge is at z=low."""
    o=camera((0,-dist,eye),(0,0,eye)); o.data.lens=36*dist/width_m; o.data.shift_y=(low+height_m/2-eye)/width_m; return o
def curtain_material():
    m=bpy.data.materials.new('curtain'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); a=n.nodes.new('ShaderNodeBsdfTransparent'); d=n.nodes.new('ShaderNodeBsdfTranslucent'); d.inputs[0].default_value=(.25,.25,.26,1); x=n.nodes.new('ShaderNodeMixShader')
    l=n.nodes.new('ShaderNodeLayerWeight'); l.inputs[0].default_value=.5; r=n.nodes.new('ShaderNodeMapRange'); r.inputs['From Max'].default_value=.55; r.inputs['To Min'].default_value=.80; r.inputs['To Max'].default_value=1; n.links.new(l.outputs['Facing'],r.inputs['Value']); n.links.new(r.outputs['Result'],x.inputs[0]); n.links.new(a.outputs[0],x.inputs[1]); n.links.new(d.outputs[0],x.inputs[2]); n.links.new(x.outputs[0],o.inputs[0]); return m
def render(path,w,h,spp,scale=100,clear=False,exposure=.6,bounces=5,threads=8,border=None):
    S.render.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=bounces; c.volume_bounces=1; c.sample_clamp_indirect=3; c.use_adaptive_sampling=True
    r=S.render; r.threads_mode='FIXED'; r.threads=threads; r.resolution_x,r.resolution_y,r.resolution_percentage=w,h,scale; r.film_transparent=clear
    S.view_settings.view_transform='AgX'; S.view_settings.exposure=exposure; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA' if clear else 'RGB'; r.image_settings.color_depth='16' if not clear else '8'; r.filepath=path
    if border: r.use_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=border
    bpy.ops.render.render(write_still=True)
def only(*names):
    """Show these layers to the camera; the others still cast light, shadows and reflections."""
    def walk(o,v):
        o.visible_camera=v
    for n,c in LAYERS.items():
        for o in c.objects: walk(o,n in names)
