"""Blender 4.2+. Profiled clothes and components. Metres, +Y up, -Z forward."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *
dark=0x262337
blue=0x245779
cream=0xffebb9
gold=0xffaa2e
teal=0x16a9ac
red=0xf04b35
steel=0xb9c5ce
flesh=0xffb486
hair=0x302331
def tube(c,a,b,r,n=8):
    sweep(c,[a,b],r,n)
def hoop(c,x,r,w,n=32):
    sweep(c,[(x,r*sin(i*TAU/n),r*cos(i*TAU/n)) for i in range(n)],w,7,loop=True)

# Wheel, tread, sidewalls and spoke groups.
hoop(0x211f2c,0,.306,.037,44)
for i in range(44):
    a=i*TAU/44
    for s in [-1,1]:
        tube(0x3c3444, (s*.037,.327*sin(a),.327*cos(a)),(s*.009,.337*sin(a+.038),.337*cos(a+.038)),.006,4)
for s in [-1,1]:
    hoop(0xbe8957,s*.035,.305,.006)
    hoop(steel,s*.012,.282,.009)
    for i in range(10):
        a=TAU*(i+s*.2)/10
        tube(0x575363,(s*.031,0,0),(0,.284*cos(a),.284*sin(a)),.003,4)
tube(0x51455b,(-.065,0,0),(.065,0,0),.032)
hoop(0x98a5b1,-.041,.069,.009,16)
oval(gold,0,.205,.069,.014,.043,.017)
finish('Wheel')
for i in range(3):
    y=.174-i*.025
    oval([0xfdb929,0xff7730,0xffc843][i],0,y,.025+i*.052,.026,.056,.037)
finish('Dino')
oval(0xe65a3c,0,0,0,.014,.018,.017)
finish('Bite')

# Hydroformed teal frame. Fork, cable, brakes, handlebar and reflectors.
tube(teal,(0,.35,.07),(0,.91,.29),.027)
sweep(teal,[(0,.36,.07),(0,.44,-.032),(0,.827,-.486)],[.032,.044,.032])
tube(teal,(0,.784,.24),(0,.87,-.483),.026)
tube(dark,(0,.78,.247),(0,.92,.29),.019)
for s in [-1,1]:
    sweep(teal,[(0,.345,.065),(.076*s,.344,.55),(.065*s,.409,.523),(0,.78,.24)],.014)
    sweep(cream,[(s*.027,.784,.24),(s*.027,.861,-.476)],.004)
oval(dark,0,.904,.30,.105,.043,.138)
oval(red,0,.871,.407,.04,.016,.012)
for y in (.29,.418):
    tube(dark,(.078,y,.06),(.078,.345,.55),.005)
# Stanchions, down tube gussets, bottle cage, rear cassette and stays.
tube(0x19746d,(0,.35,.07),(0,.82,-.485),.041)
tube(0x183448,(0,.427,-.03),(0,.628,-.268),.052)
tube(0x32bda9,(0,.47,-.08),(0,.53,-.151),.055)
for s in [-1,1]:
    tube(0x0d6c78,(s*.076,.346,.55),(s*.029,.694,.202),.016)
for i in range(4):
    x=.069+.004*i
    tube(0x909895,(x,.343,.55),(x+.004,.343,.55),.071-.012*i,12)
tube(teal,(0,.802,-.49),(0,.885,-.468),.038)
finish('Frame')
# Front child seat. Rigid rounded shell, side wings, step bars, foot cups.
cut(0xb74927,[(.819,.045,.08,0,-.215),(.866,.15,.135,0,-.215),(.937,.154,.145,0,-.212)],14,.65)
oval(0x673e3a,0,.938,-.21,.144,.038,.137)
cut(gold,[(.88,.134,.033,0,-.102),(1.06,.146,.038,0,-.071),(1.16,.11,.028,0,-.045)],14,.68)
for s in [-1,1]:
    panel(gold,.135*s,.977,-.205,.031,.11,.22,.018)
    tube(blue,(s*.095,.861,-.24),(s*.12,.737,-.367),.013)
    panel(dark,.12*s,.723,-.373,.092,.024,.16,.01)
    tube(gold,(s*.13,1.01,-.338),(s*.13,1.10,-.388),.016)
tube(0x6d3940,(-.17,1.105,-.39),(.17,1.105,-.39),.016)
finish('ChildSeat')

# Fork, head, stem, brake cables and bell turn together about the headset.
tube(dark,(0,.84,-.48),(0,1.06,-.529),.021)
tube(dark,(0,1.06,-.529),(0,1.078,-.55),.023)
for s in [-1,1]:
    tube(dark,(s*.068,.343,-.62),(s*.068,.63,-.55),.023)
    tube(steel,(s*.068,.60,-.56),(s*.068,.79,-.465),.016)
    tube(blue,(s*.07,.75,-.486),(0,.85,-.477),.022)
    sweep(dark,[(s*.29,1.075,-.55),(s*.2,.973,-.642),(.17*s,.823,-.594),(0,.761,-.493)],.004)
    tube(dark,(0,1.078,-.55),(.38*s,1.078,-.55),.013)
    tube(0x583742,(s*.26,1.078,-.55),(s*.38,1.078,-.55),.021)
    tube(gold,(s*.27,1.078,-.55),(s*.29,1.078,-.55),.024)
    tube(0x255372,(s*.072,.339,-.622),(s*.071,.547,-.566),.032)
    tube(gold,(s*.072,.525,-.571),(s*.072,.559,-.562),.033)
oval(gold,.226,1.112,-.55,.034,.027,.034)
finish('Steering')
hoop(steel,.08,.082,.008,22)
for s in (-1,1):
    tube(dark,(s*.095,0,0),(s*.095,0,.163*s),.017)
    tube(dark,(0,0,0),(s*.105,0,0),.023)
finish('Crank')
panel(0x23324b,0,-.04,0,.092,.02,.118,.015)
panel(0xf6a630,0,-.04,.058,.066,.012,.005)
finish('Pedal')

def head(child,sleeping=False,street=False):
    prefix='Little' if child else 'Big'
    r=1 if child else .9
    cut(flesh,[(-.14,.046,.054,0,-.023),(-.106,.102,.106,0,-.024),
               (-.055,.131,.13,0,-.004),(.026,.132,.129,0,.006),(.11,.091,.096,0,.006)],20,.93)
    for s in [-1,1]:
        oval(flesh,.13*s,-.042,0,.026,.039,.024)
        oval(0xee845f,.134*s,-.043,-.009,.018,.018,.02)
        oval(0xff8061,.085*s,-.068,-.103,.024,.012,.009)
        if sleeping:
            sweep(hair,[(s*.034,-.03,-.133),(s*.051,-.038,-.127),(s*.072,-.031,-.116)],.004)
        else:
            oval(hair,.053*s,-.033,-.125,.011,.019 if child else .012,.009)
            oval(0xffffff,.053*s,-.026,-.133,.004,.005,.002)
        sweep(hair,[(s*.034,0,-.129),(s*.056,.005,-.129),(s*.074,.003,-.112)],.004)
        if street: continue
        for i in range(3):
            oval(hair,.109*s,.008,-.064+.079*i,.041,.063,.054)
        sweep(0x534054,[(.136*s,.042,-.07),(.132*s,-.067,-.046),(.077*s,-.129,-.035),(0,-.143,-.036)],.007)
        if child:
            oval(red,.139*s,-.048,.07,.024,.026,.027)
            for i in range(3):
                oval(hair,(.15+.017*i)*s,-.07-i*.015,.079,.024,.039,.026)
    oval(flesh,0,-.059,-.135,.016,.013,.015)
    sweep(0x903b36,[(-.021,-.085,-.129),(0,-.092,-.133),(.021,-.085,-.129)],.004)
    if street:
        finish('StreetHead')
        return
    for i in range(7):
        a=(i-3)*.29
        oval(hair,.107*sin(a),.021+.006*cos(i*3),-.103*cos(a),.031,.034,.036)
    for i in range(7):
        a=(i-3)*.37
        oval(hair,.101*sin(a),-.006,.11*cos(a),.048,.064,.043)
    cut(dark,[(.013,.154,.16,0,0),(.033,.164,.17,0,0),(.075,.149,.161,0,0)],24)
    if sleeping:
        finish('Sleeping')
        return
    finish(prefix+'Head')
    cut(0xffffff,[(.031,.165,.173,0,0),(.075,.161,.172,0,.004),(.133,.137,.15,0,.009),
                  (.173,.088,.101,0,.009),(.188,.033,.047,0,.009)],24)
    oval(0xffffff,0,.052,-.144,.137,.013,.072,18)
    finish(prefix+'Cap')
    for s in [-1,1]:
        for x in [.045,.098]:
            sweep(dark,[(s*x,.134-x*.26,-.116),(s*x,.189-x*.32,.009),(s*x,.132-x*.23,.125)],.01)
        oval(cream,.158*s,.073,.004,.008,.019,.028)
    oval(cream,0,.074,.17,.046,.02,.007)
    oval(red,0,.074,.177,.022,.011,.005)
    finish(prefix+'Vents')
head(False)
head(False,street=True)
head(True)
head(True,True)

# Jersey fits from the pelvis to shoulder, with shaped collar, pocket and jersey seams.
for child,prefix,coat in [(False,'Big',blue),(True,'Little',red)]:
    cut(coat,[(-.04,.149,.12,0,0),(.02,.176,.123,0,0),(.17,.146,.112,0,0),
              (.27,.167,.126,0,0),(.404,.20,.117,0,0),(.464,.181,.091,0,0),(.506,.079,.079,0,0)],16,.83,.017)
    cut(cream,[(.338,.191,.128,0,0),(.391,.201,.122,0,0)],16,.84)
    pot(flesh,0,0,[(.47,.068),(.59,.064)])
    pot(0x593449 if child else teal,0,0,[(.48,.097),(.516,.091)])
    for s in [-1,1]:
        sweep(dark if child else 0x193047,[(s*.086,.04,-.103),(s*.094,.24,-.107),(s*.137,.436,-.09),(s*.136,.483,0),
                     (s*.133,.43,.09),(s*.097,.31,.111)],.02)
    panel(gold,0,.22,.111,.243,.304,.10,.04)
    panel(0xb44526,0,.164,.164,.194,.123,.039,.024)
    panel(cream,0,.237,.176,.182,.02,.014)
    panel(0x77452f,0,.229,.182,.029,.036,.013)
    oval(cream,0,.301,.162,.04,.04,.006)
    sweep(red,[(-.027,.288,.168),(-.002,.315,.168),(.028,.287,.168)],.004)
    finish(prefix+'Body')
# Joint pieces in unit length along local +Y. Animation binds hands and shoes to contact targets.
for name,c,r0,r1 in [('Cuff',0xffffff,.069,.055),('Arm',blue,.068,.055),('ArmKid',red,.072,.057),('Skin',flesh,.053,.03),('Shorts',0x283146,.094,.067),('Shin',0x394465,.065,.043)]:
    cut(c,[(-.09,r0*.53,r0*.5,0,0),(.01,r0,r0,0,0),(.36,r0*.99,r0,0,.002),
           (.86,r1,r1,0,.004),(1,r1*.97,r1,0,0),(1.085,r1*.39,r1*.43,0,0)],12,.96,.024)
    if name!='Skin':
        cut(cream if name not in ['Shorts','Shin'] else 0x596387,[(.76,r1*1.084,r1*1.084,0,.004),(.825,r1*1.059,r1*1.059,0,.004)])
    finish(name)
oval(flesh,0,0,0,.041,.041,.054)
for i in range(4):
    oval(flesh,.013*(i-1.5),-.02,-.03,.012,.022,.024)
finish('Hand')
oval(dark,0,0,0,.045,.043,.057)
finish('Oil')
panel(cream,0,-.016,.014,.096,.028,.223,.009)
cut(0xad462b, [(-.009,.048,.108,0,.018),(.024,.05,.103,0,.016),(.068,.042,.057,0,.055)],12,.64)
for i in range(3):
    tube(cream,(-.034,.033+i*.007,-.036+i*.019),(.034,.033+i*.007,-.036+i*.019),.004)
finish('Shoe')

import span, bay, neighbours

# Preserve the vertex palette while reducing distant foliage to a painted silhouette.
for name,ratio in [('Palm',.255),('Hedge',.194),('Banyan',.222)]:
    source=bpy.data.objects[name]
    obj=source.copy()
    obj.data=source.data.copy()
    obj.name=obj.data.name=name+'Far'
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    modifier=obj.modifiers.new(name='Background foliage',type='DECIMATE')
    modifier.ratio=ratio
    bpy.ops.object.modifier_apply(modifier=modifier.name)

path=Path(__file__).resolve().parents[2]/'src/shanhai/ride.glb'
bpy.ops.export_scene.gltf(filepath=os.fspath(path), export_format='GLB', export_materials='NONE',
                          export_vertex_color='ACTIVE', export_yup=True)
path.with_suffix('.glb.gz').write_bytes(gzip.compress(path.read_bytes(), mtime=0))
path.unlink()
