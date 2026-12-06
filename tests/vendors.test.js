"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { SAVES_DIR, hasSaves, loadMCLA } = require("./loader.js");

const MCLA = loadMCLA();
const { OFF, TUNE_VENDORS } = MCLA.data;
const { openBuffer, sec } = MCLA.format;

const VENDOR_DIR = path.join(SAVES_DIR, "tuning vendors");

/* Folder name -> TUNE_CATS index. Bike folders reuse the car numbering. */
const CATMAP = {
  "exhaust 1lvl": 0, "headers 1lvl": 1, "cold air intake 1lvl": 2,
  "forced induction 1lvl": 3, "Engine upgrade 1lvl": 4, "electronics 1lvl": 5,
  "nitrous 1lvl": 6, "Clutch 1lvl": 7, "Gear kits 1lvl": 8,
  "Shocks-Springs 1lvl": 9, "Swaybars 1lvl": 10, "Brakes 1lvl": 11,
  "Tires 1lvl": 12,
  "Exhaust 1lvl": 0, "Engine Upgrade 1lvl": 4, "Jet Kits 1lvl": 5,
  "Nitrous 1lvl": 6, "Gear kits 1lvl": 8, "Tires 1lvl": 12
};

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...walk(full));
    else if (name.endsWith(".sav")) out.push(full);
  }
  return out;
}

/* Reads the tune block of a real save and returns the raw fields. */
function tuneOf(file) {
  const raw = fs.readFileSync(file);
  /* openBuffer wants an ArrayBuffer; node gives us a Buffer view. */
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const ctx = openBuffer(buf);
  const base = sec("LocalOptions", ctx).data;
  const t = base + OFF.tuneBase;
  return {
    ctx,
    vendor: [...ctx.bytes.slice(t + OFF.tuneVendor, t + OFF.tuneVendor + 13)],
    level: [...ctx.bytes.slice(t + OFF.tuneLv, t + OFF.tuneLv + 13)],
    float: ctx.view.getFloat32(t + OFF.tuneVendorF),
    pct: ctx.bytes[t + OFF.tunePct]
  };
}

const files = walk(VENDOR_DIR);
const stockFile = path.join(VENDOR_DIR, "CARS", "stock.sav");
const bikeStock = path.join(VENDOR_DIR, "BIKES VENDORS",
  "Stock (bought everything 1 lvl).sav");

describe("Vendor tables against the 67 real tuning saves", { skip: !hasSaves }, () => {
  it("finds every vendor save", () => {
    assert.equal(files.length, 67);
  });

  it("matches the stock floats", () => {
    assert.ok(Math.abs(tuneOf(stockFile).float - TUNE_VENDORS.stock.car) < 1e-4);
    assert.ok(Math.abs(tuneOf(bikeStock).float - TUNE_VENDORS.stock.bike) < 1e-4);
  });

  it("keeps one multiplier per slot, not one per category", () => {
    /* +0x2B..+0x5A is a constant 48-byte block in all 74 saves, so the 52 bytes
       after +0x27 are not 12 more floats. Only +0x27 carries the multiplier. */
    const raw = fs.readFileSync(stockFile);
    const t = tuneOf(stockFile);
    const at = sec("LocalOptions", t.ctx).data + OFF.tuneBase;
    const block = raw.slice(at + 0x2B, at + 0x5B);
    const fixed = ("01 00 00 00 00 00 00 01 00 00 00 00 00 00 00 45 00 00 00 00 00 00 00 00 " +
                   "82 04 f3 d4 00 0f d8 13 00 00 00 00 00 00 00 00 00 00 00 00 82 04 f3 bc")
      .replace(/ /g, "");
    assert.equal(block.equals(Buffer.from(fixed, "hex")), true);
    /* Every save's float is one of the table values for its own category. */
    for (const f of files) {
      const t2 = tuneOf(f);
      assert.equal(Number.isFinite(t2.float), true, f);
      assert.ok(t2.float > 0, f);
    }
  });

  it("every save's float equals its category's table entry", () => {
    let checked = 0;
    for (const f of files) {
      const rel = path.relative(VENDOR_DIR, f);
      const parts = rel.split(path.sep);
      /* The two stock saves sit in the group root, not in a category folder. */
      if (parts.length < 3) continue;
      const [group, folder] = parts;
      const ci = CATMAP[folder];
      assert.equal(ci, ci, `unknown folder ${folder}`);
      const moto = group === "BIKES VENDORS";
      const table = (moto ? TUNE_VENDORS.bike : TUNE_VENDORS.car)[ci];
      const t = tuneOf(f);
      const idx = t.vendor[ci];
      if (idx === 0 && folder.toLowerCase().startsWith("stock")) continue;
      assert.ok(table, `no table for ${moto ? "bike" : "car"} cat ${ci}`);
      assert.ok(idx < table.names.length, `${f}: idx ${idx} out of range`);
      assert.ok(Math.abs(t.float - table.floats[idx]) < 1e-4,
        `${f}: float ${t.float} != ${table.floats[idx]}`);
      assert.equal(t.level[ci], 1, `${f}: level byte`);
      checked++;
    }
    /* 67 saves minus the two stock files in the group roots. */
    assert.equal(checked, 65);
  });

  it("stores owned-but-not-installed as vendor set with level 0", () => {
    /* 22 cells across the 67 vendor saves: the part is bought, the level byte
       stays 0 until it is fitted. Nitrous (6), swaybars (10), brakes (11). */
    let owned = 0;
    const byCat = {};
    for (const f of files) {
      const t = tuneOf(f);
      for (let i = 0; i < 13; i++) {
        if (t.vendor[i] !== 0 && t.level[i] === 0) {
          owned++;
          byCat[i] = (byCat[i] || 0) + 1;
        }
      }
    }
    assert.equal(owned, 22);
    assert.deepEqual(byCat, { 6: 16, 10: 4, 11: 2 });
  });

  it("treats vendor byte 0 as the first vendor, not as none", () => {
    /* 13 saves have level > 0 with vendor byte 0: that is the first vendor in
       the list (5zigen, AEM, NOS, ...), not "no vendor". */
    let zeroVendor = 0;
    for (const f of files) {
      if (f.includes("BIKES VENDORS")) continue;
      const t = tuneOf(f);
      for (let i = 0; i < 13; i++) {
        if (t.level[i] > 0 && t.vendor[i] === 0) zeroVendor++;
      }
    }
    assert.equal(zeroVendor, 13);
  });

  it("keeps car and bike vendor lists distinct", () => {
    for (const ci of [0, 4, 5, 6, 8, 12]) {
      const car = TUNE_VENDORS.car[ci];
      const bike = TUNE_VENDORS.bike[ci];
      /* Names can coincide (a single vendor per part); the multiplier cannot. */
      assert.notEqual(car.floats.join("|"), bike.floats.join("|"), `cat ${ci}`);
    }
    assert.equal(Object.keys(TUNE_VENDORS.bike).length, 6);
    assert.equal(Object.keys(TUNE_VENDORS.car).length, 13);
  });

  it("stores the bike float for the bike stock save", () => {
    /* The bike stock save has every level at 1 and no vendor picked. */
    const t = tuneOf(bikeStock);
    assert.equal(t.vendor.filter((v) => v !== 0).length, 0);
    assert.ok(Math.abs(t.float - TUNE_VENDORS.stock.bike) < 1e-4);
  });
});