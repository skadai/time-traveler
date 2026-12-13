"""Wardrobe and commuter cycles. Local origins are shared with the family rig."""
from studio import *

milk, charcoal, espresso, chestnut = 0xfff1c9, 0x212838, 0x30202b, 0x693833
copper, pearl = 0xeb6c39, 0xfafaff

def rod(c,a,b,r):
    sweep(c,[a,b],r,7)

# One complete hair mesh per style. No chin straps or helmet liner on pedestrians.
for style,tint in [('Crop',espresso),('Silver',0xaca6a4),('Pony',chestnut),
                   ('Bob',0x302231),('Coils',0x422429),('Bun',0x291d2b)]:
    cut(tint,[(.04,.145,.145,0,.012),(.10,.148,.154,0,.012),(.157,.098,.107,-.011,.013),
              (.169,.037,.053,-.011,.021)],18,1,.022)
    for i in range(14):
        a=(i-6.5)*.284
        length=.082 if style!='Bob' else .166
        oval(tint,.112*sin(a),.047-length*.58,.117*cos(a)+.008,.044,length,.044,8)
    for i in range(7):
        a=(i-3)*.31
        y=.054+.02*sin(a*3.1)
        oval(tint,.113*sin(a),y,-.106*cos(a),.043,.039,.041,8)
    if style=='Silver':
        for s in [-1,1]:
            oval(tint,.026*s,-.077,-.134,.033,.013,.008)
            sweep(0x51363b,[(.055*s+.043*cos(i*TAU/16),-.029+.038*sin(i*TAU/16),-.143)
                             for i in range(16)],.005,6,loop=True)
            rod(0x51363b,(.012*s,-.028,-.143),(0,-.024,-.145),.004)
            rod(0x51363b,(.098*s,-.027,-.143),(.14*s,-.02,.012),.005)
    if style=='Pony':
        oval(copper,0,.109,.149,.052,.046,.047)
        sweep(tint,[(0,.111,.158),(0,.14,.206),(.008,.087,.258),(.024,-.061,.314),
                    (.076,-.183,.32)],[.032,.074,.071,.048,.009],11)
    if style=='Bun':
        oval(copper,0,.136,.062,.103,.058,.092)
        oval(tint,0,.188,.076,.094,.091,.1,12)
        rod(milk,(-.115,.204,.067),(.122,.163,.081),.008)
    if style=='Coils':
        for i in range(28):
            a=i*2.4
            d=sqrt(i/28)
            oval(tint,.135*d*sin(a),.166-.105*d*d,.132*d*cos(a),.048,.048,.051,7)
    if style=='Crop':
        for i in [-1,0,1]:
            sweep(tint,[(.08*i,.081,-.085),(.08*i-.014,.145,-.104),(.08*i+.04,.19,-.045)],[.038,.045,.007])
    finish(style)

# Neutral cloth receives a per-person dye in three.js. Accent trim is a
# separate un-dyed layer; proportions and seams change with the garment.
for style,w in [('Tee',1),('Jacket',1.11),('Jersey',.94),('Smock',.95)]:
    hem=.226 if style=='Smock' else .17*w
    cut(pearl,[(-.12 if style=='Smock' else -.025,hem,.14,0,.003),(.028,.173*w,.131,0,0),
               (.164,.154*w,.115,0,0),(.288,.164*w,.127,0,0),(.404,.202*w,.117,0,0),
               (.468,.175*w,.09,0,0),(.51,.077,.079,0,0)],16,.86,.021)
    pot(pearl,0,0,[(.48,.096),(.535 if style=='Jacket' else .51,.093)])
    finish(style)
    pot(0xffb486,0,0,[(.50,.067),(.593,.063)])
    if style in ['Jersey','Jacket']:
        sweep(charcoal,[(0,.021,-.132),(0,.18,-.12),(0,.288,-.133),(0,.414,-.119),(0,.51,-.097)],.005)
        for s in [-1,1]:
            sweep(milk,[(s*.177*w,.33,-.067),(s*.179*w,.437,-.08),(s*.135*w,.48,0),(s*.177*w,.42,.092)],.015)
        if style=='Jersey':
            for y,colour in [(.28,charcoal),(.322,milk)]:
                cut(colour,[(y,.181,.134,0,0),(y+.034,.187,.134,0,0)],16,.86)
            for i in [-1,0,1]:
                panel(charcoal,i*.083,.118,.116,.077,.122,.034,.012)
        else:
            for s in [-1,1]:
                rod(milk,(s*.12,.163,-.101),(s*.068,.094,-.124),.009)
    elif style=='Smock':
        sweep(espresso,[(-.15,.455,0),(-.119,.42,-.11),(.03,.23,-.134),(.151,.083,-.084)],.014)
        panel(0xac552b,.151,.041,-.072,.139,.144,.109,.023)
        panel(milk,.151,.041,-.131,.027,.025,.008)
    else:
        cut(milk,[(.286,.171,.135,0,0),(.313,.18,.133,0,0)],16,.85)
        panel(copper,-.081,.367,-.125,.044,.043,.013)
    finish(style+'Trim')

# Trade the passenger seat for luggage, a shopping basket or a sport bottle.
for s in [-1,1]:
    rod(charcoal,(s*.071,.35,.55),(s*.118,.746,.768),.011)
    rod(charcoal,(s*.056,.8,.241),(s*.117,.742,.594),.012)
    panel(0x73432b,s*.124,.58,.612,.14,.29,.327,.041)
    panel(0xb86235,s*.134,.686,.612,.142,.108,.352,.026)
    panel(milk,s*.139,.615,.782,.06,.032,.02)
panel(charcoal,0,.749,.591,.236,.023,.437)
oval(0xf03432,0,.726,.817,.058,.025,.014)
finish('Panniers')
for i in range(5):
    y=.78+i*.047
    cut(0xba7848,[(y,.176+i*.01,.109+i*.008,0,-.742),(y+.036,.181+i*.01,.113+i*.008,0,-.742)],12,.69)
for s in [-1,1]:
    rod(espresso,(s*.061,.835,-.473),(s*.14,.783,-.696),.012)
    rod(milk,(s*.127,.79,-.832),(s*.139,.978,-.877),.012)
for i in range(6):
    x=.093+.052*sin(i*2.4)
    rod(0x619145,(0,.92,-.74),(x,1.11+.037*cos(i),-.78),.007)
    oval([0xffb609,0xffedd1,0xe64643][i%3],x,1.097+.047*cos(i),-.74+.063*sin(3*i),.038,.048,.037)
finish('Basket')
rod(milk,(0,.529,-.025),(0,.653,-.168),.038)
rod(copper,(0,.643,-.154),(0,.678,-.193),.031)
finish('Bottle')
for s in [-1,1]:
    oval(0x23334c,.058*s,-.029,-.139,.059,.037,.019)
    rod(copper,(s*.103,-.024,-.139),(s*.148,-.015,.01),.008)
rod(copper,(-.11,-.009,-.154),(.11,-.009,-.154),.007)
finish('Visor')
