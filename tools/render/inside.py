"""Materials and furniture shared by all the interiors."""
from lib import *
rad=math.radians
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
