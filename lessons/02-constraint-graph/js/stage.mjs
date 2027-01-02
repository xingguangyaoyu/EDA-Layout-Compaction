// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 02 (Constraint Graph Modeling).
// Strictly additive smooth motion, winFade() crossfades, local overlap detail inset, zero rigid side formula box.

import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE_CELLS, solveDualNode } from "./model.mjs?v=10";
import {
  PAL, siliconDefs, drawSiliconCell, drawGraphNode, drawCaliperH, textW,
} from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = 88, PLOT_W = 784;
const sx = (x) => PAD_L + (x / 22) * PLOT_W;

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}
function pulseVal(t, freq = 3.2) { return 0.5 + 0.5 * Math.sin(t * freq); }
function winFade(t, tIn, tOut = Infinity, d = 0.45) {
  return smooth(phaseAt(t, tIn, tIn + d)) * (1 - (Number.isFinite(tOut) ? smooth(phaseAt(t, tOut, tOut + d)) : 0));
}

function floatPill(x, y, text, { tone = "dark", op = 1, fs = 11.2 } = {}) {
  if (op <= 0.02 || !text) return "";
  const w = Math.max(96, Math.ceil(textW(text, fs * 0.62)) + 26);
  const h = 28, rx = x - w / 2;
  const bg = tone === "bad" ? PAL.CRIMSON : tone === "good" ? PAL.TEAL : tone === "amber" ? "#FFF7ED" : tone === "light" ? "rgba(255,255,255,0.96)" : "rgba(20,22,26,0.93)";
  const fg = tone === "amber" ? PAL.AMBER : tone === "light" ? PAL.INK : tone === "dark" ? PAL.YELLOW : "#FFFFFF";
  const bd = tone === "amber" ? "rgba(180,83,9,0.38)" : tone === "light" ? "rgba(20,22,26,0.16)" : bg;
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s2-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}

function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s2-");
  s += `<defs><clipPath id="s2-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s2-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26);
    const hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s2-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}

function drawXGrid(yTop = 310, yBot = 492) {
  let s = "";
  for (let x = 0; x <= 22; x += 2) {
    const px = sx(x), maj = x % 4 === 0;
    s += `<line x1="${px.toFixed(1)}" y1="${yTop}" x2="${px.toFixed(1)}" y2="${yBot}" stroke="${maj ? PAL.GRID : PAL.GRID_SOFT}" stroke-width="1"/>`;
    if (maj) s += `<text x="${px.toFixed(1)}" y="${yBot + 18}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10" font-weight="600" fill="${PAL.MUTED}">${x}</text>`;
  }
  s += `<line x1="${sx(0)}" y1="${yBot}" x2="${sx(22)}" y2="${yBot}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
  return s;
}

function drawDetailInset({ x, y, w, h, title, srcX, srcY, borderCol, op, content }) {
  if (op <= 0.02) return "";
  return `<g opacity="${op.toFixed(3)}" pointer-events="none">` +
    `<line x1="${srcX.toFixed(1)}" y1="${srcY.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + h * 0.5).toFixed(1)}" stroke="${borderCol}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.72"/>` +
    `<circle cx="${srcX.toFixed(1)}" cy="${srcY.toFixed(1)}" r="15" fill="none" stroke="${borderCol}" stroke-width="1.5" stroke-dasharray="3 2" opacity="0.8"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="rgba(255,255,255,0.97)" stroke="${borderCol}" stroke-width="1.8" filter="url(#s2-drag-sh)"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="24" rx="5" fill="${borderCol}"/>` +
    `<rect x="${x}" y="${y + 18}" width="${w}" height="6" fill="${borderCol}"/>` +
    `<text x="${x + 10}" y="${y + 16}" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="#FFFFFF">${title}</text>` +
    content + `</g>`;
}

