import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { ACTS, environmentAt } from '../story/acts'
import {
  createRenderPipeline,
  createToonMaterialSet,
  DEFAULT_QUALITY,
  PALETTE,
  type FrameContext,
  type QualityLevel,
} from './pipeline'

/**
 * Standalone visual showcase for verifying the M1' rendering pipeline across all 6 acts
 * and capturing Before/After style comparisons without touching main.ts or core/scene.ts.
 *
 * Supported query params (useful for deterministic screenshot capture):
 *   ?act=0..5          Jump to Act 1..6 midpoint (default 1 = Wind-Carved Plain)
 *   ?style=on|off      Toggle stylized pipeline (default on)
 *   ?outline=on|off    Toggle screen-space ink outlines (default on)
 *   ?weather=on|off    Toggle snow particles & wind streaks (default on)
 *   ?ui=0              Hide overlay control panel
 *   ?static=1          Freeze camera sway and advance weather 1.5s for crisp captures
 */

const params = new URLSearchParams(window.location.search)
const initialAct = Math.max(0, Math.min(ACTS.length - 1, Number(params.get('act') ?? '1') || 0))
const initialQualityParam = params.get('quality')
const initialQuality: QualityLevel =
  initialQualityParam === 'low' || initialQualityParam === 'medium' || initialQualityParam === 'high'
    ? initialQualityParam
    : DEFAULT_QUALITY
const initialStyle = params.get('style') !== 'off'
const initialOutline = params.get('outline') !== 'off'
const initialWeather = params.get('weather') !== 'off'
const hideUi = params.get('ui') === '0'
const staticMode = params.get('static') === '1'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const panel = document.querySelector<HTMLElement>('#panel')!
if (hideUi) panel.style.display = 'none'

const renderer = new WebGLRenderer({ canvas, antialias: true })
const scene = new Scene()
scene.background = new Color(0xcddce5)

const camera = new PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.08, 600)
camera.position.set(0, 1.75, 4.2)
camera.lookAt(0, 1.45, -45)
scene.add(camera)

// Baseline greybox lights (automatically suppressed by AtmosphereSystem when style=on,
// restored when style=off for accurate A/B comparison)
scene.add(new HemisphereLight(0xf3f7ff, 0x8993b3, 2.0))
const rawSun = new DirectionalLight(0xfff5eb, 1.4)
rawSun.position.set(16, 18, -28)
scene.add(rawSun)

const pipeline = createRenderPipeline(renderer, { quality: initialQuality })
pipeline.setOptions({
  styleEnabled: initialStyle,
  outlineEnabled: params.has('outline') ? initialOutline : undefined,
  weatherEnabled: initialWeather,
})

function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  pipeline.resize(window.innerWidth, window.innerHeight)
}
resize()
window.addEventListener('resize', resize)

// Dual material maps so "style=off" also shows plain untextured greybox vs Moebius toon materials
const toonMats = createToonMaterialSet()
const greyboxMats = {
  snow: new MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.92 }),
  sastrugi: new MeshStandardMaterial({ color: 0xdce0e6, roughness: 0.9 }),
  blueIce: new MeshStandardMaterial({ color: 0x5ea5be, roughness: 0.35 }),
  crevasse: new MeshStandardMaterial({ color: 0x264b68, roughness: 0.85 }),
  canvas: new MeshStandardMaterial({ color: 0xbcae91, roughness: 0.9 }),
  wood: new MeshStandardMaterial({ color: 0x7a543d, roughness: 0.85 }),
  rustAccent: new MeshStandardMaterial({ color: 0xae563e, roughness: 0.8 }),
  tentGlow: new MeshStandardMaterial({ color: 0xe59c54, emissive: 0x552a08, roughness: 0.6 }),
  watchGlow: new MeshStandardMaterial({ color: 0xd9b864, roughness: 0.4 }),
}

const swappableMeshes: Array<{ mesh: Mesh | InstancedMesh; toon: Material; grey: Material }> = []
function bindMat<T extends Mesh | InstancedMesh>(mesh: T, toon: Material, grey: Material): T {
  mesh.material = initialStyle ? toon : grey
  swappableMeshes.push({ mesh, toon, grey })
  return mesh
}

