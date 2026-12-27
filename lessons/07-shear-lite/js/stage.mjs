// Pure-function SVG stage renderer for Lesson 07 (Shear / Channel Lite)
// Zero blank opening frame: t = scene.start immediately renders the full base geometry.

import { phaseAt, smooth, interpolate } from "./motion-kit.mjs";
import { pairMargins } from "./model.mjs";

const LEC_BASE = {
  chip: { x0: 0, y0: 0, x1: 24, y1: 10 },
  min_gap: 1,
  objects: [
    { id: "A", x0: 0, y0: 2, x1: 4, y1: 5, kind: "cell" },
    { id: "B", x0: 8, y0: 2, x1: 12, y1: 5, kind: "cell" },
    { id: "C", x0: 16, y0: 1, x1: 20, y1: 6, kind: "cell" },
    { id: "W", x0: 4, y0: 7, x1: 16, y1: 7, kind: "wire", layer: "M1" },
  ],
};

const LAB_PREVIEW = {
  chip: { x0: 0, y0: 0, x1: 22, y1: 10 },
  min_gap: 1,
  objects: [
    { id: "P", x0: 1, y0: 1, x1: 5, y1: 4, kind: "cell" },
    { id: "Q", x0: 6, y0: 1, x1: 10, y1: 3, kind: "cell" },
    { id: "R", x0: 7, y0: 4, x1: 11, y1: 6, kind: "cell" },
    { id: "U", x0: 14, y0: 3, x1: 19, y1: 6, kind: "cell" },
    { id: "M", x0: 2, y0: 8, x1: 9, y1: 8, kind: "wire", layer: "M1" },
  ],
};

const INK = "#172b29";
const MUTED = "#60736d";
const TEAL = "#2d685f";
const TEAL_SOFT = "#e6eee3";
const AMBER = "#b45309";
const AMBER_SOFT = "#fff4e5";
const CRIMSON = "#9f1239";

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? c.time ?? fallback) : fallback;
}

function mapper(maxX = 24, maxY = 10) {
  const padL = 62, padT = 84, padR = 276, padB = 112;
  const W = 960, H = 640;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const sx = (x) => padL + (x / maxX) * plotW;
  const sy = (y) => H - padB - (y / maxY) * plotH;
  return { sx, sy, padL, padT, padR, padB, W, H, plotW, plotH, maxX, maxY };
}

function drawGrid(m, lang) {
  const isEn = lang === "en";
  let s = `<rect x="0" y="0" width="960" height="640" fill="#fcfcf8"/>`;
  s += `<rect x="${m.padL}" y="${m.padT}" width="${m.plotW}" height="${m.plotH}" fill="#f8faf5" stroke="#cdd6cb" stroke-width="1.2"/>`;
  for (let x = 0; x <= m.maxX; x += 2) {
    const px = m.sx(x);
    s += `<line x1="${px}" y1="${m.padT}" x2="${px}" y2="${m.sy(0)}" stroke="#e3e8df" stroke-width="1"/>`;
    s += `<text x="${px}" y="${m.sy(0) + 20}" text-anchor="middle" font-size="11.5" fill="${MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= m.maxY; y += 1) {
    const py = m.sy(y);
    s += `<line x1="${m.padL}" y1="${py}" x2="${m.sx(m.maxX)}" y2="${py}" stroke="${y === 0 ? "#9bb0a7" : "#eaeede"}" stroke-width="${y === 0 ? 1.4 : 1}"/>`;
    s += `<text x="${m.padL - 10}" y="${py + 4}" text-anchor="end" font-size="11.5" fill="${MUTED}">${y}</text>`;
  }
  s += `<text x="${m.padL + m.plotW / 2}" y="${m.sy(0) + 39}" text-anchor="middle" font-size="12" fill="${MUTED}">${isEn ? "X coordinate" : "X 坐标"}</text>`;
  s += `<text x="${m.padL - 36}" y="${m.padT + m.plotH / 2}" text-anchor="middle" font-size="12" fill="${MUTED}" transform="rotate(-90 ${m.padL - 36} ${m.padT + m.plotH / 2})">${isEn ? "Y coordinate" : "Y 坐标"}</text>`;
  return s;
}

