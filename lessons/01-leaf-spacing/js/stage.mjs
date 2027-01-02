// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 01 (v11).
// Key motion guarantees:
//   - Additive smooth interpolation (x = x0 + dx1*k1 + dx2*k2 + ...): ZERO if/else teleports!
//   - Smooth crossfading floating pills (fadeIn * (1 - fadeOut)): ZERO sudden pops!
//   - Local magnified detail insets with dashed leader lines replace jarring global scale() zooms!
//   - Pure function of continuous clock `time`, zero internal timers, zero blank frame 0.

import { phaseAt, smooth } from "./motion-kit.mjs";
import { TINY } from "./model.mjs?v=8";
import {
  PAL, siliconDefs, drawSiliconCell, drawM1Wire,
  drawCaliperH, drawCaliperV, drawGraphNode, textW,
} from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = VIEW_X + 64, PAD_T = VIEW_Y + 46, PLOT_W = VIEW_W - 116, PLOT_H = VIEW_H - 94;
const MAX_X = 24, MAX_Y = 10;

const sx = (x) => PAD_L + (x / MAX_X) * PLOT_W;
const sy = (y) => PAD_T + PLOT_H - (y / MAX_Y) * PLOT_H;
const mix = (a, b, k) => a + (b - a) * k;

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}

function pulseVal(t, freq = 3.2) {
  return 0.5 + 0.5 * Math.sin(t * freq);
}

// Smooth window envelope: fades in at [tIn, tIn+d], fades out at [tOut, tOut+d]
function winFade(t, tIn, tOut = Infinity, d = 0.5) {
  const fi = smooth(phaseAt(t, tIn, tIn + d));
  const fo = Number.isFinite(tOut) ? smooth(phaseAt(t, tOut, tOut + d)) : 0;
  return fi * (1 - fo);
}

function cellBlock(id, r, opts = {}) {
  const x = sx(r[0]), y = sy(r[3]);
  const w = sx(r[2]) - x, h = sy(r[1]) - y;
  return drawSiliconCell({
    pfx: "s1-", id, x, y, w, h,
    viol: !!opts.viol,
    lifted: !!opts.lifted,
    coord: opts.showCoords ? `(${r[0].toFixed(0)},${r[1].toFixed(0)})→(${r[2].toFixed(0)},${r[3].toFixed(0)})` : "",
    coordFs: 8.2,
    coordPadR: opts.coordPadR || 6,
    cmosOpacity: opts.cmosOpacity ?? 0.9,
    badgeSize: 24,
  });
}

