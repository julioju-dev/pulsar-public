import { createAudio } from "./audio.js";
import { createRenderer } from "./render.js";
import { openChannel, makeFrame, makeSettings } from "./channel.js";

const $ = (id) => document.getElementById(id);
const audio = createAudio();
const channel = openChannel(() => {});
const preview = createRenderer($("preview"));
const msg = (text) => ($("msg").textContent = text);

const settings = () =>
  makeSettings({ scene: $("scene").value, palette: $("palette").value, sensitivity: +$("sens").value, smoothing: +$("smooth").value });

const applySettings = () => {
  const s = settings();
  channel.send(s);
  if (preview) {
    preview.setScene(s.scene);
    preview.setPalette(s.palette);
  }
};

// Appel utilisateur → erreur lisible dans la page, jamais d'exception non gérée.
const run = (fn) => fn().then(() => msg(""), (e) => msg(e.message));

$("open").onclick = () => window.open("output.html", "pulsar-output");
const clearPlayer = () => $("player").replaceChildren();
$("mic").onclick = () => run(() => audio.useMic().then(clearPlayer));
$("stop").onclick = () => {
  audio.stop();
  clearPlayer();
};
$("file").onchange = (e) => {
  const file = e.target.files[0];
  e.target.value = ""; // permet de rechoisir le même fichier après une erreur
  if (!file) return;
  run(() =>
    audio.useFile(file).then((el) => {
      el.controls = true;
      $("player").replaceChildren(el); // pause / volume / position
    })
  );
};
for (const id of ["scene", "palette", "sens", "smooth"]) $(id).oninput = applySettings;

applySettings();
setInterval(applySettings, 1000); // une Sortie ouverte plus tard récupère les réglages

if (preview) {
  addEventListener("resize", () => preview.resize());
  preview.resize();
}

let last = null;
const tick = () => {
  const { bands, lv } = audio.getFrame(+$("smooth").value);
  last = makeFrame(bands, lv);
  channel.send(last);
};
// Les envois ne passent pas par requestAnimationFrame : Chrome le suspend quand la fenêtre est
// réduite ou recouverte, et la Sortie (projecteur) retomberait à zéro. Le minuteur d'un Worker
// n'est pas freiné.
const worker = new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),16)"], { type: "text/javascript" })));
worker.onmessage = tick;

const loop = (t) => {
  if (preview && last) {
    preview.update(last, { sensitivity: +$("sens").value });
    preview.draw(t);
  }
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
window.ready = true;
