// Tunnel hexagonal : la vitesse d'avance suit le niveau global, l'éclat de chaque face suit le spectre.
export default {
  name: "tunnel",
  fragment: `
vec3 scene(vec2 uv){
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float r = length(p) + 0.0001;
  float a = atan(p.y, p.x);
  float sector = 6.28318 / 6.0;
  float d = max(cos(floor(0.5 + a / sector) * sector - a) * r, 0.002);
  float z = -log(d) * 2.2 - uTime * (0.4 + uLevel * uSens * 3.0);
  float f = fract(z);
  float ring = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.12, 0.3, f));
  float face = clamp(band(abs(a) / 3.14159) * uSens, 0.0, 1.0);
  float fade = smoothstep(0.0, 0.12, d);
  vec3 c = pal(fract(z * 0.1 + uTreble)) * ring * (0.35 + face) * fade;
  return c + vec3(0.02, 0.0, 0.05) + pal(0.0) * 0.5 * uBass * uSens * exp(-d * 6.0);
}`,
};
