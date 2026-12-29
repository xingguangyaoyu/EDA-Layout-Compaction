export const WIDTHS = { A: 4, B: 4, C: 4 };

export function solveDualNode({ useSize = true, useSpace = true, useAnchor = true, dropAB = false, minGap = 1 } = {}) {
  const nodes = ["SRC", "L_A", "R_A", "L_B", "R_B", "L_C", "R_C", "DST"];
  const edges = [];
  if (useAnchor) edges.push({ u: "SRC", v: "L_A", w: 0, fam: "anchor" });
  for (const k of ["A", "B", "C"]) {
    edges.push({ u: `L_${k}`, v: `R_${k}`, w: useSize ? WIDTHS[k] : 0, fam: "size" });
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
  if (pos.A[1] + minGap > pos.B[0]) overlaps.push("A-B");
  if (pos.B[1] + minGap > pos.C[0]) overlaps.push("B-C");
  const collapsed = ["A", "B", "C"].filter((k) => pos[k][1] - pos[k][0] < WIDTHS[k]);
  return { nodes, edges, dist, pos, width: dist.DST, overlaps, collapsed, legal: !overlaps.length && !collapsed.length };
}
