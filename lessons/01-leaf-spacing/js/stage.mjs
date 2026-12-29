// Pure-function SVG stage renderer for Lesson 01 (Leaf Cells, Bounding Box & Spacing Rules)
// Fuses muranfei's 2D↔2.5D layer peek + Y-axis projection brackets into unified paper-ink SVG.
import { phaseAt, smooth, interpolate } from "./motion-kit.mjs";
import { TINY, evaluate } from "./model.mjs";

const INK = "#112320";
const MUTED = "#5c706a";
const LINE = "#d7e0d6";
const PAPER = "#fcfcf8";
const CELL_A = "#2d685f";
const CELL_B = "#3b6fa0";
const CELL_C = "#b45309";
const WIRE = "#475569";
const GOOD = "#1e6b4a";
const BAD = "#b42318";
const AMBER = "#b45309";
const AMBER_SOFT = "#fff4e5";
const BAD_SOFT = "#fdecef";
const TEAL_SOFT = "#e6efe7";

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}

function makeMapper() {
  const padL = 78, padT = 92, plotW = 588, plotH = 412;
  const maxX = 24, maxY = 10;
  return {
    padL, padT, plotW, plotH, maxX, maxY,
    sx: (x) => padL + (x / maxX) * plotW,
    sy: (y) => padT + plotH - (y / maxY) * plotH,
  };
}

function drawFrame(m, isEn, title, sub) {
  let s = `<rect width="960" height="640" fill="${PAPER}"/>`;
  s += `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="${CELL_A}" letter-spacing="1.2">LAYOUT COMPACTION · 01</text>`;
  s += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${title}</text>`;
  s += `<text x="912" y="42" text-anchor="end" font-size="11.5" fill="${MUTED}">${sub}</text>`;
  // Grid
  for (let x = 0; x <= m.maxX; x += 2) {
    const px = m.sx(x);
    s += `<line x1="${px}" y1="${m.padT}" x2="${px}" y2="${m.padT + m.plotH}" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}" stroke-width="1"/>`;
    if (x % 4 === 0) s += `<text x="${px}" y="${m.padT + m.plotH + 18}" text-anchor="middle" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= m.maxY; y += 1) {
    const py = m.sy(y);
    s += `<line x1="${m.padL}" y1="${py}" x2="${m.padL + m.plotW}" y2="${py}" stroke="${y % 2 === 0 ? "#dde4dc" : "#edf1ea"}" stroke-width="1"/>`;
    if (y % 2 === 0) s += `<text x="${m.padL - 10}" y="${py + 4}" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}">${y}</text>`;
  }
  s += `<rect x="${m.padL}" y="${m.padT}" width="${m.plotW}" height="${m.plotH}" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;
  return s;
}

function drawNotes(heading, lines, badge = "") {
  const x = 694, y = 92, w = 228, h = 412;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#f5f7f2" stroke="${LINE}" stroke-width="1"/>`;
  s += `<text x="${x + 16}" y="${y + 30}" font-size="13.5" font-weight="700" fill="${INK}">${heading}</text>`;
  if (badge) {
    s += `<rect x="${x + 16}" y="${y + 42}" width="${w - 32}" height="24" rx="6" fill="${TEAL_SOFT}"/>`;
    s += `<text x="${x + 26}" y="${y + 58}" font-size="11" font-family="ui-monospace,monospace" font-weight="700" fill="${CELL_A}">${badge}</text>`;
  }
  let ly = y + (badge ? 92 : 66);
  for (const ln of lines) {
    const col = ln.startsWith("!") ? BAD : (ln.startsWith("+") ? GOOD : (ln.startsWith("*") ? AMBER : "#364d47"));
    const clean = /^[!+*]/.test(ln) ? ln.slice(1) : ln;
    s += `<text x="${x + 16}" y="${ly}" font-size="12.5" font-weight="${/^[!+*]/.test(ln) ? 700 : 500}" fill="${col}">${clean}</text>`;
    ly += 30;
  }
  return s;
}

