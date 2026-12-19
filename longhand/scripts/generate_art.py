#!/usr/bin/env python3
"""Original code-drawn artwork pack for Longhand. No third-party assets."""
import math, random, os, csv, zipfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.environ.get("LONGHAND_ART_ROOT") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "public/art")
SS = 2

def C(h, a=255):
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def mix(c1,c2,t):
    return tuple(int(c1[i]+(c2[i]-c1[i])*t) for i in range(3))+(255,)

class Cv:
    def __init__(self,w,h,grad=None,bg=None):
        self.w,self.h=w,h
        if grad:
            small=Image.new('RGBA',(1,256))
            for y in range(256): small.putpixel((0,y),mix(C(grad[0]),C(grad[1]),y/255))
            self.img=small.resize((w*SS,h*SS))
        else:
            self.img=Image.new('RGBA',(w*SS,h*SS),bg or (0,0,0,0))
        self.d=ImageDraw.Draw(self.img,'RGBA')
    def box(self,b): return [x*SS for x in b]
    def pts(self,p): return [(x*SS,y*SS) for x,y in p]
    def ellipse(self,b,**k): self.d.ellipse(self.box(b),**k)
    def rect(self,b,**k): self.d.rectangle(self.box(b),**k)
    def rrect(self,b,r,**k): self.d.rounded_rectangle(self.box(b),radius=r*SS,**k)
    def poly(self,p,**k): self.d.polygon(self.pts(p),**k)
    def line(self,p,w=4,**k): self.d.line(self.pts(p),width=max(1,int(w*SS)),joint='curve',**k)
    def arc(self,b,s,e,w=4,**k): self.d.arc(self.box(b),s,e,width=max(1,int(w*SS)),**k)
    def pieslice(self,b,s,e,**k): self.d.pieslice(self.box(b),s,e,**k)
    def chord(self,b,s,e,**k): self.d.chord(self.box(b),s,e,**k)
    def finish(self):
        return self.img.resize((self.w,self.h),Image.LANCZOS)
    def save(self,path,quality=90):
        os.makedirs(os.path.dirname(path),exist_ok=True)
        im=self.finish()
        if path.lower().endswith(('.jpg','.jpeg')):
            im.convert('RGB').save(path,quality=quality,optimize=True,progressive=True)
        else:
            im.save(path,optimize=True)
        return path

# ---------- motifs ----------
def star(cv,cx,cy,r,fill,points=5,inner=0.48,rot=-90):
    p=[]
    for i in range(points*2):
        rad=r if i%2==0 else r*inner
        a=math.radians(rot+i*180/points)
        p.append((cx+rad*math.cos(a),cy+rad*math.sin(a)))
    cv.poly(p,fill=fill)

def heart_pts(cx,cy,s):
    p=[]
    for i in range(80):
        t=2*math.pi*i/80
        x=16*math.sin(t)**3
        y=13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)
        p.append((cx+x*s/17,cy-y*s/17))
    return p
def heart(cv,cx,cy,s,fill,outline=None,w=5):
    cv.poly(heart_pts(cx,cy,s),fill=fill,outline=outline,width=int(w*SS) if outline else 1)

def leaf(cv,cx,cy,length,width,angle,fill,vein=None):
    a=math.radians(angle); ux,uy=math.cos(a),math.sin(a); vx,vy=-uy,ux
    left=[];right=[]
    for i in range(21):
        t=i/20; along=(t-0.5)*length; wid=math.sin(math.pi*t)*width/2
        left.append((cx+along*ux+wid*vx,cy+along*uy+wid*vy))
        right.append((cx+along*ux-wid*vx,cy+along*uy-wid*vy))
    cv.poly(left+right[::-1],fill=fill)
    if vein: cv.line([(cx-length*0.42*ux,cy-length*0.42*uy),(cx+length*0.46*ux,cy+length*0.46*uy)],3,fill=vein)

def flower(cv,cx,cy,r,petal,centre,petals=6,outline=None):
    for i in range(petals):
        a=360*i/petals-90
        px=cx+math.cos(math.radians(a))*r*0.58; py=cy+math.sin(math.radians(a))*r*0.58
        leaf(cv,px,py,r*1.05,r*0.72,a,petal)
    cv.ellipse([cx-r*0.34,cy-r*0.34,cx+r*0.34,cy+r*0.34],fill=centre,outline=outline,width=int(3*SS) if outline else 1)
    for dx,dy in [(-.13,-.08),(.12,-.12),(0,.14),(-.16,.12),(.17,.1)]:
        cv.ellipse([cx+dx*r-4,cy+dy*r-4,cx+dx*r+4,cy+dy*r+4],fill=C('#ffffff',110))

def rose(cv,cx,cy,r,main,dark,light):
    for rr,col in [(1,dark),(.86,main),(.68,light),(.5,main),(.34,dark)]:
        cv.ellipse([cx-r*rr,cy-r*rr*0.92,cx+r*rr,cy+r*rr*0.92],fill=col)
    for k in range(3):
        rr=r*(0.72-k*0.18)
        cv.arc([cx-rr,cy-rr*0.9,cx+rr,cy+rr*0.9],200+k*55,500+k*55,9,fill=dark)
    cv.ellipse([cx-r*.16,cy-r*.15,cx+r*.16,cy+r*.15],fill=light)

def crescent(cv,cx,cy,r,fill):
    layer=Image.new('RGBA',(int(r*4*SS),int(r*4*SS)),(0,0,0,0))
    d=ImageDraw.Draw(layer)
    d.ellipse([r*SS,r*SS,3*r*SS,3*r*SS],fill=fill)
    d.ellipse([1.55*r*SS,0.72*r*SS,3.55*r*SS,2.72*r*SS],fill=(0,0,0,0))
    cv.img.alpha_composite(layer,(int((cx-2*r)*SS),int((cy-2*r)*SS)))
    cv.d=ImageDraw.Draw(cv.img,'RGBA')

