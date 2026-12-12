import {
  PCFShadowMap,
  SRGBColorSpace,
  Vector2,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type Vector3,
  type WebGLRenderer,
} from 'three'
import { AtmosphereSystem } from './atmosphere'
import { OutlineCompositePass } from './outline'
import {
  DEFAULT_QUALITY,
  getQualityPreset,
  type QualityLevel,
} from './quality'
import { SceneToonStylizer, TOON_GLOBAL_UNIFORMS } from './toon'
import { SkiEffectsSystem } from './skiEffects'
import { WeatherSystem } from './weather'

export interface FrameContext {
  dt: number
  progress: number // 0..1
  actIndex: number // 0..5
  windVec: Vector3 // world axes, metres per second
  whiteout: number // 0..1
  camera: PerspectiveCamera
  sprayOrigin?: Object3D
  /** Optional v2 gameplay telemetry (inferred from camera kinematics when omitted). */
  speed?: number
  lateralVel?: number
  altitude?: number
  braking?: boolean
  surface?: string
  motionComfort?: boolean
  directScene?: boolean
}

export interface RenderPipelineOptions {
  /** Quality tier preset ('low' | 'medium' | 'high', default 'medium'). */
  quality?: QualityLevel
  /** Toggle entire stylized pipeline (false = raw Three.js greybox render for A/B comparison). */
  styleEnabled?: boolean
  /** Override screen-space ink outlines independently of the quality preset. */
  outlineEnabled?: boolean
  /** Toggle GPU snow particles and wind streaks independently. */
  weatherEnabled?: boolean
  /** Comic ink outline thickness in render pixels (default 1.35). */
  lineWidth?: number
  /** Ink outline opacity before distance/whiteout attenuation (default 0.86). */
  outlineOpacity?: number
}

export interface RenderPipeline {
  render(scene: Scene, frame: FrameContext): void
  resize(width: number, height: number): void
  setQuality(level: QualityLevel): void
  getQuality(): QualityLevel
  setStyleEnabled(enabled: boolean): void
  setOptions(options: RenderPipelineOptions): void
  getOptions(): Required<RenderPipelineOptions>
  dispose(): void
}

/**
 * Encapsulates Three.js WebGL2 stylized rendering for The Last Five Miles:
 * - Three quality tiers ('low' | 'medium' | 'high', default 'medium')
 *   - low: single-pass direct render (no MSAA, no offscreen targets, no shadows, 26% snow)
 *   - medium: 1.5x DPR cap, 2x MSAA, 0.75x outline depth/normal pass, 512px lavender shadows, 55% snow
 *   - high: 2x DPR cap, 4x MSAA, full-res outline pass, 1024px shadows, HDR beacon bloom, 100% snow
 * - Procedural 6-act polar sky dome, lighting rig, and exponential distance fog
 * - GPU snow particles & crosswind spindrift streaks responding to windVec
 * - Act 6 warm tent lantern backlighting + distant whiteout scatter aura
 * - Procedural sastrugi lavender snow shadows, glossy blue ice sheen, and crevasse depth gradients
 */
