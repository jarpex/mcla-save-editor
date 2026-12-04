(() => {
  "use strict";

  const { TUNE_CATS, MOTO_CATS } = MCLA.data;
  const { XRAY_BASE_CAR, XRAY_BASE_MOTO, SCHEMATICS, MOTO_SCHEMATICS } = MCLA.data;
  const { el } = MCLA.ui;

/* ---------- Performance Shop: X-ray schematic ----------
   Two stacked layers, both absolutely placed in the same grid cell:
   `base` is the car itself (mesh, body, chassis) and never changes;
   `active` is the one category being edited, drawn in cyan and blinking.
   A category with no entry of its own gets a generic engine/suspension
   highlight, so the shop still renders while the set is being filled in.
   The drawings themselves live in data/xray-assets.js. */

/* The base layer for a vehicle: the detailed car body, or the bike frame. */
function xrayBase(moto) { return moto ? XRAY_BASE_MOTO : XRAY_BASE_CAR; }

/* One category's drawing, lit or dimmed. Every part is always on screen:
   the active one pulses in cyan, the rest sit back in grey, so switching
   categories never makes anything appear or vanish. */
function xrayPart(catIdx, moto, lit) {
  var s = (moto ? MOTO_SCHEMATICS[catIdx] : SCHEMATICS[catIdx]);
  if (!s) return "";
  return s.replace("<svg ", '<svg class="xray-layer ' + (lit ? "xray-active" : "xray-dim") + '" ');
}

/* Paint the stack: base, then every part the vehicle has, lit one last so it
   sits on top. */
const CAR_CAT_IDX = TUNE_CATS.map((_, i) => i);

function paintXray(catIdx, moto) {
  const list = moto ? MOTO_CATS : CAR_CAT_IDX;
  let html = xrayBase(moto).replace("<svg ", '<svg class="xray-layer xray-base" ');
  for (let i = 0; i < list.length; i++) {
    if (list[i] !== catIdx) html += xrayPart(list[i], moto, false);
  }
  html += xrayPart(catIdx, moto, true);
  el("shopSchematic").innerHTML = html;
}

  Object.assign(MCLA.ui, { paintXray });
})();
