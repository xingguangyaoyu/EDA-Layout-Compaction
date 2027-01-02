// Exact algorithmic core for Lesson 08 (Live DAG Recompute & Transitive-Edge Pruning).
// Keeps 0-delta parity with authoring/08-live-2d/model-check.py.

export const LECTURE = {
  id: "live-2d-lecture",
  name: "two_row_dag_6cell",
  min_gap: 1,
  cells: [
    { id: "A", x: 0, y: 2, w: 3, h: 3 },
    { id: "B", x: 5, y: 2, w: 3, h: 3 },
    { id: "C", x: 10, y: 2, w: 3, h: 3 },
    { id: "D", x: 1, y: 6, w: 4, h: 2 },
    { id: "E", x: 7, y: 5, w: 3, h: 3 },
    { id: "F", x: 12, y: 6, w: 3, h: 2 },
  ],
};

export const LAB = {
  id: "live-2d-lab",
  name: "coupled_sandbox_G_H",
  min_gap: 1,
  cells: [
    { id: "G1", x: 0, y: 1, w: 3, h: 3 },
    { id: "G2", x: 5, y: 1, w: 4, h: 3 },
    { id: "G3", x: 11, y: 1, w: 3, h: 3 },
    { id: "H1", x: 0, y: 5, w: 4, h: 3 },
    { id: "H2", x: 6, y: 5, w: 3, h: 3 },
    { id: "H3", x: 11, y: 5, w: 4, h: 3 },
  ],
};

export function buildLabCells(baseCells, yG2, yH2) {
  return baseCells.map((c) => {
    if (c.id === "G2") return { ...c, y: yG2 };
    if (c.id === "H2") return { ...c, y: yH2 };
    return { ...c };
  });
}

export function solveDag(cells, prune = false, minGap = 1) {
  const yOv = (a, b) => Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y);
  const full = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = 0; j < cells.length; j++) {
      if (i === j) continue;
      const a = cells[i], b = cells[j];
      if (a.x < b.x && yOv(a, b)) full.push({ u: a.id, v: b.id, w: a.w + minGap });
    }
  }
  const ids = cells.map((c) => c.id);
  const longestViaOther = (u, v) => {
    const dist = Object.fromEntries(ids.map((k) => [k, -1e9]));
    dist[u] = 0;
    for (let it = 0; it < ids.length; it++) {
      for (const e of full) {
        if (e.u === u && e.v === v) continue;
        const cand = dist[e.u] + e.w;
        if (cand > dist[e.v]) dist[e.v] = cand;
      }
    }
    return dist[v];
  };
  const kept = [], redundant = [];
  for (const e of full) {
    if (longestViaOther(e.u, e.v) >= e.w) redundant.push(e);
    else kept.push(e);
  }
  const active = prune ? kept : full;
  const xs = Object.fromEntries(ids.map((k) => [k, 0]));
  for (let it = 0; it < ids.length; it++) {
    for (const e of active) {
      const cand = xs[e.u] + e.w;
      if (cand > xs[e.v]) xs[e.v] = cand;
    }
  }
  const width = Math.max(...cells.map((c) => xs[c.id] + c.w));
  return { cells, full_edges: full, kept_edges: kept, redundant_edges: redundant, xs, width, pruned: prune, min_gap: minGap };
}

export function pairMargins(cells, xs, minGap = 1) {
  const out = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      const a = cells[i], b = cells[j];
      const ax0 = xs[a.id], ax1 = ax0 + a.w, bx0 = xs[b.id], bx1 = bx0 + b.w;
      const ay0 = a.y, ay1 = a.y + a.h, by0 = b.y, by1 = b.y + b.h;
      const dx = Math.max(0, Math.max(ax0 - bx1, bx0 - ax1));
      const dy = Math.max(0, Math.max(ay0 - by1, by0 - ay1));
      let ok, margin, axis, active;
      if (dx === 0 && dy === 0) { ok = false; margin = -minGap; axis = "overlap"; active = true; }
      else if (dx === 0) { ok = dy >= minGap; margin = dy - minGap; axis = "y"; active = true; }
      else if (dy === 0) { ok = dx >= minGap; margin = dx - minGap; axis = "x"; active = true; }
      else { ok = true; margin = null; axis = "diag"; active = false; }
      out.push({ pair: `${a.id}-${b.id}`, axis, active, margin, ok });
    }
  }
  return out;
}
