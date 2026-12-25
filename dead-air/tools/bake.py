import vrm,json,sys,os,numpy as np
from vrm import BONES,PAR,HUM22
from PIL import Image,ImageFilter
from scipy import ndimage as ndi
MD='../dl/vrm/m/'; _c={}
def src(n):
    if n not in _c: _c[n]=vrm.load(MD+n+'.glb')
    return _c[n]
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
def ss(a,b,x): t=np.clip((x-a)/(b-a+1e-9),0,1); return t*t*(3-2*t)
AW,AH=2048,3072
LAY=dict(body=(0,0,1024,1024),top=(1024,0,1024,1024),bottom=(0,1024,1024,1024),face=(1024,1024,1024,1024),hair=(0,2048,1024,512),iris=(1024,2048,1024,512),shoes=(0,2560,512,512),lash=(512,2560,512,128),line=(512,2688,512,128),brow=(512,2816,512,128),sw=(512,2944,128,128),mouth=(1024,2560,256,256),white=(1280,2560,256,128))
# the atlas alpha says what a texel is made of, so the shader can light skin, hair and cloth differently
CLOTH,GLOSS,HAIR,SKIN,EYE=255,235,215,195,175
BASE={'m':'Sakurada_Fumiriya','f':'AvatarSample_D_Darkness'}
# ---------- geometry helpers
def cp(p): q=dict(p); q['pos']=p['pos'].copy(); q['nrm']=p['nrm'].copy(); q['uv']=p['uv'].copy(); q['J']=p['J'].copy(); q['W']=p['W'].copy(); q['idx']=p['idx'].copy(); q['morph']={k:v.copy() for k,v in p['morph'].items()}; return q
def pick(n,key,mesh=None): return [cp(p) for p in src(n)['prims'] if key in p['mat'] and (mesh is None or mesh in p['mesh'])]
def blen(b,bones):
    ch=[c for c in PAR if PAR[c]==b and c in bones]; return np.linalg.norm(bones[ch[0]]-bones[b]) if ch else .1
def transfer(p,A,B,girth=1.0):
    if A is B: return p
    M=np.zeros((len(BONES),3));T=np.zeros((len(BONES),3));S=np.ones((len(BONES),3))
    for i,b in enumerate(BONES):
        if b not in A or b not in B: continue
        M[i]=A[b];T[i]=B[b]; r=blen(b,B)/max(blen(b,A),1e-4); r=np.clip(r,.6,1.5); g=girth
        if 'Arm' in b or 'Shoulder' in b or 'Hand' in b: S[i]=[r,g,g]
        elif 'Leg' in b or b in('spine','chest','upperChest','hips','neck'): S[i]=[g,r,g]
        else: S[i]=[g,g,g]
    v=p['pos']; out=np.zeros_like(v)
    for k in range(4): j=p['J'][:,k]; out+=p['W'][:,k:k+1]*(T[j]+S[j]*(v-M[j]))
    p['pos']=out; return p
def reshape(prims,bones,shape):
    new={}; S={}
    for b in BONES:
        if b not in bones: continue
        L,s=shape.get(b,(1,1)); S[b]=np.ones(3)*s if np.isscalar(s) else np.array(s,float)
        pa=PAR[b]; new[b]=bones[b].copy() if pa is None or pa not in new else new[pa]+(bones[b]-bones[pa])*(np.ones(3)*L if np.isscalar(L) else np.array(L,float))
    A=np.array([bones.get(b,np.zeros(3)) for b in BONES]);T=np.array([new.get(b,np.zeros(3)) for b in BONES]);SS=np.array([S.get(b,np.ones(3)) for b in BONES])
    for p in prims:
        v=p['pos'];o=np.zeros_like(v);sc=np.zeros_like(v)
        for k in range(4): j=p['J'][:,k];w=p['W'][:,k:k+1];o+=w*(T[j]+SS[j]*(v-A[j]));sc+=w*SS[j]
        p['pos']=o
        for m in p['morph']: p['morph'][m]=p['morph'][m]*sc
    lo=min(p['pos'][:,1].min() for p in prims)
    for p in prims: p['pos'][:,1]-=lo
    for b in new: new[b][1]-=lo
    return new
def renorm(p):
    v,i=p['pos'],p['idx']; key=np.round(v,4); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
    f=np.cross(v[i[:,1]]-v[i[:,0]],v[i[:,2]]-v[i[:,0]]); n=np.zeros((len(u),3))
    for k in range(3): np.add.at(n,inv[i[:,k]],f)
    n=n[inv]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    if (n*p['nrm']).sum()<0: n=-n
    p['nrm']=n
