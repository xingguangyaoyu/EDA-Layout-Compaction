import { buildGraph } from "./model.mjs";
const REF_PYTHON = `for e in full_edges:
    # Redundant iff an alternate path u->...->v has length >= e.w
    if longest_path_excluding(e) >= e.w:
        redundant.append(e)
    else:
        kept.append(e)`;
export function mountLab(root, getLang) {
  let state = { yB: 2, yE: 5, prune: false };
  const el = (id) => document.getElementById(id);
  function render() {
    const en = getLang() === "en", g = buildGraph(state);
    const svg = el("lab-svg");
    if (svg) {
      const sx = (x) => 46 + (x / 18) * 588, sy = (y) => 274 - (y / 10) * 234;
      let s = `<rect width="680" height="320" fill="#fcfcf8"/>`;
      for (let x = 0; x <= 18; x += 2) s += `<line x1="${sx(x)}" y1="36" x2="${sx(x)}" y2="274" stroke="#edf1ea"/>`;
      const pos = Object.fromEntries(g.cells.map((c) => [c.id, [sx(g.xs[c.id] + c.w / 2), sy(c.y + c.h / 2)]]));
      for (const e of g.full) {
        const isRed = g.redundant.some((r) => r.u === e.u && r.v === e.v);
        if (state.prune && isRed) s += `<line x1="${pos[e.u][0]}" y1="${pos[e.u][1]}" x2="${pos[e.v][0]}" y2="${pos[e.v][1]}" stroke="#b45309" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.4"/>`;
        else s += `<line x1="${pos[e.u][0]}" y1="${pos[e.u][1]}" x2="${pos[e.v][0]}" y2="${pos[e.v][1]}" stroke="#2d685f" stroke-width="2.2" opacity="0.75"/>`;
      }
      for (const c of g.cells) {
        const x = sx(g.xs[c.id]), y = sy(c.y + c.h), w = sx(g.xs[c.id] + c.w) - x, h = sy(c.y) - y;
        s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c.id === "B" ? "#e7eff8" : (c.id === "E" ? "#fff4e5" : "#e6efe7")}" stroke="${c.id === "B" ? "#3b6fa0" : (c.id === "E" ? "#b45309" : "#2d685f")}" stroke-width="2"/>`;
        s += `<text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="13" font-weight="750" fill="#112320">${c.id}</text>`;
      }
      s += `<text x="46" y="302" font-size="11" font-family="ui-monospace,monospace" fill="#364d47">${en ? "Active:" : "生效边:"} ${g.active.length} / ${g.full.length}  ·  ${en ? "Redundant pruned:" : "裁剪冗余:"} ${state.prune ? g.redundant.length : 0}  ·  width=${g.width}</text>`;
      svg.innerHTML = s;
    }
    const m = el("lab-metrics");
    if (m) m.innerHTML = `<div class="kpi"><b>${g.width}</b><span>${en ? "width" : "总宽度"}</span></div><div class="kpi"><b>${g.active.length}</b><span>${en ? "active edges" : "生效边数"}</span></div><div class="kpi warn"><b>${g.redundant.length}</b><span>${en ? "redundant" : "冗余边数"}</span></div><div class="kpi ok"><b>${g.kept.length}</b><span>${en ? "essential" : "必要边数"}</span></div>`;
    el("lbl-lab-yb") && (el("lbl-lab-yb").textContent = `B.y = ${state.yB}`);
    el("lbl-lab-ye") && (el("lbl-lab-ye").textContent = `E.y = ${state.yE}`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify({ ...state, width: g.width, full: g.full.length, kept: g.kept.length, redundant: g.redundant.length, xs: g.xs }, null, 2));
    const fb = el("lab-feedback"); if (fb) { fb.className = "lab-feedback ok"; fb.textContent = en ? `Live DAG updated: ${g.kept.length} essential + ${g.redundant.length} redundant edges, width = ${g.width}.` : `活图已实时重算：${g.kept.length} 条必要边 + ${g.redundant.length} 条冗余边，总宽 = ${g.width}。`; }
  }
  el("rng-yb")?.addEventListener("input", (e) => { state.yB = Number(e.target.value); render(); });
  el("rng-ye")?.addEventListener("input", (e) => { state.yE = Number(e.target.value); render(); });
  el("chk-prune")?.addEventListener("change", (e) => { state.prune = e.target.checked; render(); });
  el("lab-reset")?.addEventListener("click", () => { state = { yB: 2, yE: 5, prune: false }; el("rng-yb").value = "2"; el("rng-ye").value = "5"; el("chk-prune").checked = false; render(); });
  render(); return { refresh: render };
}
