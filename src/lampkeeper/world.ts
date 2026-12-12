import { asset } from './media'
import { modelBytes } from '../core/model'
import layout from './layout.json'
import bands from './bands.json'
// World for the Lamp Keeper: Blender walls + Irene (glb), painted sky/camp/city layers, night toon lighting,
// lamps, braziers, campfires, the bombard's flash and the impact at the breach.
import {
  AdditiveBlending, AnimationAction, AnimationClip, AnimationMixer, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry,
  Color, ConeGeometry, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, FogExp2, Group, HemisphereLight, InstancedMesh,
  LoopOnce, Material, Matrix4, Mesh, MeshBasicMaterial, MeshToonMaterial, NearestFilter, Object3D, PlaneGeometry, PointLight, Points,
  PointsMaterial, Quaternion, RedFormat, RepeatWrapping, Scene, SkinnedMesh, SRGBColorSpace, Texture, TextureLoader, UnsignedByteType, Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js'

export type NpcBark = 'sold1' | 'sold2' | 'sold3'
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
  irene!: Group
  mixer!: AnimationMixer
  actions: Record<string, AnimationAction> = {}
  ireneFlame?: Object3D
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
    const [walls, irene, sky, camp, city, stone, soldier, worker] = await Promise.all([
      read('walls'), read('irene'), image('sky.webp'), image('camp.webp'), image('city.webp'),
      image('stone.jpg'), read('soldier'), read('worker')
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
      const rowsY = [-1, bottom, bottom + hAll], rowsV = [0.004, 0.004, 1]
      for (let j = 0; j < 3; j++) for (let i = 0; i <= cols; i++) {
        const th = start + len * i / cols
        pos.push(Math.sin(th) * R, rowsY[j], -75 + Math.cos(th) * R); uv.push(1 - i / cols, rowsV[j])
      }
      for (let j = 0; j < 2; j++) for (let i = 0; i < cols; i++) { const a0 = j * (cols + 1) + i, a1 = a0 + cols + 1; idx.push(a0, a0 + 1, a1, a0 + 1, a1 + 1, a1) }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx)
      const m = new Mesh(g, new MeshBasicMaterial({ map: tex, side: DoubleSide, transparent: true, fog: false, depthWrite: false, alphaTest: .02 }))
      m.userData.noOutline = true; m.renderOrder = -5; s.add(m)
      // ground ring: colours = heavily averaged bottom strip of the painting, per angle
      const img = tex.image as CanvasImageSource & { width: number; height: number }
      // alpha-weighted average of the lowest painted rows (transparent keyed pixels must not darken it)
      const cv = document.createElement('canvas'); cv.width = 24; cv.height = 16
      const cx = cv.getContext('2d')!; cx.drawImage(img, 0, img.height * (1 - meta.skyline * .0 - .3), img.width, img.height * .3, 0, 0, 24, 16)
      const raw = cx.getImageData(0, 0, 24, 16).data, px = new Float32Array(24 * 4)
      for (let i = 0; i < 24; i++) {
        let r = 0, gg = 0, b = 0, a = 0
        for (let j = 0; j < 16; j++) { const o = (j * 24 + i) * 4, w = raw[o + 3]; r += raw[o] * w; gg += raw[o + 1] * w; b += raw[o + 2] * w; a += w }
        a = Math.max(a, 1); px[i * 4] = r / a; px[i * 4 + 1] = gg / a; px[i * 4 + 2] = b / a
      }
      const gp: number[] = [], gc: number[] = [], gi: number[] = [], RC = 6
      for (let j = 0; j <= RC; j++) {
        const f = j / RC, r = r0 + (R - 2 - r0) * f, dim = .35 + .3 * f
        for (let i = 0; i <= cols; i++) {
          const th = start + len * i / cols, u = (1 - i / cols) * 23, k = Math.floor(u), q = u - k, k2 = Math.min(23, k + 1)
          gp.push(Math.sin(th) * r, -.6, -75 + Math.cos(th) * r)
          for (let c = 0; c < 3; c++) { const v = (px[k * 4 + c] * (1 - q) + px[k2 * 4 + c] * q) / 255; gc.push(Math.pow(v, 2.2) * dim) }
        }
      }
      for (let j = 0; j < RC; j++) for (let i = 0; i < cols; i++) { const a0 = j * (cols + 1) + i, a1 = a0 + cols + 1; gi.push(a0, a1, a0 + 1, a0 + 1, a1, a1 + 1) }
      const gg = new BufferGeometry(); gg.setAttribute('position', new BufferAttribute(new Float32Array(gp), 3)); gg.setAttribute('color', new BufferAttribute(new Float32Array(gc), 3)); gg.setIndex(gi)
      const gm = new Mesh(gg, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })); gm.userData.noOutline = true; s.add(gm)
    }
    // three: theta measured from +Z towards +X. West (camp) = pi..2pi, east (city) = 0..pi
    band(camp, bands.camp, 760, Math.PI * 1.03, Math.PI * .94, 17, 120)
    band(city, bands.city, 720, Math.PI * .05, Math.PI * .9, 19, 34)

    // ---------------- ground beyond the 3D strip: dark plain to the west (camp side), lower city to the east
    const plain = new Mesh(new PlaneGeometry(192, 1400), toon({ color: 0x4f4c3e })); plain.rotation.x = -Math.PI / 2
    plain.position.set(-130, -.2, -75); this.wall.add(plain)

    // ---------------- walls (Blender) with tri-planar painted stone
    const wallMat = toon({ color:0xc4d5f9, vertexColors: true, detail: stone })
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
      const coal = new Mesh(new ConeGeometry(.28, .35, 7), new MeshBasicMaterial({ color: 0xff7a2a, fog: false })); coal.position.copy(p).add(new Vector3(0, .05, 0)); coal.userData.noOutline = true; this.wall.add(coal)
      const L: Light = { pos: p.clone().add(new Vector3(0, .6, 0)), color: new Color(0xff8c3c), intensity: 2.2, range: 12, flicker: 2.5, on: true }
      this.lights.push(L); this.fires.push(L)
    }
    // camp: 3D tents + campfires between the moat and the painted band, for depth/parallax
    const tentGeo = new ConeGeometry(1, 1, 8); const tentMat = toon({ color: 0xffffff })
    const tents = new InstancedMesh(tentGeo, tentMat, 520); const M = new Matrix4(), q = new Quaternion(), sc = new Vector3()
    const tcols = [0xc9b99a, 0xb4553f, 0x8f9aa6, 0xd8cfb8, 0x9a6a4a, 0xe0d6c4]
    let n = 0
    for (let i = 0; i < 520; i++) {
      const x = -40 - Math.random() * 153, z = 115 - Math.random() * 410
      const r = 1.8 + Math.random() * 2.2; sc.set(r, r * (1 + Math.random() * .6), r)
      M.compose(new Vector3(x, sc.y / 2 - .2, z), q, sc); tents.setMatrixAt(n, M); tents.setColorAt(n, new Color(tcols[i % tcols.length])); n++
    }
    tents.count = n; this.wall.add(tents)
    const fpos: number[] = []
    for (let i = 0; i < 440; i++) fpos.push(-36 - Math.random() * 165, 1.3, 125 - Math.random() * 433)
    const fg = new BufferGeometry(); fg.setAttribute('position', new BufferAttribute(new Float32Array(fpos), 3))
    const campfires = new Points(fg, new PointsMaterial({ map: GLOW, color: 0xffa050, size: 4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))
    campfires.userData.noOutline = true; this.wall.add(campfires); this.campfires = campfires
    // the bombard's muzzle flash (far in the camp)
    this.flash = glow(60, 0xffd08a, 0); this.flash.position.copy(this.gunPos); this.wall.add(this.flash); this.billboards.push(this.flash)
    // embers rising from braziers, dust burst for impacts
    this.embers = this.particles(120, 0xffa24a, .18); this.emberVel = new Float32Array(120 * 3); this.wall.add(this.embers)
    this.dust = this.particles(260, 0xd8c8b0, 1.6, false); this.dustVel = new Float32Array(260 * 3); this.dust.visible = false; this.wall.add(this.dust)

    // ---------------- Irene
    this.irene = irene.scene as unknown as Group
    const flameMat = new MeshBasicMaterial({ color: 0xffd27a, fog: false })
    this.irene.traverse(o => {
      const m = o as Mesh
      if (!m.isMesh) return
      if ((m.material as Material).name === 'FlameMat') { m.material = flameMat; m.userData.noOutline = true; this.ireneFlame = m }
      else m.material = toon({ vertexColors: true })
      ;(m as SkinnedMesh).frustumCulled = false
    })
    s.add(this.irene)
    this.ireneHand = this.irene.getObjectByName('hand_r') ?? undefined
    this.mixer = new AnimationMixer(this.irene)
    for (const c of irene.animations as AnimationClip[]) {
      const name = c.name.replace(/_IreneRig$/, '').replace(/^IreneRig\|/, '')
      const a = this.mixer.clipAction(c); this.actions[name] = a
      if (name === 'pour') { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true }
    }
    this.ireneLight = { pos: new Vector3(), color: new Color(0xffb866), intensity: 1.6, range: 9, flicker: 1.5, on: true }
    this.lights.push(this.ireneLight)
    this.ireneHalo = glow(1.1, 0xffc070, .8); s.add(this.ireneHalo); this.billboards.push(this.ireneHalo)

    // ---------------- lit windows in the City (warm, unlit by the scene lights, fogged with distance)
    const wins = (layout as any).windows as { x: number; y: number; z: number }[] | undefined
    if (wins?.length) {
      const wm = new InstancedMesh(new PlaneGeometry(.62, .82), new MeshBasicMaterial({ color: 0xffc57a }), wins.length)
      const o = new Object3D()
      wins.forEach((w, i) => { o.position.copy(B(w.x, w.y, w.z)); o.rotation.set(0, -Math.PI / 2, 0); o.updateMatrix(); wm.setMatrixAt(i, o.matrix) })
      wm.userData.noOutline = true; this.wall.add(wm)
      for (const w of wins.filter((_, i) => i % 2 === 0)) { const h = glow(2.2, 0xffb060, .55); h.position.copy(B(w.x - .3, w.y, w.z)); this.wall.add(h); this.billboards.push(h) }
    }

    // ---------------- NPCs: defenders on the wall-walk, townsmen digging at the breach (Blender coords; facing in radians,
    // 0 = north along the wall, PI/2 = west towards the camp)
    const W = Math.PI / 2
    const spots: { kind: 'soldier' | 'worker'; x: number; y: number; z: number; face: number; anim: string; bark?: NpcBark }[] = [
      { kind: 'soldier', x: -1.55, y: 16.2, z: 12, face: W, anim: 'watch', bark: 'sold1' },
      { kind: 'soldier', x: -1.55, y: 50.6, z: 12, face: W + .3, anim: 'watch' },
      { kind: 'soldier', x: 1.3, y: 62.5, z: 12, face: W + .9, anim: 'idle', bark: 'sold2' },
      { kind: 'soldier', x: -1.55, y: 101.5, z: 12, face: W - .2, anim: 'watch', bark: 'sold3' },
      { kind: 'soldier', x: .6, y: 141, z: 12, face: Math.PI, anim: 'idle' },
      { kind: 'worker', x: 1.24, y: 67, z: 12, face: W+.18, anim: 'dig' },
      { kind: 'worker', x: -13.2, y: 61.5, z: 2, face: W + .4, anim: 'dig' },
      { kind: 'worker', x: -12.4, y: 66.2, z: 2, face: W - .2, anim: 'dig' },
      { kind: 'worker', x: -14, y: 69.6, z: 2, face: W + .9, anim: 'dig' },
      { kind: 'soldier', x: -9.5, y: 64, z: 2, face: -W + .4, anim: 'idle' },
    ]
    const src = { soldier, worker } as const
    spots.forEach((sp, i) => {
      const g = src[sp.kind]; const o = skClone(g.scene) as Group
      o.traverse(c => { const m = c as Mesh; if (m.isMesh) { m.material = toon({ vertexColors: true }); (m as SkinnedMesh).frustumCulled = false } })
      o.position.copy(B(sp.x, sp.y, sp.z)); o.rotation.y = sp.face; this.wall.add(o)
      const mixer = new AnimationMixer(o)
      const clip = (g.animations as AnimationClip[]).find(c => c.name===sp.anim || c.name.startsWith(sp.anim + '_')) ?? g.animations[0]
      const a = mixer.clipAction(clip); a.play(); a.time = (i * 1.37) % clip.duration
      this.npcs.push({ obj: o, mixer, pos: o.position.clone(), bark: sp.bark, said: false })
    })
    // a work light at the breach so the diggers read at night
    this.lights.push({ pos: B(-12.5, 65.5, 4.5), color: new Color(0xffa860), intensity: 2.2, range: 14, flicker: 1, on: true })
  }
  npcs: { obj: Group; mixer: AnimationMixer; pos: Vector3; bark?: NpcBark; said: boolean }[] = []
  campfires!: Points
  ireneLight!: Light
  ireneHand?: Object3D
  ireneHalo!: Mesh

  private particles(n: number, color: number, size: number, additive = true) {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3).fill(-9999), 3))
    const p = new Points(g, new PointsMaterial({ map: GLOW, color, size, transparent: true, depthWrite: false, blending: additive ? AdditiveBlending : undefined, opacity: additive ? 1 : .55, fog: true }))
    p.userData.noOutline = true; p.frustumCulled = false; return p
  }

  /** big impact at the breach: dust cloud + tumbling stones */
  impact(at: Vector3) {
    const pos = this.dust.geometry.attributes.position as BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, at.x + (Math.random() - .5) * 6, at.y + Math.random() * 3, at.z + (Math.random() - .5) * 10)
      this.dustVel.set([(Math.random() - .3) * 7, 3 + Math.random() * 9, (Math.random() - .5) * 7], i * 3)
    }
    pos.needsUpdate = true; this.dust.visible = true; this.dustLife = 4.5
    ;(this.dust.material as PointsMaterial).opacity = .7
    const mat = toon({ color: 0xcdbb9c })
    for (let i = 0; i < 18; i++) {
      const s = .3 + Math.random() * .7
      const m = new Mesh(new CylinderGeometry(s * .6, s * .7, s, 5), mat); m.position.copy(at).add(new Vector3((Math.random() - .5) * 4, 2 + Math.random() * 3, (Math.random() - .5) * 6))
      this.wall.add(m); this.debris.push({ m, v: new Vector3((Math.random() - .2) * 10, 6 + Math.random() * 10, (Math.random() - .5) * 10), life: 4 })
    }
  }

  update(dt: number, t: number, cam: Vector3, camQuat: Quaternion) {
    this.mixer.update(dt)
    for (const n of this.npcs) if (n.pos.distanceTo(cam) < 90) n.mixer.update(dt)
    for (const b of this.billboards) b.quaternion.copy(camQuat)
    // flicker + pick the nearest lights for the real PointLight pool
    for (const L of this.lights) (L as any).cur = L.on ? L.intensity * (1 + Math.sin(t * 13 * L.flicker + L.pos.x) * .06 + Math.sin(t * 7.3 + L.pos.z) * .05) : 0
    const near = (this.wall.visible?this.lights:[this.ireneLight]).filter(L => L.on).sort((a, b) => a.pos.distanceToSquared(cam) - b.pos.distanceToSquared(cam)).slice(0, this.pool.length)
    this.pool.forEach((p, i) => {
      const L = near[i]
      if (!L) { p.intensity = 0; return }
      p.position.copy(L.pos); p.color.copy(L.color); p.intensity = (L as any).cur * 2.2; p.distance = L.range
    })
    for (const l of this.lamps) if (l.lit) { const k = 1 + Math.sin(t * 17 + l.id) * .08; l.flame.scale.set(1, k, 1); (l.halo.material as MeshBasicMaterial).opacity = .85 * k }
    // campfire shimmer
    ;(this.campfires.material as PointsMaterial).size = 6 + Math.sin(t * 3) * .4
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
        this.dustVel[i * 3] *= .98; this.dustVel[i * 3 + 2] *= .98
      }
      dp.needsUpdate = true
      ;(this.dust.material as PointsMaterial).opacity = Math.min(.7, this.dustLife / 4.5 * .9)
      if (this.dustLife <= 0) this.dust.visible = false
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.life -= dt; d.v.y -= 18 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 4; d.m.rotation.z += dt * 3
      if (d.m.position.y < 0) { d.m.position.y = 0; d.v.multiplyScalar(.3); d.v.y = Math.abs(d.v.y) * .2 }
      if (d.life <= 0) { d.m.removeFromParent();d.m.geometry.dispose(); this.debris.splice(i, 1) }
    }
  }
}