def bow(cv,cx,cy,s,main,dark):
    leaf(cv,cx-s*0.52,cy,s*1.15,s*0.72,180,main)
    leaf(cv,cx+s*0.52,cy,s*1.15,s*0.72,0,main)
    cv.poly([(cx-8,cy+10),(cx-s*0.55,cy+s*0.95),(cx-s*0.18,cy+s*0.82),(cx,cy+s*0.35)],fill=dark)
    cv.poly([(cx+8,cy+10),(cx+s*0.55,cy+s*0.95),(cx+s*0.18,cy+s*0.82),(cx,cy+s*0.35)],fill=dark)
    cv.ellipse([cx-s*.2,cy-s*.2,cx+s*.2,cy+s*.2],fill=dark)

def balloon(cv,cx,cy,w,h,fill,hi=True):
    cv.ellipse([cx-w/2,cy-h/2,cx+w/2,cy+h/2],fill=fill)
    cv.poly([(cx-14,cy+h/2-4),(cx+14,cy+h/2-4),(cx,cy+h/2+28)],fill=fill)
    if hi: cv.ellipse([cx-w*0.32,cy-h*0.34,cx-w*0.08,cy-h*0.05],fill=C('#ffffff',105))

def gift(cv,cx,cy,s,boxc,rib):
    cv.rrect([cx-s*.42,cy-s*.12,cx+s*.42,cy+s*.48],10,fill=boxc)
    cv.rrect([cx-s*.48,cy-s*.34,cx+s*.48,cy-s*.08],10,fill=mix(boxc,C('#ffffff'),0.18))
    cv.rect([cx-s*.09,cy-s*.34,cx+s*.09,cy+s*.48],fill=rib)
    bow(cv,cx,cy-s*.48,s*.42,rib,mix(rib,C('#000000'),0.18))

def lantern(cv,cx,cy,w,h,body,gold):
    cv.line([(cx,cy-h*.62),(cx,cy-h*.42)],6,fill=gold)
    cv.ellipse([cx-13,cy-h*.68,cx+13,cy-h*.55],outline=gold,width=int(6*SS))
    cv.poly([(cx-w*.28,cy-h*.42),(cx+w*.28,cy-h*.42),(cx+w*.42,cy-h*.22),(cx-w*.42,cy-h*.22)],fill=gold)
    cv.rrect([cx-w/2,cy-h*.22,cx+w/2,cy+h*.3],int(w*.18),fill=body,outline=gold,width=int(7*SS))
    cv.ellipse([cx-w*.27,cy-h*.12,cx+w*.27,cy+h*.2],fill=C('#ffe9a8',205))
    for dx in (-.32,0,.32):
        cv.line([(cx+dx*w,cy-h*.2),(cx+dx*w,cy+h*.28)],5,fill=gold)
    cv.poly([(cx-w*.42,cy+h*.3),(cx+w*.42,cy+h*.3),(cx+w*.2,cy+h*.48),(cx-w*.2,cy+h*.48)],fill=gold)
    cv.line([(cx,cy+h*.48),(cx,cy+h*.62)],6,fill=gold)
    star(cv,cx,cy+h*.7,20,gold,points=8,inner=.55)

def snowflake(cv,cx,cy,r,col,w=8):
    for i in range(6):
        a=math.radians(i*60-90); x2=cx+r*math.cos(a); y2=cy+r*math.sin(a)
        cv.line([(cx,cy),(x2,y2)],w,fill=col)
        for t in (.55,.78):
            bx=cx+r*t*math.cos(a); by=cy+r*t*math.sin(a)
            for da in (-38,38):
                aa=a+math.radians(da); cv.line([(bx,by),(bx+r*.24*math.cos(aa),by+r*.24*math.sin(aa))],max(3,w-2),fill=col)
    cv.ellipse([cx-12,cy-12,cx+12,cy+12],fill=col)

def holly(cv,cx,cy,s,green,red):
    for ang in (-145,-95,-35,25,145):
        leaf(cv,cx+math.cos(math.radians(ang))*s*.42,cy+math.sin(math.radians(ang))*s*.42,s*.95,s*.48,ang,green,C('#ffffff',70))
    for dx,dy in [(-.16,.08),(.14,-.02),(0,.24)]:
        cv.ellipse([cx+dx*s-s*.15,cy+dy*s-s*.15,cx+dx*s+s*.15,cy+dy*s+s*.15],fill=red)
        cv.ellipse([cx+dx*s-s*.07,cy+dy*s-s*.08,cx+dx*s-s*.01,cy+dy*s-s*.02],fill=C('#ffffff',150))

def pine_branch(cv,x,y,length,angle,green):
    a=math.radians(angle); ux,uy=math.cos(a),math.sin(a)
    cv.line([(x,y),(x+length*ux,y+length*uy)],9,fill=C('#6b4632'))
    for i in range(13):
        t=0.08+0.9*i/12; bx=x+length*t*ux; by=y+length*t*uy; ll=length*0.28*(1-t*0.55)
        for da in (-52,52):
            aa=a+math.radians(da)
            cv.line([(bx,by),(bx+ll*math.cos(aa),by+ll*math.sin(aa))],7,fill=green)

def eight_star(cv,cx,cy,r,fill,inner_col=None):
    for rot in (0,45):
        p=[]
        for i in range(4):
            a=math.radians(rot+45+i*90); p.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        cv.poly(p,fill=fill)
    if inner_col: cv.ellipse([cx-r*.28,cy-r*.28,cx+r*.28,cy+r*.28],fill=inner_col)

def confetti(cv,rng,n,box,cols,alpha=255,smin=10,smax=30):
    x0,y0,x1,y1=box
    for _ in range(n):
        x=rng.uniform(x0,x1); y=rng.uniform(y0,y1); s=rng.uniform(smin,smax); col=cols[rng.randrange(len(cols))]
        col=col[:3]+(alpha,)
        k=rng.randrange(3)
        if k==0: cv.ellipse([x-s/2,y-s/2,x+s/2,y+s/2],fill=col)
        elif k==1:
            a=rng.uniform(0,360); leaf(cv,x,y,s*1.7,s*.55,a,col)
        else: star(cv,x,y,s*.75,col,points=5,rot=rng.uniform(0,360))

