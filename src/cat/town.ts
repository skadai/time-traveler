// Petite France, Strasbourg, at night. Every house is baked into a few vertex-coloured meshes
// with the same pigment shader as the winter chapters. Collision lives in course.ts.
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { Paint, round, roof as pyramid } from '../pardon/paint'
import { pigment, wash } from '../winter/pigment'

import { A, B, floors, windowAt, WALKABLE, chimneyOf, type HouseOpts } from './course'

// Triangular prism, base on y=0, apex at y=1, extruded along z.
const prism = (() => {
  const a = [-.5, 0], b = [.5, 0], c = [0, 1], p: number[] = []
  const tri = (u: number[], v: number[], w: number[], z: number) => p.push(u[0], u[1], z, v[0], v[1], z, w[0], w[1], z)
  const quad = (u: number[], v: number[]) => p.push(u[0], u[1], .5, v[0], v[1], .5, v[0], v[1], -.5, u[0], u[1], .5, v[0], v[1], -.5, u[0], u[1], -.5)
  tri(a, b, c, .5); tri(a, c, b, -.5); quad(b, a); quad(c, b); quad(a, c)
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g
})()

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const PLASTER = [0xf0dfbd, 0xeacba0, 0xf2d6b5, 0xdcc4a2, 0xe9c59b, 0xe6b8a0, 0xcfd2b2, 0xf1e6cf]
const SHUTTER = [0x4f6d84, 0x7c3b2e, 0x51704b, 0x3f4f74, 0x8b6a3a]
const TIMBER = 0x4a2e22, STONE = 0xb27c68, LEDGE = 0xcda88a, TILE = [0x9e4a34, 0x8f4332, 0xa95a3d, 0x974a3b], RIDGE = 0x6e3428
const LIT = 0xffa454, DARK = 0x29324f, FLOWER = [0xc8463a, 0xe6a43c, 0xd86a8e]

