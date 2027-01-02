// Full-Bleed C¹-Continuous Editorial-Silicon SVG Stage Renderer for Lesson 05 (2D Sequential Compaction).
// Strictly additive smooth motion, winFade() crossfades, local overlap detail inset, zero rigid formula box.

import { phaseAt, smooth } from "./motion-kit.mjs";
import { LECTURE_CELLS, runLecture } from "./model.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, textW } from "../../../js/silicon-kit.mjs";

const VIEW_X = 24, VIEW_Y = 58, VIEW_W = 912, VIEW_H = 502;

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}
function winFade(t, tIn, tOut = Infinity, d = 0.45) {
  return smooth(phaseAt(t, tIn, tIn + d)) * (1 - (Number.isFinite(tOut) ? smooth(phaseAt(t, tOut, tOut + d)) : 0));
}
function pulseVal(t, freq = 3.6) { return 0.5 + 0.5 * Math.sin(t * freq); }
function floatPill(x, y, text, { tone = "dark", op = 1, fs = 11.2 } = {}) {
  if (op <= 0.02 || !text) return "";
  const w = Math.max(96, Math.ceil(textW(text, fs * 0.62)) + 26), h = 28, rx = x - w / 2;
  const bg = tone === "bad" ? PAL.CRIMSON : tone === "good" ? PAL.TEAL : tone === "amber" ? "#FFF7ED" : "rgba(20,22,26,0.93)";
  const fg = tone === "amber" ? PAL.AMBER : tone === "dark" ? PAL.YELLOW : "#FFFFFF";
  const bd = tone === "amber" ? "rgba(180,83,9,0.38)" : bg;
  return `<g opacity="${op.toFixed(3)}" pointer-events="none" filter="url(#s5-tag-sh)">` +
    `<rect x="${rx.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="${bg}" stroke="${bd}" stroke-width="1"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${PAL.MONO}" font-size="${fs}" font-weight="700" fill="${fg}">${text}</text></g>`;
}
function drawChrome({ title, hud, hudTone = "neutral" }) {
  let s = siliconDefs("s5-");
  s += `<defs><clipPath id="s5-plot-clip"><rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5"/></clipPath></defs>`;
  s += `<rect width="960" height="640" fill="url(#s5-wafer-bg)"/>`;
  s += `<path d="M14 22V14H22M946 22V14H938M14 618V626H22M946 618V626H938" fill="none" stroke="rgba(15,23,42,0.2)" stroke-width="1.2"/>`;
  s += `<rect x="24" y="26" width="8" height="8" fill="${PAL.YELLOW}" stroke="rgba(20,22,26,0.3)" stroke-width="0.9"/>`;
  s += `<text x="40" y="34" font-family="${PAL.MONO}" font-size="11.2" font-weight="700" letter-spacing="0.06em" fill="${PAL.MUTED}">${title}</text>`;
  if (hud) {
    const hw = Math.max(132, Math.ceil(textW(hud, 6.7)) + 26), hx = 936 - hw;
    const bg = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : "#FFFFFF";
    const fg = hudTone === "bad" ? "#FFFFFF" : hudTone === "yellow" ? PAL.YELLOW : hudTone === "good" ? PAL.TEAL : PAL.INK;
    const bd = hudTone === "bad" ? PAL.CRIMSON : hudTone === "yellow" ? PAL.INK : hudTone === "good" ? PAL.TEAL : "rgba(20,22,26,0.18)";
    s += `<rect x="${hx}" y="16" width="${hw}" height="28" rx="3" fill="${bg}" stroke="${bd}" stroke-width="1" filter="url(#s5-tag-sh)"/>`;
    s += `<text x="${hx + hw / 2}" y="34" text-anchor="middle" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${fg}">${hud}</text>`;
  }
  s += `<rect x="${VIEW_X}" y="${VIEW_Y}" width="${VIEW_W}" height="${VIEW_H}" rx="5" fill="#FFFFFF" stroke="rgba(20,22,26,0.11)" stroke-width="1"/>`;
  return s;
}