def sprig(cv,cx,cy,length,angle,green,berry=None):
    a=math.radians(angle); ux,uy=math.cos(a),math.sin(a)
    cv.line([(cx-length/2*ux,cy-length/2*uy),(cx+length/2*ux,cy+length/2*uy)],6,fill=green)
    for i in range(7):
        t=-0.42+0.14*i; bx=cx+length*t*ux; by=cy+length*t*uy; ll=length*0.24*(1-abs(t))
        leaf(cv,bx+math.cos(a-0.8)*ll/2,by+math.sin(a-0.8)*ll/2,ll,ll*.42,math.degrees(a-0.8),green)
        leaf(cv,bx+math.cos(a+0.8)*ll/2,by+math.sin(a+0.8)*ll/2,ll,ll*.42,math.degrees(a+0.8),mix(green,C('#ffffff'),.18))
    if berry:
        for t in (-.25,0,.25):
            bx=cx+length*t*ux; by=cy+length*t*uy
            cv.ellipse([bx-13,by-13,bx+13,by+13],fill=berry)

THEMES={
 'birthday':dict(grad=('#bfe8f7','#fff3d6'),inside=('#fffaf0','#fff3df'),cols=[C('#ef6aa5'),C('#ffd166'),C('#2ec4b6'),C('#4ea8de'),C('#ff8fab')],accent=C('#ef6aa5'),dark=C('#31556b')),
 'eid':dict(grad=('#10294f','#1d4a73'),inside=('#fdf8ec','#f7ecd2'),cols=[C('#d4af37'),C('#f2d57e'),C('#ffffff'),C('#7fb3d5')],accent=C('#d4af37'),dark=C('#10294f')),
 'christmas':dict(grad=('#173f2c','#2d6a4f'),inside=('#fffaf0','#f3ead8'),cols=[C('#c0392b'),C('#d4af37'),C('#ffffff'),C('#74c69d')],accent=C('#c0392b'),dark=C('#173f2c')),
 'thanks':dict(grad=('#e8f0e4','#fdf3e7'),inside=('#fffdf7','#f7f0e3'),cols=[C('#8aab7c'),C('#e8a2b4'),C('#f2c6c2'),C('#d9a441')],accent=C('#7d9b6a'),dark=C('#4a5d43')),
 'love':dict(grad=('#fde8ec','#fff5f0'),inside=('#fffafa','#fdeef1'),cols=[C('#e75480'),C('#c9184a'),C('#ff8fab'),C('#ffb3c6')],accent=C('#c9184a'),dark=C('#7a1f3d')),
 'plain':dict(grad=('#ffffff','#f2f2f0'),inside=('#ffffff','#fafafa'),cols=[C('#444444'),C('#999999'),C('#cccccc')],accent=C('#444444'),dark=C('#222222')),
}

def mini(cv,theme,cx,cy,s,col=None,idx=0):
    t=THEMES[theme]; col=col or t['cols'][idx%len(t['cols'])]
    if theme=='birthday':
        if idx%3==0: star(cv,cx,cy,s,col)
        elif idx%3==1: cv.ellipse([cx-s*.6,cy-s*.6,cx+s*.6,cy+s*.6],fill=col)
        else: leaf(cv,cx,cy,s*1.7,s*.55,idx*37,col)
    elif theme=='eid':
        if idx%3==0: star(cv,cx,cy,s,col,points=8,inner=.55)
        elif idx%3==1: crescent(cv,cx,cy,s*.85,col)
        else: eight_star(cv,cx,cy,s,col)
    elif theme=='christmas':
        if idx%3==0: snowflake(cv,cx,cy,s,col,w=5)
        elif idx%3==1: star(cv,cx,cy,s,col)
        else: cv.ellipse([cx-s*.55,cy-s*.55,cx+s*.55,cy+s*.55],fill=col)
    elif theme=='thanks':
        if idx%2==0: flower(cv,cx,cy,s,col,C('#fff3c4'),petals=5)
        else: leaf(cv,cx,cy,s*1.8,s*.8,idx*43,col)
    elif theme=='love':
        heart(cv,cx,cy,s,col)
    else:
        if idx%2==0:
            cv.poly([(cx,cy-s),(cx+s*.62,cy),(cx,cy+s),(cx-s*.62,cy)],outline=col,width=int(4*SS))
            cv.ellipse([cx-6,cy-6,cx+6,cy+6],fill=col)
        else:
            leaf(cv,cx,cy,s*1.7,s*.65,-45,col)

def paper_noise(cv,seed,alpha=7):
    rng=random.Random(seed)
    small=Image.new('RGBA',(375,525),(0,0,0,0)); px=small.load()
    for y in range(525):
        for x in range(375):
            v=rng.randrange(256); px[x,y]=(v,v,v,alpha)
    noise=small.resize(cv.img.size).filter(ImageFilter.GaussianBlur(1.2))
    cv.img.alpha_composite(noise); cv.d=ImageDraw.Draw(cv.img,'RGBA')

def front_bg(theme):
    t=THEMES[theme]; cv=Cv(1500,2100,grad=t['grad']); rng=random.Random(hash(theme)%9999)
    # soft central glow / panel leaving room for hero + photo
    glow=C('#ffffff',34 if theme not in ('eid','christmas') else 20)
    cv.ellipse([-350,180,1850,1920],fill=glow)
    if theme=='birthday':
        confetti(cv,rng,150,(40,40,1460,2060),t['cols'],alpha=120,smin=12,smax=34)
    elif theme=='eid':
        for i in range(110):
            x=rng.uniform(50,1450); y=rng.uniform(50,2050)
            mini(cv,theme,x,y,rng.uniform(10,26),C('#f2d57e',rng.randrange(70,170)),i)
        # geometric border
        for x in range(90,1500,120):
            eight_star(cv,x,78,30,C('#d4af37',190)); eight_star(cv,x,2022,30,C('#d4af37',190))
        for y in range(200,2000,120):
            eight_star(cv,78,y,30,C('#d4af37',170)); eight_star(cv,1422,y,30,C('#d4af37',170))
    elif theme=='christmas':
        for i in range(120):
            x=rng.uniform(50,1450); y=rng.uniform(50,2050)
            snowflake(cv,x,y,rng.uniform(12,34),C('#ffffff',rng.randrange(60,160)),w=5)
        for i,x in enumerate(range(80,1500,145)):
            holly(cv,x,95,62,C('#2d6a4f'),C('#c0392b')); holly(cv,x,2005,62,C('#2d6a4f'),C('#c0392b'))
    elif theme=='thanks':
        for i in range(70):
            x=rng.choice([rng.uniform(40,330),rng.uniform(1170,1460),rng.uniform(40,1460)])
            y=rng.uniform(40,2060) if x<330 or x>1170 else rng.choice([rng.uniform(40,300),rng.uniform(1800,2060)])
            mini(cv,theme,x,y,rng.uniform(24,52),idx=i)
    elif theme=='love':
        for i in range(85):
            x=rng.uniform(60,1440); y=rng.uniform(60,2040)
            # keep centre calmer
            if 420<x<1080 and 620<y<1500 and rng.random()<0.75: continue
            heart(cv,x,y,rng.uniform(16,44),t['cols'][i%4][:3]+(rng.randrange(55,135),))
    else:
        for x in range(120,1500,120):
            for y in range(120,2100,120):
                cv.ellipse([x-4,y-4,x+4,y+4],fill=C('#bbbbbb',110))
    paper_noise(cv,hash(theme)%10000,2)
    return cv

