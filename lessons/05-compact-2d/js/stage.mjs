import { BASE, metrics, run2D } from "./model.mjs";

const INK = "#112320", MUTED = "#5c706a", LINE = "#d7e0d6", PAPER = "#fcfcf8";
const COLS = { A: "#2d685f", B: "#3b6fa0", C: "#b45309", D: "#7c3aed" };
const FILLS = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5", D: "#f3eefe" };
const BAD = "#b42318", GOOD = "#1e6b4a", TEAL_SOFT = "#e6efe7";

function drawMini(res, ox, oy, wBox, hBox, label) {
  const sx = (x) => ox + 20 + (x / 14) * (wBox - 40);
  const sy = (y) => oy + hBox - 28 - (y / 10) * (hBox - 62);
  let s = `<rect x="${ox}" y="${oy}" width="${wBox}" height="${hBox}" rx="10" fill="#f5f7f2" stroke="${res.legal ? LINE : BAD}" stroke-width="${res.legal ? 1.2 : 2}"/>`;
  s += `<text x="${ox + 16}" y="${oy + 24}" font-size="13" font-weight="750" fill="${res.legal ? INK : BAD}">${label}  ·  ${res.w}×${res.h} = ${res.area}${res.legal ? "" : "  ✗"}</text>`;
  s += `<rect x="${sx(0)}" y="${sy(res.h)}" width="${sx(res.w) - sx(0)}" height="${sy(0) - sy(res.h)}" fill="none" stroke="${res.legal ? GOOD : BAD}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  for (const c of res.cells) {
    const x = sx(c.x), y = sy(c.y + c.h), w = sx(c.x + c.w) - x, h = sy(c.y) - y;
    const hit = res.overlaps.some((p) => p.includes(c.id));
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${hit ? "#fdecef" : FILLS[c.id]}" stroke="${hit ? BAD : COLS[c.id]}" stroke-width="2" opacity="0.92"/>`;
    s += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="13" font-weight="750" fill="${hit ? BAD : COLS[c.id]}">${c.id}</text>`;
  }
  return s;
}

export function renderScene(scene, time, state, data) {
  const en = data?.lang === "en", v = scene.view || scene.key;
  const base = metrics(BASE), xy = run2D("XY", 1, false), yx = run2D("YX", 1, false), dr = run2D("XY", 1, true);
  let out = `<rect width="960" height="640" fill="${PAPER}"/>` +
    `<text x="48" y="42" font-size="11.5" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#2d685f" letter-spacing="1.2">LAYOUT COMPACTION · 05</text>`;
  if (v === "pipeline") {
    out += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${en ? "2D Sequential Pipeline (X→Y vs Y→X)" : "把两趟 1D 串成二维压缩"}</text>`;
    out += drawMini(base, 54, 108, 410, 380, en ? "Original (BASE)" : "初始版图 BASE");
    out += drawMini(xy.final, 496, 108, 410, 380, en ? "X→Y Compacted" : "先 X 后 Y 终态");
    out += `<text x="480" y="540" text-anchor="middle" font-size="14" font-family="ui-monospace,monospace" fill="#364d47">build(axis1) → solve → REBUILD(axis2) → solve</text>`;
  } else if (v === "xy") {
    out += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${en ? "Order X→Y: Rebuild Graph Before Pass 2" : "先 X 后 Y：重建第二张约束图"}</text>`;
    out += drawMini(xy.pass1, 54, 108, 410, 380, en ? "After Pass 1 (X)" : "第 1 趟 (X) 后");
    out += drawMini(xy.final, 496, 108, 410, 380, en ? "After Pass 2 (Y)" : "第 2 趟 (Y) 后");
  } else if (v === "yx") {
    out += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${en ? "Side-by-Side: X→Y vs Y→X" : "并排对照：先 X 后 Y vs 先 Y 后 X"}</text>`;
    out += drawMini(xy.final, 54, 108, 410, 380, "X → Y");
    out += drawMini(yx.final, 496, 108, 410, 380, "Y → X");
    out += `<rect x="200" y="514" width="560" height="44" rx="10" fill="${TEAL_SOFT}" stroke="#2d685f"/>`;
    out += `<text x="480" y="542" text-anchor="middle" font-size="13.5" font-weight="700" font-family="ui-monospace,monospace" fill="#2d685f">X→Y: ${xy.final.w}×${xy.final.h}=${xy.final.area}   vs   Y→X: ${yx.final.w}×${yx.final.h}=${yx.final.area}</text>`;
  } else if (v === "fault") {
    out += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${en ? "Missing-Edge Trap: Silent Overlap!" : "漏边陷阱：看似压紧其实重叠"}</text>`;
    out += drawMini(xy.final, 54, 108, 410, 380, en ? "Full Rebuild (Legal)" : "完整重建（合法）");
    out += drawMini(dr.final, 496, 108, 410, 380, en ? "Dropped C-A Edge (ILLEGAL)" : "漏掉 C-A 边（非法）");
  } else {
    out += `<text x="48" y="68" font-size="22" font-weight="750" fill="${INK}">${en ? "Try Both Orders & Fault Injection Below" : "到下方并排实验台对比顺序与漏边"}</text>`;
    out += drawMini(xy.final, 54, 108, 410, 380, "X → Y");
    out += drawMini(yx.final, 496, 108, 410, 380, "Y → X");
  }
  return out;
}
