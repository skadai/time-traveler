"""Seafront assets for the Shanhai ride."""
from studio import *
from random import Random
rng=Random(57)
rand=rng.uniform
tau=2*pi
gold=0xffb33f
dark=0x283149
ivory=0xfff2d2
coral=0xe85a29
blue=0x18697a
green=0x60ac68
violet=0x9768bf

def rod(c,a,b,r,n=6):
    sweep(c,[a,b],r,n)
def ripple(c,p,q,r,t):
    sweep(c,[p,q,r],t,6)
def loop(c,x,y,z,r,t,n=32):
    sweep(c,[(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z) for i in range(n)],t,6,loop=True)
def blade(c,path,w):
    rows=[]
    for i,(x,y,z) in enumerate(path):
        s=w*[.035,.8,1,.63,.018][i]
        rows.append(ring([(x-s*.67,y,z+s),(x,y+s*.45,z),(x+s*.67,y,z-s),(x,y-.02,z)],c))
    stitch(rows)
# Flowering shrubs and the split high canopy. Colours carry the blue light from below.
for i in range(17):
    x,z=rand(-.35,.35),rand(-2.9,2.9)
    oval(rng.choice([0x478465,0x2e7960,0x579558,0x96b836]),x,.18,z,rand(.35,.7),rand(.4,.9),rand(.5,.88),6)
for i in range(25):
    a=i*2.4;z=rand(-3,3)
    blade(rng.choice([0x92bc45,0xbee057,0x61984e]),[(.3+cos(a)*s,s*(2.1-s),z+sin(a)*s) for s in [0,.19,.33,.58,.84]],.094)
for i in range(12):
    oval(rng.choice([0xff6e46,0xffc756,0xffdfae]),.56,rand(.52,.78),rand(-2.85,2.85),.07,.062,.084,5)
finish('Hedge',.4)
sweep(0x71443a,[(0,-.45,0),(.2,1.47,-.05),(.065,2.4,.06),(-.22,3.2,-.16),(-.84,3.99,-.8)],[.28,.185,.17,.143,.04])
for i in range(8):
    a=tau*i/8
    x,z=1.78*cos(a),1.78*sin(a)
    ripple(0x633f34,(.08,2.14,0),(x*.49,3.3,z*.6),(x,3.68,z),[.088,.074,.035])
    oval(0x22625b,x,3.91,z,1.54,.69,1.27,7)
    oval(0x448952,x+.09,4.16,z,1.34,.84,1.5,7)
    for j in range(3):
        oval(rng.choice([0x5e9e4c,0x84b94d,0x88b83f]),x+rand(-1,1),4.5+rand(0,.5),z+rand(-1,1),.84,.54,.79,6)
oval(0x52975a,.1,4.93,0,1.89,1,1.82,9)
oval(0x8abf43,.05,5.51,0,1.46,.65,1.4,10)
finish('Banyan',.8)
sweep(0x945539,[(0,-.4,0),(-.2,1.7,0),(-.49,3.9,.12),(-.35,4.8,0)],[.19,.165,.13,.155])
for i in range(14):
    a=tau*i/14
    dy=rand(.74,1.6)
    for side in [-1,1]:
        pts=[(-.35+cos(a)*s,4.7+dy*s-s*s*.69,sin(a)*s) for s in (0,.57,1.13,1.67,2.38)]
        if side==1:sweep(0x648547,pts,.032,5)
        for j in range(1,4):
            x,y,z=pts[j]
            blade(rng.choice([0x2c7c65,0x58933c,0x92bb41]),[(x+w*(cos(a)+side*sin(a)),y-w*.8,z+w*(sin(a)-side*cos(a))) for w in (0,.16,.28,.42,.55)],.134)
finish('Palm',.65)
# Bird with independently posed folded wings.
oval(ivory,0,0,0,.071,.068,.207)
sweep(ivory,[(0,.025,-.04),(0,.125,-.124),(0,.183,-.106),(0,.209,-.2)],[.04,.024,.018,.025])
oval(ivory,0,.216,-.221,.038,.041,.07)
rod(0xda7924,(0,.211,-.24),(0,.209,-.425),[.02,.002])
for s in (-1,1):
    rod(dark,(s*.024,0,.111),(s*.035,-.03,.49),.007)
