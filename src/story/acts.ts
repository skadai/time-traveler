// Six-act level data for The Last Five Miles (see docs/tech-spec.md §6).
// Pure data: the director reads it, world/spawner and render/atmosphere consume the interpolated values.

export type ObstacleKind =
  | 'sastrugi' // wind-carved ridge, jumpable
  | 'deepSnow' // slows the skier
  | 'blueIce' // low friction, weak steering
  | 'crevasse' // fall -> respawn at last safe point
  | 'snowBridge' // shortcut over a crevasse
  | 'crate' // abandoned gear
  | 'sledgeWreck'
  | 'flagGate' // tutorial / guidance flags

export interface ObstacleMix {
  kind: ObstacleKind
  /** expected count per 100 m of track */
  density: number
}

/**
 * Sky values are keyframes at each act's start and blend continuously to the next act
 * (the last act blends to NIGHTFALL). The run compresses the real ~2 h from late-afternoon
 * sun through sunset (Act 4) and civil twilight (Act 5) to near-dark storm (Act 6) at
 * 79°40'S in late March 1912. Fog is FogExp2 density: ~95 % obscured at 1.73 / fog metres
 * (Act 3 ~300 m, Act 4 ~150 m, Act 5 ~80 m, Act 6 ~50 m before storm gusts).
 */
export interface Sky {
  zenith: string // hex
  horizon: string
  sun: string
  /** sun elevation in degrees; negative once the sun has set */
  sunElevation: number
  /** exponential fog density (per metre) */
  fog: number
  /** 0..1 global saturation multiplier for the toon ramp */
  saturation: number
}

export type TriggerKind = 'dialogue' | 'branch' | 'pickup' | 'event' | 'music'

export interface Trigger {
  /** absolute progress 0..1 where the trigger fires */
  at: number
  kind: TriggerKind
  id: string
}

export interface Act {
  index: number
  id: string
  title: { zh: string; en: string }
  /** progress range [start, end) along the track */
  range: [number, number]
  /** design target time at normal pace (seconds since start) */
  targetTime: [number, number]
  /** crosswind strength range in m/s; direction comes from the track */
  wind: [number, number]
  whiteout: number
  obstacles: ObstacleMix[]
  sky: Sky
  triggers: Trigger[]
}

export const ACTS: Act[] = [
  {
    index: 0,
    id: 'depot',
    title: { zh: '最后的补给站', en: 'The Last Depot' },
    range: [0.0, 0.08],
    targetTime: [0, 20],
    wind: [0, 0],
    whiteout: 0,
    obstacles: [{ kind: 'flagGate', density: 1.2 }],
    sky: { zenith: '#BFD3E6', horizon: '#F6E3CF', sun: '#F2C9A0', sunElevation: 9, fog: 0.0012, saturation: 1.0 },
    triggers: [
      { at: 0.0, kind: 'dialogue', id: 'depot.briefing' },
      { at: 0.02, kind: 'event', id: 'tutorial.steer' },
      { at: 0.04, kind: 'event', id: 'tutorial.jump' },
      { at: 0.06, kind: 'event', id: 'tutorial.brake' },
    ],
  },
  {
    index: 1,
    id: 'sastrugi',
    title: { zh: '风蚀雪原', en: 'The Wind-Carved Plain' },
    range: [0.08, 0.27],
    targetTime: [20, 60],
    wind: [0, 2],
    whiteout: 0,
    obstacles: [
      { kind: 'sastrugi', density: 3.0 },
      { kind: 'deepSnow', density: 0.4 },
    ],
    sky: { zenith: '#C2CEE0', horizon: '#F6D9BC', sun: '#F3C08E', sunElevation: 8, fog: 0.001, saturation: 1.0 },
    triggers: [{ at: 0.09, kind: 'music', id: 'music.glide' }],
  },
  {
    index: 2,
    id: 'sledge',
    title: { zh: '被遗弃的雪橇', en: 'The Abandoned Sledge' },
    range: [0.27, 0.43],
    targetTime: [60, 95],
    wind: [2, 2],
    whiteout: 0.05,
    obstacles: [
      { kind: 'crate', density: 1.0 },
      { kind: 'sledgeWreck', density: 0.3 },
      { kind: 'sastrugi', density: 1.2 },
    ],
    sky: { zenith: '#B2BCD4', horizon: '#F1C7A2', sun: '#F0A774', sunElevation: 5, fog: 0.004, saturation: 0.95 },
    triggers: [
      { at: 0.33, kind: 'branch', id: 'branch.sledge' }, // right fork: dog + photo
      { at: 0.35, kind: 'pickup', id: 'pickup.photo' },
      { at: 0.36, kind: 'event', id: 'side.dog' }, // ski into the dog: stop and untie for 2.5 s
      { at: 0.38, kind: 'pickup', id: 'pickup.fuel' },
    ],
  },
  {
    index: 3,
    id: 'crevasse',
    title: { zh: '蓝色冰裂缝', en: 'The Blue Crevasses' },
    range: [0.43, 0.64],
    targetTime: [95, 140],
    wind: [3, 5],
    whiteout: 0.15,
    obstacles: [
      { kind: 'blueIce', density: 1.5 },
      { kind: 'crevasse', density: 0.8 },
      { kind: 'snowBridge', density: 0.2 },
    ],
    sky: { zenith: '#8F96B8', horizon: '#E8A583', sun: '#E8875A', sunElevation: 2, fog: 0.0095, saturation: 0.9 },
    triggers: [
      { at: 0.45, kind: 'event', id: 'sfx.iceCrack' },
      { at: 0.5, kind: 'branch', id: 'branch.snowBridge' }, // risky shortcut vs safe detour
    ],
  },
  {
    index: 4,
    id: 'stranger',
    title: { zh: '风雪中的陌生人', en: 'A Stranger in the Storm' },
    range: [0.64, 0.82],
    targetTime: [140, 180],
    wind: [5, 7],
    whiteout: 0.35,
    obstacles: [
      { kind: 'deepSnow', density: 1.0 },
      { kind: 'sastrugi', density: 0.8 },
    ],
    sky: { zenith: '#5E6889', horizon: '#9C95AA', sun: '#B68A82', sunElevation: -2.5, fog: 0.019, saturation: 0.6 },
    triggers: [
      { at: 0.68, kind: 'event', id: 'echo.oates.appear' },
      { at: 0.72, kind: 'event', id: 'echo.oates.vanish' },
      { at: 0.73, kind: 'branch', id: 'branch.footprints' },
      { at: 0.76, kind: 'pickup', id: 'pickup.watch' },
    ],
  },
  {
    index: 5,
    id: 'last500',
    title: { zh: '最后五百米', en: 'The Last Five Hundred Metres' },
    range: [0.82, 1.0],
    targetTime: [180, 220],
    wind: [6, 8],
    whiteout: 0.85,
    obstacles: [
      { kind: 'flagGate', density: 0.3 },
      { kind: 'deepSnow', density: 0.6 },
    ],
    sky: { zenith: '#414A64', horizon: '#6F7287', sun: '#7D7082', sunElevation: -5.5, fog: 0.026, saturation: 0.4 },
    triggers: [
      { at: 0.83, kind: 'music', id: 'music.fadeOut' },
      { at: 0.85, kind: 'event', id: 'dog.lead' }, // only if flags.dog
      { at: 1, kind: 'event', id: 'arrive.tentFlap' }, // reaching the flap opens the tent and delivers
    ],
  },
]

