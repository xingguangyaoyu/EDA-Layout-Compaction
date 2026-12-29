import { TINY, evaluate } from "./model.mjs";
import { UI } from "./i18n.mjs";

const REF_PYTHON = `def evaluate(bx, by, min_gap=1, include_wire=True):
    cells = {"A": [0,2,4,5], "B": [bx,by,bx+4,by+3], "C": [16,1,20,6]}
    ab_ov = max(0, min(cells["A"][3], cells["B"][3]) - max(cells["A"][1], cells["B"][1]))
    ab_gap = cells["B"][0] - cells["A"][2] if cells["A"][2] <= cells["B"][0] else -1
    return {"ab_ov": ab_ov, "ab_gap": ab_gap, "viol": ab_ov > 0 and ab_gap < min_gap}`;

export function mountLab(root, getLang) {
  let state = { bx: 8, by: 2, minGap: 1, includeWire: true, view3d: false };
  const el = (id) => document.getElementById(id);

  function render() {
    const lang = getLang();
    const en = lang === "en";
    const s = UI[lang] || UI.zh;
    const ev = evaluate(state.bx, state.by, state.minGap, state.includeWire);

    const svg = el("lab-svg");
    if (svg) {
      const padL = 56, padT = 28, W = 590, H = 250, maxX = 24, maxY = 10;
      const sx = (x) => padL + (x / maxX) * W;
      const sy = (y) => padT + H - (y / maxY) * H;
      const lift = state.view3d ? 18 : 0;
      const colors = { A: "#2d685f", B: ev.legal ? "#3b6fa0" : "#b42318", C: "#b45309" };
      const fills = { A: "#e6efe7", B: ev.legal ? "#e7eff8" : "#fdecef", C: "#fff4e5" };
      let g = `<rect width="680" height="320" fill="#fcfcf8"/>`;
      for (let x = 0; x <= maxX; x += 2) {
        g += `<line x1="${sx(x)}" y1="${padT}" x2="${sx(x)}" y2="${padT + H}" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}"/>`;
        if (x % 4 === 0) g += `<text x="${sx(x)}" y="${padT + H + 16}" text-anchor="middle" font-size="10.5" font-family="ui-monospace,monospace" fill="#5c706a">${x}</text>`;
      }
      for (let y = 0; y <= maxY; y += 2) {
        g += `<line x1="${padL}" y1="${sy(y)}" x2="${padL + W}" y2="${sy(y)}" stroke="#dde4dc"/>`;
        g += `<text x="${padL - 8}" y="${sy(y) + 4}" text-anchor="end" font-size="10.5" font-family="ui-monospace,monospace" fill="#5c706a">${y}</text>`;
      }
      // Y-projection brackets
      g += `<rect x="${padL - 32}" y="${sy(ev.cells.A[3])}" width="8" height="${sy(ev.cells.A[1]) - sy(ev.cells.A[3])}" rx="2" fill="#2d685f" opacity="0.8"/>`;
      g += `<rect x="${padL - 21}" y="${sy(ev.cells.B[3])}" width="8" height="${sy(ev.cells.B[1]) - sy(ev.cells.B[3])}" rx="2" fill="${colors.B}" opacity="0.8"/>`;
      // BBox dashed outline
      const bb = ev.bboxSelected;
      g += `<rect x="${sx(bb.x0)}" y="${sy(bb.y1)}" width="${sx(bb.x1) - sx(bb.x0)}" height="${sy(bb.y0) - sy(bb.y1)}" fill="none" stroke="${state.includeWire ? "#b45309" : "#2d685f"}" stroke-width="2" stroke-dasharray="6 4"/>`;
      for (const [id, r] of Object.entries(ev.cells)) {
        const x = sx(r[0]), y = sy(r[3]), w = sx(r[2]) - x, h = sy(r[1]) - y;
        g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fills[id]}" stroke="${colors[id]}" stroke-width="2"/>`;
        g += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="750" fill="${colors[id]}">${id}</text>`;
      }
      const w = TINY.wire.seg;
      g += `<line x1="${sx(w[0])}" y1="${sy(w[1]) - lift}" x2="${sx(w[2])}" y2="${sy(w[3]) - lift}" stroke="#475569" stroke-width="5" stroke-linecap="round"/>`;
      g += `<text x="${sx(10)}" y="${sy(7) - lift - 8}" text-anchor="middle" font-size="10.5" font-family="ui-monospace,monospace" font-weight="700" fill="#475569">W (M1)</text>`;
      svg.innerHTML = g;
    }

    const mEl = el("lab-metrics");
    if (mEl) {
      mEl.innerHTML =
        `<div class="kpi"><b>${ev.ab.gap}</b><span>gap(A,B)</span></div>` +
        `<div class="kpi"><b>${ev.ab.yOverlap}</b><span>Y-ov(A,B)</span></div>` +
        `<div class="kpi"><b>${bbText(ev.bboxSelected)}</b><span>bbox</span></div>` +
        `<div class="kpi ${ev.legal ? "ok" : "bad"}"><b>${ev.legal ? (en ? "LEGAL" : "合法") : (en ? "VIOL" : "违例")}</b><span>${en ? "status" : "状态"}</span></div>`;
    }
    const set = (id, v) => { const n = el(id); if (n) n.textContent = v; };
    set("lbl-lab-bx", `${en ? "Cell B X" : "单元 B 横坐标 X"} = ${state.bx}`);
    set("lbl-lab-by", `${en ? "Cell B Y" : "单元 B 纵坐标 Y"} = ${state.by}`);
    set("lbl-lab-gap", `min_gap = ${state.minGap}`);
    set("lab-py", REF_PYTHON);
    set("lab-json", JSON.stringify({ bx: state.bx, by: state.by, min_gap: state.minGap, include_wire: state.includeWire, ab: ev.ab, bbox: ev.bboxSelected, legal: ev.legal }, null, 2));
    set("lab-feedback", ev.legal
      ? (ev.ab.active
          ? (en ? `Legal: Y-overlap is ${ev.ab.yOverlap}, gap margin = +${ev.ab.margin}.` : `合法：纵轴重叠 ${ev.ab.yOverlap}，间距余量 +${ev.ab.margin}。`)
          : (en ? `Legal: Y-spans are disjoint — no X-spacing constraint applies between A and B!` : `合法：A 与 B 的纵轴投影已脱开，不再触发横向间距约束！`))
      : (en ? `Violation: spacing rule broken (gap ${ev.ab.gap} < ${state.minGap}).` : `违例：间距不足（当前间距 ${ev.ab.gap} < ${state.minGap}）。`));
    const fb = el("lab-feedback");
    if (fb) fb.className = "lab-feedback " + (ev.legal ? "ok" : "bad");
  }

  function bbText(b) { return `${b.w}×${b.h}=${b.area}`; }

  el("rng-bx")?.addEventListener("input", (e) => { state.bx = Number(e.target.value); render(); });
  el("rng-by")?.addEventListener("input", (e) => { state.by = Number(e.target.value); render(); });
  el("rng-gap")?.addEventListener("input", (e) => { state.minGap = Number(e.target.value); render(); });
  el("chk-wire")?.addEventListener("change", (e) => { state.includeWire = e.target.checked; render(); });
  el("chk-3d")?.addEventListener("change", (e) => { state.view3d = e.target.checked; render(); });
  root?.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [bx, by, g] = btn.dataset.preset.split(",").map(Number);
      state.bx = bx; state.by = by; state.minGap = g;
      el("rng-bx").value = String(bx); el("rng-by").value = String(by); el("rng-gap").value = String(g);
      render();
    });
  });
  el("lab-reset")?.addEventListener("click", () => {
    state = { bx: 8, by: 2, minGap: 1, includeWire: true, view3d: false };
    el("rng-bx").value = "8"; el("rng-by").value = "2"; el("rng-gap").value = "1";
    el("chk-wire").checked = true; el("chk-3d").checked = false;
    render();
  });

  render();
  return { refresh: render };
}
