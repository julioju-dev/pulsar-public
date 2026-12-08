// Cinq lignes ondulantes ; l'amplitude de chacune suit une zone du spectre, la vitesse suit les médiums.
export default {
  name: "waves",
  fragment: `
vec3 scene(vec2 uv){
  vec3 col = vec3(0.02, 0.0, 0.05);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float b = clamp(band(0.06 + fi * 0.17) * uSens, 0.0, 1.0);
    float y = 0.5 + sin(uv.x * (5.0 + fi * 3.0) + uTime * (0.8 + fi * 0.35 + uMid * 3.0) + fi) * (0.03 + 0.24 * b);
    float d = abs(uv.y - y);
    col += pal(fi / 4.0) * (0.0035 / (d + 0.002) + 0.012 / (d + 0.03) * b);
  }
  return col;
}`,
};