def puff(p,f): p['pos']=p['pos']+p['nrm']*(f(p['pos']) if callable(f) else f)[...,None] if callable(f) else p['pos']+p['nrm']*f
def keep(p,m):
    t=m[p['idx']].all(1); ix=p['idx'][t]; u,inv=np.unique(ix,return_inverse=True)
    for k in('pos','nrm','uv','J','W'): p[k]=p[k][u]
    p['morph']={a:b[u] for a,b in p['morph'].items()}; p['idx']=inv.reshape(-1,3); return p
# ---------- uv position maps
def posmap(prims,size):
    w,h=size; P=np.zeros((h,w,3),np.float32);N=np.zeros((h,w,3),np.float32);M=np.zeros((h,w),bool);O=np.ones((h,w),np.float32)
    for p in prims:
        uv=p['uv']*[w,h]-.5
        for t in p['idx']:
            a,b,c=uv[t]; x0=max(int(min(a[0],b[0],c[0])),0);x1=min(int(max(a[0],b[0],c[0]))+2,w);y0=max(int(min(a[1],b[1],c[1])),0);y1=min(int(max(a[1],b[1],c[1]))+2,h)
            if x1<=x0 or y1<=y0: continue
            d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(d)<1e-9: continue
            X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l2=1-l0-l1
            q=(l0>=-.02)&(l1>=-.02)&(l2>=-.02); L=np.stack([l0,l1,l2],-1)[q]
            P[Y[q],X[q]]=L@p['pos'][t]; N[Y[q],X[q]]=L@p['nrm'][t]; O[Y[q],X[q]]=L@p['ao'][t]; M[Y[q],X[q]]=1
    d,ix=ndi.distance_transform_edt(~M,return_indices=True); P=P[ix[0],ix[1]];N=N[ix[0],ix[1]];O=O[ix[0],ix[1]]
    return P,N/(np.linalg.norm(N,axis=-1,keepdims=True)+1e-9),M,O
_pm={}
def tone(img,size,amt=1.0,sig=26,k=1):
    """read the folds out of the source texture: soft masks for shadow, deep crease and light"""
    a=np.asarray(img.convert('RGB').resize(size,Image.LANCZOS),float)@[.3,.59,.11]
    al=np.asarray(img.resize(size,Image.LANCZOS))[...,3]>40
    a=np.where(al,a,a[al].mean() if al.any() else 0); b=ndi.gaussian_filter(a,sig*k); s=ndi.gaussian_filter((a-b)**2,sig*1.6*k)**.5+1.5
    z=ndi.gaussian_filter((a-b)/s,1.8*k); e=.16
    return ss(-.62/amt+e,-.62/amt-e,z),ss(-1.55/amt+e,-1.55/amt-e,z),ss(1.05/amt-e,1.05/amt+e,z)
def shade(c,k=1.0,skin=False):
    """anime shadow colour: darker, but richer and turned toward violet (or warm red on skin)"""
    m=np.array([.90,.70,.68] if skin else [.62,.55,.75]); l=(c@[.3,.59,.11])[...,None]; q=l+(c-l)*(1.06 if skin else 1.20)
    return np.clip(c*(1-k)+np.clip(q,0,255)*m*k,0,255)
def occlusion(prims,n=110,res=.011,seed=3):
    """ambient occlusion per vertex, from point-splat depth maps seen from all around"""
    rs=np.random.RandomState(seed); pts=[]
    for p in prims:
        v=p['pos'][p['idx']]; ar=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1)/2; k=np.maximum(1,np.ceil(ar/(res*res*.22)).astype(int)).clip(1,400); t=np.repeat(np.arange(len(v)),k); a=rs.rand(len(t),2); f=a.sum(1)>1; a[f]=1-a[f]; pts.append(v[t,0]+(v[t,1]-v[t,0])*a[:,:1]+(v[t,2]-v[t,0])*a[:,1:])
    pts=np.concatenate(pts); g=np.arange(n)+.5; ph=np.arccos(1-2*g/n); th=np.pi*(1+5**.5)*g; D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
    V=np.concatenate([p['pos'] for p in prims]); N=np.concatenate([p['nrm'] for p in prims]); hit=np.zeros(len(V)); tot=np.zeros(len(V))+1e-6
    for d in D:
        u,w=frame(d); q=np.stack([pts@u,pts@w],1); o=q.min(0); ij=((q-o)/res).astype(int); W=ij.max(0)+3; z=np.full(W[0]*W[1],-9.); np.maximum.at(z,ij[:,0]*W[1]+ij[:,1],pts@d)
        VV=V+N*.009; r=np.stack([VV@u,VV@w],1); r=((r-o)/res).astype(int).clip(0,W-1); c=(N@d).clip(0)*(1.25 if d[1]>0 else .8); see=z[r[:,0]*W[1]+r[:,1]]<VV@d+.012; hit+=c*see; tot+=c
    A=hit/tot; k=0
    for p in prims:
        m=len(p['pos']); a=A[k:k+m].copy(); i=p['idx']
        for _ in range(2):
            s=np.zeros(m);w=np.zeros(m)+1e-6
            for x,y in((0,1),(1,2),(2,0)): np.add.at(s,i[:,x],a[i[:,y]]);np.add.at(w,i[:,x],1);np.add.at(s,i[:,y],a[i[:,x]]);np.add.at(w,i[:,y],1)
            a=a*.5+.5*s/w
        p['ao']=a; k+=m
