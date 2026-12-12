import { chimney, steeple, sign } from './petersburg'
import { drifts, type District } from '../winter/district'
import { sweep, tailor } from './tailor'
import { contact } from './finish'
import { winterTree, waterfront, flags, brazier, haycart } from './riverside'
import { DataTexture, DoubleSide, LinearFilter, Sprite, SpriteMaterial, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Scene, SphereGeometry, Object3D, Vector3 } from 'three'
import { column, facade, church, street, model, stall, npc, object, timberSledge } from './models'
import { clamp, heading, road, items, lane, length, type Run } from './ride'

function position(o:Object3D,d:number,x=0,angle=0,y=0) {
  o.position.set(road(d)+x,y,-d)
  o.rotation.y=angle-heading(d)
  return o
}
function actor(role:string,d:number,x:number,n=0){
  const a=npc(n,role)
  position(a,d,x)
  return a
}
function arc(red:boolean){
  return model('arch'+red,p=>{
    const color=red?0x9e433d:0xa19494
    for(const s of [-1,1]){
      p.b(color,s*11.2,3.2,0,7,6.4,6)
      for(let j=0;j<7;j++)p.b(0xd5c6b4,s*11.2,.2+j*.94,3.01,7,.045,.06)
      p.b(0xffedd3,s*8.2,2.95,3.04,.95,5.9,.5)
    }
    for(let i=-12;i<=12;i++){
      const x=i*.639,y=7.7-3.8*Math.sqrt(1-(x/8.01)**2)
      p.b(color,x,7.65-y/2,0,.66,y,6)
      p.b(i%2?0xd5c4af:0xe9d5bd,x,7.65-y,3.05,.7,.47,.38,0,0,-x*.098)
    }
    p.b(0xfff7e3,0,7.7,0,30,.29,6.5)
    for(let i=-24;i<=24;i++)p.b(0x41394a,i*.59,8.36,2.85,.075,1.24,.1)
    p.b(0x39344a,0,8.96,2.85,30,.095,.12)
  })
}
function kiosk(){
  return model('sentry',p=>{
    p.b(0x275152,0,1.6,0,2.25,3.2,1.88)
    p.b(0x352e39,0,1.31,.97,1.42,2.7,.16)
    for(const s of [-1,1]){
      p.b(0xe6d8c0,s*.934,1.6,.99,.31,3.21,.16)
      for(let i=0;i<6;i++)p.b(0x49383b,s*.934,.29+i*.51,1.08,.38,.19,.13,0,0,s*.42)
      p.b(0xfdf4e2,s*.63,3.52,0,1.65,.26,2.4,0,0,-s*.52)
    }
  })
}
function square(art:District){
  const group=new Group()
  for(let i=-6;i<=6;i++){
    const x=i*23.72
    if(i===-1)continue
    group.add(position(facade(Math.abs(i),true),58+x*.24,x+24,-.24))
  }
  for(const side of [-1,1])for(let j=0;j<4;j++)group.add(position(facade(j,true),-10+j*24,side*54,-side*1.55))
  group.add(position(column(),24,13))
  group.add(position(church(0),108,19))
  for(let i=0;i<18;i++)group.add(actor('',15+(i%5)*4.1,(i%2?1:-1)*(8.3+Math.floor(i/2)*2.2),i%6))
  for(const side of [-1,1])for(const d of [11,29]){
    group.add(position(art.lamp(),d,side*8.36))
    group.add(position(art.merchant(),d+1.57,side*7.27,-side*.87))
  }
  group.add(actor('general',6,-2.43),actor('groom',6,2.43,2))
  return group
}
function roadChunk(n:number,bank:boolean,art:District){
  const g=new Group(),d=n*24
  if(d>=1176)return g
  const bridge=d>=888&&d<=984
  const river=d>=360&&d<612
  const quay=d>=144&&d<360
  const market=(d>=96&&d<=216)||(d>=624&&d<=840)
  if(river||bridge||quay)g.add(waterfront(n,bridge?'bridge':quay?'quay':'canal',river&&bank))
  if(!river||bank){
    if(!bridge)g.add(position(street(n%4,false,false),d))
    g.add(drifts(n,quay||river,bridge))
  }
  if(n===4||n===6||n===27||n===29||n===34)g.add(position(flags(n%3),d))
  for(const s of [-1,1]){
    const far=bridge||(quay||river&&bank)&&s===-1
    const x=far?60:river&&!bank?19:market?13.9+1.5*Math.sin(n*2):11.82
    const h=river&&!bank?2:0
    const a=(n*7+s*3+12)%11
    // Buildings are oriented independently of curved ice, leaving courtyards at bends.
    const angle=far?0:heading(d)*.61
    const base=position(art.house(a,far),d,s*x,-s*Math.PI/2+heading(d)-angle,h)
    if(far)base.position.x=60*s
    g.add(base)
    if(!far&&n%2===0){
      const smoke=chimney()
      smoke.position.set(s*x+road(d)-4.14,h+3.1*(2+a%3)+7.6,-d+7)
      g.add(smoke)
    }
    if(!river||bank){
      const postX=s*(bridge||s<0&&far?6.65:6.42)
      for(const dz of [-9.8,2.2]){
        if(Math.abs(d+dz-943)<2.5||Math.abs(d+dz-722)<2.8)continue
        g.add(position(art.lamp(),d+dz,postX))
      }
    }else g.add(position(art.lamp(),d-5.6,s*13.49,0,2.12))
    if(far)continue
    if((n+s)%3===0||river||!market)g.add(position(winterTree(a%3),d+(market?9:6),s*(river&&!bank?14.8:8.1),s*.22,h))
    if(river&&!bank){
      g.add(position(npc(a%6),d-4,s*13.88,-s*1.2,2.11))
      continue
    }
    if(n%3===(s===1?1:2))g.add(position(art.merchant(),d-2,s*7.28,-s*1.01))
    if(market){
      for(const dz of [-6,4]){
        const w=(a+dz+6)%3
        if(dz===4)g.add(position(sign(n+(s+1)*2),d+dz,s*(9.38+w*.48),-s*(1.21+w*.153),3.41))
        g.add(position(stall(w),d+dz,s*(9.38+w*.48),-s*(1.21+w*.153)))
        g.add(position(npc((a+w)%6,w?'woman':''),d+dz+1,s*8.33,-s*1.1))
      }
      if(n%2)g.add(position(haycart(),d-11,s*9.33,.14*s))
      else g.add(position(brazier(),d-1,s*6.85))
    }
    const count=market?3:1
    for(let i=0;i<count;i++)g.add(position(npc((a+i)%6,(i+a)%3?'':'woman'),d-8+i*3.9,s*(6.87+.43*Math.sin(i*6.6+n)),-s*.73+i*.7))
    if(n%7===3&&!market)g.add(position(object('sledge'),d-6,s*8.96,s*.18))
  }
  return g
}
export function makeCity(scene:Scene,art:District) {
  let embankment=false
  const chunks=new Map<number,Group>()
  const start=square(art)
  scene.add(start)
  const props=items.map(i=>{const root=position(object(i.k),i.d,i.x)
    if(i.k==='coin')root.add(art.glow(1.5,.66))
    if(i.k==='shoe'||i.k==='tea')root.add(art.glow(1.45,i.k==='shoe'?.46:.89))
    scene.add(root);return {i,root}})
  const specials:[number,Object3D][]=[]
  function add(o:Object3D,d:number,x=0,y=0,angle=0){position(o,d,x,angle,y);scene.add(o);specials.push([d,o]);return o}
  add(steeple(),201,-51,1)
  add(steeple(),88,-27)
  add(steeple(),566,-25)
  add(steeple(),763,25)
  add(steeple(),990,-41)
  add(church(1),215,-58,1)
  add(church(0),372,32)
  add(church(1),652,32)
  add(church(0),966,-48)
  // Snow-capped embankment anchors the bell tower and both ends of the crossing.
  add(model('west-bank',p=>{
    p.b(0x937778,0,.48,0,33,.96,228)
    p.b(0xffefdf,0,1,0,33.12,.14,228)
    for(let j=-45;j<=45;j++)p.b(0x74646a,16.51,.45,j*2.5,.07,.9,.06)
  }),217,-61)
  const redBridge=add(arc(true),222,-25,0,heading(222))
  redBridge.scale.set(1.45,.8,1)
  for(let i=-2;i<=1;i++)add(facade(Math.abs(i)+3),351,i*23-50,0,heading(351))
  const stoneBridge=add(arc(false),537)
  const braziers=[126,160,652,695,778].map((d,i)=>{
    const b=add(brazier(),d,i%2?6.82:-6.66)
    b.add(art.glow(1.97,1.24));return b
  })
  const smoke=braziers.flatMap((fire,i)=>Array.from({length:6},(_,j)=>{
    const puff=add(model('smoke',p=>p.o(0xffedd4,0,0,0,.48,.39,.44)),-fire.position.z)
    return {fire,puff,i,j}
  }))
  const timber=add(timberSledge(),133.3,2.72,0,-.45)
  const timberShade=add(contact(2.17),133.3,2.72)
  const boy=add(npc(3,'child'),129.5,.74,0,-.51)

  const mother=add(npc(2,'washer'),435,3.2)
  const kid=add(npc(1,'daughter'),435,4.42)
  kid.scale.setScalar(.66)
  add(model('opening',p=>{
    p.o(0x335269,0,.017,0,1.63,.044,2.17)
    for(let i=0;i<15;i++)p.o(0xdae6f3,.827*Math.sin(i*.419),.044,1.08*Math.cos(i*.419),.36,.148,.45)
  }),435.3,.84)
  const basketShade=add(contact(1.12),434,1.35)
  const basket=add(model('basket',p=>{
    p.pole(0x965825,0,.31,0,1.07,.55)
    for(let j=0;j<3;j++)p.pole(0xc78b4a,0,.147+j*.195,0,1.11,.06)
    for(let i=0;i<14;i++)p.pole(0x58382b,.54*Math.sin(.449*i),.3,.54*Math.cos(.449*i),.04,.57)
    p.o(0xe4d7b0,0,.61,0,1.01,.28,1.04)
    p.b(0x835036,0,.92,0,.107,.17,1.11)
    for(const z of [-.5,.5])p.b(0x835036,0,.72,z,.1,.46,.1)
  }),434,1.35)
  add(church(1),714,-22)
  const tunnel=add(arc(true),732,-3.2)
  const march: Object3D[]=[]
  for(let i=0;i<11;i++){
    const x=i<8?-6.9+i*.97:4.45+(i-8)*.78
    march.push(add(npc(4),722+(i%2)*.88,x,0,-1.46))
  }
  march.push(add(model('bier',p=>{
    p.b(0x753b2d,0,1.39,0,2.8,.37,.94)
    p.b(0xb7885d,0,1.61,0,2.89,.13,1)
    p.b(0xdec59b,0,1.7,0,1.52,.06,.12)
  }),722.45,-3.8))
  for(const side of [-1,1])add(kiosk(),943,side*6.5)
  const dropped=object('order')
  dropped.add(art.glow(2.15,.62))
  scene.add(dropped)
  const helper=add(npc(3,'child'),938,4.9)
  const washer=add(npc(2,'washer'),938,4.9)
  helper.scale.setScalar(.8)
  const guard=add(npc(1,'guard'),944,0)
  const woman=add(npc(0,'woman'),1025,-2.3,0,.79)
  const crowd=Array.from({length:26},(_,i)=>add(npc(i%6,i%3===0?'woman':''),1054+3.35*i,(i%2?1:-1)*4.7))
  const end=new Group()
  scene.add(end)
  const markers:Vector3[]=[]
  const put=(o:Object3D,d:number,x:number,y=0,angle=0)=>{
    position(o,d,x,angle,y);end.add(o)
    return o.position.clone()
  }
  for(let i=-3;i<=3;i++)put(art.house(Math.abs(i)+2),1264,i*23.7)
  put(church(0),1243,10)
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      put(art.house(j+(side+1)*2),1183+j*24,side*31,0,-side*Math.PI/2)
      put(art.lamp(),1186+j*12,side*10.95)
      put(winterTree(j%3),1192+12*j,side*15.77)
    }
    put(art.merchant(),1204,side*8.45,0,-side*1.12)
  }
  put(model('stage',p=>{
    p.b(0x614340,0,.47,0,15,.93,5)
    for(let i=0;i<15;i++)p.b(0xa47852,i-7,.987,0,.96,.16,5.19)
    for(let i=0;i<4;i++)p.b(0x795440,0,.15+i*.25,3.94-i*.4,4,.26,.45)
    for(const i of [-1,0,1])p.b(0x795440,i*2,2.56,-.41,.19,3.3,.2)
  }),1216,0)
  const scaffoldPrisoners:Object3D[]=[]
  for(let i=-1;i<=1;i++){
    const p=npc(1+i,'white')
    p.scale.y=1+.038*i
    put(p,1216,i*2,1.05)
    scaffoldPrisoners.push(p)
  }
  const secondGroup:Object3D[]=[]
  for(let i=0;i<8;i++){
    const p=npc(i%4,'white')
    if(i!==2)p.scale.y=.952+.041*Math.cos(7*i)
    put(p,1210.5+(i%2)*1.33,-7.52+Math.floor(i/2)*1.34)
    secondGroup.push(p)
  }
  // Highlight Dostoevsky standing cleanly forward of the second group, facing the dawn square.
  const dostoevsky=secondGroup[2]
  dostoevsky.position.x=road(1208.9)-5.15
  dostoevsky.position.z=-1208.9
  dostoevsky.rotation.y=-heading(1208.9)+.26
  const drapedCoat=model('draped-coat',p=>{
    // Open at the chest and flared around the arms. The collar and bands
    // are sewn into the same moving shoulder frame as the white shirt.
    tailor(p,0x2b405d,[[.467,.532,.443,0,.045],[.53,.524,.44,0,.049],
      [.91,.476,.412,0,.069],[1.16,.39,.296,0,.035],[1.314,.369,.223],
      [1.369,.301,.194],[1.417,.171,.144]],.053,34,.56)
    tailor(p,0x213047,[[.468,.54,.45,0,.045],[.516,.535,.454,0,.049]],.053,34,.56)
    tailor(p,0x384e6b,[[1.105,.437,.363,0,.062],[1.178,.426,.336,0,.045],
      [1.331,.371,.241],[1.393,.258,.204],[1.413,.171,.162]],.064,32,.45)
    tailor(p,0xc89356,[[1.109,.442,.368,0,.062],[1.127,.44,.364,0,.06]],.064,32,.45)
    tailor(p,0x715245,[[1.327,.224,.19],[1.403,.245,.199],[1.457,.166,.171],
      [1.452,.141,.142]],.075,30,.46)
    for (const side of [-1,1]) {
      sweep(p,0x7f322c,[[side*.085,1.415,.162],[side*.115,1.332,.231],
        [side*.161,1.177,.348],[side*.189,1.104,.391]],[.043,.051,.031,.008],.64)
      p.o(0xe7ae5a,side*.142,1.287,.303,.044,.044,.023)
    }
  })
  drapedCoat.material=drapedCoat.material.clone()
  drapedCoat.material.side=DoubleSide
  drapedCoat.visible=false
  dostoevsky.children[0].add(drapedCoat)
  for(let i=0;i<46;i++)put(npc(i%6,i%3?'':'guard'),1200+(i%23)*1.1,(i%2?1:-1)*(9+.52*Math.sin(i)))
  const drummer=npc(1,'drum')
  put(drummer,1208,4.1)
  const officer=npc(0,'guard')
  put(officer,1211,6.1)
  // Firing squad line facing the wooden scaffold (reacts to pardon vs pistol rescue).
  const squad:Object3D[]=[]
  const squadBaseX:number[]=[]
  for(let i=0;i<5;i++){
    const sx=-2.6+i*1.3
    const soldier=npc(i%3,'guard')
    put(soldier,1207.2,sx,0,Math.PI)
    squad.push(soldier)
    squadBaseX.push(soldier.position.x)
  }
  // Soft translucent muzzle flash & billowing gunsmoke veil (no opaque grey snowballs)
  const flashMat=new MeshBasicMaterial({color:0xffdf9a,transparent:true,opacity:.85,depthWrite:false})
  const muzzle=new Mesh(new SphereGeometry(.55,10,8),flashMat)
  muzzle.visible=false
  end.add(muzzle)
  const smokeGeo=new SphereGeometry(.55,10,8)
  const gunsmoke=Array.from({length:14},()=>{
    const mat=new MeshBasicMaterial({color:0xede6dc,transparent:true,opacity:0,depthWrite:false})
    const puff=new Mesh(smokeGeo,mat)
    puff.visible=false
    end.add(puff)
    return {mesh:puff,mat}
  })
  for(const [x,d,y] of [[-5.15,1208.9,1.6],[0,1216,2.56],[10,1243,19],[-3.50,1210.5,1.54],[4.1,1208,1.13],[6.1,1211,1.57]]){
    markers.push(new Vector3(road(d)+x,y,-d))
  }
  const gold=items.filter(i=>i.k==='crack').map(i=>{
    const m=add(model('mark',p=>{for(const s of [-1,1])p.b(0xf8b338,s*2.29,.07,0,.28,.1,3.5)}),i.d,i.x)
    return {m,i}
  })
  const drift=new Vector3(.64,.51,.44)
  // Feather each exhalation so the face stays readable in close-up.
  const mist=new Uint8Array(32*32*4).fill(255)
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){
    const r=Math.hypot(i-15.5,j-15.5)/15.5
    mist[4*(j*32+i)+3]=255*Math.max(0,1-r*r)**2
  }
  const vapor=new DataTexture(mist,32,32)
  vapor.magFilter=vapor.minFilter=LinearFilter
  vapor.needsUpdate=true
  const breath=Array.from({length:8},()=>{
    const mat=new SpriteMaterial({map:vapor,color:0xfff9f0,transparent:true,opacity:0,depthWrite:false})
    const cloud=new Sprite(mat)
    end.add(cloud)
    return {mesh:cloud,mat}
  })
  let climaxVisual={active:false,breathOn:false,draped:false,shotAge:-1,scattered:false,stepOut:0,freezeDrums:false,emptyScaffold:false}
  function setClimaxVisual(patch:Partial<typeof climaxVisual>){
    Object.assign(climaxVisual,patch)
  }
  function update(s:Run,home:boolean,time:number,speaker=-1){
    const inSquare=s.mode==='witness'||s.mode==='early'||s.mode==='result'||climaxVisual.active
    const showBreath=climaxVisual.active?climaxVisual.breathOn:s.mode==='witness'
    if(showBreath)breath.forEach(({mesh,mat},i)=>{
      const phase=(time*.34+i*.19)%1
      const fade=Math.sin(phase*Math.PI)
      if(climaxVisual.active){
        if(i<4){
          mesh.position.set(
            dostoevsky.position.x+.026+.42*phase+Math.sin(time*1.3+i)*.027,
            1.478+.195*phase,
            dostoevsky.position.z+.24+.28*phase,
          )
          mesh.scale.set(.12+.44*phase,.086+.32*phase,1)
          mat.opacity=fade*.235
        }else{
          mesh.position.copy(markers[i===4?3:i===5?1:4])
          mesh.position.addScaledVector(drift,phase*.6)
          mesh.scale.setScalar(.208+phase*.288)
          mat.opacity=fade*.16
        }
      }else{
        const n=i%4
        mesh.position.copy(markers[n===0?3:n===1?0:n===2?4:1])
        mesh.position.addScaledVector(drift,phase)
        mesh.position.z+=.27
        mesh.scale.setScalar(.256+phase*.288)
        mat.opacity=fade*.26
      }
    })
    for(const puff of breath)puff.mesh.visible=showBreath
    drapedCoat.visible=climaxVisual.draped
    // Dostoevsky steps cleanly forward when spoken to or freed
    dostoevsky.position.z=-1208.9+climaxVisual.stepOut*1.05
    dostoevsky.position.x=road(1208.9)-5.15+climaxVisual.stepOut*.45
    for(const p of scaffoldPrisoners)p.visible=!climaxVisual.emptyScaffold
    // Firing squad scatter reaction during pistol rescue
    squad.forEach((soldier,idx)=>{
      const side=idx<2?-1:1
      const spread=climaxVisual.scattered?side*(2.6+Math.abs(idx-2)*1.2):0
      soldier.position.x+=(squadBaseX[idx]+spread-soldier.position.x)*.08
      soldier.rotation.y=(climaxVisual.scattered?Math.PI+side*.9:Math.PI)-heading(1207.2)
    })
    // Translucent muzzle flash & soft low-drifting gunsmoke veil
    const sa=climaxVisual.shotAge
    muzzle.visible=sa>=0&&sa<.18
    if(muzzle.visible){
      muzzle.position.set(road(1204)+.4,1.65,-1204.6)
      muzzle.scale.setScalar(.8+sa*6.5)
      flashMat.opacity=Math.max(0,.9-sa*5)
    }
    gunsmoke.forEach(({mesh,mat},idx)=>{
      const age=sa-idx*.032
      mesh.visible=sa>=0&&age>0&&age<4.4
      if(!mesh.visible)return
      const p=age/4.4
      const spread=(idx%2?1:-1)*(.35+(idx*.42)%3.1)
      mesh.position.set(road(1205)+spread*(.65+p*2.6),1.15+p*1.9+(idx%3)*.18,-1205.5-p*2.4)
      mesh.scale.set(1.3+p*3.4,0.85+p*1.9,1.3+p*3.1)
      mat.opacity=Math.sin(Math.min(1,p)*Math.PI)*.24
    })
    const d=s.d
    start.visible=d<72;end.visible=d>1080||inSquare
    const onBank=s.next>1&&!s.ice
    if(embankment!==onBank){
      embankment=onBank
      for(const [i,chunk] of chunks)if(i>=15&&i<=25){scene.remove(chunk);chunks.delete(i)}
    }
    const index=Math.floor(d/24)
    for(const [i,chunk] of chunks)if(i<index-1||i>index+6){scene.remove(chunk);chunks.delete(i)}
    for(let i=Math.max(2,index-1);i<=index+6;i++)if(!chunks.has(i)){
      const chunk=roadChunk(i,embankment,art)
      scene.add(chunk);chunks.set(i,chunk)
    }
    for(const [at,obj] of specials)obj.visible=at>d-16&&at<d+170
    for(const {i,root} of props){
      const delta=i.d-d
      root.visible=delta>-6&&delta<130&&!s.used.includes(i.d)&&(!['crack','fish'].includes(i.k)||s.ice)
      if(!root.visible) continue
      if(i.k==='coin'){
        root.rotation.y=-heading(i.d)+.4*Math.sin(time*3)
        root.position.y=.17+.09*Math.sin(time*4)
      }
      if(i.k==='citizen'){
        position(root,i.d,lane(i,s.clock),Math.cos(s.clock*.86+i.d)*1.4)
        root.userData.pose(time,Math.abs(Math.cos(s.clock*.86+i.d)))
      }
      if(i.k==='shoe'||i.k==='tea')root.rotation.y=-heading(i.d)+.19*Math.sin(s.clock*2.5)
    }
    for(const {i,m} of gold)m.visible=s.basket&&s.ice&&Math.abs(i.d-d)<65
    start.children.slice(-2).forEach((o,i)=>{
      o.visible=d<9
      o.position.x=road(6)+(i?1:-1)*(speaker>0&&speaker===i+1?1.02:3.68)
      o.rotation.y=i?-.36:.19
      o.userData.pose(time,0,speaker===i+1?(i?.48:1.03):.09)
    })
    for(const {fire,puff,i,j} of smoke){
      if(!puff.visible)continue
      const t=(time*.52+i+j/6)%1
      puff.position.copy(fire.position)
      puff.position.y=1.21+t*2.62;puff.position.x+=.73*t+.091*Math.sin(t*11+i)
      puff.scale.setScalar(Math.sin(t*Math.PI)*(.3+t))
    }
    stoneBridge.visible=stoneBridge.visible&&!embankment
    redBridge.visible=redBridge.visible&&d<239
    dropped.visible=s.seal==='dropped'
    if(dropped.visible)position(dropped,s.dropAt,s.dropX,.25*Math.sin(3*time),.14+.08*Math.sin(5*time))
    const pull=s.boy?clamp((.82-s.reach)/.38,0,1):0
    const stand=pull*pull*(3-2*pull)
    boy.rotation.z=-.077*(1-stand);boy.scale.setScalar(.765)
    boy.userData.pose(time,s.boy?1:0,s.boy&&s.reach<.32?.48:1.38)
    boy.children[0].position.y=-.343*(1-stand)
    for(const j of [1,2])boy.children[j].rotation.x=-1.11*(1-stand)
    mother.userData.pose(time,0,.76)
    kid.userData.pose(time,0,.52)
    guard.userData.pose(time,0,s.cleared?0:.96)
    woman.userData.pose(time,s.crowd?1:0,.82)
    if(end.visible)for(const c of end.children){
      if(!c.userData.pose)continue
      c.visible=-c.position.z-d<67||inSquare
      if(c.visible){
        if(c===drummer&&climaxVisual.freezeDrums)c.userData.pose(0,0,0)
        else if(c===dostoevsky&&climaxVisual.active)c.userData.pose(time*.55,climaxVisual.stepOut>.2?.22:0,climaxVisual.draped?0:.08)
        else c.userData.pose(time)
      }
    }
    if(d<44)for(const c of start.children.slice(0,-2))c.userData.pose?.(time)
    for(const [idx,chunk] of chunks){
      for(const c of chunk.children){
        if(c.name.startsWith('snowbank'))c.visible=idx*24-d<61
        if(!c.userData.pose)continue
        const delta=-c.position.z-d
        c.visible=delta>-12&&delta<64
        if(c.visible)c.userData.pose(time)
      }
    }
    for(const o of march)o.userData.pose?.(time,.47)

    const aside=clamp((d-126)/5,0,1)
    const away=clamp((.44-s.reach)/.44,0,1)
    const safeSide=s.hand>0?5.4:-5.4
    const kidX=s.boy?1.05+(s.handX-1.05)*stand+(safeSide-s.handX)*away*away:1.05-aside*3
    boy.position.x=road(129.5)+kidX
    timber.position.x=road(133.3)+2.72+4.18*clamp((d-118)/14,0,1)
    boy.position.y=-.291*(1-stand)+.19*Math.sin(stand*Math.PI)
    boy.children[3].position.y=.445-.395*stand
    boy.children[3].scale.set(2-.62*stand,1.38,1)
    boy.children[3].position.z=.26*(1-stand)
    const catchUp=s.basket?clamp((.82-s.reach)/.38,0,1):0
    basket.position.x=road(434)+1.35+(s.basket?(s.handX-1.35)*catchUp+(3.3-s.handX)*away:clamp((426-d)/18,0,1.5))
    basket.position.y=s.basket?.67*Math.sin((.82-s.reach)*Math.PI/.82):0
    basket.visible=basket.visible&&(s.basket||s.next<=2)
    basketShade.visible=basket.visible;basketShade.position.x=basket.position.x
    timberShade.position.x=timber.position.x
    kid.position.x=road(435)+(s.next>2?5.4:3.95)
    tunnel.visible=s.shortcut&&d>660&&d<755
    for(const o of march)o.visible=d>610&&d<730&&!s.wait&&!s.shortcut
    const proof=s.seal==='lost'
    helper.visible=helper.visible&&proof&&s.boy
    washer.visible=washer.visible&&proof&&!s.boy&&s.basket
    if(helper.visible)helper.userData.pose(time,0,1)
    if(washer.visible)washer.userData.pose(time,0,1)
    guard.position.x=road(944)+4.95*clamp((d-929)/12,0,1)
    woman.position.z=-1025-(s.crowd?Math.min(11,Math.max(0,d-1020))*.65:0)
    for(const c of crowd)c.visible=c.visible&&s.crowd&&-c.position.z-d<64

  }
  function resetClimaxVisual(){
    climaxVisual={active:false,breathOn:false,draped:false,shotAge:-1,scattered:false,stepOut:0,freezeDrums:false,emptyScaffold:false}
    drapedCoat.visible=false
    muzzle.visible=false
    for(const puff of gunsmoke)puff.mesh.visible=false
    for(const puff of breath)puff.mesh.visible=false
    for(const p of scaffoldPrisoners)p.visible=true
    dostoevsky.position.x=road(1208.9)-5.15
    dostoevsky.position.z=-1208.9
    squad.forEach((soldier,idx)=>{
      soldier.position.x=squadBaseX[idx]
      soldier.rotation.y=Math.PI-heading(1207.2)
    })
    end.visible=false
  }
  const squareRig={
    dostoevsky,
    drummer,
    officer,
    domePos:markers[2].clone(),
    scaffoldPos:markers[1].clone(),
    setClimaxVisual,
    resetClimaxVisual,
  }
  return {update,markers,squareRig}
}
