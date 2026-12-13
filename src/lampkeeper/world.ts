import { loadProps } from './props'
import { restoreSlim } from '../core/painted-meshes'
import { asset } from './media'
import { modelBytes } from '../core/model'
import layout from './layout.json'
import bands from './bands.json'
import { Actor } from './cast'
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry,
  Color, ConeGeometry, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, FogExp2, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshToonMaterial, NearestFilter, Object3D, PlaneGeometry, PointLight, Points,
  PointsMaterial, Quaternion, RedFormat, RepeatWrapping, Scene, SRGBColorSpace, Texture, TextureLoader, UnsignedByteType, Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { people } from './run'

export interface Layout {
  length: number; walkZ: number; walkX: number[]
  sconces: { id: number; x: number; y: number; z: number }[]
  merlonGaps: number[]; towers: { y: number; y0: number; y1: number }[]
  breach: { y0: number; y1: number }; props: { kind: string; x: number; y: number }[]
}
/** Blender (x, y, z) -> three (x, z, -y) */
export const B = (x: number, y: number, z: number) => new Vector3(x, z, -y)

const ramp = (() => {   // 3-band cel ramp with a deliberately wide mid band (painted, not plastic)
  const d = new Uint8Array([40, 40, 40, 40, 120, 120, 120, 120, 120, 200, 200, 200, 255, 255, 255, 255])
  const t = new DataTexture(d, d.length, 1, RedFormat, UnsignedByteType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t
})()

/** Night toon material; optional hand-painted stone detail projected tri-planar in world space. */
export function toon(opts: { color?: number; vertexColors?: boolean; detail?: Texture; emissive?: number; side?: any }) {
  const m = new MeshToonMaterial({ color: opts.color ?? 0xffffff, vertexColors: !!opts.vertexColors, gradientMap: ramp, side: opts.side })
  if (opts.emissive) m.emissive = new Color(opts.emissive)
  if (opts.detail) {
    const tex = opts.detail
    m.onBeforeCompile = (s) => {
      s.uniforms.uDetail = { value: tex }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 an = abs(vWN); an /= (an.x + an.y + an.z);
          float sc = 0.42;   // ~2.4 m per texture tile
          float dx = texture2D(uDetail, vWP.zy * sc * vec2(1.0, 1.0)).r;
          float dy = texture2D(uDetail, vWP.xz * sc).r;
          float dz = texture2D(uDetail, vWP.xy * sc).r;
          float det = dx * an.x + dy * an.y + dz * an.z;
          diffuseColor.rgb *= mix(1.0, det * 1.32, 0.62);`)
    }
    m.customProgramCacheKey = () => 'lk-stone'
  }
  return m
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.25, 'rgba(255,190,90,.75)'); gr.addColorStop(1, 'rgba(255,120,30,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t
}
export const GLOW = glowTexture()
export function glow(size: number, color = 0xffc070, opacity = 1) {
  const m = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map: GLOW, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false }))
  m.userData.noOutline = true; m.userData.billboard = true; return m
}

export interface Light { pos: Vector3; color: Color; intensity: number; range: number; flicker: number; on: boolean }
export interface Lamp { id: number; pos: Vector3; lit: boolean; flame: Mesh; halo: Mesh; light: Light; z: number }

export class World {
  scene = new Scene()
  layout!: Layout
  irene!: Actor
  lamps: Lamp[] = []
  jars: { pos: Vector3 }[] = []
  fires: Light[] = []
  lights: Light[] = []                 // all light sources; the 6 nearest get real PointLights
  private pool: PointLight[] = []
  moon!: DirectionalLight
  hemi!: HemisphereLight
  gunPos = B(-430, 78, 6)               // across the moat, in the camp
  flash!: Mesh
  billboards: Object3D[] = []
  private embers!: Points
  private emberVel!: Float32Array
  private dust!: Points
  private dustVel!: Float32Array
  private dustLife = 0
  debris: { m: Mesh; v: Vector3; life: number }[] = []
  fog = new FogExp2(0x2a2848, 0.0042)

  wall = new Group()
  sky!: Mesh
  stone!: Texture
  async load() {
    const tl = new TextureLoader(), gl = new GLTFLoader()
    const read = async (name:string) => gl.parseAsync(await modelBytes(asset(name+'.glb.gz')), '')
    const image = (file:string)=>tl.loadAsync(asset(file))
    const [walls, sky, camp, city, stone] = await Promise.all([
      read('walls'), image('sky.webp'), image('camp.webp'), image('city.webp'),
      image('stone.jpg'), Actor.load(), loadProps()
    ])
    this.layout = layout
    this.stone = stone
    this.scene.add(this.wall)
    for (const t of [sky, camp, city]) t.colorSpace = SRGBColorSpace
    stone.wrapS = stone.wrapT = RepeatWrapping
    const s = this.scene; s.fog = this.fog; s.background = new Color(0x24223f)

    // ---------------- light rig: moonlight + lavender/indigo hemisphere (shadows read lavender, never grey)
    this.hemi = new HemisphereLight(0x6670b8, 0x262034, .78); s.add(this.hemi)
    this.moon = new DirectionalLight(0xb8c0ff, .9); this.moon.position.set(-120, 160, 60); s.add(this.moon)
    for (let i = 0; i < 6; i++) { const p = new PointLight(0xffb15c, 0, 14, 1.6); s.add(p); this.pool.push(p) }

    // ---------------- painted sky (wraps 360°) + painted horizon bands (camp west, city east)
    const R = 950, skyH = 2 * Math.PI * R / 4
    const skyMesh = new Mesh(new CylinderGeometry(R, R, skyH, 96, 1, true), new MeshBasicMaterial({ map: sky, side: BackSide, fog: false, depthWrite: false }))
    sky.wrapS = RepeatWrapping; sky.repeat.x = -1
    skyMesh.position.set(0, 14 - skyH * .2 + skyH / 2, -75); skyMesh.userData.noOutline = true; skyMesh.renderOrder = -10; s.add(skyMesh); this.sky=skyMesh
    const cap = new Mesh(new CircleGeometry(R, 48), new MeshBasicMaterial({ color: 0x1f2140, fog: false, side: DoubleSide, depthWrite: false }))
    cap.rotation.x = Math.PI / 2; cap.position.set(0, skyMesh.position.y + skyH / 2 - 1, -75); cap.userData.noOutline = true; cap.renderOrder = -10; s.add(cap)
    // A painted horizon band: a vertical cylinder section whose painted skyline sits just above eye level. Below it,
    // a ground ring carries the band's own (averaged) foreground colours back towards the wall, fogged near the wall,
    // so there is no seam and no stretched texels between the 3D strip and the painting.
    const band = (tex: Texture, meta: { w: number; h: number; skyline: number }, R: number, start: number, len: number, horizon: number, r0: number) => {
      const w = R * len, hAll = w * meta.h / meta.w, bottom = horizon - hAll * (1 - meta.skyline)
      const cols = 96, pos: number[] = [], uv: number[] = [], idx: number[] = []
      const rowsY = [-25, bottom, bottom + hAll], rowsV = [0.004, 0.004, 1]
      for (let j = 0; j < 3; j++) for (let i = 0; i <= cols; i++) {
        const th = start + len * i / cols
        pos.push(Math.sin(th) * R, rowsY[j], -75 + Math.cos(th) * R); uv.push(1 - i / cols, rowsV[j])
      }
      for (let j = 0; j < 2; j++) for (let i = 0; i < cols; i++) { const a0 = j * (cols + 1) + i, a1 = a0 + cols + 1; idx.push(a0, a0 + 1, a1, a0 + 1, a1 + 1, a1) }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx)
      const m = new Mesh(g, new MeshBasicMaterial({ map: tex, side: DoubleSide, transparent: true, fog: false, depthWrite: false, alphaTest: .02 }))
      m.userData.noOutline = true; m.renderOrder = -5; this.wall.add(m)
    }
    // The painted skyline is seen through the same haze as the last row of roofs.
    band(camp, bands.camp, 460, Math.PI, Math.PI, 22, 0)
    band(city, bands.city, 460, 0, Math.PI, 23, 0)
    // ---------------- walls (Blender) with tri-planar painted stone
    const wallMat = toon({ side:DoubleSide,color:0xd1d8ed, vertexColors: true, detail: stone })
    restoreSlim(walls.scene)
    walls.scene.traverse(o => {
      if ((o as Mesh).isMesh) {
        const m = o as Mesh
        if (m.name.startsWith('SconceLamp')) return
        m.material = wallMat
      }
    })
    const sconceProto = walls.scene.getObjectByName('SconceLamp') as Mesh
    sconceProto?.removeFromParent()
    this.wall.add(walls.scene)

    // ---------------- watch-lamps on the parapet (6 to light; the first two burn already as a guide? no: all dark)
    const lampMat = toon({ color: 0xc58a3c })
    const wanted = layout.sconces.slice(0, 6)
    for (const sc of wanted) {
      const pos = B(sc.x, sc.y, sc.z)
      const bowl = new Mesh(sconceProto ? sconceProto.geometry : new CylinderGeometry(.16, .1, .12, 12), lampMat); bowl.position.copy(pos); this.wall.add(bowl)
      const flame = new Mesh(new ConeGeometry(.07, .26, 8), new MeshBasicMaterial({ color: 0xffd27a, fog: false })); flame.position.copy(pos).add(new Vector3(0, .17, 0)); flame.visible = false; flame.userData.noOutline = true; this.wall.add(flame)
      const halo = glow(2.4, 0xffb45a, .0); halo.position.copy(flame.position); this.wall.add(halo); this.billboards.push(halo)
      const light: Light = { pos: pos.clone().add(new Vector3(.4, .5, 0)), color: new Color(0xffad55), intensity: 0, range: 13, flicker: 1, on: false }
      this.lights.push(light)
      this.lamps.push({ id: sc.id, pos, lit: false, flame, halo, light, z: pos.z })
    }
    for(const d of [28,78,128])for(const side of [-1,1]){
      this.lights.push({pos:B(side*1.34,d+side*2.32,14.3),color:new Color(0xffad5b),intensity:4,range:8,flicker:1,on:true})
    }
    // oil jars (refill points)
    const jarMat = toon({ color: 0xb8643a })
    for (const y of [33.5, 96.5]) {
      const p = B(2.0, y, layout.walkZ)
      const jar = new Mesh(new CylinderGeometry(.32, .22, .75, 12), jarMat); jar.position.copy(p).add(new Vector3(0, .37, 0)); this.wall.add(jar)
      const lip = new Mesh(new CylinderGeometry(.18, .26, .14, 12), jarMat); lip.position.copy(p).add(new Vector3(0, .8, 0)); this.wall.add(lip)
      this.jars.push({ pos: p })
    }
    // braziers (from layout) burn already
    for (const pr of layout.props.filter((p: Layout['props'][number]) => p.kind === 'brazier')) {
      const p = B(pr.x, pr.y, layout.walkZ + 1.25)
      const f = glow(1.8, 0xff8a3a, .9); f.position.copy(p).add(new Vector3(0, .2, 0)); this.wall.add(f); this.billboards.push(f)
      const coal = new Mesh(new ConeGeometry(.17, .42, 9), new MeshBasicMaterial({ color: 0xff7a2a, fog: false })); coal.position.copy(p).add(new Vector3(0, .05, 0)); coal.userData.noOutline = true; this.wall.add(coal)
      const L: Light = { pos: p.clone().add(new Vector3(0, .6, 0)), color: new Color(0xff8c3c), intensity: 2.2, range: 12, flicker: 2.5, on: true }
      this.lights.push(L); this.fires.push(L)
    }
    // the bombard's muzzle flash (far in the camp)
    this.flash = glow(60, 0xffd08a, 0); this.flash.position.copy(this.gunPos); this.wall.add(this.flash); this.billboards.push(this.flash)
    // embers rising from braziers, dust burst for impacts
    this.embers = this.particles(120, 0xffa24a, .18); this.emberVel = new Float32Array(120 * 3); this.wall.add(this.embers)
    this.dust = this.particles(260, 0xc8baa5, .86, false); this.dustVel = new Float32Array(260 * 3); this.dust.visible = false; this.wall.add(this.dust)

    this.irene=new Actor(0)
    s.add(this.irene)
    this.ireneLight = { pos: new Vector3(), color: new Color(0xffbc72), intensity: 1.6, range: 9, flicker: 1.5, on: true }
    this.lights.push(this.ireneLight)
    this.ireneHalo = glow(.96, 0xffc070, .72); s.add(this.ireneHalo); this.billboards.push(this.ireneHalo)
    for (const [i,[x,d]] of people[0].entries()){
      const npc=new Actor([1,5,2,1,1,2][i],i+1)
      npc.position.copy(B(x,d,12));npc.rotation.y=x>0?2.38:-2.42
      this.wall.add(npc);this.npcs.push(npc)
    }
  }
  npcs: Actor[]=[]
  ireneLight!: Light
  ireneHalo!: Mesh

  private particles(n: number, color: number, size: number, additive = true) {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3).fill(-9999), 3))
    const p = new Points(g, new PointsMaterial({ map: GLOW, color, size, transparent: true, depthWrite: false, blending: additive ? AdditiveBlending : undefined, opacity: additive ? 1 : .55, fog: true }))
    p.userData.noOutline = true; p.frustumCulled = false; return p
  }

  // Stones cross the exposed lane. Keep the near parapet readable.
  private rubbleMaterial=toon({ color: 0xb59a79 })
  fall(d:number) {
    for (let i = 0; i < 16; i++) {
      const s=.09+.28*Math.random()
      const m=new Mesh(new CylinderGeometry(s*.59,s*.83,s,5),this.rubbleMaterial)
      m.position.set(-1.38+Math.random()*2.6,17.2+1.3*Math.random(),-d-1.4+5*(Math.random()-.5))
      m.rotation.set(i,1.2*i,.8*i)
      this.wall.add(m)
      this.debris.push({m,v:new Vector3(.9+Math.random()*.65,-.35,Math.random()-.5),life:1.7+Math.random()*.6})
    }
  }

  impact(at: Vector3) {
    const pos = this.dust.geometry.attributes.position as BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i,at.x+(Math.random()-.5)*3.6,at.y+Math.random()*.52,at.z-Math.random()*4.25)
      this.dustVel.set([(Math.random()-.43)*3,.65+Math.random()*2.7,(Math.random()-.6)*3],i*3)
    }
    pos.needsUpdate=true;this.dust.visible=true;this.dustLife=1.64
    ;(this.dust.material as PointsMaterial).opacity=.32
  }

  update(dt: number, t: number, cam: Vector3, camQuat: Quaternion) {
    for(const n of this.npcs){
      n.visible=n.position.distanceTo(cam)<55
      if(!n.visible)continue
      const d=this.irene.position.z-n.position.z
      const turn=Math.atan2(n.position.x-this.irene.position.x,-d)
      n.rotation.y+=Math.atan2(Math.sin(turn-n.rotation.y),Math.cos(turn-n.rotation.y))*Math.min(1,dt*4)
      n.pose(t+n.position.z,dt,0,false,Math.abs(d)<3?.8:.17,0,.14)
    }
    for (const b of this.billboards) b.quaternion.copy(camQuat)
    // flicker + pick the nearest lights for the real PointLight pool
    for (const L of this.lights) (L as any).cur = L.on ? L.intensity * (1 + Math.sin(t * 13 * L.flicker + L.pos.x) * .06 + Math.sin(t * 7.3 + L.pos.z) * .05) : 0
    const near = (this.wall.visible?this.lights:[this.ireneLight]).filter(L => L.on).sort((a, b) => a.pos.distanceToSquared(this.irene.position) - b.pos.distanceToSquared(this.irene.position)).slice(0, this.pool.length)
    this.pool.forEach((p, i) => {
      const L = near[i]
      if (!L) { p.intensity = 0; return }
      p.position.copy(L.pos); p.color.copy(L.color); p.intensity = (L as any).cur * 2.2; p.distance = L.range
    })
    for (const l of this.lamps) if (l.lit) { const k = 1 + Math.sin(t * 17 + l.id) * .08; l.flame.scale.set(1, k, 1); (l.halo.material as MeshBasicMaterial).opacity = .85 * k }
    // embers from braziers
    const ep = this.embers.geometry.attributes.position as BufferAttribute
    for (let i = 0; i < ep.count; i++) {
      let y = ep.getY(i)
      if (y < -1000 || y > 22 || Math.random() < dt * .15) {
        const f = this.fires[i % this.fires.length]
        if (!f) continue
        ep.setXYZ(i, f.pos.x + (Math.random() - .5) * .4, f.pos.y - .3, f.pos.z + (Math.random() - .5) * .4); this.emberVel.set([(Math.random() - .5) * .4, .8 + Math.random() * 1.2, (Math.random() - .5) * .4], i * 3); continue
      }
      ep.setXYZ(i, ep.getX(i) + (this.emberVel[i * 3] + Math.sin(t * 2 + i) * .3) * dt, y + this.emberVel[i * 3 + 1] * dt, ep.getZ(i) + this.emberVel[i * 3 + 2] * dt)
    }
    ep.needsUpdate = true
    // dust + debris
    if (this.dustLife > 0) {
      this.dustLife -= dt
      const dp = this.dust.geometry.attributes.position as BufferAttribute
      for (let i = 0; i < dp.count; i++) {
        this.dustVel[i * 3 + 1] -= 2.2 * dt
        dp.setXYZ(i, dp.getX(i) + this.dustVel[i * 3] * dt, Math.max(0, dp.getY(i) + this.dustVel[i * 3 + 1] * dt), dp.getZ(i) + this.dustVel[i * 3 + 2] * dt)
        this.dustVel[i * 3] *= Math.exp(-dt*1.3); this.dustVel[i * 3 + 2] *= Math.exp(-dt*1.3)
      }
      dp.needsUpdate = true
      ;(this.dust.material as PointsMaterial).opacity = Math.min(.32, this.dustLife * .34)
      if (this.dustLife <= 0) this.dust.visible = false
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.life -= dt; d.v.y -= 18 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 4; d.m.rotation.z += dt * 3
      if(d.m.position.y < 12.08 && Math.abs(d.m.position.x)<2.12) {
        d.m.position.y=12.08;d.v.y=Math.abs(d.v.y)*.23;d.v.x*=.75;d.v.z*=.75
      }
      d.m.scale.setScalar(Math.min(1,Math.max(0,d.life*3)))
      if (d.life <= 0) { d.m.removeFromParent();d.m.geometry.dispose(); this.debris.splice(i, 1) }
    }
  }
}
