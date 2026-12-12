import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Mesh,
  NormalBlending,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  type Object3D,
  type WebGLRenderer,
} from 'three'
import { PALETTE } from './palette'
import type { FrameContext } from './pipeline'

const MAX_SPRAY_PARTICLES = 420

// Particle variants:
// 0 = medium hard-edged 2-tone snow chip
// 1 = tiny crisp 1-3px powder speck dot
// 2 = larger hard-edged 2-tone snow clump with thin #3A3550 ink outline
// 3 = short crisp tapered comic splash streak (landing / hard carve)

const SPRAY_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aLifeRatio;
  attribute float aSeed;
  attribute float aVariant;

  uniform float uViewportHeight;
  uniform float uPixelRatio;

  varying float vLifeRatio;
  varying float vSeed;
  varying float vVariant;
  varying float vPointSize;

  void main() {
    if (aLifeRatio < 0.0 || aLifeRatio >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vLifeRatio = 1.0;
      vSeed = 0.0;
      vVariant = 0.0;
      vPointSize = 0.0;
      return;
    }

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depth = max(0.75, -mvPos.z);

    // Classic cel-animated size envelope: crisp pop-in, shrink sharply to 0 at end of life (no blurry alpha fade)
    float popIn = smoothstep(0.0, 0.07, aLifeRatio);
    float shrinkOut = 1.0 - smoothstep(0.62, 1.0, aLifeRatio);
    float env = popIn * shrinkOut;

    float ptSize;
    if (aVariant > 0.5 && aVariant < 1.5) {
      // Variant 1: razor-crisp 1.8-3.8px fine powder specks trailing the ski tips (Concept 02)
      ptSize = clamp((1.8 + aSize * 3.8) * uPixelRatio * env, 1.5 * uPixelRatio, 4.0 * uPixelRatio);
    } else if (aVariant > 2.5) {
      // Variant 3: short crisp radiating comic splash dash line
      ptSize = clamp(aSize * env * (uViewportHeight * 0.22) / depth, 5.0 * uPixelRatio, 26.0 * uPixelRatio);
    } else if (aVariant > 1.5) {
      // Variant 2: larger hard-edged inked snow clump
      ptSize = clamp(aSize * env * (uViewportHeight * 0.145) / depth, 4.5 * uPixelRatio, 18.0 * uPixelRatio);
    } else {
      // Variant 0: medium hard-edged 2-tone snow chip
      ptSize = clamp(aSize * env * (uViewportHeight * 0.105) / depth, 3.0 * uPixelRatio, 11.5 * uPixelRatio);
    }

    gl_PointSize = env > 0.04 ? ptSize : 0.0;
    vLifeRatio = aLifeRatio;
    vSeed = aSeed;
    vVariant = aVariant;
    vPointSize = ptSize;
  }
