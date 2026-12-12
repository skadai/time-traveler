import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
  type Scene,
} from 'three'
import { environmentAt } from '../story/acts'
import { PALETTE } from './palette'
import type { FrameContext } from './pipeline'

export interface Weather {
  update(ctx: FrameContext): void
}

const SNOW_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aSeed;
  uniform vec3 uBoxOrigin;
  uniform vec3 uBoxSize;
  uniform vec3 uWindOffset;
  uniform float uTime;
  uniform float uDensity;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    if (aSeed.z > uDensity) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      return;
    }

    float fallSpeed = mix(1.3, 3.8, aSeed.x);
    float driftScale = mix(0.65, 1.55, aSeed.y);
    vec3 swirl = vec3(
      sin(uTime * 1.6 + aSeed.x * 24.0) * 0.55,
      cos(uTime * 1.2 + aSeed.y * 19.0) * 0.18,
      sin(uTime * 1.4 + aSeed.z * 31.0) * 0.55
    );

    vec3 rawPos = position + uWindOffset * driftScale + vec3(0.0, -fallSpeed * uTime, 0.0) + swirl;
    vec3 wrapped = mod(rawPos - uBoxOrigin, uBoxSize) + uBoxOrigin;

    vec4 mvPosition = modelViewMatrix * vec4(wrapped, 1.0);
    float dist = max(-mvPosition.z, 0.25);

    float nearFade = smoothstep(0.6, 2.6, dist);
    float farFade = 1.0 - smoothstep(uBoxSize.z * 0.42, uBoxSize.z * 0.78, dist);
    float edgeFade = smoothstep(0.0, 0.15, (uDensity - aSeed.z) / max(uDensity, 0.01));

    vAlpha = nearFade * farFade * edgeFade * mix(0.50, 0.94, aSeed.y);

    float baseSize = mix(22.0, 44.0, aSeed.x);
    gl_PointSize = clamp((baseSize * uPixelRatio) / dist, 2.0, 12.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const SNOW_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(p, p);
    if (r2 > 1.0) discard;
    float disc = 1.0 - smoothstep(0.35, 1.0, r2);
    gl_FragColor = vec4(uColor, disc * vAlpha);
    #include <colorspace_fragment>
  }
`

// Mid-air wind streaks aligned with 3D crosswind vector
const STREAK_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aSeed;

  uniform vec3 uBoxOrigin;
  uniform vec3 uBoxSize;
  uniform vec3 uWindOffset;
  uniform vec3 uWindDir;
  uniform float uStreakLength;
  uniform float uStreakThickness;
  uniform float uStreakActivity;
  uniform float uGust;
  uniform float uTime;

  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    vUv = uv;
    if (aSeed.z > uStreakActivity || uStreakActivity < 0.02) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }

    float speedMul = mix(1.3, 2.5, aSeed.x);
    vec3 rawPos = aOffset + uWindOffset * speedMul + vec3(0.0, sin(uTime * 2.4 + aSeed.y * 18.0) * 0.28, 0.0);
    vec3 center = mod(rawPos - uBoxOrigin, uBoxSize) + uBoxOrigin;

    vec3 axis = normalize(uWindDir);
    vec3 toCam = normalize(cameraPosition - center);
    vec3 side = cross(axis, toCam);
    float sideLen = length(side);
    side = sideLen > 0.001 ? side / sideLen : vec3(0.0, 1.0, 0.0);

    float len = uStreakLength * mix(0.7, 1.65, aSeed.y) * mix(0.85, 1.25, uGust);
    float thick = uStreakThickness * mix(0.7, 1.4, aSeed.x);

    vec3 worldPos = center + axis * (position.x * len) + side * (position.y * thick);
    vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
    float dist = max(-mvPosition.z, 0.4);

    float nearFade = smoothstep(1.2, 4.5, dist);
    float farFade = 1.0 - smoothstep(26.0, 48.0, dist);
    float activeFade = smoothstep(0.0, 0.2, (uStreakActivity - aSeed.z) / max(uStreakActivity, 0.01));
    vAlpha = nearFade * farFade * activeFade * mix(0.24, 0.56, aSeed.y) * mix(0.72, 1.15, uGust);

    gl_Position = projectionMatrix * mvPosition;
  }
`

const STREAK_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.004) discard;
    float along = sin(vUv.x * 3.14159265);
    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float mask = pow(max(along, 0.0), 1.35) * smoothstep(0.0, 0.65, across);
    gl_FragColor = vec4(uColor, mask * vAlpha);
    #include <colorspace_fragment>
  }
