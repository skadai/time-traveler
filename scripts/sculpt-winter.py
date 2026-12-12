"""Run Blender --background --factory-startup --python scripts/sculpt-winter.py from the checkout.
Dimensions in metres. Work in +Y up, +Z at the viewer, convert to Blender on insertion.
"""
import bpy, bmesh, math, os, gzip
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import pi, sin, cos, sqrt
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[]; faces=[]; colors=[]; palette=[]
def point(p):
    x,y,z=p
    verts.append((x,-z,y))
    return len(verts)-1
def face(c,f):
    if c not in palette: palette.append(c)
    faces.append(f); colors.append(palette.index(c))
def shell(c,rings):
    face(c,rings[0][::-1])
    for a,b in zip(rings,rings[1:]):
        for i in range(len(a)): face(c,[a[i-1],a[i],b[i],b[i-1]])
    face(c,rings[-1])
def box(c,x,y,z,w,h,d,a=0):
    shell(c,[[point((x+i*w*cos(a)-j*h*sin(a),y+i*w*sin(a)+j*h*cos(a),z+k*d)) for i,j in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]] for k in [-.5,.5]])
def lathe(c,x,z,P,n=12,ratio=1,fold=0):
    rings=[]
    for y,r in P:
        ring=[]
        for i in range(n):
            a=(i+.5)*2*pi/n
            s=r*(1+fold*cos(7*a))
            ring.append(point((x+s*sin(a),y,z+s*cos(a)*ratio)))
        rings.append(ring)
    shell(c,rings)
def ball(c,x,y,z,w,h,d,n=10):
    lathe(c,x,z,[(y+h*sin(a),w*cos(a)) for a in (-1.48,-.98,-.48,0,.48,.98,1.48)],n,d/w)
def stroke(c,x,y,X,Y,z,r,depth=None):
    box(c,(x+X)/2,(y+Y)/2,z,math.hypot(X-x,Y-y)+.005,r,depth or r,math.atan2(Y-y,X-x))
def arc(c,x,y,z,r,w,start=0,end=pi,n=16):
    for i in range(n):
        a=start+(end-start)*i/n;b=a+(end-start)/n
        stroke(c,x+r*cos(a),y+r*sin(a),x+r*cos(b),y+r*sin(b),z,w)
def finish(name,bevel,reach):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces);me.update()
    for p,k in zip(me.polygons,colors):p.material_index=k
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    edges=[e for e in bm.edges if e.calc_face_angle(0)>.85 and e.calc_length()>bevel*2]
    bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=1,affect='EDGES',clamp_overlap=True)
    bm.normal_update();bm.to_mesh(me);bm.free();me.update()
    # Bake short range ambient visibility into the vertex tint. Cosine-weighted hemisphere.
    tree=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons])
    rays=[(sqrt((i+.5)/18)*cos(i*2.39996),sqrt((i+.5)/18)*sin(i*2.39996),sqrt(1-(i+.5)/18)) for i in range(18)]
    tint=me.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
    base=[0]*len(me.vertices)
    for p in me.polygons:
        for i in p.vertices:base[i]=palette[p.material_index]
        p.material_index=0
    for v in me.vertices:
        normal=v.normal.normalized();u=normal.orthogonal().normalized();b=normal.cross(u)
        start=v.co+normal*.003
        hits=0
        for x,y,z in rays:
            d=tree.ray_cast(start,u*x+b*y+normal*z,reach)[3]
            if d!=None:hits+=1-d/reach
        f=1-.51*hits/len(rays)
        tint.data[v.index].color_srgb=tuple(((base[v.index]>>k)&255)*f/255 for k in (16,8,0))+(1.,)
    me.color_attributes.active_color=tint
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    print(name,len(me.vertices),len(me.polygons),flush=True)
    verts.clear();faces.clear();colors.clear()
cream=0xffe5b9;frost=0xfffaf1;gold=0xd59a42;iron=0x263441;wood=0x573531;brick=0x9f5842
# One double bay of a merchant house. Leave the plaster for the block palette.
for x in [-1.48,1.48]:
    for k in range(3):
        y=1.95+3.48*k
        warm=k==0 and x<0 or k==2 and x>0
        box(cream,x,y,.07,1.79,2.6,.22)
        box(wood,x,y,.19,1.55,2.4,.09)
        box(0xffb34e if warm else 0x3d5a70,x,y,.24,1.4,2.23,.04)
        for j in [-1,1]:
            a=x+j*.81
            box(cream,a,y,.21,.125,2.38,.18)
            box(frost,a,y+1.11,.24,.245,.16,.24)
            box(0xb89265,x+j*.705,y,.272,.048,2.23,.08)
        for j in [-.33,.36]:box(cream,x,y+j,.27,1.43,.055,.081)
        box(cream,x,y,.268,.059,2.27,.082)
        for h,w,t,z,c in [(-1.22,2,.18,.42,cream),(-1.12,1.98,.085,.45,frost),(1.27,2.03,.14,.38,cream),(1.36,2.09,.092,.43,frost)]:
            box(c,x,y+h,z/2,w,t,z)
        if k==1:
            for s in [-1,1]:
                stroke(cream,x,y+1.82,x+s*1.09,y+1.37,.24,.18,.42)
                stroke(frost,x,y+1.94,x+s*1.1,y+1.47,.25,.09,.45)
                box(gold,x+s*.61,y-1.39,.125,.2,.21,.23)
            ball(gold,x,y+1.51,.24,.143,.163,.097)
        if k==0:
            for s in [-1,1]:
                for j in range(5):box(cream,x+s*1.18,.74+j*.592,.037,.498,.558,.116)
