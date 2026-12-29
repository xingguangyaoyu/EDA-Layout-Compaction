// Pure-function SVG stage renderer for Lesson 02 (Dual-Node Constraint Graph)
import { phaseAt, smooth } from "./motion-kit.mjs";
import { solveDualNode } from "./model.mjs";

const INK = "#112320", MUTED = "#5c706a", LINE = "#d7e0d6", PAPER = "#fcfcf8";
const CELL_A = "#2d685f", CELL_B = "#3b6fa0", CELL_C = "#b45309", WIRE = "#475569";
const GOOD = "#1e6b4a", BAD = "#b42318", AMBER = "#b45309", TEAL_SOFT = "#e6efe7", BAD_SOFT = "#fdecef";

function cueTime(sc, act, fb) { const c = (sc.cues || []).find((x) => x.action === act); return c ? (c.from ?? c.at ?? fb) : fb; }

function frame(title, sub) {
  return `<rect width="960" height="640" fill="${PAPER}"/>` +
    `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="${CELL_A}" letter-spacing="1.2">LAYOUT COMPACTION · 02</text>` +
    `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${title}</text>` +
    `<text x="912" y="42" text-anchor="end" font-size="11.5" fill="${MUTED}">${sub}</text>`;
}

function notes(heading, lines, badge = "") {
  const x = 694, y = 92, w = 228, h = 420;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#f5f7f2" stroke="${LINE}"/>`;
  s += `<text x="${x + 16}" y="${y + 30}" font-size="13.5" font-weight="700" fill="${INK}">${heading}</text>`;
  if (badge) {
    s += `<rect x="${x + 16}" y="${y + 42}" width="${w - 32}" height="24" rx="6" fill="${TEAL_SOFT}"/>`;
    s += `<text x="${x + 24}" y="${y + 58}" font-size="11" font-family="ui-monospace,monospace" font-weight="700" fill="${CELL_A}">${badge}</text>`;
  }
  let ly = y + (badge ? 92 : 66);
  for (const ln of lines) {
    const col = ln.startsWith("!") ? BAD : (ln.startsWith("+") ? GOOD : (ln.startsWith("*") ? AMBER : "#364d47"));
    s += `<text x="${x + 16}" y="${ly}" font-size="12" font-weight="${/^[!+*]/.test(ln) ? 700 : 500}" fill="${col}">${ln.replace(/^[!+*]/, "")}</text>`;
    ly += 28;
  }
  return s;
}

