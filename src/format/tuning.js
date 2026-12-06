(() => {
  "use strict";

  const { OFF, TUNE_CATS, MOTO_CATS, MOTO, TUNE_VENDORS } = MCLA.data;
  const { setF32 } = MCLA.format;
  const { tuneAt, readSlot } = MCLA.format;

  const isMoto = (car) => Boolean(MOTO[car]);
  const tuneCatIdx = (car) => isMoto(car) ? MOTO_CATS : TUNE_CATS.map((_, i) => i);
  const tuneMaxByte = () => 2;
  const tuneLevel = (byte) => byte + 1;

  /* Cars and motorcycles share category indexes but not vendor lists. */
  const tuneVendors = (catIdx, moto) => (moto ? TUNE_VENDORS.bike : TUNE_VENDORS.car)[catIdx] || null;
  const tuneStockF = (moto) => TUNE_VENDORS.stock[moto ? "bike" : "car"];

  /* Numerator covers every category except Nitrous (6); the divisor is
     2*(n-1), so Tires still counts. Verified on all 74 real saves. */
  function tunePctAt(n, ctx = MCLA.state) {
    const { car } = readSlot(n, ctx);
    const idx = tuneCatIdx(car);
    const base = tuneAt(n, ctx);
    let sum = 0;
    for (let i = 0; i < idx.length; i++) {
      if (idx[i] === 6) continue;
      sum += Math.min(2, ctx.bytes[base + OFF.tuneLv + idx[i]]);
    }
    return Math.max(0, Math.min(100, Math.floor((sum * 100) / (2 * (idx.length - 1)))));
  }

  function tuneSet(n, catIdx, level, ctx = MCLA.state) {
    const v = Math.max(0, Math.min(tuneMaxByte(), level - 1));
    const base = tuneAt(n, ctx);
    ctx.bytes[base + OFF.tuneLv + catIdx] = v;
    ctx.bytes[base + OFF.tunePct] = tunePctAt(n, ctx);
    return v + 1;
  }

  function maxTune(n, ctx = MCLA.state) {
    const { car } = readSlot(n, ctx);
    const idx = tuneCatIdx(car);
    const top = tuneMaxByte();
    const base = tuneAt(n, ctx);
    for (const ci of idx) ctx.bytes[base + OFF.tuneLv + ci] = top;
    const pct = tunePctAt(n, ctx);
    ctx.bytes[base + OFF.tunePct] = pct;
    return pct;
  }

  function clearTune(n, ctx = MCLA.state) {
    const at = tuneAt(n, ctx);
    const { car } = readSlot(n, ctx);
    for (let i = 0; i < OFF.tuneN; i++) {
      ctx.bytes[at + OFF.tuneLv + i] = 0;
      ctx.bytes[at + OFF.tuneVendor + i] = 0;
    }
    /* One multiplier per slot, not one per category. */
    setF32(at + OFF.tuneVendorF, tuneStockF(isMoto(car)), ctx);
    ctx.bytes[at + OFF.tunePct] = 0;
  }

  const tuneVendorAt = (n, catIdx, ctx = MCLA.state) =>
    ctx.bytes[tuneAt(n, ctx) + OFF.tuneVendor + catIdx];

  function tuneVendorSet(n, catIdx, idx, ctx = MCLA.state) {
    const at = tuneAt(n, ctx);
    const { car } = readSlot(n, ctx);
    const v = tuneVendors(catIdx, isMoto(car));
    if (idx == null) {
      ctx.bytes[at + OFF.tuneVendor + catIdx] = 0;
      setF32(at + OFF.tuneVendorF, tuneStockF(isMoto(car)), ctx);
      return 0;
    }
    ctx.bytes[at + OFF.tuneVendor + catIdx] = idx;
    if (v && v.floats[idx] != null) setF32(at + OFF.tuneVendorF, v.floats[idx], ctx);
    return idx;
  }

  /* One float per slot, so committing a category must not reset it: the last
     upgraded category carries the multiplier. */
  function tuneVendorCommit(n, entries, ctx = MCLA.state) {
    const at = tuneAt(n, ctx);
    const moto = isMoto(readSlot(n, ctx).car);
    let driver = null;
    for (const e of entries) {
      ctx.bytes[at + OFF.tuneVendor + e.catIdx] = e.idx == null ? 0 : e.idx;
      if (e.idx != null) driver = e;
    }
    const v = driver ? tuneVendors(driver.catIdx, moto) : null;
    const f = driver && v && v.floats[driver.idx] != null
      ? v.floats[driver.idx] : tuneStockF(moto);
    setF32(at + OFF.tuneVendorF, f, ctx);
    return f;
  }

  function tuneInfo(n, ctx = MCLA.state) {
    const { car } = readSlot(n, ctx);
    const moto = isMoto(car);
    const idx = tuneCatIdx(car);
    const max = tuneMaxByte();
    const base = tuneAt(n, ctx);
    const cats = idx.map((ci) => {
      const name = (moto && ci === 5) ? "Jet Kits" : TUNE_CATS[ci];
      const rawLv = tuneLevel(ctx.bytes[base + OFF.tuneLv + ci]);
      const vend = tuneVendors(ci, moto);
      return {
        idx: ci,
        name,
        level: Math.max(1, Math.min(max + 1, rawLv)),
        max: max + 1,
        vendor: vend ? tuneVendorAt(n, ci, ctx) : null,
        vendors: vend ? vend.names : null
      };
    });
    return { car, moto, cats, pct: tunePctAt(n, ctx), max: max + 1 };
  }

  Object.assign(MCLA.format, {
    isMoto,
    tuneCatIdx,
    tuneMaxByte,
    tuneLevel,
    tuneVendors,
    tuneStockF,
    tuneVendorCommit,
    tunePctAt,
    tuneSet,
    maxTune,
    clearTune,
    tuneVendorAt,
    tuneVendorSet,
    tuneInfo
  });
})();
