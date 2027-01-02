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

export const LAB_CASE = {
  chip: [0, 0, 22, 12],
  min_gap_default: 1,
  fixed_cells: {
    F1: [0, 1, 5, 5],
    F2: [0, 7, 3, 10],
    F3: [15, 2, 19, 6],
    F4: [14, 7, 18, 10],
  },
  movable_cells: {
    M: { w: 4, h: 3, start: [7, 2], xRange: [0, 18], yRange: [0, 9] },
    N: { w: 4, h: 3, start: [9, 6], xRange: [0, 18], yRange: [0, 9] },
  },
  wire: { id: "W", layer: "M1", seg: [3, 11, 16, 11] },
  bounds_y_legal: [1, 10],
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
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, area: (x1 - x0) * (y1 - y0) };
}

export function overlap1D(a0, a1, b0, b1) {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

export function gap1D(a0, a1, b0, b1) {
  if (a1 <= b0) return b0 - a1;
  if (b1 <= a0) return a0 - b1;
  return -Math.min(a1 - b0, b1 - a0);
}

export function yOverlap(a, b) {
  return overlap1D(a[1], a[3], b[1], b[3]);
}

export function xGap(a, b) {
  return gap1D(a[0], a[2], b[0], b[2]);
}

export function checkPair(a, b, minGap = 1, check2d = true) {
  const yOv = overlap1D(a[1], a[3], b[1], b[3]);
  const xg = gap1D(a[0], a[2], b[0], b[2]);
  const xActive = yOv > 0;
  const xMargin = xActive ? xg - minGap : null;
  const xViol = xActive && xg < minGap;

  const xOv = overlap1D(a[0], a[2], b[0], b[2]);
  const yg = gap1D(a[1], a[3], b[1], b[3]);
  const yActive = check2d && xOv > 0;
  const yMargin = yActive ? yg - minGap : null;
  const yViol = yActive && yg < minGap;

  const boxOverlap = xOv > 0 && yOv > 0;
  const viol = boxOverlap || xViol || yViol;
  return {
    x: { yOverlap: yOv, gap: xg, active: xActive, margin: xMargin, viol: xViol },
    y: { xOverlap: xOv, gap: yg, active: yActive, margin: yMargin, viol: yViol },
    boxOverlap,
    viol,
  };
}

export function evaluate(bx, by, minGap = 1, includeWire = true, cx = 16, cy = 1) {
  const cells = {
    A: [...TINY.cells.A],
    B: [bx, by, bx + 4, by + 3],
    C: [cx, cy, cx + 4, cy + 5],
  };
  const abP = checkPair(cells.A, cells.B, minGap, true);
  const bcP = checkPair(cells.B, cells.C, minGap, true);
  const bboxCell = bbox(cells, TINY.wire, false);
  const bboxWire = bbox(cells, TINY.wire, true);
  const overhangRight = Math.max(0, TINY.wire.seg[2] - bboxCell.x1);
  return {
    cells,
    ab: {
      yOverlap: abP.x.yOverlap,
      gap: abP.x.gap,
      active: abP.x.active,
      margin: abP.x.margin,
      viol: abP.viol,
      yGap: abP.y.gap,
      yActive: abP.y.active,
      yMargin: abP.y.margin,
    },
    bc: {
      yOverlap: bcP.x.yOverlap,
      gap: bcP.x.gap,
      active: bcP.x.active,
      margin: bcP.x.margin,
      viol: bcP.viol,
    },
    bboxCell,
    bboxWire,
    bboxSelected: includeWire ? bboxWire : bboxCell,
    overhangRight,
    legal: !(abP.viol || bcP.viol),
  };
}

export function evaluateLab(mx, my, nx, ny, minGap = 1, includeWire = true, check2d = true) {
  const cells = {};
  for (const [k, v] of Object.entries(LAB_CASE.fixed_cells)) cells[k] = [...v];
  cells.M = [mx, my, mx + 4, my + 3];
  cells.N = [nx, ny, nx + 4, ny + 3];

  const names = ["F1", "F2", "F3", "F4", "M", "N"];
  const pairs = {};
  const violations = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      if (a !== "M" && a !== "N" && b !== "M" && b !== "N") continue;
      const key = `${a}-${b}`;
      const p = checkPair(cells[a], cells[b], minGap, check2d);
      pairs[key] = p;
      if (p.viol) {
        const axis = p.boxOverlap ? "XY" : (p.x.viol ? "X" : "Y");
        const gap = axis === "X" ? p.x.gap : p.y.gap;
        violations.push({ pair: key, axis, gap, required: minGap });
      }
    }
  }
  const bboxCell = bbox(cells, LAB_CASE.wire, false);
  const bboxWire = bbox(cells, LAB_CASE.wire, true);
  return {
    cells,
    pairs,
    f1m: pairs["F1-M"],
    mn: pairs["M-N"],
    violations,
    bboxCell,
    bboxWire,
    bboxSelected: includeWire ? bboxWire : bboxCell,
    legal: violations.length === 0,
  };
}
