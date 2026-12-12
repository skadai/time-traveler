import * as T from 'three'
import { wash } from '../winter/pigment'
import { floors, type Floor } from './course'

// Each surveyed slope is one quad. Vary the tile cuts and relief in surface
// coordinates instead of drawing thousands of overlapping slivers of geometry.
const finishes = {
  roof: /* glsl */ `
    // Spectacle of Alsatian beaver-tail tiles: the rounded foot of each tile
    // overlaps the head joint in the next, offset course.
    float dist = abs(st.x);
    float row = floor(dist/.31);
    vec2 q = vec2(st.y/.415+row*.5, dist/.31);
    float u = fract(q.x)-.5;
    float scallop = .07 + .77*u*u;
    float lip = fract(q.y)-scallop;
    if (lip < 0.) { row -= 1.; q.x -= .5; }
    float seed = hash(vec2(floor(q.x),row));
    float x = fract(q.x)-.5;
    float seam = .5-abs(x);
    float foot = min(abs(lip),abs(1.-fract(q.y)+.07+.77*pow(abs(fract(q.x+.5)-.5),2.)));
    float shade = 1.-smoothstep(.0,.16,foot);
    float crack = 1.-smoothstep(.018,.047,min(foot,seam)+.02*(grit-.5));
    float shine = 1.-smoothstep(.016,.057,abs(lip+.077));
    float glaze = smoothstep(.52,.68,noiseAt(st*vec2(7.,3.)+seed*14.));
    vec3 clay = mix(vec3(.69,.71,.81),vec3(1.32,1.22,1.05),seed);
    clay *= 1.-.17*shade-.34*crack-.10*x+.08*glaze;
    clay += vec3(.24,.32,.49)*shine;
    clay = mix(clay,vec3(.92,.91,.96),smoothstep(.08,.36,footprint));
    diffuseColor.rgb *= clay;
  `,
  deck: /* glsl */ `
    float j = floor(st.y/.34);
    float seed = hash(vec2(j,floor(st.y/50.)));
    float v = fract(st.y/.34);
    vec2 p = vec2(st.x+seed*17.,v);
    p.y += .11*noiseAt(p*vec2(1.4,3.));
    vec2 knot = (p-vec2(floor(p.x/2.8)*2.8+1.34,.53))*vec2(4.6,3.7);
    float t = length(knot);
    float fibre = noiseAt(vec2(p.x*1.5,29.*p.y+3.5*exp(-t*t)));
    float rings = (1.-smoothstep(.22,.82,t))*(.5+.5*sin(t*28.));
    float end = abs(fract((st.x+seed*3.9)/3.64)-.5)*3.64;
    float edge = min(min(v,1.-v)*.34,end);
    float relief = smoothstep(.003,.016,edge);
    float nail = 1.-smoothstep(.014,.024,length(vec2(end-.072,(abs(v-.5)-.24)*.34)));
    float tone = .73+.43*seed+.19*fibre-.24*rings-.51*nail;
    tone *= .57+.43*relief;
    tone += .28*(1.-smoothstep(.0,.023,abs(v-.061)));
    diffuseColor.rgb *= mix(tone,.96,smoothstep(.048,.24,footprint));
  `,
  stone: /* glsl */ `
    float verge = 3.8-abs(st.x);
    bool border = verge<.43;
    vec2 q = border ? vec2(verge/.43,st.y/.65) : vec2((st.x+3.37)/1.12333,st.y/.74);
    if(!border) q.x += .5*mod(floor(q.y),2.);
    vec2 id = floor(q), uv = fract(q);
    float seed = hash(id);
    vec2 side = min(uv,1.-uv);
    float edge = min(min(side.x,side.y),.71*(side.x+side.y-.029))+.034*(grit-.48);
    float groove = 1.-smoothstep(.006,.029,edge);
    float bevel = (1.-smoothstep(.012,.048,edge))*(uv.y>.5||uv.x<.5?1.:-1.);
    float stain = noiseAt(st*vec2(2.4,1.7)+seed);
    float chips = step(.65,grit)*(1.-smoothstep(.032,.13,edge));
    vec3 marble=mix(vec3(.72,.75,.89),vec3(1.15,1.08,.96),seed*.61+stain*.39);
    marble*=1.-.43*groove+.23*bevel-.14*chips;
    if(border) {
      float bevelLine=abs(abs(uv.x-.5)-.31);
      float leaf=abs(dot(abs(uv-.5),vec2(1.,.81))-.23);
      marble*=vec3(.5,.57,.71);
      marble+=vec3(.75,.56,.32)*(1.-smoothstep(.01,.044,min(bevelLine,leaf)));
    }
    diffuseColor.rgb*=mix(marble,vec3(.89),smoothstep(.09,.41,footprint));
  `,
}
function finish(kind: Floor['kind']) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.customProgramCacheKey = () => 'guild-' + kind
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 st;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n st=uv;')
    shader.fragmentShader = 'varying vec2 st;\n'+wash+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float footprint = length(fwidth(st));
      float grit = noiseAt(st*21.)*.69+noiseAt(st*62.)*.31;
      ${finishes[kind]}
      diffuseColor.rgb *= .96+.08*grit;
    `)
  }
  return mat
}
export function laySurfaces(scene: T.Scene, clay: number[]) {
  for (const kind of ['roof', 'deck', 'stone'] as const) {
    const pos: number[] = [], uv: number[] = [], colors: number[] = []
    const c = new T.Color()
    for (const [index,f] of floors.entries()) {
      if (f.kind !== kind) continue
      const mid = (f.x0+f.x1)/2
      c.setHex(kind === 'roof' ? clay[index%clay.length] : kind === 'deck' ? 0xb87e4d : 0xd5b79a)
      function point(x: number,z: number) {
        pos.push(x,f.top(x),z)
        uv.push(x-mid,z)
        colors.push(c.r,c.g,c.b)
      }
      for (const [l,r] of kind === 'roof' ? [[f.x0,mid],[mid,f.x1]] : [[f.x0,f.x1]]) {
        point(l,f.z0); point(l,f.z1); point(r,f.z1)
        point(l,f.z0); point(r,f.z1); point(r,f.z0)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    const m=new T.Mesh(g,finish(kind))
    m.name='surface:'+kind
    m.receiveShadow=true
    scene.add(m)
  }
}