const DUAL_X = { SRC: 82, L_A: 196, R_A: 310, L_B: 424, R_B: 538, L_C: 652, R_C: 766, DST: 878 };
const DUAL_EDGES = [
  ["SRC", "L_A", "0", "anchor"],
  ["L_A", "R_A", "4", "size"],
  ["R_A", "L_B", "1", "space"],
  ["L_B", "R_B", "4", "size"],
  ["R_B", "L_C", "1", "space"],
  ["L_C", "R_C", "4", "size"],
  ["R_C", "DST", "0", "anchor"],
];

function drawDualChain(y, { kAnc = 1, kSize = 1, kSpace = 1, minGap = 1, dropAB = false, zeroSize = false, dist = null, activeIdx = -1 } = {}) {
  let s = "";
  DUAL_EDGES.forEach(([u, v, wDef, fam], i) => {
    const op = fam === "anchor" ? kAnc : fam === "size" ? kSize : kSpace;
    if (op <= 0.02) return;
    const isDrop = dropAB && u === "R_A" && v === "L_B";
    const col = isDrop ? PAL.CRIMSON : fam === "size" ? PAL.TEAL : fam === "space" ? PAL.AMBER : PAL.SLATE;
    const mk = isDrop ? "arr-bad" : fam === "size" ? "arr-teal" : fam === "space" ? "arr-amber" : "arr-ink";
    const w = fam === "space" ? String(minGap) : (zeroSize && fam === "size" ? "0" : wDef);
    const active = activeIdx === i;
    s += `<g opacity="${op.toFixed(3)}">`;
    if (isDrop) {
      s += `<line x1="${DUAL_X[u] + 24}" y1="${y}" x2="${DUAL_X[v] - 24}" y2="${y}" stroke="${PAL.CRIMSON}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
      const mx = (DUAL_X[u] + DUAL_X[v]) / 2;
      s += `<rect x="${mx - 14}" y="${y - 34}" width="28" height="20" rx="3" fill="${PAL.CRIMSON}"/>`;
      s += `<text x="${mx}" y="${y - 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="800" fill="#FFFFFF">✗</text>`;
    } else {
      s += `<line x1="${DUAL_X[u] + 24}" y1="${y}" x2="${DUAL_X[v] - 24}" y2="${y}" stroke="${col}" stroke-width="${active ? 4.2 : 2.6}" marker-end="url(#s2-${mk})"/>`;
      const mx = (DUAL_X[u] + DUAL_X[v]) / 2;
      s += `<rect x="${mx - 15}" y="${y - 34}" width="30" height="20" rx="3" fill="${active ? col : "#FFFFFF"}" stroke="${col}" stroke-width="1.2"/>`;
      s += `<text x="${mx}" y="${y - 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.5" font-weight="700" fill="${active ? "#FFFFFF" : col}">${w}</text>`;
    }
    s += `</g>`;
  });
  Object.entries(DUAL_X).forEach(([n, x]) => {
    const isAnc = n === "SRC" || n === "DST";
    const op = isAnc ? Math.max(0.18, kAnc) : 1;
    const kind = isAnc ? n : n.endsWith("_A") ? "A" : n.endsWith("_B") ? (dropAB ? "BAD" : "B") : "C";
    s += `<g opacity="${op.toFixed(3)}">`;
    s += drawGraphNode("s2-", x, y, n, { kind, r: 22 });
    if (dist && Number.isFinite(dist[n])) {
      s += `<rect x="${x - 20}" y="${y + 28}" width="40" height="19" rx="3" fill="${PAL.INK}"/>`;
      s += `<text x="${x}" y="${y + 41}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${PAL.YELLOW}">${dist[n]}</text>`;
    }
    s += `</g>`;
  });
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0;
  const dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  // ==================== SCENE 1: DIFFERENCE CONSTRAINTS ====================
  if (v === "ineq") {
    const tF = cueTime(scene, "showFormula", t0 + dur * 0.25);
    const tE = cueTime(scene, "drawEdge", t0 + dur * 0.52);
    const tD = cueTime(scene, "disjointNote", t0 + dur * 0.78);
    const kF = smooth(phaseAt(time, tF, tF + 0.8));
    const kE = smooth(phaseAt(time, tE, tE + 0.9));
    const kD = smooth(phaseAt(time, tD, tD + 0.8));

    let out = drawChrome({
      title: en ? "02 · FROM NUDGING TO DIFFERENCE CONSTRAINTS" : "02 · 从手工移块到差分不等式",
      hud: "x_v − x_u ≥ w",
      hudTone: "yellow",
    });
    out += `<g clip-path="url(#s2-plot-clip)">`;
    out += drawXGrid(240, 468);

    // Ghost Y-disjoint block D illustrating inactive pair
    if (kD > 0.02) {
      out += `<g opacity="${kD.toFixed(3)}">`;
      out += drawSiliconCell({ pfx: "s2-", id: "D", x: sx(9), y: 150, w: sx(13) - sx(9), h: 66, coord: "y=[7,9]", badgeSize: 20 });
      out += `<line x1="${sx(4)}" y1="216" x2="${sx(9)}" y2="183" stroke="${PAL.SLATE}" stroke-width="1.6" stroke-dasharray="4 4"/>`;
      out += `<rect x="${sx(5.4)}" y="156" width="110" height="24" rx="4" fill="#F8FAFC" stroke="${PAL.SLATE}" stroke-width="1.2"/>`;
      out += `<text x="${sx(5.4) + 55}" y="172" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="${PAL.SLATE}">${en ? "y_ov=0 · NO EDGE" : "y_ov=0 · 无边"}</text>`;
      out += `</g>`;
    }

    const rA = LECTURE_CELLS.A, rB = LECTURE_CELLS.B, rC = LECTURE_CELLS.C;
    out += drawSiliconCell({ pfx: "s2-", id: "A", x: sx(rA[0]), y: 310, w: sx(rA[2]) - sx(rA[0]), h: 120, coord: "[0,4] w=4" });
    out += drawSiliconCell({ pfx: "s2-", id: "B", x: sx(rB[0]), y: 310, w: sx(rB[2]) - sx(rB[0]), h: 120, coord: "[8,12] w=4" });
    out += drawSiliconCell({ pfx: "s2-", id: "C", x: sx(rC[0]), y: 310, w: sx(rC[2]) - sx(rC[0]), h: 120, coord: "[16,20] w=4" });

    if (kE > 0.02) {
      out += `<g opacity="${kE.toFixed(3)}">`;
      const gy = 278;
      out += `<line x1="${sx(2) + 22}" y1="${gy}" x2="${sx(10) - 24}" y2="${gy}" stroke="${PAL.TEAL}" stroke-width="3" marker-end="url(#s2-arr-teal)"/>`;
      out += `<line x1="${sx(10) + 22}" y1="${gy}" x2="${sx(18) - 24}" y2="${gy}" stroke="${PAL.TEAL}" stroke-width="3" marker-end="url(#s2-arr-teal)"/>`;
      for (const mx of [sx(6), sx(14)]) {
        out += `<rect x="${mx - 26}" y="${gy - 25}" width="52" height="19" rx="3" fill="${PAL.INK}"/>`;
        out += `<text x="${mx}" y="${gy - 12}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="${PAL.YELLOW}">w = 5</text>`;
      }
      out += drawGraphNode("s2-", sx(2), gy, "u", { kind: "A", r: 19 });
      out += drawGraphNode("s2-", sx(10), gy, "v", { kind: "B", r: 19 });
      out += drawGraphNode("s2-", sx(18), gy, "w", { kind: "C", r: 19 });
      out += `</g>`;
    }

    if (kF > 0.02) {
      out += `<g opacity="${kF.toFixed(3)}">`;
      out += `<text x="480" y="128" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.4" font-weight="700" fill="${PAL.MUTED}">${en ? "VERTEX = COORDINATE   ·   EDGE = INEQUALITY" : "节点 = 待求坐标   ·   有向边 = 差分不等式"}</text>`;
      out += `</g>`;
    }
    out += `</g>`;

    out += floatPill(480, 90, en ? "x_v − x_u ≥ w   ⇒   directed edge u → v (weight w)" : "x_v − x_u ≥ w   ⇒   有向边 u → v（权重 w）", { tone: "dark", op: winFade(time, tF, tD) });
    out += floatPill(480, 90, en ? "Only y_ov > 0 emits a horizontal edge (no spurious edges!)" : "仅 y_ov > 0 生成水平间距边（脱开单元绝不硬塞假边）", { tone: "good", op: winFade(time, tD, Infinity) });
    return out;
  }

  // ==================== SCENE 2: DUAL-NODE L/R SPLIT ====================
  if (v === "dual") {
    const tSplit = cueTime(scene, "splitLR", t0 + 0.8);
    const tAnc = cueTime(scene, "showAnchors", t0 + dur * 0.28);
    const tSz = cueTime(scene, "showSize", t0 + dur * 0.54);
    const tSp = cueTime(scene, "showSpace", t0 + dur * 0.76);

    const kAnc = smooth(phaseAt(time, tAnc, tAnc + 0.7));
    const kSz = smooth(phaseAt(time, tSz, tSz + 0.7));
    const kSp = smooth(phaseAt(time, tSp, tSp + 0.7));
    const kSplit = smooth(phaseAt(time, tSplit, tSplit + 1.0));

    let out = drawChrome({
      title: en ? "02 · DUAL-NODE L/R MODEL & 3 EDGE FAMILIES" : "02 · 双节点 L/R 拆分与三类有向边",
      hud: "8 NODES · 7 EDGES",
      hudTone: "yellow",
    });
    out += `<g clip-path="url(#s2-plot-clip)">`;
    out += drawDualChain(212, { kAnc, kSize: kSz, kSpace: kSp, minGap: 1 });

    // Legend row
    out += `<g font-family="${PAL.MONO}" font-size="10.8" font-weight="700">
      <line x1="176" y1="286" x2="212" y2="286" stroke="${PAL.TEAL}" stroke-width="3" opacity="${Math.max(0.25, kSz).toFixed(2)}"/><text x="220" y="290" fill="${PAL.TEAL_DEEP}" opacity="${Math.max(0.35, kSz).toFixed(2)}">${en ? "Size (w_i = 4)" : "尺寸边 (w_i = 4)"}</text>
      <line x1="398" y1="286" x2="434" y2="286" stroke="${PAL.AMBER}" stroke-width="3" opacity="${Math.max(0.25, kSp).toFixed(2)}"/><text x="442" y="290" fill="${PAL.AMBER}" opacity="${Math.max(0.35, kSp).toFixed(2)}">${en ? "Spacing (d_min = 1)" : "间距边 (d_min = 1)"}</text>
      <line x1="628" y1="286" x2="664" y2="286" stroke="${PAL.SLATE}" stroke-width="3" opacity="${Math.max(0.25, kAnc).toFixed(2)}"/><text x="672" y="290" fill="${PAL.SLATE}" opacity="${Math.max(0.35, kAnc).toFixed(2)}">${en ? "Anchor (0)" : "锚点边 (0)"}</text>
    </g>`;

    // Projection lines tying dual nodes to physical cells below
    out += drawXGrid(330, 492);
    const bx0 = 8, cx0 = 16;
    const rects = [["A", 0, 4], ["B", bx0, bx0 + 4], ["C", cx0, cx0 + 4]];
    rects.forEach(([id, x0, x1]) => {
      out += drawSiliconCell({ pfx: "s2-", id, x: sx(x0), y: 364, w: sx(x1) - sx(x0), h: 98, coord: `[${x0},${x1}]` });
      if (kSplit > 0.05) {
        out += `<g opacity="${(kSplit * 0.52).toFixed(2)}">`;
        out += `<line x1="${DUAL_X["L_" + id]}" y1="236" x2="${sx(x0)}" y2="364" stroke="${PAL.TEAL}" stroke-width="1" stroke-dasharray="3 3"/>`;
        out += `<line x1="${DUAL_X["R_" + id]}" y1="236" x2="${sx(x1)}" y2="364" stroke="${PAL.TEAL}" stroke-width="1" stroke-dasharray="3 3"/>`;
        out += `</g>`;
      }
    });
    out += `</g>`;

    out += floatPill(480, 90, en ? "Split cell i into left L_i and right R_i boundaries" : "把每个单元拆为左边界 L_i 与右边界 R_i 两个节点", { tone: "dark", op: winFade(time, tSplit, tSz) });
    out += floatPill(480, 90, en ? "Teal size edges: R_i − L_i ≥ w_i  (prevents collapse)" : "青色尺寸边：R_i − L_i ≥ w_i（防止单元被压扁）", { tone: "good", op: winFade(time, tSz, tSp) });
    out += floatPill(480, 90, en ? "Amber spacing edges: L_j − R_i ≥ d_min  (global rule)" : "琥珀色间距边：L_j − R_i ≥ d_min（全局间距规则）", { tone: "amber", op: winFade(time, tSp, Infinity) });
    return out;
  }

  // ==================== SCENE 3: RELAXATION TRACE & d_min=2 ====================
  if (v === "chain") {
    const tSum = cueTime(scene, "sumPath", t0 + dur * 0.25);
    const tGap2 = cueTime(scene, "gapTwo", t0 + dur * 0.68);
    const kSum = smooth(phaseAt(time, t0 + 0.6, tSum + 1.4));
    const kG2 = smooth(phaseAt(time, tGap2, tGap2 + 1.1));

    const activeIdx = Math.min(6, Math.floor(kSum * 7));
    const gapVal = kG2 > 0.5 ? 2 : 1;
    const dist = kG2 > 0.5
      ? { SRC: 0, L_A: 0, R_A: 4, L_B: 6, R_B: 10, L_C: 12, R_C: 16, DST: 16 }
      : { SRC: 0, L_A: 0, R_A: 4, L_B: 5, R_B: 9, L_C: 10, R_C: 14, DST: 14 };

    // Strictly C¹ additive slide from [0,8,16] -> [0,5,10] -> [0,6,12]
    const bx = 8 - 3 * kSum + 1 * kG2;
    const cx = 16 - 6 * kSum + 2 * kG2;
    const totW = cx + 4;

    let out = drawChrome({
      title: en ? "02 · RELAXATION TRACE & d_min DECOUPLING" : "02 · 松弛传播与规则参数解耦",
      hud: `d_min = ${gapVal}  ·  DST = ${totW.toFixed(1)}`,
      hudTone: kG2 > 0.5 ? "good" : "yellow",
    });
    out += `<g clip-path="url(#s2-plot-clip)">`;
    out += drawDualChain(194, { minGap: gapVal, dist, activeIdx: kG2 > 0.2 ? -1 : activeIdx });
    out += drawXGrid(320, 492);
    out += drawSiliconCell({ pfx: "s2-", id: "A", x: sx(0), y: 364, w: sx(4) - sx(0), h: 98, coord: "[0,4]" });
    out += drawSiliconCell({ pfx: "s2-", id: "B", x: sx(bx), y: 364, w: sx(4) - sx(0), h: 98, lifted: kSum > 0.02 && kSum < 0.98, coord: `[${bx.toFixed(0)},${(bx + 4).toFixed(0)}]` });
    out += drawSiliconCell({ pfx: "s2-", id: "C", x: sx(cx), y: 364, w: sx(4) - sx(0), h: 98, lifted: kSum > 0.02 && kSum < 0.98, coord: `[${cx.toFixed(0)},${(cx + 4).toFixed(0)}]` });
    out += drawCaliperH("s2-", sx(4), sx(bx), 344, `d=${(bx - 4).toFixed(1)}`, { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s2-", sx(bx + 4), sx(cx), 344, `d=${(cx - bx - 4).toFixed(1)}`, { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s2-", sx(0), sx(totW), 478, `W = ${totW.toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
    out += `</g>`;

    out += floatPill(480, 90, "0 → 4 → 5 → 9 → 10 → 14   (d_min = 1)", { tone: "dark", op: winFade(time, t0 + 0.8, tGap2) });
    out += floatPill(480, 90, en ? "Edit ONLY spacing edges (1→2): size stays 4, W = 16" : "仅改两条间距边 (1→2)：尺寸边保持 4，总宽变为 16", { tone: "good", op: winFade(time, tGap2, Infinity) });
    return out;
  }

  // ==================== SCENE 4: FAULT ANATOMY ====================
  if (v === "faults") {
    const tDropAB = cueTime(scene, "dropAB", t0 + dur * 0.20);
    const tDropSz = cueTime(scene, "dropSize", t0 + dur * 0.56);
    const kDrop = smooth(phaseAt(time, tDropAB, tDropAB + 1.0));
    const kZero = smooth(phaseAt(time, tDropSz, tDropSz + 1.0));

    // Strictly C¹ additive fault simulation
    const bx = 5 - 5 * kDrop;
    const cx = 10 - 5 * kDrop - 3 * kZero;
    const cw = Math.max(0.18, 4 - 3.82 * kZero);
    const aw = Math.max(0.18, 4 - 3.82 * kZero);
    const bw = Math.max(0.18, 4 - 3.82 * kZero);
    const bPos = kZero > 0.5 ? 1 : bx;
    const isOverlap = kDrop > 0.25 && kZero < 0.45;
    const isCollapse = kZero > 0.35;
    const curW = isCollapse ? 2 : (isOverlap ? 9 : 14);
    const resDist = isCollapse
      ? { SRC: 0, L_A: 0, R_A: 0, L_B: 1, R_B: 1, L_C: 2, R_C: 2, DST: 2 }
      : isOverlap
        ? { SRC: 0, L_A: 0, R_A: 4, L_B: 0, R_B: 4, L_C: 5, R_C: 9, DST: 9 }
        : { SRC: 0, L_A: 0, R_A: 4, L_B: 5, R_B: 9, L_C: 10, R_C: 14, DST: 14 };

    let out = drawChrome({
      title: en ? "02 · SILENT MISSING-EDGE FAULT ANATOMY" : "02 · 两类漏边故障反例",
      hud: isCollapse ? "SIZE=0 · W = 2" : isOverlap ? "DROP R_A→L_B · W = 9 ✗" : "LEGAL · W = 14",
      hudTone: isOverlap || isCollapse ? "bad" : "good",
    });
    out += `<g clip-path="url(#s2-plot-clip)">`;
    out += drawDualChain(194, { minGap: 1, dropAB: isOverlap, zeroSize: isCollapse, dist: resDist });
    out += drawXGrid(320, 492);

    out += drawSiliconCell({ pfx: "s2-", id: "A", x: sx(0), y: 364, w: Math.max(8, sx(aw) - sx(0)), h: 98, viol: isCollapse, coord: isCollapse ? "w=0" : "[0,4]" });
    out += drawSiliconCell({ pfx: "s2-", id: "B", x: sx(bPos), y: isOverlap ? 344 : 364, w: Math.max(8, sx(bPos + bw) - sx(bPos)), h: 98, viol: isOverlap || isCollapse, coord: isCollapse ? "w=0" : `[${bPos.toFixed(0)},${(bPos + bw).toFixed(0)}]` });
    out += drawSiliconCell({ pfx: "s2-", id: "C", x: sx(cx), y: 364, w: Math.max(8, sx(cx + cw) - sx(cx)), h: 98, viol: isCollapse, coord: isCollapse ? "w=0" : `[${cx.toFixed(0)},${(cx + cw).toFixed(0)}]` });

    if (isOverlap) {
      const p = pulseVal(time, 5.2);
      out += `<rect x="${sx(bx)}" y="364" width="${Math.max(0, sx(4) - sx(bx))}" height="78" fill="url(#s2-viol)" stroke="${PAL.CRIMSON}" stroke-width="${(1.8 + p).toFixed(1)}"/>`;
    }
    out += drawCaliperH("s2-", sx(0), sx(curW), 478, `DST = ${curW}`, { bg: isOverlap || isCollapse ? PAL.CRIMSON : PAL.INK, fg: isOverlap || isCollapse ? "#FFFFFF" : PAL.YELLOW, border: isOverlap || isCollapse ? PAL.CRIMSON : PAL.INK, h: 18, fontSize: 8.8 });

    // Local magnified overlap inset placed in clear right-hand whitespace
    const insetOp = winFade(time, tDropAB + 0.4, tDropSz, 0.45);
    const insetBody =
      `<rect x="612" y="346" width="98" height="78" rx="3" fill="#E6F5F0" stroke="${PAL.TEAL}" stroke-width="2"/>` +
      `<rect x="612" y="346" width="98" height="78" rx="3" fill="url(#s2-viol)" stroke="${PAL.CRIMSON}" stroke-width="2"/>` +
      `<text x="661" y="390" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="800" fill="${PAL.CRIMSON_DEEP}">A ∩ B</text>` +
      `<text x="661" y="446" text-anchor="middle" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${PAL.CRIMSON}">x=[0,4] · OVERLAP</text>`;
    out += drawDetailInset({
      x: 556, y: 298, w: 210, h: 162,
      title: en ? "SILENT COLLISION · A ∩ B" : "静默重叠 · A 与 B 完全重合",
      srcX: sx(2), srcY: 392, borderCol: PAL.CRIMSON, op: insetOp, content: insetBody,
    });
    out += `</g>`;

    out += floatPill(480, 90, en ? "Fault 1: Missing R_A→L_B drops B onto A (fake W = 9)" : "故障 1：漏掉 R_A→L_B，B 滑到 x=0 与 A 重合（假宽 9）", { tone: "bad", op: winFade(time, tDropAB, tDropSz) });
    out += floatPill(480, 90, en ? "Fault 2: Size edges = 0 collapse all cells (W = 2)" : "故障 2：尺寸边误设 0，三单元塌缩为零宽（W = 2）", { tone: "bad", op: winFade(time, tDropSz, Infinity) });
    return out;
  }

  // ==================== SCENE 5: SINGLE-NODE CONTRACTION ====================
  const tSub = cueTime(scene, "subEq", t0 + dur * 0.20);
  const tMerge = cueTime(scene, "mergeNode", t0 + dur * 0.48);
  const tLab = cueTime(scene, "labPreview", t0 + dur * 0.80);
  const kM = smooth(phaseAt(time, tMerge, tMerge + 1.3));

  // Smooth C¹ merge of L_i / R_i into single center nodes
  const ax = 276, bx = 480, cx = 684;
  const laX = DUAL_X.L_A + (ax - DUAL_X.L_A) * kM;
  const raX = DUAL_X.R_A + (ax - DUAL_X.R_A) * kM;
  const lbX = DUAL_X.L_B + (bx - DUAL_X.L_B) * kM;
  const rbX = DUAL_X.R_B + (bx - DUAL_X.R_B) * kM;
  const lcX = DUAL_X.L_C + (cx - DUAL_X.L_C) * kM;
  const rcX = DUAL_X.R_C + (cx - DUAL_X.R_C) * kM;

  let out = drawChrome({
    title: en ? "02 · CONTRACTING DUAL-NODE → SINGLE-NODE DAG" : "02 · 等价收缩为单节点约束图",
    hud: kM > 0.6 ? "4 NODES · w = 5" : "8 → 4 NODES",
    hudTone: "good",
  });
  out += `<g clip-path="url(#s2-plot-clip)">`;

  const gy = 256;
  const szOp = Math.max(0, 1 - kM * 1.4);
  if (szOp > 0.02) {
    out += `<g opacity="${szOp.toFixed(3)}">`;
    for (const [lx, rx] of [[laX, raX], [lbX, rbX], [lcX, rcX]]) {
      out += `<line x1="${lx + 22}" y1="${gy}" x2="${rx - 22}" y2="${gy}" stroke="${PAL.TEAL}" stroke-width="3" marker-end="url(#s2-arr-teal)"/>`;
    }
    out += `</g>`;
  }

  // Inter-cell edges merge from weight 1 -> 5
  const edgeLbl = kM > 0.5 ? "4+1 = 5" : "1";
  for (const [x1, x2] of [[raX, lbX], [rbX, lcX]]) {
    out += `<line x1="${x1 + 24}" y1="${gy}" x2="${x2 - 24}" y2="${gy}" stroke="${kM > 0.5 ? PAL.TEAL : PAL.AMBER}" stroke-width="3" marker-end="url(#s2-${kM > 0.5 ? "arr-teal" : "arr-amber"})"/>`;
    const mx = (x1 + x2) / 2;
    out += `<rect x="${mx - 28}" y="${gy - 36}" width="56" height="22" rx="3" fill="${kM > 0.5 ? PAL.INK : "#FFFFFF"}" stroke="${kM > 0.5 ? PAL.INK : PAL.AMBER}" stroke-width="1.2"/>`;
    out += `<text x="${mx}" y="${gy - 21}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.4" font-weight="700" fill="${kM > 0.5 ? PAL.YELLOW : PAL.AMBER}">${edgeLbl}</text>`;
  }

  // Draw fading dual nodes & rising single nodes
  if (1 - kM > 0.02) {
    out += `<g opacity="${(1 - kM).toFixed(3)}">`;
    out += drawGraphNode("s2-", laX, gy, "L_A", { kind: "A", r: 22 });
    out += drawGraphNode("s2-", raX, gy, "R_A", { kind: "A", r: 22 });
    out += drawGraphNode("s2-", lbX, gy, "L_B", { kind: "B", r: 22 });
    out += drawGraphNode("s2-", rbX, gy, "R_B", { kind: "B", r: 22 });
    out += drawGraphNode("s2-", lcX, gy, "L_C", { kind: "C", r: 22 });
    out += drawGraphNode("s2-", rcX, gy, "R_C", { kind: "C", r: 22 });
    out += `</g>`;
  }
  if (kM > 0.02) {
    out += `<g opacity="${kM.toFixed(3)}">`;
    out += drawGraphNode("s2-", ax, gy, "A", { kind: "A", r: 28 });
    out += drawGraphNode("s2-", bx, gy, "B", { kind: "B", r: 28 });
    out += drawGraphNode("s2-", cx, gy, "C", { kind: "C", r: 28 });
    out += `</g>`;
  }

  // Equivalence summary bar (always crisp coordinates)
  out += `<rect x="136" y="348" width="688" height="124" rx="6" fill="#F8FAFC" stroke="rgba(20,22,26,0.14)" stroke-width="1.2"/>`;
  out += `<text x="480" y="384" text-anchor="middle" font-family="${PAL.MONO}" font-size="13.5" font-weight="700" fill="${PAL.INK}">R_i = L_i + w_i   ,   L_j ≥ R_i + d_min   ⇒   L_j − L_i ≥ w_i + d_min</text>`;
  out += `<text x="480" y="422" text-anchor="middle" font-family="${PAL.MONO}" font-size="12" font-weight="700" fill="${PAL.TEAL}">x_A = 0   ·   x_B = 5   ·   x_C = 10   ·   W = 14   (${en ? "IDENTICAL!" : "坐标完全一致！"})</text>`;
  out += `<text x="480" y="452" text-anchor="middle" font-family="${PAL.SANS}" font-size="12" fill="${PAL.MUTED}">${en ? "Direct bridge to Lesson 03: Longest Path, ALAP Slack & Positive Cycles" : "直接衔接第 03 课：最长路径、ALAP 松弛与正权环判定"}</text>`;
  out += `</g>`;

  out += floatPill(480, 90, en ? "Substitute R_i = L_i + w_i to halve the vertex count" : "代入 R_i = L_i + w_i，节点减半且坐标严格等价", { tone: "dark", op: winFade(time, tSub, tLab) });
  out += floatPill(480, 90, en ? "↓ Below: 3 ECO tickets on a fresh 4-cell staggered DAG (P, Q, R, S)" : "↓ 向下滚动完成 3 张 ECO 工单（全新 4 单元错位图 P, Q, R, S）", { tone: "good", op: winFade(time, tLab, Infinity) });
  return out;
}