`

// Ground-hugging blowing snow / spindrift sheets skimming just above the snow surface
const SPINDRIFT_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aSeed;

  uniform vec3 uBoxOrigin;
  uniform vec3 uBoxSize;
  uniform vec3 uWindOffset;
  uniform vec3 uWindHorizDir;
  uniform float uActivity;
  uniform float uGust;
  uniform float uTime;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    vUv = uv;
    vSeed = aSeed.x;
    if (aSeed.z > uActivity || uActivity < 0.02) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }

    float speedMul = mix(1.4, 2.6, aSeed.x);
    vec3 rawPos = aOffset + uWindOffset * speedMul;
    vec3 center = mod(rawPos - uBoxOrigin, uBoxSize) + uBoxOrigin;
    // Slight billowing vertical ripple right above snow surface
    center.y += sin(uTime * 2.2 + aSeed.y * 25.0 + center.x * 0.18) * 0.16;

    // Align sheet length along horizontal wind direction and tilt 38 deg upward so it skims the ground cleanly
    vec3 axis = normalize(vec3(uWindHorizDir.x, 0.0, uWindHorizDir.z) + vec3(0.0001, 0.0, 0.0));
    vec3 horizPerp = normalize(cross(vec3(0.0, 1.0, 0.0), axis));
    vec3 tiltUp = normalize(vec3(0.0, 0.72, 0.0) + horizPerp * 0.69);

    float len = mix(5.5, 13.5, aSeed.y) * mix(0.85, 1.35, uGust);
    float width = mix(0.55, 1.45, aSeed.x);

    // Subtle sinusoidal snaking along the spindrift ribbon
    float snake = sin(position.x * 4.5 + uTime * 3.2 + aSeed.y * 12.0) * 0.22;
    vec3 worldPos = center + axis * (position.x * len) + tiltUp * (position.y * width) + horizPerp * snake;

    vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
    float dist = max(-mvPosition.z, 0.5);

    float nearFade = smoothstep(1.6, 5.2, dist);
    float farFade = 1.0 - smoothstep(28.0, 52.0, dist);
    float activeFade = smoothstep(0.0, 0.22, (uActivity - aSeed.z) / max(uActivity, 0.01));
    vAlpha = nearFade * farFade * activeFade * mix(0.32, 0.62, aSeed.y) * mix(0.72, 1.3, uGust);

    gl_Position = projectionMatrix * mvPosition;
  }
`

const SPINDRIFT_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    if (vAlpha <= 0.004) discard;
    // Feathered wispy blowing-snow plume with internal flowing filaments
    float along = pow(max(sin(vUv.x * 3.14159265), 0.0), 1.4);
    float across = pow(max(sin(vUv.y * 3.14159265), 0.0), 1.5);
    float wisp = 0.65 + 0.35 * sin(vUv.x * 11.0 - uTime * 4.5 + vSeed * 20.0 + sin(vUv.y * 7.0) * 1.5);
    float mask = along * across * wisp;
    gl_FragColor = vec4(uColor, mask * vAlpha);
    #include <colorspace_fragment>
  }
`

// Oppressive Act 5-6 storm squall mist veils rushing across the skier's path
const SQUALL_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aSeed;

  uniform vec3 uBoxOrigin;
  uniform vec3 uBoxSize;
  uniform vec3 uWindOffset;
  uniform float uActivity;
  uniform float uGust;
  uniform float uTime;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    vUv = uv;
    vSeed = aSeed.y;
    if (aSeed.z > uActivity || uActivity < 0.03) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }

    float speedMul = mix(1.0, 1.85, aSeed.x);
    vec3 rawPos = aOffset + uWindOffset * speedMul;
    vec3 center = mod(rawPos - uBoxOrigin, uBoxSize) + uBoxOrigin;

    vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
    float dist = max(-mvCenter.z, 0.5);

    float w = mix(9.0, 17.0, aSeed.x);
    float h = mix(4.0, 7.5, aSeed.y);
    mvCenter.xy += position.xy * vec2(w, h);

    float nearFade = smoothstep(4.5, 11.0, dist);
    float farFade = 1.0 - smoothstep(26.0, 44.0, dist);
    float activeFade = smoothstep(0.0, 0.3, (uActivity - aSeed.z) / max(uActivity, 0.01));
    vAlpha = nearFade * farFade * activeFade * mix(0.10, 0.24, aSeed.x) * mix(0.68, 1.25, uGust);

    gl_Position = projectionMatrix * mvCenter;
  }
`

