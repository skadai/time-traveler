import * as T from 'three'
import { toon } from './world'
import { prop } from './props'

// The harbour's sailing ships, sculpted in Blender (scripts/lampkeeper/props.py). The hull is modelled for a
// unit deck and stretched to each ship's width and length, so the walkable rectangle keeps its place. The
// colour strake and the sail band take the ship's own hue.
const plain = toon({ vertexColors: true, side: T.DoubleSide })
const dyed = new Map<number, T.Material>()
function dye(hue: number) {
  if (!dyed.has(hue)) dyed.set(hue, toon({ vertexColors: true, side: T.DoubleSide, color: hue }))
  return dyed.get(hue)!
}
function piece(name: string, material: T.Material) {
  const m = prop(name)
  m.material = material
  return m
}

export function hull(w: number, length: number, hue: number) {
  const g = new T.Group()
  for (const m of [piece('Hull', plain), piece('HullBand', dye(hue))]) { m.scale.set(w, 1, length); g.add(m) }
  return g
}

/** Mast, yard and a sail bellied to port, stepped at x = mast. */
export function rig(mast: number, length: number, hue: number) {
  const g = new T.Group()
  g.position.x = mast
  g.add(piece('Mast', plain))
  const yard = piece('Yard', plain); yard.position.set(-.16, 8.42, 0); yard.scale.z = length * .64; g.add(yard)
  for (const m of [piece('Sail', plain), piece('SailBand', dye(hue))]) {
    m.position.set(-.2, 0, -length * .03); m.scale.z = length * .6; g.add(m)
  }
  return g
}

export function bookChest() { return piece('BookChest', plain) }
