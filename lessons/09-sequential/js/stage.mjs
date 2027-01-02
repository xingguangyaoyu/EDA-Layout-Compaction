// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 09 (Sequential Signoff & Pareto).
import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE, LAB, evalCase } from "./model.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawCaliperH, textW } from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;
const PAD_L = 82, PAD_T = 114, PLOT_W = 804, PLOT_H = 382;
const sx = (x, maxX = 22) => PAD_L + (x / maxX) * PLOT_W;
const sy = (y, maxY = 8.5) => PAD_T + PLOT_H - (y / maxY) * PLOT_H;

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
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s9-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}
function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s9-");
  s += `<defs><clipPath id="s9-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s9-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26), hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s9-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;
  const lr = evalCase(LECTURE);

  if (v === "capstone_hook") {
    const tF = cueTime(scene, "showFlow", t0 + dur * 0.25);
    const k = smooth(phaseAt(time, tF, tF + 1.2));
    const nodes = [
      ["01–03", en ? "Geometry & Graph" : "几何 · 图 · 最长路"],
      ["04–05", en ? "1D & 2D Sweeps" : "一维 · 二维压缩"],
      ["06–07", en ? "Jogs & Shear" : "弯折 · 通道剪切"],
      ["08", en ? "Live Pruning" : "活图传递裁剪"],
      ["09", en ? "Pareto Signoff" : "多目标签核"],
    ];
    let out = drawChrome({ title: en ? "09 · CAPSTONE ROADMAP: LESSONS 01 → 09" : "09 · 收官全景：第 01–09 课方法论闭环", hud: "MULTI-OBJECTIVE SIGNOFF", hudTone: "yellow" });
    out += `<g clip-path="url(#s9-plot-clip)">`;
    nodes.forEach(([num, lbl], i) => {
      const cx = 128 + i * 176, cy = 286;
      const op = smooth(phaseAt(k, i * 0.14, i * 0.14 + 0.35));
      const active = i === 4;
      out += `<g opacity="${(0.88 + 0.12 * op).toFixed(3)}">`;
      if (i > 0) out += `<line x1="${cx - 102}" y1="${cy}" x2="${cx - 72}" y2="${cy}" stroke="${active ? PAL.AMBER : PAL.TEAL}" stroke-width="2.5" marker-end="url(#s9-arr-teal)"/>`;
      out += `<rect x="${cx - 70}" y="${cy - 48}" width="140" height="96" rx="8" fill="${active ? PAL.INK : "#FAFBFD"}" stroke="${active ? PAL.YELLOW : PAL.TEAL}" stroke-width="${active ? 2.5 : 1.5}" filter="url(#s9-tag-sh)"/>`;
      out += `<text x="${cx}" y="${cy - 10}" text-anchor="middle" font-family="${PAL.MONO}" font-size="14" font-weight="800" fill="${active ? PAL.YELLOW : PAL.TEAL}">${num}</text>`;
      out += `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-family="${PAL.SANS}" font-size="12.5" font-weight="700" fill="${active ? "#FFFFFF" : PAL.INK}">${lbl}</text>`;
      out += `</g>`;
    });
    out += `<rect x="190" y="422" width="580" height="72" rx="6" fill="#FFF7ED" stroke="rgba(180,83,9,0.38)"/>`;
    out += `<text x="480" y="464" text-anchor="middle" font-family="${PAL.MONO}" font-size="13.5" font-weight="700" fill="${PAL.AMBER}">${en ? "Surprise ahead: extra Y compaction inflates wire_area 84 → 98!" : "反直觉预警：多跑一趟 Y 压缩，含线面积竟从 84 涨到 98！"}</text>`;
    out += `</g>`;
    return out;
  }

  if (v === "five_plans") {
    const tT = cueTime(scene, "showTable", t0 + dur * 0.25);
    const k = smooth(phaseAt(time, tT, tT + 1.0));
    const keys = ["original", "x_only", "x_refit", "xy_wire", "xy_cell"];
    let out = drawChrome({ title: en ? "09 · FIVE STRATEGIES: CELL_AREA BLIND SPOT" : "09 · 五套策略指标表：纯单元面积的盲区", hud: "CELL_AREA ALL = 70!", hudTone: "yellow" });
    out += `<g clip-path="url(#s9-plot-clip)">`;
    const tx = 86, ty = 132, rw = 788, rh = 56;
    out += `<rect x="${tx}" y="${ty}" width="${rw}" height="44" rx="5" fill="${PAL.INK}"/>`;
    const cols = [["Strategy", 160], ["cell_area", 390], ["wire_area", 530], ["wire_len", 665], ["status", 795]];
    for (const [h, cx] of cols) out += `<text x="${cx}" y="${ty + 27}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.5" font-weight="700" fill="${PAL.YELLOW}">${h}</text>`;
    keys.forEach((key, i) => {
      const r = lr[key];
      const y = ty + 48 + i * rh;
      const op = i === 0 ? 1 : 0.2 + 0.8 * smooth(phaseAt(k, i * 0.14, i * 0.14 + 0.35));
      const isBad = key === "xy_wire", isBest = key === "x_refit" || key === "xy_cell";
      const bg = isBad ? "#FDECEB" : isBest ? "#E6F5F0" : i % 2 ? "#F8FAFC" : "#FFFFFF";
      out += `<g opacity="${op.toFixed(3)}">`;
      out += `<rect x="${tx}" y="${y}" width="${rw}" height="${rh - 6}" rx="4" fill="${bg}" stroke="${isBad ? PAL.CRIMSON : isBest ? PAL.TEAL : "rgba(15,23,42,0.10)"}" stroke-width="${isBad || isBest ? 1.8 : 1}"/>`;
      out += `<text x="160" y="${y + 30}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.5" font-weight="700" fill="${PAL.INK}">${r.label}</text>`;
      out += `<text x="390" y="${y + 30}" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="700" fill="${i > 0 ? PAL.MUTED : PAL.INK}">${r.cell_area}</text>`;
      out += `<text x="530" y="${y + 30}" text-anchor="middle" font-family="${PAL.MONO}" font-size="14" font-weight="800" fill="${isBad ? PAL.CRIMSON : isBest ? PAL.TEAL : PAL.INK}">${r.wire_area}</text>`;
      out += `<text x="665" y="${y + 30}" text-anchor="middle" font-family="${PAL.MONO}" font-size="13" font-weight="700" fill="${PAL.INK}">${r.wire_len}</text>`;
      out += `<text x="795" y="${y + 30}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="700" fill="${isBad ? PAL.CRIMSON : isBest ? PAL.TEAL : PAL.AMBER}">${isBad ? "TRAP 98>84" : isBest ? "BEST ✓" : key === "x_only" ? "OVERHANG" : "BASE"}</text>`;
      out += `</g>`;
    });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Plans 2–5 ALL report cell_area=70 while wire_area swings 84 → 98!" : "方案 2–5 纯单元面积全是 70，含线面积却在 84 与 98 间大幅震荡！", { tone: "amber", op: winFade(time, tT, Infinity) });
    return out;
  }

  if (v === "surprise_84_98") {
    const tS = cueTime(scene, "showShock", t0 + dur * 0.3);
    const tQ = cueTime(scene, "askFix", t0 + dur * 0.72);
    const kDrop = smooth(phaseAt(time, t0 + 0.5, tS));
    const cellDy = -1 * kDrop;
    const hNow = 7 - (1 - kDrop); // 6 -> 7
    let out = drawChrome({ title: en ? "09 · EXPECTATION VIOLATION: 84 → 98" : "09 · 反直觉现场：压 Y 后含线面积 84 → 98", hud: `BBOX_WIRE: 14×${hNow.toFixed(1)} = ${(14 * hNow).toFixed(0)}`, hudTone: kDrop > 0.5 ? "bad" : "good" });
    out += `<g clip-path="url(#s9-plot-clip)">`;
    for (let x = 0; x <= 18; x += 2) out += `<line x1="${sx(x, 18)}" y1="${PAD_T}" x2="${sx(x, 18)}" y2="${PAD_T + PLOT_H}" stroke="${PAL.GRID_SOFT}"/>`;
    for (let y = 0; y <= 8; y += 2) out += `<line x1="${PAD_L}" y1="${sy(y)}" x2="${PAD_L + PLOT_W}" y2="${sy(y)}" stroke="${PAL.GRID_SOFT}"/>`;
    // Bounding box outline
    const bbY0 = 1 + cellDy;
    out += `<rect x="${sx(0, 18)}" y="${sy(7)}" width="${sx(14, 18) - sx(0, 18)}" height="${sy(bbY0) - sy(7)}" fill="${kDrop > 0.5 ? "rgba(201,42,42,0.07)" : "rgba(22,94,80,0.06)"}" stroke="${kDrop > 0.5 ? PAL.CRIMSON : PAL.TEAL}" stroke-width="2" stroke-dasharray="6 4"/>`;
    for (const [id, box] of Object.entries(lr.x_refit.cells)) {
      out += drawSiliconCell({ pfx: "s9-", id, x: sx(box[0], 18), y: sy(box[3] + cellDy), w: sx(box[2], 18) - sx(box[0], 18), h: sy(box[1]) - sy(box[3]), coord: `y=[${(box[1] + cellDy).toFixed(1)},${(box[3] + cellDy).toFixed(1)}]` });
    }
    out += `<line x1="${sx(4, 18)}" y1="${sy(7)}" x2="${sx(14, 18)}" y2="${sy(7)}" stroke="${kDrop > 0.5 ? PAL.CRIMSON : PAL.INK}" stroke-width="6.5"/>`;
    out += `<text x="${sx(9, 18)}" y="${sy(7) - 12}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="700" fill="${kDrop > 0.5 ? PAL.CRIMSON : PAL.INK}">W STRANDED AT y = 7!</text>`;
    out += drawCaliperH("s9-", sx(0, 18), sx(14, 18), sy(0.05) + 22, `W=14  ·  H=${hNow.toFixed(1)}  ·  Area=${(14 * hNow).toFixed(0)}`, { bg: kDrop > 0.5 ? PAL.CRIMSON : PAL.TEAL, fg: "#FFFFFF", border: kDrop > 0.5 ? PAL.CRIMSON : PAL.TEAL });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Cells drop to y=0 while W stays at y=7 ⇒ height 6→7, area 84→98!" : "单元落到 y=0 但导线滞留 y=7 ⇒ 高度 6→7，面积 84→98！", { tone: "bad", op: winFade(time, tS, tQ) });
    out += floatPill(480, 90, en ? "Checkpoint: what fix turns Plan 4 into legal Plan 5 (area=84)?" : "检查点：做什么操作能把方案 4 修成合法方案 5（面积 84）？", { tone: "dark", op: winFade(time, tQ, Infinity) });
    return out;
  }

  if (v === "pareto_signoff") {
    const tP = cueTime(scene, "showPareto", t0 + dur * 0.3);
    const k = smooth(phaseAt(time, tP, tP + 1.0));
    const px = (area) => 170 + ((area - 78) / 48) * 650;
    const py = (wl) => 465 - ((wl - 9) / 4) * 300;
    const pts = [
      { k: "original", a: 120, wl: 12, col: PAL.MUTED, lbl: "Original (120,12)" },
      { k: "x_only", a: 96, wl: 12, col: PAL.AMBER, lbl: "x_only (96,12)" },
      { k: "xy_wire", a: 98, wl: 10, col: PAL.CRIMSON, lbl: "xy_wire (98,10) TRAP" },
      { k: "xy_cell", a: 84, wl: 10, col: PAL.TEAL, lbl: "x_refit / xy_cell (84,10) ★" },
    ];
    let out = drawChrome({ title: en ? "09 · PARETO FRONTIER: WIRE_AREA vs WIRELENGTH" : "09 · 帕累托前沿：含导线面积 vs 总线长", hud: "OPTIMUM: (84, 10)", hudTone: "good" });
    out += `<g clip-path="url(#s9-plot-clip)">`;
    out += `<line x1="170" y1="465" x2="820" y2="465" stroke="${PAL.INK}" stroke-width="1.6"/>`;
    out += `<line x1="170" y1="150" x2="170" y2="465" stroke="${PAL.INK}" stroke-width="1.6"/>`;
    out += `<text x="495" y="510" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.5" font-weight="700" fill="${PAL.INK}">wire_area (smaller is better ←)</text>`;
    out += `<text x="108" y="310" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.5" font-weight="700" fill="${PAL.INK}" transform="rotate(-90 108 310)">wire_len (shorter ↓)</text>`;
    // Optimal quadrant highlight
    out += `<rect x="170" y="${py(10) - 24}" width="${px(84) - 170 + 28}" height="${465 - py(10) + 24}" fill="rgba(22,94,80,0.09)" stroke="${PAL.TEAL}" stroke-dasharray="4 3" rx="6" opacity="${k.toFixed(2)}"/>`;
    for (const p of pts) {
      const cx = px(p.a), cy = py(p.wl);
      const big = p.k === "xy_cell";
      out += `<circle cx="${cx}" cy="${cy}" r="${big ? 11 : 8}" fill="${p.col}" stroke="#FFFFFF" stroke-width="2" filter="url(#s9-tag-sh)"/>`;
      out += `<text x="${cx + (p.a > 110 ? -12 : 0)}" y="${cy - (big ? 18 : 14)}" text-anchor="${p.a > 110 ? "end" : "middle"}" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${p.col}">${p.lbl}</text>`;
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Lower-left wins: (84, 10) strictly dominates every unpinned strategy" : "左下角胜出：(84, 10) 严格支配所有未修齐或未协同方案", { tone: "good", op: winFade(time, tP, Infinity) });
    return out;
  }

  // lab_handoff: K1-K4 + BUS_M1 preview
  const tL = cueTime(scene, "labPreview", t0 + dur * 0.25);
  const kL = smooth(phaseAt(time, tL, tL + 1.0));
  const br = evalCase(LAB);
  const plan = kL > 0.55 ? br.xy_co_opt : br.xy_unpinned;
  let out = drawChrome({ title: en ? "09 · CAPSTONE LAB: K1–K4 + BUS_M1 SIGNOFF" : "09 · 综合实验预告：K1–K4 + BUS_M1 签核", hud: `AREA=${plan.wire_area} · WL=${plan.wire_len}`, hudTone: kL > 0.55 ? "good" : "bad" });
  out += `<g clip-path="url(#s9-plot-clip)">`;
  for (let x = 0; x <= 18; x += 2) out += `<line x1="${sx(x, 18)}" y1="${PAD_T}" x2="${sx(x, 18)}" y2="${PAD_T + PLOT_H}" stroke="${PAL.GRID_SOFT}"/>`;
  for (const [id, box] of Object.entries(plan.cells)) {
    out += drawSiliconCell({ pfx: "s9-", id, x: sx(box[0], 18), y: sy(box[3]), w: sx(box[2], 18) - sx(box[0], 18), h: sy(box[1]) - sy(box[3]), coord: `[${box[0]},${box[2]}]` });
  }
  const w = plan.wire;
  out += `<line x1="${sx(w[0], 18)}" y1="${sy(w[1])}" x2="${sx(w[2], 18)}" y2="${sy(w[3])}" stroke="${kL > 0.55 ? PAL.TEAL : PAL.CRIMSON}" stroke-width="6.5"/>`;
  out += `<text x="${sx((w[0] + w[2]) / 2, 18)}" y="${sy(w[1]) - 12}" text-anchor="middle" font-family="${PAL.MONO}" font-size="11" font-weight="700" fill="${kL > 0.55 ? PAL.TEAL : PAL.CRIMSON}">BUS_M1 [${w[0]},${w[2]}] y=${w[1]} · WL=${plan.wire_len}</text>`;
  out += `</g>`;
  out += floatPill(480, 90, en ? "Fresh K1–K4 lab: catch 96→112 trap, pick co-opt (Area=96, WL=10)!" : "全新 K1–K4 实验：识别 96→112 陷阱，签核协同最优解 (96, 10)！", { tone: kL > 0.55 ? "good" : "bad", op: 1 });
  return out;
}