def inside_bg(theme):
    t=THEMES[theme]; cv=Cv(1500,2100,grad=t['inside'])
    # art only in outer margin; middle 80% stays empty
    col=t['accent']
    cv.rrect([58,58,1442,2042],36,outline=col[:3]+(165,),width=int(5*SS))
    cv.rrect([86,86,1414,2014],28,outline=col[:3]+(80,),width=int(3*SS))
    for (x,y) in [(120,120),(1380,120),(120,1980),(1380,1980)]:
        mini(cv,theme,x,y,34,col[:3]+(190,),idx=1)
    for x in (430,750,1070):
        mini(cv,theme,x,105,20,col[:3]+(130,),idx=2)
        mini(cv,theme,x,1995,20,col[:3]+(130,),idx=3)
    paper_noise(cv,hash(theme+'in')%10000,2)
    return cv

# ---------- heroes ----------
def hero(theme):
    cv=Cv(1200,1100); t=THEMES[theme]
    if theme=='birthday':
        cols=[C('#ef6aa5'),C('#ffd166'),C('#2ec4b6'),C('#4ea8de'),C('#ff8fab'),C('#9b5de5')]
        pos=[(330,330,300,380),(560,240,330,420),(800,320,300,380),(450,500,260,330),(700,520,270,340)]
        for (x,y,w,h),col in zip(pos,cols):
            # string
            pts=[(x+math.sin(i/6)*22,y+h/2+28+i*34) for i in range(7)]
            cv.line(pts,5,fill=C('#7a6a5f',190))
            balloon(cv,x,y,w,h,col)
        # cake
        cv.ellipse([300,930,900,1010],fill=C('#ffffff',220),outline=C('#e8dcc8'),width=int(5*SS))
        cv.rrect([390,790,810,945],28,fill=C('#fff1f6'),outline=C('#ef6aa5'),width=int(6*SS))
        cv.rrect([440,680,760,800],24,fill=C('#ffe3ee'))
        for x in range(430,790,60): cv.ellipse([x-18,775,x+18,825],fill=C('#ef6aa5'))
        for x,col in [(510,cols[2]),(600,cols[1]),(690,cols[0])]:
            cv.rrect([x-13,575,x+13,685],8,fill=col)
            cv.ellipse([x-17,520,x+17,580],fill=C('#ffb703')); cv.ellipse([x-8,535,x+8,572],fill=C('#fff3c4'))
        confetti(cv,random.Random(7),45,(80,80,1120,1000),cols,alpha=220,smin=10,smax=24)
    elif theme=='eid':
        gold=C('#d4af37'); navy=C('#16365e'); deep=C('#0f2748')
        crescent(cv,850,235,150,gold); star(cv,985,150,52,C('#f2d57e'),points=8,inner=.55)
        lantern(cv,245,360,190,360,C('#1d4a73'),gold); lantern(cv,955,430,150,300,C('#1d4a73'),gold)
        # mosque skyline
        cv.rect([150,820,1050,1010],fill=deep)
        cv.rect([330,650,870,850],fill=navy)
        # main dome
        cv.pieslice([390,360,810,760],180,360,fill=navy,outline=gold,width=int(7*SS))
        cv.poly([(600,300),(655,430),(545,430)],fill=navy)
        cv.line([(600,300),(600,225)],9,fill=gold); crescent(cv,600,195,48,gold)
        for x in (245,955):
            cv.rect([x-42,520,x+42,850],fill=navy)
            cv.poly([(x-68,530),(x+68,530),(x,385)],fill=deep)
            cv.line([(x,385),(x,330)],7,fill=gold); star(cv,x,315,26,gold,points=8,inner=.55)
            cv.rrect([x-58,600,x+58,650],16,fill=gold)
        for x in (430,600,770):
            cv.rrect([x-58,690,x+58,850],52,fill=C('#ffe9a8'),outline=gold,width=int(6*SS))
            cv.line([(x,700),(x,845)],5,fill=gold)
        for x in range(210,1020,105): eight_star(cv,x,925,34,gold,deep)
        for i,(x,y) in enumerate([(180,180),(390,130),(500,250),(1050,650),(130,650)]):
            star(cv,x,y,30,C('#f2d57e'),points=8,inner=.55)
    elif theme=='christmas':
        cx,cy,R=600,540,360
        for i in range(56):
            a=math.radians(i*360/56); x=cx+R*math.cos(a); y=cy+R*math.sin(a)
            leaf(cv,x,y,190,82,math.degrees(a)+90,C('#2d6a4f') if i%2 else C('#40916c'),C('#ffffff',55))
        for i in range(40):
            a=math.radians(i*360/40+8); x=cx+(R-55)*math.cos(a); y=cy+(R-55)*math.sin(a)
            leaf(cv,x,y,140,62,math.degrees(a)+90,C('#1b4332') if i%2 else C('#74c69d'))
        rng=random.Random(3)
        for i in range(34):
            a=rng.uniform(0,2*math.pi); rr=R+rng.uniform(-70,70); x=cx+rr*math.cos(a); y=cy+rr*math.sin(a)
            col=[C('#c0392b'),C('#d4af37'),C('#ffffff')][i%3]
            cv.ellipse([x-24,y-24,x+24,y+24],fill=col); cv.ellipse([x-9,y-10,x+2,y+1],fill=C('#ffffff',160))
        for ang in (25,120,215,320):
            x=cx+R*math.cos(math.radians(ang)); y=cy+R*math.sin(math.radians(ang)); holly(cv,x,y,95,C('#2d6a4f'),C('#c0392b'))
        bow(cv,600,905,150,C('#c0392b'),C('#922b21'))
        cv.line([(600,215),(600,400)],7,fill=C('#d4af37',220))
        cv.ellipse([535,400,665,530],fill=C('#c0392b')); cv.ellipse([562,425,600,463],fill=C('#ffffff',170))
        cv.rrect([578,378,622,408],8,fill=C('#d4af37'))
        snowflake(cv,600,650,80,C('#d4af37',200),w=9)
    elif theme=='thanks':
        # bouquet wrap
        cv.poly([(430,620),(770,620),(660,1020),(540,1020)],fill=C('#f2e3cf'),outline=C('#d9c3a5'),width=int(6*SS))
        cv.poly([(430,620),(600,760),(770,620),(700,1020),(500,1020)],fill=C('#ead9c2',160))
        bow(cv,600,800,105,C('#8aab7c'),C('#6b8f5e'))
        # stems
        flowers=[(360,430,120,C('#e8a2b4')),(520,300,140,C('#f2c6c2')),(700,285,145,C('#e8a2b4')),(850,430,120,C('#f6d7a8')),(600,470,155,C('#ffffff')),(450,560,105,C('#f6d7a8')),(760,560,105,C('#ffffff'))]
        for x,y,r,col in flowers: cv.line([(600,700),(x,y+40)],10,fill=C('#7d9b6a'))
        for i in range(14):
            a=math.radians(200+i*11); x=600+330*math.cos(a); y=500+300*math.sin(a)
            leaf(cv,x,y,190,78,math.degrees(a),C('#8aab7c') if i%2 else C('#a7c49a'),C('#ffffff',70))
        for x,y,r,col in flowers: flower(cv,x,y,r,col,C('#d9a441'),petals=7)
        for x,y in [(300,620),(900,620),(600,150)]: sprig(cv,x,y,260,-70,C('#8aab7c'),C('#e8a2b4'))
    elif theme=='love':
        cx,cy,R=600,520,350
        for i in range(42):
            a=math.radians(i*360/42); x=cx+R*math.cos(a); y=cy+R*math.sin(a)
            leaf(cv,x,y,150,64,math.degrees(a)+90,C('#7d9b6a') if i%2 else C('#a7c49a'))
        for i in range(18):
            a=math.radians(i*360/18+10); x=cx+R*math.cos(a); y=cy+R*math.sin(a)
            if i%2: rose(cv,x,y,62,C('#e75480'),C('#c9184a'),C('#ffb3c6'))
            else: flower(cv,x,y,58,C('#ffb3c6'),C('#fff3c4'),petals=5)
        heart(cv,520,545,250,C('#e75480')); heart(cv,700,565,215,C('#c9184a'))
        cv.ellipse([430,430,510,500],fill=C('#ffffff',95))
        bow(cv,600,925,125,C('#ff8fab'),C('#c9184a'))
        for x,y,s in [(250,220,42),(950,210,50),(180,760,36),(1010,780,40)]:
            heart(cv,x,y,s,C('#ff8fab',205))
    else: # plain line motif
        col=C('#333333')
        cv.ellipse([300,220,900,820],outline=col,width=int(7*SS))
        cv.ellipse([340,260,860,780],outline=C('#999999'),width=int(3*SS))
        sprig(cv,600,540,520,-90,C('#555555'))
        flower(cv,600,300,78,C('#ffffff'),C('#333333'),petals=6,outline=col)
        cv.line([(430,880),(770,880)],6,fill=col); cv.line([(500,925),(700,925)],4,fill=C('#999999'))
    return cv

