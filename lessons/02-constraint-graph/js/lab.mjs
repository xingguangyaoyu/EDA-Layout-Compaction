import { solveDualNode } from "./model.mjs";

const REF_PYTHON = `def solve_dual_node(use_size=True, use_space=True, drop_ab=False, min_gap=1):
    edges = [("SRC","L_A",0), ("R_C","DST",0)]
    if use_size:  edges += [(f"L_{k}", f"R_{k}", 4) for k in "ABC"]
    if use_space:
        if not drop_ab: edges.append(("R_A", "L_B", min_gap))
        edges.append(("R_B", "L_C", min_gap))
    # Bellman-Ford longest-path relaxation (DAG)`;

export function mountLab(root, getLang) {
  let state = { useSize: true, useSpace: true, useAnchor: true, dropAB: false, minGap: 1 };
  const el = (id) => document.getElementById(id);

  function render() {
    const en = getLang() === "en";
    const res = solveDualNode(state);
    const svg = el("lab-svg");
    if (svg) {
      const sx = (x) => 48 + (x / 18) * 584;
      let g = `<rect width="680" height="320" fill="#fcfcf8"/>`;
      // Top: compact graph chain
      const xs = { SRC: 52, L_A: 132, R_A: 214, L_B: 296, R_B: 378, L_C: 460, R_C: 542, DST: 624 };
      for (const e of res.edges) {
        const col = e.fam === "size" ? "#2d685f" : (e.fam === "space" ? "#b45309" : "#475569");
        g += `<line x1="${xs[e.u] + 18}" y1="74" x2="${xs[e.v] - 18}" y2="74" stroke="${col}" stroke-width="3"/>`;
        g += `<text x="${(xs[e.u] + xs[e.v]) / 2}" y="62" text-anchor="middle" font-size="11" font-family="ui-monospace,monospace" font-weight="700" fill="${col}">${e.w}</text>`;
      }
      if (state.dropAB && state.useSpace) {
        g += `<line x1="${xs.R_A + 18}" y1="74" x2="${xs.L_B - 18}" y2="74" stroke="#b42318" stroke-width="2" stroke-dasharray="4 4"/>`;
        g += `<text x="${(xs.R_A + xs.L_B) / 2}" y="62" text-anchor="middle" font-size="12" font-weight="750" fill="#b42318">✗</text>`;
      }
      for (const n of res.nodes) {
        g += `<circle cx="${xs[n]}" cy="74" r="18" fill="#f3f4ee" stroke="#364d47" stroke-width="1.6"/>`;
        g += `<text x="${xs[n]}" y="78" text-anchor="middle" font-size="10" font-family="ui-monospace,monospace" font-weight="700" fill="#112320">${n}</text>`;
      }
      // Bottom: physical strip
      for (let x = 0; x <= 18; x += 2) {
        g += `<line x1="${sx(x)}" y1="145" x2="${sx(x)}" y2="255" stroke="#e8ece4"/>`;
        g += `<text x="${sx(x)}" y="272" text-anchor="middle" font-size="10" font-family="ui-monospace,monospace" fill="#5c706a">${x}</text>`;
      }
      const cols = { A: "#2d685f", B: res.overlaps.length ? "#b42318" : "#3b6fa0", C: "#b45309" };
      const fills = { A: "#e6efe7", B: res.overlaps.length ? "#fdecef" : "#e7eff8", C: "#fff4e5" };
      for (const k of ["A", "B", "C"]) {
        const [x0, x1] = res.pos[k];
        const w = Math.max(6, sx(x1) - sx(x0));
        const oy = k === "B" && res.overlaps.length ? -10 : 0;
        g += `<rect x="${sx(x0)}" y="${174 + oy}" width="${w}" height="62" rx="4" fill="${fills[k]}" stroke="${cols[k]}" stroke-width="2.2" opacity="0.9"/>`;
        g += `<text x="${sx(x0) + w / 2}" y="${210 + oy}" text-anchor="middle" font-size="13" font-weight="750" fill="${cols[k]}">${k} [${x0},${x1}]</text>`;
      }
      g += `<text x="48" y="302" font-size="11" font-family="ui-monospace,monospace" fill="#364d47">${en ? "Inequalities:" : "约束数:"} ${res.edges.length}  ·  DST=${res.width}  ·  ${res.legal ? "LEGAL" : "VIOL: " + [...res.overlaps, ...res.collapsed.map((c) => c + "=0")].join(",")}</text>`;
      svg.innerHTML = g;
    }

    const m = el("lab-metrics");
    if (m) {
      m.innerHTML =
        `<div class="kpi"><b>${res.width}</b><span>${en ? "width" : "总宽 DST"}</span></div>` +
        `<div class="kpi"><b>${res.edges.length}</b><span>${en ? "edges" : "约束边数"}</span></div>` +
        `<div class="kpi"><b>${res.overlaps.length + res.collapsed.length}</b><span>${en ? "faults" : "违例数"}</span></div>` +
        `<div class="kpi ${res.legal ? "ok" : "bad"}"><b>${res.legal ? (en ? "LEGAL" : "合法") : (en ? "FAIL" : "非法")}</b><span>${en ? "status" : "状态"}</span></div>`;
    }
    const set = (id, v) => { const n = el(id); if (n) n.textContent = v; };
    set("lbl-lab-gap", `min_gap = ${state.minGap}`);
    set("lab-py", REF_PYTHON);
    set("lab-json", JSON.stringify({ ...state, width: res.width, pos: res.pos, legal: res.legal }, null, 2));
    set("lab-feedback", res.legal
      ? (en ? `All edge families intact: width = ${res.width}, zero overlaps or collapsed cells.` : `三类边齐全：总宽 = ${res.width}，无重叠、无压扁。`)
      : (en ? `Fault detected: ${res.overlaps.length ? "overlap " + res.overlaps.join(",") : ""} ${res.collapsed.length ? "collapsed " + res.collapsed.join(",") : ""}` : `触发故障：${res.overlaps.length ? "重叠 " + res.overlaps.join(",") : ""} ${res.collapsed.length ? "压扁 " + res.collapsed.join(",") : ""}`));
    const fb = el("lab-feedback"); if (fb) fb.className = "lab-feedback " + (res.legal ? "ok" : "bad");
  }

  ["chk-size", "chk-space", "chk-drop"].forEach((id) => el(id)?.addEventListener("change", () => {
    state.useSize = el("chk-size").checked;
    state.useSpace = el("chk-space").checked;
    state.dropAB = el("chk-drop").checked;
    render();
  }));
  el("rng-gap")?.addEventListener("input", (e) => { state.minGap = Number(e.target.value); render(); });
  root?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
    const [sz, sp, dr, g] = b.dataset.preset.split(",").map(Number);
    state = { useSize: !!sz, useSpace: !!sp, useAnchor: true, dropAB: !!dr, minGap: g };
    el("chk-size").checked = state.useSize; el("chk-space").checked = state.useSpace; el("chk-drop").checked = state.dropAB; el("rng-gap").value = String(g);
    render();
  }));
  el("lab-reset")?.addEventListener("click", () => {
    state = { useSize: true, useSpace: true, useAnchor: true, dropAB: false, minGap: 1 };
    el("chk-size").checked = true; el("chk-space").checked = true; el("chk-drop").checked = false; el("rng-gap").value = "1";
    render();
  });
  render();
  return { refresh: render };
}
