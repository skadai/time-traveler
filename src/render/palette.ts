import { Color } from 'three'

/**
 * Official 1912 Antarctic French ligne-claire color baseline.
 * Mirrors docs/art-direction.md and art/concepts/01-06.
 */
export const PALETTE = {
  snowLit: '#F4F1EC',
  snowShadow: '#B9B4D6',
  deepSnowLit: '#E7E6F0',
  deepSnowShadow: '#A6A2C9',
  sky: '#C9D8E8',
  sunPeach: '#F2C9A0',
  blueIce: '#6FC3DD',
  blueIceHighlight: '#D9F4FC',
  crevasseDeep: '#2F6F9A',
  crevasseAbyss: '#193C59',
  ink: '#3A3550',
  inkWhiteout: '#7C7A94',
  canvas: '#CDBB97',
  canvasShadow: '#8B7F78',
  wood: '#8A5A3B',
  woodShadow: '#573B3A',
  rustOrange: '#C0583A',
  rustShadow: '#7A3837',
  tentGlow: '#F5A04A',
  watchGlow: '#F8CE6E',
  whiteoutHaze: '#DDDCE5',
  metal: '#6E7482',
  metalShadow: '#424457',
} as const

export type PaletteKey = keyof typeof PALETTE

export function paletteColor(key: PaletteKey): Color {
  return new Color(PALETTE[key])
}