/** Blend width (in progress units) around each act boundary. */
export const ACT_BLEND = 0.02

export function actAt(progress: number): Act {
  const p = Math.min(Math.max(progress, 0), 0.999999)
  return ACTS.find((a) => p >= a.range[0] && p < a.range[1]) ?? ACTS[ACTS.length - 1]
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)

function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function rgbToHex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}
const lerpHex = (a: string, b: string, t: number) => {
  const A = hexToRgb(a),
    B = hexToRgb(b)
  return rgbToHex([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)])
}

export interface Environment {
  actIndex: number
  /** crosswind strength in m/s at this progress (midpoint of the act range, blended) */
  windStrength: number
  whiteout: number
  sky: Sky
}

/** Smoothly blended environment values at a given progress, for render/atmosphere and weather. */
export function environmentAt(progress: number): Environment {
  const act = actAt(progress)
  const i = act.index
  const windMid = (a: Act) => (a.wind[0] + a.wind[1]) / 2
  let other: Act | null = null,
    t = 0
  if (i > 0 && progress < act.range[0] + ACT_BLEND) {
    other = ACTS[i - 1]
    t = 0.5 - (progress - act.range[0]) / (2 * ACT_BLEND) // 0.5 at boundary -> 0 inside
  } else if (i < ACTS.length - 1 && progress > act.range[1] - ACT_BLEND) {
    other = ACTS[i + 1]
    t = 0.5 - (act.range[1] - progress) / (2 * ACT_BLEND)
  }
  // the sky moves continuously from this act's keyframe to the next one (sunset never jumps)
  const span = (progress - act.range[0]) / (act.range[1] - act.range[0])
  const sky = lerpSky(act.sky, ACTS[i + 1]?.sky ?? NIGHTFALL, Math.max(0, Math.min(1, span)))
  if (!other) return { actIndex: i, windStrength: windMid(act), whiteout: act.whiteout, sky }
  const k = smooth(Math.max(0, Math.min(1, t)))
  return {
    actIndex: i,
    windStrength: lerp(windMid(act), windMid(other), k),
    whiteout: lerp(act.whiteout, other.whiteout, k),
    sky,
  }
}

/** Where the last act's sky ends: storm dusk at the tent, close to dark. */
export const NIGHTFALL: Sky = {
  zenith: '#30374F', horizon: '#585C72', sun: '#5E5670', sunElevation: -8, fog: 0.03, saturation: 0.35,
}

function lerpSky(s: Sky, o: Sky, k: number): Sky {
  return {
    zenith: lerpHex(s.zenith, o.zenith, k),
    horizon: lerpHex(s.horizon, o.horizon, k),
    sun: lerpHex(s.sun, o.sun, k),
    sunElevation: lerp(s.sunElevation, o.sunElevation, k),
    fog: lerp(s.fog, o.fog, k),
    saturation: lerp(s.saturation, o.saturation, k),
  }
}
