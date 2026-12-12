import {
  Box3,
  Color,
  DataTexture,
  DoubleSide,
  FrontSide,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshLambertMaterial,
  MeshPhongMaterial,
  MeshStandardMaterial,
  MeshToonMaterial,
  NearestFilter,
  NormalBlending,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector3,
  type ColorRepresentation,
  type Object3D,
  type Scene,
  type Side,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { PALETTE } from './palette'

export type ToonBandCount = 2 | 3
export type ToonSurfaceEffect = 'none' | 'snow' | 'blueIce' | 'crevasse'

export interface ToonMaterialOptions {
  color: ColorRepresentation
  /** Flat shadow band tint (defaults to Antarctic lavender #B9B4D6). */
  shadowColor?: ColorRepresentation
  /** 0..1 blend toward shadowColor on the unlit side (default 0.85). */
  shadowTint?: number
  /** 2-band or 3-band flat cel ramp (default 3). */
  bands?: ToonBandCount
  /** Procedural ligne-claire surface detailing (sastrugi ribs, blue-ice sheen, crevasse depth). */
  surfaceEffect?: ToonSurfaceEffect
  /** Optional stepped specular glint (e.g. glossy blue ice). */
  specularStrength?: number
  specularPower?: number
  specularColor?: ColorRepresentation
  /** Optional rim light edge lift. */
  rimStrength?: number
  rimColor?: ColorRepresentation
  /** Emissive color & intensity (e.g. Act 6 warm tent glow #F5A04A). */
  emissive?: ColorRepresentation
  emissiveIntensity?: number
  /** Set false for Act 6 warm beacons that should cut through whiteout fog. */
  fog?: boolean
  side?: Side
  vertexColors?: boolean
  transparent?: boolean
  opacity?: number
  /** Indirect hemisphere fill contribution (default 0.22 to prevent blowing out snow). */
  indirectWeight?: number
  /** Optional tag for debugging / pipeline inspection. */
  name?: string
}

const gradientCache = new Map<ToonBandCount, DataTexture>()

/** Shared global uniforms updated once per frame by RenderPipeline for whiteout, dusk & sunlight-aware surfaces. */
export const TOON_GLOBAL_UNIFORMS = {
  uGlobalWhiteout: { value: 0 },
  uGlobalTime: { value: 0 },
  uGlobalSunVisibility: { value: 1 },
  uGlobalDaylight: { value: 1 },
  uGlobalTwilightTint: { value: new Color('#FFFFFF') },
  uToonDirectTwilight: { value: 0 },
}

/**
 * Generates a crisp nearest-filtered 1D cel ramp texture (2 or 3 flat bands).
 * Band positions are tuned for low-angle polar sunlight so snowfields stay wide
 * and clean while sastrugi ridges break cleanly into lavender shadows.
 */
export function getToonGradientMap(bands: ToonBandCount = 3): DataTexture {
  const existing = gradientCache.get(bands)
  if (existing) return existing

  const data =
    bands === 2
      ? new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255])
      : new Uint8Array([0, 0, 0, 0, 0, 0, 145, 145, 255, 255, 255, 255, 255, 255, 255, 255])

  const texture = new DataTexture(data, data.length, 1, RedFormat, UnsignedByteType)
  texture.minFilter = NearestFilter
  texture.magFilter = NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  gradientCache.set(bands, texture)
  return texture
}

function surfaceEffectId(effect: ToonSurfaceEffect): number {
  switch (effect) {
    case 'snow':
      return 1
    case 'blueIce':
      return 2
    case 'crevasse':
      return 3
    default:
      return 0
  }
}

/**
 * Creates a flat cel / ligne-claire MeshToonMaterial with colored shadow banding
 * (warm lit face + lavender/cool shadow face instead of muddy gray), optional
 * procedural surface patterns (sastrugi lavender shadow bands, blue-ice sheen,
 * crevasse abyssal depth gradient), and stepped comic specular highlights.
 */