`

const SPRAY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSnowLight;
  uniform vec3 uSnowShadow;
  uniform vec3 uInkColor;
  uniform float uDaylight;

  varying float vLifeRatio;
  varying float vSeed;
  varying float vVariant;
  varying float vPointSize;

  // Hard-edged irregular 5-sided angular snow-chip polygon distance (no circular Gaussian puffs)
  float chipPolygonDist(vec2 p, float seed) {
    float d = -1.0;
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float ang = fi * 1.256637 + seed * 6.28318 + sin(fi * 2.7 + seed * 13.0) * 0.18;
      vec2 n = vec2(cos(ang), sin(ang));
      float r = 0.74 + 0.16 * fract(sin(fi * 37.1 + seed * 91.7) * 43758.5);
      d = max(d, dot(p, n) / r);
    }
    return d;
  }

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;

    // Slight dusk dimming so chips harmonize with Act 5-6 twilight without glowing
    vec3 litCol = mix(uSnowLight * 0.62, uSnowLight, uDaylight);
    vec3 shdCol = mix(uSnowShadow * 0.56, uSnowShadow, uDaylight);

    // Variant 1: crisp 1-3px solid fine powder speck dot (Concept 02 trailing ski tips)
    if (vVariant > 0.5 && vVariant < 1.5) {
      float r = length(p);
      if (r > 0.88) discard;
      // Mix sunlit snow specks with cool lavender/ink flecks so specks read clearly over bright snow
      vec3 speckCol = vSeed > 0.78 ? uInkColor : (vSeed > 0.44 ? litCol : shdCol);
      gl_FragColor = vec4(speckCol, 1.0);
      #include <colorspace_fragment>
      return;
    }

    // Variant 3: crisp tapered comic splash dash line (radiating outward on landing / hard carve)
    if (vVariant > 2.5) {
      float ang = vSeed * 6.2831853;
      float ca = cos(ang);
      float sa = sin(ang);
      vec2 rp = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
      float halfThick = mix(0.14, 0.03, abs(rp.x));
      if (abs(rp.x) > 0.88 || abs(rp.y) > halfThick) discard;
      // Sharp two-tone comic slash: dark ink spine with crisp sunlit highlight edge
      vec3 dashCol = rp.y < 0.0 ? uInkColor : litCol;
      gl_FragColor = vec4(dashCol, 1.0);
      #include <colorspace_fragment>
      return;
    }

    // Variants 0 & 2: hard-edged 2-tone flat-shaded angular snow chips & inked clumps (alpha = 1.0 solid!)
    float poly = chipPolygonDist(p, vSeed);
    if (poly > 0.92) discard;

    // Hard 2-tone cel split: crisp sunlit #F4F1EC top-right face / #B9B4D6 lavender shadow face
    float lightAxis = dot(p, vec2(0.45, -0.89)) + (vSeed - 0.5) * 0.25;
    vec3 col = lightAxis > 0.05 ? litCol : shdCol;

    // Thin crisp #3A3550 ink border on larger snow clumps (variant 2 or large foreground chips)
    float wantInk = step(1.5, vVariant) + (1.0 - step(1.5, vVariant)) * step(8.5, vPointSize);
    float rimWidth = clamp(2.1 / max(vPointSize, 4.0), 0.14, 0.28);
    if (wantInk > 0.5 && poly > (0.92 - rimWidth)) {
      col = uInkColor;
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

/**
 * Shared GLSL snippet for crisp, tapered, solid French-comic radial wind / speed lines.
 * Zero blur or glow: clean ink & frost pen strokes framing the outer screen periphery.
 */
export const SPEED_LINES_GLSL = /* glsl */ `
  vec4 evalComicSpeedLines(vec2 uv, float intensity, float time, float aspect, vec3 frostCol, vec3 inkCol) {
    if (intensity <= 0.005) return vec4(0.0);

    vec2 center = vec2(0.5, 0.54);
    vec2 rel = uv - center;
    vec2 normRel = vec2(rel.x, rel.y * 1.06);
    float radius = length(normRel);
    float angle = atan(rel.y * aspect, rel.x);

    float outerMask = smoothstep(0.40, 0.72, radius);
    if (outerMask <= 0.001) return vec4(0.0);

    float sectorCount = 62.0;
    float sectorF = (angle / 6.2831853 + 0.5) * sectorCount;
    float sectorIdx = floor(sectorF);
    float sectorFrac = abs(fract(sectorF) - 0.5) * 2.0;

    float h1 = fract(sin(sectorIdx * 127.1 + 31.7) * 43758.5453);
    float h2 = fract(sin(sectorIdx * 269.5 + 183.3) * 43758.5453);
    float h3 = fract(sin(sectorIdx * 419.2 + 91.1) * 43758.5453);

    // Hard-edged outward comic dash cadence along each radial spoke
    float speedPhase = fract(radius * (2.8 + h2 * 1.6) - time * (2.4 + h1 * 1.4) + h3);
    float dash = step(0.18, speedPhase) * (1.0 - step(0.84, speedPhase));

    // Per-spoke inward reach so strokes stagger organically
    float innerTip = 0.44 + h1 * 0.16 - intensity * 0.09;
    if (radius < innerTip) return vec4(0.0);
    float taper = clamp((radius - innerTip) / (0.76 - innerTip), 0.0, 1.0);

    // Razor-sharp tapered pen stroke (tight anti-aliased edge, no soft blur!)
    float halfWidth = mix(0.012, 0.095, taper * taper) * (0.72 + h2 * 0.48);
    float aa = max(fwidth(sectorFrac), 0.015);
    float stroke = 1.0 - smoothstep(halfWidth - aa * 0.5, halfWidth + aa * 0.5, sectorFrac);

    // Crisp ligne-claire ink strokes (#3A3550) paired with crisp frost accents (#FAF8F4)
    float isInk = step(0.46, h3);
    float mask = stroke * (0.45 + dash * 0.55) * smoothstep(0.0, 0.25, taper) * intensity;
    vec3 col = mix(frostCol, inkCol, isInk);
    float alpha = mask * mix(0.58, 0.46, isInk);
    return vec4(col, clamp(alpha, 0.0, 0.72));
  }
`

const DIRECT_SPEED_LINES_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const DIRECT_SPEED_LINES_FRAGMENT = /* glsl */ `
  uniform float uSpeedLines;
  uniform float uTime;
  uniform float uAspect;
  uniform vec3 uFrostColor;
  uniform vec3 uInkColor;

  varying vec2 vUv;

  ${SPEED_LINES_GLSL}

  void main() {
    vec4 sl = evalComicSpeedLines(vUv, uSpeedLines, uTime, uAspect, uFrostColor, uInkColor);
    if (sl.a < 0.01) discard;
    gl_FragColor = sl;
    #include <colorspace_fragment>
  }
