export const STRATEGIES = {
  original: { label: "Original",          cells: { A:[0,2,4,5], B:[8,2,12,5], C:[16,1,20,6] }, wire: [4,7,16,7] },
  x_only:   { label: "X-pass (no refit)", cells: { A:[0,2,4,5], B:[5,2,9,5],  C:[10,1,14,6] }, wire: [4,7,16,7] },
  x_refit:  { label: "X-pass + refit W",  cells: { A:[0,2,4,5], B:[5,2,9,5],  C:[10,1,14,6] }, wire: [4,7,14,7] },
  xy_wire:  { label: "X→Y (W stays y=7)", cells: { A:[0,0,4,3], B:[5,0,9,3],  C:[10,0,14,5] }, wire: [4,7,14,7] },
  xy_cell:  { label: "X→Y + refit W y=6", cells: { A:[0,0,4,3], B:[5,0,9,3],  C:[10,0,14,5] }, wire: [4,6,14,6] },
};

export function calc(key) {
  const st = STRATEGIES[key];
  const cs = Object.values(st.cells), w = st.wire;
  const cx0 = Math.min(...cs.map((c) => c[0])), cy0 = Math.min(...cs.map((c) => c[1]));
  const cx1 = Math.max(...cs.map((c) => c[2])), cy1 = Math.max(...cs.map((c) => c[3]));
  const wx0 = Math.min(cx0, w[0], w[2]), wx1 = Math.max(cx1, w[0], w[2]);
  const wy0 = Math.min(cy0, w[1], w[3]), wy1 = Math.max(cy1, w[1], w[3]);
  const cellW = cx1 - cx0, cellH = cy1 - cy0, wireW = wx1 - wx0, wireH = wy1 - wy0;
  return {
    key, label: st.label, cells: st.cells, wire: w,
    cellW, cellH, cellArea: cellW * cellH,
    wireW, wireH, wireArea: wireW * wireH,
    wireLen: Math.abs(w[2] - w[0]) + Math.abs(w[3] - w[1]),
    pass: wireW <= 14 && wireW * wireH <= 84 && Math.abs(w[2] - w[0]) + Math.abs(w[3] - w[1]) <= 10,
  };
}