function drawObjects(m, objects, opts = {}) {
  let s = "";
  for (const o of objects) {
    const dy = opts.offsets?.[o.id] ?? 0;
    const isHi = opts.highlight?.includes(o.id);
    const isSkip = opts.dim?.includes(o.id);
    const isBad = opts.bad?.includes(o.id);
    const opacity = isSkip ? 0.38 : 1;
    const stroke = isBad ? CRIMSON : isHi ? AMBER : TEAL;
    const fill = isBad ? "#fdecef" : isHi ? AMBER_SOFT : TEAL_SOFT;

    if (o.kind === "wire") {
      const y0 = o.y0 + dy;
      const py = m.sy(y0);
      const px0 = m.sx(o.x0), px1 = m.sx(o.x1);
      if (dy !== 0) {
        // Ghost original wire position
        s += `<line x1="${px0}" y1="${m.sy(o.y0)}" x2="${px1}" y2="${m.sy(o.y0)}" stroke="${MUTED}" stroke-width="2" stroke-dasharray="4 4" opacity="0.45"/>`;
      }
      s += `<g opacity="${opacity}">`;
      s += `<line x1="${px0}" y1="${py}" x2="${px1}" y2="${py}" stroke="${stroke}" stroke-width="${isHi ? 5.5 : 4.2}" stroke-linecap="round"/>`;
      s += `<circle cx="${px0}" cy="${py}" r="4.5" fill="${stroke}"/>`;
      s += `<circle cx="${px1}" cy="${py}" r="4.5" fill="${stroke}"/>`;
      s += `<text x="${(px0 + px1) / 2}" y="${py - 11}" text-anchor="middle" font-size="13" font-weight="700" fill="${stroke}">${o.id} · M1 (${o.x0}..${o.x1}, y=${y0.toFixed(dy % 1 ? 1 : 0)})</text>`;
      s += `</g>`;
    } else {
      const y0 = o.y0 + dy, y1 = o.y1 + dy;
      const rx = m.sx(o.x0), ry = m.sy(y1), rw = m.sx(o.x1) - rx, rh = m.sy(y0) - ry;
      if (dy !== 0) {
        s += `<rect x="${rx}" y="${m.sy(o.y1)}" width="${rw}" height="${rh}" rx="5" fill="none" stroke="${MUTED}" stroke-dasharray="4 4" opacity="0.45"/>`;
      }
      s += `<g opacity="${opacity}">`;
      s += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="${isHi ? 2.6 : 2}"/>`;
      s += `<text x="${rx + rw / 2}" y="${ry + rh / 2 + 1}" text-anchor="middle" font-size="17" font-weight="750" fill="${INK}">${o.id}</text>`;
      s += `<text x="${rx + rw / 2}" y="${ry + rh / 2 + 19}" text-anchor="middle" font-size="11" fill="${MUTED}">x:${o.x0}..${o.x1}</text>`;
      s += `</g>`;
    }
  }
  return s;
}

function drawBand(m, xLo, xHi, label, alpha = 1) {
  const bx = m.sx(xLo), bw = Math.max(2, m.sx(xHi) - bx);
  return `<g opacity="${alpha}">
    <rect x="${bx}" y="${m.padT}" width="${bw}" height="${m.plotH}" fill="rgba(180,83,9,0.10)"/>
    <line x1="${bx}" y1="${m.padT}" x2="${bx}" y2="${m.sy(0)}" stroke="${AMBER}" stroke-width="2" stroke-dasharray="6 4"/>
    <line x1="${bx + bw}" y1="${m.padT}" x2="${bx + bw}" y2="${m.sy(0)}" stroke="${AMBER}" stroke-width="2" stroke-dasharray="6 4"/>
    <rect x="${bx + bw / 2 - 58}" y="${m.padT - 26}" width="116" height="22" rx="4" fill="${AMBER_SOFT}" stroke="${AMBER}" stroke-width="1"/>
    <text x="${bx + bw / 2}" y="${m.padT - 11}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${AMBER}">${label}</text>
  </g>`;
}

function drawNotes(title, lines) {
  const x = 716, y = 112;
  let s = `<g class="stage-side">
    <text x="${x}" y="${y}" font-size="15" font-weight="700" fill="${INK}">${title}</text>
    <line x1="${x}" y1="${y + 12}" x2="928" y2="${y + 12}" stroke="#d8dfd6" stroke-width="1"/>`;
  lines.forEach((ln, i) => {
    const color = ln.startsWith("!") ? CRIMSON : ln.startsWith("*") ? AMBER : ln.startsWith("+") ? TEAL : "#415650";
    const text = /^[!*+]/.test(ln) ? ln.slice(1) : ln;
    s += `<text x="${x}" y="${y + 38 + i * 26}" font-size="13" font-weight="${/^[!*+]/.test(ln) ? 650 : 450}" fill="${color}">${text}</text>`;
  });
  s += `</g>`;
  return s;
}

export function renderScene(scene, time, state, data) {
  const lang = data?.lang || "zh";
  const isEn = lang === "en";
  const t0 = scene.start ?? 0;
  const dur = Math.max(0.5, (scene.end ?? 10) - t0);
  const k = scene.key;

  const isLab = k === "to-lab";
  const m = mapper(isLab ? 22 : 24, 10);
  let svg = drawGrid(m, lang);

  // Scene title bar top-left
  svg += `<text x="${m.padL}" y="42" font-size="20" font-weight="750" fill="${INK}">${scene.title || k}</text>`;
  svg += `<text x="${m.padL}" y="62" font-size="12.5" fill="${MUTED}">${isLab ? (isEn ? "Transfer chip · 4 cells + wire M" : "迁移实验新芯片 · 4 单元 + 导线 M") : (isEn ? "Official instance · tiny_compact.json (min_gap = 1)" : "官方算例 · tiny_compact.json（min_gap = 1）")}</text>`;

  if (k === "why-shear") {
    const tSweep = cueTime(scene, "sweepBand", t0 + dur * 0.45);
    const tNudge = cueTime(scene, "nudgePreview", t0 + dur * 0.72);
    const uBand = smooth(phaseAt(time, tSweep, tSweep + 1.8));
    const uNudge = smooth(phaseAt(time, tNudge, tNudge + 1.6));
    const bx0 = interpolate(1, 7, uBand);
    const bx1 = interpolate(7, 13, uBand);
    if (uBand > 0.02) svg += drawBand(m, bx0, bx1, `[${Math.round(bx0)}, ${Math.round(bx1)}]`, Math.min(1, uBand * 1.4));
    const dy = uNudge * 0.85 * Math.sin(uNudge * Math.PI);
    svg += drawObjects(m, LEC_BASE.objects, {
      highlight: uBand > 0.7 ? ["B", "W"] : [],
      offsets: uNudge > 0 ? { B: dy, W: dy } : {},
    });
    svg += drawNotes(isEn ? "1 · Local Channel Shear" : "1 · 局部通道剪切", [
      isEn ? "Keep outer cells still" : "外侧单元不动",
      isEn ? "Pick window [x_lo, x_hi]" : "划定横轴窗口 [x_lo, x_hi]",
      isEn ? "Shift vertically by Δy" : "纵向整体平移 Δy",
      uBand > 0.7 ? (isEn ? "*Checks B and wire W" : "*同时扫到 B 与导线 W") : (isEn ? "Faster than full re-compact" : "比全芯片重压缩更轻量"),
    ]);
  } else if (k === "hit-rule") {
    const tShow = cueTime(scene, "showBand", t0 + dur * 0.25);
    const tSkipA = cueTime(scene, "skipA", t0 + dur * 0.55);
    const tSkipC = cueTime(scene, "skipC", t0 + dur * 0.76);
    const uBand = smooth(phaseAt(time, tShow - 0.5, tShow + 1.2));
    const dim = [];
    if (time >= tSkipA) dim.push("A");
    if (time >= tSkipC) dim.push("C");
    svg += drawBand(m, 7, 13, "(7, 13)", 0.35 + 0.65 * uBand);
    svg += drawObjects(m, LEC_BASE.objects, { dim, highlight: time >= tSkipA ? ["B"] : [] });
    svg += drawNotes(isEn ? "2 · Overlap Rule" : "2 · 开区间相交规则", [
      isEn ? "Skip if x1 ≤ x_lo" : "跳过：x1 ≤ x_lo",
      isEn ? "Skip if x0 ≥ x_hi" : "跳过：x0 ≥ x_hi",
      time >= tSkipA ? (isEn ? "+A: x1=4 ≤ 7 (skip)" : "+A：x1=4 ≤ 7（跳过）") : (isEn ? "A: [0, 4]" : "A：[0, 4]"),
      time >= tSkipC ? (isEn ? "+C: x0=16 ≥ 13 (skip)" : "+C：x0=16 ≥ 13（跳过）") : (isEn ? "C: [16, 20]" : "C：[16, 20]"),
      isEn ? "*Strict open band (7, 13)" : "*严格开区间 (7, 13)",
    ]);
  } else if (k === "wire-surprise") {
    const tW = cueTime(scene, "highlightW", t0 + dur * 0.32);
    const tShift = cueTime(scene, "shiftBW", t0 + dur * 0.62);
    const uShift = smooth(phaseAt(time, tShift, tShift + 1.8));
    const hi = [];
    if (time >= tW) hi.push("W");
    if (time >= tShift) hi.push("B");
    svg += drawBand(m, 7, 13, "(7, 13)  Δy=+1", 1);
    svg += drawObjects(m, LEC_BASE.objects, {
      highlight: hi,
      dim: ["A", "C"],
      offsets: { B: uShift, W: uShift },
    });
    if (uShift > 0.85) {
      svg += `<rect x="${m.sx(4)}" y="${m.sy(8.8)}" width="210" height="24" rx="5" fill="${AMBER_SOFT}" stroke="${AMBER}"/>`;
      svg += `<text x="${m.sx(4) + 105}" y="${m.sy(8.8) + 16}" text-anchor="middle" font-size="12" font-weight="700" fill="${AMBER}">moved = ["B", "W"] !</text>`;
    }
    svg += drawNotes(isEn ? "3 · Wire Side-Effect" : "3 · 导线被误卷入", [
      isEn ? "Call: shear(7, 13, +1)" : "调用：shear(7, 13, +1)",
      isEn ? "*W spans [4, 16] → hits!" : "*W 跨 [4, 16] → 命中！",
      uShift > 0.1 ? (isEn ? "+B: y 2..5 → 3..6" : "+B：y 2..5 → 3..6") : (isEn ? "B: [8, 12], y 2..5" : "B：[8, 12]，y 2..5"),
      uShift > 0.1 ? (isEn ? "!W: y 7 → 8 (dragged)" : "!W：y 7 → 8（被拽走）") : (isEn ? "W: [4, 16], y = 7" : "W：[4, 16]，y = 7"),
    ]);
  } else if (k === "legality") {
    const tBound = cueTime(scene, "boundaryBand", t0 + dur * 0.25);
    const tMar = cueTime(scene, "showMargins", t0 + dur * 0.55);
    const uBound = smooth(phaseAt(time, tBound, tBound + 1.2));
    const uShift = smooth(phaseAt(time, tBound + 0.8, tBound + 2.2));
    svg += drawBand(m, 12, 16, "(12, 16)  Δy=+1", 0.4 + 0.6 * uBound);
    svg += drawObjects(m, LEC_BASE.objects, {
      highlight: ["W"],
      dim: ["A", "B", "C"],
      offsets: { W: uShift },
    });
    if (time >= tMar) {
      // Show signed margins between B-C
      const px = (m.sx(12) + m.sx(16)) / 2;
      const py = m.sy(3.5);
      svg += `<line x1="${m.sx(12)}" y1="${py}" x2="${m.sx(16)}" y2="${py}" stroke="${TEAL}" stroke-width="2"/>`;
      svg += `<rect x="${px - 36}" y="${py - 12}" width="72" height="22" rx="4" fill="${TEAL_SOFT}" stroke="${TEAL}"/>`;
      svg += `<text x="${px}" y="${py + 3}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${TEAL}">+3 OK</text>`;
    }
    svg += drawNotes(isEn ? "4 · Edge & Legality" : "4 · 边界与合法性复核", [
      isEn ? "B ends at x=12 → skip" : "B 止于 x=12 → 跳过",
      isEn ? "C starts at x=16 → skip" : "C 始于 x=16 → 跳过",
      isEn ? "*Only W moves!" : "*只有 W 移动！",
      isEn ? "Always re-check spacing" : "剪切后必重验间距",
      isEn ? "No auto jogs in lite API" : "教学版不自动插弯折",
    ]);
  } else {
    // to-lab handoff preview
    const tGoal = cueTime(scene, "highlightGoal", t0 + dur * 0.45);
    const hi = time >= tGoal ? ["R", "M"] : ["Q", "R"];
    // Top rail warning line y=8
    svg += `<line x1="${m.padL}" y1="${m.sy(9)}" x2="${m.sx(22)}" y2="${m.sy(9)}" stroke="${CRIMSON}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
    svg += `<text x="${m.padL + 8}" y="${m.sy(9) - 6}" font-size="11" font-weight="700" fill="${CRIMSON}">${isEn ? "Top rail forbidden (M.y ≤ 8)" : "顶轨禁区（M.y ≤ 8）"}</text>`;
    svg += drawObjects(m, LAB_PREVIEW.objects, { highlight: hi });
    svg += drawNotes(isEn ? "5 · Lab Goal" : "5 · 实验任务预告", [
      isEn ? "+Gap(Q, R): 1 → ≥ 2" : "+Q–R 间距：1 → ≥ 2",
      isEn ? "Keep P & U fixed" : "保持 P 与 U 不动",
      isEn ? "!Wire M must stay ≤ 8" : "!导线 M 不得超过 8",
      isEn ? "All cells legal in chip" : "全部单元合法且不越界",
    ]);
  }

  return svg;
}
