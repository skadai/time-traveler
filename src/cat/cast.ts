// Local accessories on the shared citizens. These follow the pose, including head turns.
import * as T from 'three'
import { Paint, ball, gold, band, round } from '../pardon/paint'
import { pigment } from '../winter/pigment'
import { meshOf } from './town'
import { floorAt } from './course'

const trim = pigment('detail')
const brass = 0xdca452, rim = 0xffdfa0, ink = 0x392839
const along = (p: Paint, c: number, x: number, y: number, z: number, size: number) =>
  p.part(round,c,x,y,z,size,.009,size,Math.PI/2)

export function costume(actor: T.Group, role: string) {
  const coat = actor.getObjectByName('coat'+actor.name.slice('citizen:'.length))
  const head = coat?.parent?.children.find(n=>n.name.startsWith('portrait'))
  if (!coat || !head) return
  actor.userData.portrait = head
  const p = new Paint()
  if (role === 'tambour') {
    // Pleated tricolour rosette and two swallowtail ends on the shako.
    const rosette = new Paint()
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8
      rosette.part(ball,i%2?0x983037:0xd94433,-.084+.041*Math.cos(a),.331+.041*Math.sin(a),.15,
        .049,.022,.024,0,0,a)
    }
    for(const s of [-1,1]) rosette.b(s<0?0x425e9c:0xe94e37,-.084+s*.028,.268,.154,.031,.073,.01,0,0,.27*s)
    along(rosette,0xffebcd,-.084,.331,.162,.084)
    along(rosette,0x324784,-.084,.331,.17,.047)
    along(rosette,rim,-.084,.331,.177,.019)
    head.add(meshOf(rosette,trim))
    // Broad strap, buckles and brass lugs keep the drum visibly attached.
    for(const s of [-1,1]){
      p.b(0xc39562,s*.183,1.198,.233,.052,.462,.019,-.74,0,s*.12)
      p.b(rim,s*.17,1.228,.216,.058,.026,.024,-.74)
      for(let j=0;j<12;j++) p.group(0,0,.388,j*Math.PI/6,()=>{
        p.o(brass,0,.88+s*.16,.268,.034,.06,.02)
        p.o(ink,0,.88+s*.16,.281,.013,.013,.01)
      })
    }
  } else if (role === 'student') {
    p.b(0xa6744b,.14,.88,.176,.302,.21,.092,-.07,0,.15)
    p.b(0x73402b,.14,.941,.227,.31,.105,.027,-.07,0,.15)
    along(p,brass,.147,.899,.249,.039)
    p.b(0x9b6c45,-.02,1.14,.189,.043,.535,.023,0,0,.56)
  } else if (role === 'groom') {
    p.part(band,brass,-.135,.93,.169,.148,.148,.14)
    for(const s of [-1,1]) {
      p.b(brass,-.135+s*.041,.803,.195,.015,.174,.014,0,0,s*.244)
      p.b(rim,-.134+s*.052,.729,.195,.045,.033,.014)
    }
  } else if (role === 'woman' || role === 'washer') {
    for(let i=-6;i<=6;i++) {
      const x=i*.019
      p.o(i%2?rim:0xe3a05d,x,1.253+3.9*x*x,.177-1.63*x*x,.022,.025,.02)
    }
    along(p,brass,0,1.214,.186,.065)
    along(p,role==='woman'?0x267079:0xa83832,0,1.214,.195,.043)
  } else return
  coat.add(meshOf(p,trim))
}

// A hill has no single horizontal contact plane. Keep boots upright while the
// ground shadow follows the roof pitch, even as the actor turns to the cat.
const slope = new T.Quaternion(), axis = new T.Vector3(0,0,1)
export function groundActor(actor:T.Group) {
  const {x,z}=actor.position, floor=floorAt(x,z)
  const rate = floor ? (floor.top(x+.035)-floor.top(x-.035))/.07 : 0
  const shadow=actor.children.find(c=>c.userData.noOutline)
  if (shadow) {
    shadow.rotation.set(-Math.PI/2,0,0)
    shadow.quaternion.premultiply(slope.setFromAxisAngle(axis,Math.atan(rate)))
    shadow.quaternion.premultiply(slope.copy(actor.quaternion).invert())
  }
  for (const boot of actor.children) {
    if (!boot.name.startsWith('boot')) continue
    const foot=boot.position
    boot.userData.restY ??= foot.y
    foot.y=boot.userData.restY+rate*(foot.x*Math.cos(actor.rotation.y)+foot.z*Math.sin(actor.rotation.y))
  }
}

export function foundryBell(p: Paint) {
  // Cast bronze lip, returning inner wall, turned mouldings, crown and clapper.
  const profile = [[.01,1.18],[.19,1.16],[.33,1.09],[.4,.97],[.412,.77],
    [.455,.55],[.508,.373],[.594,.228],[.742,.108],[.78,.056],[.75,.006],
    [.643,.017],[.566,.115],[.443,.304],[.366,.61],[.295,.99],[.01,1.085]]
  const casting=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32).toNonIndexed()
  p.part(casting,0xb66a36,-7.7,15.24,-239,1,1,1)
  for (const [h,d] of [[.097,1.535],[.216,1.223],[.26,1.15],[.875,.825],[.937,.825]]) {
    p.pole(h<.2?rim:brass,-7.7,15.24+h,-239,d,.036)
  }
  for (let i=0;i<20;i++) p.group(-7.7,15.24,-239,i*Math.PI/10,()=>{
    p.b(i%2?gold:rim,0,.412,.492,.048,.048,.014,-.32,0,.78)
  })
  p.pole(ink,-7.7,15.61,-239,.085,1.14)
  p.o(0x784630,-7.7,15.046,-239,.334,.379,.334)
  for(const x of [-.145,.145])p.part(band,0x70442e,-7.7+x,16.47,-239,.29,.34,.38)
}

export function handLamp(watch:T.Group, lamp:T.PointLight) {
  const grip=new T.Object3D()
  const sleeve=watch.getObjectByName('sleeveguard4-1')
  if(sleeve) {
    grip.position.set(.012,-.61,.15)
    sleeve.add(grip)
  } else {
    grip.position.set(-.22,1.112,.51)
    watch.add(grip)
  }
  const p=new Paint()
  p.b(0xffcc70,0,0,0,.144,.207,.144)
  for (const side of [-1,1]) {
    p.b(ink,0,side*.114,0,.2,.031,.2)
    for (const d of [-1,1])p.b(0x583638,side*.079,0,d*.079,.016,.222,.016)
  }
  p.pole(brass,0,.155,0,.103,.058)
  p.part(band,0x583638,0,.227,0,.139,.164,.159)
  lamp.add(meshOf(p,pigment('glass')))
  return () => {
    lamp.visible=watch.visible
    if (!lamp.visible) return
    grip.getWorldPosition(lamp.position)
    lamp.position.y-=.291
    lamp.rotation.y=watch.rotation.y
  }
}
