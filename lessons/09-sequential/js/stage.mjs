import { calc } from "./model.mjs";
const INK = "#112320", MUTED = "#5c706a", LINE = "#d7e0d6", PAPER = "#fcfcf8";
const COLS = { A: "#2d685f", B: "#3b6fa0", C: "#b45309" }, FILLS = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5" };
const BAD = "#b42318", GOOD = "#1e6b4a", AMBER = "#b45309";
function drawBox(r, ox, wBox, title) {
  const sx = (x) => ox + 20 + (x / 22) * (wBox - 40), sy = (y) => 475 - (y / 9) * 320;
  let s = `<rect x="${ox}" y="112" width="${wBox}" height="398" rx="10" fill="#f5f7f2" stroke="${r.pass ? GOOD : (r.key === "xy_wire" ? BAD : LINE)}" stroke-width="${r.pass || r.key === "xy_wire" ? 2 : 1.2}"/>`;
  s += `<text x="${ox + 16}" y="140" font-size="13.5" font-weight="750" fill="${INK}">${title}</text>`;
  s += `<text x="${ox + 16}" y="160" font-size="11.5" font-family="ui-monospace,monospace" fill="${r.key === "xy_wire" ? BAD : GOOD}">cell ${r.cellArea} · +wire ${r.wireArea} (${r.wireW}×${r.wireH}) · L=${r.wireLen}</text>`;
  const wy1 = Math.max(Math.max(...Object.values(r.cells).map((c) => c[3])), r.wire[1]);
  const wy0 = Math.min(...Object.values(r.cells).map((c) => c[1]));
  const wx1 = Math.max(Math.max(...Object.values(r.cells).map((c) => c[2])), r.wire[2]);
  s += `<rect x="${sx(0)}" y="${sy(wy1)}" width="${sx(wx1) - sx(0)}" height="${sy(wy0) - sy(wy1)}" fill="none" stroke="${r.key === "xy_wire" ? BAD : AMBER}" stroke-width="1.8" stroke-dasharray="6 4"/>`;
  for (const [k, c] of Object.entries(r.cells)) {
    const x = sx(c[0]), y = sy(c[3]), w = sx(c[2]) - x, h = sy(c[1]) - y;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${FILLS[k]}" stroke="${COLS[k]}" stroke-width="2"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="13" font-weight="750" fill="${COLS[k]}">${k}</text>`;
  }
  s += `<line x1="${sx(r.wire[0])}" y1="${sy(r.wire[1])}" x2="${sx(r.wire[2])}" y2="${sy(r.wire[3])}" stroke="#475569" stroke-width="5" stroke-linecap="round"/>`;
  return s;
}
export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en", v = scene.view || scene.key;
  const pairs = v === "metrics" ? ["original", "x_refit"] : (v === "surprise" ? ["x_refit", "xy_wire"] : ["xy_wire", "xy_cell"]);
  const [l, r] = pairs.map(calc);
  return `<rect width="960" height="640" fill="${PAPER}"/>` +
    `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#2d685f" letter-spacing="1.2">LAYOUT COMPACTION · 09 CAPSTONE</text>` +
    `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${v === "surprise" ? (en ? "Surprise: Y-Pass Jumps Area 84 → 98!" : "反直觉：压 Y 含线面积 84 → 98！") : (v === "metrics" ? (en ? "X-Pass + Refit Drops Area 120 → 84" : "X 压 + 修齐导线：120 → 84") : (en ? "Refitting W to y=6 Recovers Area 84" : "导线同步落到 y=6：重回 84"))}</text>` +
    drawBox(l, 54, 412, l.label) + drawBox(r, 494, 412, r.label) +
    `<text x="480" y="550" text-anchor="middle" font-size="13" font-family="ui-monospace,monospace" fill="${MUTED}">${en ? "Signoff target: width ≤ 14 · wire-inclusive area ≤ 84 · wirelength ≤ 10" : "签核目标：宽 ≤ 14 · 含线面积 ≤ 84 · 线长 ≤ 10"}</text>`;
}
