import { phaseAt, smooth, interpolate } from "./motion-kit.mjs";
import { BASE, compact1dX } from "./model.mjs";

const INK = "#112320", MUTED = "#5c706a", LINE = "#d7e0d6", PAPER = "#fcfcf8";
const COLORS = { A: "#2d685f", B: "#3b6fa0", C: "#b45309" };
const FILLS = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5" };
const GOOD = "#1e6b4a", AMBER = "#b45309", TEAL_SOFT = "#e6efe7";

function cueTime(sc, act, fb) { const c = (sc.cues || []).find((x) => x.action === act); return c ? (c.from ?? c.at ?? fb) : fb; }
function map() { const padL = 78, padT = 92, W = 588, H = 408; return { padL, padT, W, H, sx: (x) => padL + (x / 22) * W, sy: (y) => padT + H - (y / 8) * H }; }

function frame(m, title, sub) {
  let s = `<rect width="960" height="640" fill="${PAPER}"/>` +
    `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#2d685f" letter-spacing="1.2">LAYOUT COMPACTION · 04</text>` +
    `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${title}</text>` +
    `<text x="912" y="42" text-anchor="end" font-size="11.5" fill="${MUTED}">${sub}</text>`;
  for (let x = 0; x <= 22; x += 2) { s += `<line x1="${m.sx(x)}" y1="${m.padT}" x2="${m.sx(x)}" y2="${m.padT + m.H}" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}"/>`; if (x % 4 === 0) s += `<text x="${m.sx(x)}" y="${m.padT + m.H + 18}" text-anchor="middle" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}">${x}</text>`; }
  for (let y = 0; y <= 8; y += 1) { s += `<line x1="${m.padL}" y1="${m.sy(y)}" x2="${m.padL + m.W}" y2="${m.sy(y)}" stroke="${y % 2 === 0 ? "#dde4dc" : "#edf1ea"}"/>`; if (y % 2 === 0) s += `<text x="${m.padL - 10}" y="${m.sy(y) + 4}" text-anchor="end" font-size="11" font-family="ui-monospace,monospace" fill="${MUTED}">${y}</text>`; }
  return s + `<rect x="${m.padL}" y="${m.padT}" width="${m.W}" height="${m.H}" fill="none" stroke="${LINE}" stroke-width="1.5"/>`;
}
function notes(h, lines, badge = "") {
  const x = 694, y = 92, w = 228, hh = 408;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="12" fill="#f5f7f2" stroke="${LINE}"/><text x="${x + 16}" y="${y + 30}" font-size="13.5" font-weight="700" fill="${INK}">${h}</text>`;
  if (badge) s += `<rect x="${x + 16}" y="${y + 42}" width="${w - 32}" height="24" rx="6" fill="${TEAL_SOFT}"/><text x="${x + 24}" y="${y + 58}" font-size="11" font-family="ui-monospace,monospace" font-weight="700" fill="#2d685f">${badge}</text>`;
  let ly = y + (badge ? 92 : 66);
  for (const ln of lines) { const col = ln.startsWith("+") ? GOOD : (ln.startsWith("*") ? AMBER : "#364d47"); s += `<text x="${x + 16}" y="${ly}" font-size="12" font-weight="${/^[+*]/.test(ln) ? 700 : 500}" fill="${col}">${ln.replace(/^[+*]/, "")}</text>`; ly += 28; }
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en", m = map(), t0 = scene.start ?? 0, dur = Math.max(1, (scene.end ?? t0 + 10) - t0), v = scene.view || scene.key;
  let out = "";
  const drawGhostsAndCells = (xs, pinned = "") => {
    let s = "";
    for (const c of BASE) {
      s += `<rect x="${m.sx(c.x0)}" y="${m.sy(c.y0 + c.h)}" width="${m.sx(c.x0 + c.w) - m.sx(c.x0)}" height="${m.sy(c.y0) - m.sy(c.y0 + c.h)}" rx="4" fill="none" stroke="#b8c4bc" stroke-width="1.4" stroke-dasharray="5 4"/>`;
      const nx = xs[c.id];
      const w = m.sx(nx + c.w) - m.sx(nx), h = m.sy(c.y0) - m.sy(c.y0 + c.h);
      s += `<rect x="${m.sx(nx)}" y="${m.sy(c.y0 + c.h)}" width="${w}" height="${h}" rx="4" fill="${FILLS[c.id]}" stroke="${pinned === c.id ? AMBER : COLORS[c.id]}" stroke-width="${pinned === c.id ? 3 : 2.2}"/>`;
      s += `<text x="${m.sx(nx) + w / 2}" y="${m.sy(c.y0 + c.h) + h / 2 + 5}" text-anchor="middle" font-size="15" font-weight="750" fill="${COLORS[c.id]}">${c.id}${pinned === c.id ? " 📌" : ""}</text>`;
    }
    return s;
  };
  if (v === "sweep") {
    const tS = cueTime(scene, "slide", t0 + dur * 0.25), k = smooth(phaseAt(time, tS, tS + 1.2));
    const xs = { A: 0, B: interpolate(8, 5, k), C: interpolate(16, 10, k) };
    out += frame(m, en ? "1D X-Axis Sweep" : "沿 X 轴从左到右逐块紧压", "20 → 14");
    out += drawGhostsAndCells(xs);
    out += notes(en ? "1 · Single Pass" : "1 · 单趟改写", ["A: 0 → 0 (Δ=0)", "B: 8 → 5 (Δ=−3)", "C: 16 → 10 (Δ=−6)", en ? "+Width: 20 → 14 (−30%)" : "+总宽：20 → 14 (−30%)"], `w = ${(xs.C + 4).toFixed(1)}`);
  } else if (v === "saturate") {
    const r = compact1dX({ minGap: 1 });
    out += frame(m, en ? "Every Gap Hits min_gap" : "所有间距饱和到 min_gap", "gap = 1");
    out += drawGhostsAndCells(r.xs);
    out += `<text x="${m.sx(4.5)}" y="${m.sy(5.4)}" text-anchor="middle" font-size="12" font-weight="700" fill="${GOOD}">gap=1</text>`;
    out += `<text x="${m.sx(9.5)}" y="${m.sy(5.4)}" text-anchor="middle" font-size="12" font-weight="700" fill="${GOOD}">gap=1</text>`;
    out += notes(en ? "2 · Tight Gaps" : "2 · 间距饱和", ["+gap(A, B) = 1", "+gap(B, C) = 1", en ? "Zero slack on X chain" : "横向链松弛量全部归零"], "saturated");
  } else if (v === "fixed") {
    const r = compact1dX({ minGap: 1 });
    out += frame(m, en ? "Fixed Point: Pass 2 Moves 0" : "不动点：再跑第二趟动 0 块", "Δ = 0");
    out += drawGhostsAndCells(r.xs);
    out += notes(en ? "3 · Idempotence" : "3 · 算法不动点", ["Pass 1: 20 → 14", en ? "+Pass 2: 14 → 14 (0 moved)" : "+第 2 趟：14 → 14（动 0 块）", en ? "Already at min legal X" : "已达最小合法坐标"], "pass2 Δ=0");
  } else if (v === "pin") {
    const tL = cueTime(scene, "lockB", t0 + dur * 0.2), k = smooth(phaseAt(time, tL, tL + 0.8));
    const r = compact1dX({ minGap: 1, pinB: true });
    out += frame(m, en ? "Fixed Pin B Blocks Downstream" : "固定模块 B 卡住下游 C", "width = 17");
    out += drawGhostsAndCells({ A: 0, B: 8, C: interpolate(16, 13, k) }, "B");
    out += notes(en ? "4 · Pin Constraint" : "4 · Pin 约束", ["*B pinned at x = 8", "C: 16 → 13 (blocked)", en ? "Width: 20 → 17" : "总宽：20 → 17", en ? "Savings drop: 6 → 3" : "节省量：6 → 3"], "w = 17");
  } else {
    const r = compact1dX({ minGap: 1 });
    out += frame(m, en ? "Invariant: Y Coordinates Untouched" : "不变量：Y 坐标完全不变", "lesson 04 → 05");
    out += drawGhostsAndCells(r.xs);
    out += notes(en ? "5 · Y Invariance" : "5 · Y 坐标不变", ["+A.y = [2, 5]", "+B.y = [2, 5]", "+C.y = [1, 6]", en ? "Next: 2D (X→Y vs Y→X)" : "下一课：二维顺序压缩"], "Δy = 0");
  }
  return out;
}