class Pt:  # painter context
    def __init__(s,P,N,M,B): s.P=P;s.N=N;s.S=np.zeros(P.shape[:2],bool);s.x=P[...,0];s.y=P[...,1];s.z=P[...,2];s.nz=N[...,2];s.nx=N[...,0];s.ny=N[...,1];s.M=M;s.B=B;s.ax=np.abs(s.x)
    def h(s,b): return s.B[b][1]
    def fill(s,m,c): s.C[m]=hexc(c) if isinstance(c,str) else c
# ---------- hair
def frame(d):
    d=d/np.linalg.norm(d); a=np.array([0,1,0.]) if abs(d[1])<.9 else np.array([0,0,1.]); u=np.cross(a,d);u/=np.linalg.norm(u); return u,np.cross(d,u)
def lock(o,d,L,w,g=(0,-.6,0),flat=.42,seg=6,tip=0.02,out=None,curl=0,bone='head',belly=.3):
    """tapered curved anime hair clump; out = surface normal for the flat side"""
    o=np.array(o,float);d=np.array(d,float);d/=np.linalg.norm(d);g=np.array(g,float); pts=[];p=o.copy();st=L/seg;D=d.copy();ring=6
    V=[];U=[];I=[]; n=np.array(out if out is not None else [0,0,1.],float)
    for s in range(seg+1):
        t=s/seg; prof=(np.sin(np.pi*min(1,(t+.18)/(2*(belly+.18))) ) if t<belly else np.cos((t-belly)/(1-belly)*np.pi/2)**.85); r=w*max(prof,tip if t<1 else 0.0)
        side=np.cross(D,n); side/=np.linalg.norm(side)+1e-9; nn=np.cross(side,D)
        for k in range(ring):
            a=2*np.pi*k/ring; V.append(p+side*np.cos(a)*r+nn*np.sin(a)*r*flat); U.append([abs(np.cos(a/2+.0)) ,t])
        p=p+D*st; D=D+g*(st/max(L,1e-3))*1.0+ (np.cross(D,[0,1,0])*curl*st*8 if curl else 0); D/=np.linalg.norm(D)
    for s in range(seg):
        for k in range(ring):
            a=s*ring+k;b=s*ring+(k+1)%ring;c=a+ring;e=b+ring; I+=[[a,c,b],[b,c,e]]
    return np.array(V),np.array(U),np.array(I),bone
def join(parts,mat='hair',uvr=None):
    V=[];U=[];I=[];J=[];o=0;rs=np.random.RandomState(4)
    for q in parts:
        v,u,i,b=q[:4]; V.append(v);uu=np.array(u,float); 
        if mat=='hair': uu[:,0]=(rs.rand()*.7+uu[:,0]*.28)
        U.append(uu);I.append(i+o);o+=len(v)
        if isinstance(b,str): J.append(np.full(len(v),BONES.index(b)))
        else: J.append(b)
    V=np.concatenate(V);J=np.concatenate(J); JJ=np.zeros((len(V),4),int);JJ[:,0]=J;W=np.zeros((len(V),4));W[:,0]=1
    if mat=='hair':
        k=0;I2=[]
        for q in parts:
            v,i=q[0],np.array(q[2]);vol=np.einsum('ij,ij->i',v[i[:,0]]-v.mean(0),np.cross(v[i[:,1]]-v.mean(0),v[i[:,2]]-v.mean(0))).sum();I2.append((i[:,::-1] if vol<0 else i)+k);k+=len(v)
        I=I2
    else:
        k=0;I2=[]
        for q in parts:
            v,i=q[0],np.array(q[2]);c=v.mean(0);nr=np.cross(v[i[:,1]]-v[i[:,0]],v[i[:,2]]-v[i[:,0]]);vol=np.einsum('ij,ij->i',v[i[:,0]]-c,nr).sum();I2.append((i[:,::-1] if vol<0 else i)+k);k+=len(v)
        I=I2
    p=dict(mesh='acc',mat=mat,pos=V,nrm=np.zeros_like(V),uv=np.concatenate(U),J=JJ,W=W,idx=np.concatenate(I),morph={},tex=None)
    i=p['idx'];f=np.cross(V[i[:,1]]-V[i[:,0]],V[i[:,2]]-V[i[:,0]]);n=np.zeros_like(V)
    for k in range(3): np.add.at(n,i[:,k],f)
    p['nrm']=n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9); return p