// Cross-fading adaptive floating formula/callout pill (zero empty side box)
function floatPill(x, y, text, { tone = "dark", op = 1, fs = 11.2 } = {}) {
  if (op <= 0.02 || !text) return "";
  const w = Math.max(96, Math.ceil(textW(text, fs * 0.62)) + 26);
  const h = 28;
  const rx = x - w / 2;
  const bg = tone === "bad" ? PAL.CRIMSON
    : tone === "good" ? PAL.TEAL
    : tone === "amber" ? "#FFF7ED"
    : tone === "light" ? "rgba(255,255,255,0.95)"
    : "rgba(20,22,26,0.93)";
  const fg = tone === "amber" ? PAL.AMBER
    : tone === "light" ? PAL.INK
    : tone === "dark" ? PAL.YELLOW
    : "#FFFFFF";
  const bd = tone === "amber" ? "rgba(180,83,9,0.38)"
    : tone === "light" ? "rgba(20,22,26,0.16)"
    : bg;
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s1-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text>` +
    `</g>`;
}

function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s1-");
  s += `<defs><clipPath id="s1-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s1-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26);
    const hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : (hudTone === "yellow" ? PAL.INK : "#FFFFFF");
    const fg = hudTone === "bad" ? "#FFFFFF" : (hudTone === "yellow" ? PAL.YELLOW : (hudTone === "good" ? PAL.TEAL : PAL.INK));
    const bd = hudTone === "bad" ? PAL.CRIMSON : (hudTone === "yellow" ? PAL.INK : (hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)"));
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s1-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}

function drawPlotGrid() {
  let s = "";
  for (let x = 0; x <= MAX_X; x += 2) {
    const px = sx(x);
    const maj = x % 4 === 0;
    s += `<line x1="${px.toFixed(1)}" y1="${PAD_T}" x2="${px.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${maj ? PAL.GRID : PAL.GRID_SOFT}" stroke-width="1"/>`;
    if (maj) s += `<text x="${px.toFixed(1)}" y="${PAD_T + PLOT_H + 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="600" fill="${PAL.MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= MAX_Y; y += 2) {
    const py = sy(y);
    s += `<line x1="${PAD_L}" y1="${py.toFixed(1)}" x2="${PAD_L + PLOT_W}" y2="${py.toFixed(1)}" stroke="${PAL.GRID}" stroke-width="1"/>`;
    s += `<text x="${PAD_L - 10}" y="${(py + 3.6).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="10.2" font-weight="600" fill="${PAL.MUTED}">${y}</text>`;
  }
  s += `<line x1="${PAD_L}" y1="${PAD_T + PLOT_H}" x2="${PAD_L + PLOT_W}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
  s += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
  return s;
}

// Gentle wafer die framing settle (only used softly in Scene 1 intro, never jarring)
function gentleCenterScale(zoom) {
  if (Math.abs(zoom - 1) < 0.002) return "";
  const vcx = VIEW_X + VIEW_W / 2;
  const vcy = VIEW_Y + VIEW_H / 2;
  return `translate(${(vcx - vcx * zoom).toFixed(1)},${(vcy - vcy * zoom).toFixed(1)}) scale(${zoom.toFixed(3)})`;
}

// Crisp local magnified detail inset (replaces jarring global scale() zooms!)
function drawDetailInset({ x, y, w, h, title, srcX, srcY, borderCol, op, content }) {
  if (op <= 0.02) return "";
  return `<g opacity="${op.toFixed(3)}" pointer-events="none">` +
    // Dashed leader line from source seam to inset
    `<line x1="${srcX.toFixed(1)}" y1="${srcY.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + h * 0.45).toFixed(1)}" stroke="${borderCol}" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.72"/>` +
    `<circle cx="${srcX.toFixed(1)}" cy="${srcY.toFixed(1)}" r="15" fill="none" stroke="${borderCol}" stroke-width="1.5" stroke-dasharray="3 2" opacity="0.8"/>` +
    // Elevated frosted white inset frame
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="rgba(255,255,255,0.97)" stroke="${borderCol}" stroke-width="1.8" filter="url(#s1-drag-sh)"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="24" rx="5" fill="${borderCol}"/>` +
    `<rect x="${x}" y="${y + 18}" width="${w}" height="6" fill="${borderCol}"/>` +
    `<text x="${x + 10}" y="${y + 16}" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="#FFFFFF">${title}</text>` +
    content +
    `</g>`;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0;
  const dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  // ==================== SCENE 1: PROBLEM HOOK & RECTANGLES ====================
  if (v === "whitespace") {
    const tZoom = cueTime(scene, "dieZoom", t0 + 0.5);
    const tNaive = cueTime(scene, "naiveFail", t0 + dur * 0.22);
    const tCells = cueTime(scene, "showCells", t0 + dur * 0.42);
    const tGaps = cueTime(scene, "showGaps", t0 + dur * 0.55);
    const tTup = cueTime(scene, "showTuple", t0 + dur * 0.68);
    const tAnc = cueTime(scene, "anchorSlide", t0 + dur * 0.84);

    // Subtle, calm opening wafer settle (0.86 -> 1.0, finishes smoothly before naiveFail)
    const kSettle = smooth(phaseAt(time, t0 + 0.05, Math.min(tNaive - 0.5, tZoom + 2.4)));
    const camZoom = mix(0.86, 1.0, kSettle);
    const camCtxOp = Math.max(0, 1 - kSettle * 1.1);

    // C¹ additive push & return
    const kPush = smooth(phaseAt(time, tNaive, tNaive + 1.2));
    const kRet = smooth(phaseAt(time, tCells, tCells + 1.1));
    const naiveAmt = kPush * (1 - kRet);
    const bx = 8 - 5.2 * naiveAmt;
    const cx = 16 - 5.4 * naiveAmt;
    const isCrash = naiveAmt > 0.35;

    const kG = smooth(phaseAt(time, tGaps, tGaps + 0.85));
    const kT = smooth(phaseAt(time, tTup, tTup + 0.85));
    const kA = smooth(phaseAt(time, tAnc, tAnc + 0.85));
    const anchorBob = kA > 0.02 ? Math.sin((time - tAnc) * 2.6) * 7 * kA : 0;

    let out = drawChrome({
      title: en ? "01 · PROBLEM HOOK & LEAF RECTANGLES" : "01 · 面积成本与版图矩形",
      hud: isCrash ? (en ? "UNCONSTRAINED PUSH → VIOLATION" : "无约束左移 → 重叠违例") : "W = 20 · chip 24×10",
      hudTone: isCrash ? "bad" : "yellow",
    });

    out += `<g clip-path="url(#s1-plot-clip)">`;
    out += `<g transform="${gentleCenterScale(camZoom)}">`;
    if (camCtxOp > 0.02) {
      out += `<g opacity="${camCtxOp.toFixed(3)}">`;
      for (const [rx, ry, rw, rh] of [[-120, 120, 115, 110], [-120, 275, 115, 140], [965, 110, 120, 130], [965, 290, 120, 120], [100, -40, 280, 68], [460, -40, 320, 68], [140, 580, 320, 68], [540, 580, 240, 68]]) {
        out += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="4" fill="#EEF1F5" stroke="rgba(20,24,31,0.12)" stroke-width="1" stroke-dasharray="4 3"/>`;
      }
      out += `<text x="480" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="600" fill="${PAL.MUTED}">FULL CHIP DIE · MACRO ARRAY</text>`;
      out += `</g>`;
    }
    out += drawPlotGrid();

    const gapOp = kG * (1 - naiveAmt);
    if (gapOp > 0.02) {
      out += `<g opacity="${gapOp.toFixed(3)}">`;
      for (const [x0, x1] of [[4, 8], [12, 16]]) {
        out += `<rect x="${sx(x0)}" y="${sy(5)}" width="${sx(x1) - sx(x0)}" height="${sy(2) - sy(5)}" fill="url(#s1-hatch)" stroke="rgba(20,24,31,0.22)" stroke-width="1" stroke-dasharray="3 3"/>`;
        out += drawCaliperH("s1-", sx(x0), sx(x1), sy(5.7), "gap = 4", { bg: PAL.INK, fg: PAL.YELLOW });
      }
      out += drawCaliperH("s1-", sx(0), sx(20), sy(0.45), "W = 20", { bg: "#FFFFFF", fg: PAL.INK, border: "rgba(20,24,31,0.22)" });
      out += `</g>`;
    }

    if (naiveAmt > 0.04) {
      const p = pulseVal(time, 5.5);
      const ov1W = Math.max(0, sx(4) - sx(bx));
      const ov2W = Math.max(0, sx(bx + 4) - sx(cx));
      if (ov1W > 1) out += `<rect x="${sx(bx)}" y="${sy(5)}" width="${ov1W}" height="${sy(2) - sy(5)}" fill="url(#s1-viol)" stroke="${PAL.CRIMSON}" stroke-width="1.8" opacity="${naiveAmt.toFixed(3)}"/>`;
      if (ov2W > 1) out += `<rect x="${sx(cx)}" y="${sy(5)}" width="${ov2W}" height="${sy(2) - sy(5)}" fill="url(#s1-viol)" stroke="${PAL.CRIMSON}" stroke-width="1.8" opacity="${naiveAmt.toFixed(3)}"/>`;
      if (isCrash) out += `<circle cx="${sx(4)}" cy="${sy(3.5)}" r="${(14 + p * 14).toFixed(1)}" fill="none" stroke="${PAL.CRIMSON}" stroke-width="1.8" opacity="${(naiveAmt * (0.85 - p * 0.45)).toFixed(3)}"/>`;
    }

    const showC = time >= tCells;
    out += cellBlock("A", TINY.cells.A, { showCoords: showC, viol: isCrash });
    out += cellBlock("B", [bx, 2, bx + 4, 5], { showCoords: showC, viol: isCrash, lifted: naiveAmt > 0.05 });
    out += cellBlock("C", [cx, 1, cx + 4, 6], { showCoords: showC, viol: isCrash, lifted: naiveAmt > 0.05 });
    out += drawM1Wire("s1-", sx(4), sx(16), sy(7), "M1 · W (4,7)→(16,7)");

    if (kT > 0.02) {
      out += `<g opacity="${kT.toFixed(3)}">`;
      for (const [ax, ay] of [[0, 2], [8, 2], [16, 1]]) out += `<circle cx="${sx(ax)}" cy="${sy(ay)}" r="5" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.5"/>`;
      for (const [ax, ay] of [[4, 5], [12, 5], [20, 6]]) out += `<circle cx="${sx(ax)}" cy="${sy(ay)}" r="4" fill="#FFFFFF" stroke="${PAL.INK}" stroke-width="1.4"/>`;
      out += `</g>`;
    }
    if (kA > 0.02) {
      const ay = sy(2);
      out += `<g opacity="${kA.toFixed(3)}">`;
      out += `<line x1="${sx(8) + anchorBob}" y1="${ay}" x2="${sx(6.2) + anchorBob}" y2="${ay}" stroke="${PAL.TEAL}" stroke-width="2.8" marker-end="url(#s1-arr-teal)"/>`;
      out += `<text x="${sx(8)}" y="${ay + 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${PAL.TEAL}">Δx anchor</text>`;
      out += `</g>`;
    }
    out += `</g></g>`;

    // Crossfading contextual pills (no snapping!)
    out += floatPill(480, 90, en ? "Unconstrained shift ⇒ overlap + wire overhang" : "无约束左移 ⇒ 相邻重叠 + 导线向右悬空", { tone: "bad", op: winFade(time, tNaive, tCells, 0.45) });
    out += floatPill(480, 90, en ? "Invariants: intact netlist · DRC violations = 0" : "两条底线：连接关系不变 · 设计规则违例 = 0", { tone: "good", op: winFade(time, tCells, tTup, 0.45) });
    out += floatPill(480, 90, "(x0, y0, x1, y1)   ·   w = x1 − x0   ·   h = y1 − y0", { tone: "dark", op: winFade(time, tTup, Infinity, 0.45) });
    return out;
  }

  // ==================== SCENE 2: 2.5D LAYER STACK ====================
  if (v === "layers") {
    const tEx = cueTime(scene, "explode", t0 + 2.5);
    const tTr = cueTime(scene, "m1Trace", t0 + dur * 0.35);
    const tDrop = cueTime(scene, "dropLines", t0 + dur * 0.55);
    const tRule = cueTime(scene, "layerRules", t0 + dur * 0.80);

    const k = smooth(phaseAt(time, tEx, tEx + 1.5));
    const kTr = smooth(phaseAt(time, tTr, tTr + 0.65));
    const kD = smooth(phaseAt(time, tDrop, tDrop + 0.8));
    const lift = k * 42, skew = k * 18;
    const tracePos = kTr > 0.02 ? ((time - tTr) * 0.65) % 1 : 0;

    let out = drawChrome({
      title: en ? "02 · 2.5D PHYSICAL LAYER STACK" : "02 · 2.5D 物理叠层分离",
      hud: k > 0.3 ? "L02 · M1 (y = 7)" : "PLANAR L01/L02",
      hudTone: "neutral",
    });
    out += `<g clip-path="url(#s1-plot-clip)">`;
    out += drawPlotGrid();

    out += `<line x1="${sx(4)}" y1="${sy(7)}" x2="${sx(16)}" y2="${sy(7)}" stroke="rgba(20,24,31,0.42)" stroke-width="2" stroke-dasharray="4 3"/>`;
    out += cellBlock("A", TINY.cells.A, { showCoords: true });
    out += cellBlock("B", TINY.cells.B, { showCoords: true });
    out += cellBlock("C", TINY.cells.C, { showCoords: true });

    if (k > 0.02) {
      const plX = sx(2) + skew, plW = sx(18) - sx(2);
      const plY = sy(8.1) - lift, plH = sy(6.0) - sy(8.1);
      out += `<g opacity="${k.toFixed(3)}">`;
      out += `<text x="${sx(0)}" y="${sy(1) + 24}" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.MUTED}">${en ? "L01 · SILICON CELLS (2D BBox Plane)" : "L01 · 硅单元层（2D 包围盒基准面）"}</text>`;
      out += `<rect x="${plX}" y="${plY}" width="${plW}" height="${plH}" rx="3" fill="rgba(255,255,255,0.78)" stroke="rgba(20,24,31,0.34)" stroke-width="1.2" stroke-dasharray="5 3" filter="url(#s1-cell-sh)"/>`;
      const dc = kD > 0.05 ? PAL.AMBER : "#475569";
      const dw = kD > 0.05 ? 2.4 : 1.3;
      for (const vx of [4, 16]) {
        out += `<line x1="${sx(vx) + skew}" y1="${sy(7) - lift}" x2="${sx(vx)}" y2="${sy(7)}" stroke="${dc}" stroke-width="${dw}" stroke-dasharray="4 3"/>`;
        out += `<rect x="${sx(vx) - 4.5}" y="${sy(7) - 4.5}" width="9" height="9" fill="rgba(143,71,10,0.16)" stroke="${dc}" stroke-width="1.3"/>`;
      }
      out += `<rect x="${plX + 10}" y="${plY + 7}" width="112" height="17" rx="2" fill="${PAL.INK}"/>`;
      out += `<text x="${plX + 66}" y="${plY + 19}" text-anchor="middle" font-family="${PAL.MONO}" font-size="8.6" font-weight="700" fill="${PAL.YELLOW}">L02 · M1 LAYER</text>`;
      out += `</g>`;
    }

    const wx0 = sx(4) + skew, wx1 = sx(16) + skew, wy = sy(7) - lift;
    out += drawM1Wire("s1-", wx0, wx1, wy, k > 0.3 ? "W · M1 (visual lift)" : "M1 · W (4,7)→(16,7)");
    if (kTr > 0.02) {
      const px = wx0 + (wx1 - wx0) * tracePos;
      out += `<circle cx="${px.toFixed(1)}" cy="${wy.toFixed(1)}" r="5.5" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.3" opacity="${kTr.toFixed(3)}"/>`;
    }
    out += `</g>`;

    out += floatPill(480, sy(0.45), en ? "2D BBox strictly uses planar drop footprint (4,7)→(16,7)" : "2D 包围盒仍按底平面垂直投影 (4,7)→(16,7) 计算", { tone: "amber", op: winFade(time, tDrop, tRule, 0.45) });
    out += floatPill(480, sy(0.45), en ? "Each layer: independent width, spacing & via-enclosure DRC" : "各层独立规则：最小线宽 · 最小间距 · 通孔包围", { tone: "light", op: winFade(time, tRule, Infinity, 0.45) });
    return out;
  }

  // ==================== SCENE 3: BOUNDING BOX FORMULAS ====================
  if (v === "bbox") {
    const tScan = cueTime(scene, "scanMinMax", t0 + 1.5);
    const tCell = cueTime(scene, "cellBox", t0 + dur * 0.25);
    const tYmin = cueTime(scene, "yMinCheck", t0 + dur * 0.45);
    const tWlift = cueTime(scene, "wireLift", t0 + dur * 0.62);
    const tWbox = cueTime(scene, "wireBox", t0 + dur * 0.78);
    const tRule = cueTime(scene, "honestRule", t0 + dur * 0.88);

    const kSc = smooth(phaseAt(time, tScan, tScan + 1.6));
    const kC = smooth(phaseAt(time, tCell, tCell + 0.85));
    const kYm = winFade(time, tYmin, tWlift, 0.45);
    const kWl = smooth(phaseAt(time, tWlift, tWlift + 1.1));
    const kWb = smooth(phaseAt(time, tWbox, tWbox + 0.85));

    // Additive scan lines (smoothly expands top edge 6 -> 7 when wireLift arrives!)
    const scanX0 = mix(-1.2, 0, kSc);
    const scanX1 = mix(22.2, 20, kSc);
    const scanY0 = mix(-0.3, 1, kSc);
    const scanY1 = mix(9.2, 6, kSc) + 1.0 * kWl;

    let out = drawChrome({
      title: en ? "03 · BOUNDING-BOX FORMULAS" : "03 · 包围盒公式与两种口径",
      hud: kWb > 0.3 ? (en ? "WIRE: 20×6 = 120 (+20)" : "含线：20×6 = 120 (+20)") : (kC > 0.3 ? (en ? "CELL: 20×5 = 100" : "仅单元：20×5 = 100") : "SCANNING MIN/MAX"),
      hudTone: kWb > 0.3 ? "yellow" : (kC > 0.3 ? "good" : "neutral"),
    });
    out += `<g clip-path="url(#s1-plot-clip)">`;
    out += drawPlotGrid();

    if (kWl > 0.02) {
      out += `<rect x="${sx(0)}" y="${sy(7)}" width="${sx(20) - sx(0)}" height="${sy(6) - sy(7)}" fill="rgba(242,226,5,0.28)" opacity="${kWl.toFixed(3)}"/>`;
      out += `<text x="${sx(10)}" y="${(sy(7) + sy(6)) / 2 + 4}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.INK}" opacity="${kWl.toFixed(3)}">+20 wire strip (y: 6→7)</text>`;
    }

    const scanOp = winFade(time, tScan, tWbox + 0.3, 0.5);
    if (scanOp > 0.02) {
      out += `<g opacity="${scanOp.toFixed(3)}" stroke="${PAL.AMBER}" stroke-width="1.3" stroke-dasharray="4 3">`;
      out += `<line x1="${sx(scanX0)}" y1="${PAD_T}" x2="${sx(scanX0)}" y2="${PAD_T + PLOT_H}"/>`;
      out += `<line x1="${sx(scanX1)}" y1="${PAD_T}" x2="${sx(scanX1)}" y2="${PAD_T + PLOT_H}"/>`;
      out += `<line x1="${PAD_L}" y1="${sy(scanY0)}" x2="${PAD_L + PLOT_W}" y2="${sy(scanY0)}"/>`;
      out += `<line x1="${PAD_L}" y1="${sy(scanY1)}" x2="${PAD_L + PLOT_W}" y2="${sy(scanY1)}"/>`;
      out += `</g>`;
    }

    if (kC > 0.02) {
      out += `<rect x="${sx(0)}" y="${sy(6)}" width="${sx(20) - sx(0)}" height="${sy(1) - sy(6)}" fill="none" stroke="${PAL.TEAL}" stroke-width="1.8" stroke-dasharray="6 4" opacity="${kC.toFixed(3)}"/>`;
      out += drawCaliperV("s1-", sx(20.45), sy(6), sy(1), "H=5 (100)", { line: PAL.TEAL, bg: "#FFFFFF", fg: PAL.TEAL, border: PAL.TEAL, right: true, fontSize: 9.0 });
    }
    if (kWb > 0.02) {
      out += `<rect x="${sx(0) - 2}" y="${sy(7) - 2}" width="${sx(20) - sx(0) + 4}" height="${sy(1) - sy(7) + 4}" fill="none" stroke="${PAL.INK}" stroke-width="2" stroke-dasharray="8 4" opacity="${kWb.toFixed(3)}"/>`;
      out += drawCaliperV("s1-", sx(22.35), sy(7), sy(1), "H=6 (120)", { line: PAL.INK, bg: PAL.INK, fg: PAL.YELLOW, border: PAL.INK, right: true, fontSize: 9.0 });
    }

    out += cellBlock("A", TINY.cells.A, { showCoords: true });
    out += cellBlock("B", TINY.cells.B, { showCoords: true });
    out += cellBlock("C", TINY.cells.C, { showCoords: true });
    out += drawM1Wire("s1-", sx(4), sx(16), sy(7), "M1 · W (4,7)→(16,7)");

    if (kYm > 0.02) {
      const p = pulseVal(time, 4.5);
      out += `<g opacity="${kYm.toFixed(3)}">`;
      out += `<line x1="${sx(16)}" y1="${sy(1)}" x2="${sx(20)}" y2="${sy(1)}" stroke="${PAL.AMBER}" stroke-width="${(3 + p * 2.2).toFixed(1)}"/>`;
      out += `<circle cx="${sx(18)}" cy="${sy(1)}" r="${(8 + p * 10).toFixed(1)}" fill="none" stroke="${PAL.AMBER}" stroke-width="1.6" opacity="${(0.85 - p * 0.5).toFixed(3)}"/>`;
      out += `<text x="${sx(18)}" y="${sy(0.32)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="${PAL.AMBER}">y_min = 1 (not 0)</text>`;
      out += `</g>`;
    }
    out += drawCaliperH("s1-", sx(0), sx(20), sy(0.45), "W = 20", { bg: "#FFFFFF", fg: PAL.INK, border: "rgba(20,24,31,0.22)" });
    out += `</g>`;

    out += floatPill(480, 90, "[ min(x0),  min(y0),  max(x1),  max(y1) ]", { tone: "dark", op: winFade(time, tScan, tRule, 0.45) });
    out += floatPill(480, 90, en ? "Always state convention: cell-only (100) vs wire-inclusive (120)" : "汇报面积必标口径：仅单元 (100) vs 含导线 (120)", { tone: "good", op: winFade(time, tRule, Infinity, 0.45) });
    return out;
  }

  // ==================== SCENE 4: Y-PROJECTION + SMOOTH LOCAL DETAIL INSET ====================
  if (v === "projection") {
    const tProj = cueTime(scene, "projectY", t0 + 1.0);
    const tY5 = cueTime(scene, "touchY5", t0 + dur * 0.42);
    const tWarn = cueTime(scene, "warn2d", t0 + dur * 0.60);
    const tY6 = cueTime(scene, "clearY6", t0 + dur * 0.78);
    const tBack = cueTime(scene, "zoomBack", t0 + dur * 0.87);
    const tEuc = cueTime(scene, "euclidNote", t0 + dur * 0.92);

    const kP = smooth(phaseAt(time, tProj, tProj + 0.85));
    const kUp5 = smooth(phaseAt(time, tY5, tY5 + 1.3));
    const kIn = smooth(phaseAt(time, tWarn, tWarn + 1.1));
    const kUp6 = smooth(phaseAt(time, tY6, tY6 + 1.1));
    const kE = smooth(phaseAt(time, tEuc, tEuc + 0.65));

    // Strictly C¹ ADDITIVE motion — ZERO teleport even if cues overlap!
    const bx = 8 - 5 * kIn + 3 * kUp6;
    const by = 2 + 3 * kUp5 + 1 * kUp6;
    const yOv = Math.max(0, Math.min(5, by + 3) - Math.max(2, by));
    const xOv = Math.max(0, Math.min(4, bx + 4) - Math.max(0, bx));
    const yGap = by >= 5 ? by - 5 : 0;
    const isTrap = xOv > 0.05 && yGap < 0.95;

    const insetOp = winFade(time, tWarn, tBack, 0.55);

    let out = drawChrome({
      title: en ? "04 · Y-PROJECTION & 2D BOUNDARY" : "04 · 纵轴投影与二维边界",
      hud: isTrap ? (en ? "2D VIOL · y_gap = 0 < 1" : "二维违例 · y_gap = 0 < 1") : `y_ov = ${yOv.toFixed(1)} · y_gap = ${yGap.toFixed(1)}`,
      hudTone: isTrap ? "bad" : (yOv < 0.05 ? "good" : "yellow"),
    });
    out += `<g clip-path="url(#s1-plot-clip)">`;
    out += drawPlotGrid();

    if (kP > 0.02) {
      out += `<g opacity="${kP.toFixed(3)}" stroke-dasharray="3 3" stroke-width="1.2">`;
      out += `<line x1="${sx(0)}" y1="${sy(5)}" x2="${sx(-0.85)}" y2="${sy(5)}" stroke="${PAL.TEAL}"/>`;
      out += `<line x1="${sx(0)}" y1="${sy(2)}" x2="${sx(-0.85)}" y2="${sy(2)}" stroke="${PAL.TEAL}"/>`;
      out += `<line x1="${sx(bx)}" y1="${sy(by + 3)}" x2="${sx(-0.4)}" y2="${sy(by + 3)}" stroke="${isTrap ? PAL.CRIMSON : PAL.COBALT}"/>`;
      out += `<line x1="${sx(bx)}" y1="${sy(by)}" x2="${sx(-0.4)}" y2="${sy(by)}" stroke="${isTrap ? PAL.CRIMSON : PAL.COBALT}"/>`;
      out += `</g>`;
    }
    out += `<rect x="${sx(-1.15)}" y="${sy(5)}" width="7.5" height="${sy(2) - sy(5)}" rx="3.5" fill="${PAL.TEAL}" opacity="0.9"/>`;
    out += `<rect x="${sx(-0.62)}" y="${sy(by + 3)}" width="7.5" height="${sy(by) - sy(by + 3)}" rx="3.5" fill="${isTrap ? PAL.CRIMSON : PAL.COBALT}" opacity="0.9"/>`;

    if (yOv > 0.05) {
      const ov0 = Math.max(2, by), ov1 = Math.min(5, by + 3);
      out += `<rect x="${sx(0)}" y="${sy(ov1)}" width="${sx(bx + 4) - sx(0)}" height="${sy(ov0) - sy(ov1)}" fill="rgba(22,94,80,0.085)"/>`;
    }

    out += cellBlock("A", TINY.cells.A, { showCoords: true });
    out += cellBlock("B", [bx, by, bx + 4, by + 3], { showCoords: true, viol: isTrap, lifted: (kUp5 > 0.02 && kUp5 < 0.98) || (kUp6 > 0.02 && kUp6 < 0.98) });
    out += cellBlock("C", TINY.cells.C, { showCoords: true, cmosOpacity: 0.72 });

    if (isTrap) {
      const p = pulseVal(time, 5.5);
      out += `<line x1="${sx(Math.max(0, bx))}" y1="${sy(5)}" x2="${sx(Math.min(4, bx + 4))}" y2="${sy(5)}" stroke="${PAL.CRIMSON}" stroke-width="${(3.8 + p * 2.5).toFixed(1)}"/>`;
    } else if (yOv < 0.05 && by >= 5.6) {
      out += drawCaliperV("s1-", sx(4.4), sy(6), sy(5), "y_gap = 1 ✓", { line: PAL.TEAL, bg: PAL.TEAL, fg: "#FFFFFF", border: PAL.TEAL, right: true, fontSize: 8.8 });
    }

    if (kE > 0.02) {
      out += `<path d="M${sx(4)} ${sy(5.8)} A ${sx(1.2) - sx(0)} ${sx(1.2) - sx(0)} 0 0 1 ${sx(4.8)} ${sy(5)}" fill="none" stroke="${PAL.AMBER}" stroke-width="1.8" stroke-dasharray="3 2" opacity="${kE.toFixed(3)}"/>`;
      out += `<text x="${sx(5.0)}" y="${sy(4.65)}" font-family="${PAL.MONO}" font-size="9.2" font-weight="700" fill="${PAL.AMBER}" opacity="${kE.toFixed(3)}">Euclidean corner DRC</text>`;
    }

    // Local magnified seam inset (smoothly fades in without shifting the main wafer!)
    const seamYTop = 178 - 34 * kUp6; // B lifts cleanly inside the inset too!
    const insetCol = isTrap ? PAL.CRIMSON : PAL.TEAL;
    const insetTitle = isTrap ? (en ? "SEAM CLOSE-UP · y_gap = 0" : "边缘放大 · y_gap = 0 违例") : (en ? "SEAM CLOSE-UP · y_gap = 1 ✓" : "边缘放大 · y_gap = 1 合法");
    const insetBody =
      `<rect x="528" y="218" width="132" height="58" rx="2" fill="#E6F5F0" stroke="${PAL.TEAL}" stroke-width="2"/>` +
      `<text x="594" y="252" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="800" fill="${PAL.TEAL_DEEP}">A (y1=5)</text>` +
      `<rect x="572" y="${(seamYTop - 16).toFixed(1)}" width="132" height="56" rx="2" fill="${isTrap ? "#FDECEB" : "#E5F0FB"}" stroke="${isTrap ? PAL.CRIMSON : PAL.COBALT}" stroke-width="2"/>` +
      `<text x="638" y="${(seamYTop + 16).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="800" fill="${isTrap ? PAL.CRIMSON_DEEP : PAL.COBALT_DEEP}">B (y0=${by.toFixed(1)})</text>` +
      (isTrap
        ? `<line x1="572" y1="218" x2="660" y2="218" stroke="${PAL.CRIMSON}" stroke-width="4.5"/>` +
          `<text x="616" y="294" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.CRIMSON}">x_ov=${xOv.toFixed(1)} &gt; 0, y_gap=0 &lt; 1</text>`
        : `<text x="616" y="294" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.TEAL}">y_gap=${yGap.toFixed(1)} ≥ 1 ✓</text>`);
    out += drawDetailInset({
      x: 492, y: 120, w: 248, h: 186,
      title: insetTitle,
      srcX: sx(3.5), srcY: sy(5),
      borderCol: insetCol, op: insetOp, content: insetBody,
    });

    out += `</g>`;

    out += floatPill(480, 90, `y_ov = max(0, min(y1_A, y1_B) − max(y0_A, y0_B)) = ${yOv.toFixed(1)}`, { tone: yOv > 0.05 ? "dark" : "good", op: winFade(time, tProj, tWarn, 0.45) });
    out += floatPill(480, 90, `y_ov = 0 (1D X inactive)  ·  x_ov = ${xOv.toFixed(1)} > 0, y_gap = 0 < 1 (2D VIOL)`, { tone: "bad", op: winFade(time, tWarn, tY6, 0.45) });
    out += floatPill(480, 90, en ? "y_gap = 1 ≥ 1  ·  Both X & Y legal" : "y_gap = 1 ≥ 1  ·  X 与 Y 双轴均合法", { tone: "good", op: winFade(time, tY6, Infinity, 0.45) });
    return out;
  }

  // ==================== SCENE 5: SIGNED GAP + SMOOTH LOCAL DETAIL INSET ====================
  if (v === "spacing") {
    const tLeg = cueTime(scene, "slideLegal", t0 + dur * 0.22);
    const tViol = cueTime(scene, "slideViol", t0 + dur * 0.44);
    const tOv = cueTime(scene, "slideOverlap", t0 + dur * 0.62);
    const tBack = cueTime(scene, "zoomBack5", t0 + dur * 0.75);
    const tIneq = cueTime(scene, "ineqBridge", t0 + dur * 0.82);
    const tEdge = cueTime(scene, "edgePreview", t0 + dur * 0.90);

    const kL = smooth(phaseAt(time, tLeg, tLeg + 1.2));
    const kV = smooth(phaseAt(time, tViol, tViol + 0.9));
    const kO = smooth(phaseAt(time, tOv, tOv + 1.0));
    const kRet = smooth(phaseAt(time, tBack, tBack + 1.0));
    const kEd = smooth(phaseAt(time, tEdge, tEdge + 0.7));

    // Strictly C¹ ADDITIVE motion across 8 -> 5 -> 4 -> 3 -> 5 (ZERO if/else teleports!)
    const bx = 8 - 3 * kL - 1 * kV - 1 * kO + 2 * kRet;
    const gap = bx - 4;
    const viol = gap < 0.95;
    const insetOp = winFade(time, tViol, tBack, 0.55);

    let out = drawChrome({
      title: en ? "05 · SIGNED GAP & INEQUALITY" : "05 · 有符号间距与锚点不等式",
      hud: viol ? (gap < -0.1 ? `OVERLAP · g_x = ${gap.toFixed(1)}` : "TOUCH VIOL · g_x = 0") : `g_x = ${gap.toFixed(1)} ≥ 1  (m=${(gap - 1).toFixed(1)})`,
      hudTone: viol ? "bad" : (gap <= 1.05 ? "yellow" : "good"),
    });
    out += `<g clip-path="url(#s1-plot-clip)">`;
    out += drawPlotGrid();

    out += `<rect x="${sx(0)}" y="${sy(5)}" width="${sx(Math.max(4, bx + 4)) - sx(0)}" height="${sy(2) - sy(5)}" fill="${viol ? "rgba(201,42,42,0.065)" : "rgba(22,94,80,0.055)"}"/>`;
    out += `<rect x="${sx(8)}" y="${sy(5)}" width="${sx(12) - sx(8)}" height="${sy(2) - sy(5)}" fill="none" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="4 3"/>`;
    out += cellBlock("A", TINY.cells.A, { showCoords: true, coordPadR: viol ? 10 : 6 });
    out += cellBlock("B", [bx, 2, bx + 4, 5], { showCoords: true, viol });
    out += cellBlock("C", TINY.cells.C, { showCoords: true });

    if (gap < -0.05) {
      out += `<rect x="${sx(bx)}" y="${sy(5)}" width="${sx(4) - sx(bx)}" height="${sy(2) - sy(5)}" fill="url(#s1-viol)" stroke="${PAL.CRIMSON}" stroke-width="1.4"/>`;
      out += drawCaliperH("s1-", sx(bx), sx(4), sy(5.75), `g_x = ${gap.toFixed(1)}`, { line: PAL.CRIMSON, bg: PAL.CRIMSON, fg: "#FFFFFF", border: PAL.CRIMSON, h: 20, fontSize: 9.2 });
    } else if (viol) {
      const p = pulseVal(time, 5.5);
      out += `<line x1="${sx(4)}" y1="${sy(5) - 5}" x2="${sx(4)}" y2="${sy(2) + 5}" stroke="${PAL.CRIMSON}" stroke-width="${(2.8 + p * 2.4).toFixed(1)}"/>`;
      out += drawCaliperH("s1-", sx(4), sx(4), sy(5.75), "g_x = 0 < 1!", { line: PAL.CRIMSON, bg: PAL.CRIMSON, fg: "#FFFFFF", border: PAL.CRIMSON, h: 20, fontSize: 9.2 });
    } else {
      out += drawCaliperH("s1-", sx(4), sx(bx), sy(5.75), `g_x = ${gap.toFixed(1)} (m=${(gap - 1).toFixed(1)})`, { bg: PAL.INK, fg: PAL.YELLOW, h: 20, fontSize: 9.0 });
    }
    out += drawM1Wire("s1-", sx(4), sx(16), sy(7), "M1 · W (4,7)→(16,7)");

    // Local magnified edge-seam inset (shifted right into open whitespace, clear of M1 label)
    const insetBLeft = 690 + gap * 40; // gap=0 -> 690 (touching A right=690), gap=-1 -> 650 (40px overlap!)
    const ovLeft = Math.max(590, insetBLeft);
    const ovW = Math.max(0, 690 - ovLeft);
    const insetBody =
      `<rect x="590" y="166" width="100" height="86" rx="2" fill="#E6F5F0" stroke="${PAL.TEAL}" stroke-width="2"/>` +
      `<text x="640" y="214" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="800" fill="${PAL.TEAL_DEEP}">A</text>` +
      `<rect x="${insetBLeft.toFixed(1)}" y="166" width="100" height="86" rx="2" fill="#FDECEB" stroke="${PAL.CRIMSON}" stroke-width="2" fill-opacity="0.86"/>` +
      (ovW > 1 ? `<rect x="${ovLeft.toFixed(1)}" y="166" width="${ovW.toFixed(1)}" height="86" fill="url(#s1-viol)" stroke="${PAL.CRIMSON}" stroke-width="1.6"/>` : `<line x1="690" y1="162" x2="690" y2="256" stroke="${PAL.CRIMSON}" stroke-width="4"/>`) +
      `<text x="${(insetBLeft + 50).toFixed(1)}" y="214" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="800" fill="${PAL.CRIMSON_DEEP}">B</text>` +
      `<text x="686" y="278" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.4" font-weight="700" fill="${PAL.CRIMSON}">g_x = ${gap.toFixed(1)}  ${gap < -0.05 ? "(OVERLAP)" : "(TOUCH < 1)"}</text>`;
    out += drawDetailInset({
      x: 560, y: 118, w: 252, h: 174,
      title: gap < -0.05 ? (en ? "SEAM CLOSE-UP · OVERLAP" : "边缘放大 · 物理重叠") : (en ? "SEAM CLOSE-UP · g_x = 0" : "边缘放大 · 贴死违例"),
      srcX: sx(4), srcY: sy(3.5),
      borderCol: PAL.CRIMSON, op: insetOp, content: insetBody,
    });

    if (kEd > 0.02) {
      out += `<g opacity="${kEd.toFixed(3)}">`;
      const gy = sy(0.85);
      out += `<line x1="${sx(2) + 21}" y1="${gy}" x2="${sx(7) - 23}" y2="${gy}" stroke="${PAL.TEAL}" stroke-width="2.6" marker-end="url(#s1-arr-teal)"/>`;
      out += `<rect x="${sx(4.5) - 28}" y="${gy - 23}" width="56" height="18" rx="2" fill="${PAL.INK}"/>`;
      out += `<text x="${sx(4.5)}" y="${gy - 10.5}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="${PAL.YELLOW}">w = 5</text>`;
      out += drawGraphNode("s1-", sx(2), gy, "A", { kind: "A", r: 19 });
      out += drawGraphNode("s1-", sx(7), gy, "B", { kind: "B", r: 19 });
      out += `<text x="${sx(10.8)}" y="${gy + 4}" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.TEAL}">${en ? "Lesson 02 directed edge" : "下节：约束图有向边"}</text>`;
      out += `</g>`;
    }
    out += `</g>`;

    out += floatPill(480, 90, `g_x = 0 < 1  (${en ? "edge touching violation" : "边缘贴死违例"})`, { tone: "bad", op: winFade(time, tViol, tOv, 0.4) });
    out += floatPill(480, 90, `g_x = −1  (${en ? "1-unit physical overlap" : "物理重叠 1 格"})`, { tone: "bad", op: winFade(time, tOv, tBack, 0.4) });
    out += floatPill(480, 90, "x0_B − x0_A ≥ w_A + d_min  ⇒  x0_B − x0_A ≥ 4 + 1 = 5", { tone: "good", op: winFade(time, tIneq, Infinity, 0.45) });
    return out;
  }

  // ==================== SCENE 6: WIRE OVERHANG & ECO HANDOFF ====================
  const tComp = cueTime(scene, "compressCells", t0 + 0.8);
  const tSav = cueTime(scene, "cellSavings", t0 + dur * 0.30);
  const tOver = cueTime(scene, "wireOverhang", t0 + dur * 0.52);
  const tLab = cueTime(scene, "labPreview", t0 + dur * 0.88);

  const kC = smooth(phaseAt(time, tComp, tComp + 2.0));
  const kO = smooth(phaseAt(time, tOver, tOver + 0.9));
  const bx = 8 - 3 * kC;
  const cx = 16 - 6 * kC;
  const cellW = cx + 4;
  const cellArea = cellW * 5;

  let out = drawChrome({
    title: en ? "06 · WIRE OVERHANG SURPRISE (+2)" : "06 · 导线悬空反例 (+2)",
    hud: kO > 0.3 ? (en ? "CELL 70 (-30%) vs WIRE 96 (-20%)" : "单元 70 (-30%) vs 含线 96 (-20%)") : `W_cell = ${cellW.toFixed(1)}`,
    hudTone: kO > 0.3 ? "yellow" : "good",
  });
  out += `<g clip-path="url(#s1-plot-clip)">`;
  out += drawPlotGrid();

  out += `<rect x="${sx(8)}" y="${sy(5)}" width="${sx(12) - sx(8)}" height="${sy(2) - sy(5)}" fill="none" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 3"/>`;
  out += `<rect x="${sx(16)}" y="${sy(6)}" width="${sx(20) - sx(16)}" height="${sy(1) - sy(6)}" fill="none" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 3"/>`;
  out += `<rect x="${sx(0)}" y="${sy(6)}" width="${sx(cellW) - sx(0)}" height="${sy(1) - sy(6)}" fill="none" stroke="${PAL.TEAL}" stroke-width="1.8" stroke-dasharray="6 4"/>`;

  if (kO > 0.02) {
    const p = pulseVal(time, 4.0);
    out += `<g opacity="${kO.toFixed(3)}">`;
    out += `<rect x="${sx(14)}" y="${sy(7)}" width="${sx(16) - sx(14)}" height="${sy(1) - sy(7)}" fill="rgba(242,226,5,${(0.18 + p * 0.14).toFixed(2)})" stroke="${PAL.AMBER}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
    out += `<rect x="${sx(0) - 2}" y="${sy(7) - 2}" width="${sx(16) - sx(0) + 4}" height="${sy(1) - sy(7) + 4}" fill="none" stroke="${PAL.INK}" stroke-width="2" stroke-dasharray="8 4"/>`;
    out += drawCaliperH("s1-", sx(14), sx(16), sy(3.6), en ? "+2 overhang" : "+2 悬空", { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER, h: 20, fontSize: 9.2 });
    out += `</g>`;
  }

  out += cellBlock("A", TINY.cells.A, { showCoords: true });
  out += cellBlock("B", [bx, 2, bx + 4, 5], { showCoords: true, lifted: kC > 0.02 && kC < 0.98 });
  out += cellBlock("C", [cx, 1, cx + 4, 6], { showCoords: true, lifted: kC > 0.02 && kC < 0.98 });
  out += drawCaliperH("s1-", sx(4), sx(bx), sy(5.75), `g = ${(bx - 4).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
  out += drawCaliperH("s1-", sx(bx + 4), sx(cx), sy(5.75), `g = ${(cx - bx - 4).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
  out += drawCaliperH("s1-", sx(0), sx(cellW), sy(0.45), `W_cell=${cellW.toFixed(1)} (${cellW.toFixed(0)}×5=${cellArea.toFixed(0)})`, { bg: PAL.TEAL, fg: "#FFFFFF", border: PAL.TEAL, h: 19, fontSize: 8.8 });
  out += drawM1Wire("s1-", sx(4), sx(16), sy(7), "M1 · W (fixed 4→16)");
  out += `</g>`;

  out += floatPill(480, 90, en ? "Cell-only width 20 → 14 (−30%)" : "仅单元总宽度 20 → 14（面积降 30%）", { tone: "good", op: winFade(time, tSav, tOver, 0.45) });
  out += floatPill(480, 90, en ? "Cell-only: 100→70 (−30%)  ·  Wire-inclusive: 120→96 (−20%)" : "仅单元：100→70 (−30%)  ·  含导线：120→96 (−20%)", { tone: "amber", op: winFade(time, tOver, tLab, 0.45) });
  out += floatPill(480, 90, en ? "↓ Continue below: 3 ECO tickets on staggered F1–F4 + M/N" : "↓ 向下滚动完成 3 张 ECO 工单（错位障碍 F1–F4 + M/N）", { tone: "good", op: winFade(time, tLab, Infinity, 0.45) });
  return out;
}