finish('Egret')
for i in range(7):
    sweep(ivory,[(0,0,-.05),(.25,.074,i*.025-.06),(.64-i*.043,-.015,.028+i*.047)],[.038,.074,.008],6,flat=.26)
finish('Feather')
# Plane and sailboat
sweep(ivory,[(0,0,z) for z in (-3,-2.7,-2.25,1.6,2.9,3.34)],[.15,.36,.43,.38,.18,.046],12)
for s in [-1,1]:
    sweep(0xd1edef,[(0,0,-.28),(1.4*s,.04,.32),(3.87*s,.24,1.25)],[.68,.57,.18],8,flat=.1)
    sweep(blue,[(s*1.32,-.28,-.58),(s*1.32,-.28,.26)],[.217,.165])
    sweep(coral,[(0,.1,2.49),(1.34*s,.12,3.2)],[.34,.148],6,flat=.17)
    for j in range(11):
        oval(0x294055,.416*s,.059,-1.97+j*.296,.04,.077,.088,5)
sweep(coral,[(0,.1,2.4),(0,1.29,3.23)],[.61,.262],6,flat=.19)
finish('Plane')
cut(ivory,[(0,.85,2.4,0,0),(.65,1.08,3.35,0,0),(.74,1.16,3.45,0,0)],10,.81)
rod(0x995443,(0,.54,0),(0,8.4,0),.05)
for s,c in [(1,ivory),(-1,gold)]:
    cut(c,[(1.5,.047,1.27,0,s*1.47),(2.1,.136,1.1,0,s*1.29),(7.97,.05,.03,0,s*.08)],8)
