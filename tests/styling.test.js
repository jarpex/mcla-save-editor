"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { ROOT, loadMCLA, buildSyntheticSave } = require("./loader.js");

const MCLA = loadMCLA();
const { OFF, STYLING, STYLING_REGION } = MCLA.data;
const { openBuffer, slotAt, writeAppearance, writeStyling, readSlot, writeField } = MCLA.format;

const DIR = path.join(ROOT, "Saves example", "Broken Styling Test");
const BROKEN = path.join(DIR, "Created with editor cars.sav");
const CORRECT = path.join(DIR, "Correct styling.sav");

/* The styling area is the set of offsets that differ between prefabs. */
const STYLE_OFFS = STYLING_REGION.flatMap(([a, z]) => {
  const out = [];
  for (let i = a; i <= z; i++) out.push(i);
  return out;
});

function load(file) {
  const raw = fs.readFileSync(file);
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  return { raw, ctx: openBuffer(buf) };
}

function slotName(ctx, n) {
  return readSlot(n, ctx).car;
}

describe("Per-prefab styling blocks", () => {
  it("covers 36 prefabs and 2103 styling bytes", () => {
    assert.equal(Object.keys(STYLING).length, 36);
    assert.equal(STYLE_OFFS.length, 2103);
  });

  it("reproduces the bug: the editor left the previous car's styling", () => {
    const { ctx } = load(BROKEN);
    /* Slot 2 is a Charger CHP 96 but its styling matches slot 0 (Ducati). */
    const a = slotAt(2, ctx);
    const b = slotAt(0, ctx);
    let same = 0;
    for (const i of STYLE_OFFS) if (ctx.bytes[a + i] === ctx.bytes[b + i]) same++;
    assert.ok(same > STYLE_OFFS.length * 0.7, `expected leftover, got ${same}`);
  });

  it("writes the correct styling for a prefab, not the previous car's", () => {
    const { ctx } = load(BROKEN);
    const at = slotAt(2, ctx);
    writeAppearance(at, "vp_se_chv_chp_96", ctx);
    const { ctx: good } = load(CORRECT);
    const ref = slotAt(3, good); /* correct slot for the same prefab */
    let diff = 0;
    for (const i of STYLE_OFFS) if (ctx.bytes[at + i] !== good.bytes[ref + i]) diff++;
    assert.equal(diff, 0);
  });

  it("resets to the modal baseline for an unknown prefab", () => {
    const { ctx } = load(BROKEN);
    const at = slotAt(2, ctx);
    /* Dirty the styling area first. */
    for (const i of STYLE_OFFS) ctx.bytes[at + i] = 0xAA;
    const wrote = writeStyling(at, "vp_unknown_pickup_99", ctx);
    assert.equal(wrote, false);
    /* Every byte must now equal STYLING_BASE at that position. */
    const base = MCLA.data.STYLING_BASE;
    const raw = Buffer.from(base, "base64");
    for (let i = 0; i < STYLE_OFFS.length; i++) {
      assert.equal(ctx.bytes[at + STYLE_OFFS[i]], raw[i], `offset +0x${STYLE_OFFS[i].toString(16)}`);
    }
  });

  it("has no styling record for the city bus", () => {
    /* The bus is in the broken save only, so it was never sampled. */
    assert.equal(STYLING["vp_citybus_07"], undefined);
    /* The 1098 bike is in the correct save and does have a record. */
    assert.ok(STYLING["vpd_duc_1098_07"]);
  });

  it("writes styling without touching the prefab name", () => {
    const { buf } = buildSyntheticSave();
    const ctx = openBuffer(buf);
    const at = slotAt(0, ctx);
    writeField(at, 32, "vp_se_dge_chp_06", ctx);
    writeAppearance(at, "vp_se_dge_chp_06", ctx);
    assert.equal(readSlot(0, ctx).car, "vp_se_dge_chp_06");
    /* The styling area must have been written, not left at zero. */
    const base = Buffer.from(MCLA.data.STYLING_BASE, "base64");
    let nonzero = 0;
    for (let i = 0; i < STYLE_OFFS.length; i++) if (ctx.bytes[at + STYLE_OFFS[i]] !== 0) nonzero++;
    assert.ok(nonzero > 0, "styling area was not written");
    assert.ok(base.length === STYLE_OFFS.length);
  });
});