export function createRenderPipeline(
  renderer: WebGLRenderer,
  initialOptions?: RenderPipelineOptions,
): RenderPipeline {
  renderer.outputColorSpace = SRGBColorSpace
  renderer.shadowMap.type = PCFShadowMap
  renderer.autoClear = false

  const initialQuality: QualityLevel = initialOptions?.quality ?? DEFAULT_QUALITY
  let preset = getQualityPreset(initialQuality)

  const drawingSize = new Vector2()
  const cssSize = new Vector2()

  const atmosphere = new AtmosphereSystem()
  const weather = new WeatherSystem()
  const skiEffects = new SkiEffectsSystem()
  const stylizer = new SceneToonStylizer()

  function applyPixelRatioCap(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio)
    if (Math.abs(renderer.getPixelRatio() - dpr) > 0.01) {
      renderer.getSize(cssSize)
      renderer.setPixelRatio(dpr)
      if (cssSize.x > 0 && cssSize.y > 0) {
        renderer.setSize(cssSize.x, cssSize.y, false)
      }
    }
  }

  applyPixelRatioCap()
  renderer.getDrawingBufferSize(drawingSize)
  const initW = Math.max(1, drawingSize.x || window.innerWidth || 1280)
  const initH = Math.max(1, drawingSize.y || window.innerHeight || 720)

  const outlinePass = new OutlineCompositePass(
    renderer,
    initW,
    initH,
    preset.msaaSamples,
    preset.outlineScale,
  )

  const options: Required<RenderPipelineOptions> = {
    quality: initialQuality,
    styleEnabled: initialOptions?.styleEnabled ?? true,
    outlineEnabled: initialOptions?.outlineEnabled ?? preset.outlineEnabled,
    weatherEnabled: initialOptions?.weatherEnabled ?? true,
    lineWidth: initialOptions?.lineWidth ?? outlinePass.config.lineWidth,
    outlineOpacity: initialOptions?.outlineOpacity ?? outlinePass.config.outlineOpacity,
  }

  let outlineExplicitOverride: boolean | null =
    initialOptions?.outlineEnabled !== undefined ? initialOptions.outlineEnabled : null
  let lastStylizeChildren = -1
  let stylizeCounter = 0
  let forceStylize = true
  let elapsed = 0

  function applyQualityPreset(level: QualityLevel): void {
    preset = getQualityPreset(level)
    options.quality = preset.level
    if (outlineExplicitOverride === null) {
      options.outlineEnabled = preset.outlineEnabled
    }

    applyPixelRatioCap()
    renderer.shadowMap.enabled = options.styleEnabled && preset.shadowsEnabled
    atmosphere.setShadowQuality(preset.shadowsEnabled, preset.shadowMapSize)
    weather.setQualityScale(preset.snowRatio, preset.streakRatio)
    skiEffects.setQualityScale(preset.level === 'low' ? 0.45 : preset.level === 'medium' ? 0.75 : 1.0)
    outlinePass.setRenderQuality(preset.msaaSamples, preset.outlineScale, preset.beaconBloomMode)
    forceStylize = true
    syncSize()
  }

  function syncSize(width?: number, height?: number): void {
    applyPixelRatioCap()
    if (width !== undefined && height !== undefined) {
      const dpr = renderer.getPixelRatio()
      outlinePass.resize(Math.max(1, Math.round(width * dpr)), Math.max(1, Math.round(height * dpr)))
      return
    }
    renderer.getDrawingBufferSize(drawingSize)
    if (drawingSize.x > 0 && drawingSize.y > 0) {
      outlinePass.resize(drawingSize.x, drawingSize.y)
    }
  }

  applyQualityPreset(initialQuality)

  const pipeline: RenderPipeline = {
    render(scene: Scene, frame: FrameContext) {
      syncSize()

      const dt = Math.min(Math.max(frame.dt || 0, 0), 0.05)
      elapsed += dt

      const atmo = atmosphere.update(scene, frame, options.styleEnabled)
      const isDirectRender = frame.directScene || (!options.outlineEnabled && preset.beaconBloomMode === 0)
      TOON_GLOBAL_UNIFORMS.uGlobalWhiteout.value = atmo.effectiveWhiteout
      TOON_GLOBAL_UNIFORMS.uGlobalTime.value = elapsed
      TOON_GLOBAL_UNIFORMS.uGlobalSunVisibility.value = atmo.sunVisibility
      TOON_GLOBAL_UNIFORMS.uGlobalDaylight.value = atmo.daylightFactor
      TOON_GLOBAL_UNIFORMS.uGlobalTwilightTint.value.copy(atmo.twilightTint)
      TOON_GLOBAL_UNIFORMS.uToonDirectTwilight.value = isDirectRender ? 1 : 0

      weather.attach(scene)
      weather.setVisible(options.styleEnabled && options.weatherEnabled)
      if (options.styleEnabled && options.weatherEnabled) {
        weather.update(frame)
      }

      renderer.getDrawingBufferSize(drawingSize)
      const bufH = Math.max(1, drawingSize.y || window.innerHeight || 720)
      const bufW = Math.max(1, drawingSize.x || window.innerWidth || 1280)
      skiEffects.attach(scene)
      skiEffects.setVisible(options.styleEnabled)
      const daylight = Math.max(0, Math.min(1, (atmo.env.sky.sunElevation + 7.2) / 9.4))
      const skiFx = skiEffects.update(frame, bufH, renderer.getPixelRatio(), daylight, options.styleEnabled)

      if (!options.styleEnabled) {
        stylizer.restore()
        forceStylize = true
        renderer.shadowMap.enabled = false
        renderer.setRenderTarget(null)
        renderer.clear(true, true, false)
        renderer.render(scene, frame.camera)
        return
      }

      renderer.shadowMap.enabled = preset.shadowsEnabled
      const childCount = scene.children.length
      if (forceStylize || childCount !== lastStylizeChildren || stylizeCounter++ % 30 === 0) {
        stylizer.apply(scene, preset.shadowsEnabled)
        lastStylizeChildren = childCount
        forceStylize = false
      }

      // Low quality (or outlines explicitly off with no bloom): direct single-pass render to screen
      if (isDirectRender) {
        renderer.setRenderTarget(null)
        renderer.clear(true, true, false)
        renderer.render(scene, frame.camera)
        skiEffects.renderDirectSpeedLines(renderer, bufW / bufH, elapsed)
        return
      }

      outlinePass.config.outlineEnabled = options.outlineEnabled
      outlinePass.config.lineWidth = options.lineWidth
      outlinePass.config.outlineOpacity = options.outlineOpacity

      outlinePass.render(renderer, scene, {
        camera: frame.camera,
        fogDensity: atmo.fogDensity,
        whiteout: atmo.effectiveWhiteout,
        saturation: atmo.saturation,
        whiteoutColor: atmo.whiteoutColor,
        twilightTint: atmo.twilightTint,
        sunDirection: atmo.sunDirection,
        sunVisibility: atmo.sunVisibility,
        speedLines: skiFx.speedLineIntensity,
        time: elapsed,
      })
    },

    resize(width: number, height: number) {
      syncSize(width, height)
    },

    setQuality(level: QualityLevel) {
      outlineExplicitOverride = null
      applyQualityPreset(level)
    },

    getQuality() {
      return options.quality
    },

    setStyleEnabled(enabled: boolean) {
      options.styleEnabled = enabled
      forceStylize = true
      if (!enabled) stylizer.restore()
    },

    setOptions(next: RenderPipelineOptions) {
      if (next.quality !== undefined) {
        outlineExplicitOverride = null
        applyQualityPreset(next.quality)
      }
      if (next.styleEnabled !== undefined) {
        options.styleEnabled = next.styleEnabled
        forceStylize = true
        if (!next.styleEnabled) stylizer.restore()
      }
      if (next.outlineEnabled !== undefined) {
        outlineExplicitOverride = next.outlineEnabled
        options.outlineEnabled = next.outlineEnabled
      }
      if (next.weatherEnabled !== undefined) options.weatherEnabled = next.weatherEnabled
      if (next.lineWidth !== undefined) options.lineWidth = next.lineWidth
      if (next.outlineOpacity !== undefined) options.outlineOpacity = next.outlineOpacity
    },

    getOptions() {
      return { ...options }
    },

    dispose() {
      stylizer.dispose()
      outlinePass.dispose()
      skiEffects.dispose()
      weather.dispose()
      atmosphere.dispose()
    },
  }

  if (import.meta.env.DEV) {
    Object.assign(window, { __renderPipeline: pipeline, __renderRenderer: renderer })
  }

  return pipeline
}

export { DEFAULT_QUALITY, QUALITY_PRESETS, getQualityPreset, type QualityLevel, type QualityPreset } from './quality'
export { PALETTE, paletteColor, type PaletteKey } from './palette'
export {
  createBacklitTentCanvasMaterial,
  createBlueIceMaterial,
  createCanvasMaterial,
  createCrevasseMaterial,
  createDeepSnowMaterial,
  createMetalMaterial,
  createRustAccentMaterial,
  createSastrugiMaterial,
  createSnowMaterial,
  createTentGlowMaterial,
  createToonMaterial,
  createToonMaterialSet,
  createWatchGlowMaterial,
  createWoodMaterial,
  getToonGradientMap,
  type ToonBandCount,
  type ToonMaterialOptions,
  type ToonMaterialSet,
  type ToonSurfaceEffect,
} from './toon'
export { AtmosphereSystem, type AtmosphereState } from './atmosphere'
export { SkiEffectsSystem, type SkiEffectsState } from './skiEffects'
export { WeatherSystem, type Weather } from './weather'
