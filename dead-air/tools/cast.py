from bake import *
from PIL import ImageDraw,ImageFont
SK=dict(fair='#f3cfae',tan='#dba67c',pale='#f7dccb',deep='#a9714d')
def stamp(ctx,txt,cx,cy,h,col,back=True,font='DelaGothicOne-Regular.ttf',vert=False):
    f=ImageFont.truetype('../fonts/'+font,120); rows=list(txt) if vert else [txt]
    w=max(f.getbbox(r)[2] for r in rows)+20; H=130*len(rows)+20; im=Image.new('L',(w,H),0); d=ImageDraw.Draw(im)
    for i,r in enumerate(rows): d.text((10,130*i),r,font=f,fill=255)
    a=np.asarray(im); sc=h/H; X=ctx.x if not back else -ctx.x
    u=((X-cx)/sc+w/2).astype(int); v=((cy-ctx.y)/sc+H/2).astype(int); ok=(u>=0)&(u<w)&(v>=0)&(v<H)&((ctx.nz<-.1) if back else (ctx.nz>.1))
    m=np.zeros(ctx.x.shape,bool); m[ok]=a[v[ok],u[ok]]>120; ctx.C[m]=hexc(col)
def P_body(c,s):
    skin=SK[s.get('skin','fair')]; c.C[:]=hexc(skin); c.S[:]=True; m=s['sex']=='m'; hy,cy,ny=c.h('hips'),c.h('chest'),c.h('neck'); arm=c.B['leftUpperArm'][0]; wr=c.B['leftHand'][0]; el=c.B['leftLowerArm'][0]
    dk=hexc(skin)*.74+np.array([26,2,20.])*.6
    # neck shadow + musculature drawn as hard cel shapes
    c.C[(c.y>ny-.005)&(c.y<ny+.10)&(c.ax<.09)&(c.nz>-.3)]=dk
    if m and s.get('muscle',1):
        t=c.nz>.35; py=cy+.075-.06*np.cos(np.clip(c.ax/.13,0,1)*np.pi*1.4)
        L=t&(c.ax<arm)&(np.abs(c.y-(cy+.045+.9*(c.ax-.06)**2*8))<.0045)&(c.ax>.012); L|=t&(c.ax<.0035)&(c.y<cy+.13)&(c.y>hy+.04)
        for k in(.0,.055,.11): L|=t&(np.abs(c.y-(cy-.045-k))<.0035)&(c.ax<.055)&(c.ax>.01)
        L|=t&(np.abs(c.ax-.062)<.0035)&(c.y<cy-.01)&(c.y>hy+.05); L|=(c.nz<-.4)&(c.ax<.004)&(c.y>hy+.03)&(c.y<ny-.05)
        c.C[L]=dk
    for g in s.get('paint',[]): g(c,s)
def tank(col,neck=.05,strap=.115,trim=None,hem=None):
    def f(c,s):
        hy,cy,ny=c.h('hips'),c.h('chest'),c.h('neck'); a=c.B['leftUpperArm'][0]
        top=np.where(c.nz>0,ny-.105+ (c.ax/.09)**2*.10,ny-.05+(c.ax/.09)**2*.06)
        m=(c.y<top)&(c.y>(hem if hem else hy-.1))&(c.ax<strap+ .05*ss(cy+.02,cy-.06,c.y)+(.0 if s['sex']=='m' else 0))
        if trim: c.C[(c.y<top+.009)&(c.y>hy-.1)&(c.ax<strap+.009+.05*ss(cy+.02,cy-.06,c.y))]=hexc(trim)
        c.C[m]=hexc(col); 
    return f
def legs(col,lo=0,stripe=None,sh=None):
    def f(c,s):
        hy=c.h('hips'); m=(c.y<hy+.07)&(c.y>lo)&(c.ax<.24); c.C[m]=hexc(col)
        if stripe: c.C[m&(np.abs(c.nx)>.86)&(np.sign(c.nx)==np.sign(c.x))]=hexc(stripe)
    return f
def band(b0,b1,col,arm=True,line=None):
    def f(c,s):
        if arm: m=(c.ax>b0)&(c.ax<b1)&(c.y>c.h('chest')); t=c.ax
        else: m=(c.y>b0)&(c.y<b1)&(c.ax<.24); t=c.y
        c.C[m]=hexc(col)
        if line: c.C[m&((t*1.0+c.z*.25)%.018<.0035)]=hexc(line)
    return f
def rgn(fn,col):
    def f(c,s): c.C[fn(c)]=hexc(col)
    return f
def jacket(col,rib,inner,zip='#e8e4d8',op=.028,opt=.085,stripe=None,back=None,sleeve=None,yoke=None):
    def f(c,s):
        cy,ny=c.h('chest'),c.h('neck'); hem=c.y.min(); wr=c.B['leftHand'][0]; c.C[:]=hexc(col)
        if sleeve: c.C[c.ax>c.B['leftUpperArm'][0]+.045]=hexc(sleeve)
        if yoke: c.C[(c.y>cy+.10)]=hexc(yoke)
        if stripe:
            for k,q in enumerate(stripe): c.C[(np.abs(c.y-(cy+.085-k*.022))<.011)&(c.ax<c.B['leftUpperArm'][0]+.05)]=hexc(q)
        c.C[c.ax>wr-.075]=hexc(rib); c.C[(c.ax>wr-.075)&((np.arctan2(c.z-c.B['leftHand'][2],c.y-c.B['leftHand'][1])*6)%1<.22)]=hexc(rib)*.6
        r=(c.y<hem+.055)&(c.ax<.4); c.C[r]=hexc(rib); c.C[r&((c.x*60+c.z*30)%1<.22)]=hexc(rib)*.6
        w=op+(opt-op)*ss(cy-.12,ny,c.y); fr=c.nz>.12
        c.C[fr&(c.ax<w+.010)&(c.y<ny+.05)]=hexc(zip); c.C[fr&(c.ax<w+.004)]=np.array([30,20,44.]); c.C[fr&(c.ax<w-.002)]=hexc(inner)
        for sg in(-1,1): q=fr&(np.abs((c.y-(cy-.10))-sg*(c.x-sg*.12)*.7)<.006)&(np.abs(c.x-sg*.115)<.035); c.C[q]=hexc(col)*.45
        if back: stamp(c,back[0],0,cy+.03,back[2] if len(back)>2 else .15,back[1],font=back[3] if len(back)>3 else 'DelaGothicOne-Regular.ttf',vert=len(back[0])>2)
    return f
