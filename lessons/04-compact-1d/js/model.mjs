// Pure mathematical model for Lesson 04: 1D X-Axis Compaction, Pin Locking & Fixed-Point.
// Zero-delta parity with authoring/04-compact-1d/model-check.py.

export const LECTURE_CELLS = [
  { id: "A", x0: 0, y0: 2, w: 4, h: 3 },
  { id: "B", x0: 8, y0: 2, w: 4, h: 3 },
  { id: "C", x0: 16, y0: 1, w: 4, h: 5 },
  { id: "D", x0: 10, y0: 7, w: 3, h: 2 },
];

export const LAB_CELLS = [
  { id: "U1", x0: 0, y0: 1, w: 3, h: 3 },
  { id: "U2", x0: 8, y0: 1, w: 4, h: 3 },
  { id: "V1", x0: 6, y0: 5, w: 4, h: 3 },
  { id: "V2", x0: 14, y0: 3, w: 4, h: 4 },
  { id: "U3", x0: 20, y0: 1, w: 3, h: 3 },
];

function yOv(a, b) {
  return Math.max(0, Math.min(a.y0 + a.h, b.y0 + b.h) - Math.max(a.y0, b.y0));
}

function solve1D(cells, minGap = 1, pins = new Set()) {
  const ordered = [...cells].sort((a, b) => (a.x0 - b.x0) || a.id.localeCompare(b.id));
  const onePass = () => {
    const nxt = {};
    for (let i = 0; i < ordered.length; i++) {
      const c = ordered[i];
      if (pins.has(c.id)) {
        nxt[c.id] = c.x0;
        continue;
      }
      let bound = 0;
      for (let j = 0; j < i; j++) {
        const p = ordered[j];
        if (yOv(c, p) > 0) bound = Math.max(bound, nxt[p.id] + p.w + minGap);
      }
      nxt[c.id] = bound;
    }
    return nxt;
  };
  const xs = onePass();
  const xs2 = onePass();
  const pass2Moved = Object.keys(xs).filter((k) => xs2[k] !== xs[k]).length;

  const overlaps = [];
  const pairChecks = {};
  for (let i = 0; i < ordered.length; i++) {
    for (let j = i + 1; j < ordered.length; j++) {
      const a = ordered[i], b = ordered[j];
      const ov = yOv(a, b);
      const key = `${a.id}-${b.id}`;
      if (ov === 0) {
        pairChecks[key] = { active: false, yOv: 0, gap: null, margin: null };
      } else {
        const gap = xs[b.id] - (xs[a.id] + a.w);
        const margin = gap - minGap;
        pairChecks[key] = { active: true, yOv: ov, gap, margin };
        if (margin < 0) overlaps.push(key);
      }
    }
  }
  const initW = Math.max(...cells.map((c) => c.x0 + c.w));
  const width = Math.max(...cells.map((c) => xs[c.id] + c.w));
  const deltas = Object.fromEntries(cells.map((c) => [c.id, xs[c.id] - c.x0]));
  return {
    xs,
    deltas,
    width,
    saved: initW - width,
    pass2Moved,
    yUnchanged: true,
    pairChecks,
    overlaps,
    legal: overlaps.length === 0,
  };
}

export function compactLecture({ minGap = 1, pinB = false } = {}) {
  return solve1D(LECTURE_CELLS, minGap, pinB ? new Set(["B"]) : new Set());
}

export function compactLab({ minGap = 1, pins = [] } = {}) {
  return solve1D(LAB_CELLS, minGap, new Set(pins));
}
