import glob,os
from fontTools import subset
t=''.join(open(f).read() for f in glob.glob('game/src/*.js')+['game/index.html','game/references.html'] if os.path.exists(f))
u=set(map(ord,t))|set(range(32,127))|{0x3000}
for a,b in [('DelaGothicOne','dela'),('DotGothic16','dot'),('RocknRollOne','rock')]:
    f=glob.glob(f'fonts/{a}*.ttf')[0];o=subset.Options();o.flavor='woff2';o.layout_features=['*'];F=subset.load_font(f,o);s=subset.Subsetter(o);s.populate(unicodes=u);s.subset(F);subset.save_font(F,f'game/fonts/{b}.woff2',o);print(b,os.path.getsize(f'game/fonts/{b}.woff2'))