def suit(col,shirt,tie,lap=None):
    def f(c,s):
        cy,ny=c.h('chest'),c.h('neck'); c.C[:]=hexc(col); fr=c.nz>.05; w=.085*ss(cy-.13,ny-.02,c.y); 
        c.C[fr&(c.ax<w+.040*ss(cy-.12,cy+.08,c.y)+.003)&(c.y>cy-.13)]=hexc(lap or col)*(.78 if not lap else 1); c.C[fr&(np.abs(c.ax-(w+.040*ss(cy-.12,cy+.08,c.y)))<.0035)&(c.y>cy-.13)]=hexc(col)*.35
        c.C[fr&(c.ax<w)&(c.y>cy-.13)]=hexc(shirt)
        if tie: c.C[fr&(c.ax<.017+.008*ss(ny-.02,cy-.1,c.y))&(c.y>cy-.13)]=hexc(tie); c.C[fr&(c.ax<.02)&(c.y>ny-.055)]=hexc(tie)*.8
        c.C[fr&(c.ax<.0025)&(c.y<=cy-.13)]=hexc(col)*.35; c.C[fr&(np.hypot(c.x-.018,c.y-(cy-.17))<.008)]=hexc('#c9b26b')
        for sg in(-1,1): c.C[fr&(np.abs(c.y-(cy-.21))<.005)&(np.abs(c.x-sg*.12)<.04)]=hexc(col)*.4
        c.C[c.ax>c.B['leftHand'][0]-.035]=hexc(shirt)
    return f
def coat(col,trim,inner,lining=None,back=None):
    def f(c,s):
        cy,ny,hy=c.h('chest'),c.h('neck'),c.h('hips'); c.C[:]=hexc(col); fr=c.nz>.15
        c.C[fr&(c.ax<.030+.05*ss(cy-.1,ny,c.y))&(c.y>hy)]=hexc(inner); c.C[fr&(np.abs(c.ax-(.034+.05*ss(cy-.1,ny,c.y)))<.007)&(c.y>hy)]=hexc(trim)
        b=(np.abs(c.y-(hy+.075))<.022)&(c.ax<.25); c.C[b]=hexc(trim); c.C[b&(c.ax<.03)&fr]=hexc('#efe7c8')
        lo=c.y.min(); c.C[(c.y<lo+.05+.0*c.x)&(c.ax<.6)&(c.y<hy)]=hexc(trim); c.C[c.ax>c.B['leftHand'][0]-.05]=hexc(trim); c.C[c.y>ny+.0]=hexc(trim)
        if back: stamp(c,back[0],0,cy-.06,back[2],back[1],vert=True,font='DelaGothicOne-Regular.ttf')
    return f
def shirt(col,collar=None,pattern=None,open=None,sleeve=None,tie=None,belt=None):
    def f(c,s):
        cy,ny,hy=c.h('chest'),c.h('neck'),c.h('hips'); a=c.B['leftUpperArm'][0]; c.C[:]=hexc(col); fr=c.nz>.1
        if pattern: pattern(c)
        if sleeve: c.C[c.ax>a+.03]=hexc(sleeve)
        if open: 
            w=.075*ss(cy-.06,ny,c.y); c.C[fr&(np.abs(c.x*1.0-.0)<w+.012)&(c.y>cy-.07)]=hexc(collar or col)*.92; c.C[fr&(c.ax<w)&(c.y>cy-.06)]=hexc(open)
        else: c.C[fr&(c.ax<.002)]=hexc(col)*.55
        if collar: c.C[c.y>ny-.02]=hexc(collar)
        if tie: c.C[fr&(c.ax<.017+.008*ss(ny,cy,c.y))&(c.y<ny+.02)]=hexc(tie)
        if belt: c.C[c.y<c.y.min()+.05]=hexc(belt)
    return f
def gi(col,skin,belt):
    def f(c,s):
        cy,ny,hy=c.h('chest'),c.h('neck'),c.h('hips'); c.C[:]=hexc(col); fr=c.nz>.0; w=.075*ss(cy-.09,ny,c.y)
        c.C[fr&(c.ax<w+.030)&(c.y>cy-.09)]=hexc(col)*.84; c.C[fr&(np.abs(c.ax-w-.03)<.0035)&(c.y>cy-.09)]=hexc(col)*.45; c.C[fr&(c.ax<w)&(c.y>cy-.09)]=hexc(skin)
        c.C[fr&(np.abs((c.y-(cy-.09))+c.x*1.1)<.004)&(c.x>0)&(c.y>hy)]=hexc(col)*.45
        b=np.abs(c.y-(hy+.07))<.021; c.C[b]=hexc(belt)
    return f
def pants(col,stripe=None,belt='#2a2030',buckle='#d8c06a',sh=None):
    def f(c,s):
        hy=c.h('hips'); c.C[:]=hexc(col)
        if stripe: c.C[(np.abs(c.nx)>.80)&(np.sign(c.nx)==np.sign(c.x))]=hexc(stripe)
        t=c.y.max(); c.C[c.y>t-.042]=hexc(belt); c.C[(c.y>t-.040)&(c.ax<.022)&(c.nz>0)]=hexc(buckle)
        c.C[(c.y<t-.05)&(c.ax<.002)&(c.nz>.2)&(c.y>hy-.08)]=hexc(col)*.5
    return f
def shoes(col,sole='#efe9dc',acc=None):
    def f(c,s):
        c.C[:]=hexc(col); c.C[c.y<.026]=hexc(sole)
        if acc: c.C[(c.y>.03)&(np.abs((c.z*.8-c.y)%.05-.02)<.007)&(np.abs(c.nx)>.5)]=hexc(acc)
        c.C[(c.nz>.0)&(c.ny>.35)&(c.z>.02)&(c.z<.10)&(c.z%.016<.005)]=hexc(sole)
    return f
