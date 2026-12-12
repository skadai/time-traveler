export type QualityLevel = 'low' | 'medium' | 'high'

export const DEFAULT_QUALITY: QualityLevel = 'medium'

export interface QualityPreset {
  level: QualityLevel
  maxPixelRatio: number
  msaaSamples: number
  outlineEnabled: boolean
  /** Scale factor applied to the depth+normal pass resolution (0.75 cuts fill cost ~44%). */
  outlineScale: number
  shadowsEnabled: boolean
  shadowMapSize: number
  /** 0 = world-space tent aura only (zero fullscreen halo taps), 1 = fast 8-tap HDR bloom */
  beaconBloomMode: 0 | 1
  /** Multiplier on active snow particles (base 2600). */
  snowRatio: number
  /** Multiplier on active wind streaks (base 220). */
  streakRatio: number
}

export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  low: {
    level: 'low',
    maxPixelRatio: 1.0,
    msaaSamples: 0,
    outlineEnabled: false,
    outlineScale: 0.5,
    shadowsEnabled: false,
    shadowMapSize: 512,
    beaconBloomMode: 0,
    snowRatio: 0.26,
    streakRatio: 0.3,
  },
  medium: {
    level: 'medium',
    maxPixelRatio: 1.5,
    msaaSamples: 2,
    outlineEnabled: true,
    outlineScale: 1.0,
    shadowsEnabled: true,
    shadowMapSize: 768,
    beaconBloomMode: 0,
    snowRatio: 0.55,
    streakRatio: 0.6,
  },
  high: {
    level: 'high',
    maxPixelRatio: 2.0,
    msaaSamples: 4,
    outlineEnabled: true,
    outlineScale: 2.0,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    beaconBloomMode: 1,
    snowRatio: 1.0,
    streakRatio: 1.0,
  },
}

export function getQualityPreset(level: QualityLevel): QualityPreset {
  return QUALITY_PRESETS[level] ?? QUALITY_PRESETS[DEFAULT_QUALITY]
}