export function createToonMaterial(options: ToonMaterialOptions): MeshToonMaterial {
  const bands = options.bands ?? 3
  const effect = options.surfaceEffect ?? 'none'
  const mat = new MeshToonMaterial({
    color: new Color(options.color),
    gradientMap: getToonGradientMap(bands),
    emissive: options.emissive !== undefined ? new Color(options.emissive) : new Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 1.0,
    fog: options.fog ?? true,
    side: options.side ?? FrontSide,
    vertexColors: options.vertexColors ?? false,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1.0,
  })

  if (options.name) mat.name = options.name

  const shadowColor = new Color(options.shadowColor ?? PALETTE.snowShadow)
  const deepShadowColor = new Color(options.shadowColor ?? PALETTE.snowShadow)
    .multiplyScalar(0.76)
    .lerp(new Color('#8E87B8'), 0.42)
  const shadowTint = options.shadowTint ?? 0.9
  const specularStrength = 0.0 // Hard-edge matte ligne-claire: no glossy plastic highlights
  const specularPower = options.specularPower ?? 28.0
  const specularColor = new Color(options.specularColor ?? PALETTE.blueIceHighlight)
  const rimStrength = 0.0 // No plastic rim glow
  const rimColor = new Color(options.rimColor ?? PALETTE.sunPeach)
  const indirectWeight = Math.min(options.indirectWeight ?? 0.06, 0.08)

  const customUniforms = {
    uShadowColor: { value: shadowColor },
    uDeepShadowColor: { value: deepShadowColor },
    uShadowTint: { value: shadowTint },
    uBands: { value: bands },
    uSpecStrength: { value: specularStrength },
    uSpecPower: { value: specularPower },
    uSpecColor: { value: specularColor },
    uRimStrength: { value: rimStrength },
    uRimColor: { value: rimColor },
    uIndirectWeight: { value: indirectWeight },
    uSurfaceEffect: { value: surfaceEffectId(effect) },
    uIceDeepColor: { value: new Color(PALETTE.crevasseDeep) },
    uIceAbyssColor: { value: new Color('#0A1C30') },
    uIceHighlightColor: { value: new Color(PALETTE.blueIceHighlight) },
    uSnowLipColor: { value: new Color(PALETTE.snowLit) },
    uInkLineColor: { value: new Color(PALETTE.ink) },
    uGlobalWhiteout: TOON_GLOBAL_UNIFORMS.uGlobalWhiteout,
    uGlobalTime: TOON_GLOBAL_UNIFORMS.uGlobalTime,
    uGlobalSunVisibility: TOON_GLOBAL_UNIFORMS.uGlobalSunVisibility,
    uGlobalDaylight: TOON_GLOBAL_UNIFORMS.uGlobalDaylight,
    uGlobalTwilightTint: TOON_GLOBAL_UNIFORMS.uGlobalTwilightTint,
    uToonDirectTwilight: TOON_GLOBAL_UNIFORMS.uToonDirectTwilight,
  }

  mat.userData.toonUniforms = customUniforms
  mat.customProgramCacheKey = () => `lfm-toon-${bands}-${effect}`

  mat.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, customUniforms)

    if (effect !== 'none') {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vLfmWorldPos;
          varying vec2 vLfmUv;
          `,
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vLfmUv = uv;
          `,
        )
        .replace(
          '#include <project_vertex>',
          `
          vec4 lfmWp = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
            lfmWp = instanceMatrix * lfmWp;
          #endif
          lfmWp = modelMatrix * lfmWp;
          vLfmWorldPos = lfmWp.xyz;
          #include <project_vertex>
          `,
        )
    }

    const varyingDecl =
      effect !== 'none'
        ? `
      varying vec3 vLfmWorldPos;
      varying vec2 vLfmUv;
      `
        : ''

    const snowWaveCode =
      effect === 'snow'
        ? `
        // Crisp Moebius wind-carved sastrugi facets, hard-edge lavender shadows & open crescent crest strokes
        vec2 wp = vLfmWorldPos.xz;
        float viewDist = length(vViewPosition);
        float distFade = 1.0 - smoothstep(34.0, 110.0, viewDist);
        float nearFade = 1.0 - smoothstep(10.0, 38.0, viewDist);
        float flatSnow = smoothstep(0.55, 0.88, abs(geometryNormal.y));

        // Angled wind-sculpted sastrugi waves (asymmetric leeward shadow wedges)
        vec2 rp = vec2(wp.x * 0.86 - wp.y * 0.51, wp.x * 0.51 + wp.y * 0.86);
        float warp = sin(rp.x * 0.22 + sin(rp.y * 0.13) * 1.4) * 1.35;
        float phase = rp.y * 0.48 + warp;
        float ridge1 = sin(phase);
        float ridgeSlope = cos(phase); // >0 on windward crest lip, <0 on trailing fade edge
        float ridge2 = sin(rp.y * 1.05 - rp.x * 0.32 + sin(rp.x * 0.40) * 1.1);
        float facet = ridge1 * 0.68 + ridge2 * 0.32;
        float fwFacet = max(fwidth(facet), 0.015);

        // Hard-edged 2-step lavender shadow wedge (#B9B4D6 mid + #8E87B8 deep core)
        float midShadowMask = smoothstep(0.46 - fwFacet, 0.46 + fwFacet, facet);
        float deepShadowMask = smoothstep(0.76 - fwFacet, 0.76 + fwFacet, facet);
        float shadowStrength = distFade * flatSnow * (1.0 - uGlobalWhiteout * 0.52) * mix(0.42, 1.0, uGlobalDaylight);

        celColor = mix(celColor, uShadowColor, midShadowMask * shadowStrength * 0.72);
        celColor = mix(celColor, uDeepShadowColor, deepShadowMask * shadowStrength * 0.58);

        // Open crescent #3A3550 ink line ONLY along the sharp leeward ridge crest (ridgeSlope > 0.25)
        float crestDist = abs(facet - 0.46);
        float openLipMask = smoothstep(0.20, 0.58, ridgeSlope);
        float crestInk = (1.0 - smoothstep(fwFacet * 0.4, fwFacet * 1.45, crestDist))
                       * openLipMask * nearFade * flatSnow * (1.0 - uGlobalWhiteout * 0.78);
        celColor = mix(celColor, uInkLineColor, crestInk * 0.42);

        // Crisp foreground parallel ski-glide tracks, wind-swept snow grooves & scattered snow flecks (Concept 02 detail)
        if (viewDist < 42.0 && flatSnow > 0.5) {
          // Break the fine wind scratches into short cross-slope strokes. Only
          // actual runner tracks should draw a pair of lines into the distance.
          float scratch = sin(wp.y * 4.6 + wp.x * 2.3 + 1.15 * sin(wp.x * 1.33));
          float scratchWidth = max(fwidth(scratch), 0.045);
          float scratchMask = 1.0 - smoothstep(0.0, 1.25 * scratchWidth, abs(scratch - 0.74));
          float gaps = smoothstep(0.52, 0.85, sin(wp.x * 2.18 - wp.y * 1.9 + 2.4 * sin(wp.y)));
          float scratchFade = (1.0 - smoothstep(6.0, 19.0, viewDist)) * (1.0 - uGlobalWhiteout);
          celColor = mix(celColor, uShadowColor, scratchMask * gaps * scratchFade * 0.31);

          // Scale 1: Medium scattered wind-blown snow clumps & trail footprints with crisp lavender shadow + ink underside
          vec2 fCell = floor(wp * 1.25);
          vec2 fLoc = fract(wp * 1.25) - 0.5;
          vec2 fh = fract(sin(vec2(dot(fCell, vec2(127.1, 311.7)), dot(fCell, vec2(269.5, 183.3)))) * 43758.5453);
          if (fh.x > 0.56) {
            vec2 dp = (fLoc - (fh - 0.5) * 0.56) * vec2(1.0, 2.35);
            float dClump = length(dp);
            float clump = 1.0 - smoothstep(0.075, 0.115, dClump);
            float clumpInk = smoothstep(0.055, 0.095, dClump) * (1.0 - smoothstep(0.095, 0.125, dClump)) * smoothstep(0.0, 0.08, dp.y);
            float clumpFade = (1.0 - smoothstep(10.0, 34.0, viewDist)) * (1.0 - uGlobalWhiteout * 0.65);
            celColor = mix(celColor, uDeepShadowColor, clump * clumpFade * 0.72);
            celColor = mix(celColor, uInkLineColor, clumpInk * clumpFade * 0.48);
          }

          // Scale 2: Fine crisp snow pebbles & wind-blown flecks scattered across sunlit near snow (< 26m)
          if (viewDist < 28.0) {
            vec2 mCell = floor(wp * 2.9);
            vec2 mLoc = fract(wp * 2.9) - 0.5;
            vec2 mh = fract(sin(vec2(dot(mCell, vec2(419.2, 371.9)), dot(mCell, vec2(193.7, 281.3)))) * 43758.5453);
            if (mh.x > 0.54) {
              vec2 mp = (mLoc - (mh - 0.5) * 0.62) * vec2(1.1, 1.9);
              float speck = 1.0 - smoothstep(0.055, 0.095, length(mp));
              float speckFade = (1.0 - smoothstep(8.0, 26.0, viewDist)) * (1.0 - uGlobalWhiteout * 0.7);
              vec3 speckCol = mh.y > 0.68 ? uInkLineColor : uDeepShadowColor;
              celColor = mix(celColor, speckCol, speck * speckFade * (mh.y > 0.68 ? 0.42 : 0.62));
            }
          }
        }

        // Luminous blue-hour twilight snow sheen in Acts 5-6 (snow reflects the twilight sky instead of turning neutral grey)
        vec3 twilightBlueSheen = mix(vec3(0.86, 0.94, 1.12), vec3(1.0), uGlobalDaylight);
        celColor *= twilightBlueSheen;
        `
        : ''

    const blueIceCode =
      effect === 'blueIce'
        ? `
        // Matte hard-edge ligne-claire blue ice: flat diagonal reflection bands & crisp ink fractures (NO plastic sheen)
        vec2 wp = vLfmWorldPos.xz;
        float edge = min(min(vLfmUv.x, 1.0 - vLfmUv.x), min(vLfmUv.y, 1.0 - vLfmUv.y));
        float diag = wp.x * 0.65 + wp.y * 0.76;
        float s1 = sin(diag * 0.85 + sin(wp.x * 0.25) * 1.4);
        float fw1 = max(fwidth(s1), 0.02);
        float sheen1 = smoothstep(0.68 - fw1, 0.68 + fw1, s1);

        float crackFieldA = abs(sin(wp.x * 0.95 + sin(wp.y * 0.55) * 1.7));
        float crackFieldB = abs(sin(wp.y * 0.78 - wp.x * 0.52 + 1.2));
        float fwA = max(fwidth(crackFieldA), 0.012);
        float fwB = max(fwidth(crackFieldB), 0.012);
        float crackA = 1.0 - smoothstep(fwA * 0.5, fwA * 1.7, crackFieldA);
        float crackB = 1.0 - smoothstep(fwB * 0.5, fwB * 1.5, crackFieldB);

        vec3 iceBase = mix(celColor, uIceHighlightColor, sheen1 * 0.52);
        iceBase = mix(iceBase, uIceDeepColor, crackB * 0.68);
        iceBase = mix(iceBase, uInkLineColor, crackA * 0.62);
        // Hard-edged snow lip around ice sheet boundary
        float lipField = edge + sin(vLfmUv.y * 24.0) * 0.015;
        float lipFw = max(fwidth(lipField), 0.006);
        float snowEdge = 1.0 - smoothstep(0.055 - lipFw, 0.055 + lipFw, lipField);
        celColor = mix(iceBase, uSnowLipColor, snowEdge);
        `
        : ''

    const crevasseCode =
      effect === 'crevasse'
        ? `
        // Hard-edge ligne-claire Antarctic blue-ice crevasse: snow overhang -> faceted cyan wall -> deep abyss
        float jag = sin(vLfmUv.y * 26.0 + sin(vLfmUv.x * 9.0)) * 0.038 + sin(vLfmUv.y * 58.0) * 0.015;
        float dX = min(vLfmUv.x, 1.0 - vLfmUv.x);
        float dY = min(vLfmUv.y, 1.0 - vLfmUv.y);
        float chasm = min(dX, dY * 1.65) + jag;
        float fwC = max(fwidth(chasm), 0.008);

        vec2 wp = vLfmWorldPos.xz;
        float facetSig = sin(wp.y * 1.8 + wp.x * 2.2 + sin(wp.y * 0.7) * 2.0);
        float facet = step(0.45, facetSig);
        float midWall = smoothstep(0.14 - fwC, 0.14 + fwC, chasm);
        float deepCore = smoothstep(0.28 - fwC, 0.28 + fwC, chasm);

        vec3 iceWall = mix(vec3(0.435, 0.765, 0.867), uIceHighlightColor, facet * 0.58);
        vec3 midCol = mix(uIceDeepColor, iceWall, 0.25 + facet * 0.25);
        vec3 depthCol = mix(iceWall, midCol, midWall);
        depthCol = mix(depthCol, uIceAbyssColor, deepCore);

        // Crisp snow overhang lip + sharp #3A3550 ink fracture seam at chasm rim
        float snowLip = 1.0 - smoothstep(0.055 - fwC, 0.055 + fwC, chasm);
        float inkSeam = 1.0 - smoothstep(fwC * 0.5, fwC * 1.8, abs(chasm - 0.058));
        celColor = mix(depthCol, uSnowLipColor, snowLip);
        celColor = mix(celColor, uInkLineColor, inkSeam * 0.82);
        `
        : ''

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_toon_pars_fragment>',
      `
      varying vec3 vViewPosition;
      ${varyingDecl}
      uniform vec3 uShadowColor;
      uniform vec3 uDeepShadowColor;
      uniform float uShadowTint;
      uniform float uBands;
      uniform float uIndirectWeight;
      uniform vec3 uIceDeepColor;
      uniform vec3 uIceAbyssColor;
      uniform vec3 uIceHighlightColor;
      uniform vec3 uSnowLipColor;
      uniform vec3 uInkLineColor;
      uniform float uGlobalWhiteout;
      uniform float uGlobalTime;
      uniform float uGlobalSunVisibility;
      uniform float uGlobalDaylight;
      uniform vec3 uGlobalTwilightTint;
      uniform float uToonDirectTwilight;

      struct ToonMaterial {
        vec3 diffuseColor;
      };

      void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
        float lightMag = max( directLight.color.r, max( directLight.color.g, directLight.color.b ) );
        vec3 lightTint = lightMag > 0.001 ? ( directLight.color / lightMag ) : vec3( 1.0 );
        // Hard-edged cast shadow visibility (fades cleanly out when sun sets so no ghost shadows remain)
        float shadowVis = mix( 1.0, smoothstep( 0.22, 0.42, lightMag ), uGlobalDaylight );
        float ndotl = dot( geometryNormal, directLight.direction );

        vec3 deepShadowBase = mix( material.diffuseColor * 0.44, uDeepShadowColor, uShadowTint );
        vec3 midShadowBase = mix( material.diffuseColor * 0.62, uShadowColor, uShadowTint );
        vec3 litBase = material.diffuseColor * mix( vec3( 1.0 ), lightTint, 0.16 * uGlobalDaylight );

        vec3 celColor;
        if ( uBands > 2.5 ) {
          // Crisp hard-edge 3-band flat cel ramp tuned for low polar sun (elev 7..14 deg: flat snow ndotl ~ 0.15..0.24 -> lit #F4F1EC!)
          float stepMid = smoothstep( -0.10, -0.06, ndotl ) * shadowVis;
          float stepLit = smoothstep( 0.09, 0.125, ndotl ) * shadowVis;
          celColor = mix( deepShadowBase, midShadowBase, stepMid );
          celColor = mix( celColor, litBase, stepLit );
        } else {
          // Crisp hard-edge 2-band flat cel ramp
          float stepLit = smoothstep( 0.08, 0.115, ndotl ) * shadowVis;
          celColor = mix( midShadowBase, litBase, stepLit );
        }

        // After sunset (uGlobalDaylight -> 0), transition smoothly to flat twilight ambient illumination
        vec3 twilightFlat = mix( midShadowBase, material.diffuseColor, smoothstep( -0.1, 0.55, geometryNormal.y ) * 0.55 + 0.30 );
        celColor = mix( twilightFlat, celColor, uGlobalDaylight );

        ${snowWaveCode}
        ${blueIceCode}
        ${crevasseCode}

        // On low-quality direct render, apply twilight darkening here; medium/high apply it uniformly in composite pass
        if ( uToonDirectTwilight > 0.5 ) {
          celColor *= uGlobalTwilightTint;
        }

        reflectedLight.directDiffuse += celColor * ( 1.0 - uIndirectWeight * 0.5 );
      }

      void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
        // Minimal flat ambient lift (prevents smooth Lambertian plastic gradients)
        reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor ) * uIndirectWeight;
      }

      #define RE_Direct RE_Direct_Toon
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
      `,
    )
  }

  return mat
}

