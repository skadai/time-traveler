import {
  Color, DepthTexture, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  SRGBColorSpace, UnsignedIntType, Vector2, WebGLRenderTarget, type PerspectiveCamera,
  type WebGLRenderer,
} from 'three'
import { PALETTE } from './palette'
import { PRINT_GLSL } from './print'

// City scenes contain skinned actors, glass, and planar reflections. Use their
// resolved depth directly. A second geometry pass would also run the mirrors twice.
export function cityRenderer(renderer: WebGLRenderer, chapter: 'pardon' | 'cat') {
  const size = new Vector2()
  const depth = new DepthTexture(1, 1, UnsignedIntType)
  const target = new WebGLRenderTarget(1, 1, {
    depthTexture: depth, colorSpace: SRGBColorSpace,
    samples: Math.min(renderer.capabilities.maxSamples, 2),
  })
  const sheet = new Scene()
  const lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    picture: { value: target.texture }, depths: { value: depth },
    texel: { value: new Vector2() }, clip: { value: new Vector2() },
    ink: { value: new Color(PALETTE.ink) }, shade: { value: new Color(PALETTE.snowShadow) },
    night: { value: chapter === 'cat' ? 1 : 0 },
  }
  const material = new ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main(){ at=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 at;
      uniform sampler2D picture, depths;
      uniform vec3 ink, shade;
      uniform vec2 clip, texel;
      uniform float night;
      ${PRINT_GLSL}
      float metres(vec2 uv) {
        float z = texture2D(depths,uv).r;
        return clip.x*clip.y/mix(clip.y,clip.x,z);
      }
      void main(){
        vec3 c=texture2D(picture,at).rgb;
        vec2 x=vec2(texel.x,0.), y=vec2(0.,texel.y);
        float d=metres(at);
        vec4 around=vec4(metres(at-x),metres(at+x),metres(at-y),metres(at+y));
        // Only ink the background side of a depth break, so thin bridles, drum
        // cords and whiskers keep their colour. Ignore continuous sloped ground.
        float closest=min(min(around.x,around.y),min(around.z,around.w));
        float jump=max(0.,d-closest);
        float silhouette=smoothstep(.016,.077,jump/max(.35,closest));
        float range=1.-smoothstep(9.,68.,closest);
        vec3 left=texture2D(picture,at-x).rgb, right=texture2D(picture,at+x).rgb;
        vec3 up=texture2D(picture,at+y).rgb, down=texture2D(picture,at-y).rgb;
        vec3 avg=(left+right+up+down)*.25;
        float lum=dot(c,vec3(.213,.715,.072));
        float seam=smoothstep(.08,.32,length(max(c-avg,vec3(0.))))*(1.-smoothstep(6.,17.,d));
        // Restrained flat tones between the cool shadow and the peach key.
        float middle=smoothstep(.035,.115,lum);
        float light=smoothstep(.29,.38,lum);
        float surface=1.-smoothstep(32.,110.,d);
        vec3 reflected=mix(shade*.024,shade*.037,night);
        vec3 tone=c*(.88+.14*middle+.045*light)+reflected*(1.-middle);
        tone=mix(tone,vec3(lum),.048);
        c=mix(c,tone,surface);
        float emissive=smoothstep(.68,1.,c.r)*smoothstep(.19,.45,c.r-c.b);
        c=inkContour(c,ink,max(.74*silhouette,.44*seam)*range*(1.-.79*emissive));
        gl_FragColor=vec4(paperFinish(c),1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  sheet.add(quad)

  function render(scene: Scene, camera: PerspectiveCamera, low = false) {
    if (low) {
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    if (size.x < 1 || size.y < 1) return
    target.setSize(size.x, size.y)
    uniforms.clip.value.set(camera.near, camera.far)
    uniforms.texel.value.set(1 / size.x, 1 / size.y)
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    try { renderer.render(scene, camera) }
    finally { renderer.setRenderTarget(previous) }
    renderer.render(sheet, lens)
  }
  function dispose() {
    target.dispose()
    quad.geometry.dispose()
    material.dispose()
  }
  return { render, dispose }
}