// 1. Undulating snow terrain with subtle sastrugi wave heightfield
function terrainHeight(x: number, z: number): number {
  const gentleSlope = Math.sin(z * 0.025) * 0.65 + Math.cos(x * 0.04) * 0.45
  const sastrugiWave = Math.sin(z * 0.34 + x * 0.14) * 0.24 * (1 - Math.exp(-Math.abs(x) * 0.22))
  const farHills = Math.max(0, Math.abs(x) - 24) * 0.14 * (0.7 + 0.3 * Math.sin(z * 0.06))
  // Carve crevasse depression near z = -34..-44 on right side
  const crevDist = Math.abs(z + 38 + Math.sin(x * 0.16) * 2.2)
  const crevMask = x > 1.8 && crevDist < 3.6 ? (1 - crevDist / 3.6) * 4.8 : 0
  return gentleSlope + sastrugiWave + farHills - crevMask
}

const groundGeo = new PlaneGeometry(180, 260, 120, 140)
groundGeo.rotateX(-Math.PI / 2)
const posAttr = groundGeo.attributes.position
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i)
  const z = posAttr.getZ(i) - 95
  posAttr.setZ(i, z)
  posAttr.setY(i, terrainHeight(x, z))
}
groundGeo.computeVertexNormals()
const ground = bindMat(new Mesh(groundGeo, toonMats.snow), toonMats.snow, greyboxMats.snow)
ground.receiveShadow = true
scene.add(ground)

// 2. Sculpted wind-carved sastrugi ridges (sharp faceted snow wedges for bold lavender shadows)
const ridgeGeo = new ConeGeometry(2.1, 0.95, 4)
ridgeGeo.scale(1.85, 0.68, 0.72)
const ridgeCount = 28
const ridges = bindMat(new InstancedMesh(ridgeGeo, toonMats.sastrugi, ridgeCount), toonMats.sastrugi, greyboxMats.sastrugi)
ridges.castShadow = true
ridges.receiveShadow = true
const dummyMat = new Matrix4()
const dummyQuat = new Quaternion()
const dummyPos = new Vector3()
const dummyScale = new Vector3()
const upAxis = new Vector3(0, 1, 0)

let rIdx = 0
for (let row = 0; row < 14; row++) {
  const z = -6 - row * 7.2
  for (const side of [-1, 1]) {
    if (rIdx >= ridgeCount) break
    const x = side * (4.2 + ((row * 3.7) % 9.5))
    const y = terrainHeight(x, z) + 0.14
    dummyPos.set(x, y, z)
    dummyQuat.setFromAxisAngle(upAxis, side * 0.35 + (row % 3) * 0.18)
    dummyScale.set(0.85 + (row % 4) * 0.25, 0.75 + (row % 3) * 0.3, 0.9 + (row % 2) * 0.35)
    dummyMat.compose(dummyPos, dummyQuat, dummyScale)
    ridges.setMatrixAt(rIdx++, dummyMat)
  }
}
ridges.instanceMatrix.needsUpdate = true
scene.add(ridges)

// 3. Glossy Blue Ice sheet + Crevasse walls + Snow Bridge (Act 4 signature)
const iceGeo = new BoxGeometry(16, 0.35, 11)
const iceSheet = bindMat(new Mesh(iceGeo, toonMats.blueIce), toonMats.blueIce, greyboxMats.blueIce)
iceSheet.position.set(7.5, terrainHeight(7.5, -24) + 0.02, -24)
iceSheet.rotation.y = -0.18
iceSheet.receiveShadow = true
scene.add(iceSheet)

const crevasseWallGeo = new BoxGeometry(18, 5.2, 6.4)
const crevasseWall = bindMat(new Mesh(crevasseWallGeo, toonMats.crevasse), toonMats.crevasse, greyboxMats.crevasse)
crevasseWall.position.set(10.5, terrainHeight(10.5, -38) - 0.5, -38)
scene.add(crevasseWall)

const bridgeGeo = new BoxGeometry(2.6, 0.42, 8.2)
const snowBridge = bindMat(new Mesh(bridgeGeo, toonMats.snow), toonMats.snow, greyboxMats.snow)
snowBridge.position.set(4.8, terrainHeight(4.8, -33) + 0.08, -38)
snowBridge.castShadow = true
snowBridge.receiveShadow = true
scene.add(snowBridge)

