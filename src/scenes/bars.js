// Spectre en barres : 64 barres, hauteur = énergie de la bande × sensibilité.
export default {
  name: "bars",
  fragment: `
vec3 scene(vec2 uv){
  float x = uv.x * 64.0;
  float cell = fract(x);
  float h = clamp(band((floor(x) + 0.5) / 64.0) * uSens, 0.0, 1.0);
  float on = step(uv.y, h * 0.9) * step(0.1, cell) * step(cell, 0.9);
  float glow = exp(-abs(uv.y - h * 0.9) * 18.0) * h * 0.5;
  return pal(uv.x) * (on * (0.55 + 0.45 * uv.y / max(h, 0.05)) + glow) + vec3(0.02, 0.0, 0.05);
}`,
};
