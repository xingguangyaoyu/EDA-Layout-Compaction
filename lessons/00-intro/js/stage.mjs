// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Topic Intro (00-intro).
// Strictly additive smooth motion, winFade() crossfades, zero rigid side formula box, zero blank frame 0.

import { phaseAt, smooth } from "./motion-kit.mjs";
import {
  PAL, siliconDefs, drawSiliconCell, drawM1Wire,
  drawCaliperH, drawGraphNode, textW,
} from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}

function pulseVal(t, freq = 3.2) {
  return 0.5 + 0.5 * Math.sin(t * freq);
}

function winFade(t, tIn, tOut = Infinity, d = 0.45) {
  const fi = smooth(phaseAt(t, tIn, tIn + d));
  const fo = Number.isFinite(tOut) ? smooth(phaseAt(t, tOut, tOut + d)) : 0;
  return fi * (1 - fo);
}

function floatPill(x, y, text, { tone = "dark", op = 1, fs = 11.2 } = {}) {
  if (op <= 0.02 || !text) return "";
  const w = Math.max(96, Math.ceil(textW(text, fs * 0.62)) + 26);
  const h = 28;
  const rx = x - w / 2;
  const bg = tone === "bad" ? PAL.CRIMSON
    : tone === "good" ? PAL.TEAL
    : tone === "amber" ? "#FFF7ED"
    : tone === "light" ? "rgba(255,255,255,0.96)"
    : "rgba(20,22,26,0.93)";
  const fg = tone === "amber" ? PAL.AMBER
    : tone === "light" ? PAL.INK
    : tone === "dark" ? PAL.YELLOW
    : "#FFFFFF";
  const bd = tone === "amber" ? "rgba(180,83,9,0.38)"
    : tone === "light" ? "rgba(20,22,26,0.16)"
    : bg;
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s0-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text>` +
    `</g>`;
}

function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s0-");
  s += `<defs><clipPath id="s0-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s0-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26);
    const hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : (hudTone === "yellow" ? PAL.INK : "#FFFFFF");
    const fg = hudTone === "bad" ? "#FFFFFF" : (hudTone === "yellow" ? PAL.YELLOW : (hudTone === "good" ? PAL.TEAL : PAL.INK));
    const bd = hudTone === "bad" ? PAL.CRIMSON : (hudTone === "yellow" ? PAL.INK : (hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)"));
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s0-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}

function drawSubtleBgGrid() {
  let s = "";
  for (let x = VIEW_X + 38; x < VIEW_X + VIEW_W; x += 38) {
    s += `<line x1="${x}" y1="${VIEW_Y}" x2="${x}" y2="${VIEW_Y + VIEW_H}" stroke="rgba(15,23,42,0.032)" stroke-width="1"/>`;
  }
  for (let y = VIEW_Y + 38; y < VIEW_Y + VIEW_H; y += 38) {
    s += `<line x1="${VIEW_X}" y1="${y}" x2="${VIEW_X + VIEW_W}" y2="${y}" stroke="rgba(15,23,42,0.032)" stroke-width="1"/>`;
  }
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0;
  const dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  // ==================== SCENE 1: VLSI FLOW & WAFER MOTIVATION ====================
  if (v === "flow") {
    const tPipe = cueTime(scene, "pipeline", t0 + 1.2);
    const tWs = cueTime(scene, "whitespace", t0 + dur * 0.36);
    const tYield = cueTime(scene, "yieldCost", t0 + dur * 0.68);

    const kPipe = smooth(phaseAt(time, tPipe, tPipe + 0.9));
    const kWs = smooth(phaseAt(time, tWs, tWs + 1.0));
    const kYield = smooth(phaseAt(time, tYield, tYield + 1.2));
    const pulse = pulseVal(time, 3.6);

    let out = drawChrome({
      title: en ? "00 · LAYOUT COMPACTION IN THE VLSI FLOW" : "00 · VLSI 物理设计流程中的版图压缩",
      hud: kYield > 0.3 ? (en ? "AREA ↓ → DIES / WAFER ↑" : "面积 ↓ → 单片晶圆裸片数 ↑") : (en ? "POST-PnR → PRE-DRC" : "布线后 → 签核前"),
      hudTone: kYield > 0.3 ? "good" : "yellow",
    });

    out += `<g clip-path="url(#s0-plot-clip)">`;
    out += drawSubtleBgGrid();

    // Top 4-stage pipeline strip
    const stages = [
      { id: "01", zh: "布局", en: "Placement", sub: en ? "Macro / Stdcell" : "宏单元与标准单元" },
      { id: "02", zh: "布线", en: "Routing", sub: en ? "Global / Detail" : "全局与详细布线" },
      { id: "03", zh: "版图压缩", en: "Compaction", sub: en ? "This Topic" : "本专题核心", active: true },
      { id: "04", zh: "规则签核", en: "DRC Signoff", sub: en ? "Tape-out Check" : "流片前最终检查" },
    ];
    const boxW = 166, boxH = 74, gapX = 48, startX = 76, pipeY = 122;
    stages.forEach((st, i) => {
      const bx = startX + i * (boxW + gapX);
      const isAct = !!st.active;
      const hi = isAct ? Math.max(0.25, kPipe) : 1;
      const bg = isAct ? PAL.INK : "#F8FAFC";
      const bd = isAct ? PAL.INK : "rgba(20,22,26,0.16)";
      const fg = isAct ? "#FFFFFF" : PAL.INK;
      const subFg = isAct ? "rgba(255,255,255,0.72)" : PAL.MUTED;
      if (isAct && kPipe > 0.05) {
        out += `<rect x="${bx - 5}" y="${pipeY - 5}" width="${boxW + 10}" height="${boxH + 10}" rx="8" fill="none" stroke="${PAL.YELLOW}" stroke-width="${(2 + pulse * 1.4).toFixed(1)}" opacity="${(hi * 0.85).toFixed(2)}"/>`;
      }
      out += `<g opacity="${(0.88 + 0.12 * hi).toFixed(2)}">`;
      out += `<rect x="${bx}" y="${pipeY}" width="${boxW}" height="${boxH}" rx="5" fill="${bg}" stroke="${bd}" stroke-width="1.2" filter="url(#s0-tag-sh)"/>`;
      if (isAct) out += `<rect x="${bx}" y="${pipeY}" width="5" height="${boxH}" rx="2" fill="${PAL.YELLOW}"/>`;
      out += `<text x="${bx + 18}" y="${pipeY + 23}" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${isAct ? PAL.YELLOW : PAL.TEAL}">${st.id}</text>`;
      out += `<text x="${bx + 18}" y="${pipeY + 46}" font-family="${PAL.SANS}" font-size="16" font-weight="700" fill="${fg}">${en ? st.en : st.zh}</text>`;
      out += `<text x="${bx + 18}" y="${pipeY + 63}" font-family="${PAL.MONO}" font-size="9.6" fill="${subFg}">${st.sub}</text>`;
      out += `</g>`;
      if (i < stages.length - 1) {
        const ax1 = bx + boxW + 6, ax2 = bx + boxW + gapX - 8, ay = pipeY + boxH / 2;
        out += `<line x1="${ax1}" y1="${ay}" x2="${ax2}" y2="${ay}" stroke="${i === 1 ? PAL.TEAL : "#94A3B8"}" stroke-width="2.2" marker-end="${i === 1 ? "url(#s0-arr-teal)" : "url(#s0-arr-ink)"}"/>`;
      }
    });

    // Lower Left: Zoomed sparse routed die block showing recoverable whitespace
    const dieX = 76, dieY = 236, dieW = 438, dieH = 264;
    out += `<rect x="${dieX}" y="${dieY}" width="${dieW}" height="${dieH}" rx="6" fill="#F8FAFC" stroke="rgba(20,22,26,0.18)" stroke-width="1.2"/>`;
    out += `<text x="${dieX + 14}" y="${dieY + 22}" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${PAL.MUTED}">${en ? "ROUTED LAYOUT · RECOVERABLE WHITESPACE (15–30%)" : "已布线版图 · 可回收空白（15%–30%）"}</text>`;

    // Cells shift gently inward during yieldCost beat (pure C¹ additive)
    const pack = 0.42 * kYield;
    const blocks = [
      { id: "A", x: 102, y: 278, w: 72, h: 62 },
      { id: "B", x: 238 - 44 * pack, y: 278, w: 68, h: 62 },
      { id: "C", x: 374 - 92 * pack, y: 278, w: 80, h: 78 },
      { id: "D", x: 102, y: 376, w: 96, h: 64 },
      { id: "E", x: 270 - 52 * pack, y: 382, w: 82, h: 58 },
    ];
    // Whitespace hatched regions (fade in on whitespace cue, fade completely before blocks move into them)
    const wsOp = kWs * Math.max(0, 1 - kYield * 2.2);
    if (wsOp > 0.02) {
      out += `<g opacity="${wsOp.toFixed(3)}">`;
      for (const [hx, hy, hw, hh] of [
        [176, 278, 60, 62],
        [308, 278, 64, 62],
        [200, 380, 68, 60],
        [356, 378, 96, 62],
      ]) {
        out += `<rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" fill="url(#s0-hatch)" stroke="${PAL.AMBER}" stroke-width="1" stroke-dasharray="4 3"/>`;
      }
      out += drawCaliperH("s0-", 176, 236, 355, en ? "slack" : "冗余空白", { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER, h: 18, fontSize: 8.8 });
      out += `</g>`;
    }
    blocks.forEach((b) => {
      out += drawSiliconCell({ pfx: "s0-", id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, cmosOpacity: 0.86, badgeSize: 20 });
    });
    // Compact footprint border indicator
    const rightEdge = 454 - 92 * pack;
    out += `<line x1="${rightEdge.toFixed(1)}" y1="268" x2="${rightEdge.toFixed(1)}" y2="462" stroke="${PAL.TEAL}" stroke-width="2" stroke-dasharray="6 4"/>`;
    out += `<text x="${(rightEdge - 8).toFixed(1)}" y="476" text-anchor="end" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="${PAL.TEAL}">${en ? `Active Width: ${(100 - 20 * kYield).toFixed(0)}%` : `有效宽度：${(100 - 20 * kYield).toFixed(0)}%`}</text>`;

    // Lower Right: Wafer die-count comparison circle (shifted slightly up so pill sits cleanly below)
    const wx = 720, wy = 356, wr = 104;
    out += `<rect x="556" y="${dieY}" width="328" height="${dieH}" rx="6" fill="#F8FAFC" stroke="rgba(20,22,26,0.18)" stroke-width="1.2"/>`;
    out += `<text x="572" y="${dieY + 22}" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${PAL.MUTED}">${en ? "WAFER DIE PAYOFF" : "晶圆裸片产出"}</text>`;
    out += `<circle cx="${wx}" cy="${wy}" r="${wr}" fill="#EEF2F6" stroke="#64748B" stroke-width="2"/>`;
    out += `<circle cx="${wx}" cy="${wy}" r="${wr - 5}" fill="none" stroke="rgba(100,116,139,0.3)" stroke-width="1"/>`;
    // Die flat notch at bottom
    out += `<rect x="${wx - 22}" y="${wy + wr - 5}" width="44" height="9" fill="#F8FAFC"/>`;
    out += `<line x1="${wx - 22}" y1="${wy + wr - 2}" x2="${wx + 22}" y2="${wy + wr - 2}" stroke="#64748B" stroke-width="2"/>`;

    // Wafer die rectangles (shrink slightly as kYield climbs, revealing bonus rim dies)
    const stepX = 33 - 6.5 * kYield;
    const stepY = 27 - 4 * kYield;
    let dieCount = 0;
    for (let gx = -3; gx <= 3; gx++) {
      for (let gy = -3; gy <= 3; gy++) {
        const dx = wx + gx * stepX - (stepX - 4) / 2;
        const dy = wy + gy * stepY - (stepY - 4) / 2;
        const corners = [
          [dx, dy], [dx + stepX - 4, dy],
          [dx, dy + stepY - 4], [dx + stepX - 4, dy + stepY - 4],
        ];
        const inside = corners.every(([cx, cy]) => Math.hypot(cx - wx, cy - wy) <= wr - 8);
        if (inside) {
          dieCount++;
          const isBonus = kYield > 0.35 && Math.hypot(gx * stepX, gy * stepY) > 66;
          out += `<rect x="${dx.toFixed(1)}" y="${dy.toFixed(1)}" width="${(stepX - 4).toFixed(1)}" height="${(stepY - 4).toFixed(1)}" rx="1.5" fill="${isBonus ? "#FEF08A" : "#C9E5DB"}" stroke="${isBonus ? PAL.AMBER : PAL.TEAL}" stroke-width="1"/>`;
        }
      }
    }
    out += `<rect x="656" y="465" width="128" height="24" rx="4" fill="${PAL.INK}"/>`;
    out += `<text x="720" y="481" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.YELLOW}">${dieCount} DIES / WAFER</text>`;
    out += `</g>`;

    out += floatPill(480, 90, en ? "Compaction shrinks routed layouts without re-running synthesis" : "无需重跑综合，直接压紧已布线版图", { tone: "dark", op: winFade(time, tPipe, tWs) });
    out += floatPill(480, 90, en ? "15%–30% recoverable whitespace remains after routing" : "布线完成后仍残留 15%–30% 可回收空白", { tone: "amber", op: winFade(time, tWs, tYield) });
    out += floatPill(480, 90, en ? "Smaller die ⇒ more dies/wafer, lower cost, higher yield" : "裸片更小 ⇒ 晶圆切片更多、成本更低、良率更高", { tone: "good", op: winFade(time, tYield, Infinity) });
    return out;
  }

  // ==================== SCENE 2: GOAL & TWO INVARIANTS ====================
  if (v === "problem") {
    const tShrink = cueTime(scene, "shrinkDemo", t0 + 0.9);
    const tInv = cueTime(scene, "invariants", t0 + dur * 0.36);
    const tWire = cueTime(scene, "wireTension", t0 + dur * 0.68);

    const kS = smooth(phaseAt(time, tShrink, tShrink + 1.8));
    const kInv = smooth(phaseAt(time, tInv, tInv + 0.7));
    const kW = smooth(phaseAt(time, tWire, tWire + 0.8));

    const PAD_L = 88, PAD_T = 116, PLOT_W = 796, PLOT_H = 382;
    const sx = (x) => PAD_L + (x / 24) * PLOT_W;
    const sy = (y) => PAD_T + PLOT_H - (y / 10) * PLOT_H;

    // Strictly C¹ additive packing: B: 8→5, C: 16→10
    const bx = 8 - 3 * kS;
    const cx = 16 - 6 * kS;
    const cellW = cx + 4;
    const cellArea = cellW * 5;

    let out = drawChrome({
      title: en ? "00 · GOAL & TWO INVARIANTS" : "00 · 核心目标与两条硬底线",
      hud: kW > 0.3 ? (en ? "CELL 70 vs WIRE 96" : "仅单元 70 vs 含线 96") : `W_cell = ${cellW.toFixed(1)}`,
      hudTone: kW > 0.3 ? "yellow" : "good",
    });

    out += `<g clip-path="url(#s0-plot-clip)">`;
    for (let x = 0; x <= 24; x += 2) {
      const px = sx(x);
      out += `<line x1="${px.toFixed(1)}" y1="${PAD_T}" x2="${px.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${x % 4 === 0 ? PAL.GRID : PAL.GRID_SOFT}" stroke-width="1"/>`;
      if (x % 4 === 0) out += `<text x="${px.toFixed(1)}" y="${PAD_T + PLOT_H + 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="600" fill="${PAL.MUTED}">${x}</text>`;
    }
    for (let y = 0; y <= 10; y += 2) {
      const py = sy(y);
      out += `<line x1="${PAD_L}" y1="${py.toFixed(1)}" x2="${PAD_L + PLOT_W}" y2="${py.toFixed(1)}" stroke="${PAL.GRID}" stroke-width="1"/>`;
      out += `<text x="${PAD_L - 10}" y="${(py + 3.6).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="10.2" font-weight="600" fill="${PAL.MUTED}">${y}</text>`;
    }

    // Ghost initial positions
    out += `<rect x="${sx(8)}" y="${sy(5)}" width="${sx(12) - sx(8)}" height="${sy(2) - sy(5)}" fill="none" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 3"/>`;
    out += `<rect x="${sx(16)}" y="${sy(6)}" width="${sx(20) - sx(16)}" height="${sy(1) - sy(6)}" fill="none" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 3"/>`;

    // Wire overhang zone (+2)
    if (kW > 0.02) {
      const p = pulseVal(time, 4.0);
      out += `<g opacity="${kW.toFixed(3)}">`;
      out += `<rect x="${sx(14)}" y="${sy(7)}" width="${sx(16) - sx(14)}" height="${sy(1) - sy(7)}" fill="rgba(242,226,5,${(0.18 + p * 0.14).toFixed(2)})" stroke="${PAL.AMBER}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
      out += drawCaliperH("s0-", sx(14), sx(16), sy(3.6), en ? "+2 overhang" : "+2 悬空", { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER, h: 20, fontSize: 9.2 });
      out += `</g>`;
    }

    // Cells
    out += drawSiliconCell({ pfx: "s0-", id: "A", x: sx(0), y: sy(5), w: sx(4) - sx(0), h: sy(2) - sy(5), coord: "(0,2)→(4,5)", coordFs: 8.2, badgeSize: 24 });
    out += drawSiliconCell({ pfx: "s0-", id: "B", x: sx(bx), y: sy(5), w: sx(4) - sx(0), h: sy(2) - sy(5), lifted: kS > 0.02 && kS < 0.98, coord: `(${bx.toFixed(0)},2)→(${(bx + 4).toFixed(0)},5)`, coordFs: 8.2, badgeSize: 24 });
    out += drawSiliconCell({ pfx: "s0-", id: "C", x: sx(cx), y: sy(6), w: sx(4) - sx(0), h: sy(1) - sy(6), lifted: kS > 0.02 && kS < 0.98, coord: `(${cx.toFixed(0)},1)→(${(cx + 4).toFixed(0)},6)`, coordFs: 8.2, badgeSize: 24 });

    out += drawCaliperH("s0-", sx(4), sx(bx), sy(5.65), `g = ${(bx - 4).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s0-", sx(bx + 4), sx(cx), sy(5.65), `g = ${(cx - bx - 4).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s0-", sx(0), sx(cellW), sy(0.45), `W_cell=${cellW.toFixed(1)} (${cellArea.toFixed(0)})`, { bg: PAL.TEAL, fg: "#FFFFFF", border: PAL.TEAL, h: 19, fontSize: 8.8 });
    out += drawM1Wire("s0-", sx(4), sx(16), sy(7), "M1 · W (fixed 4→16)");

    // Invariant check badges
    if (kInv > 0.02) {
      out += `<g opacity="${kInv.toFixed(3)}">`;
      const chips = [
        { x: sx(18.6), y: sy(8.3), t: en ? "✓ Netlist Intact" : "✓ 连接关系不变" },
        { x: sx(18.6), y: sy(7.1), t: en ? "✓ DRC Violations = 0" : "✓ 间距违例 = 0" },
      ];
      chips.forEach((ch) => {
        const cw = 156;
        out += `<rect x="${ch.x - cw / 2}" y="${ch.y - 14}" width="${cw}" height="28" rx="4" fill="#EEF7F3" stroke="${PAL.TEAL}" stroke-width="1.3" filter="url(#s0-tag-sh)"/>`;
        out += `<text x="${ch.x}" y="${ch.y + 4}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.4" font-weight="700" fill="${PAL.TEAL_DEEP}">${ch.t}</text>`;
      });
      out += `</g>`;
    }
    out += `</g>`;

    out += floatPill(480, 90, en ? "Packing cells shrinks width: 20 → 14 (−30%)" : "向边界收紧：总宽度 20 → 14（缩减 30%）", { tone: "good", op: winFade(time, tShrink, tInv) });
    out += floatPill(480, 90, en ? "Hard invariants: intact netlist · zero DRC spacing violations" : "两条底线：连接关系不变 · 设计规则违例 = 0", { tone: "dark", op: winFade(time, tInv, tWire) });
    out += floatPill(480, 90, en ? "Fixed wire W overhangs +2  ⇒  Cell-only 70 vs Wire-inclusive 96" : "固定导线悬空 +2 ⇒ 仅单元面积 70 vs 含线面积 96", { tone: "amber", op: winFade(time, tWire, Infinity) });
    return out;
  }

  // ==================== SCENE 3: THREE ALGORITHMIC PILLARS ====================
  if (v === "pillars") {
    const tP1 = cueTime(scene, "pillar1", t0 + 0.8);
    const tP2 = cueTime(scene, "pillar2", t0 + dur * 0.34);
    const tP3 = cueTime(scene, "pillar3", t0 + dur * 0.68);

    const k1 = smooth(phaseAt(time, tP1, tP1 + 0.7));
    const k2 = smooth(phaseAt(time, tP2, tP2 + 0.7));
    const k3 = smooth(phaseAt(time, tP3, tP3 + 0.7));

    const act1 = winFade(time, tP1, tP2, 0.4);
    const act2 = winFade(time, tP2, tP3, 0.4);
    const act3 = winFade(time, tP3, Infinity, 0.4);

    let out = drawChrome({
      title: en ? "00 · THREE ALGORITHMIC PILLARS (01–09)" : "00 · 三层核心算法阶梯（01–09）",
      hud: act3 > 0.4 ? "PHASE 03 · 07–09" : (act2 > 0.4 ? "PHASE 02 · 04–06" : "PHASE 01 · 01–03"),
      hudTone: "yellow",
    });

    out += `<g clip-path="url(#s0-plot-clip)">`;
    out += drawSubtleBgGrid();

    const rows = [
      {
        num: "PHASE 01 · 01–03",
        title: en ? "Geometry, Constraint Graphs & Longest Path" : "几何建模、约束图与最长路径",
        desc: en ? "01 Leaf Spacing · 02 Dual-Node DAG · 03 ALAP Slack & Positive Cycles" : "01 叶单元与投影间距 · 02 双节点约束图 · 03 最长路松弛与正权环",
        y: 118, k: Math.max(0.28, k1), act: act1, col: PAL.TEAL, bg: "#EEF7F3",
        diag: (dx, dy) =>
          `<line x1="${dx + 22}" y1="${dy + 54}" x2="${dx + 86}" y2="${dy + 30}" stroke="${PAL.TEAL}" stroke-width="2"/>` +
          `<line x1="${dx + 22}" y1="${dy + 54}" x2="${dx + 86}" y2="${dy + 78}" stroke="${PAL.COBALT}" stroke-width="2"/>` +
          `<line x1="${dx + 86}" y1="${dy + 30}" x2="${dx + 152}" y2="${dy + 54}" stroke="${PAL.TEAL}" stroke-width="2.4"/>` +
          `<line x1="${dx + 86}" y1="${dy + 78}" x2="${dx + 152}" y2="${dy + 54}" stroke="${PAL.CRIMSON}" stroke-width="1.6" stroke-dasharray="3 2"/>` +
          drawGraphNode("s0-", dx + 22, dy + 54, "s", { kind: "A", r: 14 }) +
          drawGraphNode("s0-", dx + 86, dy + 30, "A", { kind: "A", r: 13 }) +
          drawGraphNode("s0-", dx + 86, dy + 78, "B", { kind: "B", r: 13 }) +
          drawGraphNode("s0-", dx + 152, dy + 54, "D", { kind: "C", r: 14 }),
      },
      {
        num: "PHASE 02 · 04–06",
        title: en ? "1D Fixed Point, 2D Order & Wire Jogs" : "一维不动点、二维顺序敏感与导线弯折",
        desc: en ? "04 1D Sweep & Pin Locks · 05 X→Y vs Y→X · 06 Orthogonal Jog Repair" : "04 单趟压缩与不动点 · 05 X→Y 对比 Y→X · 06 正交绕障弯折",
        y: 256, k: Math.max(0.28, k2), act: act2, col: PAL.COBALT, bg: "#EDF4FB",
        diag: (dx, dy) =>
          `<rect x="${dx + 16}" y="${dy + 26}" width="38" height="28" rx="2" fill="#C9E5DB" stroke="${PAL.TEAL}" stroke-width="1.4"/>` +
          `<rect x="${dx + 68}" y="${dy + 52}" width="38" height="30" rx="2" fill="#C8DCF2" stroke="${PAL.COBALT}" stroke-width="1.4"/>` +
          `<polyline points="${dx + 12},${dy + 68} ${dx + 58},${dy + 68} ${dx + 58},${dy + 34} ${dx + 124},${dy + 34} ${dx + 124},${dy + 68} ${dx + 164},${dy + 68}" fill="none" stroke="${PAL.INK}" stroke-width="3" stroke-linejoin="round"/>` +
          `<circle cx="${dx + 124}" cy="${dy + 34}" r="3.5" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.2"/>` +
          `<text x="${dx + 88}" y="${dy + 22}" text-anchor="middle" font-family="${PAL.MONO}" font-size="8.6" font-weight="700" fill="${PAL.COBALT}">add_jog · +2·Δy</text>`,
      },
      {
        num: "PHASE 03 · 07–09",
        title: en ? "Channel Shear, Live Pruning & Signoff" : "局部通道剪切、活图裁剪与多目标签核",
        desc: en ? "07 Window Shear · 08 Transitive Pruning · 09 Width / Area / WL Trade-off" : "07 开区间通道剪切 · 08 传递冗余边裁剪 · 09 面积与线长权衡",
        y: 394, k: Math.max(0.28, k3), act: act3, col: PAL.AMBER, bg: "#FFF7ED",
        diag: (dx, dy) =>
          `<line x1="${dx + 22}" y1="${dy + 84}" x2="${dx + 160}" y2="${dy + 84}" stroke="#94A3B8" stroke-width="1.2"/>` +
          `<line x1="${dx + 22}" y1="${dy + 22}" x2="${dx + 22}" y2="${dy + 84}" stroke="#94A3B8" stroke-width="1.2"/>` +
          `<path d="M ${dx + 34} ${dy + 32} Q ${dx + 74} ${dy + 68} ${dx + 150} ${dy + 76}" fill="none" stroke="${PAL.AMBER}" stroke-width="2.2" stroke-dasharray="4 3"/>` +
          `<circle cx="${dx + 46}" cy="${dy + 42}" r="4.5" fill="${PAL.TEAL}"/>` +
          `<circle cx="${dx + 82}" cy="${dy + 61}" r="5.5" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.4"/>` +
          `<circle cx="${dx + 128}" cy="${dy + 72}" r="4.5" fill="${PAL.COBALT}"/>` +
          `<text x="${dx + 94}" y="${dy + 22}" text-anchor="middle" font-family="${PAL.MONO}" font-size="8.6" font-weight="700" fill="${PAL.AMBER}">AREA vs WL</text>`,
      },
    ];

    rows.forEach((r) => {
      const shiftX = (1 - r.k) * 18;
      const border = r.act > 0.2 ? r.col : "rgba(20,22,26,0.12)";
      const bw = r.act > 0.2 ? 2.2 : 1.1;
      out += `<g opacity="${r.k.toFixed(3)}" transform="translate(${shiftX.toFixed(1)},0)">`;
      out += `<rect x="66" y="${r.y}" width="828" height="108" rx="6" fill="#FFFFFF" stroke="${border}" stroke-width="${bw}" filter="url(#s0-tag-sh)"/>`;
      out += `<rect x="66" y="${r.y}" width="7" height="108" rx="2" fill="${r.col}"/>`;
      out += `<text x="94" y="${r.y + 30}" font-family="${PAL.MONO}" font-size="10.4" font-weight="700" fill="${r.col}">${r.num}</text>`;
      out += `<text x="94" y="${r.y + 59}" font-family="${PAL.SANS}" font-size="20" font-weight="700" fill="${PAL.INK}">${r.title}</text>`;
      out += `<text x="94" y="${r.y + 84}" font-family="${PAL.MONO}" font-size="11" fill="${PAL.MUTED}">${r.desc}</text>`;
      out += `<rect x="692" y="${r.y + 6}" width="194" height="96" rx="4" fill="${r.bg}" stroke="rgba(20,22,26,0.06)" stroke-width="1"/>`;
      out += r.diag(700, r.y + 4);
      out += `</g>`;
    });
    out += `</g>`;

    out += floatPill(480, 90, en ? "Each pillar builds directly on the verified math of the previous one" : "三层阶梯逐级递进，后一层直接建立在前一层的严格模型之上", { tone: "dark", op: winFade(time, tP1, Infinity) });
    return out;
  }

  // ==================== SCENE 4: ROADMAP & HANDOFF ====================
  const tMap = cueTime(scene, "mapFlow", t0 + 0.6);
  const tHand = cueTime(scene, "handoff", t0 + dur * 0.56);

  const kMap = smooth(phaseAt(time, tMap, tMap + 1.0));
  const kHand = smooth(phaseAt(time, tHand, tHand + 0.9));
  const pulse = pulseVal(time, 3.8);

  let out = drawChrome({
    title: en ? "00 · STUDY FLOW & ENTERING LESSON 01" : "00 · 学习结构与进入第 01 课",
    hud: kHand > 0.35 ? (en ? "NEXT → LESSON 01" : "下一站 → 第 01 课") : "01 → 09",
    hudTone: kHand > 0.35 ? "good" : "yellow",
  });

  out += `<g clip-path="url(#s0-plot-clip)">`;
  out += drawSubtleBgGrid();

  // Top triad: Watch -> Lab -> Quiz
  const triad = [
    { step: "01", zh: "互动讲解", en: "Watch", note: en ? "Smooth vector stage · ZH/EN CC" : "连续矢量舞台 · 双语独立字幕", col: PAL.INK },
    { step: "02", zh: "迁移实验", en: "Lab", note: en ? "New layout · Real DRC checks" : "独立新算例 · 实时规则校验", col: PAL.TEAL },
    { step: "03", zh: "随堂自测", en: "Quiz", note: en ? "Derivations · Direct cue review" : "公式与边界题 · 一键回看锚点", col: PAL.COBALT },
  ];
  triad.forEach((tr, i) => {
    const tx = 86 + i * 284, ty = 132;
    out += `<g opacity="${(0.6 + 0.4 * kMap).toFixed(2)}">`;
    out += `<rect x="${tx}" y="${ty}" width="220" height="92" rx="6" fill="#FFFFFF" stroke="rgba(20,22,26,0.16)" stroke-width="1.2" filter="url(#s0-tag-sh)"/>`;
    out += `<rect x="${tx}" y="${ty}" width="220" height="5" rx="2" fill="${tr.col}"/>`;
    out += `<text x="${tx + 18}" y="${ty + 30}" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${tr.col}">STEP ${tr.step}</text>`;
    out += `<text x="${tx + 18}" y="${ty + 56}" font-family="${PAL.SANS}" font-size="19" font-weight="700" fill="${PAL.INK}">${en ? tr.en : tr.zh}</text>`;
    out += `<text x="${tx + 18}" y="${ty + 77}" font-family="${PAL.MONO}" font-size="9.6" fill="${PAL.MUTED}">${tr.note}</text>`;
    out += `</g>`;
    if (i < 2) {
      out += `<line x1="${tx + 228}" y1="${ty + 46}" x2="${tx + 276}" y2="${ty + 46}" stroke="#94A3B8" stroke-width="2" marker-end="url(#s0-arr-ink)"/>`;
    }
  });

  // Bottom: 9-lesson connected roadmap line
  const ry = 358;
  const rxStart = 88, rxStep = 98;
  out += `<line x1="${rxStart}" y1="${ry}" x2="${rxStart + 8 * rxStep}" y2="${ry}" stroke="rgba(20,22,26,0.14)" stroke-width="4" stroke-linecap="round"/>`;
  out += `<line x1="${rxStart}" y1="${ry}" x2="${(rxStart + 8 * rxStep * kMap).toFixed(1)}" y2="${ry}" stroke="${PAL.TEAL}" stroke-width="4" stroke-linecap="round"/>`;

  const labels = [
    ["01", en ? "Spacing" : "叶单元"],
    ["02", en ? "DAG" : "约束图"],
    ["03", en ? "Longest" : "最长路"],
    ["04", en ? "1D Sweep" : "一维压缩"],
    ["05", en ? "2D Order" : "二维顺序"],
    ["06", en ? "Wire Jog" : "导线弯折"],
    ["07", en ? "Shear" : "通道剪切"],
    ["08", en ? "Pruning" : "活图裁剪"],
    ["09", en ? "Signoff" : "多目标"],
  ];
  labels.forEach(([num, lbl], i) => {
    const cx = rxStart + i * rxStep;
    const phaseCol = i < 3 ? PAL.TEAL : (i < 6 ? PAL.COBALT : PAL.AMBER);
    const isNext = i === 0 && kHand > 0.1;
    if (isNext) {
      out += `<circle cx="${cx}" cy="${ry}" r="${(28 + pulse * 8).toFixed(1)}" fill="none" stroke="${PAL.YELLOW}" stroke-width="3" opacity="${(kHand * 0.85).toFixed(2)}"/>`;
    }
    out += `<circle cx="${cx}" cy="${ry}" r="${isNext ? 23 : 19}" fill="${isNext ? PAL.INK : "#FFFFFF"}" stroke="${isNext ? PAL.YELLOW : phaseCol}" stroke-width="${isNext ? 3 : 2.2}" filter="url(#s0-tag-sh)"/>`;
    out += `<text x="${cx}" y="${ry + 4.5}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.5" font-weight="800" fill="${isNext ? PAL.YELLOW : phaseCol}">${num}</text>`;
    out += `<text x="${cx}" y="${ry + 42}" text-anchor="middle" font-family="${PAL.SANS}" font-size="11.5" font-weight="${isNext ? "700" : "600"}" fill="${isNext ? PAL.INK : PAL.MUTED}">${lbl}</text>`;
  });

  // Phase bracket captions
  for (const [x1, x2, col, txt] of [
    [rxStart - 22, rxStart + 2 * rxStep + 22, PAL.TEAL, en ? "Phase 01 · Foundations" : "阶段一 · 几何与建图"],
    [rxStart + 3 * rxStep - 22, rxStart + 5 * rxStep + 22, PAL.COBALT, en ? "Phase 02 · Compaction" : "阶段二 · 核心压缩与布线"],
    [rxStart + 6 * rxStep - 22, rxStart + 8 * rxStep + 22, PAL.AMBER, en ? "Phase 03 · Signoff" : "阶段三 · 剪切、活图与签核"],
  ]) {
    out += `<line x1="${x1}" y1="422" x2="${x2}" y2="422" stroke="${col}" stroke-width="2" stroke-opacity="0.5"/>`;
    out += `<text x="${(x1 + x2) / 2}" y="442" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.8" font-weight="700" fill="${col}">${txt}</text>`;
  }

  out += `</g>`;

  out += floatPill(480, 90, en ? "Calm linear flow — Watch, Lab, Quiz — with bilingual CC" : "平稳线性结构：讲解 → 实验 → 自测，支持双语独立字幕", { tone: "dark", op: winFade(time, tMap, tHand) });
  out += floatPill(480, 90, en ? "Ready! Continue to Lesson 01: Leaf Cells & Spacing Rules →" : "准备就绪：点击下方或顶部进入第 01 课《叶单元与间距规则》→", { tone: "good", op: winFade(time, tHand, Infinity) });
  return out;
}