class Head:
    def __init__(s,prims):
        f=[p for p in prims if 'Face_00_SKIN' in p['mat']][0]['pos']; b=[p for p in prims if 'Body_00' in p['mat']][-1]['pos']
        s.top=max(f[:,1].max(),b[:,1].max()); s.eye=np.mean([p for p in prims if 'EyeIris' in p['mat']][0]['pos'][:,1]); s.chin=f[:,1].min(); s.front=f[:,2].max(); s.back=b[:,2].min(); s.wx=f[:,0].max()
        s.R=np.array([s.wx*1.0,(s.top-s.eye)*1.0,(s.front-s.back)/2*.93]); s.c=np.array([0,s.eye,(s.front+s.back)/2]); s.u=s.top-s.eye
    def pt(s,th,ph,k=1.0):
        th,ph=np.radians(th),np.radians(ph); d=np.array([np.sin(th)*np.cos(ph),np.sin(ph),np.cos(th)*np.cos(ph)]); return s.c+s.R*d*k,d
def surf(H,th,ph,k):
    t=np.radians(th); 
    if ph>=0: p=np.radians(ph); return H.c+H.R*np.array([np.sin(t)*np.cos(p),np.sin(p),np.cos(t)*np.cos(p)])*k
    return H.c+H.R*np.array([np.sin(t)*k,ph/90*1.57,np.cos(t)*k])
def wrap(H,p0,p1,w,k0=1.04,k1=1.10,flat=.38,seg=8,flick=(0,0,0),tip=.0,belly=.45,bow=0,lead=0):
    """hair clump that hugs the skull from p0 to p1 (azimuth, elevation)"""
    V=[];U=[];I=[];ring=6; C=[]
    for s in range(seg+1):
        t=s/seg; e=t*t; q=surf(H,p0[0]+(p1[0]-p0[0])*t**1.3,p0[1]+(p1[1]-p0[1])*t,k0+(k1-k0)*t+bow*np.sin(np.pi*t)); C.append(q+np.array(flick)*H.u*max(0,t-.45)**1.6*2.6)
    C=np.array(C); ctr=H.c+np.array([0,-.02,0])
    for s in range(seg+1):
        t=s/seg; D=C[min(s+1,seg)]-C[max(s-1,0)]; D/=np.linalg.norm(D)+1e-9; n=C[s]-ctr; n-=D*n.dot(D); n/=np.linalg.norm(n)+1e-9; side=np.cross(D,n)
        prof=(.55+.45*np.sin(np.pi/2*min(1,t/belly))) if t<belly else np.cos((t-belly)/(1-belly)*np.pi/2)**.8; r=w*max(prof,tip)
        for k in range(ring):
            a=2*np.pi*k/ring; V.append(C[s]+side*np.cos(a)*r+n*np.sin(a)*r*flat); U.append([abs(np.cos(a/2)),t])
    for s in range(seg):
        for k in range(ring): a=s*ring+k;b=s*ring+(k+1)%ring;c=a+ring;e=b+ring; I+=[[a,c,b],[b,c,e]]
    return np.array(V),np.array(U),np.array(I),'head'
def dome(H,k=1.055,front=52,side=18,back=-28):
    V=[];U=[];I=[];n=30;m=9
    for i in range(n):
        th=360*i/n; d=abs((th+180)%360-180); lo=front+(side-front)*ss(40,68,d)+(back-side)*ss(80,112,d)
        for j in range(m): ph=lo+(90-lo)*j/(m-1); V.append(surf(H,th,ph,k+(.03 if j else 0))); U.append([i/n*3%1,.5+.4*(1-j/(m-1))])
    for i in range(n):
        for j in range(m-1): a=i*m+j;b=((i+1)%n)*m+j; I+=[[a,b,a+1],[b,b+1,a+1]]
    return np.array(V),np.array(U),np.array(I),'head'