function drawGraph(nodes, edges, opts = {}) {
  const xs = { SRC: 78, L_A: 158, R_A: 242, L_B: 326, R_B: 410, L_C: 494, R_C: 578, DST: 650 };
  const gy = 250;
  let s = `<defs><marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L7,4 L0,7 z" fill="${INK}"/></marker>` +
    `<marker id="arr-g" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L7,4 L0,7 z" fill="${CELL_A}"/></marker>` +
    `<marker id="arr-a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L7,4 L0,7 z" fill="${AMBER}"/></marker>` +
    `<marker id="arr-r" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L7,4 L0,7 z" fill="${BAD}"/></marker></defs>`;
  for (const e of edges) {
    const x1 = xs[e.u] + 20, x2 = xs[e.v] - 20;
    const isDropped = opts.dropped === `${e.u}-${e.v}`;
    const col = isDropped ? BAD : (e.fam === "size" ? CELL_A : (e.fam === "space" ? AMBER : WIRE));
    const mk = isDropped ? "arr-r" : (e.fam === "size" ? "arr-g" : (e.fam === "space" ? "arr-a" : "arr"));
    const op = opts.dimFam && opts.dimFam !== e.fam && !isDropped ? 0.25 : 1;
    s += `<g opacity="${op}"><line x1="${x1}" y1="${gy}" x2="${x2}" y2="${gy}" stroke="${col}" stroke-width="${isDropped ? 2 : 3}"${isDropped ? ' stroke-dasharray="4 4"' : ''} marker-end="url(#${mk})"/>`;
    s += `<text x="${(x1 + x2) / 2}" y="${gy - 14}" text-anchor="middle" font-size="12" font-weight="750" font-family="ui-monospace,monospace" fill="${col}">${isDropped ? "✗" : e.w}</text></g>`;
  }
  for (const n of nodes) {
    const fill = n === "SRC" || n === "DST" ? "#edf1ea" : (n.endsWith("A") ? TEAL_SOFT : (n.endsWith("B") ? "#e7eff8" : "#fff4e5"));
    const stroke = n === "SRC" || n === "DST" ? WIRE : (n.endsWith("A") ? CELL_A : (n.endsWith("B") ? CELL_B : CELL_C));
    s += `<circle cx="${xs[n]}" cy="${gy}" r="20" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    s += `<text x="${xs[n]}" y="${gy + 4}" text-anchor="middle" font-size="11" font-weight="700" font-family="ui-monospace,monospace" fill="${INK}">${n}</text>`;
  }
  return s;
}

function drawStrip(res, y = 415) {
  const sx = (x) => 82 + (x / 18) * 560;
  let s = `<rect x="66" y="${y - 44}" width="600" height="106" rx="10" fill="#f5f7f2" stroke="${LINE}"/>`;
  for (let x = 0; x <= 18; x += 2) {
    s += `<line x1="${sx(x)}" y1="${y - 26}" x2="${sx(x)}" y2="${y + 38}" stroke="#e2e8e0"/>`;
    if (x % 2 === 0) s += `<text x="${sx(x)}" y="${y + 52}" text-anchor="middle" font-size="10" font-family="ui-monospace,monospace" fill="${MUTED}">${x}</text>`;
  }
  const col = { A: CELL_A, B: res.overlaps.length ? BAD : CELL_B, C: CELL_C };
  const fill = { A: TEAL_SOFT, B: res.overlaps.length ? BAD_SOFT : "#e7eff8", C: "#fff4e5" };
  for (const k of ["A", "B", "C"]) {
    const [x0, x1] = res.pos[k];
    const w = Math.max(4, sx(x1) - sx(x0));
    const offset = k === "B" && res.overlaps.length ? -8 : 0;
    s += `<rect x="${sx(x0)}" y="${y - 16 + offset}" width="${w}" height="44" rx="4" fill="${fill[k]}" stroke="${col[k]}" stroke-width="2.2" opacity="0.9"/>`;
    s += `<text x="${sx(x0) + w / 2}" y="${y + 11 + offset}" text-anchor="middle" font-size="13" font-weight="750" fill="${col[k]}">${k} [${x0},${x1}]</text>`;
  }
  return s;
}

export function renderScene(scene, time, state, data) {
  const isEn = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;
  const full = solveDualNode({ useSize: true, useSpace: true, useAnchor: true, dropAB: false, minGap: 1 });
  let out = "";

  if (v === "ineq") {
    out += frame(isEn ? "From Nudging to Inequalities" : "从手工移块到不等式", "dst − src ≥ w");
    out += `<rect x="78" y="135" width="584" height="122" rx="12" fill="#f5f7f2" stroke="${LINE}"/>`;
    out += `<text x="370" y="182" text-anchor="middle" font-size="24" font-weight="750" font-family="ui-monospace,monospace" fill="${CELL_A}">x_v  −  x_u  ≥  w</text>`;
    out += `<text x="370" y="222" text-anchor="middle" font-size="14" fill="${MUTED}">${isEn ? "Every spacing or size rule becomes one directed edge u → v (weight w)" : "每一条尺寸或间距规则，都写成有向边 u → v（权重 w）"}</text>`;
    out += drawStrip(full, 405);
    out += notes(isEn ? "1 · Why Graphs?" : "1 · 为什么建图", [
      isEn ? "Manual nudging fails at scale" : "手工移块无法扩展到千级单元",
      isEn ? "Encode rule as inequality" : "几何规则 → 线性不等式",
      isEn ? "*x_v − x_u ≥ w" : "*x_v − x_u ≥ w",
      isEn ? "Graph edge: u —(w)→ v" : "对应有向边：u —(w)→ v",
      isEn ? "+Then run longest path" : "+再用最长路统一求解",
    ], "G = (V, E)");
  } else if (v === "dual") {
    out += frame(isEn ? "Two Boundary Nodes per Cell (L / R)" : "每个单元拆成左右双节点 (L / R)", "8 nodes total");
    out += drawGraph(full.nodes, full.edges);
    out += drawStrip(full, 420);
    out += notes(isEn ? "2 · Dual-Node Model" : "2 · 双节点建模", [
      isEn ? "Left edge node: L_i" : "左边界节点：L_i",
      isEn ? "Right edge node: R_i" : "右边界节点：R_i",
      isEn ? "Fixed walls: SRC & DST" : "固定边界：SRC 与 DST",
      isEn ? "3 cells → 6 + 2 = 8 nodes" : "3 单元 → 6 + 2 = 8 节点",
    ], "V = 8");
  } else if (v === "families") {
    const tSz = cueTime(scene, "famSize", t0 + 1);
    const tSp = cueTime(scene, "famSpace", t0 + dur * 0.35);
    const tAn = cueTime(scene, "famAnchor", t0 + dur * 0.7);
    const active = time >= tAn ? "anchor" : (time >= tSp ? "space" : (time >= tSz ? "size" : ""));
    out += frame(isEn ? "Three Families of Directed Edges" : "三类有向边缺一不可", "4+1+4+1+4 = 14");
    out += drawGraph(full.nodes, full.edges, { dimFam: active });
    out += drawStrip(full, 420);
    out += notes(isEn ? "3 · Edge Families" : "3 · 三类边家族", [
      isEn ? "+Size (green): R_i − L_i ≥ 4" : "+尺寸边(绿)：R_i − L_i ≥ 4",
      isEn ? "*Space (amber): L_j − R_i ≥ 1" : "*间距边(琥珀)：L_j − R_i ≥ 1",
      isEn ? "Anchor (slate): SRC / DST" : "锚点边(灰)：连接左右墙",
      isEn ? "Chain sum = 4+1+4+1+4" : "整链累加 = 4+1+4+1+4",
      isEn ? "+Min legal width = 14" : "+最小合法宽度 = 14",
    ], "width = 14");
  } else if (v === "drop") {
    const tD = cueTime(scene, "dropEdge", t0 + dur * 0.25);
    const k = smooth(phaseAt(time, tD, tD + 0.5));
    const res = k > 0.3 ? solveDualNode({ useSize: true, useSpace: true, useAnchor: true, dropAB: true, minGap: 1 }) : full;
    out += frame(isEn ? "Counterexample: Missing Edge R_A → L_B" : "反例：漏掉 R_A → L_B 间距边", "OVERLAP!");
    out += drawGraph(full.nodes, full.edges, { dropped: k > 0.3 ? "R_A-L_B" : "" });
    out += drawStrip(res, 420);
    out += notes(isEn ? "4 · Missing-Edge Trap" : "4 · 漏边陷阱", [
      isEn ? "!Dropped: R_A → L_B (1)" : "!删边：R_A → L_B (1)",
      isEn ? "!B slides back to x = 0!" : "!B 直接滑回 x = 0！",
      isEn ? "!Width looks smaller (9)" : "!宽度看似变小 (9)",
      isEn ? "!Yet A and B overlap!" : "!但 A 与 B 完全重叠！",
    ], res.legal ? "width = 14" : "ILLEGAL");
  } else {
    out += frame(isEn ? "Bridge to Single-Node Graph (Lesson 03)" : "等价化简为单节点图（衔接第 03 课）", "w_i + gap");
    out += drawGraph(full.nodes, full.edges);
    out += `<rect x="78" y="346" width="584" height="58" rx="10" fill="${TEAL_SOFT}" stroke="${CELL_A}" stroke-width="1.5"/>`;
    out += `<text x="370" y="381" text-anchor="middle" font-size="16" font-weight="750" font-family="ui-monospace,monospace" fill="${CELL_A}">L_A —(4)→ R_A —(1)→ L_B   ≡   A —(4+1 = 5)→ B</text>`;
    out += drawStrip(full, 466);
    out += notes(isEn ? "5 · Equivalence" : "5 · 等价化简", [
      isEn ? "Fold width + gap = 5" : "合并边权：宽 4 + 距 1 = 5",
      isEn ? "Halves the node count" : "节点数直接减半",
      isEn ? "+Same exact positions" : "+求得坐标完全一致",
      isEn ? "Next: Longest Path & Slack" : "下一课：最长路与正权环",
    ], "dual ≡ single");
  }
  return out;
}
