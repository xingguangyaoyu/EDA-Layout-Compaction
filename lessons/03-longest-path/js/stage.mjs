// Continuous time-driven 960x640 SVG stage renderer for compaction-lesson05.
// Paper-ink editorial aesthetic matching routing-global-lesson02.
// Every frame is a pure function of `time` (audio clock) — zero internal timers.

import { phaseAt, smooth, interpolate } from "./motion-kit.mjs";
import { LECTURE_CASE, LAB_CASE, solveLongestPath } from "./model.mjs";

const PAPER = "#F4F6F9";
const INK = "#14161A";
const MUTED = "#64748B";
const GRID = "rgba(15,23,42,0.08)";
const RULE = "rgba(15,23,42,0.22)";
const TEAL = "#165E50";
const TEAL_BG = "#E6F5F0";
const AMBER = "#8F470A";
const AMBER_BG = "#FDF6E7";
const CRIMSON = "#C92A2A";
const CRIMSON_BG = "#FDF2F2";

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const LABELS = {
  zh: {
    marginTag: (ch, title) => `${ch} · ${title}`,
    whyShort: "短路径：x_D = 7",
    whyLong: "长路径：x_D = 9",
    whyViolation: "间距违例！缺 2",
    whyGap: (g) => `gap = ${g}`,
    whyOk: "满足间距 ≥ 3",
    whyRule: ["正权边 = 下界约束", "x_v − x_u ≥ w", "汇合点必须取 max"],
    asapTitle: "从左向右松弛 (ASAP)",
    asapInit: "初态：模块先推散",
    asapWave1: "第 1 波：A=2, B=1, E=2",
    asapWaveC: "C = 2 + 7 = 9",
    asapWaveD: "D = max(7, 9) = 9",
    asapWaveE: "E = max(2, 7) = 7",
    asapWidth: "总宽度 T = 22",
    alapTitle: "倒推最晚位置 (ALAP)",
    alapPin: "钉住右墙 T = 22",
    alapWindow: "琥珀条 = 可滑范围",
    alapFormula: ["Slack(u→v) =", "ALAP(v) − ASAP(u) − w", "Slack = 0 → 卡死"],
    critPath: "关键路径 (长 22)",
    critRunner: "次瓶颈 (长 20)",
    critZero: "非关键边缩 0，T 不变",
    critGap: "只差 2 就接管！",
    boundsRule: "上界：x_C − x_A ≤ U",
    boundsFlip: "移项：x_A − x_C ≥ −U",
    boundsNeg: (u, cw) => `环权 = 7 − ${u} = ${cw}`,
    boundsBF: "有回边 → 需 Bellman-Ford",
    cycleZero: "U = 7：环权刚好 = 0",
    cyclePos: (u, cw) => `U = ${u}：正权环 +${cw} > 0`,
    cycleInfeas: "物理无解：≥7 与 ≤5 矛盾",
    cycleIter: "第 7 轮仍刷新距离",
    handoffTitle: "实验新芯片 · 6 模块",
    handoffWidth: "当前宽 26 → 目标 ≤ 21",
    handoffBudget: "改造预算：≤ 3 次",
    handoffGo: "↓ 在下方实验动手平衡双瓶颈",
    axisLabel: "x 坐标",
    pinned: "卡死",
    slack: "Slack",
    span: "跨度",
    lower: "下界 ≥ 7",
    upper: (u) => `上界 ≤ ${u}`,
    iterLbl: "BF 轮次",
    loopLbl: "环权",
  },
  en: {
    marginTag: (ch, title) => `${ch} · ${title}`,
    whyShort: "Short path: x_D = 7",
    whyLong: "Long path: x_D = 9",
    whyViolation: "Gap violated! (−2)",
    whyGap: (g) => `gap = ${g}`,
    whyOk: "Spacing ≥ 3 OK",
    whyRule: ["Forward edge = lower bound", "x_v − x_u ≥ w", "Merges must take max"],
    asapTitle: "Left-to-right sweep (ASAP)",
    asapInit: "Start loose, pack left",
    asapWave1: "Wave 1: A=2, B=1, E=2",
    asapWaveC: "C = 2 + 7 = 9",
    asapWaveD: "D = max(7, 9) = 9",
    asapWaveE: "E = max(2, 7) = 7",
    asapWidth: "Total width T = 22",
    alapTitle: "Backward sweep (ALAP)",
    alapPin: "Pin right wall T = 22",
    alapWindow: "Amber bar = legal slack",
    alapFormula: ["Slack(u→v) =", "ALAP(v) − ASAP(u) − w", "Slack = 0 → locked"],
    critPath: "Critical path (len 22)",
    critRunner: "Runner-up (len 20)",
    critZero: "Shrinking E keeps T = 22",
    critGap: "Only 2 behind!",
    boundsRule: "Upper: x_C − x_A ≤ U",
    boundsFlip: "Flip: x_A − x_C ≥ −U",
    boundsNeg: (u, cw) => `Loop = 7 − ${u} = ${cw}`,
    boundsBF: "Cycle → Bellman-Ford",
    cycleZero: "U = 7: loop weight = 0",
    cyclePos: (u, cw) => `U = ${u}: cycle +${cw} > 0`,
    cycleInfeas: "Infeasible: ≥ 7 and ≤ 5",
    cycleIter: "Round 7 still updates!",
    handoffTitle: "Lab chip · 6 cells",
    handoffWidth: "Width 26 → target ≤ 21",
    handoffBudget: "Budget: ≤ 3 fixes",
    handoffGo: "↓ Balance both bottlenecks in the lab",
    axisLabel: "x position",
    pinned: "locked",
    slack: "slack",
    span: "span",
    lower: "need ≥ 7",
    upper: (u) => `cap ≤ ${u}`,
    iterLbl: "BF round",
    loopLbl: "loop",
  },
};

function cueMap(scene) {
  const map = {};
  for (const c of scene.cues || []) map[c.action] = c.from;
  return map;
}

function makeProg(scene, time) {
  const cues = cueMap(scene);
  const at = (name, fallbackFrac = 0) =>
    cues[name] != null ? cues[name] : scene.start + (scene.end - scene.start) * fallbackFrac;
  const p = (name, dur = 0.9, fallbackFrac = 0) => phaseAt(time, at(name, fallbackFrac), at(name, fallbackFrac) + dur);
  const ps = (name, dur = 0.9, fallbackFrac = 0) => smooth(p(name, dur, fallbackFrac));
  return { at, p, ps, cues };
}