// 4. Bamboo route marker flags receding down the -Z trail
const flagGroup = new Group()
const poleGeo = new CylinderGeometry(0.045, 0.055, 2.8, 6)
const bannerGeo = new PlaneGeometry(0.95, 0.52)
const flagBanners: Mesh[] = []
for (let i = 0; i < 10; i++) {
  const z = -9 - i * 12.5
  const x = i % 2 === 0 ? 3.8 + Math.sin(i * 0.7) * 1.1 : -4.4 + Math.cos(i * 0.5) * 0.9
  const y = terrainHeight(x, z)

  const pole = bindMat(new Mesh(poleGeo, toonMats.wood), toonMats.wood, greyboxMats.wood)
  pole.position.set(x, y + 1.35, z)
  pole.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.06
  pole.castShadow = true
  flagGroup.add(pole)

  const isRust = i % 2 === 0
  const banner = bindMat(
    new Mesh(bannerGeo, isRust ? toonMats.rustAccent : toonMats.canvas),
    isRust ? toonMats.rustAccent : toonMats.canvas,
    isRust ? greyboxMats.rustAccent : greyboxMats.canvas,
  )
  banner.position.set(x + 0.46, y + 2.38, z)
  banner.castShadow = true
  flagGroup.add(banner)
  flagBanners.push(banner)
}
scene.add(flagGroup)

// 5. Left foreground: 1912 Depot Wooden Crates & Abandoned Sledge frame
const crateGeo = new BoxGeometry(1.15, 0.85, 0.9)
const cratePositions: Array<[number, number, number]> = [
  [-5.6, -13.5, 0.25],
  [-4.3, -14.1, -0.15],
  [-5.0, -13.8, 0.08],
]
cratePositions.forEach(([x, z, rot], idx) => {
  const crate = bindMat(new Mesh(crateGeo, toonMats.wood), toonMats.wood, greyboxMats.wood)
  const y = terrainHeight(x, z) + (idx === 2 ? 1.24 : 0.42)
  crate.position.set(x, y, z)
  crate.rotation.y = rot
  crate.castShadow = true
  crate.receiveShadow = true
  scene.add(crate)
})

const sledgeGroup = new Group()
const runnerGeo = new BoxGeometry(0.14, 0.16, 3.6)
for (const rx of [-0.55, 0.55]) {
  const runner = bindMat(new Mesh(runnerGeo, toonMats.wood), toonMats.wood, greyboxMats.wood)
  runner.position.set(rx, 0.14, 0)
  runner.castShadow = true
  sledgeGroup.add(runner)
}
const deckGeo = new BoxGeometry(1.32, 0.12, 3.1)
const deck = bindMat(new Mesh(deckGeo, toonMats.wood), toonMats.wood, greyboxMats.wood)
deck.position.set(0, 0.48, 0)
deck.castShadow = true
sledgeGroup.add(deck)
const packGeo = new BoxGeometry(1.05, 0.62, 1.8)
const pack = bindMat(new Mesh(packGeo, toonMats.canvas), toonMats.canvas, greyboxMats.canvas)
pack.position.set(0, 0.86, 0.15)
pack.castShadow = true
sledgeGroup.add(pack)
sledgeGroup.position.set(-4.6, terrainHeight(-4.6, -21), -21)
sledgeGroup.rotation.y = 0.42
scene.add(sledgeGroup)

// 6. Distant Pyramidal Polar Tent with Warm Glowing Lantern Core (Act 6 beacon breakthrough!)
const tentGroup = new Group()
const tentOuterGeo = new ConeGeometry(3.2, 4.1, 4)
const tentOuter = bindMat(new Mesh(tentOuterGeo, toonMats.canvas), toonMats.canvas, greyboxMats.canvas)
tentOuter.position.y = 2.0
tentOuter.rotation.y = Math.PI * 0.25
tentOuter.castShadow = true
tentGroup.add(tentOuter)

// Warm backlit lantern panel facing the approaching skier (+Z)
const tentGlowGeo = new ConeGeometry(1.55, 2.5, 4)
const tentGlow = bindMat(new Mesh(tentGlowGeo, toonMats.tentGlow), toonMats.tentGlow, greyboxMats.tentGlow)
tentGlow.position.set(0, 1.35, 0.95)
tentGlow.rotation.y = Math.PI * 0.25
tentGroup.add(tentGlow)

const tentZ = -58
const tentX = 2.6
tentGroup.position.set(tentX, terrainHeight(tentX, tentZ) - 0.15, tentZ)
scene.add(tentGroup)

// 7. Act 5 Buried Golden Pocket Watch in near foreground snow
const watchGeo = new CylinderGeometry(0.24, 0.24, 0.08, 16)
const watch = bindMat(new Mesh(watchGeo, toonMats.watchGlow), toonMats.watchGlow, greyboxMats.watchGlow)
watch.position.set(-1.35, terrainHeight(-1.35, -3.2) + 0.12, -3.2)
watch.rotation.set(0.85, 0.4, -0.3)
scene.add(watch)

