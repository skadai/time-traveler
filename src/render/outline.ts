import { PRINT_GLSL } from './print'
import {
  BufferGeometry,
  Color,
  DepthTexture,
  DoubleSide,
  Float32BufferAttribute,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshNormalMaterial,
  NearestFilter,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Object3D,
  type PerspectiveCamera,
  type TextureDataType,
  type WebGLRenderer,
} from 'three'
import { PALETTE } from './palette'
import { SPEED_LINES_GLSL } from './skiEffects'

const COMPOSITE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const COMPOSITE_FRAGMENT_SHADER = /* glsl */ `
  ${PRINT_GLSL}
  uniform sampler2D tColor;
  uniform sampler2D tNormal;
  uniform sampler2D tDepth;
  uniform vec2 uColorTexelSize;
  uniform vec2 uOutlineTexelSize;
  uniform float uCameraNear;
  uniform float uCameraFar;
  uniform float uLineWidth;
  uniform float uDepthThreshold;
  uniform float uNormalThreshold;
  uniform float uOutlineOpacity;
  uniform float uFogDensity;
  uniform float uWhiteout;
  uniform float uSaturation;
  uniform vec3 uInkColor;
  uniform vec3 uInkWhiteoutColor;
  uniform vec3 uWhiteoutColor;
  uniform vec3 uTwilightTint;
  uniform float uOutlineEnabled;
  uniform float uBeaconBloomMode;
  uniform float uAspect;
  uniform float uSpeedLines;
  uniform float uTime;
  uniform vec3 uSpeedFrostColor;

  varying vec2 vUv;

  ${SPEED_LINES_GLSL}

  float linearizeDepth(float rawDepth) {
    float z = rawDepth * 2.0 - 1.0;
    return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
  }

  float beaconWarmth(vec3 c) {
    float peak = max(c.r, max(c.g, c.b));
    float warm = clamp((c.r - c.b) * 2.1, 0.0, 1.0);
    return smoothstep(0.55, 1.05, peak) * smoothstep(0.28, 0.65, warm);
  }

  // Evaluates silhouette depth edge + rotation-invariant structural normal crease at one sub-pixel tap
  float evalOutlineTap(vec2 tapUv, out float outMinD) {
    float rdC = texture2D(tDepth, tapUv).r;
    float dC = rdC < 0.9998 ? linearizeDepth(rdC) : uCameraFar;

    // Distance-adaptive stroke width: ~2px bold ink near camera, ~1px crisp hairline in distance
    float distWidth = mix(uLineWidth * 1.38, uLineWidth * 0.58, smoothstep(5.0, 52.0, dC));
    vec2 halfStep = uColorTexelSize * (distWidth * 0.55);

    vec2 uv0 = tapUv + vec2(-halfStep.x, -halfStep.y);
    vec2 uv1 = tapUv + vec2( halfStep.x,  halfStep.y);
    vec2 uv2 = tapUv + vec2( halfStep.x, -halfStep.y);
    vec2 uv3 = tapUv + vec2(-halfStep.x,  halfStep.y);

    float rd0 = texture2D(tDepth, uv0).r;
    float rd1 = texture2D(tDepth, uv1).r;
    float rd2 = texture2D(tDepth, uv2).r;
    float rd3 = texture2D(tDepth, uv3).r;

    float minRaw = min(min(rd0, rd1), min(rd2, rd3));
    float maxRaw = max(max(rd0, rd1), max(rd2, rd3));
    if (minRaw >= 0.9997) {
      outMinD = uCameraFar;
      return 0.0;
    }

    float d0 = linearizeDepth(rd0);
    float d1 = linearizeDepth(rd1);
    float d2 = linearizeDepth(rd2);
    float d3 = linearizeDepth(rd3);
    float minD = min(min(d0, d1), min(d2, d3));
    outMinD = minD;

    // Grazing-angle threshold scaling eliminates broken dotted artifacts on distant flat snow slopes
    vec3 nC = texture2D(tNormal, tapUv).rgb * 2.0 - 1.0;
    float nLen = length(nC);
    float NdotV = nLen > 0.05 ? clamp(abs(nC.z / nLen), 0.0, 1.0) : 1.0;
    float grazingScale = mix(8.2, 1.0, pow(NdotV, 0.78));

    float dDiff1 = abs(d0 - d1) / max(min(d0, d1), 0.35);
    float dDiff2 = abs(d2 - d3) / max(min(d2, d3), 0.35);
    float depthGrad = sqrt(dDiff1 * dDiff1 + dDiff2 * dDiff2);
    float depthThresh = uDepthThreshold * grazingScale;
    float depthEdge = smoothstep(depthThresh, depthThresh * 1.65, depthGrad);

    // Rotation-invariant angular crease detector (1 - dot(nA, nB)): catches interior sastrugi ridges,
    // crevasse ice-wall facets, ice blocks, crate seams, and ski bevels cleanly
    float normalEdge = 0.0;
    if (maxRaw < 0.9997) {
      vec3 n0 = normalize(texture2D(tNormal, uv0).rgb * 2.0 - 1.0 + vec3(0.0, 0.0, 0.0001));
      vec3 n1 = normalize(texture2D(tNormal, uv1).rgb * 2.0 - 1.0 + vec3(0.0, 0.0, 0.0001));
      vec3 n2 = normalize(texture2D(tNormal, uv2).rgb * 2.0 - 1.0 + vec3(0.0, 0.0, 0.0001));
      vec3 n3 = normalize(texture2D(tNormal, uv3).rgb * 2.0 - 1.0 + vec3(0.0, 0.0, 0.0001));
      float ang1 = 1.0 - clamp(dot(n0, n1), -1.0, 1.0);
      float ang2 = 1.0 - clamp(dot(n2, n3), -1.0, 1.0);
      float crease = max(ang1, ang2);
      // Slightly stricter in the distance to keep horizon cliffs clean
      float creaseThresh = mix(uNormalThreshold, uNormalThreshold * 1.45, smoothstep(18.0, 90.0, minD));
      normalEdge = smoothstep(creaseThresh, creaseThresh * 1.7, crease);
    }

    return max(depthEdge, normalEdge * 0.88);
  }

  void main() {
    vec4 baseSample = texture2D(tColor, vUv);
    vec3 col = baseSample.rgb;

    float centerRawDepth = texture2D(tDepth, vUv).r;
    bool isSky = centerRawDepth >= 0.9996;

    // Lightweight optional 8-tap warm bloom ring ONLY for emissive beacons (Act 6 tent lantern / watch)
    vec3 warmHalo = vec3(0.0);
    if (uBeaconBloomMode > 0.5) {
      float radius = mix(4.5, 8.5, uWhiteout);
      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.78539816;
        vec2 dir = vec2(cos(ang), sin(ang));
        vec3 s = texture2D(tColor, vUv + dir * uColorTexelSize * radius).rgb;
        warmHalo += max(s - 0.95, 0.0) * beaconWarmth(s);
      }
      warmHalo *= 0.072;
    }

    float localBeacon = clamp(beaconWarmth(col) + length(warmHalo) * 0.85, 0.0, 1.0);

    // 4-sample rotated-grid supersampled (RGSS) ink outline evaluation — zero staircase jaggies
    float outlineMask = 0.0;
    if (uOutlineEnabled > 0.5) {
      float dA, dB, dC, dD;
      float eA = evalOutlineTap(vUv + vec2(-0.22, -0.36) * uColorTexelSize, dA);
      float eB = evalOutlineTap(vUv + vec2( 0.36, -0.22) * uColorTexelSize, dB);
      float eC = evalOutlineTap(vUv + vec2( 0.22,  0.36) * uColorTexelSize, dC);
      float eD = evalOutlineTap(vUv + vec2(-0.36,  0.22) * uColorTexelSize, dD);

      float aaEdge = (eA + eB + eC + eD) * 0.25;
      float minD = min(min(dA, dB), min(dC, dD));

      // Subtle near-field structural wood-grain / ice-facet color-seam ink (foreground skis & crevasse walls)
      if (minD < 14.0 && !isSky) {
        vec2 cStep = uColorTexelSize * 0.85;
        vec3 c0 = texture2D(tColor, vUv + vec2(-cStep.x, 0.0)).rgb;
        vec3 c1 = texture2D(tColor, vUv + vec2( cStep.x, 0.0)).rgb;
        vec3 c2 = texture2D(tColor, vUv + vec2(0.0, -cStep.y)).rgb;
        vec3 c3 = texture2D(tColor, vUv + vec2(0.0,  cStep.y)).rgb;
        float colGrad = max(length(c0 - c1), length(c2 - c3));
        // Only ink strong graphic seam boundaries on close props (skis < 3.5m) or sharp ice facets (< 14m)
        float skiRange = 1.0 - smoothstep(2.4, 3.8, minD);
        float nearSeam = smoothstep(0.11, 0.22, colGrad) * skiRange * 0.58;
        aaEdge = max(aaEdge, nearSeam);
      }

      if (aaEdge > 0.005) {
        // Distance-fog attenuation keeps foreground/midground ink razor sharp and uncluttered at horizon
        float fogFade = exp(-pow(minD * max(uFogDensity * 1.25, 0.0035), 1.65));
        float rangeFade = 1.0 - smoothstep(110.0, 215.0, minD);
        float whiteoutAtten = mix(1.0, 0.55, uWhiteout);
        outlineMask = aaEdge * fogFade * rangeFade * uOutlineOpacity * whiteoutAtten;
      }
    }

    // Apply continuous twilight darkening uniformly to all non-sky, non-beacon geometry (incl. flat-colored skis/ridges)
    if (!isSky) {
      vec3 duskMult = mix(uTwilightTint, vec3(1.0), localBeacon);
      col *= duskMult;
    }

    // Apply act saturation curve while protecting twilight blue chroma & Act 6 warm tent glow
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float twilightSafeSat = max(uSaturation, 0.68);
    float effectiveSat = mix(twilightSafeSat, 1.18, localBeacon);
    col = mix(vec3(luma), col, effectiveSat);

    // Dusk-tinted atmospheric whiteout veil ONLY in heavy Acts 5-6 storm (never washes out Acts 1-4!)
    float whiteoutVeil = smoothstep(0.38, 0.96, uWhiteout) * 0.20 * (1.0 - localBeacon * 0.92);
    col = mix(col, uWhiteoutColor, whiteoutVeil);

    // Composite razor-sharp anti-aliased comic ink lines LAST so glare/haze NEVER blurs or softens them
    vec3 inkCol = mix(uInkColor, uInkWhiteoutColor, uWhiteout * 0.45);
    col = inkContour(col, inkCol, outlineMask * (1.0 - localBeacon * 0.8));

    // Add radiant warm glow halo strictly from HDR beacons (Act 6 tent lantern)
    col += warmHalo * (1.0 + uWhiteout * 0.65);

    // Peripheral French-comic radial wind / speed lines at high glide speed
    if (uSpeedLines > 0.005) {
      vec4 sl = evalComicSpeedLines(vUv, uSpeedLines, uTime, uAspect, uSpeedFrostColor, inkCol);
      col = mix(col, sl.rgb, sl.a * (1.0 - localBeacon * 0.65));
    }
    // Gentle shoulder rolloff for HDR beacon highlights without dulling normal snow (#F4F1EC)
    col = col / (1.0 + max(col - 1.0, 0.0) * 0.62);

    gl_FragColor = vec4(paperFinish(col), 1.0);
    #include <colorspace_fragment>
  }
`

