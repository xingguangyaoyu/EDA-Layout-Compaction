// Interactive Live DAG & Transitive-Edge Pruning Sandbox for Lesson 08 (G1–G3 / H1–H3).
import { LAB, buildLabCells, solveDag, pairMargins } from "./model.mjs?v=11";
import { PAL, siliconDefs, drawSiliconCell } from "../../../js/silicon-kit.mjs";

const MISSIONS = [
  { id: "ECO-01", init: { yG2: 1, yH2: 5, gap: 1, prune: false }, title: { zh: "ECO-01 · 开启裁剪零误差", en: "ECO-01 · Enable pruning" }, goal: { zh: "保持默认位置与 min_gap=1，开启传递边裁剪并验证总宽不变。", en: "Turn ON transitive pruning and verify width stays identical to the full DAG." } },
  { id: "ECO-02", init: { yG2: 1, yH2: 5, gap: 1, prune: true }, title: { zh: "ECO-02 · 跨行耦合 H2=4", en: "ECO-02 · Cross-row H2=4" }, goal: { zh: "将 y_H2 移至 4 触发跨行约束边，同时保持裁剪开启且坐标一致。", en: "Move H2 to y=4 to bridge both rows while keeping pruning ON." } },
  { id: "ECO-03", init: { yG2: 1, yH2: 4, gap: 1, prune: false }, title: { zh: "ECO-03 · 收紧规则 gap=2", en: "ECO-03 · Tighter gap=2" }, goal: { zh: "在跨行态下将 min_gap 调至 2 并开启裁剪，验证零误差等价。", en: "Set min_gap=2 with H2=4 and pruning ON to confirm 0-delta equivalence." } },
];

