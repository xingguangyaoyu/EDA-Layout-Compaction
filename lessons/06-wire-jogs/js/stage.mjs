// Pure-function SVG stage renderer for Lesson 06 (Wire Stretching & Orthogonal Jogs)
// Fuses thy031's overhang + detour overlay + live vertex list into unified paper-ink SVG.
import { phaseAt, smooth, interpolate } from "./motion-kit.mjs";
import { COMPACTED, evaluate } from "./model.mjs";

const INK = "#112320", MUTED = "#5c706a", LINE = "#d7e0d6", PAPER = "#fcfcf8";
const CELL_A = "#2d685f", CELL_B = "#3b6fa0", CELL_C = "#b45309", WIRE = "#475569";
const GOOD = "#1e6b4a", BAD = "#b42318", AMBER = "#b45309";
const AMBER_SOFT = "#fff4e5", BAD_SOFT = "#fdecef", TEAL_SOFT = "#e6efe7";

function cueTime(scene, action, fallback) {
  const c = (scene.cues || []).find((x) => x.action === action);
  return c ? (c.from ?? c.at ?? fallback) : fallback;
}

function makeMapper() {
  const padL = 78, padT = 92, plotW = 588, plotH = 408;
  const maxX = 20, maxY = 11;
  return {
    padL, padT, plotW, plotH, maxX, maxY,
    sx: (x) => padL + (x / maxX) * plotW,
    sy: (y) => padT + plotH - (y / maxY) * plotH,
  };
}

function drawFrame(m, title, sub) {
  let s = `<rect width="960" height="640" fill="${PAPER}"/>`;
  s += `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="${CELL_A}" letter-spacing="1.2">LAYOUT COMPACTION · 06</text>`;
  s += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${title}</text>`;
  s += `<text x="912" y="42" text-anchor="end" font-size="11.5" fill="${MUTED}">${sub}</text>`;
  for (let x = 0; x <= m.maxX; x += 2) {
    const px = m.sx(x);
    s += `<line x1="${px}" y1="${m.padT}" x2="${px}" y2="${m.padT + m.plotH}" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}"/>`;
    if (x % 4 === 0) s += `<text x="${px}" y="${m.padT + m.plotH + 18}" text-anchor="middle" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}">${x}</text>`;
  }
  for (let y = 0; y <= m.maxY; y += 1) {
    const py = m.sy(y);
    s += `<line x1="${m.padL}" y1="${py}" x2="${m.padL + m.plotW}" y2="${py}" stroke="${y % 2 === 0 ? "#dde4dc" : "#edf1ea"}"/>`;
    if (y % 2 === 0) s += `<text x="${m.padL - 10}" y="${py + 4}" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}">${y}</text>`;
  }
  s += `<rect x="${m.padL}" y="${m.padT}" width="${m.plotW}" height="${m.plotH}" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;
  return s;
}

function drawNotes(heading, lines, badge = "") {
  const x = 694, y = 92, w = 228, h = 408;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#f5f7f2" stroke="${LINE}"/>`;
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