def hair(style,H,rs):
    u=H.u;L=[]; A=np.array; add=lambda *a,**k: L.append(lock(*a,**k)); J=lambda x,j=.12: x*(1+rs.uniform(-j,j)); R=lambda a: rs.uniform(-a,a)
    def W(th0,ph0,th1,ph1,w,k0=1.05,k1=1.12,**k): L.append(wrap(H,(th0+R(2),ph0),(th1+R(2),ph1+R(3)),w*u,k0,k1,**k))
    def out(ths,ph,ln,w,dirf,g,k=.99,jit=.15,**kw):
        for th in ths:
            o,n=H.pt(th+R(3),ph+R(3),k); add(o,dirf(np.radians(th),n),ln*u*J(1,jit),w*u*J(1,.1),g=g(np.radians(th)) if callable(g) else g,out=n,**kw)
    def crown(w=.30,n=14,lo=8,k=1.09):
        for i in range(n):
            th=360*i/n
            if abs((th+180)%360-180)<58: continue
            W(th*.0+th,84,th,lo+R(6),w,1.06,k)
    def nape(l=-40,w=.26,k=1.04):
        for th in np.linspace(105,255,9): W(th,22,th,l+R(8),w,1.06,k)
    if style!='old': L.append(dome(H))
    if style=='spiky':
        crown(.30,18,-4,1.12); nape(-58,.23,1.14); nape(-34,.24,1.2)
        for th0,th1,ph,w,k in((-16,-66,2,.20,1.24),(-12,-48,12,.21,1.30),(-7,-30,6,.19,1.30),(-3,-14,17,.19,1.33),(2,3,9,.17,1.32),(7,20,18,.19,1.33),(11,36,8,.20,1.30),(17,56,10,.20,1.24)): W(th0,84,th1,ph,w,1.08,k,bow=.16,flick=(np.sign(th1)*.05,.02,.03))
        for s in(-1,1):
            W(s*42,70,s*72,-16,.17,1.06,1.12,bow=.06); W(s*52,64,s*86,-26,.20,1.07,1.20,bow=.08,flick=(s*.12,.02,-.05)); W(s*66,60,s*104,-34,.22,1.08,1.26,bow=.08,flick=(s*.14,.03,-.10))
            W(s*30,80,s*84,18,.24,1.10,1.34,bow=.16,flick=(s*.22,.14,-.10)); W(s*44,78,s*112,8,.26,1.10,1.38,bow=.16,flick=(s*.22,.12,-.18))
        sw=lambda up,bk:(lambda t,n:n*.9+A([np.sin(t)*.25,up,bk]))
        out(np.linspace(110,250,8),18,1.05,.27,sw(.05,-.35),(0,-.9,-.1),jit=.25); out(np.linspace(100,260,8),40,1.20,.30,sw(.28,-.45),(0,-1.0,-.2),jit=.25)
        out(np.linspace(80,280,8),62,1.18,.31,sw(.35,-.65),(0,-1.1,-.45),jit=.28); out(np.linspace(-70,70,7),70,1.02,.27,sw(.52,-.75),(0,-1.2,-.8),jit=.25); out(np.linspace(0,300,6),82,1.05,.29,sw(.4,-.7),(0,-1.2,-.5),jit=.25)
    elif style=='feather':
        crown(.33,14,0,1.18)
        for th0,th1,ph in((-14,-66,8),(-8,-46,20),(0,-20,24),(4,14,22),(10,38,12),(16,62,4)): W(th0,84,th1,ph,.26,1.10,1.38,bow=.2,flick=(np.sign(th1)*.12,.05,.02))
        for s in(-1,1):
            for th,ph1,k1,fx in((60,-40,1.5,.35),(76,-70,1.55,.3),(92,-95,1.5,.35),(108,-110,1.45,.25)): W(s*th*.7,74,s*th,ph1,.30,1.1,k1,bow=.18,flick=(s*fx,.06,-.05),seg=9)
        out(np.linspace(112,248,8),46,2.5,.36,lambda t,n:n*1.0+A([0,.25,-.1]),(0,-1.9,.15),jit=.2,seg=8); out(np.linspace(112,248,8),12,2.4,.34,lambda t,n:n*.6+A([0,-.6,0]),(0,-.5,.1),jit=.2,seg=8)
        out(np.linspace(0,315,8),78,1.15,.36,lambda t,n:n+A([np.sin(t)*.7,.1,np.cos(t)*.6-.2]),(0,-1.8,0))
    elif style=='long':
        crown(.30,16,-10,1.10)
        for th0,th1,ph in((-8,-60,-4),(-6,-42,12),(-3,-24,20),(3,24,20),(6,42,12),(8,60,-4)): W(th0,84,th1,ph,.20,1.07,1.20,bow=.09)
        for s in(-1,1): W(s*40,70,s*72,-150,.20,1.06,1.16,seg=11); W(s*52,66,s*84,-215,.23,1.06,1.18,seg=12)
        for th in np.linspace(96,264,13): W(th,76,th,-285+R(30),.33,1.07,1.22,seg=14,belly=.6)
        for th in np.linspace(108,252,9): W(th,40,th,-255+R(30),.33,1.03,1.05,seg=13,belly=.6)
    elif style=='pomp':
        nape(-46,.24,1.05)
        for x in np.linspace(-1,1,8):
            o=surf(H,x*48,50,1.02); add(o,[x*.22,.75,1.0],u*1.95,u*.34,g=(0,-.2,-2.3),out=[0,1,-.4],flat=.85,seg=10,tip=.35,belly=.5)
        for x in np.linspace(-1,1,6):
            o=surf(H,x*60,64,1.02); add(o,[x*.25,1.0,.55],u*1.4,u*.36,g=(0,-1.2,-2.0),out=[0,1,0],flat=.8,seg=8,belly=.5)
        for s in(-1,1):
            for ph in(56,42,28,14): W(s*48,ph,s*150,ph-6,.22,1.06,1.16,bow=.06)
            W(s*62,20,s*66,-40,.12,1.05,1.05)
        for th in np.linspace(120,240,7): W(th,80,th,0,.3,1.08,1.1)
    elif style=='mohawk':
        L.clear()
        for i,ph in enumerate(np.linspace(40,178,14)):
            for s in(-1,0,1): o,n=H.pt(0,ph,.96); add(o+A([s*u*.12,0,0]),n+A([s*.08,.22,0]),u*(1.7-.35*abs(i-5)/6)*J(1-.1*abs(s),.06),u*.25,g=(0,-.1,-.25),out=[1,0,0],flat=.5,belly=.35)
    elif style=='slick':
        nape(-38,.24,1.04)
        for th in np.linspace(-52,52,10): W(th,50,th*2.4 if abs(th)>20 else th*1.4,128 if abs(th)<30 else 60,.22,1.05,1.12,bow=.10)
        for s in(-1,1):
            for ph in(52,38,24,10): W(s*52,ph,s*165,ph-8,.24,1.05,1.09)
            W(s*62,16,s*66,-22,.1,1.05,1.04)
        for th in np.linspace(100,260,9): W(th,82,th,0,.3,1.07,1.08)
        W(4,54,-16,12,.07,1.06,1.18)
    elif style=='bob':
        for th in np.linspace(-52,52,10): W(th*.35,86,th,17,.24,1.09,1.13,tip=.45,belly=.6)
        for th in np.linspace(60,300,19): W(th,84,th,-88+18*np.cos(np.radians(th)),.30,1.09,1.12,tip=.30,belly=.7,flick=(-np.sin(np.radians(th))*.10,0,-np.cos(np.radians(th))*.06))
    elif style=='pony':
        for th in range(66,300,16): W(th,14,180,58,.24,1.05,1.09,bow=.02)
        for th0,th1,ph in((-10,-56,6),(-6,-36,20),(-2,-14,24),(3,10,18),(8,34,22),(12,56,6)): W(th0,82,th1,ph,.19,1.07,1.18,bow=.08)
        for th in np.linspace(-60,60,8): W(th,58,180-th*.2,66,.26,1.06,1.08)
        for s in(-1,1): W(s*54,40,s*72,-74,.12,1.06,1.12)
        o=H.pt(180,58,1.05)[0]
        for i in range(9): a=i/9*2*np.pi; add(o,[np.sin(a)*.55,.75+.2*np.cos(a),-.9],u*rs.uniform(2.3,3.1),u*.3,g=(np.sin(a)*.2,-2.0,.15),out=[0,.5,-1],seg=9)
    elif style=='perm':
        for ph in range(-8,95,16):
            n=max(1,int(16*np.cos(np.radians(max(ph,0)))))
            for i in range(n):
                th=360*i/n+ph*3; d=abs((th+180)%360-180)
                if ph<34 and d<66: continue
                L.append(ball(surf(H,th,ph,1.07),u*.27*J(1,.12),'head'))
    elif style=='old':
        for th in np.linspace(72,288,15): W(th,20,th,-130+R(20),.24,1.03,1.16,seg=9)
        o=surf(H,180,86,1.12); L.append(ball(o,u*.27,'head'))
        for th in range(60,310,18): W(th,24,180,84,.26,1.03,1.07)
        for x in np.linspace(-1,1,7): add([x*H.wx*.42,H.chin+u*.24,H.front-u*.12-abs(x)*u*.28],[x*.15,-1,.25],u*(2.1-abs(x)*.9),u*.19,g=(0,-.3,-.25),out=[0,0,1],seg=7)
        for s in(-1,1): add([s*.008,H.eye-u*.42,H.front+u*.01],[s*.9,-.4,.15],u*.95,u*.09,g=(-s*.3,-1.4,-.2),out=[0,0,1])
    elif style=='short':
        crown(.28,14,6,1.08); nape(-34,.2,1.03)
        for i,th in enumerate(np.linspace(-50,50,7)): W(th*.3-14,80,th+8,28+R(6),.2,1.08,1.18,bow=.08)
        out(np.linspace(0,330,10),68,.7,.27,lambda t,n:n+A([.2,.4,-.1]),(0,-.9,0),jit=.3)
        for s in(-1,1): W(s*60,30,s*66,-18,.12,1.05,1.05)
    return L
