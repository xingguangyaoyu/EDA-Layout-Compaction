import { STRATEGIES, calc } from "./model.mjs";
const REF_PYTHON = `def signoff_check(key):
    r = calc(key)
    return r["wire_w"] <= 14 and r["wire_area"] <= 84 and r["wire_len"] <= 10`;
export function mountLab(root, getLang) {
  let active = "xy_wire";
  const el = (id) => document.getElementById(id);
  function render() {
    const en = getLang() === "en", r = calc(active);
    const svg = el("lab-svg");
    if (svg) {
      const sx = (x) => 56 + (x / 22) * 570, sy = (y) => 260 - (y / 9) * 212;
      const cols = { A: "#2d685f", B: "#3b6fa0", C: "#b45309" }, fills = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5" };
      let s = `<rect width="680" height="320" fill="#fcfcf8"/>`;
      for (let x = 0; x <= 22; x += 2) { s += `<line x1="${sx(x)}" y1="36" x2="${sx(x)}" y2="260" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}"/>`; if (x % 4 === 0) s += `<text x="${sx(x)}" y="278" text-anchor="middle" font-size="10" font-family="ui-monospace,monospace" fill="#5c706a">${x}</text>`; }
      const wy1 = Math.max(Math.max(...Object.values(r.cells).map((c) => c[3])), r.wire[1]);
      const wy0 = Math.min(...Object.values(r.cells).map((c) => c[1]));
      const wx1 = Math.max(Math.max(...Object.values(r.cells).map((c) => c[2])), r.wire[2]);
      s += `<rect x="${sx(0)}" y="${sy(wy1)}" width="${sx(wx1) - sx(0)}" height="${sy(wy0) - sy(wy1)}" fill="none" stroke="${r.pass ? "#1e6b4a" : "#b42318"}" stroke-width="2" stroke-dasharray="6 4"/>`;
      for (const [k, c] of Object.entries(r.cells)) {
        const x = sx(c[0]), y = sy(c[3]), w = sx(c[2]) - x, h = sy(c[1]) - y;
        s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fills[k]}" stroke="${cols[k]}" stroke-width="2"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="13" font-weight="750" fill="${cols[k]}">${k}</text>`;
      }
      s += `<line x1="${sx(r.wire[0])}" y1="${sy(r.wire[1])}" x2="${sx(r.wire[2])}" y2="${sy(r.wire[3])}" stroke="#475569" stroke-width="5" stroke-linecap="round"/>`;
      s += `<text x="56" y="302" font-size="11" font-family="ui-monospace,monospace" fill="#364d47">${r.label}  ·  cell=${r.cellW}×${r.cellH}=${r.cellArea}  ·  +wire=${r.wireW}×${r.wireH}=${r.wireArea}  ·  L=${r.wireLen}</text>`;
      svg.innerHTML = s;
    }
    const m = el("lab-metrics");
    if (m) m.innerHTML = `<div class="kpi ${r.wireW <= 14 ? "ok" : "bad"}"><b>${r.wireW}</b><span>${en ? "width (≤14)" : "宽度 (≤14)"}</span></div><div class="kpi"><b>${r.cellArea}</b><span>${en ? "cell-only" : "仅单元面积"}</span></div><div class="kpi ${r.wireArea <= 84 ? "ok" : "bad"}"><b>${r.wireArea}</b><span>${en ? "+wire (≤84)" : "含线面积 (≤84)"}</span></div><div class="kpi ${r.wireLen <= 10 ? "ok" : "bad"}"><b>${r.wireLen}</b><span>${en ? "wire len (≤10)" : "线长 (≤10)"}</span></div>`;
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify(r, null, 2));
    const fb = el("lab-feedback");
    if (fb) {
      fb.className = "lab-feedback " + (r.pass ? "ok" : "bad");
      fb.textContent = r.pass
        ? (en ? `SIGNOFF PASS: ${r.label} meets width ≤ 14, wire-inclusive area ≤ 84, and wirelength ≤ 10!` : `签核通过：${r.label} 同时满足宽 ≤ 14、含线面积 ≤ 84、线长 ≤ 10！`)
        : (en ? `SIGNOFF FAIL: ${r.label} misses at least one target (notice 84 → 98 when W stays at y=7!).` : `未通过签核：${r.label} 至少有一项指标超标（注意 W 留在 y=7 时面积 84 → 98）。`);
    }
    root?.querySelectorAll("[data-strat]").forEach((b) => b.classList.toggle("btn-primary", b.dataset.strat === active));
  }
  root?.querySelectorAll("[data-strat]").forEach((b) => b.addEventListener("click", () => { active = b.dataset.strat; render(); }));
  el("lab-reset")?.addEventListener("click", () => { active = "original"; render(); });
  render(); return { refresh: render };
}