function sharedDefs() {
  return `
  <defs>
    <pattern id="hatch-red" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="${CRIMSON_BG}"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="${CRIMSON}" stroke-width="2" stroke-opacity="0.45"/>
    </pattern>
    <pattern id="hatch-amber" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="${AMBER_BG}"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="${AMBER}" stroke-width="1.6" stroke-opacity="0.35"/>
    </pattern>
    <marker id="mk-ink" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0.8 L7,4 L0,7.2 Z" fill="${INK}"/>
    </marker>
    <marker id="mk-teal" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0.8 L7,4 L0,7.2 Z" fill="${TEAL}"/>
    </marker>
    <marker id="mk-amber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0.8 L7,4 L0,7.2 Z" fill="${AMBER}"/>
    </marker>
    <marker id="mk-crimson" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0.8 L7,4 L0,7.2 Z" fill="${CRIMSON}"/>
    </marker>
    <marker id="mk-muted" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
      <path d="M0,0.8 L7,4 L0,7.2 Z" fill="#8b9993"/>
    </marker>
  </defs>`;
}

function marginNote(title, lines, x = 738, y = 84) {
  let out = `<g>
    <text x="${x}" y="${y}" font-size="12.5" font-weight="600" fill="${MUTED}">${title}</text>
    <line x1="${x}" y1="${y + 10}" x2="928" y2="${y + 10}" stroke="${RULE}" stroke-width="1"/>`;
  let cy = y + 36;
  for (const item of lines) {
    if (!item || item.op === 0) continue;
    if (item.gap) { cy += item.gap; continue; }
    const op = item.op == null ? 1 : r2(item.op);
    if (op <= 0.02) continue;
    const fill = item.color || INK;
    const wt = item.bold ? 700 : 400;
    const sz = item.size || 14.5;
    out += `<text x="${x}" y="${cy}" font-size="${sz}" font-weight="${wt}" fill="${fill}" opacity="${op}">${item.text}</text>`;
    cy += item.lh || 25;
  }
  out += `</g>`;
  return out;
}

function layoutRuler(ox, y, maxX, scale, step = 2, label = "") {
  let out = `<line x1="${ox}" y1="${y}" x2="${r1(ox + maxX * scale)}" y2="${y}" stroke="${INK}" stroke-width="1.4"/>`;
  for (let x = 0; x <= maxX; x += step) {
    const px = r1(ox + x * scale);
    out += `<line x1="${px}" y1="${y - 4}" x2="${px}" y2="${y + 5}" stroke="${MUTED}" stroke-width="1.1"/>`;
    out += `<text x="${px}" y="${y + 20}" text-anchor="middle" font-size="11.5" fill="${MUTED}" style="font-variant-numeric:tabular-nums">${x}</text>`;
  }
  if (label) {
    out += `<text x="${r1(ox + maxX * scale)}" y="${y + 36}" text-anchor="end" font-size="11" fill="${MUTED}">${label}</text>`;
  }
  return out;
}

function drawGridBg(ox, oyTop, oyBot, maxX, scale, step = 2) {
  let out = "";
  for (let x = 0; x <= maxX; x += step) {
    const px = r1(ox + x * scale);
    out += `<line x1="${px}" y1="${oyTop}" x2="${px}" y2="${oyBot}" stroke="${GRID}" stroke-width="1"/>`;
  }
  return out;
}

function drawCell(px, py, pw, ph, id, sub, opts = {}) {
  const stroke = opts.stroke || TEAL;
  const fill = opts.fill || "#f7faf6";
  const op = opts.opacity == null ? 1 : r2(opts.opacity);
  const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : "";
  const sw = opts.sw || 2;
  const bar = opts.noBar ? "" : `<rect x="${r1(px)}" y="${r1(py)}" width="5" height="${r1(ph)}" rx="2" fill="${stroke}" opacity="${op}"/>`;
  return `<g opacity="${op}">
    <rect x="${r1(px)}" y="${r1(py)}" width="${r1(pw)}" height="${r1(ph)}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>
    ${bar}
    <text x="${r1(px + pw / 2 + 2)}" y="${r1(py + ph / 2 - (sub ? 2 : -5))}" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">${id}</text>
    ${sub ? `<text x="${r1(px + pw / 2 + 2)}" y="${r1(py + ph / 2 + 15)}" text-anchor="middle" font-size="11.5" fill="${MUTED}" style="font-variant-numeric:tabular-nums">${sub}</text>` : ""}
  </g>`;
}

