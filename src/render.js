import scenes from "./scenes/index.js";

export const PALETTES = {
  neon: [[0.1, 0.9, 1.0], [0.7, 0.2, 1.0], [1.0, 0.2, 0.6]],
  feu: [[1.0, 0.8, 0.1], [1.0, 0.35, 0.05], [0.7, 0.05, 0.2]],
  océan: [[0.1, 1.0, 0.7], [0.1, 0.5, 1.0], [0.3, 0.1, 0.8]],
};

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

// Les bandes passent par une texture 64x1 : en WebGL1 un tableau uniforme
// ne peut pas être indexé par une variable dans un fragment shader.
const HEADER = `precision highp float;
uniform float uTime, uBass, uMid, uTreble, uLevel, uSens, uAlpha;
uniform vec2 uRes;
uniform vec3 uPal0, uPal1, uPal2;
uniform sampler2D uBandsTex;
float band(float x){ return texture2D(uBandsTex, vec2(clamp(x,0.0,1.0), 0.5)).r; }
vec3 pal(float t){ t = clamp(t,0.0,1.0); return t < 0.5 ? mix(uPal0, uPal1, t*2.0) : mix(uPal1, uPal2, t*2.0-2.0+1.0); }
`;
const FOOT = `void main(){ gl_FragColor = vec4(scene(gl_FragCoord.xy / uRes), uAlpha); }`;

export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };

  const programs = {};
  for (const sc of scenes) {
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, HEADER + sc.fragment + FOOT);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(prog));
      return null;
    }
    programs[sc.name] = { prog, u: (n) => gl.getUniformLocation(prog, n) };
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(64));

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const state = { frame: null, sens: 1, scene: scenes[0].name, prev: null, fadeStart: 0, fadeMs: 0, pal: PALETTES.neon };

  const drawScene = (name, t, alpha) => {
    const { prog, u } = programs[name];
    gl.useProgram(prog);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const f = state.frame;
    gl.uniform1f(u("uTime"), t / 1000);
    gl.uniform2f(u("uRes"), canvas.width, canvas.height);
    gl.uniform1f(u("uBass"), f ? f.bass : 0);
    gl.uniform1f(u("uMid"), f ? f.mid : 0);
    gl.uniform1f(u("uTreble"), f ? f.treble : 0);
    gl.uniform1f(u("uLevel"), f ? f.level : 0);
    gl.uniform1f(u("uSens"), state.sens);
    gl.uniform1f(u("uAlpha"), alpha);
    gl.uniform3fv(u("uPal0"), state.pal[0]);
    gl.uniform3fv(u("uPal1"), state.pal[1]);
    gl.uniform3fv(u("uPal2"), state.pal[2]);
    gl.uniform1i(u("uBandsTex"), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    setScene(name, fadeMs = 600) {
      if (!programs[name] || name === state.scene) return;
      state.prev = state.scene;
      state.scene = name;
      state.fadeStart = performance.now();
      state.fadeMs = fadeMs;
    },
    setPalette(name) {
      state.pal = PALETTES[name] || PALETTES.neon;
    },
    update(frame, settings) {
      state.frame = frame;
      if (settings) state.sens = settings.sensitivity;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const b = frame ? Uint8Array.from(frame.bands, (v) => Math.min(255, Math.max(0, v))) : new Uint8Array(64);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 1, gl.LUMINANCE, gl.UNSIGNED_BYTE, b);
    },
    resize() {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(t) {
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const k = state.prev ? Math.min(1, (performance.now() - state.fadeStart) / Math.max(1, state.fadeMs)) : 1;
      if (state.prev && k < 1) {
        drawScene(state.prev, t, 1);
        drawScene(state.scene, t, k);
      } else {
        state.prev = null;
        drawScene(state.scene, t, 1);
      }
    },
  };
}