finish('Boat')
# Climbing wall, sun canopy, slide, ping pong table, basketball hoop.
panel(0x30978e,0,1.71,0,4.7,3.47,.3,.13)
for i in range(30):
    oval(rng.choice([ivory,gold,coral,blue]),-.02+(.66*(i%6)-1.7),.47+(i//6)*.562,.18,.15,rand(.072,.165),.098,6)
for x in [-2.37,2.37]:
    rod(gold,(x,0,0),(x,3.94,0),.151)
panel(gold,0,3.87,0,4.91,.245,.53)
finish('Climb')
for s in (-1,1):
    sweep(violet,[(s*.46,2.04,-1.36),(s*.46,1.96,-.74),(s*.46,.4,1.23),(s*.46,.26,1.94)],.13)
    rod(coral,(s*.45,0,-1.55),(s*.45,3.04,-1.55),.088)
    for y in range(8):
        rod(gold,(-.43,.26*y+.12,-1.55),(.43,.26*y+.12,-1.55),.052)
for j in range(9):
    x=(j-4)*.1
    sweep(0xb591f1,[(x,1.88,-1.36),(x,1.8,-.74),(x,.24,1.23),(x,.1,1.94)],.069)
cut(gold,[(3,.98,.96,0,-1.55),(3.17,1.04,1.04,0,-1.55),(3.9,.12,.12,0,-1.55)],10)
finish('Slide')
panel(blue,0,.756,0,1.54,.105,2.74)
panel(ivory,0,.82,0,.035,.023,2.71)
panel(dark,0,.89,0,1.57,.17,.033)
for s in [-1,1]:
    for k in [-1,1]:
        rod(blue,(s*.58,-.12,k*1.08),(s*.58,.72,k*1.08),.061)
finish('Ping')
sweep(blue,[(0,0,0),(0,2.64,0),(0,3.26,.66)],.12)
panel(ivory,0,3.51,.73,1.76,1.03,.074,.05)
sweep(coral,[(.28*cos(a*pi/12),3.17,1.06+.28*sin(a*pi/12)) for a in range(24)],.031,6,loop=True)
for i in range(10):
    a=i*tau/10
    rod(ivory,(.28*cos(a),3.17,1.06+.28*sin(a)),(.16*cos(a+.3),2.88,1.06+.16*sin(a+.3)),.013)
finish('Hoop')
for i in range(9):
    panel(0xa25f38,0,.57+.07*max(i-4,0),.205*(i-4),.74,.11,.192)
for z in (-.61,.59):panel(blue,0,.24,z,.66,.54,.103)
finish('Lounge')
rod(blue,(0,0,0),(0,3,0),.083)
panel(dark,0,2.77,0,.48,1.27,.33,.11)
for i in range(3):oval(0x423e4f,0,3.15-i*.38,.161,.165,.165,.06)
finish('Signal')
oval(0xffffff,0,0,0,.15,.15,.052)
finish('Lens')
# Bay Glory. Fixed foundations, moving truss & independent, level capsules.
for s in [-1,1]:
    for k in [-1,1]:
        rod(ivory,(s*27,-1,k*13),(0,65,k*3.6),[1.94,1.04],12)
    panel(0x487087,0,1,s*10,69,2.1,7,.26)
panel(ivory,0,2,0,65,.82,23)
rod(blue,(0,65,-6),(0,65,6),4,20)
finish('Pier',1)
for z in (-1.98,1.98):
    for r in (59,62):loop(ivory,0,0,z,r,.395,84)
for i in range(28):
    a=tau*i/28
    for s in [-1,1]:
        rod(ivory,(0,0,s*3.16),(59*cos(a),59*sin(a),s*1.96),.135)
        rod(ivory,(59*cos(a),59*sin(a),s*1.96),(62*cos(a+.1122),62*sin(a+.1122),s*1.96),.242)
        rod(ivory,(62*cos(a+.1122),62*sin(a+.1122),s*1.96),(59*cos(a+.2244),59*sin(a+.2244),s*1.96),.242)
finish('Truss')
for i in range(28):
    a=tau*i/28
    c=[0xff663c,0xffbd51,0xf474aa,0x8b7cf0,0x35e8eb,0xf9dd58,0xf38b5a][i//4]
    rod(c,(cos(a)*4,sin(a)*4,2.81),(cos(a)*60,sin(a)*60,2.81),.32,5)
    sweep(c,[(62*cos(a+j*tau/112),62*sin(a+j*tau/112),2.64) for j in range(5)],.53,5)
finish('Lights')
for c,profile in [(0x327493,[(-1.56,1.48),(-.68,2.02),(.37,2.09),(1.07,1.7)]),(ivory,[(.95,1.86),(1.44,1.33)]),(ivory,[(-1.77,1.29),(-1.21,1.95)])]:
    cut(c,[(y,r,.77*r,0,0) for y,r in profile],12,.6)
for s in [-1,1]:
    rod(ivory,(s*.96,-1.17,1.45),(s*.94,1.15,1.45),.094)
finish('Cabin')
# Curved cabin shell and bench, with a real opening toward the city.
for z in (-.9,.86):
    sweep(ivory,[(1.74*cos(j*tau/48),1.19+1.61*sin(j*tau/48),z) for j in range(48)],.124,8,loop=True)
    for s in [-1,1]:
        sweep(blue,[(s*1.46,.55,z),(s*1.42,1.85,z),(s*1.21,2.42,z)],.052)
        rod(gold,(s*1.36,.85,z),(s*1.36,.85,-z),.041)
panel(blue,0,-.05,0,2.94,.1,1.93)
panel(0x207384,0,.379,-.32,2.48,.164,.55,.065)
panel(0x124766,0,.727,-.595,2.48,.64,.112,.03)
rod(gold,(-1.65,.81,-.83),(1.65,.81,-.83),.046)
finish('Gondola')
# Painted white roof ridges of the children's waterfront park.
for i in range(4):
    x=i*3.6
    cut(ivory,[(0,1.57,3.3,x,0),(2.6,2.13,3.76,x,.25),(3.1,1.77,3.21,x,.5),(7+i*.6,.09,.11,x+.72,1.82)],10,.64)
    panel(blue,x,1.18,3.31,1.87,2.4,.11)
finish('Sails')


# Signed route totems, separated from the traffic signal.
rod(blue,(0,-.42,0),(0,2.07,0),.053)
finish('Post')
# Harbour seawall and landing below the wheel.
panel(0x526b77,0,-3,0,106,6.1,51,.3)
panel(0xd99d68,0,.02,0,106,.25,51)
panel(0x385b66,0,-1.7,0,18,3.36,176,.12)
finish('Marina')
# Sunset shelter, roadwork barrier, striped traffic cones.
for x in [-1,1]:
    rod(dark,(x*.72,0,0),(x*.72,1,0),.049)
panel(ivory,0,.676,0,1.9,.29,.088)
for i in range(6):
    tube_x=-.86+i*.301
    rod(coral,(tube_x,.55,.05),(tube_x+.147,.79,.05),.062,6)
finish('Barrier')
panel(dark,0,.033,0,.34,.066,.34)
for c,h1,h2 in [(coral,.05,.26),(ivory,.26,.36),(coral,.36,.49)]:
    pot(c,0,0,[(h1,.172-.27*h1),(h2,.172-.27*h2)],10)
finish('Cone')

# Seaside wedding, with a scalloped tea-length dress, bouquet, veil and lapels.
cut(ivory,[(-.77,.399,.312,0,0),(-.62,.34,.281,0,0),(-.19,.235,.202,0,0),(.13,.173,.168,0,0),(.41,.193,.152,0,0),(.49,.106,.11,0,0)],24)
for i in range(24):
    a=tau*i/24
    oval(ivory,.365*cos(a),-.72,.294*sin(a),.06,.066,.043,6)
for s in [-1,1]:
    rod(ivory,(s*.153,.44,0),(s*.211,.33,-.035),[.108,.089])
    rod(gold,(0,.36,-.144),(s*.11,.47,-.095),.012)
rod(coral,(-.031,.24,-.14),(.055,.31,-.22),.049)
finish('Dress')
cut(0x543648,[(.022,.169,.17,0,.01),(.102,.137,.165,0,.011),(.157,.081,.105,0,.019)],22)
for s in [-1,1]:
    oval(0x543648,s*.135,-.071,.076,.037,.159,.061)
    oval(gold,s*.134,-.093,-.015,.018,.023,.018)
for i in range(-3,4):
    oval(coral if i%2 else ivory,sin(i*.38)*.155,.104,-.13*cos(i*.38),.035,.03,.038,7)
cut(ivory,[(-.381,.232,.041,0,.191),(.03,.159,.062,0,.15),(.137,.118,.074,0,.085)],14)
finish('Veil')
cut(0x322e42,[(.046,.139,.16,0,0),(.135,.149,.147,0,0),(.181,.081,.09,0,0)],20)
finish('Fringe')
for i in range(14):
    a=tau*i/14
    pos=(.083*cos(a),.123+rand(-.015,.067),.086*sin(a))
    rod(0x59794c,(0,-.056,0),pos,.012)
    oval([0xff544d,ivory,0xe7456a][i%3],*pos,.044,.041,.05,7)
finish('Bouquet')
oval(ivory,0,.012,.016,.047,.036,.094)
finish('Sock')
# A resting rider on the lawn.
panel(blue,0,.27,.087,.506,.065,1.35)
for s in [-1,1]:
    rod(blue,(s*.22,0,-.39),(s*.22,.25,.55),.027)
    rod(blue,(s*.22,0,.39),(s*.22,.25,-.55),.027)
finish('Bench')

# Xixiang footbridge. Bowed deck between stone abutments, twin arches and stays.
def deck(i):
    return (-.98*i,-.064+.26*i/30+1.53*sin(pi*i/30))
for i in range(30):
    x,y=deck(i)
    xx,yy=deck(i+1)
    for s in [-1,1]:
        z=1.43*s
        rod(coral,(x,y,z),(xx,yy,z),.183,8)
        rod(ivory,(x,y+.98,z),(xx,yy+.98,z),.062)
        rod(blue,(x,y+.34,z),(xx,yy+.34,z),.044)
        rod(blue,(x,y,z),(x,y+.98,z),.049)
    # The deck top meets the approach and the island path at grade.
    stitch([ring([(u,v-.14,-1.42),(u,v-.14,1.42),(u,v+.07,1.42),(u,v+.07,-1.42)],
                 0xdba67a if i%3 else 0xe5b78a) for u,v in [(x,y),(xx,yy)]])
for s in [-1,1]:
    z=s*1.44
    def arch(i):
        return (-.98*i,.16+6.24*sin(pi*i/30)**.82,z)
    sweep(coral,[arch(i) for i in range(31)],.187,9)
    for i in range(2,29,2):
        x,y=deck(i)
        rod(ivory,(x,y,z),arch(i),.052)
for i in [0,6,24,30]:
    x,y=deck(i)
    panel(0xa79478,x,y/2-1.4,0,1.38,2.8+y,3.22,.12)
    panel(0x535672,x,y-.34,0,1.78,.47,3.62,.1)
for x in [-.65,-29.5]:
    oval(0x47857b,x,-1.1,0,2.49,.96,4.5,8)
    for j in range(15):
        z=rng.choice([-1,1])*rand(1.95,3.24)
        dx=x+rand(-1.7,.5)
        oval(rng.choice([0xb8a68a,0x96867d,0x698377]),dx,-.75,z,.55,rand(.25,.94),.69,6)
        blade(0x84b44d,[(dx+.08*i,-.43+i*.34,z+.12*i) for i in range(5)],.09)
finish('RiverArch')

# Two independent pendulums share a beam. The hinge is at y = 3.5.
for s in [-1,1]:
    for d in [-1,1]:
        rod(coral,(s*2.24,0,d*1.43),(s*2.24,3.5,0),.095)
        rod(gold,(s*2.24,.74,d*1.15),(s*2.24,.74,0),.056)
    oval(gold,s*2.24,3.5,0,.18,.18,.18)
rod(blue,(-2.46,3.5,0),(2.46,3.5,0),.126)
for j in range(8):
    x=-2+j*.55
    panel([0xec5136,0xffc334,0x37cecd,ivory][j%4],x,3.81,0,.56,.14,1.65,.056)
finish('Swings')
for s in [-1,1]:
    rod(0xffd682,(s*.245,0,0),(s*.245,-2.78,0),.026)
    oval(coral,s*.245,-.074,0,.057,.119,.059)
panel(blue,0,-2.78,0,.63,.091,.43,.03)
finish('SwingSeat')
# Curved climbing ladder with coloured rungs.
for s in [-1,1]:
    sweep(0xe45437,[(2.24*cos(i*pi/18),2.24*sin(i*pi/18),s*.78) for i in range(19)],.091)
for i in range(17):
    a=(i+1)*pi/18
    rod([gold,0x50c1c3,ivory,violet][i%4],(2.24*cos(a),2.24*sin(a),-.78),(2.24*cos(a),2.24*sin(a),.78),.061)
finish('Rainbow')
# Poured play surface with inset hopscotch discs and a scalloped perimeter.
panel(0x32968f,0,.005,0,8.6,.076,29.3,.03)
for j in range(5):
    x=.36*(-1)**j
    z=(j-2)*5.6
    cut([0xf3bc61,0xea7c54,0x82d1c4,0xffb34f,0xe27069][j],[(.044,3.78,2.68,x,z),(.052,3.78,2.68,x,z)],18)
for j in range(18):
    x=-3.4+.24*sin(j)
    z=-12+.95*j
    cut(ivory,[(.054,.31,.31,x,z),(.062,.285,.285,x,z)],10)
finish('PlaySurface')

# A low planted breakwater forms the opposite bank of the inlet.
cut(0x658283,[(-2,13,6,0,0),(-.15,12,5,0,0),(.16,11.4,4.8,0,0)],20,.8)
cut(0x8aa952,[(.13,11.4,4.8,0,0),(.26,11.2,4.5,0,0)],20,.8)
for j in range(22):
    x=rand(-10,10)
    z=4.5*sqrt(1-x*x/125)
    oval(rng.choice([0x6c7066,0xc49c78,0x608980]),x,-.39,z,1.1,rand(.57,.91),.89,6)
finish('Islet')
# Flower bower set back from the entire footpath.
arch=[(-1.56,0,0)]+[(1.56*cos(i*pi/24),1.68+1.56*sin(i*pi/24),0) for i in range(24,-1,-1)]+[(1.56,0,0)]
sweep(ivory,arch,.071)
for i,(x,y,z) in enumerate(arch):
    for j in range(3):
        a=i*1.26+j*1.91
        oval(0x3b8664,x+.15*cos(a),y+.14*sin(a),.05,.13,.17,.13,5)
        oval([0xffad7e,0xfff1c1,0xe65357][j],x+.14*cos(a),y+.14*sin(a),.163,.115,.102,.103,6)
finish('Bower')