// ---------------------------------------------------------------------------
// Scene 1: Why shortest path breaks (real counter-example on cell D)
// ---------------------------------------------------------------------------
function viewWhy(scene, time, L) {
  const { ps, p } = makeProg(scene, time);
  const ox = 72, scale = 24, maxX = 24;
  const rowY = [110, 224];
  const cellH = 66;

  const pIntro = ps("introD", 0.7, 0.05);
  const pA = ps("fromA", 0.85, 0.22);
  const pB = ps("fromB", 0.85, 0.36);
  const pShort = ps("shortMove", 1.1, 0.50);
  const pViol = ps("violation", 0.7, 0.62);
  const pFix = ps("fixMax", 1.1, 0.78);

  // D starts at 13 (loose), slides left to 7 on shortMove, then settles right to 9 on fixMax.
  const xD = interpolate(interpolate(13, 7, pShort), 9, pFix);
  const gap = xD - 6;

  let out = drawGridBg(ox, 88, 390, maxX, scale, 2);
  out += layoutRuler(ox, 390, maxX, scale, 2, L.axisLabel);

  // Left boundary S = 0
  out += `<line x1="${ox}" y1="88" x2="${ox}" y2="390" stroke="${INK}" stroke-width="2.2"/>
          <text x="${ox}" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}">S = 0</text>`;

  // Fixed A (x=2, w=4) and B (x=1, w=5)
  out += drawCell(ox + 2 * scale, rowY[0], 4 * scale, cellH, "A", "x=2, w=4", { stroke: TEAL, fill: TEAL_BG });
  out += drawCell(ox + 1 * scale, rowY[1], 5 * scale, cellH, "B", "x=1, w=5", { stroke: TEAL, fill: TEAL_BG });

  // Required spacing halo right of B (6..9)
  const haloOp = clamp01(pB * 0.9);
  if (haloOp > 0.02) {
    out += `<rect x="${r1(ox + 6 * scale)}" y="${rowY[1]}" width="${r1(3 * scale)}" height="${cellH}" rx="4"
      fill="url(#hatch-amber)" stroke="${AMBER}" stroke-width="1.4" stroke-dasharray="4 3" opacity="${r2(haloOp * (1 - pFix * 0.55))}"/>`;
  }

  // Competing projection lines (fade A+5 label away once violation callout appears so zero text collision)
  if (pA > 0.02) {
    const endX = interpolate(ox + 6 * scale, ox + 7 * scale, pA);
    out += `<g opacity="${r2(pA * (1 - 0.85 * pViol) * (1 - 0.55 * pFix))}">
      <line x1="${ox + 6 * scale}" y1="${rowY[0] + cellH}" x2="${endX}" y2="${rowY[1] - 10}" stroke="${AMBER}" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#mk-amber)"/>
      <text x="${ox + 5.1 * scale}" y="${rowY[0] + cellH + 20}" text-anchor="end" font-size="12" font-weight="700" fill="${AMBER}">A+5 = 7</text>
    </g>`;
  }
  if (pB > 0.02) {
    const endX = interpolate(ox + 6 * scale, ox + 9 * scale, pB);
    out += `<g opacity="${r2(pB)}">
      <line x1="${ox + 6 * scale}" y1="${rowY[1] + cellH + 22}" x2="${endX}" y2="${rowY[1] + cellH + 22}" stroke="${TEAL}" stroke-width="2.2" marker-end="url(#mk-teal)"/>
      <line x1="${ox + 9 * scale}" y1="${rowY[1]}" x2="${ox + 9 * scale}" y2="${rowY[1] + cellH + 26}" stroke="${TEAL}" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.8"/>
      <text x="${ox + 7.5 * scale}" y="${rowY[1] + cellH + 40}" text-anchor="middle" font-size="12" font-weight="700" fill="${TEAL}">B+8 = 9</text>
    </g>`;
  }

  // Target ghost outlines at 7 and 9
  if (pIntro > 0.02 && pShort < 0.99) {
    out += `<rect x="${ox + 7 * scale}" y="${rowY[1]}" width="${4 * scale}" height="${cellH}" rx="6" fill="none" stroke="${AMBER}" stroke-width="1.6" stroke-dasharray="5 4" opacity="${r2(pA * (1 - pFix))}"/>`;
  }

  // Spacing violation hatch [7..9] drawn behind D's label, with crisp caliper pill above
  const vOp = pViol * (1 - pFix);
  if (vOp > 0.02) {
    out += `<g opacity="${r2(vOp)}">
      <rect x="${r1(ox + 7 * scale)}" y="${rowY[1]}" width="${r1(2 * scale)}" height="${cellH}" rx="4" fill="url(#hatch-red)" stroke="${CRIMSON}" stroke-width="2" fill-opacity="0.55"/>
    </g>`;
  }

  // Cell D moving continuously
  const dViol = pViol > 0.15 && pFix < 0.55;
  const dStroke = dViol ? CRIMSON : pFix > 0.55 ? TEAL : AMBER;
  const dFill = dViol ? "rgba(253,242,244,0.45)" : pFix > 0.55 ? TEAL_BG : AMBER_BG;
  out += drawCell(ox + xD * scale, rowY[1], 4 * scale, cellH, "D", `x=${r1(xD)}, w=4`, { stroke: dStroke, fill: dFill, sw: dViol ? 2.8 : 2.2 });

  if (vOp > 0.02) {
    out += `<g opacity="${r2(vOp)}">
      <line x1="${r1(ox + 6 * scale)}" y1="${rowY[1] - 12}" x2="${r1(ox + 7 * scale)}" y2="${rowY[1] - 12}" stroke="${CRIMSON}" stroke-width="2.6"/>
      <line x1="${r1(ox + 6 * scale)}" y1="${rowY[1] - 17}" x2="${r1(ox + 6 * scale)}" y2="${rowY[1] - 7}" stroke="${CRIMSON}" stroke-width="2"/>
      <line x1="${r1(ox + 7 * scale)}" y1="${rowY[1] - 17}" x2="${r1(ox + 7 * scale)}" y2="${rowY[1] - 7}" stroke="${CRIMSON}" stroke-width="2"/>
      <rect x="${r1(ox + 6 * scale - 4)}" y="${rowY[1] - 46}" width="150" height="24" rx="6" fill="${CRIMSON_BG}" stroke="${CRIMSON}" stroke-width="1.3"/>
      <text x="${r1(ox + 6 * scale + 71)}" y="${rowY[1] - 30}" text-anchor="middle" font-size="12" font-weight="700" fill="${CRIMSON}">${L.whyGap(r1(gap))} · ${L.whyViolation}</text>
    </g>`;
  }

  // Settled legal caliper when D returns to 9
  if (pFix > 0.15) {
    out += `<g opacity="${r2(pFix)}">
      <line x1="${ox + 6 * scale}" y1="${rowY[1] - 18}" x2="${ox + 9 * scale}" y2="${rowY[1] - 18}" stroke="${TEAL}" stroke-width="2.4"/>
      <line x1="${ox + 6 * scale}" y1="${rowY[1] - 23}" x2="${ox + 6 * scale}" y2="${rowY[1] - 13}" stroke="${TEAL}" stroke-width="2"/>
      <line x1="${ox + 9 * scale}" y1="${rowY[1] - 23}" x2="${ox + 9 * scale}" y2="${rowY[1] - 13}" stroke="${TEAL}" stroke-width="2"/>
      <text x="${ox + 7.5 * scale}" y="${rowY[1] - 28}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${TEAL}">${L.whyOk}</text>
    </g>`;
  }

  // Bottom mini comparison bar
  const barY = 468;
  out += `<g opacity="${r2(clamp01(p("fromA", 0.5, 0.25)))}">
    <text x="${ox}" y="${barY - 12}" font-size="12" font-weight="600" fill="${MUTED}">B → D = 1 + 8 = 9   vs.   A → D = 2 + 5 = 7</text>
    <rect x="${ox}" y="${barY}" width="${r1(7 * 18)}" height="14" rx="4" fill="${AMBER}" opacity="${r2(1 - pFix * 0.5)}"/>
    <text x="${ox + 7 * 18 + 8}" y="${barY + 12}" font-size="12" fill="${AMBER}" font-weight="600">7 (short)</text>
    <rect x="${ox}" y="${barY + 24}" width="${r1(9 * 18)}" height="14" rx="4" fill="${TEAL}" opacity="${r2(clamp01(pB))}"/>
    <text x="${ox + 9 * 18 + 8}" y="${barY + 36}" font-size="12" fill="${TEAL}" font-weight="700">9 (max ✓)</text>
  </g>`;

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: L.whyShort, color: AMBER, op: pA, bold: dViol },
    { text: L.whyLong, color: TEAL, op: pB, bold: pFix > 0.5 },
    { gap: 10 },
    { text: L.whyViolation, color: CRIMSON, op: vOp, bold: true },
    { text: L.whyOk, color: TEAL, op: pFix, bold: true },
    { gap: 14 },
    { text: L.whyRule[0], op: pFix },
    { text: L.whyRule[1], op: pFix, bold: true, color: TEAL },
    { text: L.whyRule[2], op: pFix, bold: true },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene 2: Wave-by-wave longest-path ASAP compaction