function drawCellsFlat(m, cells, { showCoords = false, wire = true, viol = false } = {}) {
  const colors = { A: CELL_A, B: CELL_B, C: CELL_C };
  const fills = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5" };
  let s = "";
  for (const [id, r] of Object.entries(cells)) {
    const x = m.sx(r[0]), y = m.sy(r[3]), w = m.sx(r[2]) - x, h = m.sy(r[1]) - y;
    const stroke = (id === "B" && viol) ? BAD : colors[id];
    const fill = (id === "B" && viol) ? BAD_SOFT : fills[id];
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`;
    s += `<text x="${x + w / 2}" y="${y + h / 2 + (showCoords ? -2 : 5)}" text-anchor="middle" font-size="16" font-weight="750" fill="${stroke}">${id}</text>`;
    if (showCoords) {
      s += `<text x="${x + w / 2}" y="${y + h / 2 + 14}" text-anchor="middle" font-size="10" font-family="ui-monospace,monospace" fill="${INK}">(${r[0]},${r[1]})→(${r[2]},${r[3]})</text>`;
    }
  }
  if (wire) {
    const w = TINY.wire.seg;
    const x1 = m.sx(w[0]), x2 = m.sx(w[2]), yw = m.sy(w[1]);
    s += `<line x1="${x1}" y1="${yw}" x2="${x2}" y2="${yw}" stroke="${WIRE}" stroke-width="5" stroke-linecap="round"/>`;
    s += `<circle cx="${x1}" cy="${yw}" r="4.5" fill="${WIRE}"/>`;
    s += `<circle cx="${x2}" cy="${yw}" r="4.5" fill="${WIRE}"/>`;
    s += `<text x="${(x1 + x2) / 2}" y="${yw - 11}" text-anchor="middle" font-size="11.5" font-weight="700" font-family="ui-monospace,monospace" fill="${WIRE}">W · M1 (4,7)→(16,7)</text>`;
  }
  return s;
}

export function renderScene(scene, time, state, data) {
  const isEn = data?.lang === "en";
  const m = makeMapper();
  const t0 = scene.start ?? 0;
  const dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;

  let out = "";
  if (v === "whitespace") {
    out += drawFrame(m, isEn, isEn ? "Where the Whitespace Hides" : "版图里有多少空白", isEn ? "tiny_compact starter" : "示例版图 tiny_compact");
    out += drawCellsFlat(m, TINY.cells, { showCoords: false, wire: true });
    const tGap = cueTime(scene, "showGaps", t0 + dur * 0.25);
    const k = smooth(phaseAt(time, tGap, tGap + 0.9));
    if (k > 0.01) {
      const gx = (x0, x1) => {
        const px0 = m.sx(x0), px1 = m.sx(x1), py = m.sy(3.5);
        return `<g opacity="${k.toFixed(3)}">
          <rect x="${px0}" y="${m.sy(5)}" width="${px1 - px0}" height="${m.sy(2) - m.sy(5)}" fill="${AMBER_SOFT}" stroke="${AMBER}" stroke-width="1" stroke-dasharray="4 3"/>
          <line x1="${px0 + 4}" y1="${py}" x2="${px1 - 4}" y2="${py}" stroke="${AMBER}" stroke-width="2"/>
          <text x="${(px0 + px1) / 2}" y="${py - 7}" text-anchor="middle" font-size="12" font-weight="700" fill="${AMBER}">gap = 4</text>
        </g>`;
      };
      out += gx(4, 8) + gx(12, 16);
    }
    out += drawNotes(isEn ? "1 · Compaction Goal" : "1 · 压缩目标", [
      isEn ? "3 leaf cells: A, B, C" : "3 个叶单元：A、B、C",
      isEn ? "1 metal wire: W (M1)" : "1 根金属导线：W (M1)",
      isEn ? "*Two empty gaps: 4 + 4" : "*两段空白：4 + 4",
      isEn ? "+Keep connectivity intact" : "+保持连接关系不变",
      isEn ? "+Respect min_gap = 1" : "+遵守最小间距 min_gap = 1",
    ], "chip 24 × 10");
  } else if (v === "layers") {
    out += drawFrame(m, isEn, isEn ? "Leaf Cells & 2.5D Layer Peek" : "叶单元与 2.5D 叠层视角", isEn ? "fused layer view" : "融合叠层视角");
    const tExp = cueTime(scene, "explode", t0 + dur * 0.42);
    const k = smooth(phaseAt(time, tExp, tExp + 1.2));
    const lift = k * 42;
    const skew = k * 14;
    // Lower base plane (cells)
    out += `<g opacity="${(0.45 + 0.55 * (1 - k * 0.25)).toFixed(3)}">`;
    if (k > 0.05) {
      out += `<polygon points="${m.padL},${m.padT + m.plotH} ${m.sx(24)},${m.padT + m.plotH} ${m.sx(24) + skew},${m.padT + 20} ${m.padL + skew},${m.padT + 20}" fill="#eef2eb" stroke="${LINE}" stroke-width="1" stroke-dasharray="4 3" opacity="${k.toFixed(3)}"/>`;
      out += `<text x="${m.padL + 10}" y="${m.padT + m.plotH - 10}" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}" opacity="${k.toFixed(3)}">${isEn ? "CELL LAYER" : "单元层 (Cells)"}</text>`;
    }
    out += drawCellsFlat(m, TINY.cells, { showCoords: true, wire: false });
    out += `</g>`;
    // Elevated M1 wire plane (fused 2.5D peek in paper-ink!)
    const w = TINY.wire.seg;
    const x1 = m.sx(w[0]) + skew * 0.7, x2 = m.sx(w[2]) + skew * 0.7, yw = m.sy(w[1]) - lift;
    if (k > 0.05) {
      out += `<rect x="${x1 - 18}" y="${yw - 24}" width="${x2 - x1 + 36}" height="48" rx="6" fill="rgba(71,85,105,0.08)" stroke="${WIRE}" stroke-width="1.2" stroke-dasharray="5 3" opacity="${k.toFixed(3)}"/>`;
      out += `<line x1="${m.sx(w[0])}" y1="${m.sy(w[1])}" x2="${x1}" y2="${yw}" stroke="${MUTED}" stroke-width="1" stroke-dasharray="3 3" opacity="${k.toFixed(3)}"/>`;
      out += `<line x1="${m.sx(w[2])}" y1="${m.sy(w[1])}" x2="${x2}" y2="${yw}" stroke="${MUTED}" stroke-width="1" stroke-dasharray="3 3" opacity="${k.toFixed(3)}"/>`;
      out += `<text x="${x1 - 10}" y="${yw - 10}" font-size="10.5" font-family="ui-monospace,monospace" font-weight="700" fill="${WIRE}" opacity="${k.toFixed(3)}">M1 LAYER</text>`;
    }
    out += `<line x1="${x1}" y1="${yw}" x2="${x2}" y2="${yw}" stroke="${WIRE}" stroke-width="5.5" stroke-linecap="round"/>`;
    out += `<circle cx="${x1}" cy="${yw}" r="4.5" fill="${WIRE}"/>`;
    out += `<circle cx="${x2}" cy="${yw}" r="4.5" fill="${WIRE}"/>`;
    out += `<text x="${(x1 + x2) / 2}" y="${yw + 18}" text-anchor="middle" font-size="11.5" font-weight="700" font-family="ui-monospace,monospace" fill="${WIRE}">W · (4,7)→(16,7)</text>`;

    out += drawNotes(isEn ? "2 · Coordinates & Layers" : "2 · 坐标与图层", [
      "A: (0, 2) → (4, 5)",
      "B: (8, 2) → (12, 5)",
      "C: (16, 1) → (20, 6)",
      "*W: M1 row y = 7",
      isEn ? "2.5D tilt separates M1" : "2.5D 轻展分离 M1 层",
      isEn ? "from leaf-cell shapes" : "与下方叶单元矩形",
    ], "2 layers · 4 shapes");
  } else if (v === "bbox") {
    out += drawFrame(m, isEn, isEn ? "Two Bounding-Box Rules" : "包围盒两种口径", isEn ? "cell-only vs wire-inclusive" : "仅单元 vs 含导线");
    out += drawCellsFlat(m, TINY.cells, { showCoords: false, wire: true });
    const tCell = cueTime(scene, "cellBox", t0 + dur * 0.15);
    const tWire = cueTime(scene, "wireBox", t0 + dur * 0.45);
    const kC = smooth(phaseAt(time, tCell, tCell + 0.7));
    const kW = smooth(phaseAt(time, tWire, tWire + 0.8));
    if (kC > 0.01) {
      out += `<rect x="${m.sx(0)}" y="${m.sy(6)}" width="${m.sx(20) - m.sx(0)}" height="${m.sy(1) - m.sy(6)}" fill="none" stroke="${CELL_A}" stroke-width="2.6" stroke-dasharray="8 4" opacity="${kC.toFixed(3)}"/>`;
      out += `<text x="${m.sx(10)}" y="${m.sy(1) + 28}" text-anchor="middle" font-size="12" font-weight="700" font-family="ui-monospace,monospace" fill="${CELL_A}" opacity="${kC.toFixed(3)}">${isEn ? "cell-only: 20 × 5 = 100" : "仅单元: 20 × 5 = 100"}</text>`;
    }
    if (kW > 0.01) {
      out += `<rect x="${m.sx(0)}" y="${m.sy(7)}" width="${m.sx(20) - m.sx(0)}" height="${m.sy(1) - m.sy(7)}" fill="rgba(180,83,9,0.06)" stroke="${AMBER}" stroke-width="2.8" opacity="${kW.toFixed(3)}"/>`;
      out += `<text x="${m.sx(10)}" y="${m.sy(7) - 24}" text-anchor="middle" font-size="12.5" font-weight="750" font-family="ui-monospace,monospace" fill="${AMBER}" opacity="${kW.toFixed(3)}">${isEn ? "wire-inclusive: 20 × 6 = 120 (+20)" : "含导线 W: 20 × 6 = 120 (+20)"}</text>`;
    }
    out += drawNotes(isEn ? "3 · Honest Area Metric" : "3 · 面积口径统一", [
      isEn ? "y min (C bottom) = 1" : "下界（C 底边）= 1",
      isEn ? "+cell-only y max = 6" : "+仅单元上界 = 6",
      isEn ? "20 × 5 = 100" : "面积 = 20 × 5 = 100",
      isEn ? "*wire W lifts y max = 7" : "*导线 W 抬高上界至 7",
      isEn ? "*20 × 6 = 120" : "*面积 = 20 × 6 = 120",
      isEn ? "Always state the rule!" : "后续课程均标明口径",
    ], "checkpoint");
  } else if (v === "spacing") {
    const tProj = cueTime(scene, "projectY", t0 + dur * 0.12);
    const tLeg = cueTime(scene, "slideLegal", t0 + dur * 0.36);
    const tViol = cueTime(scene, "slideViol", t0 + dur * 0.72);
    const p1 = smooth(phaseAt(time, tLeg, tLeg + 1.0));
    const p2 = smooth(phaseAt(time, tViol, tViol + 0.8));
    const bx = interpolate(interpolate(8, 5, p1), 4, p2);
    const ev = evaluate(Math.round(bx * 10) / 10, 2, 1, true);
    const isBad = bx < 4.99;

    out += drawFrame(m, isEn, isEn ? "Y-Projection & Min Spacing" : "投影与最小间距", isEn ? "min_gap = 1" : "最小间距 min_gap = 1");
    // Fused Y-axis projection brackets
    const kP = smooth(phaseAt(time, tProj, tProj + 0.7));
    if (kP > 0.01) {
      out += `<g opacity="${kP.toFixed(3)}">`;
      out += `<rect x="${m.padL - 34}" y="${m.sy(5)}" width="12" height="${m.sy(2) - m.sy(5)}" rx="3" fill="${CELL_A}" opacity="0.78"/>`;
      out += `<rect x="${m.padL - 18}" y="${m.sy(5)}" width="12" height="${m.sy(2) - m.sy(5)}" rx="3" fill="${isBad ? BAD : CELL_B}" opacity="0.78"/>`;
      out += `<text x="${m.padL - 44}" y="${m.sy(3.5) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="${AMBER}">ov=3</text>`;
      out += `</g>`;
    }
    // Legal boundary dashed line at x = 5
    out += `<line x1="${m.sx(5)}" y1="${m.sy(5.6)}" x2="${m.sx(5)}" y2="${m.sy(1.4)}" stroke="${GOOD}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
    out += `<text x="${m.sx(5)}" y="${m.sy(1.4) + 14}" text-anchor="middle" font-size="10.5" font-family="ui-monospace,monospace" fill="${GOOD}">x=5 min</text>`;
    const cellsDraw = { A: TINY.cells.A, B: [bx, 2, bx + 4, 5], C: TINY.cells.C };
    out += drawCellsFlat(m, cellsDraw, { showCoords: false, wire: true, viol: isBad });
    const gap = Math.max(0, bx - 4);
    out += `<text x="${m.sx(2 + bx / 2)}" y="${m.sy(5.35)}" text-anchor="middle" font-size="12.5" font-weight="750" font-family="ui-monospace,monospace" fill="${isBad ? BAD : GOOD}">gap=${gap.toFixed(1)} ${isBad ? "✗" : "✓"}</text>`;

    out += drawNotes(isEn ? "4 · Spacing Rule" : "4 · 间距判定", [
      isEn ? "Y-overlap(A, B) = 3 > 0" : "纵轴投影重叠 = 3 > 0",
      isEn ? "Must check X-gap ≥ 1" : "必须检查 X 间距 ≥ 1",
      `B.x0 = ${bx.toFixed(1)}`,
      isBad ? (isEn ? "!gap = 0 < 1 (VIOLATION)" : "!间距 = 0 < 1（违例）") : (isEn ? "+gap ≥ 1 (LEGAL)" : "+间距 ≥ 1（合法）"),
      isEn ? "No overlap in Y → no X rule" : "若纵轴不重叠 → 无须检查",
    ], ev.legal ? "LEGAL" : "VIOLATION");
  } else {
    out += drawFrame(m, isEn, isEn ? "Try It in the Lab Below" : "到下方实验台亲手验证", isEn ? "lesson 01 → 02" : "衔接第 02 课");
    out += drawCellsFlat(m, { A: TINY.cells.A, B: [5, 2, 9, 5], C: TINY.cells.C }, { showCoords: true, wire: true });
    out += drawNotes(isEn ? "5 · Next Steps" : "5 · 实验提示", [
      isEn ? "Drag B along X and Y" : "调整 B 的 X、Y 位置",
      isEn ? "Toggle wire in bbox" : "切换包围盒是否含 W",
      isEn ? "+Find exact x=5 limit" : "+找到 x=5 合法极限",
      isEn ? "+Lift B to y=6 (disjoint)" : "+把 B 移到 y=6 脱开投影",
      isEn ? "Next: Constraint Graph" : "下一课：约束图建模",
    ], "ready");
  }

  return out;
}
