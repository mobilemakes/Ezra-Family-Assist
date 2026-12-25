import json,sys
import numpy as np
from PIL import Image
KEEP=[0,2,3,5,9,11,14,15,19,26,27,28,29,30,104,107,108,109,112,113,115,116,202,204,205,206,207,210,213,217,222]
from sklearn.cluster import KMeans
o={}
for k in KEEP:
    a=np.asarray(Image.open(f'ref/raw/{k:03d}.jpg').convert('RGB').resize((90,90))).reshape(-1,3)
    m=KMeans(6,n_init=2,random_state=1).fit(a);c=np.bincount(m.labels_);i=np.argsort(-c)
    o[k]=['#%02x%02x%02x'%tuple(int(v) for v in m.cluster_centers_[j]) for j in i];print(k,*o[k])
json.dump(o,open('ref/pal.json','w'))
