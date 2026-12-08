import test from "node:test";
import assert from "node:assert/strict";
import { makeFrame, makeSettings, parseMessage } from "../src/channel.js";

const lv = { bass: 0.5, mid: 0.2, treble: 0.1, level: 0.3 };

test("parseMessage rejette null, une chaîne et un type inconnu", () => {
  assert.equal(parseMessage(null), null);
  assert.equal(parseMessage("x"), null);
  assert.equal(parseMessage({ t: "autre" }), null);
});

test("parseMessage rejette une trame avec NaN", () => {
  const f = makeFrame(new Uint8Array(64), { ...lv, bass: NaN });
  assert.equal(parseMessage(f), null);
});

test("makeFrame → parseMessage aller-retour", () => {
  const f = makeFrame(new Uint8Array(64).fill(10), lv);
  const p = parseMessage(f);
  assert.equal(p.t, "frame");
  assert.equal(p.bands.length, 64);
  assert.equal(p.bass, 0.5);
});

test("parseMessage borne sensitivity à [0.1, 4]", () => {
  const hi = parseMessage(makeSettings({ scene: "bars", palette: "neon", sensitivity: 99, smoothing: 0.5 }));
  const lo = parseMessage(makeSettings({ scene: "bars", palette: "neon", sensitivity: -3, smoothing: 0.5 }));
  assert.equal(hi.sensitivity, 4);
  assert.equal(lo.sensitivity, 0.1);
});
