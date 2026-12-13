// Exercise the real transforms and the exported sole, with only the contact
// shadow's canvas stubbed out. No renderer or browser needed.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
export async function feet() {
 const js=(await build({entryPoints:['src/lampkeeper/cast.ts'],write:false,bundle:true,format:'esm'})).outputFiles[0].text
 const shadow={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
 globalThis.document={createElement:()=>({getContext:()=>shadow})}
 const gz=name=>'data:application/gzip;base64,'+readFileSync('public/lampkeeper/'+name).toString('base64')
 globalThis.window={lampFiles:{'cast.glb.gz':gz('cast.glb.gz'),'costume.glb.gz':gz('costume.glb.gz')}}
 let Actor
 try{
  ;({Actor}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64')))
  await Actor.load()
 }finally{
  delete globalThis.document
  delete globalThis.window
 }
 let count=0,drift=0,height=0
 for(let persona=0;persona<6;persona++){
  const actor=new Actor(persona)
  // The boots are part of the skinned costume, tailored in the torso's rest frame.
  let low=Infinity
  for(const {geometry} of Actor.costume){geometry.computeBoundingBox();low=Math.min(low,geometry.boundingBox.min.y)}
  const sole=low-actor.limbs[0].ankle.getWorldPosition(actor.position.clone()).y/actor.scale.y
  if(process.env.FEET_DEBUG)console.log("sole",persona,low,sole)
  for(const [speed,duck] of [[2.42,false],[4.6,false],[2.14,true]]){
   const last=[null,null],dt=1/60
   for(let i=0;i<192;i++){
    actor.position.z-=speed*dt
    actor.pose(i*dt,dt,speed,duck)
    if(i<60)continue
    const at=joint=>joint.getWorldPosition(actor.position.clone())
    if(!persona)assert(at(actor.grip).distanceTo(at(actor.limbs[0].hand))<.0001)
    for(const [j,leg] of actor.limbs.entries()){
     if(leg.side*Math.cos(actor.phase)>0){last[j]=null;continue}
     const point=leg.ankle.localToWorld(actor.position.clone().set(0,sole,0))
     height=Math.max(height,Math.abs(point.y))
     if(last[j])drift=Math.max(drift,point.distanceTo(last[j]))
     else last[j]=point
     count++
    }
   }
  }
 }
 assert(height<.0012,'Planted sole height '+height)
 assert(drift<.0001,'Foot slide during stance '+drift)
 console.log('Cast: 6 rigs, walk/run/cover,',count,'planted frames, max vertical error',height.toFixed(6),'m, max drift',drift.toFixed(6),'m.')
}
