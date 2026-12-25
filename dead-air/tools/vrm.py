import json,struct,io,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
HUM22=['hips','spine','chest','upperChest','neck','head','leftShoulder','leftUpperArm','leftLowerArm','leftHand','rightShoulder','rightUpperArm','rightLowerArm','rightHand','leftUpperLeg','leftLowerLeg','leftFoot','leftToes','rightUpperLeg','rightLowerLeg','rightFoot','rightToes']
FING=[s+f+p for s in('left','right') for f in('Thumb','Index','Middle') for p in('Proximal','Intermediate','Distal')]
EXTRA=['coatFL','coatFR','coatBL','coatBR','hair1','hair2','hair3']
BONES=HUM22+FING+EXTRA
PAR={'hips':None,'spine':'hips','chest':'spine','upperChest':'chest','neck':'upperChest','head':'neck'}
for s in('left','right'):
    PAR.update({s+'Shoulder':'upperChest',s+'UpperArm':s+'Shoulder',s+'LowerArm':s+'UpperArm',s+'Hand':s+'LowerArm',s+'UpperLeg':'hips',s+'LowerLeg':s+'UpperLeg',s+'Foot':s+'LowerLeg',s+'Toes':s+'Foot'})
    for f in('Thumb','Index','Middle'): PAR.update({s+f+'Proximal':s+'Hand',s+f+'Intermediate':s+f+'Proximal',s+f+'Distal':s+f+'Intermediate'})
PAR.update({c:'hips' for c in EXTRA[:4]}); PAR.update(hair1='head',hair2='hair1',hair3='hair2')
def load(path):
    d=open(path,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); B=d[20+n+8:]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; c=NC[a['type']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0)
        if st and st!=c*np.dtype(t).itemsize:
            r=np.frombuffer(B,np.uint8,st*(a['count']-1)+c*np.dtype(t).itemsize,o); r=np.lib.stride_tricks.as_strided(r,(a['count'],c*np.dtype(t).itemsize),(st,1)).copy().view(t); x=r
        else: x=np.frombuffer(B,t,a['count']*c,o).reshape(a['count'],c)
        if 'sparse' in a:
            s=a['sparse']; x=x.copy()
        return x.squeeze() if c==1 else x
    N=j['nodes']; par=[-1]*len(N)
    for i,q in enumerate(N):
        for c in q.get('children',[]): par[c]=i
    W=np.zeros((len(N),3))
    def wp(i): return np.array(N[i].get('translation',[0,0,0]))+(wp(par[i]) if par[i]>=0 else 0)
    for i in range(len(N)): W[i]=wp(i)
    F=np.array([-1,1,-1.]); hb={h['node']:h['bone'] for h in j['extensions']['VRM']['humanoid']['humanBones']}
    for i in list(hb):
        hb[i]=hb[i].replace('Ring','Middle').replace('Little','Middle')
        if 'Eye' in hb[i] or hb[i]=='jaw': del hb[i]
    def own(i):
        while i>=0 and i not in hb: i=par[i]
        return hb[i] if i>=0 else 'hips'
    bones={}
    for h in j['extensions']['VRM']['humanoid']['humanBones']:
        if h['bone'] in BONES: bones[h['bone']]=W[h['node']]*F
    img={}
    def tex(m):
        t=j['materials'][m]['pbrMetallicRoughness'].get('baseColorTexture')
        if t is None: return None
        k=j['textures'][t['index']]['source']
        if k not in img:
            bv=j['bufferViews'][j['images'][k]['bufferView']]; img[k]=Image.open(io.BytesIO(B[bv['byteOffset']:bv['byteOffset']+bv['byteLength']])).convert('RGBA')
        return img[k]
    bs={}
    for g in j['extensions']['VRM']['blendShapeMaster']['blendShapeGroups']:
        bs[g['name']]=[(b['mesh'],b['index'],b['weight']/100) for b in g['binds']]
    prims=[]
    for ni,q in enumerate(N):
        if 'mesh' not in q: continue
        mi=q['mesh']; sk=j['skins'][q['skin']]; jn=[own(x) for x in sk['joints']]; jidx=np.array([BONES.index(x) for x in jn])
        for p in j['meshes'][mi]['primitives']:
            A=p['attributes']; ix=acc(p['indices']).astype(int); u,inv=np.unique(ix,return_inverse=True)
            pos=acc(A['POSITION'])[u]*F; nrm=acc(A['NORMAL'])[u]*F; uv=acc(A['TEXCOORD_0'])[u].astype(float); J=jidx[acc(A['JOINTS_0'])[u]]; w=acc(A['WEIGHTS_0'])[u].astype(float)
            mor={}
            if p.get('targets'):
                for nm,bd in bs.items():
                    D=sum((acc(p['targets'][k]['POSITION'])[u]*F*wt for m,k,wt in bd if m==mi),np.zeros_like(pos))
                    mor[nm]=D
            prims.append(dict(mesh=j['meshes'][mi]['name'],mat=j['materials'][p['material']]['name'],pos=pos.astype(float),nrm=nrm.astype(float),uv=uv,J=J,W=w,idx=inv.reshape(-1,3),morph=mor,tex=tex(p['material'])))
    return dict(bones=bones,prims=prims)
