import {
  BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial,
  SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Material,
} from 'three'
import { createExpeditionTent } from './expedition-tent'

function paint(name: string, color: number, glow = 0) {
  const m = new MeshStandardMaterial({ color, flatShading: true, roughness: 0.88, emissive: glow })
  m.name = name
  return m
}

const dark = paint('leather', 0x493c3a)
const ochre = paint('canvas', 0xc3a47d)
const steel = paint('iron', 0x596575)
const white = paint('fur', 0xe5ddcc)
const orange = paint('flag', 0xb85032)
const brass = paint('brass', 0xe3ba59, 0x53340b)
const box = new BoxGeometry()
const ball = new IcosahedronGeometry(0.5, 1)
const pole = new CylinderGeometry(0.5, 0.5, 1, 6)

function part(parent: Group, geo: BufferGeometry, mat: Material, x: number, y: number, z: number,
  w: number, h: number, l: number) {
  const mesh = new Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, l)
  parent.add(mesh)
  return mesh
}

function rod(parent: Group, mat: Material, from: number[], to: number[], width: number) {
  const a = new Vector3(...from), b = new Vector3(...to)
  const line = b.clone().sub(a)
  const m = part(parent, pole, mat, 0, 0, 0, width, line.length(), width)
  m.position.copy(a).lerp(b, 0.5)
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), line.normalize())
  return m
}

export function pocketWatch() {
  const g = new Group()
  part(g, new SphereGeometry(0.5, 14, 8), brass, 0, 0, 0, 0.42, 0.42, 0.12)
  part(g, ball, white, 0, 0, 0.055, 0.34, 0.34, 0.06)
  const hands = new Group()
  hands.name = 'watchHands'
  rod(hands, dark, [0, 0, 0.094], [-0.07, 0.08, 0.094], 0.014)
  rod(hands, dark, [0, 0, 0.095], [0.1, 0.05, 0.095], 0.013)
  g.add(hands)
  part(g, new TorusGeometry(0.055, 0.014, 5, 12), brass, 0, 0.25, 0, 1, 1, 1)
  return g
}

export function photo() {
  const g = new Group()
  part(g, box, white, 0, 0, 0, 0.55, 0.39, 0.045)
  part(g, box, ochre, 0, 0, 0.028, 0.45, 0.29, 0.025)
  for (let i = -2; i <= 2; i++) part(g, ball, dark, i * 0.082, -0.02, 0.048, 0.07, 0.14, 0.025)
  return g
}

export function fuel() {
  const g = new Group()
  part(g, box, steel, 0, 0.36, 0, 0.44, 0.72, 0.32)
  part(g, box, orange, 0, 0.38, 0, 0.45, 0.18, 0.33)
  part(g, pole, dark, 0.09, 0.76, 0, 0.13, 0.1, 0.13)
  return g
}

export function campTent() {
  return createExpeditionTent()
}