// ---------------------------------------------------------------------------
function viewAsap(scene, time, L) {
  const { ps } = makeProg(scene, time);
  const ox = 72, scale = 22.5, maxX = 26;
  const rowY = [104, 200, 296];
  const cellH = 60;

  const pS = ps("startS", 0.6, 0.08);
  const pW1 = ps("wave1", 1.1, 0.22);
  const pWC = ps("waveC", 1.0, 0.44);
  const pWD = ps("waveD", 1.0, 0.56);
  const pWE = ps("waveE", 1.0, 0.68);
  const pWT = ps("waveT", 1.1, 0.82);

  // Every cell visibly slides from a loose start into its exact ASAP position!
  const xA = interpolate(7, 2, pW1);
  const xB = interpolate(6, 1, pW1);
  const xC = interpolate(15.5, 9, pWC);
  const xD = interpolate(15.5, 9, pWD);
  const xE = interpolate(interpolate(13, 2, pW1), 7, pWE); // E starts loose -> wave1 tent=2 -> pushed to 7 by B+6!
  const xT = interpolate(24.8, 22, pWT);

  let out = drawGridBg(ox, 84, 384, maxX, scale, 2);
  out += layoutRuler(ox, 384, maxX, scale, 2, L.axisLabel);

  // Left boundary S
  out += `<line x1="${ox}" y1="${interpolate(384, 84, pS)}" x2="${ox}" y2="384" stroke="${INK}" stroke-width="2.4"/>
          <text x="${ox}" y="72" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}" opacity="${r2(pS)}">S = 0</text>`;

  // Right boundary T closing inward
  const tx = ox + xT * scale;
  out += `<line x1="${tx}" y1="84" x2="${tx}" y2="384" stroke="${pWT > 0.7 ? TEAL : MUTED}" stroke-width="${pWT > 0.7 ? 2.6 : 1.8}" stroke-dasharray="${pWT > 0.7 ? "" : "5 4"}"/>
          <text x="${tx}" y="72" text-anchor="middle" font-size="12.5" font-weight="700" fill="${pWT > 0.7 ? TEAL : MUTED}">T = ${r1(xT)}</text>`;

  // Constraint connectors appearing as each wave computes
  if (pWC > 0.05) {
    out += `<g opacity="${r2(pWC)}">
      <line x1="${ox + (xA + 4) * scale}" y1="${rowY[0] + 30}" x2="${ox + xC * scale}" y2="${rowY[0] + 30}" stroke="${AMBER}" stroke-width="2" marker-end="url(#mk-amber)"/>
      <text x="${ox + ((xA + 4 + xC) / 2) * scale}" y="${rowY[0] + 22}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${AMBER}">+3</text>
    </g>`;
  }
  if (pWD > 0.05) {
    out += `<g opacity="${r2(pWD)}">
      <line x1="${ox + (xB + 5) * scale}" y1="${rowY[1] + 30}" x2="${ox + xD * scale}" y2="${rowY[1] + 30}" stroke="${TEAL}" stroke-width="2" marker-end="url(#mk-teal)"/>
      <line x1="${ox + (xA + 4) * scale}" y1="${rowY[0] + cellH}" x2="${ox + xD * scale}" y2="${rowY[1]}" stroke="${MUTED}" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.7"/>
      <text x="${ox + ((xB + 5 + xD) / 2) * scale}" y="${rowY[1] + 22}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${TEAL}">+3</text>
    </g>`;
  }
  if (pWE > 0.05) {
    out += `<g opacity="${r2(pWE)}">
      <line x1="${ox + (xB + 5) * scale}" y1="${rowY[1] + cellH}" x2="${ox + xE * scale}" y2="${rowY[2] + 6}" stroke="${AMBER}" stroke-width="2" marker-end="url(#mk-amber)"/>
      <text x="${ox + 6.4 * scale}" y="${rowY[2] - 8}" font-size="11.5" font-weight="700" fill="${AMBER}">B+6 = 7 &gt; 2</text>
    </g>`;
  }

  // Draw cells with active wave highlighting
  const st = (active) => (active > 0.05 && active < 0.98 ? { stroke: AMBER, fill: AMBER_BG, sw: 2.6 } : { stroke: TEAL, fill: TEAL_BG });
  out += drawCell(ox + xA * scale, rowY[0], 4 * scale, cellH, "A", `x=${r1(xA)}`, st(pW1));
  out += drawCell(ox + xB * scale, rowY[1], 5 * scale, cellH, "B", `x=${r1(xB)}`, st(pW1));
  out += drawCell(ox + xC * scale, rowY[0], 5 * scale, cellH, "C", `x=${r1(xC)}`, st(pWC));
  out += drawCell(ox + xD * scale, rowY[1], 4 * scale, cellH, "D", `x=${r1(xD)}`, st(pWD));
  out += drawCell(ox + xE * scale, rowY[2], 4 * scale, cellH, "E", `x=${r1(xE)}`, st(pWE));

  // Path comparison bars at bottom when T closes
  if (pWT > 0.05) {
    const by = 452;
    const paths = [
      ["S→A→C→T", 22, TEAL],
      ["S→B→D→T", 20, MUTED],
      ["S→B→E→T", 14, "#9aa7a1"],
    ];
    out += `<g opacity="${r2(pWT)}">`;
    paths.forEach(([lbl, val, col], idx) => {
      const y = by + idx * 24;
      out += `<text x="${ox}" y="${y + 12}" font-size="11.5" font-weight="600" fill="${col}">${lbl}</text>
              <rect x="${ox + 90}" y="${y}" width="${r1(val * 16 * pWT)}" height="14" rx="3" fill="${col}" opacity="${idx === 0 ? 0.9 : 0.45}"/>
              <text x="${r1(ox + 98 + val * 16 * pWT)}" y="${y + 12}" font-size="11.5" font-weight="700" fill="${col}" style="font-variant-numeric:tabular-nums">${val}</text>`;
    });
    out += `</g>`;
  }

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: L.asapInit, color: MUTED, op: pS * (1 - 0.5 * pWT) },
    { text: L.asapWave1, op: pW1 * (1 - 0.45 * pWC) },
    { text: L.asapWaveC, color: TEAL, op: pWC * (1 - 0.4 * pWT) },
    { text: L.asapWaveD, color: TEAL, op: pWD * (1 - 0.4 * pWT) },
    { text: L.asapWaveE, color: AMBER, op: pWE * (1 - 0.4 * pWT) },
    { gap: 10 },
    { text: L.asapWidth, color: TEAL, bold: true, size: 16, op: pWT },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene 3: Backward ALAP sweep & animated slack sliding windows