def corner(theme):
    cv=Cv(700,700); t=THEMES[theme]; col=t['accent']
    # quarter arcs in top-left; app rotates for other corners
    for r,w,a in [(620,7,200),(545,4,140),(470,3,90)]:
        cv.arc([-r,-r,r,r],0,90,w,fill=col[:3]+(a,))
    rng=random.Random(hash(theme+'c')%999)
    for i in range(13):
        ang=math.radians(4+i*7); rr=585+((i%3)-1)*58
        x=rr*math.cos(ang); y=rr*math.sin(ang)
        if x<665 and y<665: mini(cv,theme,x,y,34 if i%2 else 46,idx=i)
    for i in range(9):
        ang=math.radians(8+i*9); rr=430
        x=rr*math.cos(ang); y=rr*math.sin(ang)
        mini(cv,theme,x,y,24,col[:3]+(165,),idx=i+2)
    mini(cv,theme,120,120,62,idx=0)
    return cv

def divider(theme):
    cv=Cv(1000,80); col=THEMES[theme]['accent']
    cv.line([(30,40),(395,40)],5,fill=col[:3]+(190,)); cv.line([(605,40),(970,40)],5,fill=col[:3]+(190,))
    for x in (365,635): cv.ellipse([x-8,32,x+8,48],fill=col)
    mini(cv,theme,500,40,34,col,idx=0)
    mini(cv,theme,440,40,18,col[:3]+(170,),idx=1); mini(cv,theme,560,40,18,col[:3]+(170,),idx=2)
    return cv

def pattern(theme):
    t=THEMES[theme]; cv=Cv(800,800,bg=mix(C(t['grad'][0]),C(t['grad'][1]),0.5)); rng=random.Random(42)
    # grid with wrap copies -> seamless
    positions=[]
    for row in range(4):
        for col_i in range(4):
            x=100+col_i*200+(100 if row%2 else 0); y=100+row*200
            positions.append((x%800,y, row*4+col_i))
    for x,y,i in positions:
        for dx in (-800,0,800):
            for dy in (-800,0,800):
                mini(cv,theme,x+dx,y+dy,42,t['cols'][i%len(t['cols'])][:3]+(150,),idx=i)
    return cv

