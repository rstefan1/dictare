"""Prints where the front of the plinth falls in the picture seen from the window: the transform used by js/scenes/night.js.
Usage: python3 tools/render/window_map.py"""
import numpy as np
eye=np.array([-5.2,-13.2,7.1]); aim=np.array([1.0,2.6,1.6]); lens,sensor=34,36
f=aim-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f)
def p(x,y,z): d=np.array([x,y,z])-eye; s=lens/sensor*1920/(d@f); return np.array([960+d@r*s,540-d@u*s])
# the canvas of the wall: 180*0.902 px per metre in the street view, text origin at (60, 3*size)
x0,z0,y,size=-1.8,1.55,2.18,40; k=180*20/(20+y); a=p(x0,y,z0); b=p(x0+3,y,z0); c=p(x0,y,z0-1); ex=(b-a)/(3*k); ez=(c-a)/k
e,g=a-ex*60-ez*3*size; print([round(float(v),4) for v in (*ex,*ez,e,g)])