const SQUALL_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 p = vUv * 2.0 - 1.0;
    float radial = 1.0 - smoothstep(0.15, 1.0, length(p * vec2(0.85, 1.2)));
    float streak = 0.72 + 0.28 * sin(vUv.y * 14.0 + vUv.x * 5.0 - uTime * 3.0 + vSeed * 19.0);
    gl_FragColor = vec4(uColor, radial * streak * vAlpha);
    #include <colorspace_fragment>
  }
`

function seededRandom(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

export class WeatherSystem implements Weather {
  readonly group = new Group()

  private readonly snowPoints: Points
  private readonly snowMaterial: ShaderMaterial
  private readonly streakMesh: InstancedMesh
  private readonly streakMaterial: ShaderMaterial
  private readonly spindriftMesh: InstancedMesh
  private readonly spindriftMaterial: ShaderMaterial
  private readonly squallMesh: InstancedMesh
  private readonly squallMaterial: ShaderMaterial

  private readonly snowBoxSize = new Vector3(56, 20, 62)
  private readonly streakBoxSize = new Vector3(46, 9, 48)
  private readonly spindriftBoxSize = new Vector3(54, 1.05, 56)
  private readonly squallBoxSize = new Vector3(48, 8, 42)

  private readonly snowBoxOrigin = new Vector3()
  private readonly streakBoxOrigin = new Vector3()
  private readonly spindriftBoxOrigin = new Vector3()
  private readonly squallBoxOrigin = new Vector3()

  private readonly windOffset = new Vector3()
  private readonly windDir = new Vector3(1, -0.18, 0.12).normalize()
  private readonly windHorizDir = new Vector3(1, 0, 0.12).normalize()
  private readonly effectiveWind = new Vector3()

  private readonly snowColorDay = new Color('#F6F4F0')
  private readonly snowColorNight = new Color('#95AEDB')
  private readonly squallColorDay = new Color('#DDE1EB')
  private readonly squallColorNight = new Color('#6277A2')
  private readonly tmpWeatherColor = new Color()
  private elapsed = 0
  private attachedScene: Scene | null = null
  private readonly maxSnowCount: number
  private readonly maxStreakCount: number
  private readonly maxSpindriftCount: number
  private readonly maxSquallCount: number

  constructor(snowCount = 2600, streakCount = 220, spindriftCount = 150, squallCount = 42) {
    this.maxSnowCount = snowCount
    this.maxStreakCount = streakCount
    this.maxSpindriftCount = spindriftCount
    this.maxSquallCount = squallCount
    this.group.name = 'lfm-weather-group'
    const rand = seededRandom(19120329)

    // 1. GPU snow particle volume
    const snowGeo = new BufferGeometry()
    const positions = new Float32Array(snowCount * 3)
    const seeds = new Float32Array(snowCount * 3)
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3 + 0] = rand() * this.snowBoxSize.x
      positions[i * 3 + 1] = rand() * this.snowBoxSize.y
      positions[i * 3 + 2] = rand() * this.snowBoxSize.z

      seeds[i * 3 + 0] = rand()
      seeds[i * 3 + 1] = rand()
      seeds[i * 3 + 2] = rand()
    }
    snowGeo.setAttribute('position', new BufferAttribute(positions, 3))
    snowGeo.setAttribute('aSeed', new BufferAttribute(seeds, 3))

    this.snowMaterial = new ShaderMaterial({
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uBoxOrigin: { value: this.snowBoxOrigin.clone() },
        uBoxSize: { value: this.snowBoxSize.clone() },
        uWindOffset: { value: this.windOffset.clone() },
        uTime: { value: 0 },
        uDensity: { value: 0.2 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uColor: { value: new Color(PALETTE.snowLit) },
      },
    })

    this.snowPoints = new Points(snowGeo, this.snowMaterial)
    this.snowPoints.name = 'lfm-snow-particles'
    this.snowPoints.frustumCulled = false
    this.snowPoints.renderOrder = 20
    this.snowPoints.userData.noOutline = true

    // 2. GPU mid-air crosswind snow streaks
    const ribbonGeo = new PlaneGeometry(1, 1, 1, 1)
    const streakOffsets = new Float32Array(streakCount * 3)
    const streakSeeds = new Float32Array(streakCount * 3)
    for (let i = 0; i < streakCount; i++) {
      streakOffsets[i * 3 + 0] = rand() * this.streakBoxSize.x
      streakOffsets[i * 3 + 1] = rand() * this.streakBoxSize.y
      streakOffsets[i * 3 + 2] = rand() * this.streakBoxSize.z

      streakSeeds[i * 3 + 0] = rand()
      streakSeeds[i * 3 + 1] = rand()
      streakSeeds[i * 3 + 2] = rand()
    }
    ribbonGeo.setAttribute('aOffset', new InstancedBufferAttribute(streakOffsets, 3))
    ribbonGeo.setAttribute('aSeed', new InstancedBufferAttribute(streakSeeds, 3))

    this.streakMaterial = new ShaderMaterial({
      vertexShader: STREAK_VERTEX_SHADER,
      fragmentShader: STREAK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: DoubleSide,
      fog: false,
      uniforms: {
        uBoxOrigin: { value: this.streakBoxOrigin.clone() },
        uBoxSize: { value: this.streakBoxSize.clone() },
        uWindOffset: { value: this.windOffset.clone() },
        uWindDir: { value: this.windDir.clone() },
        uStreakLength: { value: 3.4 },
        uStreakThickness: { value: 0.085 },
        uStreakActivity: { value: 0 },
        uGust: { value: 0.5 },
        uTime: { value: 0 },
        uColor: { value: new Color(PALETTE.snowLit) },
      },
    })

    this.streakMesh = new InstancedMesh(ribbonGeo, this.streakMaterial, streakCount)
    this.streakMesh.name = 'lfm-wind-streaks'
    this.streakMesh.frustumCulled = false
    this.streakMesh.renderOrder = 21
    this.streakMesh.userData.noOutline = true

    // 3. GPU ground-hugging blowing snow / spindrift sheets (地吹雪)
    const spindriftGeo = new PlaneGeometry(1, 1, 6, 1)
    const spinOffsets = new Float32Array(spindriftCount * 3)
    const spinSeeds = new Float32Array(spindriftCount * 3)
    for (let i = 0; i < spindriftCount; i++) {
      spinOffsets[i * 3 + 0] = rand() * this.spindriftBoxSize.x
      spinOffsets[i * 3 + 1] = rand() * this.spindriftBoxSize.y
      spinOffsets[i * 3 + 2] = rand() * this.spindriftBoxSize.z

      spinSeeds[i * 3 + 0] = rand()
      spinSeeds[i * 3 + 1] = rand()
      spinSeeds[i * 3 + 2] = rand()
    }
    spindriftGeo.setAttribute('aOffset', new InstancedBufferAttribute(spinOffsets, 3))
    spindriftGeo.setAttribute('aSeed', new InstancedBufferAttribute(spinSeeds, 3))

    this.spindriftMaterial = new ShaderMaterial({
      vertexShader: SPINDRIFT_VERTEX_SHADER,
      fragmentShader: SPINDRIFT_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: DoubleSide,
      fog: false,
      uniforms: {
        uBoxOrigin: { value: this.spindriftBoxOrigin.clone() },
        uBoxSize: { value: this.spindriftBoxSize.clone() },
        uWindOffset: { value: this.windOffset.clone() },
        uWindHorizDir: { value: this.windHorizDir.clone() },
        uActivity: { value: 0 },
        uGust: { value: 0.5 },
        uTime: { value: 0 },
        uColor: { value: new Color('#FFFFFF') },
      },
    })

    this.spindriftMesh = new InstancedMesh(spindriftGeo, this.spindriftMaterial, spindriftCount)
    this.spindriftMesh.name = 'lfm-ground-spindrift'
    this.spindriftMesh.frustumCulled = false
    this.spindriftMesh.renderOrder = 19
    this.spindriftMesh.userData.noOutline = true

    // 4. GPU Act 5-6 oppressive storm squall veils (重风雪幕)
    const squallGeo = new PlaneGeometry(1, 1, 1, 1)
    const squallOffsets = new Float32Array(squallCount * 3)
    const squallSeeds = new Float32Array(squallCount * 3)
    for (let i = 0; i < squallCount; i++) {
      squallOffsets[i * 3 + 0] = rand() * this.squallBoxSize.x
      squallOffsets[i * 3 + 1] = rand() * this.squallBoxSize.y
      squallOffsets[i * 3 + 2] = rand() * this.squallBoxSize.z

      squallSeeds[i * 3 + 0] = rand()
      squallSeeds[i * 3 + 1] = rand()
      squallSeeds[i * 3 + 2] = rand()
    }
    squallGeo.setAttribute('aOffset', new InstancedBufferAttribute(squallOffsets, 3))
    squallGeo.setAttribute('aSeed', new InstancedBufferAttribute(squallSeeds, 3))

    this.squallMaterial = new ShaderMaterial({
      vertexShader: SQUALL_VERTEX_SHADER,
      fragmentShader: SQUALL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uBoxOrigin: { value: this.squallBoxOrigin.clone() },
        uBoxSize: { value: this.squallBoxSize.clone() },
        uWindOffset: { value: this.windOffset.clone() },
        uActivity: { value: 0 },
        uGust: { value: 0.5 },
        uTime: { value: 0 },
        uColor: { value: new Color(PALETTE.whiteoutHaze) },
      },
    })

    this.squallMesh = new InstancedMesh(squallGeo, this.squallMaterial, squallCount)
    this.squallMesh.name = 'lfm-storm-squalls'
    this.squallMesh.frustumCulled = false
    this.squallMesh.renderOrder = 22
    this.squallMesh.userData.noOutline = true

    this.group.add(this.snowPoints, this.streakMesh, this.spindriftMesh, this.squallMesh)
  }

  attach(scene: Scene): void {
    if (this.attachedScene === scene) return
    if (this.attachedScene) {
      this.attachedScene.remove(this.group)
    }
    this.attachedScene = scene
    scene.add(this.group)
  }

  detach(): void {
    if (!this.attachedScene) return
    this.attachedScene.remove(this.group)
    this.attachedScene = null
  }

  setVisible(visible: boolean): void {
    this.group.visible = visible
  }

  /** Scales active GPU particle, spindrift & squall draw counts according to quality tier. */
  setQualityScale(snowRatio: number, streakRatio: number): void {
    const sr = MathUtils.clamp(snowRatio, 0.1, 1)
    const tr = MathUtils.clamp(streakRatio, 0.1, 1)
    this.snowPoints.geometry.setDrawRange(0, Math.max(120, Math.round(this.maxSnowCount * sr)))
    this.streakMesh.count = Math.max(24, Math.round(this.maxStreakCount * tr))
    this.spindriftMesh.count = Math.max(36, Math.round(this.maxSpindriftCount * tr))
    this.squallMesh.count = Math.max(10, Math.round(this.maxSquallCount * sr))
  }

  update(ctx: FrameContext): void {
    const dt = Math.min(Math.max(ctx.dt || 0, 0), 0.05)
    this.elapsed += dt

    const env = environmentAt(ctx.progress)
    const effectiveWhiteout = MathUtils.clamp(Math.max(env.whiteout, ctx.whiteout), 0, 1)

    // Organic wind-gust wave so blowing snow surges and breathes like real polar katabatic gusts
    const gustWave =
      0.5 +
      0.32 * Math.sin(this.elapsed * 0.95 + Math.sin(this.elapsed * 0.41) * 1.8) +
      0.18 * Math.sin(this.elapsed * 2.35 + 1.1)
    const gust = MathUtils.clamp(gustWave, 0, 1)

    if (ctx.windVec.lengthSq() > 0.0001) {
      this.effectiveWind.copy(ctx.windVec)
    } else {
      const baseWind = Math.max(env.windStrength, ctx.progress > 0.06 ? 1.1 : 0.4)
      this.effectiveWind.set(baseWind, 0, baseWind * 0.16)
    }

    const windSpeed = this.effectiveWind.length()
    const gustBoost = 1 + gust * (0.25 + effectiveWhiteout * 0.45)
    this.windOffset.addScaledVector(this.effectiveWind, dt * gustBoost)

    const camPos = ctx.camera.position
    const groundY = camPos.y - 1.62
    this.snowBoxOrigin.set(
      camPos.x - this.snowBoxSize.x * 0.5,
      camPos.y - 4.0,
      camPos.z - this.snowBoxSize.z * 0.72,
    )
    this.streakBoxOrigin.set(
      camPos.x - this.streakBoxSize.x * 0.5,
      camPos.y - 2.2,
      camPos.z - this.streakBoxSize.z * 0.76,
    )
    this.spindriftBoxOrigin.set(
      camPos.x - this.spindriftBoxSize.x * 0.5,
      groundY + 0.08,
      camPos.z - this.spindriftBoxSize.z * 0.80,
    )
    this.squallBoxOrigin.set(
      camPos.x - this.squallBoxSize.x * 0.5,
      groundY + 0.6,
      camPos.z - this.squallBoxSize.z * 0.84,
    )

    const snowDensity = MathUtils.clamp(
      0.14 + ctx.progress * 0.45 + effectiveWhiteout * 0.58 + Math.min(windSpeed / 9, 0.35),
      0.1,
      1.0,
    )
    const streakActivity = MathUtils.clamp((windSpeed - 0.35) / 6.0 + effectiveWhiteout * 0.5, 0, 1)
    const streakLength = MathUtils.lerp(2.2, 6.8, MathUtils.clamp(windSpeed / 8.0, 0, 1))

    // Ground spindrift starts gently in Act 2 breeze and becomes sweeping rivers of snow in Acts 4-6
    const spindriftActivity = MathUtils.clamp(
      MathUtils.smoothstep(ctx.progress, 0.05, 0.25) * 0.32 +
        MathUtils.clamp(windSpeed / 6.5, 0, 0.55) +
        effectiveWhiteout * 0.45,
      0,
      1,
    )

    // Oppressive blizzard squall veils build sharply in Acts 5-6 (zero draw cost in calm early acts)
    const squallActivity = MathUtils.clamp(
      MathUtils.smoothstep(ctx.progress, 0.58, 0.88) * 0.65 +
        MathUtils.smoothstep(effectiveWhiteout, 0.22, 0.85) * 0.65,
      0,
      1,
    )
    this.squallMesh.visible = squallActivity > 0.02

    if (windSpeed > 0.05) {
      this.windDir.copy(this.effectiveWind)
      this.windDir.y -= Math.max(0.25, windSpeed * 0.09)
      this.windDir.normalize()

      this.windHorizDir.set(this.effectiveWind.x, 0, this.effectiveWind.z)
      if (this.windHorizDir.lengthSq() > 0.0001) this.windHorizDir.normalize()
      else this.windHorizDir.set(1, 0, 0.15).normalize()
    } else {
      this.windDir.set(1, -0.18, 0.12).normalize()
      this.windHorizDir.set(1, 0, 0.15).normalize()
    }

    // Tint snow particles, streaks, spindrift & squall veils to cool twilight blue-grey as sun sets
    const daylight = MathUtils.smoothstep(env.sky.sunElevation, -7.2, 2.2)
    this.tmpWeatherColor.copy(this.snowColorNight).lerp(this.snowColorDay, daylight)

    const su = this.snowMaterial.uniforms
    su.uBoxOrigin.value.copy(this.snowBoxOrigin)
    su.uWindOffset.value.copy(this.windOffset)
    su.uTime.value = this.elapsed
    su.uDensity.value = snowDensity
    su.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2)
    su.uColor.value.copy(this.tmpWeatherColor)

    const ru = this.streakMaterial.uniforms
    ru.uBoxOrigin.value.copy(this.streakBoxOrigin)
    ru.uWindOffset.value.copy(this.windOffset)
    ru.uWindDir.value.copy(this.windDir)
    ru.uStreakLength.value = streakLength
    ru.uStreakActivity.value = streakActivity
    ru.uGust.value = gust
    ru.uTime.value = this.elapsed
    ru.uColor.value.copy(this.tmpWeatherColor)

    const pu = this.spindriftMaterial.uniforms
    pu.uBoxOrigin.value.copy(this.spindriftBoxOrigin)
    pu.uWindOffset.value.copy(this.windOffset)
    pu.uWindHorizDir.value.copy(this.windHorizDir)
    pu.uActivity.value = spindriftActivity
    pu.uGust.value = gust
    pu.uTime.value = this.elapsed
    pu.uColor.value.copy(this.tmpWeatherColor)

    if (this.squallMesh.visible) {
      const qu = this.squallMaterial.uniforms
      qu.uBoxOrigin.value.copy(this.squallBoxOrigin)
      qu.uWindOffset.value.copy(this.windOffset)
      qu.uActivity.value = squallActivity
      qu.uGust.value = gust
      qu.uTime.value = this.elapsed
      qu.uColor.value.copy(this.squallColorNight).lerp(this.squallColorDay, daylight)
    }
  }

  dispose(): void {
    this.detach()
    this.snowPoints.geometry.dispose()
    this.snowMaterial.dispose()
    this.streakMesh.geometry.dispose()
    this.streakMaterial.dispose()
    this.spindriftMesh.geometry.dispose()
    this.spindriftMaterial.dispose()
    this.squallMesh.geometry.dispose()
    this.squallMaterial.dispose()
  }
}
