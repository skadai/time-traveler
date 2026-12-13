import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toon } from './world'
import { prop } from './props'

// The harbour's sailing ships, sculpted in Blender (scripts/lampkeeper/props.py). The hull is modelled for a
// unit deck and stretched to each ship's width and length, so the walkable rectangle keeps its place. The
// colour strake and the sail band take the ship's own hue. The harbour's deck hulls and every sail switch
// to collapsed copies (the *Low meshes) beyond FAR metres, where planking and cloths are a few pixels wide.
const FAR = 20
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

function level(names: string[], hue: number, fit: (m: T.Mesh) => void) {
  const g = new T.Group()
  for (const n of names) { const m = piece(n, n.includes('Band') ? dye(hue) : plain); fit(m); g.add(m) }
  return g
}

/** jump: the harbour ships the player hops between get the blunt 'Deck' hull, whose ends (.55 of the
 *  normalised length) are pulled in to the deck planks, so nothing overhangs the gap or the landing. */
export function hull(w: number, length: number, hue: number, jump = false) {
  const k = jump ? 'Deck' : '', z = jump ? length / 1.1 : length
  const lod = new T.LOD(), fit = (m: T.Mesh) => m.scale.set(w, 1, z)
  lod.addLevel(level(['Hull' + k, 'HullBand' + k], hue, fit), 0)
  if (jump) lod.addLevel(level(['HullDeckLow', 'HullBandDeck'], hue, fit), FAR)
  return lod
}

/** Mast, yard and a sail bellied to port, stepped at x = mast. */
export function rig(mast: number, length: number, hue: number) {
  const g = new T.Group()
  g.position.x = mast
  g.add(piece('Mast', plain))
  const yard = piece('Yard', plain); yard.position.set(-.16, 8.42, 0); yard.scale.z = length * .64; g.add(yard)
  const fit = (m: T.Mesh) => { m.position.set(-.2, 0, -length * .03); m.scale.z = length * .6 }
  const sail = new T.LOD()
  sail.addLevel(level(['Sail', 'SailBand'], hue, fit), 0)
  sail.addLevel(level(['SailLow', 'SailBand'], hue, fit), FAR)
  g.add(sail)
  return g
}

export function bookChest() { return piece('BookChest', plain) }

/** Background fleets never come close: hull, mast, yard and sail collapsed into one silhouette mesh,
 *  with the ship's hue baked into the band, so each costs one draw per pass. Shared per size and hue. */
const fleet = new Map<string, T.BufferGeometry>()
export function farShip(w: number, length: number, hue: number, mast: number) {
  const key = [w, length, hue, mast].join()
  if (!fleet.has(key)) {
    const tint = new T.Color(hue), o = new T.Object3D()
    const part = (name: string, x: number, y: number, z: number, sx: number, sz: number, dyed = false) => {
      o.position.set(x, y, z); o.scale.set(sx, 1, sz); o.updateMatrix()
      const g = prop(name).geometry.clone().applyMatrix4(o.matrix)
      if (dyed) {
        const c = g.getAttribute('color')
        for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b)
      }
      return g
    }
    fleet.set(key, mergeGeometries([
      part('HullFar', 0, 0, 0, w, length / 1.1),
      part('MastFar', mast, 0, 0, 1, 1),
      part('Yard', mast - .16, 8.42, 0, 1, length * .64),
      part('SailFar', mast - .2, 0, -length * .03, 1, length * .6),
      part('SailBand', mast - .2, 0, -length * .03, 1, length * .6, true),
    ])!)
  }
  return new T.Mesh(fleet.get(key)!, plain)
}
