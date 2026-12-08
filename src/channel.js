const SCENES = ["bars", "waves", "tunnel", "radial"];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const makeFrame = (bands, lv) => ({
  t: "frame",
  bands: Array.from(bands),
  bass: lv.bass,
  mid: lv.mid,
  treble: lv.treble,
  level: lv.level,
});

export const makeSettings = (s) => ({
  t: "settings",
  scene: s.scene,
  palette: s.palette,
  sensitivity: s.sensitivity,
  smoothing: s.smoothing,
});

// Valide un message reçu ; renvoie null s'il est invalide (jamais d'exception).
export function parseMessage(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.t === "frame") {
    const nums = [raw.bass, raw.mid, raw.treble, raw.level];
    if (!Array.isArray(raw.bands) || raw.bands.length !== 64) return null;
    if (!nums.every(Number.isFinite) || !raw.bands.every(Number.isFinite)) return null;
    return raw;
  }
  if (raw.t === "settings") {
    if (!Number.isFinite(raw.sensitivity) || !Number.isFinite(raw.smoothing)) return null;
    if (typeof raw.palette !== "string" || !SCENES.includes(raw.scene)) return null;
    return {
      ...raw,
      sensitivity: clamp(raw.sensitivity, 0.1, 4),
      smoothing: clamp(raw.smoothing, 0, 0.95),
    };
  }
  return null;
}

// Enveloppe BroadcastChannel("pulsar"). Sans BroadcastChannel : ne fait rien.
export function openChannel(onMessage) {
  if (typeof BroadcastChannel === "undefined") return { send() {}, close() {} };
  const ch = new BroadcastChannel("pulsar");
  ch.onmessage = (e) => {
    const m = parseMessage(e.data);
    if (m) onMessage(m);
  };
  return { send: (m) => ch.postMessage(m), close: () => ch.close() };
}
