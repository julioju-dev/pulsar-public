import test from "node:test";
import assert from "node:assert/strict";
import { toBands, levels } from "../src/bands.js";

const silence = () => new Uint8Array(1024);

test("toBands renvoie n bandes", () => {
  assert.equal(toBands(silence(), 64).length, 64);
});

test("toBands sur du silence ne renvoie que des 0", () => {
  assert.ok(toBands(silence(), 64).every((v) => v === 0));
});

test("toBands : un pic en bas se retrouve dans les premières bandes", () => {
  const f = silence();
  f[2] = 255;
  const b = toBands(f, 64);
  assert.ok(b.slice(0, 16).some((v) => v > 0));
  assert.ok(b.slice(32).every((v) => v === 0));
});

test("levels sur du silence = 0 partout (pas NaN)", () => {
  const l = levels(toBands(silence(), 64));
  for (const k of ["bass", "mid", "treble", "level"]) assert.equal(l[k], 0);
});

test("levels : bass > treble pour un spectre grave", () => {
  const f = silence();
  f.fill(255, 0, 20);
  const l = levels(toBands(f, 64));
  assert.ok(l.bass > l.treble);
});

import { smoothBands } from "../src/bands.js";

test("smoothBands : après un son fort, le silence retombe à 0 même avec lissage 0.95", () => {
  const prev = new Float32Array(64).fill(255);
  const silent = new Uint8Array(64);
  let out;
  for (let i = 0; i < 300; i++) out = smoothBands(prev, silent, 0.95);
  assert.ok(Array.from(out).every((v) => v === 0));
});

test("smoothBands : mélange prev et next selon le lissage", () => {
  const out = smoothBands(new Float32Array(64).fill(100), new Uint8Array(64).fill(200), 0.5);
  assert.equal(out[0], 150);
});