export interface OutlinePassConfig {
  lineWidth: number
  depthThreshold: number
  normalThreshold: number
  outlineOpacity: number
  outlineEnabled: boolean
  beaconBloomMode: 0 | 1
}

export interface OutlineFrameParams {
  camera: PerspectiveCamera
  fogDensity: number
  whiteout: number
  saturation: number
  whiteoutColor?: Color
  twilightTint?: Color
  sunDirection?: Vector3
  sunVisibility?: number
  speedLines?: number
  time?: number
}

const OUTLINE_MAX_RANGE = 225
const MAX_OUTLINE_WIDTH = 2560
const MAX_OUTLINE_HEIGHT = 1440

function computeOutlineDims(w: number, h: number, scale: number): [number, number] {
  let nw = Math.max(1, Math.round(w * scale))
  let nh = Math.max(1, Math.round(h * scale))
  if (nw > MAX_OUTLINE_WIDTH || nh > MAX_OUTLINE_HEIGHT) {
    const down = Math.min(MAX_OUTLINE_WIDTH / nw, MAX_OUTLINE_HEIGHT / nh)
    nw = Math.max(1, Math.round(nw * down))
    nh = Math.max(1, Math.round(nh * down))
  }
  return [nw, nh]
}

/**
 * Single-fullscreen-pass 2x-supersampled Depth + Normal anti-aliased ink outline & color grade compositor.
 * - Renders normal + hardware depth at up to 2x resolution (capped at 2560x1440) and downsamples via
 *   4-tap rotated-grid supersampling (RGSS) for crisp, anti-aliased ligne-claire ink lines with zero jaggies.
 * - Distance-adaptive stroke width (~2px foreground, ~1px distance) + rotation-invariant structural creases.
 * - Composites ink lines after color grading so haze/glow never blurs linework.
 */
