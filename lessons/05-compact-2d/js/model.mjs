// Pure mathematical model for Lesson 05: 2D Sequential Compaction (X->Y vs Y->X).
// Zero-delta parity with authoring/05-compact-2d/model-check.py.

export const LECTURE_CELLS = [
  { id: "A", x: 0, y: 0, w: 4, h: 3 },
  { id: "B", x: 5, y: 2, w: 4, h: 4 },
  { id: "C", x: 6, y: 7, w: 4, h: 2 },
  { id: "D", x: 11, y: 0, w: 2, h: 5 },
];

export const LAB_CELLS = [
  { id: "M1", x: 0, y: 0, w: 5, h: 3 },
  { id: "M2", x: 5, y: 3, w: 4, h: 3 },
  { id: "M3", x: 7, y: 6, w: 5, h: 2 },
  { id: "M4", x: 10, y: 2, w: 3, h: 4 },
  { id: "M5", x: 1, y: 6, w: 2, h: 2 },
];

function ov(a0, a1, b0, b1) {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

export function compactAxis(cells, axis, gap = 1, refCells = null, dropAC = false) {
  const src = refCells || cells;
  const srcMap = Object.fromEntries(src.map((c) => [c.id, c]));
  const out = cells.map((c) => ({ ...c }));
  const pk = axis === "x" ? "x" : "y";
  const sk = axis === "x" ? "w" : "h";
  const op = axis === "x" ? "y" : "x";
  const os = axis === "x" ? "h" : "w";
  out.sort((a, b) => (srcMap[a.id][pk] - srcMap[b.id][pk]) || a.id.localeCompare(b.id));
  const placed = [];
  for (const c of out) {
    const sc = srcMap[c.id];
    let best = 0;
    for (const p of placed) {
      if (dropAC && axis === "y" && ((c.id === "A" && p.id === "C") || (c.id === "C" && p.id === "A"))) continue;
      const sp = srcMap[p.id];
      if (ov(sc[op], sc[op] + sc[os], sp[op], sp[op] + sp[os]) > 0) {
        best = Math.max(best, p[pk] + p[sk] + gap);
      }
    }
    c[pk] = best;
    placed.push(c);
  }
  return placed.sort((a, b) => a.id.localeCompare(b.id));
}

export function metrics(cells, gap = 1) {
  const ordered = [...cells].sort((a, b) => a.id.localeCompare(b.id));
  const w = Math.max(...ordered.map((c) => c.x + c.w));
  const h = Math.max(...ordered.map((c) => c.y + c.h));
  const overlaps = [];
  const pairChecks = {};
  for (let i = 0; i < ordered.length; i++) {
    for (let j = i + 1; j < ordered.length; j++) {
      const a = ordered[i], b = ordered[j];
      const xov = ov(a.x, a.x + a.w, b.x, b.x + b.w);
      const yov = ov(a.y, a.y + a.h, b.y, b.y + b.h);
      const key = `${a.id}-${b.id}`;
      if (xov > 0 && yov > 0) {
        overlaps.push(key);
        pairChecks[key] = { active: true, xOv: xov, yOv: yov, margin: -Math.min(xov, yov) };
      } else if (yov > 0) {
        const gx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
        pairChecks[key] = { active: true, axis: "x", margin: gx - gap };
      } else if (xov > 0) {
        const gy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
        pairChecks[key] = { active: true, axis: "y", margin: gy - gap };
      } else {
        pairChecks[key] = { active: false, axis: null, margin: null };
      }
    }
  }
  return {
    cells: Object.fromEntries(ordered.map((c) => [c.id, [c.x, c.y, c.w, c.h]])),
    cellList: ordered,
    w,
    h,
    area: w * h,
    overlaps,
    pairChecks,
    legal: overlaps.length === 0,
  };
}

export function runLecture({ order = "XY", gap = 1, dropAC = false } = {}) {
  const [a1, a2] = order === "XY" ? ["x", "y"] : ["y", "x"];
  const s1 = compactAxis(LECTURE_CELLS, a1, gap, null, dropAC && a1 === "y");
  const s2 = compactAxis(s1, a2, gap, null, dropAC && a2 === "y");
  return { order, pass1: metrics(s1, gap), final: metrics(s2, gap) };
}

export function runLab({ order = "XY", gap = 1, rebuild = true } = {}) {
  const [a1, a2] = order === "XY" ? ["x", "y"] : ["y", "x"];
  const s1 = compactAxis(LAB_CELLS, a1, gap);
  const s2 = compactAxis(s1, a2, gap, rebuild ? null : LAB_CELLS);
  return { order, rebuild, gap, pass1: metrics(s1, gap), final: metrics(s2, gap) };
}
