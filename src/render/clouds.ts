// Shared contour field. Chapter I supplies storm and wind, the two towns use clear skies.
export const SCULPTED_CLOUDS = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    mat2 rot = mat2(0.84, 0.54, -0.54, 0.84);
    for (int i = 0; i < 3; i++) {
      v += a * valueNoise(p);
      p = rot * p * 2.05 + vec2(19.3, 27.1);
      a *= 0.46;
    }
    return v;
  }

  // Sculpted Moebius cumulus towers, multi-tiered lenticular saucers & sweeping high plumes
  // Returns vec3(signedDist, litGrad, internalCreaseDist)
  vec3 evalSculptedClouds(vec3 dir, float storm, vec2 wind) {
    float az = atan(dir.x, -dir.z); // 0 straight ahead (-Z)
    float elev = dir.y;
    // Advect the contour noise with the cloud mass. Each depth has its
    // own period and velocity so fresh banks enter before the last clears.
    float drift = wind.x;
    float roll = wind.y;
    float localAz = az - drift * 0.78;
    elev += 0.008 * sin(localAz * 6.0 + roll) + 0.004 * sin(az * 11.0 - roll * 1.4);

    // Multi-frequency hand-drawn organic contour warp
    float wA = fbm3(vec2(localAz * 4.2, elev * 10.0 + 1.2 + roll * 0.48)) - 0.5;
    float wB = fbm3(vec2((az - drift) * 8.5 + 4.1, elev * 16.5 - 2.3 - roll * 0.25)) - 0.5;

    // 1. Monumental 5-tier stacked Moebius lenticular-cumulus tower (upper-left, matching 02-sastrugi.jpg)
    float cx = mod(az + 0.36 - drift * 0.66 + 1.04, 2.08) - 1.04;
    float s1 = 1.0 - length(vec2((cx - 0.03 + wA * 0.11) * 4.1, (elev - 0.178 + wB * 0.018) * 29.0));
    float s2 = 1.0 - length(vec2((cx + 0.02 + wA * 0.14) * 2.8, (elev - 0.226 + wB * 0.022) * 23.0));
    float s3 = 1.0 - length(vec2((cx - 0.02 + wA * 0.13) * 3.2, (elev - 0.278 + wB * 0.024) * 20.0));
    float s4 = 1.0 - length(vec2((cx + 0.04 + wA * 0.13) * 3.7, (elev - 0.330 + wB * 0.026) * 18.0));
    // Billowing cauliflower cumulus crown bursting upward above the saucer tiers (organic overlapping puffs, no vertical seam)
    float c1 = 1.0 - length(vec2((cx - 0.08 + wA * 0.14) * 4.6, (elev - 0.382 + wB * 0.030) * 12.5));
    float c2 = 1.0 - length(vec2((cx + 0.05 + wA * 0.14) * 4.3, (elev - 0.408 + wB * 0.032) * 11.5));
    float c3 = 1.0 - length(vec2((cx - 0.01 + wA * 0.13) * 5.2, (elev - 0.455 + wB * 0.034) * 12.5));
    float c4 = 1.0 - length(vec2((cx + 0.13 + wA * 0.11) * 6.4, (elev - 0.358 + wB * 0.026) * 16.5));
    float saucers = max(max(s1, s2), max(s3, s4));
    float crown = max(max(c1, c2), max(c3, c4));
    float tower = max(saucers, crown) * 0.145;
    // Clean horizontal saucer shelf creases only (no vertical bisector line)
    float towerCrease = min(min(abs(s2 - s1), abs(s3 - s2)), min(abs(s4 - s3), abs(crown - saucers) * 1.3));
    float towerLit = clamp((elev - 0.165) * 3.8 + (cx + 0.18) * 0.50 + wA * 0.45 + max(0.0, crown) * 0.36, 0.0, 1.0);

    // 2. Crisp detached floating lenticular puff (upper-center-right, like 02-sastrugi.jpg)
    vec2 pSmall = vec2(mod(az - 0.16 - drift * 1.32 + 0.79, 1.58) - 0.79, elev - 0.278 - 0.024 * sin(roll));
    float smallPuff = (1.0 - length(vec2((pSmall.x + wA * 0.05) * 7.2, (pSmall.y + wB * 0.014) * 34.0))) * 0.10;
    float smallLit = clamp(0.46 + pSmall.y * 16.0 + wA * 0.34, 0.0, 1.0);

    // 3. Secondary mid-high sculpted cumulus puff cluster on upper-right (organic cauliflower lobes, not a straight strip)
    float ux = mod(az - 0.48 - drift * 0.94 + 0.97, 1.94) - 0.97;
    float u1 = 1.0 - length(vec2((ux + wA * 0.12) * 5.2, (elev - 0.245 + wB * 0.024) * 15.0));
    float u2 = 1.0 - length(vec2((ux - 0.11 + wA * 0.11) * 6.4, (elev - 0.215 + wB * 0.020) * 19.0));
    float u3 = 1.0 - length(vec2((ux + 0.12 + wA * 0.11) * 5.8, (elev - 0.282 + wB * 0.025) * 14.5));
    float plume = max(max(u1, u2), u3) * 0.125;
    float plumeCrease = min(abs(u1 - u2), abs(u1 - u3)) * 1.4;
    float plumeLit = clamp((elev - 0.19) * 5.2 + wA * 0.42, 0.0, 1.0);

    // 4. Sculpted cauliflower cumulus mountain banks flanking left & right horizon (multi-lobe billowing domes!)
    float azW = az - drift * 0.42;
    // Left flank sculpted cumulus domes
    float lx = mod(azW + 0.72 + 1.01, 2.02) - 1.01;
    float l1 = 1.0 - length(vec2((lx + wA * 0.11) * 5.4, (elev - 0.115 + wB * 0.022) * 11.5));
    float l2 = 1.0 - length(vec2((lx - 0.15 + wA * 0.10) * 6.5, (elev - 0.075 + wB * 0.018) * 14.5));
    float l3 = 1.0 - length(vec2((lx + 0.14 + wA * 0.11) * 5.8, (elev - 0.145 + wB * 0.024) * 10.8));
    float l4 = 1.0 - length(vec2((lx - 0.27 + wA * 0.09) * 7.8, (elev - 0.052 + wB * 0.015) * 18.0));
    // Right flank sculpted cumulus domes behind the flag row (echoing 02-sastrugi.jpg right)
    float rx = mod(azW - 0.56 + 1.01, 2.02) - 1.01;
    float r1 = 1.0 - length(vec2((rx + wA * 0.11) * 5.6, (elev - 0.125 + wB * 0.022) * 11.0));
    float r2 = 1.0 - length(vec2((rx + 0.14 + wA * 0.10) * 6.4, (elev - 0.088 + wB * 0.018) * 14.2));
    float r3 = 1.0 - length(vec2((rx - 0.14 + wA * 0.11) * 5.2, (elev - 0.158 + wB * 0.024) * 10.5));
    float r4 = 1.0 - length(vec2((rx + 0.27 + wA * 0.09) * 7.2, (elev - 0.062 + wB * 0.016) * 17.5));
    float r5 = 1.0 - length(vec2((rx - 0.27 + wA * 0.10) * 6.8, (elev - 0.095 + wB * 0.018) * 15.0));
    float leftBank = max(max(l1, l2), max(l3, l4));
    float rightBank = max(max(max(r1, r2), max(r3, r4)), r5);
    float flankDomes = max(leftBank, rightBank);
    // Clean horizontal cloud-base cutoff near horizon
    float bankBaseCut = (elev - (0.020 + wB * 0.012)) * 20.0;
    float bank = min(flankDomes, bankBaseCut) * 0.135;
    float bankCrease = min(min(abs(l1 - l3), abs(r1 - r3)), min(abs(r1 - r2), abs(r3 - r5))) * 1.45;
    float bankLit = clamp((elev - 0.025) * 6.0 + wA * 0.44 + max(0.0, flankDomes) * 0.24, 0.0, 1.0);

    // 5. Sweeping storm overcast clouds ONLY in Acts 5-6 (storm > 0.35)
    float stormMask = smoothstep(0.32, 0.85, storm);
    float stormField = -1.0;
    if (stormMask > 0.01) {
      float sn = fbm3(vec2((az - drift * 1.6) * 2.2, elev * 5.2 + wA * 0.4));
      stormField = (sn - mix(0.62, 0.28, stormMask)) * 0.28 * stormMask - smoothstep(0.55, 0.85, elev) * 0.12;
    }

    float d = bank;
    float lit = bankLit;
    float crease = min(bankCrease, abs(bankLit - 0.46));

    if (smallPuff > d) {
      d = smallPuff;
      lit = smallLit;
      crease = abs(smallLit - 0.44);
    }
    if (plume > d) {
      d = plume;
      lit = plumeLit;
      crease = min(plumeCrease * 1.4, abs(plumeLit - 0.46));
    }
    if (tower > d) {
      d = tower;
      lit = towerLit;
      crease = min(towerCrease * 1.45, abs(towerLit - 0.40));
    }
    if (stormField > d) {
      d = stormField;
      lit = clamp(0.28 + (elev - 0.08) * 1.8 + wA * 0.45, 0.0, 0.80);
      crease = abs(lit - 0.45);
    }

    return vec3(d, lit, crease);
  }