// ---------------------------------------------------------------------------
function viewAlap(scene, time, L) {
  const { ps } = makeProg(scene, time);
  const ox = 72, scale = 23.5, maxX = 24;
  const rowY = [108, 206, 304];
  const cellH = 58;

  const pPin = ps("pinT", 0.7, 0.08);
  const pBackR = ps("backRight", 0.9, 0.28);
  const pBackE = ps("backE", 1.0, 0.40);
  const pBackL = ps("backLeft", 0.9, 0.55);
  const pBars = ps("showBars", 0.9, 0.68);
  const pForm = ps("formula", 0.7, 0.84);

  // Subtle demo glide showing E and D sliding inside their legal ALAP windows
  const glide = pBars > 0.3 && pForm < 0.95 ? Math.sin(clamp01((time - scene.start) * 0.45) * Math.PI * 2) * 0.5 + 0.5 : 0;
  const shiftD = 2 * glide * clamp01(pBars - 0.2);
  const shiftE = 8 * glide * clamp01(pBars - 0.2);
  const shiftB = 2 * glide * clamp01(pBars - 0.2);

  let out = drawGridBg(ox, 86, 396, maxX, scale, 2);
  out += layoutRuler(ox, 396, maxX, scale, 2, L.axisLabel);

  // Pinned right wall T = 22
  const tx = ox + 22 * scale;
  out += `<line x1="${tx}" y1="86" x2="${tx}" y2="396" stroke="${TEAL}" stroke-width="${pPin > 0.1 ? 3 : 2}"/>
          <text x="${tx}" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="${TEAL}">T = 22</text>`;

  // Slack sliding windows drawn smoothly from ASAP -> ALAP
  const slackWindow = (asapX, alapX, w, ry, prog, lbl) => {
    if (prog <= 0.02 || alapX <= asapX) return "";
    const curEnd = interpolate(asapX + w, alapX + w, prog);
    return `<g opacity="${r2(prog)}">
      <rect x="${r1(ox + (asapX + w) * scale)}" y="${ry + 6}" width="${r1((curEnd - (asapX + w)) * scale)}" height="${cellH - 12}" rx="4"
        fill="url(#hatch-amber)" stroke="${AMBER}" stroke-width="1.6" stroke-dasharray="4 3"/>
      <text x="${r1(ox + (asapX + w + (alapX - asapX) / 2) * scale)}" y="${ry - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${AMBER}">${lbl}</text>
    </g>`;
  };

  out += slackWindow(9, 11, 4, rowY[1], pBackR, "+2");
  out += slackWindow(7, 15, 4, rowY[2], pBackE, "+8");
  out += slackWindow(1, 3, 5, rowY[1], pBackL, "+2");

  // Backward sweep arrow at top
  if (pPin > 0.1) {
    const bx = interpolate(tx - 10, ox + 2 * scale, clamp01(pBackR * 0.5 + pBackL * 0.5));
    out += `<line x1="${tx - 6}" y1="94" x2="${r1(bx)}" y2="94" stroke="${AMBER}" stroke-width="2" marker-end="url(#mk-amber)" opacity="0.85"/>`;
  }

  // Draw cells (pinned A, C vs movable B, D, E)
  out += drawCell(ox + 2 * scale, rowY[0], 4 * scale, cellH, "A", `2..2 (${L.pinned})`, { stroke: CRIMSON, fill: CRIMSON_BG });
  out += drawCell(ox + 9 * scale, rowY[0], 5 * scale, cellH, "C", `9..9 (${L.pinned})`, { stroke: CRIMSON, fill: CRIMSON_BG });
  out += drawCell(ox + (1 + shiftB) * scale, rowY[1], 5 * scale, cellH, "B", "1..3", { stroke: TEAL, fill: TEAL_BG });
  out += drawCell(ox + (9 + shiftD) * scale, rowY[1], 4 * scale, cellH, "D", "9..11", { stroke: TEAL, fill: TEAL_BG });
  out += drawCell(ox + (7 + shiftE) * scale, rowY[2], 4 * scale, cellH, "E", "7..15", { stroke: AMBER, fill: AMBER_BG });

  // Formula strip at bottom
  if (pForm > 0.05) {
    out += `<g opacity="${r2(pForm)}">
      <rect x="${ox}" y="446" width="560" height="44" rx="6" fill="${TEAL_BG}" stroke="#b9d0b5"/>
      <text x="${ox + 18}" y="473" font-size="14" font-weight="600" fill="${INK}" style="font-variant-numeric:tabular-nums">
        Slack(u→v) = ALAP(v) − ASAP(u) − w    ·    E→T: 22 − 7 − 7 = 8
      </text>
    </g>`;
  }

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: L.alapPin, color: TEAL, op: pPin, bold: true },
    { gap: 6 },
    { text: "C: ALAP = 9 (0)", color: CRIMSON, op: pBackR },
    { text: "D: ALAP = 11 (+2)", color: TEAL, op: pBackR },
    { text: "E: ALAP = 15 (+8)", color: AMBER, op: pBackE, bold: true },
    { text: "A: ALAP = 2 (0)", color: CRIMSON, op: pBackL },
    { text: "B: ALAP = 3 (+2)", color: TEAL, op: pBackL },
    { gap: 10 },
    { text: L.alapWindow, color: AMBER, op: pBars, bold: true },
    { gap: 10 },
    { text: L.alapFormula[0], op: pForm, bold: true },
    { text: L.alapFormula[1], op: pForm, color: TEAL, size: 13 },
    { text: L.alapFormula[2], op: pForm, color: CRIMSON, bold: true },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene 4: Full constraint graph — Critical path vs runner-up & E branch
// ---------------------------------------------------------------------------
const LEC_POS = {
  S: { x: 86, y: 240 },
  A: { x: 228, y: 122 },
  B: { x: 228, y: 280 },
  C: { x: 446, y: 122 },
  D: { x: 446, y: 280 },
  E: { x: 382, y: 404 },
  T: { x: 632, y: 240 },
};

function drawEdgeGrow(p1, p2, prog, color, sw, label, slack, dash = "", labelT = 0.5, padEnd = 24) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const sx = p1.x + (dx / len) * 22;
  const sy = p1.y + (dy / len) * 22;
  const exFull = p2.x - (dx / len) * padEnd;
  const eyFull = p2.y - (dy / len) * padEnd;
  const ex = interpolate(sx, exFull, prog);
  const ey = interpolate(sy, eyFull, prog);
  const mx = p1.x + dx * labelT;
  const my = p1.y + dy * labelT;
  const dAttr = dash ? ` stroke-dasharray="${dash}"` : "";
  const mk = color === CRIMSON ? "mk-crimson" : color === AMBER ? "mk-amber" : color === TEAL ? "mk-teal" : "mk-muted";
  return `<line x1="${r1(sx)}" y1="${r1(sy)}" x2="${r1(ex)}" y2="${r1(ey)}" stroke="${color}" stroke-width="${sw}"${dAttr} marker-end="url(#${mk})"/>
    <rect x="${r1(mx - 30)}" y="${r1(my - 11)}" width="60" height="22" rx="6" fill="${PAPER}" stroke="${color}" stroke-width="1.3"/>
    <text x="${r1(mx)}" y="${r1(my + 4)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${color}" style="font-variant-numeric:tabular-nums">${label}${slack != null ? ` (${slack})` : ""}</text>`;
}

function drawGraphNode(id, pos, val, stroke, fill, big = false) {
  const rad = big ? 26 : 22;
  return `<g>
    <circle cx="${pos.x}" cy="${pos.y}" r="${rad}" fill="${fill}" stroke="${stroke}" stroke-width="${big ? 2.8 : 2}"/>
    <text x="${pos.x}" y="${pos.y - 2}" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">${id}</text>
    <text x="${pos.x}" y="${pos.y + 13}" text-anchor="middle" font-size="10.5" fill="${stroke}" style="font-variant-numeric:tabular-nums">${val}</text>
  </g>`;
}