// 8. Distant Low-Poly Antarctic Ice Shelf Ridges along the horizon
const mesaGeo = new ConeGeometry(26, 9, 5)
const mesaSpots: Array<[number, number, number, number]> = [
  [-68, -140, 2.2, 1.1],
  [-18, -175, 2.8, 0.9],
  [54, -155, 2.5, 1.25],
  [92, -120, 1.9, 0.95],
]
for (const [mx, mz, sx, sy] of mesaSpots) {
  const mesa = bindMat(new Mesh(mesaGeo, toonMats.snow), toonMats.snow, greyboxMats.snow)
  mesa.position.set(mx, 2.2, mz)
  mesa.scale.set(sx, sy, 1.2)
  mesa.rotation.y = mx * 0.05
  scene.add(mesa)
}

// 9. First-person wooden ski tips attached to camera (iconic Moebius framing)
const skiGroup = new Group()
const skiBodyGeo = new BoxGeometry(0.14, 0.04, 1.55)
const skiTipGeo = new ConeGeometry(0.075, 0.28, 4)
skiTipGeo.rotateX(-Math.PI / 2)
for (const sx of [-0.32, 0.32]) {
  const ski = new Group()
  const body = bindMat(new Mesh(skiBodyGeo, toonMats.wood), toonMats.wood, greyboxMats.wood)
  const tip = bindMat(new Mesh(skiTipGeo, toonMats.wood), toonMats.wood, greyboxMats.wood)
  tip.position.set(0, 0.04, -0.88)
  tip.rotation.x = 0.28
  ski.add(body, tip)
  ski.position.set(sx, -1.18, -1.55)
  ski.rotation.set(0.12, sx < 0 ? -0.05 : 0.05, 0)
  skiGroup.add(ski)
}
camera.add(skiGroup)

// Subtle distant background color fallback when style=off
const rawSkyBg = new Color(PALETTE.sky)

// Interactive controls
const actButtonsEl = document.querySelector<HTMLElement>('#actButtons')!
const qualityButtonsEl = document.querySelector<HTMLElement>('#qualityButtons')!
const toggleStyleEl = document.querySelector<HTMLInputElement>('#toggleStyle')!
const toggleOutlineEl = document.querySelector<HTMLInputElement>('#toggleOutline')!
const toggleWeatherEl = document.querySelector<HTMLInputElement>('#toggleWeather')!
const toggleMotionEl = document.querySelector<HTMLInputElement>('#toggleMotion')!
const progressSliderEl = document.querySelector<HTMLInputElement>('#progressSlider')!
const windSliderEl = document.querySelector<HTMLInputElement>('#windSlider')!
const statusTextEl = document.querySelector<HTMLElement>('#statusText')!

toggleStyleEl.checked = initialStyle
toggleOutlineEl.checked = initialOutline
toggleWeatherEl.checked = initialWeather
toggleMotionEl.checked = !staticMode

let currentProgress = (ACTS[initialAct].range[0] + ACTS[initialAct].range[1]) * 0.5
let manualWindX = (ACTS[initialAct].wind[0] + ACTS[initialAct].wind[1]) * 0.5
progressSliderEl.value = String(Math.round(currentProgress * 100))
windSliderEl.value = String(manualWindX)

const actButtons: HTMLButtonElement[] = []
ACTS.forEach((act) => {
  const btn = document.createElement('button')
  btn.textContent = `${act.index + 1}. ${act.title.zh.slice(0, 4)}`
  btn.addEventListener('click', () => {
    currentProgress = (act.range[0] + act.range[1]) * 0.5
    manualWindX = (act.wind[0] + act.wind[1]) * 0.5
    progressSliderEl.value = String(Math.round(currentProgress * 100))
    windSliderEl.value = String(manualWindX)
    syncUi()
  })
  actButtonsEl.appendChild(btn)
  actButtons.push(btn)
})

const qualityButtons: Array<{ level: QualityLevel; btn: HTMLButtonElement }> = []
;([
  ['low', '画质：低'],
  ['medium', '画质：中'],
  ['high', '画质：高'],
] as const).forEach(([level, label]) => {
  const btn = document.createElement('button')
  btn.textContent = label
  btn.addEventListener('click', () => {
    pipeline.setQuality(level)
    toggleOutlineEl.checked = pipeline.getOptions().outlineEnabled
    syncUi()
  })
  qualityButtonsEl.appendChild(btn)
  qualityButtons.push({ level, btn })
})