# ---------- sprites ----------
def sprite(theme,n):
    cv=Cv(500,500); cx=cy=250; t=THEMES[theme]
    if theme=='birthday':
        cols=t['cols']
        if n==1: confetti(cv,random.Random(11),55,(70,70,430,430),cols,smin=16,smax=38)
        elif n==2: star(cv,cx,cy,175,C('#ffd166')); star(cv,cx,cy,105,C('#ffb703'))
        elif n==3:
            cv.poly([(250,55),(405,420),(95,420)],fill=C('#ef6aa5'))
            for i,y in enumerate(range(170,410,75)): cv.line([(250-(y-55)*.42,y),(250+(y-55)*.42,y)],26,fill=cols[i%4])
            cv.ellipse([205,20,295,110],fill=C('#ffd166'))
            cv.rrect([80,405,420,450],18,fill=C('#2ec4b6'))
        elif n==4: gift(cv,cx,270,360,C('#4ea8de'),C('#ffd166'))
        elif n==5:
            for j,col in enumerate(cols[:3]):
                pts=[(130+j*110+math.sin(i/3.2)*55,60+i*38) for i in range(11)]
                cv.line(pts,22,fill=col)
        elif n==6:
            cv.line([(35,90),(250,175),(465,90)],7,fill=C('#7a6a5f'))
            for i in range(7):
                x=70+i*60; y=105+55*math.sin(math.pi*i/6)
                cv.poly([(x-42,y),(x+42,y),(x,y+105)],fill=cols[i%len(cols)])
        elif n==7: balloon(cv,cx,225,270,350,C('#2ec4b6')); cv.line([(250,430),(225,480)],6,fill=C('#7a6a5f'))
        elif n==8:
            cv.poly([(85,350),(415,235),(415,435),(85,435)],fill=C('#fff1f6'),outline=C('#ef6aa5'),width=int(7*SS))
            cv.line([(85,350),(415,235)],34,fill=C('#ef6aa5'))
            cv.line([(90,395),(410,300)],20,fill=C('#ffd166'))
            cv.line([(90,425),(410,345)],16,fill=C('#ffb3c6'))
            cv.ellipse([335,150,435,250],fill=C('#e75480')); cv.ellipse([360,172,390,202],fill=C('#ffffff',140))
            leaf(cv,400,150,80,38,-45,C('#7d9b6a'))
        elif n==9:
            cv.rrect([195,190,305,445],20,fill=C('#ffd166'))
            for y in range(240,430,55): cv.line([(200,y),(300,y-28)],20,fill=C('#ef6aa5'))
            cv.line([(250,205),(250,165)],7,fill=C('#7a4a21')); leaf(cv,250,118,120,62,-90,C('#ffb703')); leaf(cv,250,132,76,36,-90,C('#fff3c4'))
        else:
            cv.poly([(150,250),(350,250),(315,445),(185,445)],fill=C('#ff8fab'))
            for x in range(175,340,42): cv.line([(x,260),(x-12,435)],10,fill=C('#ffffff',130))
            cv.ellipse([135,105,365,285],fill=C('#fff1f6'),outline=C('#ef6aa5'),width=int(6*SS))
            for x,y in [(200,175),(270,145),(320,205)]: cv.ellipse([x-16,y-16,x+16,y+16],fill=C('#e75480'))
    elif theme=='eid':
        gold=C('#d4af37')
        if n==1: star(cv,cx,cy,180,gold,points=8,inner=.55); star(cv,cx,cy,82,C('#10294f'),points=8,inner=.55)
        elif n==2: crescent(cv,225,250,175,gold); star(cv,365,150,62,C('#f2d57e'),points=8,inner=.55)
        elif n==3: lantern(cv,cx,255,230,420,C('#1d4a73'),gold)
        elif n==4: eight_star(cv,cx,cy,190,gold,C('#10294f')); eight_star(cv,cx,cy,92,C('#f2d57e'),C('#10294f'))
        elif n==5:
            cv.poly([(250,45),(430,250),(250,455),(70,250)],fill=C('#16365e'),outline=gold,width=int(8*SS))
            cv.poly([(250,125),(355,250),(250,375),(145,250)],outline=gold,width=int(6*SS))
            star(cv,cx,cy,62,gold,points=8,inner=.55)
        elif n==6:
            cv.rect([90,360,410,450],fill=C('#16365e'))
            cv.pieslice([125,130,375,390],180,360,fill=C('#16365e'),outline=gold,width=int(7*SS))
            cv.line([(250,135),(250,75)],8,fill=gold); crescent(cv,250,58,38,gold)
            cv.rrect([205,300,295,450],42,fill=C('#ffe9a8'),outline=gold,width=int(6*SS))
        elif n==7:
            cv.ellipse([80,300,420,430],fill=gold); cv.ellipse([105,285,395,385],fill=C('#8a5a2b'))
            for x,y in [(175,320),(250,300),(325,320),(215,350),(290,350)]:
                cv.ellipse([x-42,y-26,x+42,y+26],fill=C('#6f4518')); cv.line([(x-30,y),(x+30,y)],5,fill=C('#a9743a'))
        elif n==8:
            cv.rrect([110,70,390,450],150,fill=C('#16365e'),outline=gold,width=int(9*SS))
            cv.rrect([155,115,345,450],105,outline=C('#f2d57e'),width=int(5*SS))
            crescent(cv,235,245,78,gold); star(cv,325,180,38,C('#f2d57e'),points=8,inner=.55)
        elif n==9:
            cv.line([(250,35),(250,190)],7,fill=gold)
            star(cv,cx,315,145,gold,points=8,inner=.55); star(cv,cx,315,62,C('#fff3c4'),points=8,inner=.55)
        else: lantern(cv,cx,255,200,400,C('#7a2e4d'),gold)
    elif theme=='christmas':
        if n==1: holly(cv,cx,cy,330,C('#2d6a4f'),C('#c0392b'))
        elif n==2:
            cv.line([(250,35),(250,105)],8,fill=C('#d4af37')); cv.rrect([218,95,282,140],10,fill=C('#d4af37'))
            cv.ellipse([105,135,395,450],fill=C('#c0392b')); cv.ellipse([160,185,235,285],fill=C('#ffffff',115))
            star(cv,300,330,48,C('#f2d57e'))
        elif n==3: snowflake(cv,cx,cy,185,C('#7fb3d5'),w=15)
        elif n==4: pine_branch(cv,70,420,470,-48,C('#2d6a4f'))
        elif n==5:
            sprig(cv,cx,cy,400,-55,C('#40916c'),C('#c0392b'))
            for x,y in [(180,330),(250,265),(325,200)]:
                cv.ellipse([x-34,y-34,x+34,y+34],fill=C('#c0392b')); cv.ellipse([x-14,y-15,x-2,y-3],fill=C('#ffffff',150))
        elif n==6: star(cv,cx,cy,185,C('#d4af37')); star(cv,cx,cy,110,C('#f2d57e'))
        elif n==7:
            cv.poly([(175,95),(330,95),(330,285),(405,345),(430,400),(405,450),(250,450),(175,390)],fill=C('#c0392b'))
            cv.ellipse([330,345,445,455],fill=C('#c0392b'))
            cv.rrect([150,55,355,145],24,fill=C('#ffffff'))
            cv.poly([(330,285),(405,345),(430,400),(405,450),(330,450)],fill=C('#922b21'))
            star(cv,252,245,54,C('#ffffff'))
        elif n==8:
            path=[(295,460),(295,205)]+[(295+100*math.cos(math.radians(a)),205+100*math.sin(math.radians(a))) for a in range(0,-181,-10)]
            cv.line(path,90,fill=C('#d8cfc4'))
            cv.line(path,76,fill=C('#ffffff'))
            # red bands as short thick segments along the path
            dense=[]
            for i in range(len(path)-1):
                x1,y1=path[i]; x2,y2=path[i+1]; steps=max(2,int(((x2-x1)**2+(y2-y1)**2)**.5//14))
                for j in range(steps): dense.append((x1+(x2-x1)*j/steps,y1+(y2-y1)*j/steps))
            for i in range(0,len(dense)-3,6):
                cv.line([dense[i],dense[i+3]],76,fill=C('#c0392b'))
        elif n==9:
            for row in range(6):
                y=130+row*52; wdt=55+row*24
                for dx in (-wdt,0,wdt):
                    cv.ellipse([250+dx-52,y-38,250+dx+52,y+42],fill=C('#8a5a2b') if (row+dx)%2 else C('#6f4518'))
            leaf(cv,250,85,120,52,-90,C('#2d6a4f'))
        else: gift(cv,cx,270,360,C('#2d6a4f'),C('#d4af37'))
    elif theme=='thanks':
        if n==1: flower(cv,cx,cy,185,C('#e8a2b4'),C('#d9a441'),petals=7)
        elif n==2: leaf(cv,cx,cy,400,190,-45,C('#8aab7c'),C('#ffffff',120))
        elif n==3: sprig(cv,cx,cy,430,-65,C('#8aab7c'))
        elif n==4:
            sprig(cv,190,300,380,-115,C('#8aab7c')); sprig(cv,300,190,380,-25,C('#a7c49a'))
            flower(cv,150,150,92,C('#e8a2b4'),C('#d9a441'),petals=6)
        elif n==5: flower(cv,cx,cy,185,C('#fdeec9'),C('#f2c94c'),petals=10)
        elif n==6:
            cv.line([(250,455),(250,285)],12,fill=C('#7d9b6a'))
            leaf(cv,190,380,190,82,155,C('#8aab7c')); leaf(cv,315,365,190,82,25,C('#a7c49a'))
            cv.poly([(165,120),(215,235),(250,165),(285,235),(335,120),(345,300),(250,350),(155,300)],fill=C('#e8a2b4'))
        elif n==7:
            cv.line([(250,460),(250,60)],9,fill=C('#7d9b6a'))
            for i in range(8):
                y=410-i*46; r=58-i*3
                cv.ellipse([250-r,y-r*.62,250+r,y+r*.62],fill=C('#a7c49a') if i%2 else C('#8aab7c'))
        elif n==8:
            for dx in (-75,0,75):
                cv.line([(250,460),(250+dx,235)],8,fill=C('#7d9b6a'))
                for i in range(7):
                    y=225-i*27; cv.ellipse([250+dx-30,y-24,250+dx+30,y+24],fill=C('#9b8ec4') if i%2 else C('#b7a8d9'))
        elif n==9:
            leaf(cv,165,205,230,150,155,C('#f2c6c2')); leaf(cv,335,205,230,150,25,C('#f2c6c2'))
            leaf(cv,180,335,190,120,130,C('#e8a2b4')); leaf(cv,320,335,190,120,50,C('#e8a2b4'))
            cv.ellipse([232,165,268,390],fill=C('#4a5d43')); cv.ellipse([228,125,272,180],fill=C('#4a5d43'))
            cv.line([(245,135),(185,70)],6,fill=C('#4a5d43')); cv.line([(255,135),(315,70)],6,fill=C('#4a5d43'))
        else:
            for x,y,r,col in [(175,210,88,C('#e8a2b4')),(325,210,88,C('#f6d7a8')),(250,140,98,C('#ffffff'))]:
                cv.line([(250,390),(x,y+30)],9,fill=C('#7d9b6a')); flower(cv,x,y,r,col,C('#d9a441'),petals=6)
            bow(cv,250,395,82,C('#8aab7c'),C('#6b8f5e'))
    elif theme=='love':
        if n==1: heart(cv,cx,cy,205,C('#e75480')); cv.ellipse([155,150,225,215],fill=C('#ffffff',100))
        elif n==2: heart(cv,cx,cy,205,C('#fff5f7'),outline=C('#c9184a'),w=14)
        elif n==3:
            cv.line([(250,455),(250,320)],12,fill=C('#7d9b6a'))
            leaf(cv,185,390,185,82,155,C('#8aab7c')); leaf(cv,320,375,185,82,25,C('#a7c49a'))
            rose(cv,250,205,145,C('#e75480'),C('#c9184a'),C('#ffb3c6'))
        elif n==4: bow(cv,cx,235,205,C('#ff8fab'),C('#c9184a'))
        elif n==5: flower(cv,cx,cy,180,C('#ffb3c6'),C('#fff3c4'),petals=6)
        elif n==6: heart(cv,205,265,150,C('#ff8fab')); heart(cv,315,240,165,C('#c9184a'))
        elif n==7:
            cv.rrect([65,145,435,390],22,fill=C('#fff5f7'),outline=C('#e8a2b4'),width=int(7*SS))
            cv.poly([(70,155),(250,300),(430,155)],outline=C('#e8a2b4'),width=int(7*SS))
            heart(cv,250,295,62,C('#c9184a'))
        elif n==8:
            balloon(cv,cx,215,300,300,C('#e75480')); heart(cv,cx,215,82,C('#ffffff',190))
            cv.line([(250,405),(225,470)],6,fill=C('#7a6a5f'))
        elif n==9:
            cv.line([(250,460),(250,330)],11,fill=C('#7d9b6a'))
            leaf(cv,190,395,175,76,155,C('#8aab7c'))
            cv.poly([(185,300),(250,360),(315,300),(300,205),(200,205)],fill=C('#7d9b6a'))
            rose(cv,250,185,105,C('#ff8fab'),C('#e75480'),C('#ffd6e0'))
        else:
            for x,y,s,col in [(250,250,120,C('#c9184a')),(130,140,58,C('#ff8fab')),(375,145,64,C('#e75480')),(135,380,52,C('#ffb3c6')),(370,375,56,C('#ff8fab'))]:
                heart(cv,x,y,s,col)
            star(cv,250,95,34,C('#f2d57e'))
    return cv

def washi(idx):
    cols=[('#ef6aa5','#ffd166'),('#8aab7c','#ffffff'),('#d4af37','#10294f'),('#ff8fab','#c9184a')]
    base,acc=cols[idx-1]; cv=Cv(900,220)
    # torn-edge strip mask
    mask=Image.new('L',(900*SS,220*SS),0); md=ImageDraw.Draw(mask)
    rng=random.Random(idx)
    left=[(rng.uniform(8,38)*SS,y*SS) for y in range(18,205,24)]
    right=[(rng.uniform(862,892)*SS,y*SS) for y in range(202,15,-24)]
    md.polygon(left+right,fill=255)
    strip=Image.new('RGBA',(900*SS,220*SS),C(base,205)); sd=ImageDraw.Draw(strip,'RGBA')
    if idx==1:
        for x in range(45,900,78):
            for y in (55,110,165): sd.ellipse([(x-15)*SS,(y-15)*SS,(x+15)*SS,(y+15)*SS],fill=C(acc,190))
    elif idx==2:
        for x in range(-100,1000,72): sd.line([(x*SS,225*SS),(x+150)*SS,-5*SS],width=int(24*SS),fill=C(acc,150))
    elif idx==3:
        for x in range(60,900,105):
            pts=[]
            for i in range(16):
                r=34 if i%2==0 else 18; a=math.radians(-90+i*22.5)
                pts.append(((x+r*math.cos(a))*SS,(110+r*math.sin(a))*SS))
            sd.polygon(pts,fill=C(acc,175))
    else:
        for x in range(70,900,105):
            pts=[((x+42*math.sin(t)**3/17*2.2)*SS,(110-(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))*4.4)*SS) for t in [2*math.pi*i/50 for i in range(50)]]
            sd.polygon(pts,fill=C(acc,165))
    strip.putalpha(mask.point(lambda a:int(a*0.88)))
    cv.img.alpha_composite(strip); cv.d=ImageDraw.Draw(cv.img,'RGBA')
    return cv

SPRITE_NAMES={
 'birthday':['confetti','star','party hat','gift box','streamers','bunting','balloon','cake slice','candle','cupcake'],
 'eid':['eight-point star','crescent and star','lantern','geometric tile','diamond motif','mosque dome','dates bowl','arabesque arch','hanging star','lantern variant'],
 'christmas':['holly','bauble','snowflake','pine branch','berries','gold star','stocking','candy cane','pinecone','gift box'],
 'thanks':['pink flower','leaf','sprig','botanical corner','daisy','tulip','eucalyptus','lavender','butterfly','small bouquet'],
 'love':['heart','outline heart','rose','ribbon bow','small flower','double hearts','love letter','heart balloon','rose bud','scattered hearts'],
}

def main():
    rows=[]
    def record(path,desc):
        im=Image.open(path); rows.append([os.path.relpath(path,ROOT),desc,f"{im.width}x{im.height}",im.mode,os.path.getsize(path)])
    for theme in THEMES:
        d=os.path.join(ART,theme)
        front_bg(theme).save(os.path.join(d,'front-bg.jpg')); record(os.path.join(d,'front-bg.jpg'),f'{theme} front background')
        inside_bg(theme).save(os.path.join(d,'inside-bg.jpg')); record(os.path.join(d,'inside-bg.jpg'),f'{theme} inside background (middle 80% empty)')
        hero(theme).save(os.path.join(d,'hero.png')); record(os.path.join(d,'hero.png'),f'{theme} hero illustration, transparent')
        corner(theme).save(os.path.join(d,'corner.png')); record(os.path.join(d,'corner.png'),f'{theme} corner ornament, transparent (rotate for other corners)')
        divider(theme).save(os.path.join(d,'divider.png')); record(os.path.join(d,'divider.png'),f'{theme} divider flourish, transparent')
        pattern(theme).save(os.path.join(d,'pattern.png')); record(os.path.join(d,'pattern.png'),f'{theme} seamless pattern tile / envelope liner')
        if theme!='plain':
            for n in range(1,11):
                p=os.path.join(d,f'sprite-{n}.png'); sprite(theme,n).save(p)
                record(p,f'{theme} sprite: {SPRITE_NAMES[theme][n-1]}, transparent')
    for i in range(1,5):
        p=os.path.join(ART,'shared',f'washi-{i}.png'); washi(i).save(p); record(p,f'washi tape strip {i}, semi-transparent')
    with open(os.path.join(ROOT,'manifest.csv'),'w',newline='') as f:
        w=csv.writer(f); w.writerow(['file','description','dimensions','mode','bytes']); w.writerows(rows)
    print(f"{len(rows)} artwork files")
    for r in rows: print(r)

if __name__=='__main__': main()
