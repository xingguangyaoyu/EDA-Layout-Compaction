import { BASE, metrics, run2D } from "./model.mjs";
const REF_PYTHON = `def run_2d(order="XY", gap=1, drop_cross=False):
    a1, a2 = ("x","y") if order=="XY" else ("y","x")
    s1 = compact_axis(BASE, a1, gap, drop_cross if a1=="y" else False)
    s2 = compact_axis(s1,   a2, gap, drop_cross if a2=="y" else False)  # REBUILD!
    return metrics(s2)`;

export function mountLab(root, getLang) {
  let state = { step: 2, gap: 1, dropCross: false };
  const el = (id) => document.getElementById(id);
  function drawMini(res, ox, wBox, title) {
    const sx = (x) => ox + 16 + (x / 14) * (wBox - 32), sy = (y) => 270 - (y / 10) * 212;
    const cols = { A: "#2d685f", B: "#3b6fa0", C: "#b45309", D: "#7c3aed" }, fills = { A: "#e6efe7", B: "#e7eff8", C: "#fff4e5", D: "#f3eefe" };
    let s = `<rect x="${ox}" y="18" width="${wBox}" height="282" rx="8" fill="#f7f9f5" stroke="${res.legal ? "#d7e0d6" : "#b42318"}" stroke-width="${res.legal ? 1.2 : 2}"/>`;
    s += `<text x="${ox + 12}" y="40" font-size="12" font-weight="750" fill="${res.legal ? "#112320" : "#b42318"}">${title} · ${res.w}×${res.h}=${res.area}${res.legal ? "" : " ✗"}</text>`;
    s += `<rect x="${sx(0)}" y="${sy(res.h)}" width="${sx(res.w) - sx(0)}" height="${sy(0) - sy(res.h)}" fill="none" stroke="${res.legal ? "#1e6b4a" : "#b42318"}" stroke-dasharray="5 4"/>`;
    for (const c of res.cells) {
      const hit = res.overlaps.some((p) => p.includes(c.id));
      s += `<rect x="${sx(c.x)}" y="${sy(c.y + c.h)}" width="${sx(c.x + c.w) - sx(c.x)}" height="${sy(c.y) - sy(c.y + c.h)}" rx="3" fill="${hit ? "#fdecef" : fills[c.id]}" stroke="${hit ? "#b42318" : cols[c.id]}" stroke-width="2" opacity="0.92"/>`;
      s += `<text x="${sx(c.x + c.w / 2)}" y="${sy(c.y + c.h / 2) + 5}" text-anchor="middle" font-size="12" font-weight="750" fill="${hit ? "#b42318" : cols[c.id]}">${c.id}</text>`;
    }
    return s;
  }
  function render() {
    const en = getLang() === "en", base = metrics(BASE);
    const xy = run2D("XY", state.gap, state.dropCross), yx = run2D("YX", state.gap, state.dropCross);
    const lRes = state.step === 0 ? base : (state.step === 1 ? xy.pass1 : xy.final);
    const rRes = state.step === 0 ? base : (state.step === 1 ? yx.pass1 : yx.final);
    const svg = el("lab-svg");
    if (svg) svg.innerHTML = `<rect width="680" height="320" fill="#fcfcf8"/>` + drawMini(lRes, 14, 316, state.step === 0 ? "BASE" : (state.step === 1 ? "X→Y (pass 1)" : "X→Y (final)")) + drawMini(rRes, 350, 316, state.step === 0 ? "BASE" : (state.step === 1 ? "Y→X (pass 1)" : "Y→X (final)"));
    const m = el("lab-metrics");
    if (m) m.innerHTML = `<div class="kpi"><b>${lRes.area}</b><span>X→Y (${lRes.w}×${lRes.h})</span></div><div class="kpi"><b>${rRes.area}</b><span>Y→X (${rRes.w}×${rRes.h})</span></div><div class="kpi ${lRes.legal ? "ok" : "bad"}"><b>${lRes.legal ? "OK" : lRes.overlaps.join(",")}</b><span>X→Y</span></div><div class="kpi ${rRes.legal ? "ok" : "bad"}"><b>${rRes.legal ? "OK" : rRes.overlaps.join(",")}</b><span>Y→X</span></div>`;
    el("lbl-lab-gap") && (el("lbl-lab-gap").textContent = `min_gap = ${state.gap}`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify({ step: state.step, gap: state.gap, dropCross: state.dropCross, xy: { w: lRes.w, h: lRes.h, area: lRes.area, legal: lRes.legal }, yx: { w: rRes.w, h: rRes.h, area: rRes.area, legal: rRes.legal } }, null, 2));
    const fb = el("lab-feedback");
    if (fb) {
      const ok = lRes.legal && rRes.legal;
      fb.className = "lab-feedback " + (ok ? "ok" : "bad");
      fb.textContent = ok
        ? (en ? `Step ${state.step}: X→Y gives ${lRes.w}×${lRes.h}=${lRes.area}; Y→X gives ${rRes.w}×${rRes.h}=${rRes.area}.` : `当前步骤 ${state.step}：X→Y 为 ${lRes.w}×${lRes.h}=${lRes.area}；Y→X 为 ${rRes.w}×${rRes.h}=${rRes.area}。`)
        : (en ? `Silent overlap triggered! Dropping C-A breaks legality even though bbox looks smaller.` : `触发静默重叠！漏掉 C-A 边后包围盒看似更小，实际已发生严重碰撞。`);
    }
  }
  root?.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => { state.step = Number(b.dataset.step); render(); }));
  el("rng-gap")?.addEventListener("input", (e) => { state.gap = Number(e.target.value); render(); });
  el("chk-drop")?.addEventListener("change", (e) => { state.dropCross = e.target.checked; render(); });
  el("lab-reset")?.addEventListener("click", () => { state = { step: 2, gap: 1, dropCross: false }; el("rng-gap").value = "1"; el("chk-drop").checked = false; render(); });
  render(); return { refresh: render };
}
