// Shared by the polar exterior, tent, Petersburg and Strasbourg.
// Keep the colour of lit edges. Ink must never turn a dark coat lighter.
export const PRINT_GLSL = /* glsl */ `
  vec3 inkContour(vec3 paint, vec3 ink, float strength) {
    return mix(paint,min(paint*.55,ink),clamp(strength,0.,.94));
  }
  vec3 paperFinish(vec3 paint) {
    // A fixed, sub-pixel dither. No frame-dependent shimmer or HTML over the HUD.
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    return max(paint + grain*(.0025+.013*paint),vec3(0.));
  }
`
