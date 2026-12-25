import bvh,json,sys,os,numpy as np
from scipy.spatial.transform import Rotation as Rn
MAP=[('hips','Hips'),('spine','LowerBack'),('chest','Spine'),('upperChest','Spine1'),('neck','Neck'),('head','Head')]
for s,S in(('left','Left'),('right','Right')): MAP+=[(s+'Shoulder',S+'Shoulder'),(s+'UpperArm',S+'Arm'),(s+'LowerArm',S+'ForeArm'),(s+'Hand',S+'Hand')]
for s,S in(('left','Left'),('right','Right')): MAP+=[(s+'UpperLeg',S+'UpLeg'),(s+'LowerLeg',S+'Leg'),(s+'Foot',S+'Foot'),(s+'Toes',S+'ToeBase')]
NM=[m[0] for m in MAP]; PA=[-1,0,1,2,3,4, 3,6,7,8, 3,10,11,12, 0,14,15,16, 0,18,19,20]
MIR=[NM.index(n.replace('left','#').replace('right','left').replace('#','right')) for n in NM]
_c={}
def clip(f):
    if f not in _c:
        n,p,R,P=bvh.load(f'../dl/bvh/{f}.bvh'); T0=R[0].copy(); leg=np.linalg.norm(P[5,n.index('LeftUpLeg')]-P[5,n.index('LeftLeg')])+np.linalg.norm(P[5,n.index('LeftLeg')]-P[5,n.index('LeftFoot')]); U=leg*1.185; W=np.stack([R[:,n.index(s)]@T0[n.index(s)].T for _,s in MAP],1); hip=P[0,0,1]-P[0,n.index('LeftFoot'),1]+.0
        _c[f]=(W[1:],P[1:,0]/U,{e:P[1:,n.index(e)]/U for e in('LeftHand','RightHand','LeftFoot','RightFoot','LeftUpLeg','RightUpLeg','Head')})
    return _c[f]
def ry(a): return Rn.from_euler('y',a).as_matrix()
def cut(f,a,b,yaw=None,mir=False):
    W,H,E=clip(f); W=W[a:b+1].copy();H=H[a:b+1].copy()
    if yaw is not None: r=ry(-yaw); W=r@W; H=H@r.T
    if mir: S=np.diag([-1,1,1.]); W=S@W[:,MIR]@S; H=H*[-1,1,1]
    H=H-[H[0,0],0,H[0,2]]
    return W,H
def aim(f,c,e): W,H,E=clip(f); d=E[e][c]-H[c]; return np.arctan2(d[0],d[2])
def fac(f,c): W,H,E=clip(f); v=E['LeftUpLeg'][c]-E['RightUpLeg'][c]; w=np.cross(v,[0,1,0]); return np.arctan2(w[0],w[2])
OUT={};BIN=b''
REF=json.load(open('../game/chars/ren.json')); RB={b[0]:np.array(b[2]) for b in REF['bones']}; RH=RB['hips'][1]
RO=np.array([RB[n]-(RB[NM[PA[i]]] if PA[i]>=0 else RB[n]) for i,n in enumerate(NM)])/RH
RAD=np.array([.10,.08,.10,.10,.05,.02,.05,.05,.04,.04,.05,.05,.04,.04,.06,.05,.105,.03,.06,.05,.105,.03])
AIR={'jump','jkick','jspin','knee','flip','cart','fall_front'}
def ground(name,W,H):
    F=len(W);P=np.zeros((F,22,3))
    for j in range(22): P[:,j]=H if PA[j]<0 else P[:,PA[j]]+np.einsum('fab,b->fa',W[:,PA[j]],RO[j])
    lo=(P[:,:,1]-RAD).min(1); H=H.copy()
    if name in AIR: H[:,1]-=min(lo[0],lo[-1]) ; H[:,1]=np.maximum(H[:,1],H[:,1]-lo.clip(max=0)*0)
    else:
        k=np.ones(5)/5; l=np.convolve(np.pad(lo,2,'edge'),k,'valid') if F>5 else lo; H[:,1]-=l
    return H
