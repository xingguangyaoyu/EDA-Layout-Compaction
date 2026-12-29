export const TINY = {
  chip: [0, 0, 24, 10],
  min_gap: 1,
  cells: {
    A: [0, 2, 4, 5],
    B: [8, 2, 12, 5],
    C: [16, 1, 20, 6],
  },
  wire: { id: "W", layer: "M1", seg: [4, 7, 16, 7] },
};

export function bbox(cells, wire = TINY.wire, includeWire = false) {
  const xs = [];
  const ys = [];
  for (const c of Object.values(cells)) {
    xs.push(c[0], c[2]);
    ys.push(c[1], c[3]);
  }
  if (includeWire && wire) {
    xs.push(wire.seg[0], wire.seg[2]);
    ys.push(wire.seg[1], wire.seg[3]);
  }
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, area: (x1 - x0) * (y1 - y0) };
}

export function yOverlap(a, b) {
  return Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
}

export function xGap(a, b) {
  if (a[2] <= b[0]) return b[0] - a[2];
  if (b[2] <= a[0]) return a[0] - b[2];
  return -Math.min(a[2] - b[0], b[2] - a[0]);
}

export function evaluate(bx, by, minGap = 1, includeWire = true) {
  const cells = {
    A: [...TINY.cells.A],
    B: [bx, by, bx + 4, by + 3],
    C: [...TINY.cells.C],
  };
  const abOv = yOverlap(cells.A, cells.B);
  const bcOv = yOverlap(cells.B, cells.C);
  const abGap = xGap(cells.A, cells.B);
  const bcGap = xGap(cells.B, cells.C);
  const abViol = abOv > 0 && abGap < minGap;
  const bcViol = bcOv > 0 && bcGap < minGap;
  const bboxCell = bbox(cells, TINY.wire, false);
  const bboxWire = bbox(cells, TINY.wire, true);
  return {
    cells,
    ab: { yOverlap: abOv, gap: abGap, margin: abGap - minGap, active: abOv > 0, viol: abViol },
    bc: { yOverlap: bcOv, gap: bcGap, margin: bcGap - minGap, active: bcOv > 0, viol: bcViol },
    bboxCell,
    bboxWire,
    bboxSelected: includeWire ? bboxWire : bboxCell,
    legal: !(abViol || bcViol),
  };
}