function viewCritical(scene, time, L) {
  const { ps } = makeProg(scene, time);
  const res = solveLongestPath(LECTURE_CASE.nodes, LECTURE_CASE.edges);

  const pCrit = ps("showCrit", 1.4, 0.14);
  const pShrinkE = ps("shrinkE", 1.0, 0.40);
  const pRun = ps("runnerUp", 1.2, 0.62);
  const pSwap = ps("swapHint", 0.8, 0.78);
  const pAsk = ps("askSlack", 0.6, 0.90);

  let out = "";
  // Base muted edges first
  for (const e of LECTURE_CASE.edges) {
    const p1 = LEC_POS[e.u], p2 = LEC_POS[e.v];
    const isCrit = res.criticalEdges.has(e.id);
    const isRun = e.id === "S-B" || e.id === "B-D" || e.id === "D-T";
    const isE = e.id === "B-E" || e.id === "E-T";
    const slackLbl = isE && pAsk > 0.1 ? "?" : res.slacks[e.id];
    const wDisplay = e.id === "B-E" || e.id === "E-T"
      ? `+${Math.round(interpolate(e.w, Math.max(1, e.w - 3), pShrinkE * (1 - pRun)))}`
      : `+${e.w}`;
    const lt = e.id === "S-E" ? 0.72 : e.id === "B-E" ? 0.36 : e.id === "A-D" ? 0.56 : 0.5;
    out += drawEdgeGrow(p1, p2, 1, isCrit && pCrit > 0.05 ? "#d8cfd2" : "#aab6b0", 1.7, wDisplay, isE && pAsk > 0.1 ? "?" : null, "", lt, isCrit ? 28 : 24);
    if (isRun && pRun > 0.05) {
      out += drawEdgeGrow(p1, p2, pRun, AMBER, 3.2, `+${e.w}`, res.slacks[e.id], "", lt, 26);
    }
    if (isCrit && pCrit > 0.05) {
      out += drawEdgeGrow(p1, p2, pCrit, CRIMSON, 3.6, `+${e.w}`, 0, "", lt, 28);
    }
    if (isE && pAsk > 0.05) {
      out += drawEdgeGrow(p1, p2, 1, TEAL, 2.8, `+${e.w}`, slackLbl, "5 3", lt, 24);
    }
  }

  // Nodes
  for (const id of LECTURE_CASE.nodes) {
    const isCritN = ["S", "A", "C", "T"].includes(id);
    const isRunN = ["B", "D"].includes(id);
    const stroke = isCritN && pCrit > 0.1 ? CRIMSON : isRunN && pRun > 0.1 ? AMBER : id === "E" && pAsk > 0.1 ? TEAL : INK;
    const fill = isCritN && pCrit > 0.1 ? CRIMSON_BG : isRunN && pRun > 0.1 ? AMBER_BG : id === "E" && pAsk > 0.1 ? TEAL_BG : "#fff";
    out += drawGraphNode(id, LEC_POS[id], res.dist[id], stroke, fill, isCritN && pCrit > 0.1);
  }

  // Comparison bars at bottom
  const by = 480;
  out += `<g>
    <text x="86" y="${by + 12}" font-size="12" font-weight="700" fill="${CRIMSON}">S→A→C→T</text>
    <rect x="176" y="${by}" width="${r1(22 * 18 * clamp01(pCrit + 0.15))}" height="15" rx="3" fill="${CRIMSON}"/>
    <text x="${r1(184 + 22 * 18 * clamp01(pCrit + 0.15))}" y="${by + 12}" font-size="12" font-weight="700" fill="${CRIMSON}">22 (Slack 0)</text>

    <g opacity="${r2(clamp01(pRun + 0.25))}">
      <text x="86" y="${by + 38}" font-size="12" font-weight="700" fill="${AMBER}">S→B→D→T</text>
      <rect x="176" y="${by + 26}" width="${r1(20 * 18)}" height="15" rx="3" fill="${AMBER}" opacity="0.82"/>
      <text x="${184 + 20 * 18}" y="${by + 38}" font-size="12" font-weight="700" fill="${AMBER}">20 (Slack 2)</text>
    </g>
  </g>`;

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: L.critPath, color: CRIMSON, bold: true, op: pCrit },
    { text: L.critZero, color: MUTED, op: pShrinkE * (1 - 0.35 * pAsk), size: 13 },
    { gap: 10 },
    { text: L.critRunner, color: AMBER, bold: true, op: pRun },
    { text: L.critGap, color: AMBER, op: pSwap },
    { gap: 12 },
    { text: "B→E (6), E→T (7)", color: TEAL, bold: true, op: pAsk },
    { text: "Slack = ?", color: TEAL, bold: true, size: 18, op: pAsk },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene 5: Upper-bound constraint -> negative backward edge (supports Trial!)
