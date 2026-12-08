// Motif radial symétrique (8 secteurs) : le rayon pulse sur les basses, les pétales suivent le spectre.
export default {
  name: "radial",
  fragment: `
vec3 scene(vec2 uv){
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float r = length(p);
  float sector = 6.28318 / 8.0;
  float a = abs(mod(atan(p.y, p.x), sector) - sector * 0.5);
  float petal = band(a / (sector * 0.5)) * uSens;
  float R = 0.18 + 0.12 * clamp(uBass * uSens, 0.0, 1.0) + 0.2 * clamp(petal, 0.0, 1.0);
  float d = abs(r - R);
  float inner = abs(r - (0.08 + 0.06 * uBass * uSens));
  vec3 c = pal(fract(r * 1.5 + uTime * 0.05)) * (0.006 / (d + 0.004) + 0.003 / (inner + 0.004));
  return c + vec3(0.02, 0.0, 0.05);
}`,
};