/** Preset materials aligned with docs/art-direction.md for terrain, obstacles, and props. */
export function createSnowMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-snow',
    color: PALETTE.snowLit,
    shadowColor: PALETTE.snowShadow,
    shadowTint: 0.92,
    bands: 3,
    surfaceEffect: 'snow',
    indirectWeight: 0.16,
  })
}

export function createSastrugiMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-sastrugi',
    color: PALETTE.snowLit,
    shadowColor: PALETTE.snowShadow,
    shadowTint: 0.95,
    bands: 2,
    rimStrength: 0.08,
    rimColor: PALETTE.sunPeach,
    indirectWeight: 0.14,
  })
}

export function createDeepSnowMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-deep-snow',
    color: PALETTE.deepSnowLit,
    shadowColor: PALETTE.deepSnowShadow,
    shadowTint: 0.9,
    bands: 2,
    indirectWeight: 0.16,
  })
}

export function createBlueIceMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-blue-ice',
    color: PALETTE.blueIce,
    shadowColor: PALETTE.crevasseDeep,
    shadowTint: 0.88,
    bands: 3,
    surfaceEffect: 'blueIce',
    specularStrength: 0.65,
    specularPower: 20.0,
    specularColor: PALETTE.blueIceHighlight,
    rimStrength: 0.18,
    rimColor: PALETTE.blueIceHighlight,
    indirectWeight: 0.18,
  })
}