function syncStyleMaterials(enabled: boolean) {
  for (const entry of swappableMeshes) {
    entry.mesh.material = enabled ? entry.toon : entry.grey
  }
  if (!enabled) {
    scene.background = rawSkyBg
  }
}

function syncUi() {
  const env = environmentAt(currentProgress)
  const act = ACTS[env.actIndex]
  actButtons.forEach((b, idx) => b.classList.toggle('active', idx === env.actIndex))
  const curQ = pipeline.getQuality()
  qualityButtons.forEach(({ level, btn }) => btn.classList.toggle('active', level === curQ))
  statusTextEl.textContent = `Act ${act.index + 1} · ${act.title.zh} | 画质 ${curQ} | 白化 ${Math.round(env.whiteout * 100)}% | 横风 ${manualWindX.toFixed(1)} m/s`
}

toggleStyleEl.addEventListener('change', () => {
  const enabled = toggleStyleEl.checked
  pipeline.setStyleEnabled(enabled)
  syncStyleMaterials(enabled)
})
toggleOutlineEl.addEventListener('change', () => {
  pipeline.setOptions({ outlineEnabled: toggleOutlineEl.checked })
})
toggleWeatherEl.addEventListener('change', () => {
  pipeline.setOptions({ weatherEnabled: toggleWeatherEl.checked })
})
progressSliderEl.addEventListener('input', () => {
  currentProgress = Number(progressSliderEl.value) / 100
  const env = environmentAt(currentProgress)
  manualWindX = Number(env.windStrength.toFixed(1))
  windSliderEl.value = String(manualWindX)
  syncUi()
})
windSliderEl.addEventListener('input', () => {
  manualWindX = Number(windSliderEl.value)
  syncUi()
})

syncUi()

// Expose debug handle for automated visual inspection
;(window as unknown as Record<string, unknown>).__preview = {
  setAct(index: number) {
    const act = ACTS[Math.max(0, Math.min(ACTS.length - 1, index))]
    currentProgress = (act.range[0] + act.range[1]) * 0.5
    manualWindX = (act.wind[0] + act.wind[1]) * 0.5
    syncUi()
  },
  setStyle(enabled: boolean) {
    toggleStyleEl.checked = enabled
    pipeline.setStyleEnabled(enabled)
    syncStyleMaterials(enabled)
  },
  pipeline,
}

const windVec = new Vector3()
const frame: FrameContext = {
  dt: 1 / 60,
  progress: currentProgress,
  actIndex: initialAct,
  windVec,
  whiteout: 0,
  camera,
}

let lastTime = performance.now()
let simTime = staticMode ? 2.4 : 0

// Pre-warm weather particle advection in static mode so snow & streaks fill frame cleanly
if (staticMode) {
  const env = environmentAt(currentProgress)
  frame.progress = currentProgress
  frame.actIndex = env.actIndex
  frame.whiteout = env.whiteout
  frame.windVec.set(manualWindX, 0, manualWindX * 0.15)
  for (let i = 0; i < 60; i++) {
    frame.dt = 1 / 30
    pipeline.render(scene, frame)
  }
}

renderer.setAnimationLoop((now) => {
  const rawDt = Math.min((now - lastTime) / 1000, 0.05)
  lastTime = now
  const dt = staticMode ? 0 : rawDt
  simTime += dt

  const env = environmentAt(currentProgress)
  frame.dt = dt
  frame.progress = currentProgress
  frame.actIndex = env.actIndex
  frame.whiteout = env.whiteout
  frame.windVec.set(manualWindX, 0, manualWindX * 0.15)

  // Gentle skiing bob & flag flutter
  if (toggleMotionEl.checked && !staticMode) {
    camera.position.x = Math.sin(simTime * 0.45) * 0.85
    camera.position.y = 1.75 + Math.sin(simTime * 2.2) * 0.045
    camera.lookAt(Math.sin(simTime * 0.3) * 1.4, 1.38, -45)
  }
  flagBanners.forEach((b, i) => {
    const flutter = Math.sin(simTime * (4 + Math.abs(manualWindX)) + i) * 0.16
    b.rotation.y = (manualWindX >= 0 ? 0.18 : Math.PI - 0.18) + flutter
  })

  pipeline.render(scene, frame)
})
