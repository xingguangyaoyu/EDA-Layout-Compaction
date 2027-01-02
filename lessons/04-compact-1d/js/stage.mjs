// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 04 (1D X-Axis Compaction).
// Strictly additive smooth motion, winFade() crossfades, zero rigid side formula box.

import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE_CELLS } from "./model.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawCaliperH, textW } from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = 88, PAD_T = 112, PLOT_W = 796, PLOT_H = 382;
const MAX_X = 24, MAX_Y = 10;
const sx = (x) => PAD_L + (x / MAX_X) * PLOT_W;
const sy = (y) => PAD_T + PLOT_H - (y / MAX_Y) * PLOT_H;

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
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s4-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}
function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s4-");
  s += `<defs><clipPath id="s4-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s4-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26), hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s4-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}
function drawGrid() {
  let s = "";
  for (let x = 0; x <= MAX_X; x += 2) {
    const px = sx(x);
    s += `<line x1="${px.toFixed(1)}" y1="${PAD_T}" x2="${px.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${x % 4 === 0 ? PAL.GRID : PAL.GRID_SOFT}" stroke-width="1"/>`;
    if (x % 4 === 0) s += `<text x="${px.toFixed(1)}" y="${PAD_T + PLOT_H + 20}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10" font-weight="600" fill="${PAL.MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= MAX_Y; y += 2) {
    const py = sy(y);
    s += `<line x1="${PAD_L}" y1="${py.toFixed(1)}" x2="${PAD_L + PLOT_W}" y2="${py.toFixed(1)}" stroke="${PAL.GRID}" stroke-width="1"/>`;
    s += `<text x="${PAD_L - 10}" y="${(py + 3.6).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="10" font-weight="600" fill="${PAL.MUTED}">${y}</text>`;
  }
  s += `<line x1="${PAD_L}" y1="${PAD_T + PLOT_H}" x2="${PAD_L + PLOT_W}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
  s += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.24)" stroke-width="1.2"/>`;
  return s;
}
function cellAt(id, x0, y0, w, h, opts = {}) {
  return drawSiliconCell({
    pfx: "s4-", id, x: sx(x0), y: sy(y0 + h), w: sx(x0 + w) - sx(x0), h: sy(y0) - sy(y0 + h),
    pinned: !!opts.pinned, lifted: !!opts.lifted, viol: !!opts.viol,
    coord: opts.coord || `[${x0.toFixed(0)},${(x0 + w).toFixed(0)}]`,
    coordFs: 8.2, badgeSize: id === "D" ? 20 : 24,
  });
}
function drawGhosts() {
  return LECTURE_CELLS.map((c) => `<rect x="${sx(c.x0)}" y="${sy(c.y0 + c.h)}" width="${sx(c.x0 + c.w) - sx(c.x0)}" height="${sy(c.y0) - sy(c.y0 + c.h)}" fill="none" stroke="#94A3B8" stroke-width="1.1" stroke-dasharray="4 3"/>`).join("");
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  if (v === "baseline") {
    const tD = cueTime(scene, "showD", t0 + dur * 0.30);
    const tG = cueTime(scene, "showGaps", t0 + dur * 0.58);
    const kD = smooth(phaseAt(time, tD, tD + 0.8));
    const kG = smooth(phaseAt(time, tG, tG + 0.8));

    let out = drawChrome({
      title: en ? "04 · SPARSE BASELINE & Y-PROJECTION EDGES" : "04 · 稀疏初态与投影建边",
      hud: "W = 20 · d_min = 1",
      hudTone: "yellow",
    });
    out += `<g clip-path="url(#s4-plot-clip)">` + drawGrid();
    if (kG > 0.02) {
      out += `<g opacity="${kG.toFixed(3)}">`;
      for (const [a, b] of [[4, 8], [12, 16]]) {
        out += `<rect x="${sx(a)}" y="${sy(5)}" width="${sx(b) - sx(a)}" height="${sy(2) - sy(5)}" fill="url(#s4-hatch)" stroke="rgba(20,22,26,0.22)" stroke-dasharray="3 3"/>`;
        out += drawCaliperH("s4-", sx(a), sx(b), sy(5.65), "gap=4 (waste 3)", { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER, h: 18, fontSize: 8.6 });
      }
      out += `</g>`;
    }
    out += cellAt("A", 0, 2, 4, 3);
    out += cellAt("B", 8, 2, 4, 3);
    out += cellAt("C", 16, 1, 4, 5);
    out += `<g opacity="${Math.max(0.25, kD).toFixed(3)}">` + cellAt("D", 10, 7, 3, 2, { coord: "y=[7,9]" }) + `</g>`;
    if (kD > 0.02) {
      out += `<g opacity="${kD.toFixed(3)}"><line x1="${sx(0)}" y1="${sy(6.5)}" x2="${sx(22)}" y2="${sy(6.5)}" stroke="${PAL.TEAL}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
      out += `<text x="${sx(20)}" y="${sy(6.72)}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="${PAL.TEAL}">${en ? "y_ov(D, A/B/C) = 0" : "D 与下方行 y_ov = 0"}</text></g>`;
    }
    out += drawCaliperH("s4-", sx(0), sx(20), sy(0.45), "W = 20", { bg: PAL.INK, fg: PAL.YELLOW });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Upper cell D has zero Y-overlap ⇒ zero horizontal edges" : "上方 D 与下方行纵轴脱开 ⇒ 无任何水平约束边", { tone: "good", op: winFade(time, tD, tG) });
    out += floatPill(480, 90, en ? "Acyclic DAG ⇒ single topological sweep solves globally in O(V+E)" : "无反向负权边（DAG）⇒ 单次拓扑扫描 O(V+E) 全局最优", { tone: "dark", op: winFade(time, tG, Infinity) });
    return out;
  }

  if (v === "sweep") {
    const tRow = cueTime(scene, "slideRow", t0 + dur * 0.25);
    const tD = cueTime(scene, "slideD", t0 + dur * 0.56);
    const kR = smooth(phaseAt(time, tRow, tRow + 1.5));
    const kD = smooth(phaseAt(time, tD, tD + 1.4));
    const bx = 8 - 3 * kR, cx = 16 - 6 * kR, dx = 10 - 10 * kD, totW = cx + 4;

    let out = drawChrome({
      title: en ? "04 · TOPOLOGICAL SWEEP & GAP SATURATION" : "04 · 拓扑左推与间距饱和",
      hud: `W = ${totW.toFixed(1)} (−${(20 - totW).toFixed(1)})`,
      hudTone: kR > 0.8 ? "good" : "yellow",
    });
    out += `<g clip-path="url(#s4-plot-clip)">` + drawGrid() + drawGhosts();
    out += cellAt("A", 0, 2, 4, 3);
    out += cellAt("B", bx, 2, 4, 3, { lifted: kR > 0.02 && kR < 0.98 });
    out += cellAt("C", cx, 1, 4, 5, { lifted: kR > 0.02 && kR < 0.98 });
    out += cellAt("D", dx, 7, 3, 2, { lifted: kD > 0.02 && kD < 0.98 });
    out += drawCaliperH("s4-", sx(4), sx(bx), sy(5.65), `g=${(bx - 4).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s4-", sx(bx + 4), sx(cx), sy(5.65), `g=${(cx - bx - 4).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s4-", sx(0), sx(totW), sy(0.45), `W = ${totW.toFixed(1)}`, { bg: PAL.TEAL, fg: "#FFFFFF", border: PAL.TEAL });
    if (kD > 0.05) {
      out += `<line x1="${sx(10)}" y1="${sy(8)}" x2="${sx(dx + 3) + 4}" y2="${sy(8)}" stroke="${PAL.TEAL}" stroke-width="2" stroke-dasharray="4 3" opacity="${kD.toFixed(2)}"/>`;
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Lower row saturates at d_min = 1  ⇒  W: 20 → 14 (−6)" : "下方行间距饱和至 d_min = 1 ⇒ 总宽 20 → 14（节省 6）", { tone: "dark", op: winFade(time, tRow, tD) });
    out += floatPill(480, 90, en ? "Disjoint D glides freely to x = 0 — unaffected by A, B, C" : "脱开单元 D 无前驱约束，直滑至 x = 0，不受 A/B/C 阻挡", { tone: "good", op: winFade(time, tD, Infinity) });
    return out;
  }

  if (v === "pins") {
    const tL = cueTime(scene, "lockB", t0 + dur * 0.25);
    const tDam = cueTime(scene, "damB", t0 + dur * 0.54);
    const kL = smooth(phaseAt(time, tL, tL + 0.8));
    const kDam = smooth(phaseAt(time, tDam, tDam + 1.1));
    const cx = 16 - 3 * kDam, dx = 10 - 10 * kDam, totW = cx + 4;

    let out = drawChrome({
      title: en ? "04 · PINNED MACROS & BLOCKING CHAINS" : "04 · 固定引脚形成的阻挡链",
      hud: `PIN B@8  ·  W = ${totW.toFixed(1)}`,
      hudTone: "yellow",
    });
    out += `<g clip-path="url(#s4-plot-clip)">` + drawGrid() + drawGhosts();
    out += cellAt("A", 0, 2, 4, 3);
    out += cellAt("B", 8, 2, 4, 3, { pinned: kL > 0.2 });
    out += cellAt("C", cx, 1, 4, 5, { lifted: kDam > 0.02 && kDam < 0.98 });
    out += cellAt("D", dx, 7, 3, 2, { lifted: kDam > 0.02 && kDam < 0.98 });
    if (kL > 0.02) {
      out += `<g opacity="${kL.toFixed(3)}">`;
      out += `<line x1="${sx(8)}" y1="${sy(1.4)}" x2="${sx(8)}" y2="${sy(5.8)}" stroke="${PAL.AMBER}" stroke-width="2.6"/>`;
      out += `<rect x="${sx(8) - 34}" y="${sy(6.2) - 10}" width="68" height="20" rx="3" fill="${PAL.AMBER}"/>`;
      out += `<text x="${sx(8)}" y="${sy(6.2) + 4}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="#FFFFFF">LOCK ±8</text>`;
      out += `</g>`;
    }
    out += drawCaliperH("s4-", sx(12), sx(cx), sy(5.65), `g=${(cx - 12).toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s4-", sx(0), sx(totW), sy(0.45), `W = ${totW.toFixed(1)}`, { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Bidirectional pin edges (+8 / −8) lock B strictly at x = 8" : "双向锁边 (+8 / −8) 将 B 的横坐标严格钉死在 x = 8", { tone: "amber", op: winFade(time, tL, tDam) });
    out += floatPill(480, 90, en ? "B blocks downstream C at 13 (W = 17), yet D still reaches 0" : "B 阻塞下游 C 停在 13（总宽 17），但脱开的 D 仍可滑到 0", { tone: "dark", op: winFade(time, tDam, Infinity) });
    return out;
  }

  if (v === "fixedpoint") {
    const tP2 = cueTime(scene, "pass2Zero", t0 + dur * 0.25);
    const tExp = cueTime(scene, "expandG5", t0 + dur * 0.56);
    const kP2 = smooth(phaseAt(time, tP2, tP2 + 0.8));
    const kE = smooth(phaseAt(time, tExp, tExp + 1.2));
    const bx = 5 + 4 * kE, cx = 10 + 8 * kE, totW = cx + 4;

    let out = drawChrome({
      title: en ? "04 · PASS-2 FIXED POINT & RULE EXPANSION" : "04 · 第 2 趟不动点与规则扩张",
      hud: kE > 0.3 ? `d_min=5 · W = ${totW.toFixed(1)}` : "PASS 2: Δ = 0",
      hudTone: kE > 0.3 ? "yellow" : "good",
    });
    out += `<g clip-path="url(#s4-plot-clip)">` + drawGrid() + drawGhosts();
    out += cellAt("A", 0, 2, 4, 3);
    out += cellAt("B", bx, 2, 4, 3, { lifted: kE > 0.02 && kE < 0.98 });
    out += cellAt("C", cx, 1, 4, 5, { lifted: kE > 0.02 && kE < 0.98 });
    out += cellAt("D", 0, 7, 3, 2);
    out += drawCaliperH("s4-", sx(4), sx(bx), sy(5.65), `d=${(bx - 4).toFixed(1)}`, { bg: kE > 0.3 ? PAL.AMBER : PAL.TEAL, fg: "#FFFFFF", border: kE > 0.3 ? PAL.AMBER : PAL.TEAL, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s4-", sx(bx + 4), sx(cx), sy(5.65), `d=${(cx - bx - 4).toFixed(1)}`, { bg: kE > 0.3 ? PAL.AMBER : PAL.TEAL, fg: "#FFFFFF", border: kE > 0.3 ? PAL.AMBER : PAL.TEAL, h: 18, fontSize: 8.8 });
    out += drawCaliperH("s4-", sx(0), sx(totW), sy(0.45), `W = ${totW.toFixed(1)}`, { bg: PAL.INK, fg: PAL.YELLOW });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Pass 2 moves 0 cells: every tight constraint is already saturated" : "第 2 趟位移严格为 0：所有紧约束已取等号饱和（幂等不动点）", { tone: "good", op: winFade(time, tP2, tExp) });
    out += floatPill(480, 90, en ? "Raise d_min → 5: solver expands layout to W = 22 (saved = −2)" : "规则升至 d_min = 5：求解器自动向右扩张至 W = 22（saved = −2）", { tone: "amber", op: winFade(time, tExp, Infinity) });
    return out;
  }

  // ==================== SCENE 5: Y-INVARIANCE & POCKET ====================
  const tPk = cueTime(scene, "yPocket", t0 + dur * 0.25);
  const tLab = cueTime(scene, "labPreview", t0 + dur * 0.72);
  const kP = smooth(phaseAt(time, tPk, tPk + 0.9));

  let out = drawChrome({
    title: en ? "04 · Y-INVARIANCE & RESIDUAL VERTICAL POCKET" : "04 · 纵轴不变性与二维衔接",
    hud: "Δy = 0 · BRIDGE TO 05",
    hudTone: "good",
  });
  out += `<g clip-path="url(#s4-plot-clip)">` + drawGrid();
  if (kP > 0.02) {
    out += `<g opacity="${kP.toFixed(3)}">`;
    out += `<rect x="${sx(0)}" y="${sy(7)}" width="${sx(3) - sx(0)}" height="${sy(5) - sy(7)}" fill="url(#s4-hatch)" stroke="${PAL.AMBER}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    out += `<text x="${sx(1.5)}" y="${sy(6) + 4}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="${PAL.AMBER}">${en ? "Y-pocket" : "垂直空洞"}</text>`;
    out += `<rect x="${sx(0)}" y="${sy(1)}" width="${sx(10) - sx(0)}" height="${sy(0) - sy(1)}" fill="url(#s4-hatch)" stroke="${PAL.AMBER}" stroke-width="1.2" stroke-dasharray="4 3"/>`;
    out += `</g>`;
  }
  out += cellAt("A", 0, 2, 4, 3);
  out += cellAt("B", 5, 2, 4, 3);
  out += cellAt("C", 10, 1, 4, 5);
  out += cellAt("D", 0, 7, 3, 2);
  out += drawCaliperH("s4-", sx(0), sx(14), sy(0.45), "W = 14 · Δy = 0", { bg: PAL.TEAL, fg: "#FFFFFF", border: PAL.TEAL });
  out += `</g>`;
  out += floatPill(480, 90, en ? "1D X-sweep preserves Y, leaving vertical pockets for Lesson 05" : "一维 X 压缩严格保持 Y 不变；垂直空洞留待第 05 课二维压缩", { tone: "amber", op: winFade(time, tPk, tLab) });
  out += floatPill(480, 90, en ? "↓ Below: 3 ECO tickets on a fresh 5-cell bridging layout (U1–U3, V1–V2)" : "↓ 向下滚动完成 3 张 ECO 工单（5 单元双行桥接版图 U1–U3, V1–V2）", { tone: "good", op: winFade(time, tLab, Infinity) });
  return out;
}