def put(name,W,H,**k):
    global BIN
    H=ground(name,W,H); L=W.copy()
    for j in range(22):
        if PA[j]>=0: L[:,j]=np.swapaxes(W[:,PA[j]],1,2)@W[:,j]
    q=Rn.from_matrix(L.reshape(-1,3,3)).as_quat().reshape(len(W),22,4)
    for i in range(1,len(q)): s=np.sign((q[i]*q[i-1]).sum(-1,keepdims=True));s[s==0]=1;q[i]*=s
    o=len(BIN);BIN+=np.round(q*32767).astype('<i2').tobytes()+np.round(np.clip(H,-4,4)*8000).astype('<i2').tobytes(); OUT[name]=dict(o=o,n=len(W),**k)
def strike(name,f,c,e,pre,post,mir=False,yawoff=0,**k):
    W,H,E=clip(f); r=lambda i: np.linalg.norm((E[e][i]-H[i])[[0,2]]); m=r(c)
    if 'Hand' in e and not k.pop('exact',0):
        while c>8 and r(c-1)>.97*m: c-=1
    a=max(0,c-pre);W,H=cut(f,a,c+post,aim(f,c,e)+yawoff,mir); put(name,W,H,c=c-a,**k)
def seg(name,f,a,b,face=None,mir=False,**k): W,H=cut(f,a,b,fac(f,a if face is None else face),mir);put(name,W,H,**k)
def pose(name,f,c,mir=False,off=0): W,H=cut(f,c,c,fac(f,c)+off,mir);put(name,W,H)
def loop(name,f,lo,hi,a=10,b=None,mv=0,act=0,**k):
    W,H,E=clip(f); b=b or len(W)-5; best=(9e9,)
    F=np.array([fac(f,i) for i in range(len(W))]); 
    def feat(i): r=ry(-F[i]); return np.concatenate([(E[e][i]-H[i])@r.T for e in('LeftHand','RightHand','LeftFoot','RightFoot','Head')])
    X=np.array([feat(i) for i in range(len(W))]);V=np.gradient(X,axis=0)*3
    for i in range(a,b-lo):
        for T in range(lo,hi+1):
            if i+T>=b: break
            if mv and np.linalg.norm((H[i+T]-H[i])[[0,2]])/T*30<mv: continue
            if act and X[i:i+T].std(0).max()<act: continue
            d=np.sum((X[i]-X[i+T])**2)+np.sum((V[i]-V[i+T])**2)+ .3*abs(np.angle(np.exp(1j*(F[i+T]-F[i]))))
            if d<best[0]: best=(d,i,T)
    d,i,T=best; W2,H2=cut(f,i,i+T); sp=np.linalg.norm((H[i+T]-H[i])[[0,2]])/T*30
    dirn=np.arctan2(*(H[i+T]-H[i])[[0,2]]) if sp>.25 and not k.pop('keepface',0) else fac(f,i); dy=np.angle(np.exp(1j*(F[i+T]-F[i])))
    if k.pop('back',0): dirn+=np.pi
    for t in range(T+1): r=ry(-dirn-dy*t/T*1.0 if sp<=.25 else -dirn); W2[t]=r@W2[t]
    n=5; ref=Rn.from_matrix(W2[0]); 
    for t in range(T-n,T+1):
        w=(t-(T-n))/n; w=w*w*(3-2*w)*.98; A=Rn.from_matrix(W2[t]);rel=(ref*A.inv()).as_rotvec(); rel2=(Rn.from_matrix(W2[0])*Rn.from_matrix(W2[T]).inv()).as_rotvec(); W2[t]=(Rn.from_rotvec(rel2*w)*A).as_matrix(); H2[t,1]+=w*(H2[0,1]-H2[T,1]) if t<T else H2[0,1]-H2[t,1]
    H2[:,[0,2]]=0; put(name,W2[:T],H2[:T],loop=1,sp=round(float(sp),3),**k); print(name,f,'err %.4f'%d,i,T,'sp %.2f'%sp,'turn %.2f'%dy)