// ---------------------------------------------------------------------------
function viewBounds(scene, time, state, L) {
  const { ps } = makeProg(scene, time);
  const inTrial = Boolean(state.trial);
  const uVal = inTrial ? Number(state.trial.upperU ?? 10) : 10;
  const cw = 7 - uVal;
  const feas = cw <= 0;

  const pWire = inTrial ? 1 : ps("showWire", 0.9, 0.14);
  const pArc = inTrial ? 1 : ps("drawArc", 1.1, 0.36);
  const pNeg = inTrial ? 1 : ps("sumNeg", 0.8, 0.60);
  const pBf = inTrial ? 1 : ps("bfNote", 0.7, 0.80);

  // Top strip: physical cells A and C with wire limit bracket
  const ox = 110, sc = 29;
  const ax = ox + 2 * sc, cx = ox + 9 * sc;
  const wireCol = feas ? AMBER : CRIMSON;

  let out = `<line x1="${ox}" y1="184" x2="${ox + 18 * sc}" y2="184" stroke="${RULE}" stroke-width="1.2"/>`;
  out += drawCell(ax, 108, 4 * sc, 58, "A", "x=2, w=4", { stroke: TEAL, fill: TEAL_BG });
  out += drawCell(cx, 108, 5 * sc, 58, "C", "x=9, w=5", { stroke: feas ? TEAL : CRIMSON, fill: feas ? TEAL_BG : CRIMSON_BG });

  // Spacing lower-bound bar (x_C - x_A >= 7)
  out += `<line x1="${ax}" y1="178" x2="${cx}" y2="178" stroke="${TEAL}" stroke-width="2.5"/>
          <text x="${(ax + cx) / 2}" y="196" text-anchor="middle" font-size="12" font-weight="700" fill="${TEAL}">x_C − x_A ≥ 7</text>`;

  // Upper-bound clamp bracket from A to A + U
  if (pWire > 0.02) {
    const ux = ax + uVal * sc;
    out += `<g opacity="${r2(pWire)}">
      <path d="M ${ax} 96 L ${ax} 82 L ${r1(interpolate(ax, ux, pWire))} 82 L ${r1(interpolate(ax, ux, pWire))} 96" fill="none" stroke="${wireCol}" stroke-width="2.6"/>
      <text x="${r1((ax + ux) / 2)}" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="${wireCol}">${L.upper(uVal)}</text>
    </g>`;
  }

  // Bottom half: subgraph A <-> C showing backward negative-weight edge!
  const na = { x: 215, y: 390 }, nc = { x: 505, y: 390 };
  out += drawEdgeGrow(na, nc, 1, TEAL, 3.2, "+7", null, "", 0.5, 28);
  if (pArc > 0.02) {
    const qx = 360, qy = 266;
    const strokeDash = feas ? "7 5" : "5 4";
    out += `<g opacity="${r2(pArc)}">
      <path d="M ${nc.x - 10} ${nc.y - 22} Q ${qx} ${qy} ${na.x + 10} ${na.y - 22}" fill="none" stroke="${wireCol}" stroke-width="${feas ? 3 : 3.8}" stroke-dasharray="${strokeDash}" marker-end="url(#${feas ? "mk-amber" : "mk-crimson"})"/>
      <rect x="${qx - 34}" y="302" width="68" height="26" rx="6" fill="${feas ? AMBER_BG : CRIMSON_BG}" stroke="${wireCol}" stroke-width="1.6"/>
      <text x="${qx}" y="320" text-anchor="middle" font-size="14" font-weight="700" fill="${wireCol}" style="font-variant-numeric:tabular-nums">−${uVal}</text>
    </g>`;
  }
  out += drawGraphNode("A", na, 2, feas ? TEAL : CRIMSON, feas ? TEAL_BG : CRIMSON_BG, true);
  out += drawGraphNode("C", nc, 9, feas ? TEAL : CRIMSON, feas ? TEAL_BG : CRIMSON_BG, true);

  // Sum pill
  if (pNeg > 0.02) {
    const bg = feas ? TEAL_BG : CRIMSON_BG;
    const bd = feas ? TEAL : CRIMSON;
    out += `<g opacity="${r2(pNeg)}">
      <rect x="200" y="458" width="320" height="44" rx="8" fill="${bg}" stroke="${bd}" stroke-width="1.6"/>
      <text x="360" y="485" text-anchor="middle" font-size="14.5" font-weight="700" fill="${bd}" style="font-variant-numeric:tabular-nums">
        ${L.boundsNeg(uVal, cw > 0 ? `+${cw}` : cw)}  ${feas ? "≤ 0 ✓" : "> 0 ✕"}
      </text>
    </g>`;
  }

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: L.boundsRule, color: AMBER, bold: true, op: pWire },
    { text: L.boundsFlip, color: wireCol, bold: true, op: pArc },
    { gap: 10 },
    { text: L.boundsNeg(uVal, cw > 0 ? `+${cw}` : cw), color: feas ? TEAL : CRIMSON, bold: true, size: 15, op: pNeg },
    { gap: 10 },
    { text: L.boundsBF, color: INK, op: pBf, bold: true },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene 6: Continuous U sweep 10 -> 7 -> 5 + Bellman-Ford round 7 detector
// ---------------------------------------------------------------------------
function viewCycle(scene, time, L) {
  const { ps, p } = makeProg(scene, time);
  const pSweep = ps("sweepU", 1.8, 0.14);
  const pCross = ps("crossZero", 1.4, 0.44);
  const pLoop = p("showLoop", 1.0, 0.60);
  const pBf = p("bfIter", 1.8, 0.72);

  // Smoothly sweep U: 10 -> 7 -> 5
  const uVal = interpolate(interpolate(10, 7, pSweep), 5, pCross);
  const cw = 7 - uVal;
  const posCycle = cw > 0.05;
  const col = posCycle ? CRIMSON : cw > -0.15 ? AMBER : TEAL;

  // Physical clamp strip
  const ox = 110, sc = 29;
  const ax = ox + 2 * sc, cx = ox + 9 * sc, ux = ax + uVal * sc;

  let out = drawCell(ax, 102, 4 * sc, 54, "A", "x=2", { stroke: TEAL, fill: TEAL_BG });
  out += drawCell(cx, 102, 5 * sc, 54, "C", "x=9", { stroke: posCycle ? CRIMSON : TEAL, fill: posCycle ? CRIMSON_BG : TEAL_BG });

  // Lower-bound bar (always 7)
  out += `<line x1="${ax}" y1="176" x2="${cx}" y2="176" stroke="${TEAL}" stroke-width="3"/>
          <text x="${(ax + cx) / 2}" y="196" text-anchor="middle" font-size="12" font-weight="700" fill="${TEAL}">${L.lower}</text>`;

  // Shrinking upper-bound clamp bar
  out += `<path d="M ${ax} 92 L ${ax} 74 L ${r1(ux)} 74 L ${r1(ux)} 92" fill="none" stroke="${col}" stroke-width="3"/>
          <text x="${r1((ax + ux) / 2)}" y="66" text-anchor="middle" font-size="12.5" font-weight="700" fill="${col}" style="font-variant-numeric:tabular-nums">${L.upper(r1(uVal))}</text>`;

  // Conflict zone hatch when U < 7
  if (posCycle) {
    out += `<rect x="${r1(ux)}" y="98" width="${r1(cx - ux)}" height="62" rx="4" fill="url(#hatch-red)" stroke="${CRIMSON}" stroke-width="2"/>
            <rect x="${r1((ux + cx) / 2 - 20)}" y="117" width="40" height="22" rx="5" fill="${CRIMSON_BG}" stroke="${CRIMSON}" stroke-width="1.2"/>
            <text x="${r1((ux + cx) / 2)}" y="132" text-anchor="middle" font-size="12" font-weight="700" fill="${CRIMSON}">+${r1(cw)}</text>`;
  }

  // Animated cycle graph A -> C -> A with moving token dot
  const na = { x: 215, y: 342 }, nc = { x: 505, y: 342 };
  out += `<line x1="${na.x + 26}" y1="${na.y}" x2="${nc.x - 28}" y2="${nc.y}" stroke="${posCycle ? CRIMSON : TEAL}" stroke-width="3.2" marker-end="url(#${posCycle ? "mk-crimson" : "mk-teal"})"/>
          <path d="M ${nc.x - 8} ${nc.y - 24} Q 360 228 ${na.x + 8} ${na.y - 24}" fill="none" stroke="${col}" stroke-width="3.2" stroke-dasharray="6 4" marker-end="url(#${posCycle ? "mk-crimson" : "mk-amber"})"/>
          <rect x="330" y="254" width="60" height="24" rx="6" fill="${posCycle ? CRIMSON_BG : AMBER_BG}" stroke="${col}"/>
          <text x="360" y="271" text-anchor="middle" font-size="13" font-weight="700" fill="${col}" style="font-variant-numeric:tabular-nums">−${r1(uVal)}</text>
          <rect x="338" y="348" width="44" height="22" rx="5" fill="${PAPER}"/>
          <text x="360" y="364" text-anchor="middle" font-size="13" font-weight="700" fill="${posCycle ? CRIMSON : TEAL}">+7</text>`;

  // Traveling signal pulse running around the positive cycle!
  if (pLoop > 0.05) {
    const cycT = ((time * 0.75) % 1);
    let dotX, dotY;
    if (cycT < 0.5) {
      const f = cycT * 2;
      dotX = interpolate(na.x + 24, nc.x - 24, f);
      dotY = na.y;
    } else {
      const f = (cycT - 0.5) * 2;
      const omt = 1 - f;
      dotX = omt * omt * (nc.x - 8) + 2 * omt * f * 360 + f * f * (na.x + 8);
      dotY = omt * omt * (nc.y - 24) + 2 * omt * f * 228 + f * f * (na.y - 24);
    }
    out += `<circle cx="${r1(dotX)}" cy="${r1(dotY)}" r="7" fill="${CRIMSON}" opacity="0.9"/>`;
  }

  out += drawGraphNode("A", na, posCycle ? "↑∞" : "2", col, posCycle ? CRIMSON_BG : "#fff", true);
  out += drawGraphNode("C", nc, posCycle ? "↑∞" : "9", col, posCycle ? CRIMSON_BG : "#fff", true);

  // Bellman-Ford iteration tracker 1..7 at bottom
  const round = Math.min(7, Math.floor(pBf * 7) + (pBf > 0.02 ? 1 : 0));
  const ix0 = 152, iy = 446;
  out += `<text x="72" y="${iy + 21}" font-size="12" font-weight="700" fill="${MUTED}">${L.iterLbl}</text>`;
  for (let i = 1; i <= 7; i++) {
    const x = ix0 + (i - 1) * 68;
    const isHit = i <= round;
    const isBad = i === 7 && isHit;
    out += `<rect x="${x}" y="${iy}" width="54" height="32" rx="6" fill="${isBad ? CRIMSON_BG : isHit ? AMBER_BG : "#fff"}" stroke="${isBad ? CRIMSON : isHit ? AMBER : RULE}" stroke-width="${isBad ? 2.4 : 1.3}"/>
            <text x="${x + 27}" y="${iy + 21}" text-anchor="middle" font-size="13" font-weight="700" fill="${isBad ? CRIMSON : isHit ? AMBER : MUTED}">${i}</text>`;
  }
  if (round === 7) {
    out += `<text x="360" y="${iy + 56}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${CRIMSON}">${L.cycleIter} · ${L.cycleInfeas}</text>`;
  }

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: `${L.loopLbl} = ${cw >= 0 ? `+${r1(cw)}` : r1(cw)}`, color: col, bold: true, size: 17, op: 1 },
    { gap: 6 },
    { text: L.cycleZero, color: AMBER, op: pSweep * (1 - 0.45 * pCross), size: 13 },
    { text: L.cyclePos(r1(uVal), r1(Math.max(0, cw))), color: CRIMSON, bold: true, op: pCross },
    { text: L.cycleInfeas, color: CRIMSON, op: pLoop, size: 13 },
    { gap: 10 },
    { text: L.cycleIter, color: CRIMSON, bold: true, op: round === 7 ? 1 : 0 },
  ]);
  return out;
}