export function mountLab(root, getLang) {
  if (!root) return { refresh() {} };
  let mi = 0, st = { ...MISSIONS[0].init };
  const cleared = new Set();
  const svg = root.querySelector("#lab-svg");
  const chkPrune = root.querySelector("#chk-prune");
  const rG2 = root.querySelector("#rng-yg2"), rH2 = root.querySelector("#rng-yh2"), rGap = root.querySelector("#rng-gap");
  const vG2 = root.querySelector("#val-yg2"), vH2 = root.querySelector("#val-yh2"), vGap = root.querySelector("#val-gap");
  const bar = root.querySelector("#lab-missions"), goalEl = root.querySelector("#lab-mission-goal");
  const metrics = root.querySelector("#lab-metrics"), formula = root.querySelector("#lab-formula");
  const deck = root.querySelector("#lab-rule-deck"), fb = root.querySelector("#lab-feedback");
  const pyEl = root.querySelector("#lab-py"), jsonEl = root.querySelector("#lab-json");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const sx = (x) => 46 + (x / 18) * 608, sy = (y) => 282 - (y / 9) * 224;

  function renderMissions() {
    const lang = getLang();
    if (!bar) return;
    bar.innerHTML = MISSIONS.map((m, i) => `<button type="button" role="tab" class="mission-tab${i === mi ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mi="${i}">${cleared.has(i) ? "✓ " : ""}${esc(m.title[lang])}</button>`).join("");
    bar.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      mi = Number(b.dataset.mi); st = { ...MISSIONS[mi].init };
      if (fb) { fb.textContent = lang === "en" ? "Ticket reset to preset." : "已重置为当前工单预置。"; fb.className = "lab-feedback"; }
      syncInputs(); render();
    }));
    if (goalEl) goalEl.textContent = MISSIONS[mi].goal[lang];
  }
  function syncInputs() {
    if (chkPrune) chkPrune.checked = st.prune;
    if (rG2) rG2.value = st.yG2; if (rH2) rH2.value = st.yH2; if (rGap) rGap.value = st.gap;
    if (vG2) vG2.textContent = st.yG2; if (vH2) vH2.textContent = st.yH2; if (vGap) vGap.textContent = st.gap;
  }
  function render() {
    const en = getLang() === "en";
    const cells = buildLabCells(LAB.cells, st.yG2, st.yH2);
    const full = solveDag(cells, false, st.gap);
    const pruned = solveDag(cells, true, st.gap);
    const eq = JSON.stringify(full.xs) === JSON.stringify(pruned.xs) && full.width === pruned.width;
    const margins = pairMargins(cells, pruned.xs, st.gap);
    const legal = margins.every((m) => m.ok);
    const activeEdges = st.prune ? pruned.kept_edges : full.full_edges;
    const redSet = new Set(pruned.redundant_edges.map((e) => `${e.u}->${e.v}`));

    if (svg) {
      const pfx = "l8-";
      let s = siliconDefs(pfx);
      s += `<rect width="680" height="332" fill="url(#${pfx}wafer-bg)"/>`;
      s += `<rect x="46" y="26" width="608" height="274" fill="#FAFBFD" stroke="rgba(15,23,42,0.12)" rx="4"/>`;
      for (let x = 0; x <= 18; x += 2) {
        s += `<line x1="${sx(x)}" y1="26" x2="${sx(x)}" y2="300" stroke="${PAL.GRID_SOFT}"/>`;
        s += `<text x="${sx(x)}" y="316" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${x}</text>`;
      }
      for (let y = 0; y <= 9; y += 2) {
        s += `<line x1="46" y1="${sy(y)}" x2="654" y2="${sy(y)}" stroke="${PAL.GRID_SOFT}"/>`;
        s += `<text x="38" y="${sy(y) + 3}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${y}</text>`;
      }
      const pos = Object.fromEntries(cells.map((c) => {
        const x0 = pruned.xs[c.id];
        return [c.id, { x0, x1: x0 + c.w, y0: c.y, y1: c.y + c.h, mx: sx(x0 + c.w / 2), my: sy(c.y + c.h / 2) }];
      }));
      for (const c of cells) {
        const p = pos[c.id];
        const hi = c.id === "G2" || c.id === "H2";
        s += drawSiliconCell({
          pfx, id: c.id,
          x: sx(p.x0), y: sy(p.y1), w: sx(p.x1) - sx(p.x0), h: sy(p.y0) - sy(p.y1),
          active: hi, badgeSize: 18, coord: `y=${c.y}`,
        });
      }
      for (const e of full.full_edges) {
        const isRed = redSet.has(`${e.u}->${e.v}`);
        if (isRed && st.prune) continue;
        const a = pos[e.u], b = pos[e.v];
        if (isRed) {
          const isTop = a.y0 >= 4;
          const ay = isTop ? sy(a.y1) : sy(a.y0);
          const by = isTop ? sy(b.y1) : sy(b.y0);
          const edgeY = isTop ? Math.min(ay, by) : Math.max(ay, by);
          const midX = (a.mx + b.mx) / 2;
          const arcY = isTop ? Math.max(30, edgeY - 46) : Math.min(296, edgeY + 46);
          s += `<path d="M ${a.mx.toFixed(1)} ${ay.toFixed(1)} Q ${midX.toFixed(1)} ${arcY.toFixed(1)} ${b.mx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${PAL.CRIMSON}" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#${pfx}arr-bad)"/>`;
        } else {
          s += `<line x1="${sx(a.x1)}" y1="${a.my}" x2="${sx(b.x0)}" y2="${b.my}" stroke="${PAL.TEAL}" stroke-width="1.9" marker-end="url(#${pfx}arr-teal)"/>`;
        }
      }
      svg.innerHTML = s;
    }
    if (metrics) {
      metrics.innerHTML =
        `<div class="kpi"><b>${full.full_edges.length}</b><span>${en ? "full edges" : "全图边数"}</span></div>` +
        `<div class="kpi ${st.prune ? "ok" : ""}"><b>${pruned.kept_edges.length}</b><span>${en ? "kept edges" : "保留边数"}</span></div>` +
        `<div class="kpi ${eq ? "ok" : "bad"}"><b>${full.width}</b><span>width</span></div>` +
        `<div class="kpi ${eq ? "ok" : "bad"}"><b>${eq ? "0-Δ" : "DIFF"}</b><span>parity</span></div>`;
    }
    if (formula) {
      formula.textContent = st.prune
        ? `Pruned ${pruned.redundant_edges.length} redundant edge(s): ${pruned.redundant_edges.map((e) => `${e.u}→${e.v}`).join(", ") || "none"}  |  active=${activeEdges.length}`
        : `Unpruned full DAG: ${full.full_edges.length} edges (${pruned.redundant_edges.length} redundant still active)`;
    }
    if (deck) {
      const g1h2 = margins.find((m) => m.pair === "G1-H2");
      const rows = [
        [eq, en ? "pruned.xs ≡ full.xs" : "裁剪前后坐标零误差", eq ? "0-delta" : "DIFF"],
        [legal, en ? "No cell overlap" : "无单元非法重叠", legal ? "OK" : "FAIL"],
        [st.prune, en ? "Pruning enabled" : "传递边裁剪已开启", st.prune ? "ON" : "OFF"],
        [true, "G1-H2 axis margin", g1h2 ? (g1h2.margin === null ? "N/A (diag)" : `${g1h2.margin} (${g1h2.axis})`) : "—"],
      ];
      deck.innerHTML = rows.map(([ok, k, v]) => `<div class="rule-row ${ok ? "is-ok" : "is-bad"}"><span>${ok ? "✓" : "✗"} ${esc(k)}</span><span class="mono">${esc(v)}</span></div>`).join("");
    }
    if (pyEl) pyEl.textContent = `full = solve_dag(cells, prune=False, min_gap=${st.gap})\npruned = solve_dag(cells, prune=True, min_gap=${st.gap})\nassert full["xs"] == pruned["xs"]  # ${eq}\n# edges: ${full.full_edges.length} -> ${pruned.kept_edges.length}, width=${full.width}`;
    if (jsonEl) jsonEl.textContent = JSON.stringify({ yG2: st.yG2, yH2: st.yH2, min_gap: st.gap, prune: st.prune, fullEdges: full.full_edges.length, keptEdges: pruned.kept_edges.length, width: full.width, xs: pruned.xs }, null, 2);
  }

  chkPrune?.addEventListener("change", () => { st.prune = chkPrune.checked; render(); });
  rG2?.addEventListener("input", () => { st.yG2 = Number(rG2.value); syncInputs(); render(); });
  rH2?.addEventListener("input", () => { st.yH2 = Number(rH2.value); syncInputs(); render(); });
  rGap?.addEventListener("input", () => { st.gap = Number(rGap.value); syncInputs(); render(); });
  root.querySelector("#lab-reset")?.addEventListener("click", () => {
    const en = getLang() === "en"; st = { ...MISSIONS[mi].init }; syncInputs(); render();
    if (fb) { fb.textContent = en ? "Reset to ticket preset." : "已恢复工单预置。"; fb.className = "lab-feedback"; }
  });
  root.querySelector("#lab-verify")?.addEventListener("click", () => {
    const en = getLang() === "en";
    const cells = buildLabCells(LAB.cells, st.yG2, st.yH2);
    const full = solveDag(cells, false, st.gap);
    const pruned = solveDag(cells, true, st.gap);
    const legal = pairMargins(cells, pruned.xs, st.gap).every((m) => m.ok);
    const eq = JSON.stringify(full.xs) === JSON.stringify(pruned.xs);
    const pass = legal && eq && (mi === 0 ? st.prune : mi === 1 ? (st.prune && st.yH2 === 4) : (st.prune && st.yH2 === 4 && st.gap === 2));
    if (!fb) return;
    if (!legal) { fb.textContent = en ? "Violation: cells overlap vertically — adjust y_G2 / y_H2." : "违例：单元出现非法重叠，请调整 y_G2 / y_H2。"; fb.className = "lab-feedback bad"; }
    else if (!pass) { fb.textContent = en ? `Valid 0-delta state, but mission ${MISSIONS[mi].id} target is not met yet.` : `当前零误差合法，但尚未达到 ${MISSIONS[mi].id} 的目标配置。`; fb.className = "lab-feedback warn"; }
    else {
      cleared.add(mi);
      fb.textContent = en ? `✓ PASS (${MISSIONS[mi].id}): ${full.full_edges.length}→${pruned.kept_edges.length} edges, width=${full.width}, 0-delta verified!` : `✓ 通过（${MISSIONS[mi].id}）：边数 ${full.full_edges.length}→${pruned.kept_edges.length}，总宽=${full.width}，零误差通过！`;
      fb.className = "lab-feedback ok";
      renderMissions();
    }
  });
  renderMissions(); syncInputs(); render();
  return { refresh() { renderMissions(); render(); } };
}
