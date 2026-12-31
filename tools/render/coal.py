"""Turn renders into charcoal drawings.

RED=1.5 in the environment keeps a red that is washed out by light.

  coal.py page  far.png near.png out_far.webp out_near.webp   scenery in two layers
  coal.py one   in.png out.webp [snow]                        a single picture
  coal.py lift  with.png without.png out.webp                  one object lifted from its place (alpha)
  coal.py photo in.png out.webp                               not a drawing: a grainy photograph taken from far away
  coal.py cut   in.png out.webp                               a cut-out layer (alpha)
  coal.py sheet dir name out.webp                             the frames of one figure, side by side
"""
import os, sys, glob, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
rng=np.random.default_rng(5)
def nz(a): return (a-a.mean())/(a.std()+1e-9)
def load(p): return np.asarray(Image.open(p).convert('RGBA'),np.float32)/255
def paper_tooth(h,w):
    f=lambda s:nz(G(rng.standard_normal((h,w)).astype(np.float32),s)); return nz(f(.7)+.9*f(1.5)+.5*f(3.2))
def lic(theta,sig,n):
    """Noise dragged along a field of directions: the pencil strokes."""
    h,w=theta.shape; N=G(rng.standard_normal((h,w)).astype(np.float32),sig); y,x=np.mgrid[0:h,0:w].astype(np.float32); acc=N.copy(); dx,dy=np.cos(theta).astype(np.float32),np.sin(theta).astype(np.float32)
    for s in(-1,1):
        px,py=x.copy(),y.copy()
        for _ in range(n):
            ix=np.clip(px,0,w-1).astype(np.int32); iy=np.clip(py,0,h-1).astype(np.int32); px+=s*1.6*dx[iy,ix]; py+=s*1.6*dy[iy,ix]
            acc+=N[np.clip(py,0,h-1).astype(np.int32),np.clip(px,0,w-1).astype(np.int32)]
    return nz(acc)
PAPER=np.array([.905,.885,.84],np.float32); COAL=np.array([.035,.035,.042],np.float32); RED=np.array([.76,.05,.055],np.float32)
def draw(rgb,gamma=.90,lohi=None,contour=1.,vignette=0,k=4.6):
    h,w=rgb.shape[:2]; r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]; L=.3*r+.59*g+.11*b
    red=np.clip((r-float(os.getenv('RED',1.9))*np.maximum(g,b)-.03)*14,0,1); red=np.clip(G(red,1.)*1.2,0,1)
    warm=np.clip((r-b)*2.4,0,1)*np.clip((L-.42)*3,0,1)*(1-red)
    lo,hi=lohi or (np.percentile(L,1),np.percentile(L,99.6)); T=np.clip((L-lo)/(hi-lo),0,1)
    T=np.clip(T+.75*(T-G(T,45))+.5*(T-G(T,7)),0,1)**gamma; T=T*T*(3-2*T)*.30+T*.70
    tooth=paper_tooth(h,w); s_=G(T,3); gx,gy=np.gradient(s_,axis=1),np.gradient(s_,axis=0)
    xx,yy,xy=G(gx*gx,9),G(gy*gy,9),G(gx*gy,9); ang=.5*np.arctan2(2*xy,xx-yy)+np.pi/2; coh=np.sqrt((xx-yy)**2+4*xy**2)/(xx+yy+1e-7); st=np.clip(np.sqrt(xx+yy)*60,0,1)*coh
    base=-.95+.25*np.sin(np.arange(w,dtype=np.float32)/420.)[None,:]*np.ones((h,1),np.float32)
    th=.5*np.arctan2(np.sin(2*ang)*st+np.sin(2*base)*(1-st),np.cos(2*ang)*st+np.cos(2*base)*(1-st))
    A=lic(th,.8,13); B=lic(np.full((h,w),.62,np.float32),.95,11); K=lic(th,2.0,18); D=1-T
    mid=np.clip(D*1.5,0,1)*np.clip((1-D)*2.4+.18,0,1)
    ink=D+mid*(.115*A+.07*K+.055*B*np.clip((D-.3)*3,0,1))+.075*tooth*np.clip((1-D)*3,.15,1)*np.clip(D*5,.1,1)
    for s,q in((1.1,3.4),(2.4,2.2)): ink+=np.clip((G(T,s)-G(T,s*1.9))*-q*contour,-.02,.34)*(.8+.18*A)
    ink=ink*.86+G(ink,5)*.14; ink-=np.clip((T-.80)*3,0,1)*(.10+.05*A); ink=np.clip(ink,0,1)
    sg=lambda v:1/(1+np.exp(-(v-.5)*k)); ink=(sg(ink)-sg(0))/(sg(1)-sg(0))
    img=(PAPER+.018*tooth[...,None])*(1-ink[...,None])+COAL*ink[...,None]
    img*=1-(1-np.array([1,.90,.70],np.float32))*(warm*.95)[...,None]
    sh=np.clip(.50+1.9*(G(L,1)-.12)+.5*(L-G(L,9)),.30,1.08)*(1-.10*np.clip(A,-1,2)-.05*tooth); img=img*(1-red[...,None])+RED*sh[...,None]*red[...,None]
    if vignette:
        v=((np.arange(w)/w-.5)[None,:]**2*1.1+(np.arange(h)/h-.5)[:,None]**2*1.2); img*=(1-vignette*np.clip(v-.08,0,1))[...,None]
    return np.clip(img,0,1),tooth,A