// ---------------------------------------------------------------------------
// Scene 7: Handoff preview of the NEW 6-cell lab chip
// ---------------------------------------------------------------------------
function viewHandoff(scene, time, L) {
  const { ps } = makeProg(scene, time);
  const res = solveLongestPath(LAB_CASE.nodes, LAB_CASE.edges);
  const pNew = ps("showNew", 1.0, 0.14);
  const pGoal = ps("showGoal", 1.0, 0.55);

  const ox = 70, sc = 21.5, maxX = 28;
  const rowY = [100, 178, 256, 334];
  const cellH = 48;

  let out = drawGridBg(ox, 78, 412, maxX, sc, 2);
  out += layoutRuler(ox, 412, maxX, sc, 2, L.axisLabel);

  // Target dashed line at 21
  if (pGoal > 0.05) {
    const gx = ox + 21 * sc;
    out += `<g opacity="${r2(pGoal)}">
      <line x1="${gx}" y1="78" x2="${gx}" y2="412" stroke="${TEAL}" stroke-width="2.6" stroke-dasharray="6 4"/>
      <text x="${gx}" y="66" text-anchor="middle" font-size="12.5" font-weight="700" fill="${TEAL}">≤ 21</text>
    </g>`;
  }

  // Current width wall 26
  out += `<line x1="${ox + 26 * sc}" y1="78" x2="${ox + 26 * sc}" y2="412" stroke="${CRIMSON}" stroke-width="2.4" opacity="${r2(pNew)}"/>
          <text x="${ox + 26 * sc}" y="66" text-anchor="middle" font-size="12.5" font-weight="700" fill="${CRIMSON}" opacity="${r2(pNew)}">26</text>`;

  LAB_CASE.cells.forEach((c, idx) => {
    const pop = clamp01((pNew - idx * 0.08) / 0.5);
    const crit = ["P", "R"].includes(c.id);
    const sec = ["Q", "U"].includes(c.id);
    out += drawCell(ox + res.dist[c.id] * sc, rowY[c.row], c.w * sc, cellH, c.id, `x=${res.dist[c.id]}`, {
      stroke: crit ? CRIMSON : sec ? AMBER : TEAL,
      fill: crit ? CRIMSON_BG : sec ? AMBER_BG : TEAL_BG,
      opacity: pop,
    });
  });

  if (pGoal > 0.1) {
    out += `<text x="360" y="476" text-anchor="middle" font-size="14.5" font-weight="700" fill="${TEAL}" opacity="${r2(pGoal)}">${L.handoffGo}</text>`;
  }

  out += marginNote(L.marginTag(scene.chapter, scene.title), [
    { text: L.handoffTitle, bold: true, op: pNew },
    { text: "P, Q, R, U, V, W", color: MUTED, op: pNew },
    { gap: 10 },
    { text: L.handoffWidth, color: CRIMSON, bold: true, op: pGoal },
    { text: L.handoffBudget, color: TEAL, bold: true, op: pGoal },
  ]);
  return out;
}

export function renderScene(scene, time, state, data) {
  const L = LABELS[data?.lang === "en" ? "en" : "zh"];
  let body = "";
  switch (scene.view) {
    case "why": body = viewWhy(scene, time, L); break;
    case "asap": body = viewAsap(scene, time, L); break;
    case "alap": body = viewAlap(scene, time, L); break;
    case "critical": body = viewCritical(scene, time, L); break;
    case "bounds": body = viewBounds(scene, time, state, L); break;
    case "cycle": body = viewCycle(scene, time, L); break;
    case "handoff": body = viewHandoff(scene, time, L); break;
    default: body = viewWhy(scene, time, L);
  }
  return sharedDefs() + `<rect x="0" y="0" width="960" height="640" fill="${PAPER}"/>` + body;
}
