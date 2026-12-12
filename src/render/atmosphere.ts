import {
  BackSide,
  Color,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  Light,
  MathUtils,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  type Object3D,
  type Scene,
  type Texture,
} from 'three'
import { environmentAt, type Environment } from '../story/acts'
import { PALETTE } from './palette'
import type { FrameContext } from './pipeline'

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uShadowColor;
  uniform vec3 uDeepShadowColor;
  uniform vec3 uInkColor;
  uniform vec3 uWhiteoutColor;
  uniform vec3 uSunDir;
  uniform float uWhiteout;
  uniform float uTime;
  uniform vec2 uWindOffset;
  uniform float uStormFactor;
  uniform float uSunVisibility;
  uniform float uSunDiscVis;
  uniform float uAfterglow;
  uniform float uDaylight;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    mat2 rot = mat2(0.84, 0.54, -0.54, 0.84);
    for (int i = 0; i < 3; i++) {
      v += a * valueNoise(p);
      p = rot * p * 2.05 + vec2(19.3, 27.1);
      a *= 0.46;
    }
    return v;
  }

  // Sculpted Moebius cumulus towers, multi-tiered lenticular saucers & sweeping high plumes
  // Returns vec3(signedDist, litGrad, internalCreaseDist)
  vec3 evalSculptedClouds(vec3 dir, float storm) {
    float az = atan(dir.x, -dir.z); // 0 straight ahead (-Z)
    float elev = dir.y;
    // Advect the contour noise with the cloud mass. Each depth has its
    // own period and velocity so fresh banks enter before the last clears.
    float drift = uWindOffset.x;
    float roll = uWindOffset.y;
    float localAz = az - drift * 0.78;
    elev += 0.008 * sin(localAz * 6.0 + roll) + 0.004 * sin(az * 11.0 - roll * 1.4);

    // Multi-frequency hand-drawn organic contour warp
    float wA = fbm3(vec2(localAz * 4.2, elev * 10.0 + 1.2 + roll * 0.48)) - 0.5;
    float wB = fbm3(vec2((az - drift) * 8.5 + 4.1, elev * 16.5 - 2.3 - roll * 0.25)) - 0.5;

    // 1. Monumental 5-tier stacked Moebius lenticular-cumulus tower (upper-left, matching 02-sastrugi.jpg)
    float cx = mod(az + 0.36 - drift * 0.66 + 1.04, 2.08) - 1.04;
    float s1 = 1.0 - length(vec2((cx - 0.03 + wA * 0.11) * 4.1, (elev - 0.178 + wB * 0.018) * 29.0));
    float s2 = 1.0 - length(vec2((cx + 0.02 + wA * 0.14) * 2.8, (elev - 0.226 + wB * 0.022) * 23.0));
    float s3 = 1.0 - length(vec2((cx - 0.02 + wA * 0.13) * 3.2, (elev - 0.278 + wB * 0.024) * 20.0));
    float s4 = 1.0 - length(vec2((cx + 0.04 + wA * 0.13) * 3.7, (elev - 0.330 + wB * 0.026) * 18.0));
    // Billowing cauliflower cumulus crown bursting upward above the saucer tiers (organic overlapping puffs, no vertical seam)
    float c1 = 1.0 - length(vec2((cx - 0.08 + wA * 0.14) * 4.6, (elev - 0.382 + wB * 0.030) * 12.5));
    float c2 = 1.0 - length(vec2((cx + 0.05 + wA * 0.14) * 4.3, (elev - 0.408 + wB * 0.032) * 11.5));
    float c3 = 1.0 - length(vec2((cx - 0.01 + wA * 0.13) * 5.2, (elev - 0.455 + wB * 0.034) * 12.5));
    float c4 = 1.0 - length(vec2((cx + 0.13 + wA * 0.11) * 6.4, (elev - 0.358 + wB * 0.026) * 16.5));
    float saucers = max(max(s1, s2), max(s3, s4));
    float crown = max(max(c1, c2), max(c3, c4));
    float tower = max(saucers, crown) * 0.145;
    // Clean horizontal saucer shelf creases only (no vertical bisector line)
    float towerCrease = min(min(abs(s2 - s1), abs(s3 - s2)), min(abs(s4 - s3), abs(crown - saucers) * 1.3));
    float towerLit = clamp((elev - 0.165) * 3.8 + (cx + 0.18) * 0.50 + wA * 0.45 + max(0.0, crown) * 0.36, 0.0, 1.0);

    // 2. Crisp detached floating lenticular puff (upper-center-right, like 02-sastrugi.jpg)
    vec2 pSmall = vec2(mod(az - 0.16 - drift * 1.32 + 0.79, 1.58) - 0.79, elev - 0.278 - 0.024 * sin(roll));
    float smallPuff = (1.0 - length(vec2((pSmall.x + wA * 0.05) * 7.2, (pSmall.y + wB * 0.014) * 34.0))) * 0.10;
    float smallLit = clamp(0.46 + pSmall.y * 16.0 + wA * 0.34, 0.0, 1.0);

    // 3. Secondary mid-high sculpted cumulus puff cluster on upper-right (organic cauliflower lobes, not a straight strip)
    float ux = mod(az - 0.48 - drift * 0.94 + 0.97, 1.94) - 0.97;
    float u1 = 1.0 - length(vec2((ux + wA * 0.12) * 5.2, (elev - 0.245 + wB * 0.024) * 15.0));
    float u2 = 1.0 - length(vec2((ux - 0.11 + wA * 0.11) * 6.4, (elev - 0.215 + wB * 0.020) * 19.0));
    float u3 = 1.0 - length(vec2((ux + 0.12 + wA * 0.11) * 5.8, (elev - 0.282 + wB * 0.025) * 14.5));
    float plume = max(max(u1, u2), u3) * 0.125;
    float plumeCrease = min(abs(u1 - u2), abs(u1 - u3)) * 1.4;
    float plumeLit = clamp((elev - 0.19) * 5.2 + wA * 0.42, 0.0, 1.0);

    // 4. Sculpted cauliflower cumulus mountain banks flanking left & right horizon (multi-lobe billowing domes!)
    float azW = az - drift * 0.42;
    // Left flank sculpted cumulus domes
    float lx = mod(azW + 0.72 + 1.01, 2.02) - 1.01;
    float l1 = 1.0 - length(vec2((lx + wA * 0.11) * 5.4, (elev - 0.115 + wB * 0.022) * 11.5));
    float l2 = 1.0 - length(vec2((lx - 0.15 + wA * 0.10) * 6.5, (elev - 0.075 + wB * 0.018) * 14.5));
    float l3 = 1.0 - length(vec2((lx + 0.14 + wA * 0.11) * 5.8, (elev - 0.145 + wB * 0.024) * 10.8));
    float l4 = 1.0 - length(vec2((lx - 0.27 + wA * 0.09) * 7.8, (elev - 0.052 + wB * 0.015) * 18.0));
    // Right flank sculpted cumulus domes behind the flag row (echoing 02-sastrugi.jpg right)
    float rx = mod(azW - 0.56 + 1.01, 2.02) - 1.01;
    float r1 = 1.0 - length(vec2((rx + wA * 0.11) * 5.6, (elev - 0.125 + wB * 0.022) * 11.0));
    float r2 = 1.0 - length(vec2((rx + 0.14 + wA * 0.10) * 6.4, (elev - 0.088 + wB * 0.018) * 14.2));
    float r3 = 1.0 - length(vec2((rx - 0.14 + wA * 0.11) * 5.2, (elev - 0.158 + wB * 0.024) * 10.5));
    float r4 = 1.0 - length(vec2((rx + 0.27 + wA * 0.09) * 7.2, (elev - 0.062 + wB * 0.016) * 17.5));
    float r5 = 1.0 - length(vec2((rx - 0.27 + wA * 0.10) * 6.8, (elev - 0.095 + wB * 0.018) * 15.0));
    float leftBank = max(max(l1, l2), max(l3, l4));
    float rightBank = max(max(max(r1, r2), max(r3, r4)), r5);
    float flankDomes = max(leftBank, rightBank);
    // Clean horizontal cloud-base cutoff near horizon
    float bankBaseCut = (elev - (0.020 + wB * 0.012)) * 20.0;
    float bank = min(flankDomes, bankBaseCut) * 0.135;
    float bankCrease = min(min(abs(l1 - l3), abs(r1 - r3)), min(abs(r1 - r2), abs(r3 - r5))) * 1.45;
    float bankLit = clamp((elev - 0.025) * 6.0 + wA * 0.44 + max(0.0, flankDomes) * 0.24, 0.0, 1.0);

    // 5. Sweeping storm overcast clouds ONLY in Acts 5-6 (storm > 0.35)
    float stormMask = smoothstep(0.32, 0.85, storm);
    float stormField = -1.0;
    if (stormMask > 0.01) {
      float sn = fbm3(vec2((az - drift * 1.6) * 2.2, elev * 5.2 + wA * 0.4));
      stormField = (sn - mix(0.62, 0.28, stormMask)) * 0.28 * stormMask - smoothstep(0.55, 0.85, elev) * 0.12;
    }

    float d = bank;
    float lit = bankLit;
    float crease = min(bankCrease, abs(bankLit - 0.46));

    if (smallPuff > d) {
      d = smallPuff;
      lit = smallLit;
      crease = abs(smallLit - 0.44);
    }
    if (plume > d) {
      d = plume;
      lit = plumeLit;
      crease = min(plumeCrease * 1.4, abs(plumeLit - 0.46));
    }
    if (tower > d) {
      d = tower;
      lit = towerLit;
      crease = min(towerCrease * 1.45, abs(towerLit - 0.40));
    }
    if (stormField > d) {
      d = stormField;
      lit = clamp(0.28 + (elev - 0.08) * 1.8 + wA * 0.45, 0.0, 0.80);
      crease = abs(lit - 0.45);
    }

    return vec3(d, lit, crease);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 sunDir = normalize(uSunDir);
    float elev = clamp(dir.y, -0.2, 1.0);
    float up = clamp(dir.y, 0.0, 1.0);

    // Crisp polar gradient: rich saturated cerulean zenith (#79A7DA/#9DBBDD) -> tight warm peach horizon
    float horizonBlend = pow(1.0 - up, 3.65);
    vec3 skyCol = mix(uZenithColor, uHorizonColor, horizonBlend);

    // Lower-hemisphere fill blends seamlessly into fog
    float belowMask = smoothstep(0.015, -0.08, elev);
    skyCol = mix(skyCol, uHorizonColor, belowMask);

    // Clean warm horizon glow (sky-only, zero hazy orange blob eating the clouds)
    float sunCos = max(dot(dir, sunDir), 0.0);
    float horizBand = exp(-abs(up) * 11.5);
    vec3 warmHorizonGlow = mix(uHorizonColor, uSunColor, 0.52);
    skyCol = mix(skyCol, warmHorizonGlow, pow(sunCos, 3.0) * horizBand * 0.28 * max(uSunVisibility * uSunDiscVis, uAfterglow));

    // Crisp cel-toned low polar sun disc ONLY while above horizon (disappears cleanly after sunset)
    if (uSunDiscVis > 0.01 && uSunVisibility > 0.02) {
      float sunCore = smoothstep(0.9988, 0.9994, sunCos);
      float sunRim = smoothstep(0.9974, 0.9988, sunCos) * 0.18;
      vec3 discCol = mix(uSunColor, vec3(1.0, 0.97, 0.91), 0.68);
      skyCol = mix(skyCol, discCol, clamp((sunCore * 0.90 + sunRim) * uSunDiscVis * uSunVisibility, 0.0, 0.92));
    }

    // Civil twilight afterglow ribbon hugging the horizon after sunset (Act 4 end -> Act 5)
    if (uAfterglow > 0.01) {
      float azAlign = pow(max(dot(normalize(vec2(dir.x, dir.z)), normalize(vec2(sunDir.x, sunDir.z))), 0.0), 3.0);
      float glowRibbon = exp(-pow(max(up - 0.008, 0.0) / 0.10, 1.6)) * azAlign * uAfterglow;
      skyCol += uSunColor * glowRibbon * 0.30;
    }

    // Sculpted Moebius ligne-claire clouds with hard 4-step cel volume + fwidth() razor-crisp ink lines
    if (dir.y > 0.01) {
      float horizonFade = smoothstep(0.01, 0.042, dir.y) * (1.0 - smoothstep(0.68, 0.92, dir.y));
      vec3 cloudInfo = evalSculptedClouds(dir, uStormFactor);
      float d = cloudInfo.x;
      float lightGrad = cloudInfo.y;
      float crease = cloudInfo.z;

      float fw = max(fwidth(d), 0.0012);
      float cloudMask = smoothstep(-fw * 0.85, fw * 0.85, d) * horizonFade;

      if (cloudMask > 0.002) {
        // Hard 4-band sculpted cel shading: bright sunlit rim / warm peach / apricot shadow / cool lavender belly
        float bandShadow = smoothstep(0.26, 0.30, lightGrad);
        float bandMid = smoothstep(0.50, 0.54, lightGrad);
        float bandHighlight = smoothstep(0.76, 0.80, lightGrad);

        vec3 dayBelly = mix(vec3(0.69, 0.64, 0.78), uShadowColor, 0.42);
        vec3 dayPeachShadow = mix(vec3(0.89, 0.70, 0.58), uSunColor, 0.25);
        vec3 dayLit = mix(vec3(0.97, 0.84, 0.71), uSunColor * 1.03, 0.22);
        vec3 dayRim = vec3(1.0, 0.94, 0.86);

        vec3 duskBelly = mix(uZenithColor * 0.78, vec3(0.34, 0.42, 0.58), 0.45);
        vec3 duskMid = mix(uZenithColor, uHorizonColor, 0.42);
        vec3 duskLit = mix(uHorizonColor, uSunColor, 0.35);
        vec3 duskRim = mix(uHorizonColor * 1.12, uSunColor, 0.28);

        vec3 c0 = mix(duskBelly, dayBelly, uDaylight);
        vec3 c1 = mix(duskMid, dayPeachShadow, uDaylight);
        vec3 c2 = mix(duskLit, dayLit, uDaylight);
        vec3 c3 = mix(duskRim, dayRim, uDaylight);

        vec3 cloudCol = mix(c0, c1, bandShadow);
        cloudCol = mix(cloudCol, c2, bandMid);
        cloudCol = mix(cloudCol, c3, bandHighlight);

        // Crisp 1.1px French comic ink outline around outer cloud silhouette & stacked saucer/cumulus creases
        float outerInk = (1.0 - smoothstep(fw * 0.35, fw * 1.65, abs(d))) * smoothstep(0.025, 0.055, dir.y);
        float cFw = max(fwidth(crease), 0.008);
        float innerInk = (1.0 - smoothstep(cFw * 0.35, cFw * 1.35, crease)) * smoothstep(0.010, 0.028, d) * 0.54;

        float inkAlpha = clamp(max(outerInk, innerInk), 0.0, 1.0)
                       * mix(0.68, 0.22, uWhiteout)
                       * mix(0.48, 1.0, uDaylight)
                       * horizonFade;
        cloudCol = mix(cloudCol, uInkColor, inkAlpha);

        float cloudAlpha = cloudMask * mix(0.98, 0.66, uWhiteout);
        skyCol = mix(skyCol, cloudCol, cloudAlpha);
      }
    }

    // Whiteout atmospheric veil uses luminous blue-hour twilight haze in Acts 5-6 (NEVER neutral grey!)
    float whiteoutCurve = smoothstep(0.22, 0.96, uWhiteout);
    float verticalVeil = mix(0.92, 0.72, up);
    skyCol = mix(skyCol, uWhiteoutColor, whiteoutCurve * verticalVeil);

    gl_FragColor = vec4(skyCol, 1.0);
    #include <colorspace_fragment>
  }