export function buildTown(scene: T.Scene) {
  const chunks = new Map<number, Paint>()
  const at = (z: number) => { const k = Math.floor(-z / 36); let p = chunks.get(k); if (!p) chunks.set(k, p = new Paint()); return p }
  const animated: ((t: number, beat: number) => void)[] = []

  function slab(p: Paint, c: number, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) {
    p.b(c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  }

  function house(cx: number, z0: number, z1: number, eave: number, o: HouseOpts = {}) {
    const { w = 8, pitch = .85, n = 0, chimney = true, stork = false, walk = true } = o
    const p = at((z0 + z1) / 2), hw = w / 2, ridge = eave + hw * pitch, d = z1 - z0, zc = (z0 + z1) / 2
    const plaster = PLASTER[n % PLASTER.length], shutter = SHUTTER[(n * 3 + 1) % SHUTTER.length]
    const fine = walk || cx === B
    // Walls: sandstone ground floor, plaster above, gable prism under the roof.
    slab(p, STONE, cx - hw - .06, cx + hw + .06, z0 - .06, z1 + .06, 0, 2.6)
    slab(p, plaster, cx - hw, cx + hw, z0, z1, 2.6, eave)
    // Inset under the tile slabs so the plaster never z-fights with the roof.
    p.part(prism, plaster, cx, eave, zc, w - .24, (hw - .12) * pitch, d)
    // Timber frame and windows on both long sides.
    const storeys = Math.max(1, Math.round((eave - 2.6) / 2.3)), hs = (eave - 2.6) / storeys
    const bays = Math.max(2, Math.round(d / 2.3)), bw = d / bays
    for (const s of [-1, 1]) {
      const xf = cx + s * hw, xo = xf + s * .04
      if (!fine && s * cx > 0) continue // far side of the background rows is never seen
      for (let k = 0; k <= storeys; k++) slab(p, TIMBER, xo - .05, xo + .05, z0, z1, 2.6 + k * hs - .09, 2.6 + k * hs + .09)
      for (let b = 0; b <= bays; b++) slab(p, TIMBER, xo - .05, xo + .05, z0 + b * bw - .08, z0 + b * bw + .08, 2.6, eave)
      for (let k = 0; k < storeys; k++) for (let b = 0; b < bays; b++) {
        const y = 2.6 + k * hs, zb = z0 + b * bw + bw / 2, seed = n * 91 + k * 13 + b * 7 + (s > 0 ? 5 : 0)
        const lit = hash(seed) < (walk ? .62 : .57), wy = y + hs * .55, wh = Math.min(1.15, hs * .48), ww = Math.min(.78, bw * .4)
        p.b(lit ? LIT : DARK, xf + s * .02, wy, zb, .06, wh, ww)
        if (fine) {
          p.b(TIMBER, xo + s * .02, wy, zb, .05, wh, .05)
          p.b(TIMBER, xo + s * .02, wy + wh * .12, zb, .05, .05, ww)
          p.b(LEDGE, xo + s * .05, wy - wh / 2 - .04, zb, .14, .08, ww + .2)
          if (hash(seed + 3) < .7) for (const side of [-1, 1]) p.b(shutter, xo + s * .03, wy, zb + side * (ww / 2 + .2), .05, wh + .04, .36)
          // St Andrew's cross under the window and a brace beside it, as in Alsatian half-timbering.
          const ch = hs * .55 - wh / 2 - .15, cy = y + .09 + ch / 2, len = Math.hypot(ch, ww), ang = Math.atan2(ww, ch)
          if (ch > .3) for (const side of [-1, 1]) p.b(TIMBER, xo, cy, zb, .08, len, .09, side * ang)
          if (b === 0 || b === bays - 1) { const zz = b === 0 ? z0 + bw * .14 : z1 - bw * .14; p.b(TIMBER, xo, y + hs / 2, zz, .08, hs * 1.05, .09, (b === 0 ? -1 : 1) * .38) }
          if (walk && hash(seed + 9) < .45) {
            p.b(0x4d6a34, xo + s * .14, wy - wh / 2 - .17, zb, .2, .16, ww + .1)
            for (let f = 0; f < 4; f++) p.o(FLOWER[(seed + f) % 3], xo + s * .2, wy - wh / 2 - .06, zb - ww / 2 + .08 + f * (ww - .06) / 3, .13, .11, .13)
          }
        }
      }
      // Ground floor: door and a small arched shop window.
      if (fine) {
        p.b(0x5b3a26, xf + s * .05, 1.05, zc - bw * .3, .1, 2.1, 1.0)
        p.b(0x8f5d4b, xf + s * .08, 2.16, zc - bw * .3, .1, .14, 1.2)
        p.b(hash(n + s) < .5 ? LIT : DARK, xf + s * .04, 1.25, zc + bw * .6, .06, 1.0, 1.1)
      }
    }
    // Gable ends: king post, raking braces and an attic window.
    for (const e of [z0 - .04, z1 + .04]) {
      if (!fine && Math.abs(cx)>20) break
      p.b(TIMBER, cx, eave + hw * pitch * .45, e, .14, hw * pitch * .9, .06)
      for (const s of [-1, 1]) p.b(TIMBER, cx + s * hw * .45, eave + hw * pitch * .3, e, .1, hw * pitch * .75, .06, 0, 0, s * .7)
      p.b(TIMBER, cx, eave + .08, e, w, .16, .07)
      if(hw*pitch>1.3){
        const wy=eave+hw*pitch*.38
        p.b(hash(n+e)<.66?LIT:DARK,cx,wy,e,.85,1.06,.13)
        p.b(TIMBER,cx,wy,e,.074,1.18,.18)
        p.b(TIMBER,cx,wy,e,.98,.07,.18)
        p.b(TIMBER,cx,wy-.57,e,1.12,.12,.25)
        for(const side of [-1,1])p.b(shutter,cx+side*.6,wy,e,.27,1.06,.13)
      }
      // Timber cross-bracing and casements, including the climbable mayor's house.
      if(e>zc){
        const y=eave-1.13
        for(let k=-1;k<=1;k++){
          const x=cx+k*w*.305
          p.b(TIMBER,x-w*.148,y,e,.11,2.23,.1)
          if(k===0&&walk){
            for(const side of [-1,1])p.b(TIMBER,x+side*.75,y,e,.122,2.57,.1,0,0,-side*.59)
          }else{
            p.b(hash(e+k)<.6?LIT:DARK,x,y,e,.91,1.28,.13)
            p.b(TIMBER,x,y,e,.067,1.31,.17);p.b(TIMBER,x,y+.12,e,.97,.055,.17)
            p.b(LEDGE,x,y-.7,e,1.21,.09,.24)
            for(const s of [-1,1])p.b(shutter,x+.65*s,y,e,.31,1.29,.145)
          }
        }
        p.b(TIMBER,cx,y-1.09,e,w,.16,.13)
      }
    }
    // Tiled roof: two slabs, tile courses, a few re-laid patches and a ridge cap.
    const a = Math.atan(pitch), L = Math.hypot(hw, hw * pitch) + (walk ? .09 : .45), tile = TILE[n % TILE.length]
    for (const s of [-1, 1]) {
      const dx = s * Math.cos(a), dy = -Math.sin(a), nx = s * Math.sin(a), ny = Math.cos(a)
      const along = (t: number, lift: number): [number, number] => [cx + dx * t + nx * lift, ridge + dy * t + ny * lift]
      const [mx, my] = along(L / 2, -.08)
      p.b(tile, mx, my, zc, L, .16, d + (walk ? .08 : .5), 0, 0, -s * a)
      for (let t = .3; t < L; t += fine ? .36 : 1.1) { const [x, y] = along(t, .015); p.b(0x7d3a2a, x, y, zc, .07, .05, d + (walk ? .08 : .5), 0, 0, -s * a) }
      if (fine && !walk) for (let k = 0; k < 5; k++) {
        const t = .6 + hash(n * 7 + k + s) * (L - 1.4), zz = z0 + hash(n * 11 + k - s) * d, [x, y] = along(t, .03)
        p.b(TILE[(k + n + 1) % 4], x, y, zz, .9, .03, .8 + hash(k + n) * 1.2, 0, 0, -s * a)
      }
      const [ex, ey] = along(L - .05, -.12)
      p.b(0x3a2520, ex, ey, zc, .12, .22, d + (walk ? .08 : .5), 0, 0, -s * a)
    }
    p.b(RIDGE, cx, ridge + .01, zc, .24, .06, d + (walk ? .08 : .5), 0, 0, 0)
    if (o.dormer) for (let k = 0; k < Math.floor(d / 4.5); k++) {
      const zz = z0 + 2.2 + k * 4.5, s = cx < 0 ? -1 : 1, x = cx + s * hw * .45, y = eave + hw * pitch * .55
      p.b(plaster, x, y + .3, zz, 1.1, 1.3, 1.3)
      p.b(hash(n + k) < .5 ? LIT : DARK, x + s * .56, y + .3, zz, .05, .7, .6)
      p.part(pyramid, tile, x, y + 1.15, zz, 1.5, .7, 1.7)
    }
    if(walk&&z0===-125){
      for(let j=0;j<5;j++)p.b(0x9a6840,cx,eave-1.88+.395*j,z1+.165,1.25,.085,.15)
      for(const side of [-1,1])p.b(0x644634,cx+side*.54,eave-.97,z1+.16,.077,2.12,.09)
    }
    if (chimney) {
      const c = chimneyOf(cx, z0, z1, eave, n, w, pitch)
      slab(p, 0xb06a54, c.x - .45, c.x + .45, c.z - .45, c.z + .45, c.base - .6, c.top - .05)
      slab(p, 0x8a4c3c, c.x - .52, c.x + .52, c.z - .52, c.z + .52, c.top - .2, c.top)
      for (let k = 0; k < 3; k++) p.b(0x8f5142, c.x, c.top - .55 - k * .45, c.z, .92, .05, .92)
      if (stork) nest(p, c.x, c.top, c.z)
    }
    return { ridge, eave }
  }

  // The storks of Alsace nest on chimneys; the bird turns its head.
  function nest(p: Paint, x: number, y: number, z: number) {
    for (let i = 0; i < 10; i++) p.b(0x6f5232, x, y + .12 + (i % 3) * .06, z, 1.3, .08, .12, 0, i * Math.PI / 10, .08)
    p.part(round, 0x5d4228, x, y + .12, z, 1.2, .24, 1.2)
    const bird = new T.Group(), q = new Paint()
    q.o(0xf4f1ea, 0, .4, 0, .46, .38, .7); q.o(0x1d1d24, 0, .43, .12, .44, .24, .5)
    q.pole(0xd8432c, -.08, .1, 0, .03, .25); q.pole(0xd8432c, .08, .1, 0, .03, .25)
    q.b(0xf4f1ea, 0, .74, -.3, .07, .45, .07, -.35); q.o(0xf4f1ea, 0, .98, -.4, .15, .14, .17)
    q.b(0xd8432c, 0, .96, -.62, .04, .04, .36, 0)
    bird.add(meshOf(q, pigment('detail'))); bird.position.set(x, y + .18, z); scene.add(bird)
    animated.push(t => { bird.rotation.y = Math.sin(t * .4 + x) * .6 })
  }

  for (const [x, z0, z1, e, o] of WALKABLE) {
    house(x,z0,z1,e,o)
    // Staggered tile joints follow the pitch. Brass flashing catches the last light at the takeoff lip.
    const p=at(z0), pitch=o.pitch!, a=Math.atan(pitch)
    for(const side of [-1,1]){
      for(let j=0;j<11;j++){
        const t=(j+.5)*.36, dx=t*Math.cos(a)
        for(let z=z0+.24+(j%2)*.3;z<z1;z+=.69){
          p.b(hash(j*34+z)>.77?0x824333:0x673735,x+side*dx,e+(4-dx)*pitch+.009,z,.31,.014,.018,0,0,-side*a)
        }
      }
      p.b(0xffc37a,x+side*2,e+2*pitch+.036,z0+.09,4/Math.cos(a),.022,.1,0,0,-side*a)
    }
  }
  for (let z = 6, k = 0; z > -430; z -= 9, k++) {
    for (const [x, w, j] of [[-19, 9, 0], [17, 9, 1], [B, 8, 2]] as const) {
      if (x === B && WALKABLE.some(h=>h[0]===B && z-8<h[2] && z-.6>h[1])) continue
      if (x === B && z > 0) continue
      const e = 6 + ((z * 13 + j * 7) % 5 + 5) % 5
      house(x, z - 8, z - .6, e, { w, n: k * 3 + j, walk: false, chimney: hash(k + j) < .6, dormer: hash(k * 5 + j) < .5, stork: hash(k * 3 + j) < .06 })
    }
  }
  for (let z = -432, k = 0; z > -470; z -= 10, k++) house(A, z - 9, z - .8, 7 + (Math.abs(z) % 3), { n: k + 5, walk: false, dormer: true })
  for (let z = 4, k = 0; z > -430; z -= 11, k++) for (const x of [-27, 27]) house(x, z - 9, z - .8, 7 + k % 4, { w: 11, n: k + (x > 0 ? 2 : 0), walk: false, chimney: k % 2 === 0 })

  // Canal, quays and lanterns.
  for (const side of [-1,1]) {
  const ground = new T.Mesh(new T.PlaneGeometry(68, 500), pigment('plaster', 0x575566, false))
  ground.rotation.x = -Math.PI / 2; ground.position.set(37*side, 0, -210); ground.receiveShadow = true; scene.add(ground)
  }
  for (let z = 10; z > -440; z -= 12) {
    const p = at(z - 6)
    for (const s of [-1, 1]) {
      slab(p, 0x8f7a74, s * 3 - .3, s * 3 + .3, z - 12, z, -1.2, .12)
      for (let j = 0; j < 6; j++) p.b(0x6f625f, s * 3, -.3, z - 1 - j * 2, .62, .04, .06)
    }
  }
  for (let z = 4; z > -430; z -= 14) {
    const p = at(z)
    for (const s of [-1, 1]) {
      const x = s * 3.4
      p.pole(0x2a2a31, x, 1.6, z, .1, 3.2)
      p.b(0x2a2a31, x, 3.2, z, .42, .08, .42)
      p.b(0xff8a1a, x, 3.45, z, .3, .4, .3)
      p.part(pyramid, 0x2a2a31, x, 3.75, z, .46, .22, .46)
    }
  }
  const water = new Reflector(new T.PlaneGeometry(5.4, 460), { textureWidth: 512, textureHeight: 512, clipBias: .003, multisample: 0 })
  water.rotation.x = -Math.PI / 2; water.position.set(0, -.55, -220)
  {
    const mat = water.material as T.ShaderMaterial
    mat.transparent = true
    mat.uniforms.time = { value: 0 }
    mat.vertexShader = 'varying vec3 at;\n' + mat.vertexShader.replace('void main() {', 'void main() { at=(modelMatrix*vec4(position,1.)).xyz;')
    mat.fragmentShader = 'varying vec3 at;uniform float time;\n' + wash + mat.fragmentShader
      .replace('vec4 base = texture2DProj( tDiffuse, vUv );', `
        float ripple=noiseAt(at.xz*vec2(1.6,.55)+vec2(0.,time*.35))+.5*noiseAt(at.xz*vec2(4.,1.2)-vec2(0.,time*.6));
        vec2 uv=vUv.xy/vUv.w+vec2(.004,.012)*(ripple-.75);
        vec4 base=texture2D(tDiffuse,uv);`)
      .replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', `
        float f=1.-max(0.,normalize(cameraPosition-at).y);
        gl_FragColor=vec4(mix(vec3(.05,.08,.16),base.rgb*vec3(.8,.85,1.),.35+.45*f),.94);`)
    animated.push(t => { mat.uniforms.time.value = t })
  }
  scene.add(water)
  const deep = new T.Mesh(new T.PlaneGeometry(6, 460), new T.MeshBasicMaterial({ color: 0x070b18 }))
  deep.rotation.x = -Math.PI / 2; deep.position.set(0, -.6, -220); scene.add(deep)

  const glows:T.Mesh[]=[]
  const glowMat=new T.MeshBasicMaterial({color:0xffbc59,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
  for(const f of floors){
    const {x0,x1,z0,z1}=f,w=x1-x0,x=(x0+x1)/2,y=f.top(x),p=at(z0)
    if(f.kind==='deck'){
      slab(p,0x67412d,x0,x1,z0,z1,y-.28,y-.04)
      for(let z=z0+.18;z<z1;z+=.36) p.b(hash(z)>.4?0xb57c50:0xa06a49,x,y-.04,z,w,.08,.34)
      for(const xx of [x0+.22,x1-.22])for(let z=z0+.16;z<z1;z+=.72)p.pole(0x493039,xx,y,z,.055,.015)
      for(const z of [z0+.25,z1-.25])for(const xx of [x0+.3,x1-.3])p.pole(0x745037,xx,y/2-.14,z,.24,y-.28)
    }
    if(f.kind==='stone'){
      slab(p,0x9d7664,x0,x1,z0,z1,0,y-.28)
      slab(p,0xd0ae8d,x0,x1,z0,z1,y-.28,y)
      for(let xx=x0+.2;xx<x1;xx+=1.2)p.b(0x9c7e71,xx,y,z0+3.3,.025,.01,6.6)
      for(let z=z0+.6;z<z1;z+=1.2)p.b(0x9c7e71,x,y,z,w,.012,.025)
      for(const xx of [x0+.1,x1-.1])for(let z=z0+.22;z<z1;z+=1.5){
        p.b(0xa98871,xx,y-2,z,.4,3.4,.46)
        p.b(0x543640,xx,y-3,z,.48,.2,.6)
      }
    }
    if(f.kind!=='deck'){
      for(const side of [-1,1]){
        const dx=w/4, ang=Math.atan((y-f.top(x0))/(w/2))
        const m=new T.Mesh(new T.PlaneGeometry(w/2/Math.cos(ang),.23),glowMat)
        m.rotation.order='ZXY';m.rotation.set(-Math.PI/2,0,-side*ang)
        m.position.set(x+side*dx,f.top(x+dx*side)+.057,z0+.24)
        scene.add(m);glows.push(m)
      }
    }
  }

  // Rouget's dormer: lit window with his silhouette at the violin.
  const attic = new T.Group(); attic.rotation.y=-Math.PI/2; attic.position.set(windowAt.x,windowAt.y+.91,windowAt.z); scene.add(attic)
  {
    const c = document.createElement('canvas'); c.width = 140; c.height = 160
    const g = c.getContext('2d')!, w = 140, h = 160
    const gr = g.createRadialGradient(w * .3, h * .7, 5, w * .5, h * .5, w); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(1, '#f0a548'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
    g.fillStyle = '#2a1a10'
    g.beginPath(); g.arc(w * .55, h * .38, 15, 0, 7); g.fill()
    g.beginPath(); g.moveTo(w * .3, h); g.quadraticCurveTo(w * .32, h * .55, w * .55, h * .52); g.quadraticCurveTo(w * .8, h * .55, w * .82, h); g.fill()
    g.save(); g.translate(w * .42, h * .5); g.rotate(-.5); g.beginPath(); g.ellipse(0, 0, 22, 9, 0, 0, 7); g.fill(); g.fillRect(-48, -2, 30, 4); g.restore()
    g.lineWidth = 2; g.strokeStyle = '#2a1a10'; g.beginPath(); g.moveTo(w * .15, h * .32); g.lineTo(w * .7, h * .7); g.stroke()
    g.fillStyle = '#efe2c4'; g.fillRect(w * .78, h * .72, 8, 26); g.fillStyle = '#ffd36a'; g.beginPath(); g.ellipse(w * .78 + 4, h * .7, 4, 8, 0, 0, 7); g.fill()
    g.strokeStyle = '#4a2c1a'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h * .2); g.stroke()
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace
    const win = new T.Mesh(new T.PlaneGeometry(1.4, 1.6), new T.MeshBasicMaterial({ map: tex, fog: false })); win.rotation.y = Math.PI / 2; attic.add(win)
    const q = new Paint()
    for (const s of [-1, 1]) q.b(0xe6b8a0, -.6, 0, s * .92, 1.4, 1.9, .14)
    q.b(0x4a2e22, -.12, 0, 0, .2, 1.9, .14); q.b(0x4a2e22, -.12, .88, 0, .2, .14, 1.8); q.b(0x4a2e22, -.12, -.88, 0, .2, .14, 1.8)
    q.part(pyramid, 0x9e4a34, -.55, 1.35, 0, 1.9, .9, 2.3)
    q.b(0x6b4428, .35, -.86, 0, .9, .12, 2.0)
    attic.add(meshOf(q, pigment('detail')))
    const light = new T.PointLight(0xffb35a, 30, 18, 1.6); light.position.set(1, 0, 0); attic.add(light)
    attic.userData.light = light
  }
  // A steep slate gable at the end of the run, framing the composer's window.
  const gable=at(-425)
  gable.b(0xefce97,A,14.25,-427,7.7,2.8,4.8)
  gable.part(prism,0xd4ad76,A,15.65,-427,7.7,3.6,4.8)
  for(const side of [-1,1]){
    gable.b(0x4f3029,A+side*1.35,15.05,-424.53,.19,4.27,.18)
    gable.b(0x4f3029,A+side*2.52,14.45,-424.53,.15,2.46,.18,0,0,side*.85)
    gable.b(0x664148,A+side*2,17.39,-427,5.8,.25,5.6,0,0,-side*.755)
    gable.b(0xffa64b,A+side*2.8,14.3,-424.48,.7,1.07,.12)
  }
  gable.b(0x502e24,A,15.64,-424.51,7.7,.18,.18)
  // Landmarks: the covered-bridge towers down the canal and the cathedral's single spire.
  for (const [x, z] of [[-14, -159], [14, -189], [-15, -214]]) {
    const p = at(z)
    slab(p, 0xa86f5c, x - 2.4, x + 2.4, z - 2.4, z + 2.4, 0, 15)
    for (let k = 1; k < 5; k++) p.b(hash(k + x) < .4 ? LIT : DARK, x + (x < 0 ? 2.42 : -2.42), k * 3, z, .06, .9, .5)
    p.part(pyramid, 0x86412f, x, 18, z, 6.4, 6, 6.4)
  }
  {
    const p = new Paint(), red = 0xa35a4c, x = 37, z = -266
    slab(p, red, x - 15, x + 15, z - 10, z + 10, 0, 36)
    p.part(prism, red, x, 36, z - 40, 26, 12, 60)
    slab(p, red, x - 13, x - 1, z - 6, z + 6, 36, 66)
    p.part(round, red, x - 7, 74, z, 8.6, 16, 8.6)
    p.part(pyramid, red, x - 7, 99, z, 7.6, 34, 7.6)
    for (let k = 0; k < 4; k++) p.part(round, 0x8e4a3e, x - 7 + (k % 2 ? 4.8 : -4.8), 72, z + (k < 2 ? 4.8 : -4.8), 1.2, 18, 1.2)
    p.part(round, LIT, x, 24, z + 10.1, 8, .2, 8, Math.PI / 2)
    for (let i = 0; i < 6; i++) p.b(0x6f3a32, x - 12.5 + i * 5, 18, z + 10.1, .6, 30, .3)
    for (let i = 0; i < 3; i++) p.b(LIT, x - 10 + i * 10, 7, z + 10.05, 2.2, 6, .1)
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const h=48+i%2*5
        p.b(0x814e49,x-12+i*2,53,z+s*6,.78,22,.82)
        p.b(0x462d3b,x-12+i*2,54,z+s*6.2,.38,8,.8)
        p.part(pyramid,0x9a5854,x-12+i*2,h+20,z+s*6,1.4,7,1.4)
      }
    }
    scene.add(meshOf(p, pigment('glass')))
  }

  // Night sky: stars, a waxing moon and thin cloud.
  const sky = new T.Mesh(new T.SphereGeometry(500, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: wash + `varying vec3 ray;uniform float time;
    void main(){
      vec3 n=normalize(ray);float h=max(n.y,0.);
      vec3 c=mix(vec3(.16,.14,.28),vec3(.028,.044,.14),smoothstep(0.,.5,h));
      c=mix(c,vec3(.02,.03,.09),smoothstep(.45,1.,h));
      vec3 m=normalize(vec3(.38,.117,-1.));float d=distance(n,m);
      c+=vec3(.35,.38,.55)*exp(-d*6.)+vec3(.2,.2,.3)*exp(-d*22.);
      c=mix(c,vec3(1.,.96,.84),1.-smoothstep(.034,.038,d));
      c=mix(c,c*.55+vec3(.08),(1.-smoothstep(.03,.034,distance(n,m+vec3(.018,.012,0.))))*(1.-smoothstep(.034,.038,d)));
      vec2 p=n.xz/(.12+h);
      float cloud=noiseAt(p*vec2(1.2,3.6)+vec2(time*.01,0.))*.6+.4*noiseAt(p*vec2(3.,8.)+vec2(time*.02,0.));
      float veil=smoothstep(.55,.85,cloud)*smoothstep(.05,.3,h);
      vec2 g=floor(n.xy*420.+n.z*170.);float star=step(.9965,hash(g))*smoothstep(.05,.3,h)*(1.-veil);
      c+=vec3(1.,.95,.85)*star*(.6+.4*sin(time*3.+hash(g+7.)*40.));
      c=mix(c,vec3(.32,.33,.5)+vec3(.2,.18,.15)*exp(-d*4.),veil*.75);
      c=mix(c,vec3(.24,.144,.25),1.-smoothstep(-.02,.12,n.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  }))
  sky.renderOrder = -999; sky.frustumCulled = false; scene.add(sky)
  animated.push(t => { (sky.material as T.ShaderMaterial).uniforms.time.value = t })

  const town = pigment('glass')
  // Keep baked light in the windowpanes even under cool moonlight.
  const applyPaint=town.onBeforeCompile.bind(town)
  town.customProgramCacheKey=()=> 'strasbourg-glass'
  town.onBeforeCompile=(shader,renderer)=>{
    applyPaint(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('col.g>col.r*.22','col.g>col.r*.185')
  }
  const blocks=Array.from(chunks,([k,p])=>{
    const m=meshOf(p,town);scene.add(m)
    return {m,z:-36*k-18}
  })

  return {
    glows, attic, sky,
    update(t: number, beat: number, camera: T.Camera) { sky.position.copy(camera.position)
      for(const b of blocks){
        const d=camera.position.z-b.z
        b.m.visible=d>-52&&d<142
        b.m.castShadow=Math.abs(d)<45
      }
      water.visible=camera.position.y>0&&Math.abs(camera.position.x)<6
       for (const f of animated) f(t, beat) },
  }
}

export function meshOf(p: Paint, mat: T.Material) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(p.colors, 3))
  g.computeVertexNormals(); g.computeBoundingSphere()
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true
  return m
}
