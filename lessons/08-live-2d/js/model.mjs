export function buildGraph({ yB = 2, yE = 5, prune = false, minGap = 1 } = {}) {
  const cells = [
    { id: "A", x: 0, y: 2, w: 3, h: 3 },
    { id: "B", x: 5, y: yB, w: 3, h: 3 },
    { id: "C", x: 10, y: 2, w: 3, h: 3 },
    { id: "D", x: 1, y: 6, w: 4, h: 2 },
    { id: "E", x: 7, y: yE, w: 3, h: 3 },
    { id: "F", x: 12, y: 6, w: 3, h: 2 },
  ];
  const yOv = (a, b) => Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y);
  const full = [];
  for (const a of cells) {
    for (const b of cells) {
      if (a.id !== b.id && a.x < b.x && yOv(a, b)) full.push({ u: a.id, v: b.id, w: a.w + minGap });
    }
  }
  const ids = cells.map((c) => c.id);
  const altLen = (u, v) => {
    const dist = Object.fromEntries(ids.map((k) => [k, -1e9]));
    dist[u] = 0;
    for (let i = 0; i < ids.length; i++) {
      for (const e of full) {
        if (e.u === u && e.v === v) continue;
        if (dist[e.u] + e.w > dist[e.v]) dist[e.v] = dist[e.u] + e.w;
      }
    }
    return dist[v];
  };
  const kept = [], redundant = [];
  for (const e of full) (altLen(e.u, e.v) >= e.w ? redundant : kept).push(e);
  const active = prune ? kept : full;
  const xs = Object.fromEntries(ids.map((k) => [k, 0]));
  for (let i = 0; i < ids.length; i++) {
    for (const e of active) if (xs[e.u] + e.w > xs[e.v]) xs[e.v] = xs[e.u] + e.w;
  }
  const width = Math.max(...cells.map((c) => xs[c.id] + c.w));
  return { cells, full, kept, redundant, active, xs, width };
}