export function createCrevasseMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-crevasse',
    color: PALETTE.crevasseDeep,
    shadowColor: PALETTE.crevasseAbyss,
    shadowTint: 0.95,
    bands: 2,
    surfaceEffect: 'crevasse',
    rimStrength: 0.14,
    rimColor: PALETTE.blueIce,
    indirectWeight: 0.1,
  })
}

export function createCanvasMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-canvas',
    color: PALETTE.canvas,
    shadowColor: PALETTE.canvasShadow,
    shadowTint: 0.82,
    bands: 3,
    side: DoubleSide,
  })
}

export function createWoodMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-wood',
    color: PALETTE.wood,
    shadowColor: PALETTE.woodShadow,
    shadowTint: 0.85,
    bands: 3,
  })
}

export function createRustAccentMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-rust-accent',
    color: PALETTE.rustOrange,
    shadowColor: PALETTE.rustShadow,
    shadowTint: 0.85,
    bands: 2,
    side: DoubleSide,
  })
}

export function createMetalMaterial(): MeshToonMaterial {
  return createToonMaterial({
    name: 'lfm-metal',
    color: PALETTE.metal,
    shadowColor: PALETTE.metalShadow,
    shadowTint: 0.85,
    bands: 2,
    specularStrength: 0.3,
    specularPower: 32.0,
    specularColor: PALETTE.snowLit,
  })
}

