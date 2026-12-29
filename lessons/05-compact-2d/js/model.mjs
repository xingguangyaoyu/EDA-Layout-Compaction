export const BASE = [
  { id: "A", x: 0, y: 0, w: 4, h: 3 },
  { id: "B", x: 5, y: 2, w: 4, h: 4 },
  { id: "C", x: 6, y: 7, w: 4, h: 2 },
  { id: "D", x: 11, y: 0, w: 2, h: 5 },
];

const ov = (a0, a1, b0, b1) => Math.min(a1, b1) > Math.max(a0, b0);

export function compactAxis(cells, axis, gap = 1, dropCross = false) {
  const out = cells.map((c) => ({ ...c }));
  const pk = axis === "x" ? "x" : "y", sk = axis === "x" ? "w" : "h";
  const op = axis === "x" ? "y" : "x", os = axis === "x" ? "h" : "w";
  out.sort((a, b) => a[pk] - b[pk]);
  const placed = [];
  for (const c of out) {
    let best = 0;
    for (const p of placed) {
      if (dropCross && axis === "y" && ((c.id === "C" && p.id === "A") || (c.id === "A" && p.id === "C"))) continue;
      if (ov(c[op], c[op] + c[os], p[op], p[op] + p[os])) best = Math.max(best, p[pk] + p[sk] + gap);
    }
    c[pk] = best;
    placed.push(c);
  }
  return placed;
}

export function metrics(cells) {
  const w = Math.max(...cells.map((c) => c.x + c.w));
  const h = Math.max(...cells.map((c) => c.y + c.h));
  const overlaps = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const a = cells[i], b = cells[j];
      if (ov(a.x, a.x + a.w, b.x, b.x + b.w) && ov(a.y, a.y + a.h, b.y, b.y + b.h)) overlaps.push(`${a.id}-${b.id}`);
    }
  }
  return { cells, w, h, area: w * h, overlaps, legal: overlaps.length === 0 };
}

export function run2D(order = "XY", gap = 1, dropCross = false) {
  const s1 = compactAxis(BASE, order === "XY" ? "x" : "y", gap, order === "YX" && dropCross);
  const s2 = compactAxis(s1, order === "XY" ? "y" : "x", gap, order === "XY" && dropCross);
  return { order, pass1: metrics(s1), final: metrics(s2) };
}