function drawPlot(cellsMap, { ox = 160, oy = 496, pw = 640, ph = 360, maxX = 14, maxY = 10, violSet = new Set(), bbox = null, bboxCol = PAL.TEAL } = {}) {
  const sx = (x) => ox + (x / maxX) * pw;
  const sy = (y) => oy - (y / maxY) * ph;
  let g = "";
  for (let x = 0; x <= maxX; x += 2) {
    g += `<line x1="${sx(x).toFixed(1)}" y1="${sy(maxY).toFixed(1)}" x2="${sx(x).toFixed(1)}" y2="${sy(0).toFixed(1)}" stroke="${x % 4 === 0 ? PAL.GRID : PAL.GRID_SOFT}"/>`;
    if (x % 2 === 0) g += `<text x="${sx(x).toFixed(1)}" y="${oy + 18}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= maxY; y += 2) {
    g += `<line x1="${sx(0).toFixed(1)}" y1="${sy(y).toFixed(1)}" x2="${sx(maxX).toFixed(1)}" y2="${sy(y).toFixed(1)}" stroke="${PAL.GRID_SOFT}"/>`;
    g += `<text x="${ox - 10}" y="${(sy(y) + 3.4).toFixed(1)}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${y}</text>`;
  }
  g += `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(maxX)}" y2="${sy(0)}" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;
  g += `<line x1="${sx(0)}" y1="${sy(maxY)}" x2="${sx(0)}" y2="${sy(0)}" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/>`;
  if (bbox) {
    g += `<rect x="${sx(0)}" y="${sy(bbox[1])}" width="${sx(bbox[0]) - sx(0)}" height="${sy(0) - sy(bbox[1])}" fill="none" stroke="${bboxCol}" stroke-width="2" stroke-dasharray="6 4"/>`;
  }
  for (const [id, r] of Object.entries(cellsMap)) {
    const [x, y, w, h] = r;
    g += drawSiliconCell({
      pfx: "s5-", id, x: sx(x), y: sy(y + h), w: sx(x + w) - sx(x), h: sy(y) - sy(y + h),
      viol: violSet.has(id), badgeSize: pw > 400 ? 24 : 19,
      coord: pw > 400 ? `(${x.toFixed(0)},${y.toFixed(0)})` : "",
    });
  }
  return g;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en";
  const t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  if (v === "pipeline") {
    const tStep = cueTime(scene, "stepPipeline", t0 + dur * 0.28);
    const tBase = cueTime(scene, "showBase", t0 + dur * 0.62);
    const kS = smooth(phaseAt(time, tStep, tStep + 0.9));

    let out = drawChrome({
      title: en ? "05 · 4-STAGE 2D COMPACTION PIPELINE" : "05 · 二维顺序压缩四步流水线",
      hud: "BASE: 13×9 = 117",
      hudTone: "yellow",
    });
    out += `<g clip-path="url(#s5-plot-clip)">`;
    const steps = [
      ["01", en ? "Build G1" : "建第一轴图"],
      ["02", en ? "Solve 1" : "求第一轴"],
      ["03", en ? "Rebuild G2" : "重建第二轴图", true],
      ["04", en ? "Solve 2" : "求第二轴"],
    ];
    steps.forEach(([num, lbl, hi], i) => {
      const bx = 92 + i * 206, by = 114;
      const on = hi && kS > 0.2;
      out += `<rect x="${bx}" y="${by}" width="164" height="54" rx="5" fill="${on ? PAL.INK : "#F8FAFC"}" stroke="${on ? PAL.YELLOW : "rgba(20,22,26,0.16)"}" stroke-width="${on ? 2.4 : 1.1}"/>`;
      out += `<text x="${bx + 14}" y="${by + 22}" font-family="${PAL.MONO}" font-size="9.6" font-weight="700" fill="${on ? PAL.YELLOW : PAL.TEAL}">${num}</text>`;
      out += `<text x="${bx + 14}" y="${by + 42}" font-family="${PAL.SANS}" font-size="14" font-weight="700" fill="${on ? "#FFFFFF" : PAL.INK}">${lbl}</text>`;
      if (i < 3) out += `<line x1="${bx + 170}" y1="${by + 27}" x2="${bx + 198}" y2="${by + 27}" stroke="#94A3B8" stroke-width="2" marker-end="url(#s5-arr-ink)"/>`;
    });
    const baseMap = Object.fromEntries(LECTURE_CELLS.map((c) => [c.id, [c.x, c.y, c.w, c.h]]));
    out += drawPlot(baseMap, { ox: 170, oy: 506, pw: 620, ph: 300, maxX: 14, maxY: 10, bbox: [13, 9], bboxCol: PAL.SLATE });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Step 03 is mandatory: rebuild Pass-2 graph from new coordinates!" : "第 03 步绝不能省：必须按第 1 趟新坐标重建第 2 轴约束图！", { tone: "amber", op: winFade(time, tStep, tBase) });
    out += floatPill(480, 90, en ? "Baseline: A, B, C, D occupy 13 × 9 = 117 (d_min = 1)" : "初态基线：A、B、C、D 占 13 × 9 = 117（d_min = 1）", { tone: "dark", op: winFade(time, tBase, Infinity) });
    return out;
  }

  if (v === "xy") {
    const tX = cueTime(scene, "passX", t0 + dur * 0.18);
    const tR = cueTime(scene, "rebuildEdge", t0 + dur * 0.45);
    const tY = cueTime(scene, "passY", t0 + dur * 0.72);
    const kX = smooth(phaseAt(time, tX, tX + 1.3));
    const kR = smooth(phaseAt(time, tR, tR + 0.8));
    const kY = smooth(phaseAt(time, tY, tY + 1.3));
    const cells = {
      A: [0, 0, 4, 3],
      B: [5, 2 - 2 * kY, 4, 4],
      C: [6 - 6 * kX, 7 - 3 * kY, 4, 2],
      D: [11 - 1 * kX, 0, 2, 5],
    };
    const w = 13 - 1 * kX, h = 9 - 3 * kY;

    let out = drawChrome({
      title: en ? "05 · X → Y: REBUILD SPAWNS A → C" : "05 · 先 X 后 Y：重建新建 A → C 垂直约束",
      hud: `${w.toFixed(0)}×${h.toFixed(0)} = ${(w * h).toFixed(0)}`,
      hudTone: kY > 0.7 ? "good" : "yellow",
    });
    out += `<g clip-path="url(#s5-plot-clip)">`;
    out += drawPlot(cells, { ox: 170, oy: 506, pw: 620, ph: 360, maxX: 14, maxY: 10, bbox: [w, h], bboxCol: kY > 0.5 ? PAL.TEAL : PAL.SLATE });
    if (kR > 0.05) {
      const sx = (x) => 170 + (x / 14) * 620, sy = (y) => 506 - (y / 10) * 360;
      out += `<g opacity="${kR.toFixed(3)}">`;
      out += `<line x1="${sx(2)}" y1="${sy(3)}" x2="${sx(2)}" y2="${sy(cells.C[1])}" stroke="${PAL.AMBER}" stroke-width="3.2" marker-end="url(#s5-arr-amber)"/>`;
      out += `<rect x="${sx(2) + 8}" y="${sy((3 + cells.C[1]) / 2) - 12}" width="92" height="22" rx="3" fill="${PAL.AMBER}"/>`;
      out += `<text x="${sx(2) + 54}" y="${sy((3 + cells.C[1]) / 2) + 3}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.4" font-weight="700" fill="#FFFFFF">NEW A→C</text>`;
      out += `</g>`;
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Pass 1 (X): C glides over A — new X-overlap spawns edge A → C!" : "第 1 趟 (X)：C 滑到 A 正上方，新产生垂直约束边 A → C！", { tone: "amber", op: winFade(time, tR, tY) });
    out += floatPill(480, 90, en ? "Pass 2 (Y): C rests at y = 4  ⇒  12 × 6 = 72 (−38%)" : "第 2 趟 (Y)：C 稳停在 y = 4 ⇒ 12 × 6 = 72（缩减 38%）", { tone: "good", op: winFade(time, tY, Infinity) });
    return out;
  }

  if (v === "yx") {
    const tC = cueTime(scene, "corridorClaim", t0 + dur * 0.25);
    const tRes = cueTime(scene, "yxResult", t0 + dur * 0.65);
    const kY = smooth(phaseAt(time, tC, tC + 1.3));
    const kX = smooth(phaseAt(time, tRes, tRes + 1.3));
    const cells = {
      A: [0, 0, 4, 3],
      B: [5, 2 - 2 * kY, 4, 4],
      C: [6 - 6 * kX, 7 - 2 * kY, 4, 2],
      D: [11 - 1 * kX, 0, 2, 5],
    };
    const w = 13 - 1 * kX, h = 9 - 2 * kY;
    let out = drawChrome({
      title: en ? "05 · Y → X: CORRIDOR CLAIMED BY B" : "05 · 先 Y 后 X：走廊被 B 抢占",
      hud: `${w.toFixed(0)}×${h.toFixed(0)} = ${(w * h).toFixed(0)}`,
      hudTone: "yellow",
    });
    out += `<g clip-path="url(#s5-plot-clip)">`;
    out += drawPlot(cells, { ox: 170, oy: 506, pw: 620, ph: 360, maxX: 14, maxY: 10, bbox: [w, h], bboxCol: PAL.AMBER });
    out += `</g>`;
    out += floatPill(480, 90, en ? "Pass 1 (Y): B blocks C at y = 5 before C can leave column 6" : "第 1 趟 (Y)：C 尚未左移就被 B 顶在 y = 5", { tone: "amber", op: winFade(time, tC, tRes) });
    out += floatPill(480, 90, en ? "Pass 2 (X): C stays locked at y = 5  ⇒  12 × 7 = 84 (+12 vs X→Y)" : "第 2 趟 (X)：C 锁死在 y = 5 ⇒ 12 × 7 = 84（比 X→Y 大 12）", { tone: "dark", op: winFade(time, tRes, Infinity) });
    return out;
  }

  if (v === "stale") {
    const tCrash = cueTime(scene, "crashAC", t0 + dur * 0.25);
    const tFake = cueTime(scene, "fake60", t0 + dur * 0.56);
    const kC = smooth(phaseAt(time, tCrash, tCrash + 1.2));
    const cells = {
      A: [0, 0, 4, 3],
      B: [5, 0, 4, 4],
      C: [0, 4 - 4 * kC, 4, 2],
      D: [10, 0, 2, 5],
    };
    const isHit = kC > 0.3;
    const h = 6 - 1 * kC;
    let out = drawChrome({
      title: en ? "05 · SKIPPING REBUILD → SILENT A ∩ C CRASH" : "05 · 跳过重建：静默重叠故障",
      hud: isHit ? "12×5 = 60  (A∩C ✗)" : "12×6 = 72",
      hudTone: isHit ? "bad" : "good",
    });
    out += `<g clip-path="url(#s5-plot-clip)">`;
    out += drawPlot(cells, { ox: 150, oy: 506, pw: 520, ph: 340, maxX: 14, maxY: 10, violSet: isHit ? new Set(["A", "C"]) : new Set(), bbox: [12, h], bboxCol: isHit ? PAL.CRIMSON : PAL.TEAL });
    if (isHit) {
      const p = pulseVal(time, 5.2);
      const sx = (x) => 150 + (x / 14) * 520, sy = (y) => 506 - (y / 10) * 340;
      const ovH = Math.max(0, sy(0) - sy(Math.min(3, cells.C[1] + 2)));
      out += `<rect x="${sx(0)}" y="${sy(Math.min(3, cells.C[1] + 2))}" width="${sx(4) - sx(0)}" height="${ovH}" fill="url(#s5-viol)" stroke="${PAL.CRIMSON}" stroke-width="${(2 + p).toFixed(1)}"/>`;
      // Local magnified crash inset in clear right whitespace
      out += `<rect x="692" y="218" width="210" height="160" rx="6" fill="rgba(255,255,255,0.97)" stroke="${PAL.CRIMSON}" stroke-width="1.8" filter="url(#s5-drag-sh)"/>`;
      out += `<rect x="692" y="218" width="210" height="24" rx="5" fill="${PAL.CRIMSON}"/>`;
      out += `<text x="702" y="234" font-family="${PAL.MONO}" font-size="9.2" font-weight="700" fill="#FFFFFF">${en ? "SILENT CRASH · A ∩ C" : "静默重叠 · A ∩ C"}</text>`;
      out += `<rect x="744" y="264" width="106" height="68" fill="#E6F5F0" stroke="${PAL.TEAL}" stroke-width="2"/>`;
      out += `<rect x="744" y="286" width="106" height="46" fill="url(#s5-viol)" stroke="${PAL.CRIMSON}" stroke-width="2"/>`;
      out += `<text x="797" y="309" text-anchor="middle" font-family="${PAL.MONO}" font-size="11.5" font-weight="800" fill="${PAL.CRIMSON_DEEP}">A ∩ C</text>`;
      out += `<text x="797" y="358" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.8" font-weight="700" fill="${PAL.CRIMSON}">fake area = 60 ✗</text>`;
    }
    out += `</g>`;
    out += floatPill(480, 90, en ? "Old graph omits A→C: C drops directly onto A!" : "旧图漏掉了 A→C 约束边，C 直接砸到 A 上发生物理重叠！", { tone: "bad", op: winFade(time, tCrash, tFake) });
    out += floatPill(480, 90, en ? "Fake bbox 12×5 = 60 looks better — independent 2D DRC is mandatory!" : "假面积 12×5 = 60 看似更小，必须依赖独立 2D DRC 校验！", { tone: "bad", op: winFade(time, tFake, Infinity) });
    return out;
  }

  // ==================== SCENE 5: SIDE-BY-SIDE COMPARISON ====================
  const tCmp = cueTime(scene, "compareArea", t0 + 0.6);
  const tLab = cueTime(scene, "labPreview", t0 + dur * 0.65);
  const xy = runLecture({ order: "XY", gap: 1, dropAC: false }).final.cells;
  const yx = runLecture({ order: "YX", gap: 1, dropAC: false }).final.cells;

  let out = drawChrome({
    title: en ? "05 · SIDE-BY-SIDE: X→Y (72) VS Y→X (84)" : "05 · 并排对比：X→Y (72) vs Y→X (84)",
    hud: "72 vs 84 (−14%)",
    hudTone: "good",
  });
  out += `<g clip-path="url(#s5-plot-clip)">`;
  out += `<rect x="52" y="128" width="414" height="388" rx="6" fill="#F8FAFC" stroke="${PAL.TEAL}" stroke-width="2"/>`;
  out += `<text x="72" y="158" font-family="${PAL.MONO}" font-size="12" font-weight="800" fill="${PAL.TEAL}">X → Y  ·  12×6 = 72 (−38%)</text>`;
  out += drawPlot(xy, { ox: 88, oy: 484, pw: 344, ph: 290, maxX: 14, maxY: 10, bbox: [12, 6], bboxCol: PAL.TEAL });

  out += `<rect x="494" y="128" width="414" height="388" rx="6" fill="#F8FAFC" stroke="${PAL.AMBER}" stroke-width="2"/>`;
  out += `<text x="514" y="158" font-family="${PAL.MONO}" font-size="12" font-weight="800" fill="${PAL.AMBER}">Y → X  ·  12×7 = 84 (−28%)</text>`;
  out += drawPlot(yx, { ox: 530, oy: 484, pw: 344, ph: 290, maxX: 14, maxY: 10, bbox: [12, 7], bboxCol: PAL.AMBER });
  out += `</g>`;
  out += floatPill(480, 90, en ? "Order alone shifts legal area by 14% (72 vs 84)" : "仅交换压缩顺序，合法面积就相差 14%（72 vs 84）", { tone: "dark", op: winFade(time, tCmp, tLab) });
  out += floatPill(480, 90, en ? "↓ Below: 3 ECO tickets on a fresh 5-cell layout (M1–M5)" : "↓ 向下滚动完成 3 张 ECO 工单（全新 5 单元版图 M1–M5）", { tone: "good", op: winFade(time, tLab, Infinity) });
  return out;
}
