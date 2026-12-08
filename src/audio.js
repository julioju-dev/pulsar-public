import { toBands, levels, smoothBands } from "./bands.js";

// Un seul AudioContext (créé au premier geste). Micro : analysé mais pas rejoué (pas de larsen).
export function createAudio() {
  let ctx, analyser, current, data;
  const prev = new Float32Array(64);

  const ensure = () => {
    if (ctx) return;
    ctx = new AudioContext();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    data = new Uint8Array(analyser.frequencyBinCount);
  };

  const stop = () => {
    if (!current) return;
    current.node.disconnect();
    current.stop();
    current = null;
  };

  const swap = (node, release) => {
    stop();
    current = { node, stop: release };
    node.connect(analyser);
  };

  return {
    stop,

    async useMic() {
      ensure();
      await ctx.resume();
      let stream;
      try {
        // Sans ces réglages le navigateur traite la musique comme une visioconférence
        // (suppression de bruit, gain auto) et écrase le signal.
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
      } catch {
        throw new Error("Micro refusé ou introuvable. Autorise-le dans le navigateur.");
      }
      swap(ctx.createMediaStreamSource(stream), () => stream.getTracks().forEach((t) => t.stop()));
    },

    async useFile(file) {
      ensure();
      await ctx.resume();
      const url = URL.createObjectURL(file);
      const el = new Audio(url);
      el.loop = true;
      const free = () => {
        el.pause();
        el.removeAttribute("src");
        el.load();
        URL.revokeObjectURL(url);
      };
      try {
        await el.play();
      } catch {
        free();
        throw new Error("Fichier audio illisible : " + file.name);
      }
      const node = ctx.createMediaElementSource(el);
      node.connect(ctx.destination); // on entend le fichier
      swap(node, free);
      return el;
    },

    getFrame(smoothing = 0.6) {
      let raw = new Uint8Array(64);
      if (analyser) {
        analyser.getByteFrequencyData(data);
        raw = toBands(data, 64);
      }
      const bands = smoothBands(prev, raw, smoothing);
      return { bands, lv: levels(bands) };
    },
  };
}
