import re,json,os,numpy as np
from PIL import Image
from sklearn.cluster import KMeans
K=[0,2,3,5,9,11,14,15,19,26,27,28,29,30,104,107,108,109,112,113,115,116,202,204,205,206,207,210,213,217,222,228,231,234,236,239,240,241,242,243,244,245,248,249,250,252,253,255,258,265,267,270,273,277,279,280,283,285,286,297,298,299,300,301,308,309,310,311,312,319,324,326,327,329,330,332,333,338,341,345,350,351,352,355]
d={e['k']:e for e in json.load(open('ref/index.json'))};pal={int(k):v for k,v in json.load(open('ref/pal.json')).items()};out=[]
for k in K:
    if k not in d or not os.path.exists(f'ref/raw/{k:03d}.jpg'):print('missing',k);continue
    im=Image.open(f'ref/raw/{k:03d}.jpg').convert('RGB');e=d[k]
    if k not in pal:
        a=np.asarray(im.resize((90,90))).reshape(-1,3);m=KMeans(6,n_init=2,random_state=1).fit(a);i=np.argsort(-np.bincount(m.labels_));pal[k]=['#%02x%02x%02x'%tuple(int(v) for v in m.cluster_centers_[j]) for j in i]
    im.thumbnail((640,640));im.save(f'game/ref/{k:03d}.jpg',quality=80,optimize=True)
    by=re.sub('<[^>]+>','',e.get('by')or'').strip()[:70];out.append(dict(k=k,t=re.sub('<[^>]+>','',e['title'])[:110],by=by,l=e['lic'],u=e['page'],d=(e.get('date')or'')[:12],c=e['cat'],s=e['src'],p=pal[k],w=im.width,h=im.height))
json.dump(out,open('game/ref/pool.json','w'),ensure_ascii=False)
m=open('tools/mocap.py').read();src={}
for a,b in re.findall(r"'([a-z_0-9]+)','(\d+_\d+)'",m):src.setdefault(a,b)
for a,b in re.findall(r"\('([a-z_0-9]+)','(\d+_\d+)',",m):src.setdefault(a,b)
json.dump(src,open('game/ref/clips.json','w'))
from collections import Counter
print(len(out),Counter(o['c'] for o in out),Counter(o['l'] for o in out),Counter(o['s'] for o in out),[o['k'] for o in out if not o['by']],len(src))
