// Regroupe une FFT (Uint8Array) en n bandes en échelle log (au moins 1 bin par bande).
export function toBands(freq, n = 64) {
  const out = new Uint8Array(n);
  const bins = freq.length;
  let start = 0;
  for (let i = 0; i < n; i++) {
    const end = Math.max(start + 1, Math.round(Math.pow(bins, (i + 1) / n)));
    const stop = Math.min(end, bins);
    let sum = 0;
    for (let k = start; k < stop; k++) sum += freq[k];
    out[i] = stop > start ? Math.round(sum / (stop - start)) : 0;
    start = stop;
  }
  return out;
}

const avg = (b, from, to) => {
  let s = 0;
  for (let i = from; i < to; i++) s += b[i];
  return to > from ? s / (to - from) / 255 : 0;
};

// Basses / médiums / aigus (tiers des bandes) et niveau global, valeurs 0-1.
export function levels(bands) {
  const t = Math.floor(bands.length / 3);
  return {
    bass: avg(bands, 0, t),
    mid: avg(bands, t, 2 * t),
    treble: avg(bands, 2 * t, bands.length),
    level: avg(bands, 0, bands.length),
  };
}

// Lissage temporel. `prev` (Float32Array) est l'état : le garder en flottant évite
// qu'un arrondi à chaque image fige une valeur résiduelle au lieu de retomber à 0.
export function smoothBands(prev, next, k) {
  const out = new Uint8Array(prev.length);
  for (let i = 0; i < prev.length; i++) {
    prev[i] = prev[i] * k + next[i] * (1 - k);
    out[i] = Math.round(prev[i]);
  }
  return out;
}