if __name__=='__main__':
    # locomotion
    loop('walk','35_01',26,38,mv=.35); loop('run','16_35',18,27,mv=.35); loop('sprint','09_01',19,26,mv=.35); loop('walk_cool','91_12',26,42,mv=.35); loop('walk_macho','91_33',26,44,mv=.35); loop('walk_quick','91_22',24,36,mv=.35); loop('walk_old','91_10',34,60,mv=.35); loop('walk_sad','91_13',28,50,mv=.35); loop('walk_drunk','91_09',40,90,mv=.35); loop('walk_f','91_30',26,42,mv=.35)
    loop('walk_back','69_34',26,42,5,120,mv=.35,back=1); loop('idle','111_28',60,120); loop('idle2','77_02',60,130); loop('talk','18_08',60,140,act=.12); loop('talk2','18_10',60,120,act=.12); loop('twist','15_04',14,40,2600,4200) if 0 else None
    loop('jacks','86_05',20,44,act=.35)
    seg('moto','91_06',15,17); seg('bow','111_02',10,110)
    # stances (single drawings, breathing is added in game)
    for n,f,c,m,o in(('st_kick','144_20',33,0,0),('st_box','14_02',1225,1,0),('st_karate','135_05',45,0,0),('st_low','135_09',150,0,0),('guard','14_01',877,0,0),('guard_low','144_20',262,0,0),('ck_block','135_01',1102,0,0)): pose(n,f,c,m,o)
    # strikes: file, contact frame, limb, lead-in, follow-through
    strike('jab','14_02',1239,'RightHand',9,11,mir=True); strike('cross','144_20',51,'RightHand',10,13); strike('lunge','135_09',133,'LeftHand',13,14,mir=True,exact=1); strike('low_punch','144_20',277,'RightHand',11,14); strike('hook','02_05',174,'RightHand',12,14)
    strike('body','144_20',243,'RightHand',11,13); strike('lunge_l','135_09',133,'LeftHand',13,14,exact=1); strike('knife','135_10',112,'RightHand',13,15); strike('rising','135_01',1102,'RightHand',15,16) ; strike('over','02_05',133,'RightHand',10,14)
    strike('low_kick','144_05',38,'RightFoot',12,14); strike('front_kick','135_04',94,'RightFoot',14,16); strike('front_kick_l','135_04',146,'LeftFoot',14,16); strike('round','135_07',30,'RightFoot',16,20); strike('round_l','135_07',111,'LeftFoot',16,20); strike('high','144_05',627,'RightFoot',14,16); strike('side','135_11',87,'RightFoot',16,18)
    strike('spin','87_01',58,'RightFoot',24,30); strike('jspin','88_06',18,'RightFoot',16,24); strike('jkick','90_05',66,'RightFoot',22,24); strike('cres','144_28',36,'RightHand',10,14)
    seg('cart','144_01',45,110); seg('hand','85_05',100,275,76); strike('knee','75_16',57,'LeftFoot',12,18); seg('fall_back','90_18',18,48,10); seg('fall_front','90_16',80,136,60); seg('getup','77_18',36,170,205); seg('getup2','111_06',37,300,340); seg('jump','16_03',20,90,20); seg('flip','90_14',104,172) 
    seg('laugh','13_14',60,170); seg('kata','135_01',560,660)
    od='../game/anim'; os.makedirs(od,exist_ok=True); open(od+'/motion.bin','wb').write(BIN); json.dump(dict(bones=NM,clips=OUT),open(od+'/motion.json','w'),separators=(',',':')); print(len(BIN)//1024,'KB',len(OUT))
