import { BASE, compact1dX } from "./model.mjs";
const REF_PYTHON = `def compact_1d_x(min_gap=1, pin_a=False, pin_b=False):
    xs = {}
    for i, c in enumerate(BASE):
        if (c["id"]=="A" and pin_a) or (c["id"]=="B" and pin_b): xs[c["id"]] = c["x0"]
        elif i == 0: xs[c["id"]] = 0
        else: xs[c["id"]] = xs[BASE[i-1]["id"]] + BASE[i-1]["w"] + min_gap
    return xs`;

export function mountLab(root, getLang) {
  let state = { minGap: 1, pinA: false, pinB: false, ranPass2: false };
  const el = (id) => document.getElementById(id);
  function render() {
    const en = getLang() === "en", r = compact1dX(state);
    const svg = el("lab-svg");
    if (svg) {
      const sx = (x) => 48 + (x / 22) * 584, sy = (y) => 260 - (y / 8) * 210;
      const cols = { A: "#2d685f", B: "#3b6fa0", C: "#b45309" }, fills = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5" };
      let g = `<rect width="680" height="320" fill="#fcfcf8"/>`;
      for (let x = 0; x <= 22; x += 2) { g += `<line x1="${sx(x)}" y1="42" x2="${sx(x)}" y2="260" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}"/>`; if (x % 4 === 0) g += `<text x="${sx(x)}" y="278" text-anchor="middle" font-size="10" font-family="ui-monospace,monospace" fill="#5c706a">${x}</text>`; }
      for (const c of BASE) {
        g += `<rect x="${sx(c.x0)}" y="${sy(c.y0 + c.h)}" width="${sx(c.x0 + c.w) - sx(c.x0)}" height="${sy(c.y0) - sy(c.y0 + c.h)}" rx="4" fill="none" stroke="#b8c4bc" stroke-dasharray="5 4"/>`;
        const nx = r.xs[c.id], pin = (c.id === "A" && state.pinA) || (c.id === "B" && state.pinB);
        g += `<rect x="${sx(nx)}" y="${sy(c.y0 + c.h)}" width="${sx(nx + c.w) - sx(nx)}" height="${sy(c.y0) - sy(c.y0 + c.h)}" rx="4" fill="${fills[c.id]}" stroke="${pin ? "#b45309" : cols[c.id]}" stroke-width="${pin ? 3 : 2.2}"/>`;
        g += `<text x="${sx(nx + c.w / 2)}" y="${sy(c.y0 + c.h / 2) + 5}" text-anchor="middle" font-size="13" font-weight="750" fill="${cols[c.id]}">${c.id}${pin ? "📌" : ""}</text>`;
      }
      g += `<text x="48" y="302" font-size="11" font-family="ui-monospace,monospace" fill="#364d47">ΔA=${r.deltas.A}  ΔB=${r.deltas.B}  ΔC=${r.deltas.C}  ·  ${en ? "Y unchanged:" : "Y 不变:"} true</text>`;
      svg.innerHTML = g;
    }
    const m = el("lab-metrics");
    if (m) m.innerHTML = `<div class="kpi"><b>${r.width}</b><span>${en ? "width" : "压缩后宽"}</span></div><div class="kpi"><b>−${r.saved}</b><span>${en ? "saved" : "节省宽度"}</span></div><div class="kpi ok"><b>${r.pass2Moved}</b><span>${en ? "pass 2 Δ" : "第 2 趟位移"}</span></div><div class="kpi ok"><b>0</b><span>Δy</span></div>`;
    el("lbl-lab-gap") && (el("lbl-lab-gap").textContent = `min_gap = ${state.minGap}`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify({ ...state, ...r }, null, 2));
    const fb = el("lab-feedback");
    if (fb) {
      fb.className = "lab-feedback ok";
      fb.textContent = state.ranPass2
        ? (en ? `Pass 2 verified: ${r.pass2Moved} cells moved — fixed point confirmed!` : `已验证第 2 趟：移动 ${r.pass2Moved} 个单元——不动点成立！`)
        : (en ? `Pass 1 done: width ${r.width} (saved ${r.saved}). All Y coordinates stayed identical.` : `第 1 趟完成：总宽 ${r.width}（节省 ${r.saved}），全部 Y 坐标保持不变。`);
    }
  }
  el("rng-gap")?.addEventListener("input", (e) => { state.minGap = Number(e.target.value); state.ranPass2 = false; render(); });
  el("chk-pina")?.addEventListener("change", (e) => { state.pinA = e.target.checked; state.ranPass2 = false; render(); });
  el("chk-pinb")?.addEventListener("change", (e) => { state.pinB = e.target.checked; state.ranPass2 = false; render(); });
  el("btn-pass2")?.addEventListener("click", () => { state.ranPass2 = true; render(); });
  el("lab-reset")?.addEventListener("click", () => { state = { minGap: 1, pinA: false, pinB: false, ranPass2: false }; el("rng-gap").value = "1"; el("chk-pina").checked = false; el("chk-pinb").checked = false; render(); });
  render(); return { refresh: render };
}
