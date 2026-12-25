import numpy as np, re
def load(path,step=4):
    t=open(path).read().split('MOTION'); names=[];par=[];off=[];ch=[];st=[];cur=-1;end=False
    for ln in t[0].splitlines():
        w=ln.split()
        if not w: continue
        if w[0] in('ROOT','JOINT'): names.append(w[1]);par.append(cur);off.append([0,0,0]);ch.append([]);cur=len(names)-1
        elif w[0]=='End': end=True
        elif w[0]=='OFFSET' and not end: off[cur]=[float(x) for x in w[1:4]]
        elif w[0]=='CHANNELS': ch[cur]=w[2:]
        elif w[0]=='}':
            if end: end=False
            else: cur=par[cur]
    L=t[1].strip().splitlines(); D=np.array([[float(x) for x in l.split()] for l in [L[2]]+L[2::step] if l.strip()])
    F=len(D);J=len(names);R=np.zeros((F,J,3,3));P=np.zeros((F,J,3));k=0;loc=np.zeros((F,J,3));lr=[]
    def rot(ax,a):
        a=np.radians(a);c,s=np.cos(a),np.sin(a);m=np.zeros((len(a),3,3));i={'X':0,'Y':1,'Z':2}[ax];j,l=(i+1)%3,(i+2)%3
        m[:,i,i]=1;m[:,j,j]=c;m[:,l,l]=c;m[:,j,l]=-s;m[:,l,j]=s;return m
    for j in range(J):
        m=np.broadcast_to(np.eye(3),(F,3,3)).copy();p=np.tile(off[j],(F,1)).astype(float)
        for c in ch[j]:
            v=D[:,k];k+=1
            if c.endswith('position'): p[:,'XYZ'.index(c[0])]=v+ (off[j]['XYZ'.index(c[0])])
            else: m=m@rot(c[0],v)
        if par[j]<0: R[:,j]=m;P[:,j]=p
        else: R[:,j]=R[:,par[j]]@m;P[:,j]=P[:,par[j]]+np.einsum('fab,fb->fa',R[:,par[j]],p)
    return names,par,R,P