/**
 * Act 6 warm glowing tent lantern material.
 * Sets fog=false and HDR emissive intensity (> 1.0) so the warm amber glow
 * pierces through heavy whiteout fog and is protected from Act 6 desaturation.
 */
export function createTentGlowMaterial(emissiveIntensity = 1.55): MeshToonMaterial {
  const mat = createToonMaterial({
    name: 'lfm-tent-glow',
    color: '#FFB963',
    shadowColor: PALETTE.tentGlow,
    shadowTint: 0.35,
    bands: 2,
    emissive: '#F59A42',
    emissiveIntensity,
    fog: false,
    side: DoubleSide,
  })
  mat.userData.isWarmBeacon = true
  return mat
}

/** Warm backlit canvas for the Act 6 destination tent exterior sheets. */
export function createBacklitTentCanvasMaterial(): MeshToonMaterial {
  const mat = createToonMaterial({
    name: 'lfm-tent-canvas-backlit',
    color: '#D8A66E',
    shadowColor: '#A66A3E',
    shadowTint: 0.55,
    bands: 2,
    emissive: '#E88835',
    emissiveIntensity: 0.58,
    fog: false,
    side: DoubleSide,
  })
  mat.userData.isWarmBeacon = true
  return mat
}

/** Act 5 buried golden pocket watch beacon material. */
export function createWatchGlowMaterial(emissiveIntensity = 1.65): MeshToonMaterial {
  const mat = createToonMaterial({
    name: 'lfm-watch-glow',
    color: PALETTE.watchGlow,
    shadowColor: PALETTE.wood,
    shadowTint: 0.5,
    bands: 2,
    emissive: PALETTE.watchGlow,
    emissiveIntensity,
    fog: false,
  })
  mat.userData.isWarmBeacon = true
  return mat
}

export interface ToonMaterialSet {
  snow: MeshToonMaterial
  sastrugi: MeshToonMaterial
  deepSnow: MeshToonMaterial
  blueIce: MeshToonMaterial
  crevasse: MeshToonMaterial
  canvas: MeshToonMaterial
  wood: MeshToonMaterial
  rustAccent: MeshToonMaterial
  metal: MeshToonMaterial
  tentGlow: MeshToonMaterial
  watchGlow: MeshToonMaterial
  dispose(): void
}

export function createToonMaterialSet(): ToonMaterialSet {
  return {
    snow: createSnowMaterial(),
    sastrugi: createSastrugiMaterial(),
    deepSnow: createDeepSnowMaterial(),
    blueIce: createBlueIceMaterial(),
    crevasse: createCrevasseMaterial(),
    canvas: createCanvasMaterial(),
    wood: createWoodMaterial(),
    rustAccent: createRustAccentMaterial(),
    metal: createMetalMaterial(),
    tentGlow: createTentGlowMaterial(),
    watchGlow: createWatchGlowMaterial(),
    dispose() {
      this.snow.dispose()
      this.sastrugi.dispose()
      this.deepSnow.dispose()
      this.blueIce.dispose()
      this.crevasse.dispose()
      this.canvas.dispose()
      this.wood.dispose()
      this.rustAccent.dispose()
      this.metal.dispose()
      this.tentGlow.dispose()
      this.watchGlow.dispose()
    },
  }
}

// ---------------------------------------------------------------------------
// Volumetric Warm Beacon Aura (Act 6 destination tent & Act 5 pocket watch)
// ---------------------------------------------------------------------------

const AURA_VERTEX_SHADER = /* glsl */ `
  uniform float uScaleX;
  uniform float uScaleY;
  varying vec2 vUv;
  varying float vCamDist;
  void main() {
    vUv = uv;
    // Camera-facing billboard in view space centered at the local object origin
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vCamDist = length(mvCenter.xyz);
    mvCenter.xy += position.xy * vec2(uScaleX, uScaleY);
    gl_Position = projectionMatrix * mvCenter;
  }
`

