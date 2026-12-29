import { buildGraph } from "./model.mjs";
const INK = "#112320", MUTED = "#5c706a", LINE = "#d7e0d6", PAPER = "#fcfcf8", GOOD = "#1e6b4a", AMBER = "#b45309";
export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en", v = scene.view || scene.key;
  const g = v === "live" ? buildGraph({ yB: 5, yE: 2, prune: true }) : buildGraph({ yB: 2, yE: 5, prune: v !== "scale" });
  const sx = (x) => 78 + (x / 18) * 580, sy = (y) => 495 - (y / 10) * 380;
  let out = `<rect width="960" height="640" fill="${PAPER}"/>` +
    `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#2d685f" letter-spacing="1.2">LAYOUT COMPACTION · 08</text>` +
    `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${v === "scale" ? (en ? "Pairwise Edges Grow Quickly" : "两两检查生成大量传递边") : (v === "prune" ? (en ? "Transitive Pruning Leaves Coordinates Identical" : "传递边裁剪：删冗余边坐标不变") : (v === "live" ? (en ? "Live Recompute: Move B Up" : "活图重算：把 B 上移联动整图") : (en ? "6-Cell Live-Graph Sandbox Below" : "到下方 6 单元活图沙盒验证")))}</text>`;
  out += `<rect x="64" y="96" width="612" height="420" rx="10" fill="#f5f7f2" stroke="${LINE}"/>`;
  const posMap = Object.fromEntries(g.cells.map((c) => [c.id, [sx(g.xs[c.id] + c.w / 2), sy(c.y + c.h / 2)]]));
  for (const e of g.full) {
    const isRed = g.redundant.some((r) => r.u === e.u && r.v === e.v);
    const [x1, y1] = posMap[e.u], [x2, y2] = posMap[e.v];
    if (isRed && v !== "scale") out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.55"/>`;
    else out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2d685f" stroke-width="2.6" opacity="0.8"/>`;
  }
  for (const c of g.cells) {
    const x = sx(g.xs[c.id]), y = sy(c.y + c.h), w = sx(g.xs[c.id] + c.w) - x, h = sy(c.y) - y;
    out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c.id === "B" ? "#e7eff8" : "#e6efe7"}" stroke="${c.id === "B" ? "#3b6fa0" : "#2d685f"}" stroke-width="2"/>`;
    out += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="750" fill="${INK}">${c.id}</text>`;
  }
  out += `<rect x="698" y="96" width="222" height="420" rx="12" fill="#f5f7f2" stroke="${LINE}"/>` +
    `<text x="716" y="130" font-size="13.5" font-weight="700" fill="${INK}">${en ? "Graph Stats" : "约束图统计"}</text>` +
    `<text x="716" y="168" font-size="13" fill="#364d47">${en ? "Full edges" : "完整边数"}: ${g.full.length}</text>` +
    `<text x="716" y="198" font-size="13" fill="${GOOD}">${en ? "Essential" : "必要边数"}: ${g.kept.length}</text>` +
    `<text x="716" y="228" font-size="13" fill="${AMBER}">${en ? "Redundant" : "冗余边数"}: ${g.redundant.length}</text>` +
    `<text x="716" y="266" font-size="14" font-weight="750" font-family="ui-monospace,monospace" fill="#2d685f">width = ${g.width}</text>`;
  return out;
}