def rough(a,tooth,amt=.16):
    """The cut edge follows the tooth of the paper."""
    return np.clip((G(a,.7)-.5+amt*tooth*(a<.995)*(a>.005))*3+.5,0,1)
def save(img,p,a=None,q=74):
    im=(np.clip(img,0,1)*255).astype(np.uint8)
    if a is not None: im[a<=0]=9; im=np.dstack([im,(a*255).astype(np.uint8)])
    Image.fromarray(im).save(p,quality=q,method=6,alpha_quality=70)
if __name__=='__main__':
    m,a=sys.argv[1],sys.argv[2:]
    if m=='page':
        far,near=load(a[0])[...,:3],load(a[1]); al=near[...,3:]; comp=far*(1-al)+near[...,:3]*al
        L=comp@np.array([.3,.59,.11],np.float32); lohi=(np.percentile(L,1),np.percentile(L,99.5))
        f,_,_=draw(far,lohi=lohi); save(f,a[2],q=70); n,t,_=draw(comp,lohi=lohi); save(n,a[3],rough(al[...,0],t),q=72)
    elif m=='one': img,_,_=draw(load(a[0])[...,:3],vignette=.5); save(img,a[1],q=80)
    elif m=='lift':
        from scipy.ndimage import label, binary_fill_holes, binary_opening
        w=load(a[0])[...,:3]; d=np.abs(G(w,(1.2,1.2,0))-G(load(a[1])[...,:3],(1.2,1.2,0))).max(-1)>.035; d=binary_opening(d,iterations=3); lb,n=label(d); d=binary_fill_holes(lb==1+np.argmax([(lb==i).sum() for i in range(1,n+1)]))
        y,x=np.mgrid[0:d.shape[0],0:d.shape[1]]/d.shape[0]*1080; d&=np.abs((x-944)/262)**2.4+np.abs((y-626)/126)**2.4<1      # without its shadow on the board
        img,t,_=draw(w,vignette=.5); save(img,a[2],np.clip(G(d.astype(np.float32),1.2)*2-.6,0,1))
    elif m=='photo':
        w=load(a[0])[...,:3]; im=Image.fromarray((w*255).astype(np.uint8)).resize((960,540),Image.LANCZOS); L=np.asarray(im,np.float32)@np.array([.3,.59,.11],np.float32)/255; h,q=L.shape; L=G(L,.9); lo,hi=np.percentile(L,.5),np.percentile(L,99.7); L=np.clip((L-lo)/(hi-lo),0,1)**.82; L=L*L*(3-2*L)*.5+L*.5
        L+=G(rng.standard_normal((h,q)),.7)*.075; v=((np.arange(q)/q-.5)[None,:]**2+(np.arange(h)/h-.5)[:,None]**2); L*=1-1.1*v; save(np.stack([L*.93+.05,L*.90+.045,L*.84+.04],-1),a[1],q=70)
    elif m=='cut': im=load(a[0]); img,t,_=draw(im[...,:3]*im[...,3:],lohi=(0,.6)); save(img,a[1],rough(im[...,3],t))
    elif m=='sheet':
        fr=[load(p) for p in sorted(glob.glob(f'{a[0]}/{a[1]}_[0-9][0-9].png'))]; out=[];al=[]
        for im in fr:
            c=im[...,:3]*im[...,3:]+.30*(1-im[...,3:]); img,t,_=draw(c,lohi=(.015,.52),gamma=.95,contour=.7); out.append(img); al.append(rough(im[...,3],t))
        A=np.concatenate(al,1); ys=np.where(np.max(np.stack(al),(0,2))>.05)[0]; print(a[1],len(fr),'rows',ys.min(),ys.max()); save(np.concatenate(out,1),a[2],A,q=78)
