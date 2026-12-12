"""All modules use the same axes as the bicycle."""
from studio import *
# Piers with flared capitals, box girder, soffit, bearings and drain runs.
for x in (-3.85,9.05):
    cut(0xcac5b9,[(-2,.56,.65,x,0),(.6,.56,.65,x,0),(.72,.48,.58,x,0),(5,.48,.58,x,0),(5.6,.64,.625,x,0),(6.3,1.11,.715,x,0),(6.84,2,.77,x,0)],12,.28)
    for y,c in [(0,0x407b85),(.54,0xe6844b),(1.05,0x23657d),(1.18,0xf6c888),(2.32,0x558b93)]:
        h=.52 if y==0 else .12 if y==1.05 else .26
        cut(c,[(y,.576,.667,x,0),(y+h,.576,.667,x,0)],12,.28)
    tube_radius=.059
    sweep(0x869bab,[(x-.61,-1,.51),(x-.61,5.65,.51),(x-1,6.1,.62),(x-1,7.2,.7)],tube_radius)
panel(0xb4b2b1,2.6,6.91,0,19.7,.66,1.56,.1)
for i in range(9):
    x=-6+i*2.14
    panel(0x747985,x,7.31,0,.65,.24,.63,.034)
    panel(0xa6a6a8,x,7.71,0,.59,.64,20,.05)
panel(0xbcbcbb,2.6,8.12,0,20,.42,20,.06)
finish('Span',.9)
# Sidewalk parapet and mesh links.
for z in range(0,20,2):
    panel(0x50727a,-2.43,.43,z-10,.087,.96,.087)
for y in [.31,.65,.96]:
    panel(0x82aeba,-2.43,y,0,.101,.072,20)
finish('Rail')
# Reflective lane separators and a tactile strip in five tapered stripes.
for i in range(5):
    panel(0xfada77,0,.019,.091*i-.18,3.93,.038,.084)
finish('Bump')
# Folded ears, bib, short legs and a cream-tipped tail.
oval(0xbe6533,0,.23,0,.132,.13,.25)
oval(0xffe8c0,0,.252,-.135,.141,.133,.094)
oval(0xee963e,0,.39,-.209,.141,.124,.132)
oval(0xffedd3,0,.351,-.296,.093,.064,.085)
oval(0x281f2e,0,.38,-.369,.037,.023,.023)
for s in (-1,1):
    sweep(0xbf5b24,[(.092*s,.438,-.204),(.14*s,.609,-.166)],[.064,.009])
    oval(0x2e1e26,.071*s,.403,-.317,.018,.018,.014)
    for z in (-.118,.153):
        oval(0xf4daaf,s*.072,.102,z,.046,.104,.052)
finish('Corgi')
oval(0xdc6b20,0,0,0,.122,.122,.122)
for axis in (0,1):
    sweep(0x4e322a,[(.122*sin(i*pi/10)*axis,.122*cos(i*pi/10),.122*sin(i*pi/10)*(1-axis)) for i in range(20)],.004,6,loop=True)
finish('Ball')