`

export interface SkiEffectsState {
  speed: number
  lateralVel: number
  braking: boolean
  airborne: boolean
  speedLineIntensity: number
  motionComfort: boolean
}

export class SkiEffectsSystem {
  private attachedScene: Scene | null = null
  private readonly sprayPoints: Points
  private readonly sprayGeometry: BufferGeometry
  private readonly sprayMaterial: ShaderMaterial

  private readonly positions = new Float32Array(MAX_SPRAY_PARTICLES * 3)
  private readonly velocities = new Float32Array(MAX_SPRAY_PARTICLES * 3)
  private readonly ages = new Float32Array(MAX_SPRAY_PARTICLES)
  private readonly lifes = new Float32Array(MAX_SPRAY_PARTICLES)
  private readonly sizes = new Float32Array(MAX_SPRAY_PARTICLES)
  private readonly lifeRatios = new Float32Array(MAX_SPRAY_PARTICLES)
  private readonly seeds = new Float32Array(MAX_SPRAY_PARTICLES)
  private readonly variants = new Float32Array(MAX_SPRAY_PARTICLES)
  private readonly posAttr: BufferAttribute
  private readonly sizeAttr: BufferAttribute
  private readonly lifeRatioAttr: BufferAttribute
  private readonly seedAttr: BufferAttribute
  private readonly variantAttr: BufferAttribute

  private cursor = 0
  private activePoolLimit = MAX_SPRAY_PARTICLES
  private qualityScale = 1
  private emitCarry = 0

  private readonly directOverlayScene: Scene
  private readonly directOverlayCamera: OrthographicCamera
  private readonly directOverlayMaterial: ShaderMaterial
  private readonly directOverlayQuad: Mesh

  private hasPrevCam = false
  private readonly prevCamPos = new Vector3()
  private readonly tmpVel = new Vector3()
  private readonly tmpForward = new Vector3()
  private readonly tmpRight = new Vector3()
  private readonly tmpUp = new Vector3()
  private readonly tmpSpawn = new Vector3()
  private smoothedSpeed = 0
  private prevSmoothedSpeed = 0
  private smoothedLateral = 0
  private inferredPeakRise = 0
  private inferredAirborne = false
  private brakeInferTimer = 0

  private baseFov: number | null = null
  private lastAppliedFov: number | null = null
  private fovOffset = 0
  private nearMissPulse = 0
  private landDipPulse = 0
  private elapsed = 0

  // Event consumers only (no duplicate keyboard listener in render; reads FrameContext or kinematic fallback)
  private airborneFromEvent = false
  private lastLandEventTime = -10
  private lastTakeoffEventTime = -10
  private pendingLandingBurst: { speed: number; ramp: boolean } | null = null
  private pendingTakeoffBurst: { speed: number; ramp: boolean } | null = null
  private pendingImpactBurst: 'lightHit' | 'heavyHit' | null = null
  private domMotionCheckbox: HTMLInputElement | null = null
  private domMotionEnabled = true
  private listenersBound = false

  private readonly state: SkiEffectsState = {
    speed: 0,
    lateralVel: 0,
    braking: false,
    airborne: false,
    speedLineIntensity: 0,
    motionComfort: true,
  }

  constructor() {
    this.ages.fill(10)
    this.lifes.fill(1)
    this.lifeRatios.fill(-1)

    this.sprayGeometry = new BufferGeometry()
    this.posAttr = new BufferAttribute(this.positions, 3)
    this.posAttr.setUsage(DynamicDrawUsage)
    this.sizeAttr = new BufferAttribute(this.sizes, 1)
    this.sizeAttr.setUsage(DynamicDrawUsage)
    this.lifeRatioAttr = new BufferAttribute(this.lifeRatios, 1)
    this.lifeRatioAttr.setUsage(DynamicDrawUsage)
    this.seedAttr = new BufferAttribute(this.seeds, 1)
    this.seedAttr.setUsage(DynamicDrawUsage)
    this.variantAttr = new BufferAttribute(this.variants, 1)
    this.variantAttr.setUsage(DynamicDrawUsage)

    this.sprayGeometry.setAttribute('position', this.posAttr)
    this.sprayGeometry.setAttribute('aSize', this.sizeAttr)
    this.sprayGeometry.setAttribute('aLifeRatio', this.lifeRatioAttr)
    this.sprayGeometry.setAttribute('aSeed', this.seedAttr)
    this.sprayGeometry.setAttribute('aVariant', this.variantAttr)

    this.sprayMaterial = new ShaderMaterial({
      vertexShader: SPRAY_VERTEX_SHADER,
      fragmentShader: SPRAY_FRAGMENT_SHADER,
      transparent: false,
      depthWrite: true,
      depthTest: true,
      uniforms: {
        uViewportHeight: { value: 720 },
        uPixelRatio: { value: 1 },
        uSnowLight: { value: new Color(PALETTE.snowLit) },
        uSnowShadow: { value: new Color(PALETTE.snowShadow) },
        uInkColor: { value: new Color(PALETTE.ink) },
        uDaylight: { value: 1 },
      },
    })

    this.sprayPoints = new Points(this.sprayGeometry, this.sprayMaterial)
    this.sprayPoints.name = 'lfm-ski-spray'
    this.sprayPoints.frustumCulled = false
    this.sprayPoints.renderOrder = 3
    this.sprayPoints.userData.noOutline = true

    this.directOverlayScene = new Scene()
    this.directOverlayCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const triGeo = new BufferGeometry()
    triGeo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    triGeo.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2))
    this.directOverlayMaterial = new ShaderMaterial({
      vertexShader: DIRECT_SPEED_LINES_VERTEX,
      fragmentShader: DIRECT_SPEED_LINES_FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        uSpeedLines: { value: 0 },
        uTime: { value: 0 },
        uAspect: { value: 16 / 9 },
        uFrostColor: { value: new Color('#FAF8F4') },
        uInkColor: { value: new Color(PALETTE.ink) },
      },
    })
    this.directOverlayQuad = new Mesh(triGeo, this.directOverlayMaterial)
    this.directOverlayQuad.frustumCulled = false
    this.directOverlayScene.add(this.directOverlayQuad)

    this.bindEvents()
  }

  private readonly onTakeoff = (e: Event): void => {
    const detail = (e as CustomEvent<{ speed?: number; ramp?: boolean }>).detail
    this.airborneFromEvent = true
    this.lastTakeoffEventTime = this.elapsed
    this.pendingTakeoffBurst = {
      speed: typeof detail?.speed === 'number' ? detail.speed : this.smoothedSpeed,
      ramp: Boolean(detail?.ramp),
    }
  }

  private readonly onLand = (e: Event): void => {
    const detail = (e as CustomEvent<{ speed?: number; ramp?: boolean }>).detail
    this.airborneFromEvent = false
    this.inferredAirborne = false
    this.inferredPeakRise = 0
    this.lastLandEventTime = this.elapsed
    this.landDipPulse = Math.max(this.landDipPulse, detail?.ramp ? 1.0 : 0.7)
    this.pendingLandingBurst = {
      speed: typeof detail?.speed === 'number' ? detail.speed : this.smoothedSpeed,
      ramp: Boolean(detail?.ramp),
    }
  }

  private readonly onNearMiss = (): void => {
    this.nearMissPulse = 1.0
  }

  private readonly onImpact = (e: Event): void => {
    const detail = (e as CustomEvent<string>).detail
    if (detail === 'iceFall') this.pendingImpactBurst = 'heavyHit'
    if (detail === 'lightHit' || detail === 'heavyHit') {
      this.pendingImpactBurst = detail
    }
  }

  private readonly onMotionChange = (): void => {
    if (this.domMotionCheckbox) {
      this.domMotionEnabled = this.domMotionCheckbox.checked
    }
  }

  private bindEvents(): void {
    if (this.listenersBound || typeof window === 'undefined') return
    this.listenersBound = true
    window.addEventListener('ski:takeoff', this.onTakeoff)
    window.addEventListener('ski:land', this.onLand)
    window.addEventListener('ski:near-miss', this.onNearMiss)
    window.addEventListener('ski:impact', this.onImpact)

    if (typeof document !== 'undefined') {
      const el = document.querySelector<HTMLInputElement>('#motion')
      if (el) {
        this.domMotionCheckbox = el
        this.domMotionEnabled = el.checked
        el.addEventListener('change', this.onMotionChange)
      }
    }
  }

  attach(scene: Scene): void {
    if (this.attachedScene === scene) return
    this.detach()
    scene.add(this.sprayPoints)
    this.attachedScene = scene
  }

  detach(): void {
    if (!this.attachedScene) return
    this.attachedScene.remove(this.sprayPoints)
    this.attachedScene = null
  }

  setVisible(visible: boolean): void {
    this.sprayPoints.visible = visible
  }

  setQualityScale(scale: number): void {
    this.qualityScale = Math.max(0.35, Math.min(1, scale))
    this.activePoolLimit = Math.max(140, Math.round(MAX_SPRAY_PARTICLES * this.qualityScale))
  }

  private readMotionComfort(explicit?: boolean): boolean {
    if (explicit !== undefined) return explicit
    if (!this.domMotionCheckbox && typeof document !== 'undefined') {
      const el = document.querySelector<HTMLInputElement>('#motion')
      if (el) {
        this.domMotionCheckbox = el
        this.domMotionEnabled = el.checked
        el.addEventListener('change', this.onMotionChange)
      }
    }
    return this.domMotionCheckbox ? this.domMotionCheckbox.checked : this.domMotionEnabled
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    life: number,
    variant: number,
    seed = Math.random(),
  ): void {
    const idx = this.cursor
    this.cursor = (this.cursor + 1) % this.activePoolLimit
    const i3 = idx * 3

    this.positions[i3] = x
    this.positions[i3 + 1] = y
    this.positions[i3 + 2] = z

    this.velocities[i3] = vx
    this.velocities[i3 + 1] = vy
    this.velocities[i3 + 2] = vz

    this.ages[idx] = 0
    this.lifes[idx] = life
    this.lifeRatios[idx] = 0
    this.sizes[idx] = size
    this.seeds[idx] = seed
    this.variants[idx] = variant
  }

  private emitLocal(
    origin: Object3D,
    lx: number,
    ly: number,
    lz: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    life: number,
    variant: number,
    seed = Math.random(),
  ): void {
    this.tmpSpawn.set(lx, ly, lz).applyMatrix4(origin.matrixWorld)
    this.spawnParticle(this.tmpSpawn.x, this.tmpSpawn.y, this.tmpSpawn.z, vx, vy, vz, size, life, variant, seed)
  }

  /**
   * Crisp comic landing ring: hard-edged 2-tone inked snow clumps + fine 1-3px specks
   * + short radiating splash dash lines (zero soft clouds).
   */
  private triggerLandingBurst(origin: Object3D, speed: number, ramp: boolean, windX: number): void {
    const count = Math.round((ramp ? 88 : 56) * (0.6 + 0.4 * this.qualityScale))
    const speedFactor = Math.max(0.7, Math.min(1.35, speed / 14))
    const baseVz = -speed * 0.65

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1
      const mod = i % 7
      // Mix: ~43% crisp 1-3px specks, ~29% inked snow clumps, ~14% medium chips, ~14% radiating comic splash dashes
      const variant = mod < 3 ? 1 : mod < 5 ? 2 : mod === 5 ? 0 : 3
      const spread = 0.28 + Math.random() * (ramp ? 0.85 : 0.62)
      const lx = side * spread + (Math.random() - 0.5) * 0.14
      const ly = -1.24 + Math.random() * 0.14
      const lz = -1.75 - Math.random() * (ramp ? 1.45 : 1.0)

      const outVel = side * (2.0 + Math.random() * (ramp ? 3.8 : 2.7)) * speedFactor + windX * 0.2
      const upVel = (1.5 + Math.random() * (ramp ? 2.6 : 1.9)) * speedFactor * (variant === 1 ? 1.25 : 1.0)
      const fwdVel = baseVz + (Math.random() - 0.35) * 2.2

      // Orient variant 3 splash dashes outward from ski center
      const splashAngle = side > 0 ? 0.08 + Math.random() * 0.14 : 0.36 + Math.random() * 0.14
      const seed = variant === 3 ? splashAngle : Math.random()
      const size =
        variant === 1
          ? 0.25 + Math.random() * 0.55
          : variant === 3
            ? 0.30 + Math.random() * 0.24
            : variant === 2
              ? 0.26 + Math.random() * 0.22
              : 0.20 + Math.random() * 0.16
      const life = variant === 3 ? 0.16 + Math.random() * 0.14 : 0.26 + Math.random() * (ramp ? 0.34 : 0.22)

      this.emitLocal(origin, lx, ly, lz, outVel, upVel, fwdVel, size, life, variant, seed)
    }
  }

  private triggerTakeoffBurst(origin: Object3D, speed: number, ramp: boolean, windX: number): void {
    const count = Math.round((ramp ? 26 : 14) * (0.65 + 0.35 * this.qualityScale))
    const baseVz = -speed * 0.58

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1
      const variant = i % 3 === 0 ? 0 : 1
      const lx = side * (0.26 + Math.random() * 0.28)
      const ly = -1.24 + Math.random() * 0.1
      const lz = -1.8 - Math.random() * 0.65
      const vx = side * (1.2 + Math.random() * 1.8) + windX * 0.18
      const vy = 1.0 + Math.random() * 1.6
      const vz = baseVz + Math.random() * 1.5
      this.emitLocal(
        origin,
        lx,
        ly,
        lz,
        vx,
        vy,
        vz,
        variant === 1 ? 0.2 + Math.random() * 0.5 : 0.18 + Math.random() * 0.16,
        0.22 + Math.random() * 0.18,
        variant,
      )
    }
  }

  private triggerImpactBurst(origin: Object3D, severity: 'lightHit' | 'heavyHit', windX: number): void {
    const heavy = severity === 'heavyHit'
    const count = Math.round((heavy ? 54 : 30) * (0.6 + 0.4 * this.qualityScale))
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1
      const mod = i % 5
      const variant = mod < 2 ? 1 : mod < 4 ? 2 : 3
      const lx = (Math.random() - 0.5) * (heavy ? 1.5 : 1.0)
      const ly = -1.16 + Math.random() * 0.32
      const lz = -1.65 - Math.random() * 1.15
      const vx = side * (1.6 + Math.random() * 3.0) + windX * 0.22
      const vy = 1.4 + Math.random() * (heavy ? 2.8 : 1.9)
      const vz = -2.0 + (Math.random() - 0.5) * 2.8
      const seed = variant === 3 ? (side > 0 ? 0.1 : 0.4) + Math.random() * 0.1 : Math.random()
      this.emitLocal(
        origin,
        lx,
        ly,
        lz,
        vx,
        vy,
        vz,
        variant === 1 ? 0.3 + Math.random() * 0.5 : 0.26 + Math.random() * 0.22,
        0.24 + Math.random() * 0.32,
        variant,
        seed,
      )
    }
  }

  update(
    frame: FrameContext,
    viewportHeight: number,
    pixelRatio: number,
    daylightFactor: number,
    effectsEnabled: boolean,
  ): SkiEffectsState {
    const dt = Math.min(Math.max(frame.dt || 0, 0), 0.05)
    const camera = frame.camera
    const motionComfort = this.readMotionComfort(frame.motionComfort)

    this.sprayMaterial.uniforms.uViewportHeight.value = Math.max(240, viewportHeight)
    this.sprayMaterial.uniforms.uPixelRatio.value = Math.max(1, Math.min(2, pixelRatio || 1))
    this.sprayMaterial.uniforms.uDaylight.value = Math.max(0.25, Math.min(1, daylightFactor))

    if (this.baseFov === null || this.lastAppliedFov === null || Math.abs(camera.fov - this.lastAppliedFov) > 0.05) {
      this.baseFov = camera.fov
      this.lastAppliedFov = camera.fov
      this.fovOffset = 0
    }

    camera.updateMatrixWorld()

    let rawSpeed = frame.speed
    let rawLateral = frame.lateralVel
    let rawAltitude = frame.altitude
    let jumpedTeleport = false

    if (dt > 0.0005 && this.hasPrevCam) {
      this.tmpVel.subVectors(camera.position, this.prevCamPos)
      const frameDist = this.tmpVel.length()
      if (frameDist > 4.5) {
        jumpedTeleport = true
        this.smoothedSpeed = 0
        this.smoothedLateral = 0
        this.inferredAirborne = false
        this.inferredPeakRise = 0
        this.airborneFromEvent = false
      } else {
        this.tmpVel.divideScalar(dt)
        if (rawSpeed === undefined) {
          rawSpeed = Math.max(0, Math.min(28, -this.tmpVel.z))
        }
        if (rawLateral === undefined) {
          camera.getWorldDirection(this.tmpForward)
          this.tmpUp.set(0, 1, 0)
          this.tmpRight.crossVectors(this.tmpForward, this.tmpUp)
          const rLen = this.tmpRight.length()
          if (rLen > 0.01) {
            this.tmpRight.divideScalar(rLen)
            rawLateral = this.tmpVel.x * this.tmpRight.x + this.tmpVel.z * this.tmpRight.z
          } else {
            rawLateral = this.tmpVel.x
          }
        }
        if (rawAltitude === undefined && !this.airborneFromEvent && this.elapsed - this.lastTakeoffEventTime > 1.2) {
          const vy = this.tmpVel.y
          if (vy > 2.2) {
            this.inferredAirborne = true
            this.inferredPeakRise = Math.max(this.inferredPeakRise, vy)
          } else if (this.inferredAirborne) {
            if (vy < -1.4) {
              this.inferredPeakRise = Math.max(this.inferredPeakRise, -vy)
            } else if (Math.abs(vy) < 0.75 && this.inferredPeakRise > 2.2) {
              this.inferredAirborne = false
              this.inferredPeakRise = 0
              if (this.elapsed - this.lastLandEventTime > 0.35 && this.smoothedSpeed > 3) {
                this.landDipPulse = Math.max(this.landDipPulse, 0.7)
                this.pendingLandingBurst = { speed: this.smoothedSpeed, ramp: false }
              }
            }
          }
        }
      }
    }

    this.prevCamPos.copy(camera.position)
    this.hasPrevCam = true

    if (dt > 0 && !jumpedTeleport) {
      this.elapsed += dt
      const smoothRate = 1 - Math.exp(-dt * 12)
      this.prevSmoothedSpeed = this.smoothedSpeed
      this.smoothedSpeed += ((rawSpeed ?? 0) - this.smoothedSpeed) * smoothRate
      this.smoothedLateral += ((rawLateral ?? 0) - this.smoothedLateral) * smoothRate

      const decel = (this.smoothedSpeed - this.prevSmoothedSpeed) / Math.max(dt, 0.004)
      if (decel < -4.6 && this.smoothedSpeed > 3.5) {
        this.brakeInferTimer = 0.16
      } else {
        this.brakeInferTimer = Math.max(0, this.brakeInferTimer - dt)
      }

      this.nearMissPulse = Math.max(0, this.nearMissPulse - dt * 1.9)
      this.landDipPulse = Math.max(0, this.landDipPulse - dt * 4.2)
    }

    const airborne =
      rawAltitude !== undefined ? rawAltitude > 0.12 : this.airborneFromEvent || this.inferredAirborne
    const braking =
      frame.braking !== undefined
        ? frame.braking
        : this.brakeInferTimer > 0 && this.smoothedSpeed > 2.5 && !airborne

    // Dynamic high-speed FOV widening (respects #fov slider base & #motion toggle)
    if (effectsEnabled && dt > 0) {
      const speedNorm = Math.max(0, Math.min(1, (this.smoothedSpeed - 10.5) / 10.5))
      const smoothSpeed = speedNorm * speedNorm * (3 - 2 * speedNorm)
      const targetOffset = motionComfort
        ? smoothSpeed * 7.5 + this.nearMissPulse * 2.4 - this.landDipPulse * 1.1
        : 0

      this.fovOffset += (targetOffset - this.fovOffset) * (1 - Math.exp(-dt * 5.2))
      const nextFov = Math.max(55, Math.min(105, this.baseFov + this.fovOffset))
      if (Math.abs(nextFov - camera.fov) > 0.015) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
      this.lastAppliedFov = camera.fov
    } else if (!effectsEnabled && this.baseFov !== null && Math.abs(camera.fov - this.baseFov) > 0.02) {
      camera.fov = this.baseFov
      camera.updateProjectionMatrix()
      this.lastAppliedFov = camera.fov
      this.fovOffset = 0
    }

    // Crisp comic speed-line intensity
    const lineSpeedNorm = Math.max(0, Math.min(1, (this.smoothedSpeed - 11.8) / 9.2))
    const lineCurve = lineSpeedNorm * lineSpeedNorm * (3 - 2 * lineSpeedNorm)
    const speedLineIntensity =
      effectsEnabled && motionComfort && (this.smoothedSpeed > 11.2 || this.nearMissPulse > 0.02)
        ? Math.min(1, lineCurve * 0.84 + this.nearMissPulse * 0.45)
        : 0

    // Hard-edged snow chips & crisp 1-3px powder speck emission
    if (dt > 0 && effectsEnabled) {
      const origin = frame.sprayOrigin ?? camera
      const windX = frame.windVec.x
      const windZ = frame.windVec.z

      if (this.pendingTakeoffBurst) {
        this.triggerTakeoffBurst(origin, this.pendingTakeoffBurst.speed, this.pendingTakeoffBurst.ramp, windX)
        this.pendingTakeoffBurst = null
      }
      if (this.pendingLandingBurst) {
        this.triggerLandingBurst(origin, this.pendingLandingBurst.speed, this.pendingLandingBurst.ramp, windX)
        this.pendingLandingBurst = null
      }
      if (this.pendingImpactBurst) {
        this.triggerImpactBurst(origin, this.pendingImpactBurst, windX)
        this.pendingImpactBurst = null
      }

      if (!airborne && this.smoothedSpeed > 3.2) {
        const speedNorm = Math.min(1.4, this.smoothedSpeed / 14)
        const absLat = Math.abs(this.smoothedLateral)
        const carveNorm = Math.max(0, Math.min(1, (absLat - 0.9) / 4.8))
        const isPowder = frame.surface === 'powder'
        const isIce = frame.surface === 'ice'

        // High count of crisp tiny 1-3px specks trailing ski tips + punchy hard-edged inked snow chips on carve & brake
        let rate = (72 + speedNorm * 82) * (isPowder ? 1.4 : isIce ? 0.78 : 1.0)
        rate += carveNorm * 220
        if (braking) rate += 230
        rate *= 0.52 + 0.48 * this.qualityScale

        this.emitCarry += rate * dt
        const count = Math.min(38, Math.floor(this.emitCarry))
        this.emitCarry -= count

        // Carving pushes snow opposite to steering direction (carving right -> heavy spray left)
        const carveSpraySide = this.smoothedLateral >= 0 ? -1 : 1
        const baseVz = -this.smoothedSpeed * (braking ? 0.74 : 0.66)

        for (let i = 0; i < count; i++) {
          let side: number
          if (carveNorm > 0.15 && !braking) {
            side = Math.random() < 0.5 + carveNorm * 0.44 ? carveSpraySide : -carveSpraySide
          } else {
            side = Math.random() < 0.5 ? -1 : 1
          }

          const isHeavyCarveSide = carveNorm > 0.15 && side === carveSpraySide
          const r = Math.random()
          // Majority crisp 1-3px specks (like Concept 02 trailing ski tips), plus hard-edged inked snow chips on carve/brake
          let variant: number
          if (braking || isHeavyCarveSide) {
            variant = r < 0.48 ? 1 : r < 0.70 ? 0 : r < 0.90 ? 2 : 3
          } else {
            variant = r < 0.72 ? 1 : r < 0.90 ? 0 : 2
          }

          // Spawn cleanly alongside the upturned ski tips (y = -1.02..-0.86, z = -1.80..-2.55)
          const lx = side * (0.24 + Math.random() * (braking ? 0.42 : isHeavyCarveSide ? 0.40 : 0.24))
          const ly = -1.00 + Math.random() * 0.14
          const lz = -1.78 - Math.random() * (braking ? 0.90 : 0.78)

          const outStrength =
            (1.45 + Math.random() * 1.55) * speedNorm +
            (isHeavyCarveSide ? carveNorm * (2.4 + Math.random() * 2.1) : 0) +
            (braking ? 1.75 + Math.random() * 1.6 : 0)
          const vx = side * outStrength * (variant === 1 ? 1.15 : 1.0) + windX * 0.22
          const vy =
            ((1.35 + Math.random() * 1.35) * speedNorm +
              (isHeavyCarveSide ? carveNorm * 1.65 : 0) +
              (braking ? 1.4 + Math.random() * 1.1 : 0)) *
            (variant === 1 ? 1.15 : 0.96)
          const vz = baseVz + windZ * 0.15 + (Math.random() - 0.5) * 1.4

          const seed = variant === 3 ? (side > 0 ? 0.08 : 0.38) + Math.random() * 0.12 : Math.random()
          const size =
            variant === 1
              ? 0.22 + Math.random() * 0.58
              : variant === 3
                ? 0.28 + Math.random() * 0.24
                : variant === 2
                  ? (0.26 + Math.random() * 0.20) * (1 + carveNorm * 0.3 + (braking ? 0.3 : 0))
                  : (0.19 + Math.random() * 0.16) * (1 + carveNorm * 0.24)
          const life =
            variant === 3
              ? 0.16 + Math.random() * 0.12
              : (0.26 + Math.random() * 0.24) * (braking ? 1.25 : isHeavyCarveSide ? 1.22 : 1.0)

          this.emitLocal(origin, lx, ly, lz, vx, vy, vz, size, life, variant, seed)
        }
      }

      // Integrate particle ballistics (crisp arc + gravity)
      const drag = Math.exp(-dt * 1.8)
      const gravity = -8.6
      for (let i = 0; i < MAX_SPRAY_PARTICLES; i++) {
        const life = this.lifes[i]
        const age = this.ages[i]
        if (age >= life) {
          this.lifeRatios[i] = -1
          continue
        }
        const nextAge = age + dt
        this.ages[i] = nextAge
        if (nextAge >= life) {
          this.lifeRatios[i] = -1
          continue
        }
        this.lifeRatios[i] = nextAge / life

        const i3 = i * 3
        this.velocities[i3] = this.velocities[i3] * drag + windX * 0.28 * dt
        this.velocities[i3 + 1] = this.velocities[i3 + 1] + gravity * dt
        this.velocities[i3 + 2] = this.velocities[i3 + 2] * drag + windZ * 0.16 * dt

        this.positions[i3] += this.velocities[i3] * dt
        this.positions[i3 + 1] += this.velocities[i3 + 1] * dt
        this.positions[i3 + 2] += this.velocities[i3 + 2] * dt
      }

      this.posAttr.needsUpdate = true
      this.sizeAttr.needsUpdate = true
      this.lifeRatioAttr.needsUpdate = true
      this.seedAttr.needsUpdate = true
      this.variantAttr.needsUpdate = true
    }

    this.state.speed = this.smoothedSpeed
    this.state.lateralVel = this.smoothedLateral
    this.state.braking = braking
    this.state.airborne = airborne
    this.state.speedLineIntensity = speedLineIntensity
    this.state.motionComfort = motionComfort
    return this.state
  }

  renderDirectSpeedLines(renderer: WebGLRenderer, aspect: number, time: number): void {
    if (this.state.speedLineIntensity <= 0.01) return
    const u = this.directOverlayMaterial.uniforms
    u.uSpeedLines.value = this.state.speedLineIntensity
    u.uTime.value = time
    u.uAspect.value = Math.max(0.4, aspect)
    renderer.render(this.directOverlayScene, this.directOverlayCamera)
  }

  dispose(): void {
    this.detach()
    if (this.listenersBound && typeof window !== 'undefined') {
      window.removeEventListener('ski:takeoff', this.onTakeoff)
      window.removeEventListener('ski:land', this.onLand)
      window.removeEventListener('ski:near-miss', this.onNearMiss)
      window.removeEventListener('ski:impact', this.onImpact)
      this.listenersBound = false
    }
    if (this.domMotionCheckbox) {
      this.domMotionCheckbox.removeEventListener('change', this.onMotionChange)
      this.domMotionCheckbox = null
    }
    this.sprayGeometry.dispose()
    this.sprayMaterial.dispose()
    this.directOverlayQuad.geometry.dispose()
    this.directOverlayMaterial.dispose()
  }
}