def aloha(c1,c2):
    def p(c):
        q=np.sin(c.x*52+np.sin(c.y*31)*1.6)*np.sin(c.y*47+np.cos(c.x*37)*1.5); c.C[q>.55]=hexc(c1); c.C[q<-.62]=hexc(c2)
    return p
MS=lambda sh=1.12,arm=1.08,leg=1.05,head=.94,tor=1.06: {'head':(1,head),'neck':(1,[1.12,1,1.12]),'leftShoulder':(sh,1.05),'rightShoulder':(sh,1.05),'leftUpperArm':([sh,1,1],[1,arm*1.05,arm*1.05]),'rightUpperArm':([sh,1,1],[1,arm*1.05,arm*1.05]),'leftLowerArm':(1,[1,arm,arm]),'rightLowerArm':(1,[1,arm,arm]),'leftHand':(1,1.12),'rightHand':(1,1.12),'chest':(1.02,[tor,1.02,tor]),'upperChest':(1.02,[tor*1.05,1.02,tor]),'leftUpperLeg':(1,[1.04,leg,1.04]),'rightUpperLeg':(1,[1.04,leg,1.04]),'leftLowerLeg':(leg,[1.02,leg,1.02]),'rightLowerLeg':(leg,[1.02,leg,1.02]),'leftFoot':(leg,1),'rightFoot':(leg,1)}
FS=lambda leg=1.05,head=.93,sh=1.05: {'head':(1,head),'leftUpperArm':([sh,1,1],1),'rightUpperArm':([sh,1,1],1),'leftUpperLeg':(1,[1.05,leg,1.05]),'rightUpperLeg':(1,[1.05,leg,1.05]),'leftLowerLeg':(leg,[1,leg,1]),'rightLowerLeg':(leg,[1,leg,1]),'leftFoot':(leg,1),'rightFoot':(leg,1),'leftHand':(1,1.04),'rightHand':(1,1.04)}
BIG=lambda: {**MS(1.32,1.42,1.04,.90,1.30),'spine':(1,[1.25,1,1.25]),'hips':(1,[1.15,1,1.2]),'neck':(.8,[1.6,1,1.5]),'leftHand':(1,1.4),'rightHand':(1,1.4),'leftUpperLeg':(1,[1.25,1.04,1.25]),'rightUpperLeg':(1,[1.25,1.04,1.25]),'leftLowerLeg':(1.04,[1.2,1.04,1.2]),'rightLowerLeg':(1.04,[1.2,1.04,1.2])}
W=.615; # male wrist x
C={}
C['ren']=dict(sex='m',shape=MS(1.12,1.10,1.06,.93),hair='spiky',hc=('#20264a','#5f86d8','#0e1026'),iris='#2f6fd0',top='jacket',paint_top=jacket('#c8283a','#2a2440','#ece6da',zip='#efe2b8',sleeve='#ece6da',stripe=None,back=('無音','#f3e7c4',.17)),bottom=pants('#39568c',belt='#3a2430'),shoes=shoes('#ece6da','#ece6da','#c8283a'),paint=[tank('#ece6da',hem=0),band(.52,.615,'#ece6da',line='#a99c98')],collar=('#2a2440',.028),acc=['headband:#c8283a'])
C['natsuki']=dict(sex='f',shape=FS(),hair='feather',hc=('#c2413a','#ff9a6a','#6d1c3a'),iris='#3a9b74',lip='#d24a56',top='jacket',girth=.90,paint_top=jacket('#f0b83c','#7a2f86','#3b2a63',zip='#7a2f86',opt=.10,op=.045,yoke='#e8693a',back=('電波','#7a2f86',.13)),paint=[tank('#3b2a63',hem=0),legs('#26304f',0,stripe='#f0b83c'),rgn(lambda c:(c.y<.44)&(c.y>.16)&(c.ax<.24),'#e8693a'),rgn(lambda c:(c.y<.44)&(c.y>.16)&(c.ax<.24)&((c.y*70)%1<.25),'#a83a34')],puffleg=.011,shoes=shoes('#ece6da','#ece6da','#7a2f86'),collar=('#7a2f86',.03),acc=['earring:#f0b83c','phones:#ece6da:#7a2f86'])
C['kaoru']=dict(sex='f',shape=FS(1.08,.90),hair='long',hc=('#d9d6ea','#ffffff','#8c86b8'),iris='#b0852c',lip='#a33a50',top='coat',paint_top=coat('#efeaf2','#b98f3c','#2a2350'),paint=[tank('#2a2350',neck=.02,strap=.2,hem=0),legs('#2a2350',0),rgn(lambda c:c.ax>.40,'#2a2350')],shoes=shoes('#2a2350','#b98f3c'),scowl=.2,face=dict(eye=.70,jaw=1.18,tilt=.16))
C['goro']=dict(sex='m',shape=MS(1.2,1.22,1.05,.94,1.14),hair='pomp',hc=('#2b1f2c','#8a6a78','#140c18'),iris='#6b4a2a',skin='tan',top='coat',girth=1.22,paint_top=coat('#5a2f8c','#f0c24a','#e8e0d2',back=('喧嘩上等','#f0c24a',.42)),bottom=pants('#5a2f8c',belt='#e8e0d2'),puffb=.026,paint=[rgn(lambda c:(np.abs(c.y-1.27)<.10)&(c.ax<.2),'#e8e0d2'),rgn(lambda c:(np.abs(c.y-1.27)<.10)&(c.ax<.2)&((c.y*40+c.x*5)%1<.15),'#a79c98')],shoes=shoes('#2a2030','#6a5a60'),face=dict(eye=.62,jaw=1.26,brow=2.4),scowl=.3)
C['velvet']=dict(sex='f',shape=FS(1.08,.91),hair='bob',hc=('#3a1f5c','#b06ae0','#1c0e33'),iris='#a0409a',lip='#c4204a',top=None,paint=[tank('#a81f48',neck=.05,strap=.15,hem=0),legs('#a81f48',.62),legs('#2b1c3c',0),rgn(lambda c:(c.y>.72)&(c.y<1.07)&(c.ax<.24),'#a81f48'),rgn(lambda c:(np.abs(c.y-1.07)<.016)&(c.ax<.24),'#f0c24a'),rgn(lambda c:c.ax>.27,'#2b1c3c'),rgn(lambda c:(np.abs(c.ax-.27)<.008)&(c.y>1.2),'#f0c24a')],shoes=shoes('#a81f48','#2b1c3c'),face=dict(eye=.70,tilt=.2,jaw=1.16),acc=['earring:#f0c24a','shoulder:#a81f48:#f0c24a'])
C['iwao']=dict(sex='m',shape=BIG(),hair='perm',hc=('#33231f','#8a6350','#1a1010'),iris='#4a5a3a',skin='deep',top=None,paint=[tank('#e6dfd0',strap=.12,hem=0),band(.52,.63,'#c8a24a',line='#7a5a2a')],bottom=pants('#4a5f4a',belt='#6a4028'),puffb=.018,shoes=shoes('#7a4a2a','#2a2030'),face=dict(eye=.6,jaw=1.34,narrow=1.06,brow=2.6),scowl=.3)
C['hakuun']=dict(sex='m',shape=MS(1.06,1.02,1.02,.95),hair='old',hc=('#e6e2e6','#ffffff','#a39cb8'),iris='#4a4a5a',skin='tan',top='shirt',paint_top=gi('#e8e2d2',SK['tan'],'#241c2c'),bottom=pants('#e8e2d2',belt='#e8e2d2',buckle='#e8e2d2'),puffb=.022,pufft=.012,barefoot=True,face=dict(eye=.48,jaw=1.18,brow=2.6,browcol='#e6e2e6'),scowl=-.1,paint=[])
C['producer']=dict(sex='m',shape=MS(1.14,1.06,1.08,.90),hair=None,hc=('#222','#444','#111'),iris='#888888',top='jacket',paint_top=suit('#2c2f52','#e9e6ea','#c02845'),bottom=pants('#2c2f52',belt='#1a1828'),shoes=shoes('#1a1828','#1a1828'),paint=[band(.55,.80,'#efeaf0')],acc=['tv'],collar=('#e9e6ea',.022))
C['punk']=dict(sex='m',shape=MS(1.08,1.04,1.05,.94),hair='mohawk',hc=('#3fae6a','#b6f08a','#15553f'),iris='#a03030',top='shirt',paint_top=shirt('#2a2634',open=SK['fair'],sleeve='#2a2634',collar='#9a2a3a'),paint=[tank('#c94a2a',hem=0),band(.52,.60,'#2a2634',line='#d8d0c0')],bottom=pants('#54343a',belt='#c0b8a8'),shoes=shoes('#2a2030','#8a2a2a'),face=dict(eye=.62),scowl=.3,acc=['shoulder:#8c8fa8:#e8e4d8'])
C['boxer']=dict(sex='m',shape=MS(1.14,1.18,1.04,.93),hair='short',hc=('#4a2c22','#b0704a','#24120e'),iris='#6b4a2a',skin='tan',top=None,paint=[band(.55,.72,'#ece6da',line='#a99c98'),legs('#2848a0',.80,stripe='#ece6da'),rgn(lambda c:(np.abs(c.y-1.17)<.022)&(c.ax<.25),'#ece6da')],shoes=shoes('#ece6da','#2848a0'),scowl=.25)
C['karate']=dict(sex='f',shape=FS(1.04,.93),hair='pony',hc=('#2a2230','#7a6a98','#120d18'),iris='#5a3a2a',lip='#c45a5a',top='shirtf',girth=1.0,paint_top=gi('#ece6da','#33457c','#241c2c'),bottom=pants('#ece6da',belt='#241c2c',buckle='#241c2c'),girthb=.92,puffb=.014,pufft=.008,barefoot=True,paint=[tank('#33457c',hem=0)],acc=['headband:#ece6da'])
C['aero']=dict(sex='f',shape=FS(1.06,.92),hair='perm',hc=('#e0b25a','#fff0b0','#8a5a34'),iris='#3a78c0',skin='tan',lip='#e0486a',top=None,paint=[legs('#7ad0c8',0),tank('#e0489a',strap=.13,hem=0),rgn(lambda c:(c.y>.98)&(c.y<1.12)&(c.ax<.24),'#e0489a'),rgn(lambda c:(np.abs(c.y-1.12)<.02)&(c.ax<.24),'#f4d24a'),rgn(lambda c:(c.y<.46)&(c.y>.15)&(c.ax<.24),'#f4d24a'),rgn(lambda c:(c.y<.46)&(c.y>.15)&(c.ax<.24)&((c.y*70)%1<.25),'#b8862a'),band(.49,.545,'#f4d24a')],puffleg=.012,shoes=shoes('#ece6da','#ece6da','#e0489a'),acc=['headband:#f4d24a'])
C['salary']=dict(sex='m',shape=MS(1.04,1.0,1.03,.95),hair='slick',hc=('#2a2430','#6a6480','#141018'),iris='#4a3a2a',top='jacket',paint_top=suit('#6b6a72','#e9e6da','#8a3040'),bottom=pants('#6b6a72',belt='#2a2030'),shoes=shoes('#3a2a28','#2a1a1c'),paint=[],collar=('#e9e6da',.02),acc=['glasses:#2a2430'],face=dict(eye=.6))
C['office']=dict(sex='f',shape=FS(1.04,.93),hair='bob',hc=('#4a3028','#b88058','#241612'),iris='#5a4030',lip='#d0545c',top='jacket',girth=.86,paint_top=suit('#3f8f94','#f2ece0',None),bottom=pants('#2f3c5a',belt='#2f3c5a',buckle='#2f3c5a'),girthb=.9,puffb=.004,shoes=shoes('#8a3040','#3a1a20'),paint=[rgn(lambda c:(c.y>1.3)&(c.y<1.42)&(c.ax<.05)&(c.nz>0),SK['fair'])],acc=['earring:#f0c24a'])
C['aloha']=dict(sex='m',shape=MS(1.05,1.02,1.03,.95),hair='perm',hc=('#1f1a26','#5a5070','#0e0b14'),iris='#4a3a2a',skin='tan',top='shirt',paint_top=shirt('#2f8f9c',pattern=aloha('#f2d9a0','#e0603a'),open=SK['tan'],collar='#2f8f9c'),bottom=pants('#ece0c8',belt='#8a4a2a'),puffb=.012,shoes=shoes('#8a4a2a','#3a1a10'),acc=['glasses:#16121e:1'],paint=[])
C['youth']=dict(sex='f',shape=FS(1.05,.93),hair='pony',hc=('#6a3a58','#f0a0c0','#341a34'),iris='#6a4aa0',lip='#e0708a',top='jacket',girth=.92,paint_top=jacket('#e8dfe8','#e46a8c','#4ab0b8',zip='#4ab0b8',sleeve='#8fd0d4',stripe=['#e46a8c','#f4d24a'],back=('夏','#e46a8c',.13)),bottom=pants('#4a68a8',belt='#ece6da'),girthb=.9,shoes=shoes('#e46a8c','#ece6da','#ece6da'),collar=('#e46a8c',.022),paint=[tank('#4ab0b8',hem=0)])
def build(name):
    s=C[name]; sex=s['sex']; BN=BASE[sex]; B=dict(src(BN)['bones']); prims=[]
    fsrc=BN; F=[cp(p) for p in src(fsrc)['prims'] if 'Face' in p['mesh'] and 'EyeExtra' not in p['mat'] and 'EyeHighlight' not in p['mat']]
    if BN.endswith('Darkness'):
        F=[transfer(cp(p),src('Base_Female')['bones'],B) for p in src('Base_Female')['prims'] if 'Face' in p['mesh'] and 'EyeExtra' not in p['mat'] and 'EyeHighlight' not in p['mat']]
    bs=BN if sex=='m' else 'AvatarSample_F'
    body=[transfer(cp(p),src(bs)['bones'],B) for p in src(bs)['prims'] if 'Body_00' in p['mat']]
    if sex=='f': pass
    wr=B['leftHand'][0];ua=B['leftUpperArm'][0]; hy,ny,cy=B['hips'][1],B['neck'][1],B['chest'][1]
    top=[];bot=[];sho=[];tk=s.get('top')
    if tk=='jacket':
        top=[transfer(p,src('HairSample_Male')['bones'],B,s.get('girth',1)) for p in pick('HairSample_Male','Tops')]; top=[keep(p,~((p['uv'][:,1]<.44)&(np.abs(p['uv'][:,0]-.5)<.27))) for p in top]
        body=[keep(p,~(((p['pos'][:,1]>hy+.0)&(p['pos'][:,1]<ny-.075)&(np.abs(p['pos'][:,0])<ua+.03))|((np.abs(p['pos'][:,0])>ua)&(np.abs(p['pos'][:,0])<wr-.05)&(p['pos'][:,1]>cy))))if len(p['pos'])>1700 else p for p in body]
    elif tk in('shirt','shirtf'):
        n='Sakurada_Fumiriya' if tk=='shirt' else 'Base_Female'; top=[transfer(p,src(n)['bones'],B,s.get('girth',1)) for p in pick(n,'Tops')]
        body=[keep(p,~((p['pos'][:,1]>hy)&(p['pos'][:,1]<ny-.12)&(np.abs(p['pos'][:,0])<ua+.05)))if len(p['pos'])>1700 else p for p in body]
    elif tk=='coat':
        top=[transfer(p,src('AvatarSample_D_Darkness')['bones'],B,s.get('girth',1)) for p in pick('AvatarSample_D_Darkness','Tops')]
        if sex=='f': body=[keep(p,~(((p['pos'][:,1]>hy+.05)&(p['pos'][:,1]<ny-.09)&(np.abs(p['pos'][:,0])<ua+.03)&~((p['pos'][:,2]>.03)&(np.abs(p['pos'][:,0])<.08)))|((np.abs(p['pos'][:,0])>ua)&(np.abs(p['pos'][:,0])<wr-.07)&(p['pos'][:,1]>cy)))) if len(p['pos'])>1700 else p for p in body]
        for p in top: # hang the skirt of the coat on sway bones
            y=p['pos'][:,1]; k=y<hy-.02; w=ss(hy-.02,hy-.30,y); a=(p['pos'][:,0]>0); f=p['pos'][:,2]>0; cj=np.where(f,np.where(a,BONES.index('coatFL'),BONES.index('coatFR')),np.where(a,BONES.index('coatBL'),BONES.index('coatBR')))
            p['J'][k,1]=cj[k];p['J'][k,0]=BONES.index('hips');p['W'][k]=0;p['W'][k,1]=w[k];p['W'][k,0]=1-w[k]
    if s.get('bottom'):
        bot=[transfer(p,src('Sakurada_Fumiriya')['bones'],B,s.get('girthb',1)) for p in pick('Sakurada_Fumiriya','Bottoms')]
        body=[keep(p,~((p['pos'][:,1]<hy+.03)&(p['pos'][:,1]>B['leftFoot'][1]+.09)&(np.abs(p['pos'][:,0])<.25)))if len(p['pos'])>1700 else p for p in body]
    if not s.get('barefoot'):
        n='Sakurada_Fumiriya'; sho=[transfer(p,src(n)['bones'],B) for p in pick(n,'Shoes')]; [puff(p,-.006) for p in body if p['pos'][:,1].max()<B['leftFoot'][1]+.06]
    H=Head(F+[p for p in body]); u=H.u
    rs=np.random.RandomState(sum(map(ord,name)))
    if s.get('hair'):
        L=hair(s['hair'],H,rs)
        hp=join(L); lng=s['hair'] in('long','feather','pony')
        if lng:
            y0=ny-.02 if s['hair']!='pony' else H.top; z=H.back
            y=hp['pos'][:,1]; t=np.clip((y0+.06-y)/.55,0,1) if s['hair']!='pony' else np.clip((-hp['pos'][:,2]+z-.02)*3+(H.eye-y)*1.2,0,1)*(hp['pos'][:,2]<z+.03)
            ks=[BONES.index(b) for b in('head','hair1','hair2','hair3')]; f=t*3; i=np.minimum(f.astype(int),2); fr=f-i; hp['J'][:,0]=np.array(ks)[i];hp['J'][:,1]=np.array(ks)[i+1];hp['W'][:,0]=1-fr;hp['W'][:,1]=fr
        prims.append(hp)
    hb=np.array([0,ny+.02,H.back-.01])
    for i,b in enumerate(('hair1','hair2','hair3')): B[b]=hb-np.array([0,.17*i,0])
    for b,(x,z) in dict(coatFL=(.09,.09),coatFR=(-.09,.09),coatBL=(.09,-.09),coatBR=(-.09,-.09)).items(): B[b]=np.array([x,hy-.02,z])
    # accessories (flat colour swatches)
    sw=['#ffffff']*16; ac=[]
    def swc(h): 
        for i in range(1,16):
            if sw[i]==h: return i
            if sw[i]=='#ffffff': sw[i]=h; return i
    if s.get('collar'):
        c0,hh=s['collar']; nk=[p for p in body if len(p['pos'])>1000][0]['pos']; r=.074 if sex=='m' else .062; ac.append(ringstrip([0,ny-.018,B['neck'][2]+.018],r,r*1.0,hh*1.7,swc(c0),'neck',28,332,n=26,th=.010,tilt=-.018,flare=.012))
    for a in s.get('acc',[]):
        q=a.split(':')
        if q[0]=='headband':
            k=swc(q[1]); ac.append(ringstrip([0,H.eye+u*.40,H.c[2]+.002],H.R[0]*.985,H.R[2]*.99,u*.17,k,'head',tilt=.006,n=30))
            for sg in(-1,1): v,uu,i,b=lock([sg*.01,H.eye+u*.36,H.back-.012],[sg*.35,-.35,-1],u*2.0,u*.10,g=(0,-1.1,0),out=[0,1,0],flat=.12,belly=.2,tip=.6); ac.append((v,swuv(k,len(v)),i,'hair1' if s['hair'] not in('pony',) else 'head'))
        if q[0]=='earring':
            for sg in(-1,1): ac.append((lambda t:(t[0],swuv(swc(q[1]),len(t[0])),t[2],t[3]))(ball([sg*(H.wx+.018),H.eye-u*.42,H.c[2]+.005],u*.12,'head',5,(.45,1,1))))
        if q[0]=='glasses':
            k=swc(q[1]); y=H.eye; 
            for sg in(-1,1):
                if len(q)>2: ac.append(box([sg*.036,y-.002,H.front-.012],[.056,.036,.008],k,'head'))
                else:
                    for (dx,dy,sx,sy) in((0,.016,.052,.004),(0,-.016,.052,.004),(-.025,0,.004,.034),(.025,0,.004,.034)): ac.append(box([sg*.036+dx,y+dy-.002,H.front-.010],[sx,sy,.005],k,'head'))
                ac.append(box([sg*(H.wx-.008),y+.008,H.c[2]+.055],[.004,.005,.10],k,'head'))
            ac.append(box([0,y+.004,H.front-.004],[.022,.005,.005],k,'head'))
        if q[0]=='phones':
            k=swc(q[1]);k2=swc(q[2]); t=ringstrip([0,0,0],.070,.062,.016,k,'neck',95,265,n=18,th=.012); v=t[0]; ac.append((v+[0,ny-.005,B['neck'][2]+.0],t[1],t[2],'neck'))
            for sg in(-1,1): t=ball([sg*.066,ny-.022,B['neck'][2]+.055],.034,'neck',6,(.9,1,.55)); ac.append((t[0],swuv(k2,len(t[0])),t[2],'neck'))
        if q[0]=='shoulder':
            for sg,sd in((1,'left'),(-1,'right')):
                t=ball([sg*(ua+.018),B['leftUpperArm'][1]+.022,B['leftUpperArm'][2]],.088,sd+'UpperArm',7,(1,.62,1)); ac.append((t[0],swuv(swc(q[1]),len(t[0])),t[2],t[3]))
                for z in(-.045,0,.045): v,uu,i,b=lock([sg*(ua+.03),B['leftUpperArm'][1]+.055,z+B['leftUpperArm'][2]],[sg*.5,1,0],.07,.016,g=(0,0,0),flat=1,seg=3,belly=.05); ac.append((v,swuv(swc(q[2]),len(v)),i,sd+'UpperArm'))
        if q[0]=='tv':
            c0=np.array([0,H.eye+.015,H.c[2]]); k=swc('#4a3c44');k2=swc('#201a26');k3=swc('#c9b89a'); ac.append(box(c0,[.36,.29,.27],k,'head')); ac.append(box(c0+[0,0,.137],[.33,.26,.012],k3,'head')); ac.append(box(c0+[.125,-.0,.145],[.055,.23,.012],k,'head'))
            for d in(.07,.02): t=ball(c0+[.125,d,.152],.017,'head',5,(1,1,.6)); ac.append((t[0],swuv(k3,len(t[0])),t[2],'head'))
            for d in range(4): ac.append(box(c0+[.125,-.05-d*.018,.152],[.036,.006,.006],k2,'head'))
            for sg in(-1,1): v,uu,i,b=lock(c0+[sg*.02,.14,0],[sg*.55,1,0],.27,.006,g=(0,0,0),flat=1,seg=2,belly=.9,tip=1); ac.append((v,swuv(k3,len(v)),i,'head')); 
            q=box(c0+[-.028,0,.146],[.235,.215,.010],0,'head'); ac.append((q[0],np.tile([[.875,.875]],(len(q[0]),1)),q[2],'head')); sw[15]='#10ff20'
            F=[];body=[p for p in body if not(p['pos'][:,1].min()>B['head'][1]-.02 )]; body=[keep(p,p['pos'][:,1]<B['head'][1]+.03) if len(p['pos'])>1700 else p for p in body]
    if ac: prims.append(join(ac,mat='sw'))
    if F: face80(F,sex,{**s.get('face',{}),'scowl':s.get('scowl',.12)})
    if s.get('puffleg'):
        for p in body: puff(p,lambda v:s['puffleg']*ss(.13,.18,v[:,1])*ss(.47,.42,v[:,1])*(np.abs(v[:,0])<.25)*(1 if 1 else 0))
    for p in bot: puff(p,s.get('puffb',0))
    for p in top: puff(p,s.get('pufft',0))
    # ---- paint atlas, twice the size and filtered down so no edge has stairs
    everything=F+prims+body+top+bot+sho
    for p in top+bot+body: renorm(p)
    occlusion(everything)
    A=Image.new('RGBA',(AW,AH),(0,0,0,0)); K2=2
    def paste(k,im): A.paste(im.resize((LAY[k][2],LAY[k][3]),Image.LANCZOS) if im.size!=LAY[k][2:] else im,LAY[k][:2])
    def paint(k,ps,fn,shc=.62,hic=1,ta=1.0,orig=None,ao=(.50,.30),mat=CLOTH,grad=.10):
        if not ps: return
        size=(LAY[k][2]*K2,LAY[k][3]*K2); P,N,M,O=posmap(ps,size); c=Pt(P,N,M,B); c.C=np.zeros(P.shape,np.float32); fn(c,s)
        sk=skinmask(c.C)&(c.S if k in('body','face') else skinmask(c.C)); sh,dp,hi=tone(orig or ps[0]['tex'],size,ta,k=K2)
        rs=np.random.RandomState(7); wob=ndi.zoom(ndi.gaussian_filter(rs.randn(size[1]//16,size[0]//16),2.2),16,order=1)[:size[1],:size[0]]*.16
        o1=ss(ao[0]+.035,ao[0]-.035,O+wob*.35); o2=ss(ao[1]+.03,ao[1]-.03,O+wob*.3); f=np.where(sk,.42,1.); sh=np.maximum(sh*f*hic_(hic),o1); dp=np.maximum(dp*f*hic_(hic)*.8,o2)
        base=c.C; y=P[...,1]; t=ss(y[M].min(),y[M].max(),y) if M.any() else 1; gr=(1-grad*.8+grad*1.4*t+wob*.12)[...,None]
        col=np.clip(base*gr,0,255); a1=np.where(sk[...,None],shade(base,1,True),shade(base,1)); a2=np.where(sk[...,None],shade(a1,.55,True),shade(a1,.72)); lt=np.minimum(255,base*np.where(sk[...,None],1.05,1.17)+np.where(sk[...,None],7,16))
        soft=ss(ao[0]+.24,ao[0],O)[...,None]*.42; col=col*(1-soft)+a1*soft; h=(hi*hic*np.where(sk,.35,.85)*(1-o1))[...,None]; col=col*(1-h)+lt*h
        if sk.any(): bl=(ss(.72,.52,O)*sk*.30)[...,None]; col=col*(1-bl)+np.minimum(255,base*np.array([1.02,.80,.74]))*bl
        for m,q in((sh,a1),(dp,a2)): col=col*(1-m[...,None])+q*m[...,None]
        al=np.where(sk,SKIN,mat).astype(np.float32)
        if k=='top' and tk=='coat': al=np.where((np.asarray(ps[0]['tex'].resize(size))[...,3]>110)|(P[...,1]>hy+.02),al,0)
        rgb=Image.fromarray(np.clip(col,0,255).astype(np.uint8)).resize(LAY[k][2:],Image.LANCZOS); rgb.putalpha(Image.fromarray(np.clip(al,0,255).astype(np.uint8)).resize(LAY[k][2:],Image.BOX)); paste(k,rgb)
    sc=[hexc(v) for v in SK.values()]
    def skinmask(C):
        m=np.zeros(C.shape[:2],bool); b=hexc(SK[s.get('skin','fair')]); n=C/(C.sum(-1,keepdims=True)+1e-6); m|=(np.abs(n-b/b.sum()).sum(-1)<.075)&(C.sum(-1)>b.sum()*.55); return m
    hic_=lambda h:1.
    paint('body',body,P_body,.80,.35,.62,ao=(.34,.16),grad=.04)
    if top: paint('top',top,s['paint_top'],.60,1,1.05)
    if bot: paint('bottom',bot,s['bottom'],.60,1,1.0,ao=(.42,.24),grad=.20)
    if sho: paint('shoes',sho,s['shoes'],.7,.6,.7,mat=GLOSS,ao=(.34,.2))
    if F:
        sk=[p for p in F if 'Face_00_SKIN' in p['mat']]; skin=hexc(SK[s.get('skin','fair')])
        def fp(c,s):
            c.C[:]=skin; c.S[:]=True; f=[p for p in F if 'FaceMouth' in p['mat']][0]['pos']; my=f[:,1].mean(); e=H.eye
            fr=c.nz>.1; nb=(e*.40+my*.60)
            c.C[fr&(c.x<-.0008)&(c.x>-.0095*np.clip((nb+.020-c.y)/.024,0,1))&(c.y>nb-.003)&(c.y<nb+.020)]=skin*.74+[20,0,14]
            c.C[fr&(np.abs(c.y-(my-.017))<.0016)&(c.ax<.009)]=skin*.78+[14,0,10]
            if s.get('lip'): 
                l=fr&(((c.x/.0195)**2+((c.y-(my+.0005))/np.where(c.y>my,.0052,.0066))**2)<1); c.C[l]=hexc(s['lip']); c.C[l&(np.abs(c.y-my)<.0008)]=hexc(s['lip'])*.4
            else: c.C[fr&(np.abs(c.y-my+.0010)<.0011)&(c.ax<.021)]=[70,26,40]
            if sex=='f': 
                for sg in(-1,1): w=(np.exp(-(np.hypot((c.x-sg*.050)/.017,(c.y-(e-.032))/.011)**2))*fr*.34)[...,None]; c.C[:]=c.C*(1-w)+np.array([240,120,112.])*w
            elif name in('goro','iwao','hakuun','salary','aloha'):
                for sg in(-1,1): c.C[fr&(np.abs((c.ax-.050)*1.0+(c.y-(my+.012))*.55)<.0011)&(c.y<my+.028)&(c.y>my-.012)]=skin*.76+[14,0,10]
            c.C[(c.y<H.chin-.0)&(c.nz<.25)]=skin*[.90,.74,.74]; c.C[(c.ny<-.62)&(c.y<my-.024)]=skin*[.90,.74,.74]
        paint('face',sk,fp,1,0,.01,ao=(.30,.12),grad=0)
        G=lambda k:[p for p in F if k in p['mat']][0]['tex']
        paste('iris',irisimg(s['iris'])); paste('lash',recolor(G('Eyelash'),'#1a0f22',(512,128))); paste('line',recolor(G('Eyeline'),'#1a0f22',(512,128),110)); paste('brow',recolor(G('FaceBrow'),s.get('face',{}).get('browcol') or s['hc'][2],(512,128),70)); paste('white',recolor(G('EyeWhite'),'#f4f0f2',(256,128),60)); 
        mt=G('FaceMouth').resize((256,256)); q=mt.convert('P',palette=Image.ADAPTIVE,colors=6).convert('RGB').convert('RGBA'); q.putalpha(EYE); paste('mouth',q)
    if s.get('hair'): paste('hair',hairimg(*[s['hc'][i] for i in(0,1,2)]))
    S=Image.new('RGBA',(128,128)); d=ImageDraw.Draw(S)
    for i,h in enumerate(sw): d.rectangle([i%4*32,i//4*32,i%4*32+31,i//4*32+31],fill=(*[int(v) for v in hexc(h)],CLOTH if h=='#10ff20' else GLOSS))
    paste('sw',S)
    # ---- merge
    def key(p):
        m=p['mat']
        for k,t in(('EyeIris','iris'),('Eyelash','lash'),('Eyeline','line'),('FaceBrow','brow'),('EyeWhite','white'),('FaceMouth','mouth'),('Face_00_SKIN','face'),('Body_00','body'),('Tops','top'),('Bottoms','bottom'),('Shoes','shoes'),('hair','hair'),('sw','sw')):
            if k in m: return t
    allp=F+prims+body+top+bot+sho
    NB=reshape(allp,B,s['shape']); 
    fc=np.array([0,NB['head'][1]+.06,NB['head'][2]+.02])
    for p in F:
        if key(p)=='face': n=p['pos']-fc; n/=np.linalg.norm(n,axis=1,keepdims=True); q=p['nrm']*.25+n*.75; p['nrm']=q/np.linalg.norm(q,axis=1,keepdims=True)
    MO=['A','I','O','Blink','Angry','Joy','Sorrow','Surprised']; out={}
    for g,ps in(('face',F),('body',prims+body+top+bot+sho)):
        if not ps: continue
        pos=np.concatenate([p['pos'] for p in ps]);nr=np.concatenate([p['nrm'] for p in ps]);J=np.concatenate([p['J'] for p in ps]);Wt=np.concatenate([p['W'] for p in ps]);uv=[];ix=[];o=0;ol=[]
        for p in ps:
            k=key(p); x,y,w,h=LAY[k]; q=np.clip(p['uv'],0.002,.998); uv.append(np.stack([(x+q[:,0]*w)/AW,(y+q[:,1]*h)/AH],1)); ix.append(p['idx']+o); o+=len(p['pos']); ol.append(np.full(len(p['pos']),{'iris':0,'lash':0,'line':0,'white':0,'brow':0,'mouth':0,'face':.6,'hair':1.0}.get(k,.95 if k!='sw' else .8)))
        srt=np.argsort(-Wt,1);J=np.take_along_axis(J,srt,1);Wt=np.take_along_axis(Wt,srt,1);Wt/=Wt.sum(1,keepdims=True)
        out[g]=dict(pos=pos,nrm=nr,uv=np.concatenate(uv),J=J,W=Wt,idx=np.concatenate(ix),ol=np.concatenate(ol),mor=[np.concatenate([p['morph'].get(m,np.zeros_like(p['pos'])) for p in ps]) for m in MO] if g=='face' else [])
    return out,NB,A,MO
def export(name,od):
    out,NB,A,MO=build(name); blob=b'';hdr=dict(name=name,sex=C[name]['sex'],bones=[],meshes={},morphs=MO,height=round(max(m['pos'][:,1].max() for m in out.values()),3))
    for b in BONES: hdr['bones'].append([b,BONES.index(PAR[b]) if PAR[b] else -1,[round(float(x),5) for x in NB[b]]])
    def put(a):
        nonlocal blob
        while len(blob)%4: blob+=b'\0'
        o=len(blob);blob+=a.tobytes();return [o,int(a.size)]
    for g,m in out.items():
        sc=float(np.abs(m['pos']).max()); w=np.round(m['W']*255).astype(int); w[:,0]+=255-w.sum(1)
        h=dict(n=len(m['pos']),scale=sc,pos=put(np.round(m['pos']/sc*32767).astype(np.int16)),nrm=put(np.round(np.concatenate([m['nrm'],m['ol'][:,None]],1)*127).astype(np.int8)),uv=put(np.round(m['uv']*65535).astype(np.uint16)),j=put(m['J'].astype(np.uint8)),w=put(w.astype(np.uint8)),idx=put(m['idx'].astype(np.uint16)))
        if m['mor']: h['mor']=[put(np.round(d/.08*32767).clip(-32767,32767).astype(np.int16)) for d in m['mor']]
        hdr['meshes'][g]=h
    open(f'{od}/{name}.json','w').write(json.dumps(hdr,separators=(',',':'))); open(f'{od}/{name}.bin','wb').write(blob)
    # bleed colour under transparent texels so mips stay clean
    a=np.asarray(A).copy(); m=a[...,3]>60; ix=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True); a[...,:3]=a[ix[0],ix[1]][...,:3]; 
    im=Image.fromarray(a); im.save(f'{od}/{name}.webp',quality=84,method=6,exact=True)
    print(name,{g:(len(m['pos']),len(m['idx'])) for g,m in out.items()},len(blob)//1024,'KB',os.path.getsize(f'{od}/{name}.webp')//1024,'KB',hdr['height'])
if __name__=='__main__':
    od='../game/chars'; os.makedirs(od,exist_ok=True)
    for n in(sys.argv[1:] or C): export(n,od)
