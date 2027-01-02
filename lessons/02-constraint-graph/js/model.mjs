// Pure mathematical model for Lesson 02: Dual-Node Constraint Graph Modeling.
// Zero-delta parity with authoring/02-constraint-graph/model-check.py.

export const LECTURE_CELLS = {
  A: [0, 2, 4, 5],
  B: [8, 2, 12, 5],
  C: [16, 1, 20, 6],
};
export const LECTURE_WIDTHS = { A: 4, B: 4, C: 4 };

export const LAB_CELLS = {
  P: [0, 1, 3, 4],
  Q: [5, 1, 10, 4],
  R: [0, 5, 4, 8],
  S: [12, 2, 16, 7],
};
export const LAB_WIDTHS = { P: 3, Q: 5, R: 4, S: 4 };

function yOv(a, b) {
  return Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
}

export function solveDualNode({ useSize = true, useSpace = true, useAnchor = true, dropAB = false, minGap = 1 } = {}) {
  const nodes = ["SRC", "L_A", "R_A", "L_B", "R_B", "L_C", "R_C", "DST"];
  const edges = [];
  if (useAnchor) edges.push({ u: "SRC", v: "L_A", w: 0, fam: "anchor" });
  for (const k of ["A", "B", "C"]) {
    edges.push({ u: `L_${k}`, v: `R_${k}`, w: useSize ? LECTURE_WIDTHS[k] : 0, fam: "size" });
  }
  if (useSpace) {
    if (!dropAB) edges.push({ u: "R_A", v: "L_B", w: minGap, fam: "space" });
    edges.push({ u: "R_B", v: "L_C", w: minGap, fam: "space" });
  }
  edges.push({ u: "R_C", v: "DST", w: 0, fam: "anchor" });

  const dist = Object.fromEntries(nodes.map((n) => [n, 0]));
  for (let i = 0; i < nodes.length - 1; i++) {
    for (const e of edges) {
      if (dist[e.u] + e.w > dist[e.v]) dist[e.v] = dist[e.u] + e.w;
    }
  }
  const pos = {
    A: [dist.L_A, dist.R_A],
    B: [dist.L_B, dist.R_B],
    C: [dist.L_C, dist.R_C],
  };
  const overlaps = [];
  for (const [a, b] of [["A", "B"], ["B", "C"]]) {
    if (pos[a][1] + minGap > pos[b][0]) overlaps.push(`${a}-${b}`);
  }
  const collapsed = ["A", "B", "C"].filter((k) => pos[k][1] - pos[k][0] < LECTURE_WIDTHS[k]);
  return {
    nodes,
    edges,
    dist,
    pos,
    width: dist.DST,
    overlaps,
    collapsed,
    legal: overlaps.length === 0 && collapsed.length === 0,
  };
}

export function solveLab({
  useSize = true,
  edgePQ = true,
  edgeQS = true,
  edgeRS = true,
  edgePRSpurious = false,
  minGap = 1,
} = {}) {
  const nodes = ["SRC", "L_P", "R_P", "L_Q", "R_Q", "L_R", "R_R", "L_S", "R_S", "DST"];
  const edges = [
    { id: "SRC-LP", u: "SRC", v: "L_P", w: 0, fam: "anchor" },
    { id: "SRC-LR", u: "SRC", v: "L_R", w: 0, fam: "anchor" },
  ];
  for (const k of ["P", "Q", "R", "S"]) {
    edges.push({ id: `SZ-${k}`, u: `L_${k}`, v: `R_${k}`, w: useSize ? LAB_WIDTHS[k] : 0, fam: "size" });
  }
  if (edgePQ) edges.push({ id: "SP-PQ", u: "R_P", v: "L_Q", w: minGap, fam: "space" });
  if (edgeQS) edges.push({ id: "SP-QS", u: "R_Q", v: "L_S", w: minGap, fam: "space" });
  if (edgeRS) edges.push({ id: "SP-RS", u: "R_R", v: "L_S", w: minGap, fam: "space" });
  if (edgePRSpurious) edges.push({ id: "SP-PR", u: "R_P", v: "L_R", w: minGap, fam: "spurious" });
  edges.push({ id: "RS-DST", u: "R_S", v: "DST", w: 0, fam: "anchor" });

  const dist = Object.fromEntries(nodes.map((n) => [n, 0]));
  for (let i = 0; i < nodes.length - 1; i++) {
    for (const e of edges) {
      if (dist[e.u] + e.w > dist[e.v]) dist[e.v] = dist[e.u] + e.w;
    }
  }
  const pos = {
    P: [dist.L_P, dist.R_P],
    Q: [dist.L_Q, dist.R_Q],
    R: [dist.L_R, dist.R_R],
    S: [dist.L_S, dist.R_S],
  };
  const pairChecks = {};
  const overlaps = [];
  for (const [a, b] of [["P", "Q"], ["Q", "S"], ["R", "S"], ["P", "R"]]) {
    const ov = yOv(LAB_CELLS[a], LAB_CELLS[b]);
    if (ov === 0) {
      pairChecks[`${a}-${b}`] = { active: false, yOv: 0, gap: null, margin: null };
    } else {
      const gap = pos[b][0] - pos[a][1];
      const margin = gap - minGap;
      pairChecks[`${a}-${b}`] = { active: true, yOv: ov, gap, margin };
      if (margin < 0) overlaps.push(`${a}-${b}`);
    }
  }
  const collapsed = ["P", "Q", "R", "S"].filter((k) => pos[k][1] - pos[k][0] < LAB_WIDTHS[k]);
  const spuriousCount = edgePRSpurious ? 1 : 0;
  return {
    nodes,
    edges,
    edgeCount: edges.length,
    spuriousCount,
    dist,
    pos,
    width: dist.DST,
    pairChecks,
    overlaps,
    collapsed,
    legal: overlaps.length === 0 && collapsed.length === 0,
  };
}