`

// Keep the sky in linear space up to the one output transform. Compress the
// vertical field for a street-level view, so the silhouettes clear the eaves.
export const CITY_CLOUDS = /* glsl */ `
 ${SCULPTED_CLOUDS}
 vec3 cityClouds(vec3 base, vec3 ray, float t, float daylight, float lightDistance) {
   if (ray.y < .008) return base;
   vec3 dir = vec3(ray.x, ray.y * 1.48, ray.z);
   vec3 shape = evalSculptedClouds(dir, 0., vec2(.004*t, t*.021));
   float w = max(fwidth(shape.x), .0015);
   float weight = smoothstep(-w, w, shape.x) * smoothstep(.008,.055,ray.y)
                 * (1.-smoothstep(.49,.65,ray.y)) * smoothstep(.042,.115,lightDistance);
   float bands = .32*smoothstep(.24,.29,shape.y) + .38*smoothstep(.49,.54,shape.y)
               + .30*smoothstep(.75,.8,shape.y);
   vec3 shadow = mix(vec3(.116,.115,.241), vec3(.59,.53,.68), daylight);
   vec3 rim = mix(vec3(.42,.46,.7), vec3(1.,.928,.816), daylight);
   vec3 paint = mix(shadow,rim,bands);
   paint += vec3(.129,.046,.004) * (1.-abs(bands*2.-1.))*daylight;
   paint += vec3(.21,.153,.116)*exp(-lightDistance*5.);
   float seam = 1.-smoothstep(0., max(fwidth(shape.z),.006),shape.z);
   float edge = 1.-smoothstep(.28*w,1.49*w,abs(shape.x));
   paint = mix(paint,vec3(.064,.045,.112),max(.15*seam,.55*edge));
   return mix(base,paint,.94*weight);
 }
`
