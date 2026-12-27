// Pure mathematical model for compaction-lesson05.
// Identical numbers and rules as authoring/model-check.py.

export const LECTURE_CASE = {
  nodes: ["S", "A", "B", "C", "D", "E", "T"],
  cells: [
    { id: "A", name: "INV", w: 4, row: 0 },
    { id: "C", name: "DFF", w: 5, row: 0 },
    { id: "B", name: "NAND", w: 5, row: 1 },
    { id: "D", name: "BUF", w: 4, row: 1 },
    { id: "E", name: "AOI", w: 4, row: 2 },
  ],
  edges: [
    { id: "S-A", u: "S", v: "A", w: 2, kind: "margin", gap: 2 },
    { id: "S-B", u: "S", v: "B", w: 1, kind: "margin", gap: 1 },
    { id: "S-E", u: "S", v: "E", w: 2, kind: "margin", gap: 2 },
    { id: "A-C", u: "A", v: "C", w: 7, kind: "spacing", srcW: 4, gap: 3 },
    { id: "B-D", u: "B", v: "D", w: 8, kind: "spacing", srcW: 5, gap: 3 },
    { id: "A-D", u: "A", v: "D", w: 5, kind: "diag", srcW: 4, gap: 1 },
    { id: "B-E", u: "B", v: "E", w: 6, kind: "diag", srcW: 5, gap: 1 },
    { id: "C-T", u: "C", v: "T", w: 13, kind: "margin", srcW: 5, gap: 8 },
    { id: "D-T", u: "D", v: "T", w: 11, kind: "margin", srcW: 4, gap: 7 },
    { id: "E-T", u: "E", v: "T", w: 7, kind: "margin", srcW: 4, gap: 3 },
  ],
  counterExample: {
    target: "D",
    shortX: 7,
    longX: 9,
    bRight: 6,
    requiredGap: 3,
    actualGap: 1,
    deficit: 2,
  },
};

export const LAB_CASE = {
  budgetMax: 3,
  targetWidth: 21,
  nodes: ["S", "P", "Q", "R", "U", "V", "W", "T"],
  cells: [
    { id: "P", name: "MUX", w: 4, row: 0 },
    { id: "R", name: "REG", w: 5, row: 0 },
    { id: "Q", name: "ALU", w: 3, row: 1 },
    { id: "U", name: "DRV", w: 4, row: 1 },
    { id: "V", name: "INV", w: 4, row: 2 },
    { id: "W", name: "BUF", w: 3, row: 3 },
  ],
  edges: [
    { id: "S-P", u: "S", v: "P", w: 2, kind: "margin" },
    { id: "S-Q", u: "S", v: "Q", w: 2, kind: "margin" },
    { id: "S-W", u: "S", v: "W", w: 1, kind: "margin" },
    { id: "P-R", u: "P", v: "R", w: 7, kind: "spacing", tunable: true, delta: 3 },
    { id: "R-T", u: "R", v: "T", w: 17, kind: "margin", tunable: true, delta: 4 },
    { id: "P-U", u: "P", v: "U", w: 5, kind: "diag", tunable: true, delta: 1 },
    { id: "Q-U", u: "Q", v: "U", w: 9, kind: "spacing", tunable: true, delta: 3 },
    { id: "U-T", u: "U", v: "T", w: 13, kind: "margin", tunable: true, delta: 3 },
    { id: "Q-V", u: "Q", v: "V", w: 6, kind: "diag" },
    { id: "V-T", u: "V", v: "T", w: 10, kind: "margin", tunable: true, delta: 3 },
    { id: "W-T", u: "W", v: "T", w: 9, kind: "margin" },
  ],
  step1Expected: ["S-P", "P-R", "R-T"],
  step2Expected: "U",
};

/**
 * Solve longest-path constraints via Bellman-Ford.
 * Optionally adds an upper-bound constraint x_C - x_A <= upperU (edge C->A of weight -upperU).
 */
export function solveLongestPath(nodes, edges, upperEdge = null) {
  const allEdges = edges.map((e) => ({ ...e }));
  if (upperEdge && Number.isFinite(upperEdge.limit)) {
    allEdges.push({
      id: `${upperEdge.u}-${upperEdge.v}-ub`,
      u: upperEdge.u,
      v: upperEdge.v,
      w: -upperEdge.limit,
      kind: "upper",
    });
  }

  const dist = Object.fromEntries(nodes.map((n) => [n, n === "S" ? 0 : -Infinity]));
  const pred = Object.fromEntries(nodes.map((n) => [n, null]));
  const trace = [];
  let iterDetected = null;
  let triggerEdge = null;

  for (let iter = 1; iter <= nodes.length; iter++) {
    let changed = false;
    for (const e of allEdges) {
      if (dist[e.u] === -Infinity) continue;
      const cand = dist[e.u] + e.w;
      if (cand > dist[e.v]) {
        if (iter === nodes.length) {
          iterDetected = iter;
          triggerEdge = e.id;
          return {
            feasible: false,
            iterDetected,
            triggerEdge,
            dist,
            alap: null,
            width: Infinity,
            slacks: {},
            nodeSlack: {},
            criticalEdges: new Set(),
            cycleEdges: new Set(["A-C", `${upperEdge.u}-${upperEdge.v}-ub`]),
            cycleWeight: 7 - upperEdge.limit,
            allEdges,
            trace,
          };
        }
        const prev = dist[e.v] === -Infinity ? null : dist[e.v];
        dist[e.v] = cand;
        pred[e.v] = { node: e.u, edgeId: e.id };
        changed = true;
        trace.push({ iter, edgeId: e.id, u: e.u, v: e.v, w: e.w, prev, next: cand });
      }
    }
    if (!changed) break;
  }

  const width = dist.T;
  const alap = Object.fromEntries(nodes.map((n) => [n, n === "T" ? width : Infinity]));
  for (let iter = 1; iter <= nodes.length - 1; iter++) {
    let changed = false;
    for (const e of allEdges) {
      if (alap[e.v] === Infinity) continue;
      const cand = alap[e.v] - e.w;
      if (cand < alap[e.u]) {
        alap[e.u] = cand;
        changed = true;
      }
    }
    if (!changed) break;
  }

  const slacks = {};
  const criticalEdges = new Set();
  for (const e of allEdges) {
    const s = alap[e.v] - dist[e.u] - e.w;
    slacks[e.id] = s;
    if (s === 0) criticalEdges.add(e.id);
  }
  const nodeSlack = Object.fromEntries(nodes.map((n) => [n, alap[n] - dist[n]]));

  return {
    feasible: true,
    iterDetected: null,
    triggerEdge: null,
    dist,
    alap,
    width,
    slacks,
    nodeSlack,
    criticalEdges,
    cycleEdges: new Set(),
    cycleWeight: upperEdge ? 7 - upperEdge.limit : null,
    allEdges,
    trace,
  };
}

export function solveLabWithFixes(fixIds) {
  const set = new Set(fixIds || []);
  const edges = LAB_CASE.edges.map((e) => ({
    ...e,
    w: set.has(e.id) ? e.w - e.delta : e.w,
    applied: set.has(e.id),
  }));
  return solveLongestPath(LAB_CASE.nodes, edges);
}
