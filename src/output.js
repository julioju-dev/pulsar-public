import { createRenderer } from "./render.js";
import { openChannel } from "./channel.js";

const canvas = document.getElementById("c");
const renderer = createRenderer(canvas);

if (!renderer) {
  document.getElementById("err").style.display = "grid";
} else {
  let frame = null;
  let lastAt = 0;
  let settings = { sensitivity: 1 };

  openChannel((m) => {
    if (m.t === "frame") {
      frame = m;
      lastAt = performance.now();
    } else if (m.t === "settings") {
      settings = m;
      renderer.setScene(m.scene);
      renderer.setPalette(m.palette);
    }
  });

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  };
  addEventListener("keydown", (e) => e.key.toLowerCase() === "f" && toggleFullscreen());
  addEventListener("dblclick", toggleFullscreen);
  addEventListener("resize", () => renderer.resize());
  renderer.resize();

  // Sans trame depuis 1 s (Contrôle fermée ou muette) : retombée douce vers zéro.
  const decay = () => {
    if (!frame || performance.now() - lastAt < 1000) return;
    frame = { ...frame, bands: frame.bands.map((v) => v * 0.92), bass: frame.bass * 0.92, mid: frame.mid * 0.92, treble: frame.treble * 0.92, level: frame.level * 0.92 };
  };

  const loop = (t) => {
    decay();
    renderer.update(frame, settings);
    renderer.draw(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.ready = true;
}
