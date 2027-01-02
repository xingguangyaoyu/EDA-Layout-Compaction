// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 07 (Shear / Channel Lite).
import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE, LAB } from "./model.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawCaliperH, textW } from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = 82, PAD_T = 108, PLOT_W = 804, PLOT_H = 386;
const MAX_X = 24, MAX_Y = 10.5;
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
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s7-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}
function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s7-");
  s += `<defs><clipPath id="s7-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s7-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26), hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s7-tag-sh)"/>`;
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
  s += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;
  // Top rail line at y=9
  const railY = sy(9, maxY);
  s += `<line x1="${PAD_L}" y1="${railY.toFixed(1)}" x2="${PAD_L + PLOT_W}" y2="${railY.toFixed(1)}" stroke="rgba(201,42,42,0.42)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  s += `<text x="${PAD_L + PLOT_W - 6}" y="${(railY - 6).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.2" font-weight="700" fill="${PAL.CRIMSON}">TOP RAIL y = 9</text>`;
  return s;
}
function drawBand(xLo, xHi, op = 1, col = PAL.COBALT, fill = "rgba(30,80,134,0.10)", maxX = MAX_X, label = "") {
  if (op <= 0.02) return "";
  const px0 = sx(xLo, maxX), px1 = sx(xHi, maxX);
  let s = `<g opacity="${op.toFixed(3)}">`;
  s += `<rect x="${px0.toFixed(1)}" y="${PAD_T}" width="${(px1 - px0).toFixed(1)}" height="${PLOT_H}" fill="${fill}"/>`;
  s += `<line x1="${px0.toFixed(1)}" y1="${PAD_T}" x2="${px0.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${col}" stroke-width="2" stroke-dasharray="6 4"/>`;
  s += `<line x1="${px1.toFixed(1)}" y1="${PAD_T}" x2="${px1.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${col}" stroke-width="2" stroke-dasharray="6 4"/>`;
  if (label) s += drawCaliperH("s7-", px0, px1, PAD_T + 22, label, { bg: col, fg: "#FFFFFF", border: col });
  s += `</g>`;
  return s;
}
function drawLecture(offsets = {}, hlWire = false, wireWarn = false) {
  let s = "";
  for (const o of LECTURE.objects) {
    const dy = offsets[o.id] || 0;
    if (o.kind === "wire") {
      const y = sy(o.y0 + dy);
      const col = wireWarn ? PAL.CRIMSON : hlWire ? PAL.AMBER : PAL.INK;
      s += `<line x1="${sx(o.x0).toFixed(1)}" y1="${y.toFixed(1)}" x2="${sx(o.x1).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-width="${wireWarn || hlWire ? 7 : 5.5}" stroke-linecap="square"/>`;
      s += `<circle cx="${sx(o.x0).toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.3"/>`;
      s += `<circle cx="${sx(o.x1).toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.3"/>`;
      s += `<text x="${sx((o.x0 + o.x1) / 2).toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${col}">W [${o.x0},${o.x1}] · y=${(o.y0 + dy).toFixed(1)}</text>`;
    } else {
      s += drawSiliconCell({
        pfx: "s7-", id: o.id,
        x: sx(o.x0), y: sy(o.y1 + dy),
        w: sx(o.x1) - sx(o.x0), h: sy(o.y0) - sy(o.y1),
        active: Math.abs(dy) > 0.05,
        coord: `[${o.x0},${o.x1}] y=${(o.y0 + dy).toFixed(1)}`,
      });
    }
  }
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  if (v === "why_shear") {
    const tC = cueTime(scene, "showConcept", t0 + dur * 0.45);
    const k = smooth(phaseAt(time, tC, tC + 1.0));
    let out = drawChrome({ title: en ? "07 · LOCAL CHANNEL SHEAR · O(N) ALTERNATIVE" : "07 · 局部通道剪切 · O(N) 轻量微调", hud: en ? "MODE: LOCAL X-BAND" : "模式：局部 X 条带", hudTone: "yellow" });
    out += `<g clip-path="url(#s7-plot-clip)">` + drawGrid();
    out += drawBand(7, 13, 0.25 + 0.75 * k, PAL.COBALT, "rgba(30,80,134,0.10)", MAX_X, k > 0.2 ? "band (7, 13)" : "");
    out += drawLecture({ B: 0.45 * Math.sin(k * Math.PI * 0.5) * 0.7, W: 0.45 * Math.sin(k * Math.PI * 0.5) * 0.7 });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Need +1 room locally? Shear shifts only one vertical X band in O(N)" : "局部只差 1 格空间？通道剪切仅扫描一个 X 条带，复杂度 O(N)", { tone: "dark", op: winFade(time, t0 + 0.2, tC) });
    out += floatPill(480, 90, en ? "Watch two traps: strict open endpoints & long spanning wires" : "写对必须守住两件事：严格开区间端点、跨窗长导线误卷入", { tone: "amber", op: winFade(time, tC, Infinity) });
    return out;
  }

  if (v === "open_rule") {
    const tB = cueTime(scene, "showBand", t0 + dur * 0.35);
    const tD = cueTime(scene, "applyDemo", t0 + dur * 0.65);
    const kB = smooth(phaseAt(time, tB, tB + 0.8));
    const kD = smooth(phaseAt(time, tD, tD + 1.1));
    let out = drawChrome({ title: en ? "07 · OPEN-INTERVAL OVERLAP: x1 > x_lo && x0 < x_hi" : "07 · 开区间相交判定：x1 > x_lo 且 x0 < x_hi", hud: kD > 0.5 ? "MOVED: [B, W]" : "BAND [7, 13] Δy=+1", hudTone: kD > 0.5 ? "good" : "yellow" });
    out += `<g clip-path="url(#s7-plot-clip)">` + drawGrid();
    out += drawBand(7, 13, kB, PAL.COBALT, "rgba(30,80,134,0.11)", MAX_X, "open (7, 13)  Δy=+1");
    if (kD > 0.05) {
      out += `<line x1="${sx(4)}" y1="${sy(7)}" x2="${sx(16)}" y2="${sy(7)}" stroke="#94A3B8" stroke-width="2.5" stroke-dasharray="4 4"/>`;
      out += `<rect x="${sx(8)}" y="${sy(5)}" width="${sx(12) - sx(8)}" height="${sy(2) - sy(5)}" fill="none" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3" rx="3"/>`;
    }
    out += drawLecture({ B: kD, W: kD }, kD > 0.15, false);
    // Skip badges on A and C
    if (kB > 0.4) {
      out += floatPill(sx(2), sy(1.2), "A: x1=4 ≤ 7 SKIP", { tone: "dark", op: kB, fs: 9.8 });
      out += floatPill(sx(18), sy(0.45), "C: x0=16 ≥ 13 SKIP", { tone: "dark", op: kB, fs: 9.8 });
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Positive overlap with (7, 13) shifts both B and spanning wire W by +1" : "与开区间 (7, 13) 有正长度交叠：单元 B 与长导线 W 同步上移 +1", { tone: "good", op: winFade(time, tD, Infinity) });
    out += floatPill(480, 90, en ? "Skip if o.x1 <= x_lo or o.x0 >= x_hi (no touching-edge move)" : "跳过条件：o.x1 <= x_lo 或 o.x0 >= x_hi", { tone: "dark", op: winFade(time, t0 + 0.2, tD) });
    return out;
  }

  if (v === "wire_surprise") {
    const tH = cueTime(scene, "highlightWire", t0 + dur * 0.25);
    const tBad = cueTime(scene, "badDrag", t0 + dur * 0.58);
    const kH = smooth(phaseAt(time, tH, tH + 0.7));
    const kBad = smooth(phaseAt(time, tBad, tBad + 1.1));
    const dy = 1 + kBad;
    const xLo = 7 - 2 * kBad, xHi = 13 + kBad;
    let out = drawChrome({ title: en ? "07 · SPANNING WIRE DRAG HAZARD" : "07 · 跨窗长导线误卷入与顶轨风险", hud: `W.y = ${(7 + dy).toFixed(1)}${dy > 1.5 ? "  ⚠ RAIL!" : ""}`, hudTone: dy > 1.5 ? "bad" : "yellow" });
    out += `<g clip-path="url(#s7-plot-clip)">` + drawGrid();
    out += drawBand(xLo, xHi, 0.9, dy > 1.5 ? PAL.CRIMSON : PAL.AMBER, dy > 1.5 ? "rgba(201,42,42,0.10)" : "rgba(180,83,9,0.09)", MAX_X, `[${xLo.toFixed(0)}, ${xHi.toFixed(0)}] Δy=+${dy.toFixed(1)}`);
    out += `<line x1="${sx(4)}" y1="${sy(7)}" x2="${sx(16)}" y2="${sy(7)}" stroke="#94A3B8" stroke-width="2.5" stroke-dasharray="4 4"/>`;
    out += drawLecture({ B: dy, W: dy }, kH > 0.2, dy > 1.5);
    out += `</g>`;
    out += floatPill(480, 90, en ? "Even a cell-focused window drags W(4→16) rigidly upward" : "只想移单元 B，但横跨窗口的导线 W(4→16) 也被整条拽高", { tone: "amber", op: winFade(time, tH, tBad) });
    out += floatPill(480, 90, en ? "Wide [5, 14] Δy=+2 slams W straight onto TOP RAIL y = 9!" : "窗口 [5, 14] Δy=+2 把导线 W 直接推撞上 TOP RAIL y = 9！", { tone: "bad", op: winFade(time, tBad, Infinity) });
    return out;
  }

  if (v === "endpoint_skip") {
    const tE = cueTime(scene, "testEdge", t0 + dur * 0.22);
    const tQ = cueTime(scene, "askBoundary", t0 + dur * 0.7);
    const kE = smooth(phaseAt(time, tE, tE + 0.9));
    const kLift = smooth(phaseAt(time, tE + 1.2, tE + 2.3));
    let out = drawChrome({ title: en ? "07 · STRICT ENDPOINT SKIP: BAND [12, 16]" : "07 · 端点相切严格跳过：窗口 [12, 16]", hud: "MOVED: ['W'] ONLY", hudTone: kLift > 0.4 ? "good" : "yellow" });
    out += `<g clip-path="url(#s7-plot-clip)">` + drawGrid();
    out += drawBand(12, 16, kE, PAL.TEAL, "rgba(22,94,80,0.10)", MAX_X, "gap (12, 16) Δy=+1");
    out += drawLecture({ W: kLift * 0.9 }, kLift > 0.2, false);
    if (kE > 0.3) {
      out += `<circle cx="${sx(12)}" cy="${sy(3.5)}" r="7" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="2"/>`;
      out += `<circle cx="${sx(16)}" cy="${sy(3.5)}" r="7" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="2"/>`;
      out += floatPill(sx(10), sy(1.0), "B.x1 = 12 → SKIP", { tone: "good", op: kE, fs: 9.8 });
      out += floatPill(sx(18), sy(0.45), "C.x0 = 16 → SKIP", { tone: "good", op: kE, fs: 9.8 });
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Touching edges have zero overlap length — B and C stay locked" : "端点相切重叠长度为 0 — B(x1=12) 与 C(x0=16) 严格不动", { tone: "good", op: winFade(time, tE, tQ) });
    out += floatPill(480, 90, en ? "Checkpoint: which exact set moves under [12, 16], Δy=+1?" : "检查点：[12, 16], Δy=+1 实际移动哪个对象集合？", { tone: "dark", op: winFade(time, tQ, Infinity) });
    return out;
  }

  // lab_handoff: fresh 4-cell P/Q/R/U + M preview
  const tL = cueTime(scene, "labPreview", t0 + dur * 0.45);
  const kL = smooth(phaseAt(time, tL, tL + 1.2));
  const lm = 22;
  let out = drawChrome({ title: en ? "07 · TRANSFER LAB PREVIEW: ISOLATE CELL R" : "07 · 迁移实验预告：精准隔离单元 R", hud: kL > 0.4 ? "ISOLATED: ['R']" : "FRESH 4-CELL + M", hudTone: kL > 0.4 ? "good" : "yellow" });
  out += `<g clip-path="url(#s7-plot-clip)">` + drawGrid(lm, 10.5);
  out += drawBand(10, 12, 0.3 + 0.7 * kL, PAL.TEAL, "rgba(22,94,80,0.11)", lm, "[10, 12] Δy=+1");
  for (const o of LAB.objects) {
    const dy = o.id === "R" ? kL : 0;
    if (o.kind === "wire") {
      const y = sy(o.y0);
      out += `<line x1="${sx(o.x0, lm)}" y1="${y}" x2="${sx(o.x1, lm)}" y2="${y}" stroke="${PAL.INK}" stroke-width="5.5"/>`;
      out += `<text x="${sx((o.x0 + o.x1) / 2, lm)}" y="${y - 9}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.2" font-weight="700" fill="${PAL.INK}">M [${o.x0},${o.x1}] · y=8 (safe!)</text>`;
    } else {
      out += drawSiliconCell({ pfx: "s7-", id: o.id, x: sx(o.x0, lm), y: sy(o.y1 + dy), w: sx(o.x1, lm) - sx(o.x0, lm), h: sy(o.y0) - sy(o.y1), active: o.id === "R" && kL > 0.1, coord: `[${o.x0},${o.x1}]` });
    }
  }
  out += `</g>`;
  out += floatPill(480, 90, en ? "Window [10, 12] clears Q(10) and M(9), lifting ONLY R!" : "窗口 [10, 12] 避开 Q(10) 与 M(9)，单独抬升 R！", { tone: "good", op: winFade(time, tL, Infinity) });
  out += floatPill(480, 90, en ? "Three invariants: open skip · N/A diag pairs · wire rail guard" : "三条签核不变量：开区间跳过 · 对角对 N/A · 导线顶轨保护", { tone: "dark", op: winFade(time, t0 + 0.2, tL) });
  return out;
}
