// Exact algorithmic core for Lesson 07 (Shear / Channel Lite).
// Keeps 0-delta parity with authoring/07-shear-lite/model-check.py.

export const LECTURE = {
  id: "shear-lecture",
  name: "tiny_compact",
  chip: { x0: 0, y0: 0, x1: 24, y1: 10 },
  min_gap: 1,
  objects: [
    { id: "A", x0: 0, y0: 2, x1: 4, y1: 5, kind: "cell" },
    { id: "B", x0: 8, y0: 2, x1: 12, y1: 5, kind: "cell" },
    { id: "C", x0: 16, y0: 1, x1: 20, y1: 6, kind: "cell" },
    { id: "W", x0: 4, y0: 7, x1: 16, y1: 7, kind: "wire", layer: "M1" },
  ],
  demoShear: { x_lo: 7, x_hi: 13, delta_y: 1 },
  boundaryShear: { x_lo: 12, x_hi: 16, delta_y: 1 },
  badShear: { x_lo: 5, x_hi: 14, delta_y: 2 },
};

export const LAB = {
  id: "shear-lab",
  name: "channel_relief_4cell",
  chip: { x0: 0, y0: 0, x1: 22, y1: 10 },
  min_gap: 1,
  objects: [
    { id: "P", x0: 1, y0: 1, x1: 5, y1: 4, kind: "cell" },
    { id: "Q", x0: 6, y0: 1, x1: 10, y1: 3, kind: "cell" },
    { id: "R", x0: 7, y0: 4, x1: 11, y1: 6, kind: "cell" },
    { id: "U", x0: 14, y0: 3, x1: 19, y1: 6, kind: "cell" },
    { id: "M", x0: 2, y0: 8, x1: 9, y1: 8, kind: "wire", layer: "M1" },
  ],
  goal: {
    targetPair: ["Q", "R"],
    minTargetGap: 2,
    keepFixed: ["P", "U"],
    wireMaxY: 8,
  },
};

export function shearChannelLite(layout, xLo, xHi, deltaY) {
  const objects = (layout.objects || []).map((o) => ({ ...o }));
  const moved = [];
  for (const o of objects) {
    if (o.x1 <= xLo || o.x0 >= xHi) continue;
    o.y0 += deltaY;
    o.y1 += deltaY;
    moved.push(o.id);
  }
  return { layout: { ...layout, objects }, moved, delta_y: deltaY, channel: [xLo, xHi] };
}

export function pairMargins(layout, minGap = null) {
  const gap = minGap === null ? (layout.min_gap ?? 1) : minGap;
  const rects = (layout.objects || []).filter((o) => o.kind !== "wire");
  const out = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const dx = Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1));
      const dy = Math.max(0, Math.max(a.y0 - b.y1, b.y0 - a.y1));
      let ok, margin, axis, active;
      if (dx === 0 && dy === 0) {
        ok = false; margin = -gap; axis = "overlap"; active = true;
      } else if (dx === 0) {
        ok = dy >= gap; margin = dy - gap; axis = "y"; active = true;
      } else if (dy === 0) {
        ok = dx >= gap; margin = dx - gap; axis = "x"; active = true;
      } else {
        ok = true; margin = null; axis = "diag"; active = false;
      }
      out.push({ pair: `${a.id}-${b.id}`, dx, dy, axis, active, margin, ok });
    }
  }
  return out;
}

export function isLegal(layout) {
  return pairMargins(layout).every((m) => m.ok);
}

export function evaluateLab(lab, xLo, xHi, deltaY, targetGap = null) {
  if (xLo >= xHi) {
    return { ok: false, reason: "empty_band", moved: [], p_u_moved: [], qr_dy: 0, qr_dx: 0, wire_y: null, wire_ok: true, in_chip: true, legal: true, qr_ok: false, margins: [], layout: lab };
  }
  const res = shearChannelLite(lab, xLo, xHi, deltaY);
  const after = res.layout;
  const moved = res.moved;
  const chip = lab.chip;
  const goal = lab.goal;
  const reqGap = targetGap === null ? goal.minTargetGap : targetGap;
  const objs = Object.fromEntries(after.objects.map((o) => [o.id, o]));
  const p_u_moved = goal.keepFixed.filter((id) => moved.includes(id));
  const qr_dy = Math.max(0, Math.max(objs.Q.y0 - objs.R.y1, objs.R.y0 - objs.Q.y1));
  const qr_dx = Math.max(0, Math.max(objs.Q.x0 - objs.R.x1, objs.R.x0 - objs.Q.x1));
  const in_chip = after.objects.every((o) => chip.x0 <= o.x0 && o.x1 <= chip.x1 && chip.y0 <= o.y0 && o.y1 <= chip.y1);
  const wire_y = objs.M.y1;
  const wire_ok = wire_y <= goal.wireMaxY;
  const margins = pairMargins(after);
  const legal = margins.every((m) => m.ok);
  const qr_ok = qr_dx >= reqGap || qr_dy >= reqGap;
  const ok = deltaY !== 0 && p_u_moved.length === 0 && wire_ok && in_chip && legal && qr_ok;
  return { ok, moved, p_u_moved, qr_dy, qr_dx, wire_y, wire_ok, in_chip, legal, qr_ok, margins, layout: after };
}