def ball(o,r,bone,n=6,sq=(1,1,1),uv=(.5,.3)):
    V=[];I=[];U=[]
    for i in range(n+1):
        for j in range(n*2):
            a=np.pi*i/n;b=np.pi*j/n; V.append(np.array(o)+r*np.array(sq)*[np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)]); U.append([abs(j/n-1)*1.0,.12+.62*i/n])
    for i in range(n):
        for j in range(n*2): a=i*n*2+j;b=i*n*2+(j+1)%(n*2);I+=[[a,b,a+n*2],[b,b+n*2,a+n*2]]
    return np.array(V),np.array(U),np.array(I),bone
SW=16
def swuv(i,n): return np.tile([((i%4)+.5)/4,((i//4)+.5)/4],(n,1))
def box(c,s,sw,bone,R=None):
    s=np.array(s)/2;V=[];I=[]
    for ax in range(3):
        for sg in(-1,1):
            o=len(V);a,b=(ax+1)%3,(ax+2)%3
            for p,q in((-1,-1),(1,-1),(1,1),(-1,1)):
                v=np.zeros(3);v[ax]=sg*s[ax];v[a]=p*s[a]*sg;v[b]=q*s[b];V.append(v)
            I+=[[o,o+1,o+2],[o,o+2,o+3]]
    V=np.array(V); V=V@R.T if R is not None else V; return V+np.array(c),swuv(sw,len(V)),np.array(I),bone
def ringstrip(c,rx,rz,h,sw,bone,a0=0,a1=360,n=28,th=.008,tilt=0,flare=0):
    V=[];I=[];full=a1-a0>=360;m=n+1
    for i in range(m):
        a=np.radians(a0+(a1-a0)*i/n);d=np.array([np.sin(a),0,np.cos(a)])
        for (k,y) in((0,-1),(1,-1),(1,1),(0,1)): V.append(np.array(c)+[d[0]*(rx+k*th+(flare if y>0 else 0)),y*h/2+tilt*d[2],d[2]*(rz+k*th+(flare if y>0 else 0))])
    for i in range(n):
        for k in range(4): a=i*4+k;b=i*4+(k+1)%4;I+=[[a,a+4,b],[b,a+4,b+4]]
    V=np.array(V);return V,swuv(sw,len(V)),np.array(I),bone
# ---------- face
def face80(prims,sex,o):
    eye=np.mean([p for p in prims if 'EyeIris' in p['mat']][0]['pos'][:,1]); mouth=np.mean([p for p in prims if 'FaceMouth' in p['mat']][0]['pos'][:,1]); sk=[p for p in prims if 'Face_00_SKIN' in p['mat']][0]['pos']; chin=sk[:,1].min(); 
    es,jaw,nar,tilt=min(1.12,o.get('eye',.84 if sex=='f' else .78)+.20),1+(o.get('jaw',1.12 if sex=='f' else 1.18)-1)*.72,o.get('narrow',.95),o.get('tilt',.10)
    fr=sk[:,2].max(); ez=fr-.03
    def warp(v):
        q=v.copy(); dy=v[:,1]-eye; w=np.exp(-(dy/.030)**2)*ss(ez-.045,ez-.01,v[:,2])
        q[:,1]=eye+dy*(1-w*(1-es))+w*tilt*(np.abs(v[:,0])-.034)
        lo=ss(0,-(eye-chin),dy); q[:,1]-= (eye-chin)*(jaw-1)*lo*1.0
        q[:,0]*=1-(1-nar)*ss(0,1,(eye-v[:,1])/(eye-chin)); ex=.033; wx=np.exp(-((np.abs(v[:,0])-ex)/.024)**2)*w; q[:,0]+=np.sign(v[:,0])*(np.abs(v[:,0])-ex)*wx*max(0,es-.86)*.55
        # sharper nose bridge
        n=np.exp(-(v[:,0]/.012)**2)*np.exp(-((v[:,1]-(eye*.42+mouth*.58))/.012)**2)*ss(ez,fr,v[:,2]); q[:,2]+=n*.006
        return q
    for p in prims:
        base=warp(p['pos'])
        for m in p['morph']: p['morph'][m]=warp(p['pos']+p['morph'][m])-base
        p['pos']=base
        if 'FaceBrow' in p['mat']:
            for s in(-1,1):
                k=p['pos'][:,0]*s>0; c=p['pos'][k].mean(0); f=o.get('brow',1.25 if sex=='f' else 1.9); q=p['pos'][k]; q[:,1]=c[1]+(q[:,1]-c[1])*f-o.get('browy',.006); q[:,1]-=o.get('scowl',.12)*(c[0]*s-q[:,0]*s)*1.0; q[:,2]+=.0015; p['pos'][k]=q
def irisimg(c,size=(1024,512)):
    k=2; W,H=size[0]*k,size[1]*k; Y,X=np.mgrid[0:H,0:W].astype(np.float32); im=np.zeros((H,W,4),np.float32); base=hexc(c); lt=np.minimum(255,base*1.25+62); dk=base*.30+np.array([6,4,22])
    im[...,:3]=dk*.5
    for cx in(.247,.763):
        dx=(X/W-cx)/.128;dy=(Y/H-.50)/.30;r=np.hypot(dx,dy);m=r<1; an=np.arctan2(dy,dx)
        g=ss(-.75,.80,dy)[...,None]; col=dk*(1-g)+base*g; ray=(.5+.5*np.sin(an*23+np.sin(an*7)*2))*ss(.35,.55,r)*ss(1.0,.75,r); col=col+(lt-col)*(ray*.34*ss(-.2,.6,dy))[...,None]
        glow=ss(.86,.50,np.hypot(dx*.95,(dy-.42)/.85))[...,None]; col=col+(lt-col)*glow*.72
        pu=ss(.40,.33,np.hypot(dx,dy*.86))[...,None]; col=col*(1-pu)+np.array([10,7,24.])*pu
        rim=ss(.80,.94,r)[...,None]; col=col*(1-rim)+dk*.55*rim; lid=ss(-.36,-.58,dy+.10*dx*dx)[...,None]; col=col*(1-.55*lid)
        for hx,hy,rx,ry in((-.34,-.40,.29,.27),(.36,.44,.15,.13),(.10,-.62,.09,.08)): h=ss(1.08,.92,np.hypot((dx-hx)/rx,(dy-hy)/ry))[...,None]; col=col*(1-h)+255*h
        im[m,:3]=col[m]; im[m,3]=EYE
    q=Image.fromarray(im.clip(0,255).astype(np.uint8)); rgb=q.convert('RGB').resize(size,Image.BOX); rgb.putalpha(q.getchannel('A').resize(size,Image.BOX)); return rgb
def recolor(img,c,size,th=90):
    a=np.asarray(img.resize(size,Image.LANCZOS)).astype(float);o=np.zeros_like(a);o[...,:3]=hexc(c);o[...,3]=np.clip((a[...,3]-th)*6+110,0,EYE);return Image.fromarray(o.astype(np.uint8))
def hairimg(base,hi,sh,size=(1024,512)):
    """long strands, dark roots and tips, and a broken ring of light"""
    rs=np.random.RandomState(2); k=2; W,H=size[0]*k,size[1]*k; Y,X=np.mgrid[0:H,0:W].astype(np.float32); X/=W; Y/=H; b,h_,d=hexc(base),hexc(hi),hexc(sh)
    def nz(s): z=ndi.gaussian_filter1d(rs.rand(W),s*k,mode='wrap'); return (z-z.mean())/z.std()
    w=(Y*0+nz(14)[None]); f=nz(1.6)[None]; f2=nz(4)[None]; f3=nz(.8)[None]
    c=np.zeros((H,W,3),np.float32)+b; mix=lambda c,t,m: c*(1-m[...,None])+t*m[...,None]
    c=mix(c,d,.75*ss(.16,.0,Y+.025*f2)); c=mix(c,d,.85*ss(.58,.98,Y+.07*f2)); c=mix(c,d,.62*ss(.75,1.0,f2+.35*f)*ss(.05,.3,Y)); c=mix(c,d*.8,.8*ss(1.35,1.6,f)*ss(.1,.35,Y))
    c=mix(c,b*.55+h_*.45,.55*ss(.7,1.2,-f2)*ss(.2,.4,Y)*ss(.9,.6,Y))
    y0=.27+.030*w+.022*f2; up=.050+.030*np.abs(f)+.018*np.abs(f3); m=ss(y0-up-.012,y0-up+.006,Y)*ss(y0+up*1.5+.03,y0+up*1.5,Y); c=mix(c,h_,.92*m*ss(-1.5,-1.2,-f)); c=mix(c,h_*.45+140,.7*m*ss(.35,.7,-f2)*ss(up*.5,up*.2,np.abs(Y-y0)))
    c=mix(c,b*.45+h_*.55,.6*ss(.50,.52,Y+.03*f)*ss(.60,.57,Y+.03*f)*ss(.5,.8,f2))
    im=Image.fromarray(c.clip(0,255).astype(np.uint8)).resize(size,Image.LANCZOS); im.putalpha(HAIR); return im
