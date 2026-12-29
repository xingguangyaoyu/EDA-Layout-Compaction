import { COMPACTED, evaluate } from "./model.mjs";

const REF_PYTHON = `def refit_and_jog(b_top, refit=True, use_jog=True, min_gap=1):
    rx = 14 if refit else 16
    if 7 - b_top < min_gap and use_jog:
        dy = b_top + min_gap
        return [(4,7), (4,dy), (10,dy), (10,7), (rx,7)]
    return [(4,7), (rx,7)]`;

export function mountLab(root, getLang) {
  let state = { bTop: 8, refit: true, useJog: true };
  const el = (id) => document.getElementById(id);

  function render() {
    const lang = getLang();
    const en = lang === "en";
    const ev = evaluate(state.bTop, state.refit, state.useJog, 1);

    const svg = el("lab-svg");
    if (svg) {
      const padL = 52, padT = 26, W = 594, H = 248, maxX = 20, maxY = 11;
      const sx = (x) => padL + (x / maxX) * W;
      const sy = (y) => padT + H - (y / maxY) * H;
      let g = `<rect width="680" height="320" fill="#fcfcf8"/>`;
      for (let x = 0; x <= maxX; x += 2) g += `<line x1="${sx(x)}" y1="${padT}" x2="${sx(x)}" y2="${padT + H}" stroke="${x % 4 === 0 ? "#dde4dc" : "#edf1ea"}"/>`;
      for (let y = 0; y <= maxY; y += 2) g += `<line x1="${padL}" y1="${sy(y)}" x2="${padL + W}" y2="${sy(y)}" stroke="#dde4dc"/>`;
      const cells = { A: COMPACTED.cells.A, B: [5, 2, 9, state.bTop], C: COMPACTED.cells.C };
      const colors = { A: "#2d685f", B: ev.legal ? "#3b6fa0" : "#b42318", C: "#b45309" };
      const fills = { A: "#e6efe7", B: ev.legal ? "#e7eff8" : "#fdecef", C: "#fff4e5" };
      for (const [id, r] of Object.entries(cells)) {
        const x = sx(r[0]), y = sy(r[3]), w = sx(r[2]) - x, h = sy(r[1]) - y;
        g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fills[id]}" stroke="${colors[id]}" stroke-width="2"/>`;
        g += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="750" fill="${colors[id]}">${id}</text>`;
      }
      const d = ev.pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${sx(x)},${sy(y)}`).join(" ");
      g += `<path d="${d}" fill="none" stroke="${ev.legal ? "#1e6b4a" : "#b42318"}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
      for (const [x, y] of ev.pts) g += `<circle cx="${sx(x)}" cy="${sy(y)}" r="4" fill="${ev.legal ? "#1e6b4a" : "#b42318"}"/>`;
      g += `<text x="52" y="302" font-size="11.5" font-family="ui-monospace,monospace" fill="#112320">pts = ${JSON.stringify(ev.pts)}</text>`;
      svg.innerHTML = g;
    }

    const mEl = el("lab-metrics");
    if (mEl) {
      mEl.innerHTML =
        `<div class="kpi"><b>${ev.length}</b><span>${en ? "length" : "总长度"}</span></div>` +
        `<div class="kpi"><b>+${ev.penalty}</b><span>${en ? "jog cost" : "绕行代价"}</span></div>` +
        `<div class="kpi"><b>${ev.effClearance}</b><span>${en ? "clearance" : "净间隙"}</span></div>` +
        `<div class="kpi ${ev.legal ? "ok" : "bad"}"><b>${ev.legal ? (en ? "LEGAL" : "合法") : (en ? "VIOL" : "违例")}</b><span>${en ? "status" : "状态"}</span></div>`;
    }
    const set = (id, v) => { const n = el(id); if (n) n.textContent = v; };
    set("lbl-lab-btop", `${en ? "Obstacle B top y1" : "障碍块 B 顶边 y1"} = ${state.bTop}`);
    set("lab-py", REF_PYTHON);
    set("lab-json", JSON.stringify(ev, null, 2));
    set("lab-feedback", ev.legal
      ? (en ? `Legal: right end=${ev.rightX}, clearance=${ev.effClearance}, length=${ev.length} (+${ev.penalty}).` : `合法：右端=${ev.rightX}，间隙=${ev.effClearance}，总长=${ev.length}（绕行代价 +${ev.penalty}）。`)
      : (en ? `Violation: overhang=${ev.overhang}, straight clearance=${ev.straightClearance}. Toggle refit & add_jog!` : `违例：悬空=${ev.overhang}，直线间隙=${ev.straightClearance}。试试开启修齐与正交弯折！`));
    const fb = el("lab-feedback"); if (fb) fb.className = "lab-feedback " + (ev.legal ? "ok" : "bad");
  }

  el("rng-btop")?.addEventListener("input", (e) => { state.bTop = Number(e.target.value); render(); });
  el("chk-refit")?.addEventListener("change", (e) => { state.refit = e.target.checked; render(); });
  el("chk-jog")?.addEventListener("change", (e) => { state.useJog = e.target.checked; render(); });
  root?.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [bt, rf, jg] = btn.dataset.preset.split(",").map(Number);
      state = { bTop: bt, refit: Boolean(rf), useJog: Boolean(jg) };
      el("rng-btop").value = String(bt); el("chk-refit").checked = state.refit; el("chk-jog").checked = state.useJog;
      render();
    });
  });
  el("lab-reset")?.addEventListener("click", () => {
    state = { bTop: 8, refit: true, useJog: true };
    el("rng-btop").value = "8"; el("chk-refit").checked = true; el("chk-jog").checked = true;
    render();
  });

  render();
  return { refresh: render };
}