export class OutlineCompositePass {
  private readonly colorType: TextureDataType
  private readonly maxSupportedSamples: number
  private colorTarget: WebGLRenderTarget
  private normalDepthTarget: WebGLRenderTarget
  private readonly normalMaterial: MeshNormalMaterial
  private readonly compositeScene: Scene
  private readonly compositeCamera: OrthographicCamera
  private readonly compositeMaterial: ShaderMaterial
  private readonly compositeQuad: Mesh
  private readonly hiddenBuffer: Object3D[] = []
  private readonly clearColor = new Color()
  private width = 1
  private height = 1
  private samples = 2
  private outlineScale = 1.0

  readonly config: OutlinePassConfig = {
    lineWidth: 1.4,
    depthThreshold: 0.105,
    normalThreshold: 0.145,
    outlineOpacity: 0.9,
    outlineEnabled: true,
    beaconBloomMode: 0,
  }

  constructor(
    renderer: WebGLRenderer,
    width: number,
    height: number,
    initialSamples = 2,
    initialOutlineScale = 1.0,
  ) {
    const canFloat =
      renderer.capabilities.isWebGL2 &&
      (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'))
    this.colorType = canFloat ? HalfFloatType : UnsignedByteType
    this.maxSupportedSamples = renderer.capabilities.isWebGL2 ? renderer.capabilities.maxSamples || 0 : 0
    this.samples = Math.min(initialSamples, this.maxSupportedSamples)
    this.outlineScale = Math.min(2.0, Math.max(0.5, initialOutlineScale))

    this.width = Math.max(1, Math.floor(width))
    this.height = Math.max(1, Math.floor(height))

    this.colorTarget = this.createColorTarget(this.width, this.height, this.samples)
    this.normalDepthTarget = this.createNormalDepthTarget(this.width, this.height, this.outlineScale)

    this.normalMaterial = new MeshNormalMaterial({ side: DoubleSide })

    this.compositeScene = new Scene()
    this.compositeCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const triGeo = new BufferGeometry()
    triGeo.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    triGeo.setAttribute('uv', new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))

    this.compositeMaterial = new ShaderMaterial({
      vertexShader: COMPOSITE_VERTEX_SHADER,
      fragmentShader: COMPOSITE_FRAGMENT_SHADER,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        tColor: { value: this.colorTarget.texture },
        tNormal: { value: this.normalDepthTarget.texture },
        tDepth: { value: this.normalDepthTarget.depthTexture },
        uColorTexelSize: { value: new Vector2(1 / this.width, 1 / this.height) },
        uOutlineTexelSize: {
          value: new Vector2(1 / this.normalDepthTarget.width, 1 / this.normalDepthTarget.height),
        },
        uCameraNear: { value: 0.08 },
        uCameraFar: { value: OUTLINE_MAX_RANGE },
        uLineWidth: { value: this.config.lineWidth },
        uDepthThreshold: { value: this.config.depthThreshold },
        uNormalThreshold: { value: this.config.normalThreshold },
        uOutlineOpacity: { value: this.config.outlineOpacity },
        uFogDensity: { value: 0.0012 },
        uWhiteout: { value: 0 },
        uSaturation: { value: 1 },
        uInkColor: { value: new Color(PALETTE.ink) },
        uInkWhiteoutColor: { value: new Color(PALETTE.inkWhiteout) },
        uWhiteoutColor: { value: new Color(PALETTE.whiteoutHaze) },
        uTwilightTint: { value: new Color('#FFFFFF') },
        uOutlineEnabled: { value: 1 },
        uBeaconBloomMode: { value: this.config.beaconBloomMode },
        uAspect: { value: this.width / Math.max(this.height, 1) },
        uSpeedLines: { value: 0 },
        uTime: { value: 0 },
        uSpeedFrostColor: { value: new Color('#FAF8F4') },
      },
    })

