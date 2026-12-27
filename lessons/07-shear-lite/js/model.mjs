// Single-source JS model matching authoring/model-check.py (0-DELTA parity)

export function shearChannelLite(layout, xLo, xHi, deltaY) {
  const data = {
    ...layout,
    objects: layout.objects.map((o) => ({ ...o })),
  };
  const moved = [];
  for (const o of data.objects) {
    if (o.x1 <= xLo || o.x0 >= xHi) continue;
    o.y0 += deltaY;
    o.y1 += deltaY;
    moved.push(o.id);
  }
  return { layout: data, moved, deltaY, channel: [xLo, xHi] };
}

export function pairMargins(layout, minGap = null) {
  const gap = minGap !== null ? minGap : (layout.min_gap ?? 1);
  const rects = layout.objects.filter((o) => o.kind !== "wire");
  const out = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const dx = Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1));
      const dy = Math.max(0, Math.max(a.y0 - b.y1, b.y0 - a.y1));
      let ok, margin, axis;
      if (dx === 0 && dy === 0) {
        ok = false; margin = -1; axis = "overlap";
      } else if (dx === 0) {
        ok = dy >= gap; margin = dy - gap; axis = "y";
      } else if (dy === 0) {
        ok = dx >= gap; margin = dx - gap; axis = "x";
      } else {
        ok = true; margin = Math.min(dx, dy) - gap; axis = "diag";
      }
      out.push({ pair: `${a.id}-${b.id}`, dx, dy, axis, margin, ok });
    }
  }
  return out;
}

export function isLegal(layout) {
  return pairMargins(layout).every((m) => m.ok);
}

export function evaluateLab(lab, xLo, xHi, deltaY) {
  if (xLo >= xHi) {
    return { ok: false, reason: "empty_band", moved: [], margins: pairMargins(lab), layout: lab };
  }
  const res = shearChannelLite(lab, xLo, xHi, deltaY);
  const after = res.layout;
  const moved = res.moved;
  const chip = lab.chip;
  const goal = lab.goal;
  const byId = Object.fromEntries(after.objects.map((o) => [o.id, o]));
  const puMoved = goal.keepFixed.filter((id) => moved.includes(id));
  const qrDy = Math.max(0, Math.max(byId.Q.y0 - byId.R.y1, byId.R.y0 - byId.Q.y1));
  const qrDx = Math.max(0, Math.max(byId.Q.x0 - byId.R.x1, byId.R.x0 - byId.Q.x1));
  const inChip = after.objects.every(
    (o) => chip.x0 <= o.x0 && o.x1 <= chip.x1 && chip.y0 <= o.y0 && o.y1 <= chip.y1
  );
  const wireOk = byId.M.y1 <= goal.wireMaxY;
  const margins = pairMargins(after);
  const legal = margins.every((m) => m.ok);
  const qrOk = qrDx >= goal.minTargetGap || qrDy >= goal.minTargetGap;
  const ok = deltaY !== 0 && puMoved.length === 0 && wireOk && inChip && legal && qrOk;
  return {
    ok,
    moved,
    puMoved,
    qrDy,
    qrDx,
    wireOk,
    inChip,
    legal,
    qrOk,
    margins,
    layout: after,
    deltaY,
  };
}
