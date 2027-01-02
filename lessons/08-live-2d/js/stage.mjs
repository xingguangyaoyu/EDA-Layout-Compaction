// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 08 (Live Graph & Transitive Pruning).
import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE, LAB, solveDag } from "./model.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, textW } from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = 82, PAD_T = 114, PLOT_W = 804, PLOT_H = 382;
const MAX_X = 16, MAX_Y = 9.5;
const sx = (x, maxX = MAX_X) => PAD_L + (x / maxX) * PLOT_W;
const sy = (y, maxY = MAX_Y) => PAD_T + PLOT_H - (y / maxY) * PLOT_H;

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}
function winFade(t, tIn, tOut = Infinity, d = 0.45) {
  return smooth(phaseAt(t, tIn, tIn + d)) * (1 - (Number.isFinite(tOut) ? smooth(phaseAt(t, tOut, tOut + d)) : 0));
}
function floatPill(x, y, text, { tone = "dark", op = 1, fs = 11.2 } = {}) {
  if (op <= 0.02 || !text) return "";
  const w = Math.max(96, Math.ceil(textW(text, fs * 0.62)) + 26), h = 28, rx = x - w / 2;
  const bg = tone === "bad" ? PAL.CRIMSON : tone === "good" ? PAL.TEAL : tone === "amber" ? "#FFF7ED" : "rgba(20,22,26,0.93)";
  const fg = tone === "amber" ? PAL.AMBER : tone === "dark" ? PAL.YELLOW : "#FFFFFF";
  const bd = tone === "amber" ? "rgba(180,83,9,0.38)" : bg;
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s8-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}
function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s8-");
  s += `<defs><clipPath id="s8-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s8-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26), hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s8-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}
function drawGrid(maxX = MAX_X, maxY = MAX_Y) {
  let s = "";
  for (let x = 0; x <= maxX; x += 2) {
    const px = sx(x, maxX);
    s += `<line x1="${px.toFixed(1)}" y1="${PAD_T}" x2="${px.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${x % 4 === 0 ? PAL.GRID : PAL.GRID_SOFT}"/>`;
    s += `<text x="${px.toFixed(1)}" y="${PAD_T + PLOT_H + 18}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" fill="${PAL.MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= Math.floor(maxY); y += 2) {
    const py = sy(y, maxY);
    s += `<line x1="${PAD_L}" y1="${py.toFixed(1)}" x2="${PAD_L + PLOT_W}" y2="${py.toFixed(1)}" stroke="${PAL.GRID_SOFT}"/>`;
    s += `<text x="${PAD_L - 10}" y="${(py + 3.4).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.6" fill="${PAL.MUTED}">${y}</text>`;
  }
  s += `<line x1="${PAD_L}" y1="${PAD_T + PLOT_H}" x2="${PAD_L + PLOT_W}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;
  return s;
}
function drawCellsWithEdges(cells, dag, { showRedundant = true, redFade = 1, crossHL = false, useSolvedX = false, maxX = MAX_X } = {}) {
  const pos = Object.fromEntries(cells.map((c) => {
    const cx = useSolvedX ? dag.xs[c.id] : c.x;
    return [c.id, { x0: cx, x1: cx + c.w, y0: c.y, y1: c.y + c.h, midX: sx(cx + c.w / 2, maxX), midY: sy(c.y + c.h / 2) }];
  }));
  let s = "";
  for (const c of cells) {
    const p = pos[c.id];
    s += drawSiliconCell({
      pfx: "s8-", id: c.id,
      x: sx(p.x0, maxX), y: sy(p.y1), w: sx(p.x1, maxX) - sx(p.x0, maxX), h: sy(p.y0) - sy(p.y1),
      active: crossHL && c.id === "E",
      coord: `x=${p.x0.toFixed(0)} w=${c.w}`,
    });
  }
  const redSet = new Set(dag.redundant_edges.map((e) => `${e.u}->${e.v}`));
  for (const e of dag.full_edges) {
    const isRed = redSet.has(`${e.u}->${e.v}`);
    if (isRed && !showRedundant) continue;
    const isCross = crossHL && (e.u === "E" || e.v === "E") && ["A", "B", "C"].includes(e.u === "E" ? e.v : e.u);
    const a = pos[e.u], b = pos[e.v];
    if (isRed) {
      const isTop = a.y0 >= 4;
      const ay = isTop ? sy(a.y1) : sy(a.y0);
      const by = isTop ? sy(b.y1) : sy(b.y0);
      const edgeY = isTop ? Math.min(ay, by) : Math.max(ay, by);
      const midX = (a.midX + b.midX) / 2;
      const arcY = isTop ? edgeY - 64 : edgeY + 64;
      const pillY = isTop ? edgeY - 34 : edgeY + 34;
      s += `<g opacity="${redFade.toFixed(3)}">`;
      s += `<path d="M ${a.midX.toFixed(1)} ${ay.toFixed(1)} Q ${midX.toFixed(1)} ${arcY.toFixed(1)} ${b.midX.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${PAL.CRIMSON}" stroke-width="2.4" stroke-dasharray="6 4" marker-end="url(#s8-arr-bad)"/>`;
      s += `<rect x="${(midX - 24).toFixed(1)}" y="${(pillY - 10).toFixed(1)}" width="48" height="20" rx="3" fill="${PAL.CRIMSON}"/>`;
      s += `<text x="${midX.toFixed(1)}" y="${(pillY + 4).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="#FFFFFF">w=${e.w} ×</text>`;
      s += `</g>`;
    } else {
      const col = isCross ? PAL.AMBER : PAL.TEAL;
      const mkr = isCross ? "arr-amber" : "arr-teal";
      const ax = sx(a.x1 - 0.15, maxX), bx = sx(b.x0 + 0.15, maxX);
      s += `<line x1="${ax.toFixed(1)}" y1="${a.midY.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${b.midY.toFixed(1)}" stroke="${col}" stroke-width="${isCross ? 3.2 : 2.5}" marker-end="url(#s8-${mkr})"/>`;
      s += `<rect x="${((ax + bx) / 2 - 16).toFixed(1)}" y="${((a.midY + b.midY) / 2 - 10).toFixed(1)}" width="32" height="18" rx="3" fill="${col}"/>`;
      s += `<text x="${((ax + bx) / 2).toFixed(1)}" y="${((a.midY + b.midY) / 2 + 3).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.2" font-weight="700" fill="#FFFFFF">+${e.w}</text>`;
    }
  }
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  if (v === "dense_dag") {
    const tD = cueTime(scene, "showDense", t0 + dur * 0.45);
    const kD = smooth(phaseAt(time, tD, tD + 0.9));
    const dag = solveDag(LECTURE.cells, false, 1);
    let out = drawChrome({ title: en ? "08 · DENSE PAIRWISE CONSTRAINT GRAPH" : "08 · 稠密成对约束图（含跳越冗余边）", hud: `EDGES: ${dag.full_edges.length} (2 SKIP)`, hudTone: "yellow" });
    out += `<g clip-path="url(#s8-plot-clip)">` + drawGrid();
    out += drawCellsWithEdges(LECTURE.cells, dag, { showRedundant: true, redFade: 0.35 + 0.65 * kD });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Pairwise overlap check creates skip edges A→C and D→F" : "两两纵轴重叠检查会生成跨单元跳越边 A→C 与 D→F", { tone: "amber", op: winFade(time, tD, Infinity) });
    out += floatPill(480, 90, en ? "Edge count explodes quadratically as layouts grow" : "单元增多时，两两建边会让约束边数按平方级膨胀", { tone: "dark", op: winFade(time, t0 + 0.2, tD) });
    return out;
  }

  if (v === "trans_proof") {
    const tP = cueTime(scene, "proveRule", t0 + dur * 0.3);
    const kP = smooth(phaseAt(time, tP, tP + 1.0));
    const row = LECTURE.cells.slice(0, 3);
    const dag = solveDag(row, false, 1);
    let out = drawChrome({ title: en ? "08 · TRANSITIVE DOMINANCE PROOF (A→B→C vs A→C)" : "08 · 传递支配证明：A→B→C 支配 A→C", hud: "4 + 4 = 8 ≥ 4 ✓", hudTone: "good" });
    out += `<g clip-path="url(#s8-plot-clip)">` + drawGrid();
    out += drawCellsWithEdges(row, dag, { showRedundant: true, redFade: 1 - 0.35 * kP });
    out += `<rect x="190" y="346" width="580" height="120" rx="8" fill="#FAFBFD" stroke="rgba(15,23,42,0.14)"/>`;
    out += `<text x="480" y="382" text-anchor="middle" font-family="${PAL.MONO}" font-size="14" font-weight="700" fill="${PAL.TEAL}">x_B ≥ x_A + 4   &amp;   x_C ≥ x_B + 4   ⇒   x_C ≥ x_A + 8</text>`;
    out += `<text x="480" y="416" text-anchor="middle" font-family="${PAL.MONO}" font-size="13.5" font-weight="700" fill="${PAL.CRIMSON}">Direct edge A→C asks only x_C ≥ x_A + 4  (dominated!)</text>`;
    out += `<text x="480" y="446" text-anchor="middle" font-family="${PAL.SANS}" font-size="12" fill="${PAL.INK_SOFT}">${en ? "Any ≥2-hop path weighing ≥ w(u,v) lets us prune u→v with zero error." : "存在 ≥2 跳且总权 ≥ w(u,v) 的替代路径 ⇒ 可零误差删除直连边 u→v。"}</text>`;
    out += `</g>`;
    out += floatPill(480, 90, en ? "4 + 4 = 8 ≥ 4 ⇒ A→C can never tighten x_C" : "替代路径 4 + 4 = 8 ≥ 4 ⇒ 直连边 A→C 永远无法收紧 x_C", { tone: "good", op: winFade(time, tP, Infinity) });
    return out;
  }

  if (v === "pruning_demo") {
    const tD = cueTime(scene, "dropEdges", t0 + dur * 0.3);
    const tQ = cueTime(scene, "askPrune", t0 + dur * 0.72);
    const kD = smooth(phaseAt(time, tD, tD + 1.2));
    const dag = solveDag(LECTURE.cells, true, 1);
    let out = drawChrome({ title: en ? "08 · PRUNING 6 → 4 EDGES · ZERO COORDINATE DELTA" : "08 · 裁剪 6 → 4 条边 · 坐标零误差", hud: `WIDTH = ${dag.width}  (6 → 4 EDGES)`, hudTone: "good" });
    out += `<g clip-path="url(#s8-plot-clip)">` + drawGrid();
    out += drawCellsWithEdges(LECTURE.cells, dag, { showRedundant: true, redFade: 1 - kD * 0.88, useSolvedX: kD > 0.35 });
    out += `</g>`;
    out += floatPill(480, 90, en ? "A→C and D→F removed: every cell X & total width 12 stay 100% identical" : "剔除 A→C 与 D→F：全部 X 坐标与总宽 12 严格零误差", { tone: "good", op: winFade(time, tD, tQ) });
    out += floatPill(480, 90, en ? "Checkpoint: what if you delete an UN-dominated edge?" : "检查点：如果误删一条未被支配的关键边会怎样？", { tone: "dark", op: winFade(time, tQ, Infinity) });
    return out;
  }

  if (v === "live_shift") {
    const tS = cueTime(scene, "shiftRow", t0 + dur * 0.25);
    const kS = smooth(phaseAt(time, tS, tS + 1.2));
    const moved = LECTURE.cells.map((c) => (c.id === "E" ? { ...c, y: 5 - kS } : c));
    const dag = solveDag(moved, true, 1);
    let out = drawChrome({ title: en ? "08 · Y-SHIFT (E: y=5→4) TRIGGERS LIVE REBUILD" : "08 · E 纵向微移 (y=5→4) 触发活图重建", hud: `EDGES: ${dag.full_edges.length} → ${dag.kept_edges.length} · W=${dag.width}`, hudTone: "yellow" });
    out += `<g clip-path="url(#s8-plot-clip)">` + drawGrid();
    out += drawCellsWithEdges(moved, dag, { showRedundant: false, crossHL: kS > 0.45 });
    out += `</g>`;
    out += floatPill(480, 90, en ? "E bridges both rows → rebuild edges, re-prune, re-solve longest path!" : "E 跨越两行边界 → 必须立刻重建边集、重做裁剪并重解最长路！", { tone: "amber", op: winFade(time, tS, Infinity) });
    return out;
  }

  // lab_handoff: G1-G3 / H1-H3 sandbox preview
  const tL = cueTime(scene, "labPreview", t0 + dur * 0.4);
  const kL = smooth(phaseAt(time, tL, tL + 1.0));
  const labCells = LAB.cells.map((c) => (c.id === "H2" ? { ...c, y: 5 - kL } : c));
  const dag = solveDag(labCells, true, 1);
  let out = drawChrome({ title: en ? "08 · LIVE SANDBOX PREVIEW: G1–G3 / H1–H3" : "08 · 活图沙盒预告：G1–G3 / H1–H3", hud: `FULL ${dag.full_edges.length} → KEPT ${dag.kept_edges.length} · W=${dag.width}`, hudTone: "good" });
  out += `<g clip-path="url(#s8-plot-clip)">` + drawGrid(17, 9.5);
  out += drawCellsWithEdges(labCells, dag, { showRedundant: true, redFade: 0.25, maxX: 17 });
  out += `</g>`;
  out += floatPill(480, 90, en ? "Fresh G/H sandbox: toggle prune, slide H2, tighten min_gap!" : "全新 G/H 六单元沙盒：切换裁剪、拖移 H2、收紧 min_gap！", { tone: "good", op: winFade(time, tL, Infinity) });
  out += floatPill(480, 90, en ? "Core assertion: pruned.xs ≡ full.xs across every legal state" : "核心断言：在任意合法排布与间距下，pruned.xs 严格等于 full.xs", { tone: "dark", op: winFade(time, t0 + 0.2, tL) });
  return out;
}