    this.compositeQuad = new Mesh(triGeo, this.compositeMaterial)
    this.compositeQuad.frustumCulled = false
    this.compositeScene.add(this.compositeQuad)
  }

  private createColorTarget(w: number, h: number, samples: number): WebGLRenderTarget {
    return new WebGLRenderTarget(w, h, {
      type: this.colorType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      samples,
      depthBuffer: true,
    })
  }

  private createNormalDepthTarget(w: number, h: number, scale: number): WebGLRenderTarget {
    const [nw, nh] = computeOutlineDims(w, h, scale)
    const depthTexture = new DepthTexture(nw, nh, UnsignedIntType)
    depthTexture.minFilter = NearestFilter
    depthTexture.magFilter = NearestFilter

    return new WebGLRenderTarget(nw, nh, {
      type: UnsignedByteType,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      samples: 0,
      depthBuffer: true,
      depthTexture,
    })
  }

  setRenderQuality(msaaSamples: number, outlineScale: number, beaconBloomMode: 0 | 1): void {
    const clampedSamples = Math.min(Math.max(0, msaaSamples), this.maxSupportedSamples)
    const clampedScale = Math.min(2.0, Math.max(0.5, outlineScale))
    this.config.beaconBloomMode = beaconBloomMode

    if (clampedSamples !== this.samples) {
      this.samples = clampedSamples
      this.colorTarget.dispose()
      this.colorTarget = this.createColorTarget(this.width, this.height, this.samples)
    }

    if (Math.abs(clampedScale - this.outlineScale) > 0.01) {
      this.outlineScale = clampedScale
      this.normalDepthTarget.depthTexture?.dispose()
      this.normalDepthTarget.dispose()
      this.normalDepthTarget = this.createNormalDepthTarget(this.width, this.height, this.outlineScale)
      this.compositeMaterial.uniforms.uOutlineTexelSize.value.set(
        1 / this.normalDepthTarget.width,
        1 / this.normalDepthTarget.height,
      )
    }
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width))
    const h = Math.max(1, Math.floor(height))
    if (w === this.width && h === this.height) return
    this.width = w
    this.height = h
    this.colorTarget.setSize(w, h)
    const [nw, nh] = computeOutlineDims(w, h, this.outlineScale)
    this.normalDepthTarget.setSize(nw, nh)
    this.compositeMaterial.uniforms.uColorTexelSize.value.set(1 / w, 1 / h)
    this.compositeMaterial.uniforms.uOutlineTexelSize.value.set(1 / nw, 1 / nh)
  }

  render(renderer: WebGLRenderer, scene: Scene, params: OutlineFrameParams): void {
    const prevTarget = renderer.getRenderTarget()
    const prevOverride = scene.overrideMaterial
    const prevBackground = scene.background
    const prevFog = scene.fog
    renderer.getClearColor(this.clearColor)
    const prevClearAlpha = renderer.getClearAlpha()

    // Pass 1: Color render into MSAA target
    renderer.setRenderTarget(this.colorTarget)
    renderer.clear(true, true, false)
    renderer.render(scene, params.camera)

    // Pass 2: Supersampled Normal + Hardware Depth pre-pass (skipping sky dome, snow particles, aura & far geometry)
    const outlineFar = Math.min(params.camera.far, OUTLINE_MAX_RANGE)
    if (this.config.outlineEnabled) {
      this.hiddenBuffer.length = 0
      scene.traverse((obj) => {
        if (obj.visible && obj.userData?.noOutline) {
          obj.visible = false
          this.hiddenBuffer.push(obj)
        }
      })

      const prevFar = params.camera.far
      const clampFar = prevFar > outlineFar + 1
      if (clampFar) {
        params.camera.far = outlineFar
        params.camera.updateProjectionMatrix()
      }

      scene.overrideMaterial = this.normalMaterial
      scene.background = null
      scene.fog = null

      renderer.setRenderTarget(this.normalDepthTarget)
      renderer.setClearColor(0x000000, 0)
      renderer.clear(true, true, false)
      renderer.render(scene, params.camera)

      if (clampFar) {
        params.camera.far = prevFar
        params.camera.updateProjectionMatrix()
      }

      scene.overrideMaterial = prevOverride
      scene.background = prevBackground
      scene.fog = prevFog
      renderer.setClearColor(this.clearColor, prevClearAlpha)

      for (let i = 0; i < this.hiddenBuffer.length; i++) {
        this.hiddenBuffer[i].visible = true
      }
      this.hiddenBuffer.length = 0
    }

    // Pass 3 (Single Fullscreen Post Pass): 4-tap RGSS ink outlines + twilight grade + dusk whiteout veil
    const u = this.compositeMaterial.uniforms
    u.tColor.value = this.colorTarget.texture
    u.tNormal.value = this.normalDepthTarget.texture
    u.tDepth.value = this.normalDepthTarget.depthTexture
    u.uCameraNear.value = params.camera.near
    u.uCameraFar.value = outlineFar
    u.uLineWidth.value = this.config.lineWidth
    u.uDepthThreshold.value = this.config.depthThreshold
    u.uNormalThreshold.value = this.config.normalThreshold
    u.uOutlineOpacity.value = this.config.outlineOpacity
    u.uFogDensity.value = params.fogDensity
    u.uWhiteout.value = params.whiteout
    u.uSaturation.value = params.saturation
    if (params.whiteoutColor) {
      u.uWhiteoutColor.value.copy(params.whiteoutColor)
    }
    if (params.twilightTint) {
      u.uTwilightTint.value.copy(params.twilightTint)
    } else {
      u.uTwilightTint.value.setRGB(1, 1, 1)
    }
    u.uOutlineEnabled.value = this.config.outlineEnabled ? 1 : 0
    u.uBeaconBloomMode.value = this.config.beaconBloomMode
    u.uAspect.value = this.width / Math.max(this.height, 1)
    u.uSpeedLines.value = params.speedLines ?? 0
    u.uTime.value = params.time ?? 0

    renderer.setRenderTarget(prevTarget)
    renderer.render(this.compositeScene, this.compositeCamera)
  }

  dispose(): void {
    this.colorTarget.dispose()
    this.normalDepthTarget.depthTexture?.dispose()
    this.normalDepthTarget.dispose()
    this.normalMaterial.dispose()
    this.compositeQuad.geometry.dispose()
    this.compositeMaterial.dispose()
  }
}
