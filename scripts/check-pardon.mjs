import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {npc}=await vite.ssrLoadModule('/src/pardon/people.ts')
 const {ridingGlove,courierHead,greatcoat,skirt}=await vite.ssrLoadModule('/src/pardon/uniform.ts')
 const general=npc(0,'general'),order=general.getObjectByName('order')
 assert.equal(order.parent.name,'sleevegeneral0-1')
 const local=order.position.clone()
 for (const reach of [0,1,.86,0]) {
   general.userData.pose(2.5,.3,reach)
   general.updateMatrixWorld(true)
   assert.equal(order.visible,reach>.65)
   assert(order.position.equals(local))
   assert(order.matrixWorld.elements.every(Number.isFinite))
 }
 const composer=npc(2,'rouget')
 assert(composer.userData.hand?.parent)
 const drummer=npc(1,'tambour')
 for(const role of [composer,drummer,npc(2,'white'),npc(3,'groom'),npc(4,'child')]) {
   role.userData.pose(3,.7,.15)
   role.traverse(piece=>{
     if(!piece.isMesh)return
     piece.geometry.computeBoundingSphere()
     assert(Number.isFinite(piece.geometry.boundingSphere.radius),piece.name)
   })
 }
 for(const mesh of [ridingGlove(-1),ridingGlove(1),greatcoat(),courierHead(),skirt(-1),skirt(1)]){
   assert(mesh.geometry.attributes.position.array.every(Number.isFinite),mesh.name)
 }
 console.log('Pass: courier costume, handoff joint, crowd poses, composer and drummer.')
 const {Ride,rest,items,gate,events,arrivalState,score,deadline,length,lane}=await vite.ssrLoadModule('/src/pardon/ride.ts')
 const drive=(r,sec,key=rest)=>{for(let i=0;i<Math.round(sec*90);i++)r.step(1/90,key)}
 for (const [at,mode,n] of [[84,'early',20],[95,'witness',20],[109,'witness',57.333],[110,'witness',60],[117.9,'witness',60],[118,'late',0]]) {
  const r=new Ride('grey')
  r.s.clock=at;r.arrive()
  assert.equal(r.s.mode,mode)
  assert(Math.abs(r.s.seconds-n)<.01)
 }
 const r=new Ride('black')
 r.s.next=1;r.s.x=-4;drive(r,12);r.rewind()
 assert(Math.abs(r.s.clock-2)<.3, '10s of snapshots '+r.s.clock)
 const a=r.s.clock;drive(r,1);r.rewind();assert(r.s.clock>a)
 for(const [seal,x,coins,boy,basket,method] of [
   ['loose',0,0,false,false,'seal'],['intact',-3,1,false,false,'seal'],
   ['lost',-3,1,true,false,'bribe'],['lost',3,1,true,false,'witness'],
   ['lost',2,0,false,true,'witness'],['lost',0,1,true,true,'forced'],
   ['lost',-3,0,false,false,'forced'],['lost',3,0,false,false,'forced']
 ]){
   const g=new Ride('grey')
   Object.assign(g.s,{d:gate-10,stage:4,next:4,v:9,x,seal,coins,boy,basket})
   drive(g,1.65)
   assert.equal(g.s.cleared,true)
   assert.equal(g.s.coins,coins-Number(method==='bribe'))
   assert.equal(arrivalState(g.s).gateMethod,method)
   assert.equal(arrivalState(g.s).seal,seal==='lost'?'lost':'intact')
 }
 for(const recover of [true,false]){
   const r=new Ride('grey')
   Object.assign(r.s,{d:378,stage:2,next:2,ice:true,x:-1.8,v:10})
   r.hit(73,'log')
   assert.equal(r.s.seal,'loose')
   r.s.stun=0;r.s.v=10
   drive(r,.2)
   assert.equal(r.s.seal,'dropped')
   Object.assign(r.s,{x:recover?r.s.dropX:-r.s.dropX,vx:0,slip:0})
   drive(r,3.4)
   assert.equal(r.s.seal,recover?'intact':'lost')
   r.rewind()
   assert.equal(r.s.seal,'loose')
   assert.equal(r.s.recovered,false)
 }
 const wallet=new Ride('black')
 Object.assign(wallet.s,{x:-3,d:220,next:1,stage:1,v:13})
 drive(wallet,1);assert.equal(wallet.s.coins,1)
 wallet.rewind();assert.equal(wallet.s.coins,0)
 drive(wallet,1);assert.equal(wallet.s.coins,1)
 const parcel=new Ride('grey')
 Object.assign(parcel.s,{d:791,x:3.7,v:13,stage:3,next:4})
 drive(parcel,2,{...rest,reach:true})
 assert(parcel.s.hasPistol&&arrivalState(parcel.s).hasPistol)
 parcel.rewind();assert(!parcel.s.hasPistol)
 for(const c of ['grey','black']){
   const r=new Ride(c)
   r.hit(-4,'crack');assert.equal(r.s.stamina,c==='grey'?92:84)
   r.hit(-3,'citizen');r.hit(-2,'sledge')
   assert.equal(r.s.clock,7);assert.equal(r.s.good,-1)
   for(const next of [0,2])for(const reach of [true,false]){
     const g=new Ride(c)
     Object.assign(g.s,{d:events[next][0]-22,next,stage:next===0?1:2,x:1.1,stamina:18,v:13})
     g.step(1/90,{...rest,reach})
     drive(g,2.8)
     assert.equal(g.s.mode,'ride')
     assert.equal(g.s.next,next+1)
     assert.equal(next===0?g.s.boy:g.s.basket,reach)
     assert.equal(g.s.good,reach?2:0)
     assert(Math.abs(g.s.clock-(2.8+1/90))<.001)
     assert(g.s.v>11)
   }
   const opening=new Ride(c)
   Object.assign(opening.s,{v:12.5,stamina:0})
   drive(opening,2.2,{...rest,push:true})
   assert(!opening.s.tired&&opening.s.stamina>29&&opening.s.v>=11.5)
 }
 const locked=new Ride('black')
 Object.assign(locked.s,{mode:'choice',next:3})
 locked.choice(2)
 assert.equal(locked.s.mode,'choice')
 assert(!locked.s.shortcut)
 locked.choice(0)
 assert(locked.s.wait&&locked.s.good===2)
 let strikes=0
 const warned=new Ride('grey',(_,cue)=>{if(cue==='mallet')strikes++})
 const crack=items.find(i=>i.k==='crack'&&i.d>450)
 Object.assign(warned.s,{stage:2,next:3,ice:true,basket:true,d:crack.d-48,v:9})
 drive(warned,1)
 assert.equal(strikes,1)
 for(const river of [0,1])for(const fourth of [0,2])for(const fps of [30,60,90])for(const coat of ['grey','black']){
   const r=new Ride(coat)
   const s=r.s
   let count=0,sprinting=true
   for(let frame=0;frame<fps*640;frame++){
     if(s.mode==='choice'){r.choice([0,river,0,fourth,0][s.next]);count++}
     if(s.mode!=='ride')break
     const obstacle=items.find(i=>i.d>s.d-2&&!s.used.includes(i.d)&&['citizen','log','sledge','crack'].includes(i.k))
     const side=obstacle&&obstacle.d-s.d<27?(obstacle.x>0?-1:1):0
     const tgt=side*(s.crowd&&s.d>1040?3.3:5.25)
     const turn=Math.abs(tgt-s.x)>.19?Math.sign(tgt-s.x):0
     const brake=(s.d>length-21&&s.clock<deadline-9.5)
     if(s.stamina<15)sprinting=false
     if(s.stamina>70)sprinting=true
     const push=sprinting&&!brake&&s.d<length-44
     r.step(1/fps,{...rest,push,brake,reach:s.next===0||s.next===2,turn})
   }
   assert.equal(s.ice,river===0)
   console.log(fps,coat,s.ice?'ice':'bank',s.mode,s.d,s.clock,s.errors,s.good,count)
   assert.equal(s.mode,'witness');assert(s.perfect&&s.cleared&&s.boy&&(fourth===2?s.shortcut:s.wait)&&s.crowd)
   assert.equal(count,events.length-2)
   assert.equal(s.next,events.length)
   assert.equal(s.gateMethod,'seal')
   assert.equal(arrivalState(s).timing,'perfect')
   assert.equal(s.errors,0)
   assert.equal(s.good,fourth===2?6:8)
   assert.equal(s.cards.includes(8),fourth===0)
   assert.equal(s.cards.includes(3),fourth===2)
   if(s.wait)assert.equal(score(s,15).points,100)
   s.mode='late';r.retry()
   assert.equal(r.s.stage,4)
   assert(!r.s.crowd&&!r.s.cleared)
 }
 const perfect=new Ride('grey')
 Object.assign(perfect.s,{perfect:true,good:8,cards:Array.from({length:15},(_,i)=>i)})
 assert.equal(score(perfect.s).points,100)
 const {renderEpilogue, previewArrivalFor}=await vite.ssrLoadModule('/src/pardon/climax.ts')
 const {selectLanguage}=await vite.ssrLoadModule('/src/core/language.ts')
 for(const lang of ['zh','en']) {
   selectLanguage(lang)
   for(const branch of ['pardon','early','empty','pistol']){
     const ctrl={branch,arrival:previewArrivalFor(branch, perfect.s)}
     const html=renderEpilogue(ctrl,perfect.s,new Set(),true)
     assert.equal(html.match(/data-do="books"/g)?.length,1)
     assert(html.includes(lang==='zh'?'幕后故事':'Behind the story'))
   }
 }
 console.log('Pass: books in all four endings, both languages.')
 console.log('Pass: timing, choices, restore, watch, two horse types, score.')
}finally{await vite.close()}
