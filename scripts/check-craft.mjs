// Test the actual draw geometry and transforms without a WebGL context.
import { createServer } from 'vite'
import { Scene, PointLight, Vector3 } from 'three'
import assert from 'node:assert/strict'
const server=await createServer({
  server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',
  optimizeDeps:{noDiscovery:true,include:[]},
})
try {
  const load=path=>server.ssrLoadModule('/src/'+path+'.ts')
  const { laySurfaces }=await load('cat/craft')
  const { floors, height }=await load('cat/course')
  const { costume, groundActor, handLamp }=await load('cat/cast')
  const { npc }=await load('pardon/people')
  const scene=new Scene()
  laySurfaces(scene,[0x8f4332])
  let count=0
  for(const kind of ['roof','deck','stone']){
    const {position,normal,uv}=scene.getObjectByName('surface:'+kind).geometry.attributes
    assert.equal(position.count,uv.count)
    let i=0
    for(const f of floors.filter(f=>f.kind===kind)){
      const start=i, end=i+(kind==='roof'?12:6)
      for(;i<end;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
        assert(x>=f.x0-.0001&&x<=f.x1+.0001&&z>=f.z0-.0001&&z<=f.z1+.0001)
        assert(Math.abs(y-f.top(x))<.0001,'ground/collision mismatch')
        assert(normal.getY(i)>.88,'reversed or degenerate slope')
      }
      assert(Math.abs(position.getX(start)-f.x0)<.0001)
      assert(Math.abs(position.getX(end-1)-f.x1)<.0001)
      count++
    }
    assert.equal(i,position.count)
  }
  assert.equal(count,floors.length)
  const guard=npc(4,'guard'),lamp=new PointLight()
  scene.add(guard,lamp)
  const follow=handLamp(guard,lamp)
  const sleeve=guard.getObjectByName('sleeveguard4-1')
  assert(sleeve)
  for(let i=0;i<60;i++){
    const t=i/10, x=-7+Math.sin(t)*2
    guard.position.set(x,height(x,-88),-88)
    guard.rotation.y=Math.cos(t)>0?1.3:-1.3
    guard.userData.pose(t,.64,.62)
    groundActor(guard)
    follow()
    const hand=sleeve.localToWorld(new Vector3(.012,-.61,.15))
    assert(hand.distanceTo(lamp.position.clone().add(new Vector3(0,.291,0)))<1e-5)
  }
  const drummer=npc(1,'tambour')
  costume(drummer,'tambour')
  const contacts=new Set()
  for(let frame=0;frame<60;frame++){
    drummer.userData.pose(frame*Math.PI/420)
    for(const i of [0,1]){
      const stick=drummer.getObjectByName('baton'+i)
      const tip=new Vector3(0,.36,0).applyQuaternion(stick.quaternion).add(stick.position)
      assert(tip.y>=1.14799)
      if(tip.y<1.149){
        assert(Math.hypot(tip.x,tip.z-.388)<.245)
        contacts.add(i)
      }
    }
  }
  assert.equal(contacts.size,2)
  const composer=npc(1,'rouget')
  costume(composer,'rouget')
  assert(composer.userData.hand&&composer.userData.portrait)
  console.log('Matched',count,'walkable surfaces to collision profiles and verified lantern contact at 60 poses.')
} finally {
  await server.close()
}