for y,h,d,c in [(.31,.62,.32,0x7d7975),(.68,.13,.38,frost),(3.54,.14,.32,cream),(3.65,.08,.4,frost),(6.96,.16,.26,cream),(10.39,.14,.3,cream),(10.68,.16,.62,cream),(10.82,.16,.72,frost)]:
    box(c,0,y,d*.5,5.92,h,d)
for i in range(18):box(cream,(i-8.5)*.33,10.51,.18,.165,.21,.32)
for x in [-2.77,0,2.77]:
    box(cream,x,7,.083,.314,6.54,.23)
    for y in [3.91,4.08,10.03,10.22]:box(cream,x,y,.13,.493,.149,.31)
    for s in [-1,1]:ball(gold,x+s*.14,9.93,.207,.094,.143,.082)
# Wrought-iron balcony
box(0x706160,0,4.11,.55,4.96,.18,1.06)
box(frost,0,4.23,.55,4.99,.097,1.11)
for i in range(17):
    x=(i-8)*.294
    box(iron,x,4.706,1.021,.031,.93,.04)
    if i%2==1:
        for s in [-1,1]:
            stroke(iron,x,4.31,x+s*.26,4.694,1.02,.033)
            stroke(iron,x,5.075,x+s*.26,4.694,1.02,.033)
        ball(gold,x,4.694,1.02,.065,.065,.065,6)
for y in [4.335,5.087,5.18]:box(iron,0,y,1.02,4.79,.054,.071)
for s in [-1,1]:
    for j in range(4):box(iron,s*2.35,4.71,.21+j*.215,.048,.92,.045)
    box(iron,s*2.35,5.175,.61,.078,.064,.84)
finish('Palace',.019,.65)
# Cast iron oil lantern
lathe(iron,0,0,[(0,.26),(.11,.267),(.145,.235),(.23,.235),(.27,.19),(.75,.134),(.8,.161),(.87,.14),(.98,.092),(3.2,.061),(3.29,.142),(3.35,.14),(3.41,.085),(3.52,.196)],16)
for y,r in [(.24,.237),(.84,.151),(1,.113),(3.27,.145),(3.54,.213),(4.24,.37)]:
    lathe(gold,0,0,[(y-.024,r),(y+.024,r)],12)
for s in [-1,1]:
    arc(iron,s*.185,3.12,0,.119,.024,0,2*pi,12)
    stroke(iron,0,2.74,s*.361,3.32,0,.037)
    ball(gold,s*.361,3.32,0,.059,.105,.059)
lathe(0xffb73b,0,0,[(3.56,.195),(4.212,.32)],6)
for i in range(6):
    a=(i+.5)*pi/3
    stroke(iron,.19,3.56,.33,4.23,0,.043)
    for j in range(-8,0):
        x,z,y=verts[j];verts[j]=(x*cos(a)-z*sin(a),x*sin(a)+z*cos(a),y)
lathe(iron,0,0,[(4.18,.356),(4.26,.399),(4.31,.368),(4.51,.094),(4.61,.08)],6)
lathe(frost,0,0,[(4.31,.387),(4.36,.334),(4.554,.097)],6)
ball(gold,0,4.637,0,.064,.105,.064)
finish('Lantern',.006,.23)
# Citizen in a sheepskin coat, clutching a parcel
for s in [-1,1]:
    lathe(wood,s*.118,0,[(.048,.073),(.37,.078),(.56,.09)],10)
    ball(0x302833,s*.118,.082,.057,.102,.083,.167)
lathe(0x834032,0,0,[(.298,.351),(.39,.35),(.97,.214),(1.29,.266),(1.39,.215),(1.43,.131)],28,.79,.053)
lathe(0xedbd88,0,0,[(.313,.358),(.39,.365)],28,.79,.046)
lathe(wood,0,0,[(.91,.249),(1,.244)],18,.78)
ball(0xf0ac79,0,1.57,.017,.138,.179,.128)
ball(0xda8156,0,1.558,.147,.028,.034,.027)
for s in [-1,1]:
    ball(iron,s*.056,1.599,.138,.013,.012,.009,8)
    stroke(wood,s*.027,1.628,s*.086,1.634,.137,.014)
    ball(0x824331,s*.251,1.188,0,.109,.209,.117)
    ball(0x9b5133,s*.237,1.087,.106,.117,.103,.178)
    ball(cream,s*.208,1.105,.213,.118,.101,.091)
    ball(wood,s*.181,1.091,.276,.076,.083,.095)
lathe(0x25615c,0,0,[(1.316,.229),(1.406,.235),(1.489,.185)],24,.9,.07)
lathe(0x473337,0,0,[(1.644,.167),(1.693,.187),(1.807,.163),(1.83,.133)],24,.95,.053)
ball(0x402835,0,1.817,0,.141,.04,.141)
box(0xc7965c,0,1.1,.266,.341,.238,.18)
box(cream,0,1.1,.266,.032,.249,.192)
box(cream,0,1.1,.266,.345,.028,.192)
finish('Merchant',.008,.29)
# Seamed, pleated shoulder mantle follows the existing torso bone.
lathe(0x273b54,0,.01,[(.214,.391),(.266,.38),(.468,.334),(.548,.281),(.583,.196)],36,.766,.083)
lathe(0xbd8b4e,0,.01,[(.226,.39),(.241,.388)],36,.767,.083)
lathe(0x584744,0,.01,[(.525,.27),(.571,.29),(.625,.25)],36,.83,.087)
for i in range(2):
    ball(gold,.091+i*.035,.456-i*.086,.279,.021,.021,.014)
finish('Mantle',.004,.12)
path=os.path.abspath('src/winter/corner.glb')
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_yup=True)
with open(path,'rb') as f: data=f.read()
with open(path+'.gz','wb') as f:f.write(gzip.compress(data,mtime=0))
os.remove(path)
