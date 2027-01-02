// Exact algorithmic core for Lesson 09 (Sequential Compaction & Multi-Objective Signoff).
// Keeps 0-delta parity with authoring/09-sequential/model-check.py.

export const LECTURE = {
  id: "seq-lecture",
  name: "tiny_compact_5strat",
  strategies: {
    original: { label: "Original", cells: { A: [0, 2, 4, 5], B: [8, 2, 12, 5], C: [16, 1, 20, 6] }, wire: [4, 7, 16, 7], legal: true },
    x_only: { label: "X-pass (no refit)", cells: { A: [0, 2, 4, 5], B: [5, 2, 9, 5], C: [10, 1, 14, 6] }, wire: [4, 7, 16, 7], legal: true },
    x_refit: { label: "X-pass + refit W", cells: { A: [0, 2, 4, 5], B: [5, 2, 9, 5], C: [10, 1, 14, 6] }, wire: [4, 7, 14, 7], legal: true },
    xy_wire: { label: "X→Y (W stays y=7)", cells: { A: [0, 0, 4, 3], B: [5, 0, 9, 3], C: [10, 0, 14, 5] }, wire: [4, 7, 14, 7], legal: true },
    xy_cell: { label: "X→Y (refit W y=6)", cells: { A: [0, 0, 4, 3], B: [5, 0, 9, 3], C: [10, 0, 14, 5] }, wire: [4, 6, 14, 6], legal: true },
  },
};

export const LAB = {
  id: "seq-lab",
  name: "k_macro_bus_signoff",
  strategies: {
    original: { label: "Original", cells: { K1: [0, 2, 3, 5], K2: [5, 2, 8, 5], K3: [10, 1, 14, 6], K4: [16, 2, 19, 5] }, wire: [3, 7, 19, 7], legal: true },
    x_only: { label: "X-only (overhang +3)", cells: { K1: [0, 2, 3, 5], K2: [4, 2, 7, 5], K3: [8, 1, 12, 6], K4: [13, 2, 16, 5] }, wire: [3, 7, 19, 7], legal: true },
    x_refit: { label: "X + trim wire", cells: { K1: [0, 2, 3, 5], K2: [4, 2, 7, 5], K3: [8, 1, 12, 6], K4: [13, 2, 16, 5] }, wire: [3, 7, 16, 7], legal: true },
    xy_unpinned: { label: "X→Y (wire stuck y=7)", cells: { K1: [0, 0, 3, 3], K2: [4, 0, 7, 3], K3: [8, 0, 12, 5], K4: [13, 0, 16, 3] }, wire: [3, 7, 16, 7], legal: true },
    xy_co_opt: { label: "X→Y + co-opt wire", cells: { K1: [0, 0, 3, 3], K2: [4, 0, 7, 3], K3: [8, 0, 12, 5], K4: [13, 0, 16, 3] }, wire: [3, 6, 13, 6], legal: true },
  },
};

export function calc(st, key) {
  const cs = Object.values(st.cells);
  const w = st.wire;
  const cx0 = Math.min(...cs.map((c) => c[0])), cy0 = Math.min(...cs.map((c) => c[1]));
  const cx1 = Math.max(...cs.map((c) => c[2])), cy1 = Math.max(...cs.map((c) => c[3]));
  const wx0 = Math.min(cx0, w[0], w[2]), wx1 = Math.max(cx1, w[0], w[2]);
  const wy0 = Math.min(cy0, w[1], w[3]), wy1 = Math.max(cy1, w[1], w[3]);
  const cell_w = cx1 - cx0, cell_h = cy1 - cy0;
  const wire_w = wx1 - wx0, wire_h = wy1 - wy0;
  return {
    key,
    label: st.label,
    cells: st.cells,
    wire: w,
    cell_w,
    cell_h,
    cell_area: cell_w * cell_h,
    wire_w,
    wire_h,
    wire_area: wire_w * wire_h,
    wire_len: Math.abs(w[2] - w[0]) + Math.abs(w[3] - w[1]),
    legal: Boolean(st.legal),
  };
}

export function evalCase(cs) {
  return Object.fromEntries(Object.entries(cs.strategies).map(([k, v]) => [k, calc(v, k)]));
}