const AURA_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uCoreColor;
  uniform vec3 uOuterColor;
  uniform float uBaseOpacity;
  uniform float uWhiteoutBoost;
  uniform float uNearFadeStart;
  uniform float uNearFadeEnd;
  uniform float uGlobalWhiteout;
  uniform float uGlobalTime;

  varying vec2 vUv;
  varying float vCamDist;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r >= 1.0) discard;

    float core = exp(-r * r * 4.5);
    float scatter = pow(1.0 - r, 2.2);
    float pulse = 0.95 + 0.05 * sin(uGlobalTime * 2.4);
    float nearFade = uNearFadeEnd > uNearFadeStart
      ? mix(0.28, 1.0, smoothstep(uNearFadeStart, uNearFadeEnd, vCamDist))
      : 1.0;

    vec3 col = mix(uOuterColor, uCoreColor, clamp(core * 1.1, 0.0, 1.0));
    float strength = (uBaseOpacity + uWhiteoutBoost * smoothstep(0.15, 0.85, uGlobalWhiteout)) * pulse * nearFade;
    float alpha = clamp((core * 0.62 + scatter * 0.52) * strength, 0.0, 0.78);
    gl_FragColor = vec4(col * 1.24, alpha);
    #include <colorspace_fragment>
  }
`

function createBeaconHaloMesh(options: {
  name: string
  scaleX: number
  scaleY: number
  coreColor: string
  outerColor: string
  baseOpacity: number
  whiteoutBoost: number
  nearFadeStart?: number
  nearFadeEnd?: number
  depthTest: boolean
  renderOrder: number
}): Mesh {
  const geo = new PlaneGeometry(1, 1)
  const mat = new ShaderMaterial({
    vertexShader: AURA_VERTEX_SHADER,
    fragmentShader: AURA_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: options.depthTest,
    fog: false,
    blending: NormalBlending,
    uniforms: {
      uScaleX: { value: options.scaleX },
      uScaleY: { value: options.scaleY },
      uCoreColor: { value: new Color(options.coreColor) },
      uOuterColor: { value: new Color(options.outerColor) },
      uBaseOpacity: { value: options.baseOpacity },
      uWhiteoutBoost: { value: options.whiteoutBoost },
      uNearFadeStart: { value: options.nearFadeStart ?? 0 },
      uNearFadeEnd: { value: options.nearFadeEnd ?? 0 },
      uGlobalWhiteout: TOON_GLOBAL_UNIFORMS.uGlobalWhiteout,
      uGlobalTime: TOON_GLOBAL_UNIFORMS.uGlobalTime,
    },
  })
  const mesh = new Mesh(geo, mat)
  mesh.name = options.name
  mesh.frustumCulled = false
  mesh.renderOrder = options.renderOrder
  mesh.userData.noOutline = true
  mesh.userData.isAtmosphere = true
  return mesh
}

function createTentAuraRig(): Group {
  const rig = new Group()
  rig.name = 'lfm-tent-warm-aura'
  rig.position.set(0, 1.4, 1.15)
  rig.userData.noOutline = true
  rig.userData.isAtmosphere = true

  // Tight luminous lantern core around the doorway & glowing canvas
  const core = createBeaconHaloMesh({
    name: 'lfm-tent-aura-core',
    scaleX: 10.5,
    scaleY: 8.2,
    coreColor: '#FFCB6B',
    outerColor: '#F5983E',
    baseOpacity: 0.42,
    whiteoutBoost: 0.34,
    nearFadeStart: 2.0,
    nearFadeEnd: 9.0,
    depthTest: true,
    renderOrder: 30,
  })

  // Wide atmospheric blizzard scatter glow visible from 150-250m away in Act 6 whiteout,
  // softening smoothly as the skier ducks through the doorway into the warm interior
  const scatter = createBeaconHaloMesh({
    name: 'lfm-tent-aura-scatter',
    scaleX: 30.0,
    scaleY: 22.0,
    coreColor: '#F5A04A',
    outerColor: '#E58032',
    baseOpacity: 0.14,
    whiteoutBoost: 0.40,
    nearFadeStart: 4.0,
    nearFadeEnd: 18.0,
    depthTest: false,
    renderOrder: 31,
  })

  rig.add(core, scatter)
  return rig
}

function createWatchAuraRig(): Group {
  const rig = new Group()
  rig.name = 'lfm-watch-warm-aura'
  rig.userData.noOutline = true
  rig.userData.isAtmosphere = true

  const glint = createBeaconHaloMesh({
    name: 'lfm-watch-glint',
    scaleX: 1.65,
    scaleY: 1.65,
    coreColor: '#FFF0B8',
    outerColor: PALETTE.watchGlow,
    baseOpacity: 0.36,
    whiteoutBoost: 0.25,
    depthTest: true,
    renderOrder: 29,
  })
  rig.add(glint)
  return rig
}

// ---------------------------------------------------------------------------
// Non-destructive Scene Material & Beacon Stylizer
// ---------------------------------------------------------------------------

type ConvertibleMaterial = MeshStandardMaterial | MeshLambertMaterial | MeshPhongMaterial

function isConvertibleMaterial(mat: Material): mat is ConvertibleMaterial {
  return (
    mat instanceof MeshStandardMaterial ||
    mat instanceof MeshLambertMaterial ||
    mat instanceof MeshPhongMaterial
  )
}

const tmpHsl = { h: 0, s: 0, l: 0 }
const tmpShadow = new Color()
const coolInkTint = new Color(PALETTE.ink)
const tmpBounds = new Box3()
const tmpWorldPos = new Vector3()

function findWarmTentBeaconAncestor(obj: Object3D): Object3D | null {
  let p: Object3D | null = obj
  while (p) {
    if (p.userData?.warmTentBeacon === true) return p
    p = p.parent
  }
  return null
}

function isCameraChild(obj: Object3D): boolean {
  let p: Object3D | null = obj.parent
  while (p) {
    if (p.type === 'PerspectiveCamera') return true
    p = p.parent
  }
  return false
}

function shouldCastShadow(mesh: Mesh): boolean {
  if (isCameraChild(mesh)) return false
  if (mesh.userData?.noOutline || mesh.userData?.isAtmosphere) return false
  const geo = mesh.geometry
  if (geo.type === 'PlaneGeometry') return false // flat terrain & ground patches receive, not cast
  if (mesh instanceof InstancedMesh) {
    // Flag poles, flags, and wind-carved snow drifts cast crisp lavender shadows
    return mesh.count <= 2000
  }
  if (!geo.boundingBox) geo.computeBoundingBox()
  if (geo.boundingBox) {
    tmpBounds.copy(geo.boundingBox)
    const spanX = (tmpBounds.max.x - tmpBounds.min.x) * Math.abs(mesh.scale.x)
    if (spanX > 45) return false // skip massive distant terrain/mesa chunks
  }
  return true
}

function convertToAntarcticToon(
  src: ConvertibleMaterial,
  geoType: string,
  inWarmTentBeacon: boolean,
): MeshToonMaterial {
  const col = src.color
  col.getHSL(tmpHsl)
  const r = col.r
  const g = col.g
  const b = col.b
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  // Only explicitly tagged light sources (warmTentBeacon tentLight/canvas & brass watch) emit light

  const common = {
    side: src.side,
    vertexColors: src.vertexColors,
    transparent: src.transparent,
    opacity: src.opacity,
    name: `lfm-auto-${src.name || src.id}`,
  }

  if (src.name === 'tentLight') {
    if (inWarmTentBeacon) {
      return createTentGlowMaterial(1.75)
    }
    // Act 1 daylight depot tent shares campTent() geometry: render its interior as shaded canvas, not a glowing beacon
    return createToonMaterial({
      ...common,
      color: '#8C7E6A',
      shadowColor: '#5B5252',
      shadowTint: 0.9,
      bands: 2,
      fog: true,
      indirectWeight: 0.18,
    })
  }

  if (src.name === 'brass') {
    return createWatchGlowMaterial(1.65)
  }

  if (src.name === 'canvas') {
    if (inWarmTentBeacon) {
      return createBacklitTentCanvasMaterial()
    }
    return createToonMaterial({
      ...common,
      color: PALETTE.canvas,
      shadowColor: PALETTE.canvasShadow,
      shadowTint: 0.85,
      bands: 3,
      side: DoubleSide,
      indirectWeight: 0.2,
    })
  }

  // Bright lit snow (#F4F1EC and similar high-value neutral surfaces)
  if (luma > 0.72 && tmpHsl.s < 0.28) {
    return createToonMaterial({
      ...common,
      color: col,
      shadowColor: PALETTE.snowShadow,
      shadowTint: 0.92,
      bands: 3,
      surfaceEffect: geoType === 'PlaneGeometry' ? 'snow' : 'none',
      indirectWeight: 0.16,
    })
  }

  // Blue ice (#6FC3DD) — distinguish vivid cyan ice from desaturated snow/cliff tones
  if (b > r + 0.12 && g > r + 0.06 && luma > 0.24 && tmpHsl.s > 0.42) {
    return createToonMaterial({
      ...common,
      color: col,
      shadowColor: PALETTE.crevasseDeep,
      shadowTint: 0.88,
      bands: 3,
      surfaceEffect: geoType === 'PlaneGeometry' ? 'blueIce' : 'none',
      specularStrength: 0.65,
      specularPower: 20.0,
      specularColor: PALETTE.blueIceHighlight,
      rimStrength: 0.18,
      rimColor: PALETTE.blueIceHighlight,
      indirectWeight: 0.18,
    })
  }

  // Deep crevasse abyss (#255471 / #2F6F9A)
  if (b > r + 0.05 && luma <= 0.24) {
    return createToonMaterial({
      ...common,
      color: col,
      shadowColor: PALETTE.crevasseAbyss,
      shadowTint: 0.95,
      bands: 2,
      surfaceEffect: geoType === 'PlaneGeometry' ? 'crevasse' : 'none',
      rimStrength: 0.14,
      rimColor: PALETTE.blueIce,
      indirectWeight: 0.1,
    })
  }

  // Cool drifts, powder snow, sastrugi ridges, ice cliffs
  if (luma > 0.42 && b >= r * 0.94 && tmpHsl.s < 0.38) {
    return createToonMaterial({
      ...common,
      color: col,
      shadowColor: PALETTE.deepSnowShadow,
      shadowTint: 0.92,
      bands: 2,
      rimStrength: 0.06,
      rimColor: PALETTE.sunPeach,
      indirectWeight: 0.16,
    })
  }

  // Warm props (canvas, wood, rust-orange flags, crates, sledges) -> cool violet-shifted shadow
  tmpShadow.copy(col).multiplyScalar(0.54).lerp(coolInkTint, 0.26)
  return createToonMaterial({
    ...common,
    color: col,
    shadowColor: tmpShadow.clone(),
    shadowTint: 0.86,
    bands: 3,
    indirectWeight: 0.2,
  })
}

/**
 * Non-destructively converts standard greybox MeshStandard/Lambert/Phong materials into
 * palette-matched flat cel toon materials, enhances Act 6 destination tent & Act 5 watch
 * with volumetric warm beacon halos, enables crisp lavender cast shadows on ridges/flags,
 * and cleanly restores originals when styleEnabled is toggled off.
 */
export class SceneToonStylizer {
  private readonly cache = new Map<string, MeshToonMaterial>()
  private readonly created: MeshToonMaterial[] = []
  private readonly originalByMesh = new WeakMap<Object3D, Material | Material[]>()
  private readonly stylizedMeshes = new Set<Mesh>()
  private readonly enhancedParents = new WeakSet<Object3D>()
  private readonly attachedAuras: Array<{ parent: Object3D; rig: Group }> = []
  private readonly backlitMeshes = new Set<Mesh>()
  private backlitTentCanvasMat: MeshToonMaterial | null = null
  private destinationTentMat: MeshToonMaterial | null = null

  private ensureTentGroupEnhanced(tentGroup: Object3D): void {
    if (this.enhancedParents.has(tentGroup)) return
    this.enhancedParents.add(tentGroup)

    // Backlight the tent's outer canvas walls so the whole tent glows warmly in Act 6 whiteout
    if (!this.backlitTentCanvasMat) {
      this.backlitTentCanvasMat = createBacklitTentCanvasMaterial()
      this.created.push(this.backlitTentCanvasMat)
    }

    tentGroup.traverse((child) => {
      if (!(child instanceof Mesh)) return
      const mat = child.material
      if (Array.isArray(mat)) return
      if (mat.name === 'canvas' || mat.name === 'lfm-auto-canvas') {
        if (!this.originalByMesh.has(child)) {
          this.originalByMesh.set(child, mat)
        }
        child.material = this.backlitTentCanvasMat!
        this.stylizedMeshes.add(child)
        this.backlitMeshes.add(child)
      }
    })

    const aura = createTentAuraRig()
    tentGroup.add(aura)
    this.attachedAuras.push({ parent: tentGroup, rig: aura })
  }

  private ensureWatchGroupEnhanced(watchGroup: Object3D): void {
    if (this.enhancedParents.has(watchGroup)) return
    this.enhancedParents.add(watchGroup)

    const aura = createWatchAuraRig()
    watchGroup.add(aura)
    this.attachedAuras.push({ parent: watchGroup, rig: aura })
  }

  apply(scene: Scene, shadowsEnabled = true): void {
    for (const entry of this.attachedAuras) {
      entry.rig.visible = true
    }
    if (this.backlitTentCanvasMat) {
      for (const mesh of this.backlitMeshes) {
        mesh.material = this.backlitTentCanvasMat
        this.stylizedMeshes.add(mesh)
      }
    }

    scene.traverse((obj) => {
      if (!(obj instanceof Mesh)) return
      if (obj.userData?.noOutline || obj.userData?.isAtmosphere || obj.userData?.keepMaterial) return
      const current = obj.material
      if (Array.isArray(current)) return

      // Ensure shadows stay in sync with current quality tier
      if (!isCameraChild(obj)) {
        obj.receiveShadow = shadowsEnabled
        obj.castShadow = shadowsEnabled && shouldCastShadow(obj)
      }

      if (!isConvertibleMaterial(current)) return

      // Only apply Act 6 warm lantern backlighting & scatter aura to the explicitly tagged destination tent
      const beaconTent = findWarmTentBeaconAncestor(obj)
      const isWarmTent = beaconTent !== null
      if (beaconTent && current.name === 'tentLight') {
        this.ensureTentGroupEnhanced(beaconTent)
      }
      // Detect pocketWatch() from props.ts via its named 'brass' casing
      if (current.name === 'brass' && obj.parent) {
        this.ensureWatchGroupEnhanced(obj.parent)
      }

      // Legacy ConeGeometry destination tent fallback (only at far end of track)
      obj.getWorldPosition(tmpWorldPos)
      const isLegacyEndTent =
        !isWarmTent &&
        tmpWorldPos.z < -2800 &&
        obj.geometry.type === 'ConeGeometry' &&
        current.color.r > 0.5 &&
        current.color.g > 0.4

      let toon: MeshToonMaterial | undefined
      if (isLegacyEndTent) {
        if (!this.destinationTentMat) {
          this.destinationTentMat = createTentGlowMaterial(1.6)
          this.created.push(this.destinationTentMat)
        }
        toon = this.destinationTentMat
      } else {
        const key = `${current.uuid}:${obj.geometry.type}:${isWarmTent ? 'beacon' : 'std'}`
        toon = this.cache.get(key)
        if (!toon) {
          toon = convertToAntarcticToon(current, obj.geometry.type, isWarmTent)
          this.cache.set(key, toon)
          this.created.push(toon)
        }
      }

      if (!this.originalByMesh.has(obj)) {
        this.originalByMesh.set(obj, current)
      }
      obj.material = toon
      this.stylizedMeshes.add(obj)
    })
  }

  restore(): void {
    for (const mesh of this.stylizedMeshes) {
      const orig = this.originalByMesh.get(mesh)
      if (orig) mesh.material = orig
      mesh.castShadow = false
      mesh.receiveShadow = false
    }
    this.stylizedMeshes.clear()
    for (const entry of this.attachedAuras) {
      entry.rig.visible = false
    }
  }

  dispose(): void {
    this.restore()
    for (const entry of this.attachedAuras) {
      entry.parent.remove(entry.rig)
      entry.rig.traverse((child) => {
        if (child instanceof Mesh) {
          child.geometry.dispose()
          if (child.material instanceof Material) child.material.dispose()
        }
      })
    }
    this.attachedAuras.length = 0
    for (const mat of this.created) {
      mat.dispose()
    }
    this.created.length = 0
    this.cache.clear()
  }
}
