// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 06 (Wire Stretching & Jogs).
import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE } from "./model.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawCaliperH, textW } from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = 88, PAD_T = 112, PLOT_W = 796, PLOT_H = 382;
const MAX_X = 20, MAX_Y = 12;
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
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s6-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}
function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s6-");
  s += `<defs><clipPath id="s6-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s6-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26), hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s6-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}
function drawGrid() {
  let s = "";
  for (let x = 0; x <= MAX_X; x += 2) {
    const px = sx(x);
    s += `<line x1="${px.toFixed(1)}" y1="${PAD_T}" x2="${px.toFixed(1)}" y2="${PAD_T + PLOT_H}" stroke="${x % 4 === 0 ? PAL.GRID : PAL.GRID_SOFT}"/>`;
    if (x % 2 === 0) s += `<text x="${px.toFixed(1)}" y="${PAD_T + PLOT_H + 18}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" fill="${PAL.MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= MAX_Y; y += 2) {
    const py = sy(y);
    s += `<line x1="${PAD_L}" y1="${py.toFixed(1)}" x2="${PAD_L + PLOT_W}" y2="${py.toFixed(1)}" stroke="${PAL.GRID_SOFT}"/>`;
    s += `<text x="${PAD_L - 10}" y="${(py + 3.4).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.6" fill="${PAL.MUTED}">${y}</text>`;
  }
  s += `<line x1="${PAD_L}" y1="${PAD_T + PLOT_H}" x2="${PAD_L + PLOT_W}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;
  s += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + PLOT_H}" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;
  return s;
}
function drawWirePts(pts, col = PAL.INK, w = 5.5) {
  const d = pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");
  let s = `<polyline points="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="square"/>`;
  for (const [x, y] of pts) {
    s += `<circle cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="4.5" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.4"/>`;
  }
  return s;
}
function drawCells(bTop = 5, violB = false) {
  const c = LECTURE.cells;
  return drawSiliconCell({ pfx: "s6-", id: "A", x: sx(c.A[0]), y: sy(c.A[3]), w: sx(c.A[2]) - sx(c.A[0]), h: sy(c.A[1]) - sy(c.A[3]), coord: "[0,4]" }) +
    drawSiliconCell({ pfx: "s6-", id: "B", x: sx(c.B[0]), y: sy(bTop), w: sx(c.B[2]) - sx(c.B[0]), h: sy(c.B[1]) - sy(bTop), viol: violB, coord: `top=${bTop.toFixed(1)}` }) +
    drawSiliconCell({ pfx: "s6-", id: "C", x: sx(c.C[0]), y: sy(c.C[3]), w: sx(c.C[2]) - sx(c.C[0]), h: sy(c.C[1]) - sy(c.C[3]), coord: "[10,14]" });
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  if (v === "overhang") {
    const tOh = cueTime(scene, "showOverhang", t0 + dur * 0.25);
    const tTr = cueTime(scene, "trimEnd", t0 + dur * 0.65);
    const kO = smooth(phaseAt(time, tOh, tOh + 0.8));
    let out = drawChrome({ title: en ? "06 · +2 WIRE OVERHANG AFTER COMPACTION" : "06 · 压缩后的 +2 导线悬空", hud: "BBOX_WIRE: 16×6 = 96", hudTone: "yellow" });
    out += `<g clip-path="url(#s6-plot-clip)">` + drawGrid();
    out += `<rect x="${sx(14)}" y="${sy(7.5)}" width="${sx(16) - sx(14)}" height="${sy(1) - sy(7.5)}" fill="rgba(242,226,5,${(0.18 + 0.1 * kO).toFixed(2)})" stroke="${PAL.AMBER}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
    out += drawCells(5);
    out += drawWirePts([[4, 7], [16, 7]], PAL.INK, 6);
    out += drawCaliperH("s6-", sx(14), sx(16), sy(8.6), en ? "+2 overhang" : "+2 悬空", { bg: PAL.AMBER, fg: "#FFFFFF", border: PAL.AMBER });
    out += drawCaliperH("s6-", sx(0), sx(16), sy(0.45), "bbox_wire W = 16 (area 96)", { bg: PAL.INK, fg: PAL.YELLOW });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Fixed wire stranded at x=16 pins bbox_wire at 16×6 = 96" : "固定导线停在 x=16，含线包围盒被卡在 16×6 = 96", { tone: "amber", op: winFade(time, tOh, tTr) });
    out += floatPill(480, 90, en ? "Next: trim endpoint back to x = 14 to recover the lost width" : "下一步：把导线右端修回 x = 14，拿回 2 格面积损失", { tone: "dark", op: winFade(time, tTr, Infinity) });
    return out;
  }

  if (v === "refit") {
    const tPb = cueTime(scene, "pullBack", t0 + dur * 0.2);
    const tCl = cueTime(scene, "checkClear", t0 + dur * 0.55);
    const kP = smooth(phaseAt(time, tPb, tPb + 1.2));
    const rx = 16 - 2 * kP;
    let out = drawChrome({ title: en ? "06 · TRIMMING & STRAIGHT CLEARANCE CHECK" : "06 · 修齐边界与直连净空核验", hud: `WL = ${(rx - 4).toFixed(1)} · AREA = ${(rx * 6).toFixed(0)}`, hudTone: kP > 0.7 ? "good" : "yellow" });
    out += `<g clip-path="url(#s6-plot-clip)">` + drawGrid();
    out += drawCells(5);
    out += `<line x1="${sx(14)}" y1="${sy(7)}" x2="${sx(16)}" y2="${sy(7)}" stroke="#94A3B8" stroke-width="3" stroke-dasharray="4 4"/>`;
    out += drawWirePts([[4, 7], [rx, 7]], PAL.TEAL, 6);
    if (kP > 0.2) {
      out += `<line x1="${sx(7)}" y1="${sy(5)}" x2="${sx(7)}" y2="${sy(7)}" stroke="${PAL.TEAL}" stroke-width="2.4" stroke-dasharray="3 2"/>`;
      out += `<rect x="${sx(7) + 8}" y="${sy(6) - 11}" width="112" height="22" rx="3" fill="${PAL.TEAL}"/>`;
      out += `<text x="${sx(7) + 64}" y="${sy(6) + 4}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="#FFFFFF">clr = 2 ≥ 1 ✓</text>`;
    }
    out += drawCaliperH("s6-", sx(0), sx(rx), sy(0.45), `W = ${rx.toFixed(1)}  ·  bbox_wire = ${(rx * 6).toFixed(0)}`, { bg: PAL.TEAL, fg: "#FFFFFF", border: PAL.TEAL });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Trimming x=16→14 shrinks WL 12→10 and bbox_wire 96→84" : "端点 16→14 修齐后，线长 12→10，含线面积 96→84", { tone: "good", op: winFade(time, tPb, tCl) });
    out += floatPill(480, 90, en ? "Clearance 7 − 5 = 2 ≥ d_min (1) ⇒ straight wire is legal!" : "垂直净空 7 − 5 = 2 ≥ 1 ⇒ 无需弯折即完全合法！", { tone: "dark", op: winFade(time, tCl, Infinity) });
    return out;
  }

  if (v === "collision") {
    const tG = cueTime(scene, "growB", t0 + dur * 0.22);
    const tH = cueTime(scene, "hitB", t0 + dur * 0.55);
    const kG = smooth(phaseAt(time, tG, tG + 1.3));
    const bTop = 5 + 3 * kG;
    const hit = bTop > 6.2;
    let out = drawChrome({ title: en ? "06 · BLOCKER GROWTH & WIRE COLLISION" : "06 · 障碍抬高引发导线碰撞", hud: `clr = ${(7 - bTop).toFixed(1)} ${hit ? "✗" : "✓"}`, hudTone: hit ? "bad" : "yellow" });
    out += `<g clip-path="url(#s6-plot-clip)">` + drawGrid();
    out += drawCells(bTop, hit);
    out += drawWirePts([[4, 7], [14, 7]], hit ? PAL.CRIMSON : PAL.INK, 6);
    if (hit) {
      out += `<rect x="${sx(5)}" y="${sy(7.35)}" width="${sx(9) - sx(5)}" height="${sy(6.65) - sy(7.35)}" fill="url(#s6-viol)" stroke="${PAL.CRIMSON}" stroke-width="2"/>`;
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Cell B grows taller to y = 8 for drive strength" : "单元 B 因驱动增强长高到 y = 8", { tone: "amber", op: winFade(time, tG, tH) });
    out += floatPill(480, 90, en ? "Straight wire slices through B: clearance = 7 − 8 = −1!" : "直线导线穿透 B：垂直净空 = 7 − 8 = −1！", { tone: "bad", op: winFade(time, tH, Infinity) });
    return out;
  }

  if (v === "jog") {
    const tD = cueTime(scene, "addDetour", t0 + dur * 0.22);
    const tV = cueTime(scene, "showVerts", t0 + dur * 0.55);
    const kD = smooth(phaseAt(time, tD, tD + 1.3));
    const jy = 7 + 2 * kD;
    const pts = [[4, 7], [4, jy], [10, jy], [10, 7], [14, 7]];
    const wl = 10 + 2 * (jy - 7);
    let out = drawChrome({ title: en ? "06 · ORTHOGONAL JOG & 5-VERTEX LIST" : "06 · 正交弯折 add_jog 与顶点列表", hud: `WL = ${wl.toFixed(1)} (+${(2 * (jy - 7)).toFixed(1)})`, hudTone: kD > 0.8 ? "good" : "yellow" });
    out += `<g clip-path="url(#s6-plot-clip)">` + drawGrid();
    out += drawCells(8, kD < 0.3);
    out += `<line x1="${sx(4)}" y1="${sy(7)}" x2="${sx(10)}" y2="${sy(7)}" stroke="#94A3B8" stroke-width="2" stroke-dasharray="4 4"/>`;
    out += drawWirePts(pts, kD > 0.6 ? PAL.TEAL : PAL.INK, 6);
    if (kD > 0.5) {
      for (const [x, y, lbl] of [[4, 9, "(4,9)"], [10, 9, "(10,9)"], [14, 7, "(14,7)"]]) {
        out += `<text x="${sx(x)}" y="${sy(y) - 12}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="${PAL.TEAL_DEEP}">${lbl}</text>`;
      }
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Safe detour height: y = b_top + d_min = 8 + 1 = 9" : "安全绕行高度：y = b_top + d_min = 8 + 1 = 9", { tone: "good", op: winFade(time, tD, tV) });
    out += floatPill(480, 90, "[(4,7), (4,9), (10,9), (10,7), (14,7)]  ·  WL = 14", { tone: "dark", op: winFade(time, tV, Infinity) });
    return out;
  }

  // ==================== SCENE 5: 2·Δy COST & LAB HANDOFF ====================
  const tC = cueTime(scene, "costFormula", t0 + 0.6);
  const tLab = cueTime(scene, "labPreview", t0 + dur * 0.65);
  let out = drawChrome({ title: en ? "06 · EXACT 2·Δy PENALTY & LAB HANDOFF" : "06 · 2·Δy 代价公式与双障碍迁移", hud: "ΔWL = 2·Δy = 4", hudTone: "good" });
  out += `<g clip-path="url(#s6-plot-clip)">` + drawGrid();
  out += drawCells(8, false);
  out += drawWirePts([[4, 7], [4, 9], [10, 9], [10, 7], [14, 7]], PAL.TEAL, 6);
  out += `<text x="${sx(3.3)}" y="${sy(8) + 4}" text-anchor="end" font-family="${PAL.MONO}" font-size="11" font-weight="800" fill="${PAL.AMBER}">+Δy</text>`;
  out += `<text x="${sx(10.7)}" y="${sy(8) + 4}" text-anchor="start" font-family="${PAL.MONO}" font-size="11" font-weight="800" fill="${PAL.AMBER}">+Δy</text>`;
  out += `<rect x="${sx(4)}" y="${sy(11.1)}" width="${sx(14) - sx(4)}" height="42" rx="5" fill="#EEF7F3" stroke="${PAL.TEAL}" stroke-width="1.3"/>`;
  out += `<text x="${sx(9)}" y="${sy(11.1) + 26}" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="700" fill="${PAL.TEAL_DEEP}">WL = 10 + 2·Δy = 10 + 2·2 = 14   (2 extra corners)</text>`;
  out += `</g>`;
  out += floatPill(480, 90, en ? "Single span beats dipping down & climbing again between close blockers" : "相邻双障碍采用单跨绕行，可避免重复付出 2·Δy 竖直代价", { tone: "dark", op: winFade(time, tC, tLab) });
  out += floatPill(480, 90, en ? "↓ Below: 3 ECO tickets on dual-blocker channel (K1, K2)" : "↓ 向下滚动完成 3 张 ECO 工单（双障碍通道 K1, K2）", { tone: "good", op: winFade(time, tLab, Infinity) });
  return out;
}