function drawCells(m, bTop, bBad = false) {
  const cells = { A: COMPACTED.cells.A, B: [5, 2, 9, bTop], C: COMPACTED.cells.C };
  const colors = { A: CELL_A, B: bBad ? BAD : CELL_B, C: CELL_C };
  const fills = { A: "#e6efe7", B: bBad ? BAD_SOFT : "#e7eff8", C: "#fff4e5" };
  let s = "";
  for (const [id, r] of Object.entries(cells)) {
    const x = m.sx(r[0]), y = m.sy(r[3]), w = m.sx(r[2]) - x, h = m.sy(r[1]) - y;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fills[id]}" stroke="${colors[id]}" stroke-width="2.2"/>`;
    s += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="16" font-weight="750" fill="${colors[id]}">${id}</text>`;
  }
  return s;
}

function drawWire(m, pts, { color = WIRE, dash = "" } = {}) {
  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${m.sx(x).toFixed(1)},${m.sy(y).toFixed(1)}`).join(" ");
  let s = `<path d="${d}" fill="none" stroke="${color}" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  for (const [x, y] of pts) s += `<circle cx="${m.sx(x)}" cy="${m.sy(y)}" r="4.5" fill="${color}"/>`;
  return s;
}

export function renderScene(scene, time, state, data) {
  const isEn = data?.lang === "en";
  const m = makeMapper();
  const t0 = scene.start ?? 0;
  const dur = Math.max(1, (scene.end ?? t0 + 10) - t0);
  const v = scene.view || scene.key;
  let out = "";

  if (v === "overhang") {
    out += drawFrame(m, isEn ? "Wires Overhang After Compaction" : "单元压紧后导线悬空了", "bbox width 14 vs W=16");
    out += drawCells(m, 5, false);
    out += `<line x1="${m.sx(14)}" y1="${m.padT}" x2="${m.sx(14)}" y2="${m.padT + m.plotH}" stroke="${GOOD}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    out += drawWire(m, [[4, 7], [14, 7]], { color: WIRE });
    out += drawWire(m, [[14, 7], [16, 7]], { color: BAD, dash: "6 4" });
    out += `<text x="${m.sx(15)}" y="${m.sy(7) - 12}" text-anchor="middle" font-size="12" font-weight="750" fill="${BAD}">+2 overhang</text>`;
    out += drawNotes(isEn ? "1 · Overhang Problem" : "1 · 悬空问题", [
      isEn ? "Cells end at x = 14" : "单元右边界：x = 14",
      isEn ? "!Wire W ends at x = 16" : "!导线 W 停在 x = 16",
      isEn ? "!2 units stick out past C" : "!多出 2 格悬空段",
      isEn ? "Fix: stretch_wire_to_bbox" : "修复：stretch_wire_to_bbox",
    ], "overhang = +2");
  } else if (v === "refit") {
    const tTrim = cueTime(scene, "trimWire", t0 + dur * 0.28);
    const k = smooth(phaseAt(time, tTrim, tTrim + 0.9));
    const rx = interpolate(16, 14, k);
    out += drawFrame(m, isEn ? "Refitting Endpoints to BBox" : "stretch_wire_to_bbox 修齐端点", isEn ? "straight & legal" : "直线合法");
    out += drawCells(m, 5, false);
    out += drawWire(m, [[4, 7], [rx, 7]], { color: k > 0.9 ? GOOD : WIRE });
    out += `<text x="${m.sx((4 + rx) / 2)}" y="${m.sy(7) - 12}" text-anchor="middle" font-size="12" font-weight="700" font-family="ui-monospace,monospace" fill="${GOOD}">L = ${(rx - 4).toFixed(1)}</text>`;
    out += drawNotes(isEn ? "2 · Endpoint Refit" : "2 · 端点修齐", [
      isEn ? "Right endpoint: 16 → 14" : "右端点：16 → 14",
      isEn ? "+Wire length: 12 → 10" : "+导线长度：12 → 10",
      isEn ? "+Clearance above B = 2" : "+距 B 顶部余量 = 2",
      isEn ? "+No jog needed yet" : "+无需弯折",
    ], "L = 10 · LEGAL");
  } else if (v === "collide") {
    const tR = cueTime(scene, "raiseB", t0 + dur * 0.22);
    const k = smooth(phaseAt(time, tR, tR + 1.0));
    const bTop = interpolate(5, 8, k);
    const hit = bTop > 6.1;
    out += drawFrame(m, isEn ? "Obstacle Collision on Row 7" : "遇到障碍块：直线相撞", "B.y1 = 8");
    out += drawCells(m, bTop, hit);
    out += drawWire(m, [[4, 7], [14, 7]], { color: hit ? BAD : WIRE });
    if (hit) {
      out += `<rect x="${m.sx(5)}" y="${m.sy(7.4)}" width="${m.sx(9) - m.sx(5)}" height="${m.sy(6.6) - m.sy(7.4)}" fill="rgba(180,35,24,0.22)" stroke="${BAD}" stroke-width="1.5" stroke-dasharray="4 2"/>`;
      out += `<text x="${m.sx(7)}" y="${m.sy(8) - 10}" text-anchor="middle" font-size="12" font-weight="750" fill="${BAD}">${isEn ? "COLLISION!" : "穿块冲突！"}</text>`;
    }
    out += drawNotes(isEn ? "3 · Collision" : "3 · 几何冲突", [
      `B.y1 = ${bTop.toFixed(1)}`,
      isEn ? "Straight wire at y = 7" : "直线导线位于 y = 7",
      hit ? (isEn ? "!Clearance < min_gap (1)" : "!间隙不足 min_gap (1)") : "checking...",
      isEn ? "Need orthogonal detour" : "必须插入正交弯折",
    ], hit ? "VIOLATION" : "checking");
  } else if (v === "jog") {
    const tJ = cueTime(scene, "showJog", t0 + dur * 0.25);
    const k = smooth(phaseAt(time, tJ, tJ + 1.1));
    const dy = interpolate(7, 9, k);
    out += drawFrame(m, isEn ? "Orthogonal Jog Detour (add_jog)" : "add_jog 插入正交弯折", "detour y = 9");
    out += drawCells(m, 8, false);
    out += drawWire(m, [[4, 7], [10, 7]], { color: "#cbd5e1", dash: "5 4" });
    const pts = [[4, 7], [4, dy], [10, dy], [10, 7], [14, 7]];
    out += drawWire(m, pts, { color: k > 0.85 ? GOOD : AMBER });
    if (k > 0.5) {
      out += `<text x="${m.sx(4) - 10}" y="${m.sy(8)}" text-anchor="end" font-size="11.5" font-weight="700" fill="${AMBER}">+2</text>`;
      out += `<text x="${m.sx(10) + 10}" y="${m.sy(8)}" text-anchor="start" font-size="11.5" font-weight="700" fill="${AMBER}">+2</text>`;
      out += `<text x="${m.sx(7)}" y="${m.sy(dy) - 10}" text-anchor="middle" font-size="12" font-weight="700" font-family="ui-monospace,monospace" fill="${GOOD}">y = ${dy.toFixed(1)} · gap = ${(dy - 8).toFixed(1)}</text>`;
    }
    out += `<rect x="78" y="532" width="588" height="44" rx="8" fill="#f5f7f2" stroke="${LINE}"/>`;
    out += `<text x="94" y="559" font-size="12" font-family="ui-monospace,monospace" fill="${INK}">pts = [(4,7), (4,${dy.toFixed(0)}), (10,${dy.toFixed(0)}), (10,7), (14,7)]  ·  L = ${(10 + 2 * (dy - 7)).toFixed(0)}</text>`;
    out += drawNotes(isEn ? "4 · Detour & Penalty" : "4 · 弯折与代价", [
      isEn ? "5 vertices in polyline" : "折线共 5 个顶点",
      isEn ? "+Clearance restored = 1" : "+间隙恢复合法 = 1",
      isEn ? "*Penalty = 2 × Δy = +4" : "*代价 = 2 × Δy = +4",
      isEn ? "*Length: 10 → 14" : "*总长：10 → 14",
    ], "L = 14 (+4)");
  } else {
    out += drawFrame(m, isEn ? "Try Wire Stretch & Jog Below" : "到下方实验台对比代价", "lesson 06 → 07");
    out += drawCells(m, 8, false);
    out += drawWire(m, evaluate(8, true, true, 1).pts, { color: GOOD });
    out += drawNotes(isEn ? "5 · Lab & Next" : "5 · 实验与衔接", [
      isEn ? "Raise B from y=5 to y=9" : "把 B 顶边从 5 调到 9",
      isEn ? "Toggle refit & add_jog" : "切换修齐与正交弯折",
      isEn ? "Watch vertex list update" : "观察顶点列表同步变化",
      isEn ? "Next: Shear / Channel Lite" : "下一课：通道剪切",
    ], "ready");
  }
  return out;
}