`

export interface AtmosphereState {
  env: Environment
  effectiveWhiteout: number
  fogColor: Color
  whiteoutColor: Color
  twilightTint: Color
  fogDensity: number
  sunDirection: Vector3
  sunVisibility: number
  sunDiscVisibility: number
  daylightFactor: number
  stormFactor: number
  saturation: number
}

export class AtmosphereSystem {
  readonly rig = new Group()
  readonly skyDome: Mesh
  readonly sunLight: DirectionalLight
  readonly hemiLight: HemisphereLight

  private readonly skyMaterial: ShaderMaterial
  private readonly fog = new FogExp2(PALETTE.sky, 0.0012)
  private readonly sunDir = new Vector3(0.56, 0.18, -0.81).normalize()
  private readonly windOffset = new Vector2()
  private readonly tmpZenith = new Color()
  private readonly tmpHorizon = new Color()
  private readonly tmpSun = new Color()
  private readonly tmpFog = new Color()
  private readonly clearBlueTarget = new Color('#77A6DB')
  private readonly duskWhiteoutColor = new Color(PALETTE.whiteoutHaze)
  private readonly twilightTint = new Color('#FFFFFF')
  private readonly nightTintTarget = new Color('#7D99CF')
  private readonly snowShadowColor = new Color(PALETTE.snowShadow)
  private readonly deepShadowColor = new Color('#8E87B8')
  private readonly inkColor = new Color(PALETTE.ink)
  private readonly state: AtmosphereState
  private elapsed = 0
  private shadowsRequested = true
  private attachedScene: Scene | null = null
  private savedBackground: Color | Texture | null = null
  private savedFog: Scene['fog'] = null
  private readonly suppressedLights = new Map<Light, boolean>()
  private lastSceneChildren = -1
  private lightScanCounter = 0

  private isRigDescendant(obj: Object3D): boolean {
    let p: Object3D | null = obj
    while (p) {
      if (p === this.rig) return true
      p = p.parent
    }
    return false
  }

  private suppressExternalLights(scene: Scene, force = false): void {
    const childCount = scene.children.length
    if (!force && childCount === this.lastSceneChildren && this.lightScanCounter++ % 30 !== 0) {
      return
    }
    this.lastSceneChildren = childCount
    scene.traverse((obj) => {
      if (!(obj instanceof Light)) return
      if (obj.userData?.isRenderManagedLight || this.isRigDescendant(obj)) return
      if (!this.suppressedLights.has(obj)) {
        this.suppressedLights.set(obj, obj.visible)
      }
      obj.visible = false
    })
  }

  private restoreExternalLights(): void {
    for (const [light, wasVisible] of this.suppressedLights) {
      light.visible = wasVisible
    }
    this.suppressedLights.clear()
  }

  constructor() {
    this.rig.name = 'lfm-atmosphere-rig'

    this.skyMaterial = new ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uZenithColor: { value: new Color('#9DBBDD') },
        uHorizonColor: { value: new Color('#F6E3CF') },
        uSunColor: { value: new Color(PALETTE.sunPeach) },
        uShadowColor: { value: this.snowShadowColor.clone() },
        uDeepShadowColor: { value: this.deepShadowColor.clone() },
        uInkColor: { value: this.inkColor.clone() },
        uWhiteoutColor: { value: this.duskWhiteoutColor.clone() },
        uSunDir: { value: this.sunDir.clone() },
        uWhiteout: { value: 0 },
        uTime: { value: 0 },
        uWindOffset: { value: this.windOffset.clone() },
        uStormFactor: { value: 0 },
        uSunVisibility: { value: 1 },
        uSunDiscVis: { value: 1 },
        uAfterglow: { value: 0 },
        uDaylight: { value: 1 },
      },
    })

    const skyGeo = new SphereGeometry(480, 40, 24)
    this.skyDome = new Mesh(skyGeo, this.skyMaterial)
    this.skyDome.name = 'lfm-sky-dome'
    this.skyDome.frustumCulled = false
    this.skyDome.renderOrder = -1000
    this.skyDome.userData.noOutline = true
    this.skyDome.userData.isAtmosphere = true

    // Primary low-angle polar sunlight casting crisp diagonal lavender shadows while sun is up
    this.sunLight = new DirectionalLight(PALETTE.sunPeach, 1.38)
    this.sunLight.name = 'lfm-sun-light'
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(768, 768)
    this.sunLight.shadow.camera.near = 4
    this.sunLight.shadow.camera.far = 150
    const d = 46
    this.sunLight.shadow.camera.left = -d
    this.sunLight.shadow.camera.right = d
    this.sunLight.shadow.camera.top = d
    this.sunLight.shadow.camera.bottom = -d
    this.sunLight.shadow.bias = -0.00055
    this.sunLight.shadow.normalBias = 0.085

    // Cool polar sky/ground hemisphere fill (takes over in Act 5-6 twilight/night)
    this.hemiLight = new HemisphereLight('#9DBBDD', PALETTE.snowShadow, 0.65)
    this.hemiLight.name = 'lfm-hemi-light'

    this.rig.add(this.skyDome, this.sunLight, this.sunLight.target, this.hemiLight)

    const initialEnv = environmentAt(0)
    this.state = {
      env: initialEnv,
      effectiveWhiteout: initialEnv.whiteout,
      fogColor: this.tmpFog.clone(),
      whiteoutColor: this.duskWhiteoutColor.clone(),
      twilightTint: this.twilightTint.clone(),
      fogDensity: initialEnv.sky.fog,
      sunDirection: this.sunDir.clone(),
      sunVisibility: 1,
      sunDiscVisibility: 1,
      daylightFactor: 1,
      stormFactor: 0,
      saturation: initialEnv.sky.saturation,
    }
  }

  attach(scene: Scene): void {
    if (this.attachedScene === scene) return
    if (this.attachedScene) {
      this.detach()
    }
    this.attachedScene = scene
    this.savedBackground = scene.background
    this.savedFog = scene.fog
    scene.add(this.rig)
  }

  detach(): void {
    if (!this.attachedScene) return
    this.restoreExternalLights()
    this.attachedScene.remove(this.rig)
    this.attachedScene.fog = this.savedFog
    this.attachedScene.background = this.savedBackground
    this.attachedScene = null
  }

  setShadowQuality(enabled: boolean, mapSize: number): void {
    this.shadowsRequested = enabled
    this.sunLight.castShadow = enabled
    if (enabled && (this.sunLight.shadow.mapSize.x !== mapSize || this.sunLight.shadow.mapSize.y !== mapSize)) {
      this.sunLight.shadow.mapSize.set(mapSize, mapSize)
      this.sunLight.shadow.map?.dispose()
      this.sunLight.shadow.map = null
    }
  }

  setVisible(visible: boolean): void {
    this.rig.visible = visible
    this.skyDome.visible = visible
    if (!this.attachedScene) return
    if (visible) {
      this.suppressExternalLights(this.attachedScene)
      this.attachedScene.fog = this.fog
    } else {
      this.lastSceneChildren = -1
      this.restoreExternalLights()
      this.attachedScene.fog = this.savedFog
      if (this.savedBackground !== null) {
        this.attachedScene.background = this.savedBackground
      }
    }
  }

  update(scene: Scene, frame: FrameContext, enabled = true): AtmosphereState {
    this.attach(scene)
    this.setVisible(enabled)
    if (scene.userData.overrideSky) this.skyDome.visible = false

    const dt = Math.min(Math.max(frame.dt || 0, 0), 0.05)
    this.elapsed += dt

    const env = environmentAt(frame.progress)
    const effectiveWhiteout = MathUtils.clamp(Math.max(env.whiteout, frame.whiteout), 0, 1)
    const stormFactor = MathUtils.clamp((frame.progress - 0.32) / 0.56, 0, 1)
    const sunElev = env.sky.sunElevation

    // Continuous sunset curve (Act 1-3: +9..+5 deg -> Act 4: +2 deg -> Act 5: -2.5 deg -> Act 6: -5.5..-8 deg)
    const sunAboveHorizon = MathUtils.smoothstep(sunElev, -6.0, 4.0)
    const sunDiscVis = MathUtils.smoothstep(sunElev, -1.2, 1.8)
    const daylightFactor = MathUtils.smoothstep(sunElev, -7.2, 2.2)
    const afterglow =
      MathUtils.smoothstep(sunElev, -7.5, -1.0) * (1.0 - MathUtils.smoothstep(sunElev, -0.5, 4.5)) * (1.0 - effectiveWhiteout * 0.65)

    // Progressive cloud occlusion + sunset visibility
    const cloudPassRipple = 0.05 * Math.sin(this.elapsed * 0.42 + frame.progress * 18.0) * stormFactor
    const sunVisibility = MathUtils.clamp(
      (1.0 - MathUtils.smoothstep(stormFactor, 0.2, 0.95) * 0.72) *
        (1.0 - effectiveWhiteout * 0.90) *
        sunAboveHorizon -
        cloudPassRipple,
      0,
      1,
    )

    // Enrich Acts 1-3 zenith toward vivid saturated polar cerulean (#77A6DB / #9DBBDD) per art-direction v0.2
    this.tmpZenith.set(env.sky.zenith)
    const clearSkyBoost = MathUtils.smoothstep(sunElev, 2.2, 6.8) * (1.0 - effectiveWhiteout)
    if (clearSkyBoost > 0.01) {
      this.tmpZenith.lerp(this.clearBlueTarget, clearSkyBoost * 0.86)
    }
    this.tmpHorizon.set(env.sky.horizon)
    this.tmpSun.set(env.sky.sun)

    // Dynamic blue-hour twilight whiteout haze: cool luminous Antarctic twilight blue (NEVER neutral grey or paper-white)
    this.duskWhiteoutColor.copy(this.tmpHorizon).lerp(this.tmpZenith, 0.44)
    const whLuma =
      0.2126 * this.duskWhiteoutColor.r +
      0.7152 * this.duskWhiteoutColor.g +
      0.0722 * this.duskWhiteoutColor.b
    const minTwilightLuma = MathUtils.lerp(0.31, whLuma, daylightFactor)
    const lift = whLuma > 0.001 ? Math.max(1.0, minTwilightLuma / whLuma) : 1.0
    this.duskWhiteoutColor.multiplyScalar(lift)
    const blueShift = 1.0 - daylightFactor
    this.duskWhiteoutColor.lerp(
      this.tmpFog.setRGB(
        Math.min(1, whLuma * lift * (0.94 - blueShift * 0.14)),
        Math.min(1, whLuma * lift * (0.98 - blueShift * 0.02)),
        Math.min(1, whLuma * lift * (1.08 + blueShift * 0.24)),
      ),
      0.42 + blueShift * 0.24,
    )

    // Global twilight ambient tint applied to terrain, skis, and props as sun sets (protects warm beacons)
    this.twilightTint.setRGB(1, 1, 1).lerp(this.nightTintTarget, 1.0 - daylightFactor)

    // Sun direction tracks true elevation (including negative elevation below horizon)
    const elevRad = MathUtils.degToRad(sunElev)
    const azimuthRad = MathUtils.degToRad(38)
    const cosE = Math.cos(elevRad)
    this.sunDir.set(Math.sin(azimuthRad) * cosE, Math.sin(elevRad), -Math.cos(azimuthRad) * cosE).normalize()

    // Shadow-casting directional rig uses low grazing angle while sun is up, fading out completely after sunset
    const lightElevDeg = Math.max(sunElev + 5.0, 7.5)
    const lightElevRad = MathUtils.degToRad(lightElevDeg)
    const cosL = Math.cos(lightElevRad)
    const lightDirX = Math.sin(azimuthRad) * cosL
    const lightDirY = Math.sin(lightElevRad)
    const lightDirZ = -Math.cos(azimuthRad) * cosL

    // Drift cloud field with crosswind
    const windX = frame.windVec.x
    const skyDt = frame.motionComfort === false ? dt * .25 : dt
    this.windOffset.x += (.010 + .0016 * env.windStrength + .0013 * windX) * skyDt
    this.windOffset.y += (.115 + .014 * env.windStrength) * skyDt

    const camPos = frame.camera.position
    this.skyDome.position.copy(camPos)

    const focusZ = camPos.z - 26
    this.sunLight.target.position.set(camPos.x, camPos.y - 1.5, focusZ)
    this.sunLight.position.set(
      this.sunLight.target.position.x + lightDirX * 82,
      this.sunLight.target.position.y + lightDirY * 82,
      this.sunLight.target.position.z + lightDirZ * 82,
    )

    // Direct sun & cast shadows fade smoothly to zero once sun drops below horizon (smoothstep -6..4 deg)
    this.sunLight.color.copy(this.tmpSun).lerp(this.duskWhiteoutColor, (1 - sunVisibility) * 0.65)
    this.sunLight.intensity = MathUtils.lerp(0.55, 1.42, sunVisibility) * sunAboveHorizon
    this.sunLight.castShadow = this.shadowsRequested && sunAboveHorizon > 0.12 && effectiveWhiteout < 0.8

    // Hemisphere light shifts naturally to dusk/night sky tones and takes over after sunset
    this.hemiLight.color.copy(this.tmpZenith).lerp(this.duskWhiteoutColor, effectiveWhiteout * 0.65)
    this.hemiLight.groundColor
      .copy(this.snowShadowColor)
      .multiply(this.twilightTint)
      .lerp(this.duskWhiteoutColor, effectiveWhiteout * 0.45)
    this.hemiLight.intensity = MathUtils.lerp(0.45, 0.72, daylightFactor)

    const u = this.skyMaterial.uniforms
    u.uZenithColor.value.copy(this.tmpZenith)
    u.uHorizonColor.value.copy(this.tmpHorizon)
    u.uSunColor.value.copy(this.tmpSun)
    u.uWhiteoutColor.value.copy(this.duskWhiteoutColor)
    u.uSunDir.value.copy(this.sunDir)
    u.uWhiteout.value = effectiveWhiteout
    u.uTime.value = this.elapsed
    u.uWindOffset.value.copy(this.windOffset)
    u.uStormFactor.value = stormFactor
    u.uSunVisibility.value = sunVisibility
    u.uSunDiscVis.value = sunDiscVis
    u.uAfterglow.value = afterglow
    u.uDaylight.value = daylightFactor

    // Fog color matches dusk-aware horizon/whiteout; Acts 1-4 stay crisp (<20% wash at 30m),
    // while Act 6 storm gusts surge density up to 0.062..0.076 (~22-28m visibility)
    this.tmpFog.copy(this.tmpHorizon).lerp(this.duskWhiteoutColor, MathUtils.smoothstep(effectiveWhiteout, 0.12, 0.92) * 0.88)
    const gustPhase = this.elapsed * 0.85 + Math.sin(this.elapsed * 0.34) * 1.9 + frame.progress * 14.0
    const gustWave = 0.5 + 0.5 * Math.sin(gustPhase)
    const gustSpike = gustWave * gustWave // sharper gusts separated by brief calmer breaths
    // Only apply storm gust fog compression in Acts 5-6 (whiteout > 0.3) so Acts 1-4 stay crystal clear
    const stormSquallMask = MathUtils.smoothstep(effectiveWhiteout, 0.32, 0.86)
    const stormFogBoost = stormSquallMask * (0.018 + gustSpike * 0.036)
    const fogDensity = Math.max(env.sky.fog, env.sky.fog + stormFogBoost)

    this.fog.color.copy(this.tmpFog)
    this.fog.density = enabled ? fogDensity : 0

    if (enabled) {
      scene.background = this.tmpFog
    }

    this.state.env = env
    this.state.effectiveWhiteout = effectiveWhiteout
    this.state.fogColor.copy(this.tmpFog)
    this.state.whiteoutColor.copy(this.duskWhiteoutColor)
    this.state.twilightTint.copy(this.twilightTint)
    this.state.fogDensity = fogDensity
    this.state.sunDirection.copy(this.sunDir)
    this.state.sunVisibility = sunVisibility
    this.state.sunDiscVisibility = sunDiscVis
    this.state.daylightFactor = daylightFactor
    this.state.stormFactor = stormFactor
    this.state.saturation = env.sky.saturation
    return this.state
  }

  dispose(): void {
    this.detach()
    this.skyDome.geometry.dispose()
    this.skyMaterial.dispose()
    this.sunLight.dispose()
    this.hemiLight.dispose()
  }
}
