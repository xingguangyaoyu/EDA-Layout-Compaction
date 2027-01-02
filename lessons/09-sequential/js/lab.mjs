// Interactive Multi-Objective Signoff Lab for Lesson 09 (K1–K4 + BUS_M1).
import { LAB, evalCase } from "./model.mjs?v=11";
import { PAL, siliconDefs, drawSiliconCell } from "../../../js/silicon-kit.mjs";

const MISSIONS = [
  { id: "ECO-01", target: "xy_unpinned", init: "original", title: { zh: "ECO-01 · 识别 96→112 陷阱", en: "ECO-01 · Spot 96→112 trap" }, goal: { zh: "选中导致含导线面积反而从 96 恶化到 112 的反直觉策略。", en: "Select the strategy that worsens wire area from 96 up to 112." } },
  { id: "ECO-02", target: "x_refit", init: "x_only", title: { zh: "ECO-02 · 修齐 +3 悬空", en: "ECO-02 · Trim +3 overhang" }, goal: { zh: "从 x_only(114) 切换至修齐 BUS_M1 右端后的策略（面积=96, WL=13）。", en: "Switch from x_only (114) to the trimmed X-pass (area=96, WL=13)." } },
  { id: "ECO-03", target: "xy_co_opt", init: "xy_unpinned", title: { zh: "ECO-03 · 协同最优解", en: "ECO-03 · Co-opt optimum" }, goal: { zh: "选中协同调整导线高度与端点的帕累托最优解（面积=96, WL=10）。", en: "Select the Pareto-optimal co-optimized plan (area=96, WL=10)." } },
];

export function mountLab(root, getLang) {
  if (!root) return { refresh() {} };
  let mi = 0, cur = MISSIONS[0].init;
  const cleared = new Set();
  const all = evalCase(LAB);
  const svg = root.querySelector("#lab-svg");
  const picker = root.querySelector("#plan-picker");
  const bar = root.querySelector("#lab-missions"), goalEl = root.querySelector("#lab-mission-goal");
  const metrics = root.querySelector("#lab-metrics"), formula = root.querySelector("#lab-formula");
  const deck = root.querySelector("#lab-rule-deck"), fb = root.querySelector("#lab-feedback");
  const pyEl = root.querySelector("#lab-py"), jsonEl = root.querySelector("#lab-json");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const sx = (x) => 48 + (x / 20) * 604, sy = (y) => 296 - (y / 8.5) * 256;

  function renderMissions() {
    const lang = getLang();
    if (!bar) return;
    bar.innerHTML = MISSIONS.map((m, i) => `<button type="button" role="tab" class="mission-tab${i === mi ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mi="${i}">${cleared.has(i) ? "✓ " : ""}${esc(m.title[lang])}</button>`).join("");
    bar.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      mi = Number(b.dataset.mi); cur = MISSIONS[mi].init;
      if (fb) { fb.textContent = lang === "en" ? "Ticket reset to preset." : "已重置为当前工单预置。"; fb.className = "lab-feedback"; }
      render();
    }));
    if (goalEl) goalEl.textContent = MISSIONS[mi].goal[lang];
  }
  function render() {
    const en = getLang() === "en";
    const st = all[cur];
    picker?.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b.dataset.plan === cur));
    if (svg) {
      const pfx = "l9-";
      let s = siliconDefs(pfx);
      s += `<rect width="680" height="332" fill="url(#${pfx}wafer-bg)"/>`;
      s += `<rect x="48" y="40" width="604" height="256" fill="#FAFBFD" stroke="rgba(15,23,42,0.12)" rx="4"/>`;
      for (let x = 0; x <= 20; x += 2) {
        s += `<line x1="${sx(x)}" y1="40" x2="${sx(x)}" y2="296" stroke="${PAL.GRID_SOFT}"/>`;
        s += `<text x="${sx(x)}" y="313" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${x}</text>`;
      }
      for (let y = 0; y <= 8; y += 2) {
        s += `<line x1="48" y1="${sy(y)}" x2="652" y2="${sy(y)}" stroke="${PAL.GRID_SOFT}"/>`;
        s += `<text x="40" y="${sy(y) + 3}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${y}</text>`;
      }
      const isBad = cur === "xy_unpinned", isBest = cur === "xy_co_opt";
      const cs = Object.values(st.cells), w = st.wire;
      const wx0 = Math.min(...cs.map((c) => c[0]), w[0], w[2]), wx1 = Math.max(...cs.map((c) => c[2]), w[0], w[2]);
      const wy0 = Math.min(...cs.map((c) => c[1]), w[1], w[3]), wy1 = Math.max(...cs.map((c) => c[3]), w[1], w[3]);
      s += `<rect x="${sx(wx0)}" y="${sy(wy1)}" width="${sx(wx1) - sx(wx0)}" height="${sy(wy0) - sy(wy1)}" fill="${isBad ? "rgba(201,42,42,0.07)" : isBest ? "rgba(22,94,80,0.07)" : "rgba(30,80,134,0.04)"}" stroke="${isBad ? PAL.CRIMSON : isBest ? PAL.TEAL : PAL.MUTED}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
      const cellEntries = Object.entries(st.cells);
      cellEntries.forEach(([id, b]) => {
        s += drawSiliconCell({
          pfx, id,
          x: sx(b[0]), y: sy(b[3]), w: sx(b[2]) - sx(b[0]), h: sy(b[1]) - sy(b[3]),
          viol: isBad, active: isBest, badgeSize: 18,
          coord: `[${b[0]},${b[2]}]`,
        });
      });
      s += `<line x1="${sx(w[0])}" y1="${sy(w[1])}" x2="${sx(w[2])}" y2="${sy(w[3])}" stroke="${isBad ? PAL.CRIMSON : isBest ? PAL.TEAL : PAL.INK}" stroke-width="6"/>`;
      s += `<text x="${sx((w[0] + w[2]) / 2)}" y="${sy(w[1]) - 10}" text-anchor="middle" font-family="${PAL.MONO}" font-size="10" font-weight="700" fill="${isBad ? PAL.CRIMSON : isBest ? PAL.TEAL : PAL.INK}">BUS_M1 [${w[0]},${w[2]}] y=${w[1]} · WL=${st.wire_len}</text>`;
      svg.innerHTML = s;
    }
    if (metrics) {
      metrics.innerHTML =
        `<div class="kpi"><b>${st.cell_area}</b><span>cell_area</span></div>` +
        `<div class="kpi ${cur === "xy_unpinned" ? "bad" : st.wire_area <= 96 ? "ok" : ""}"><b>${st.wire_area}</b><span>wire_area</span></div>` +
        `<div class="kpi ${st.wire_len <= 10 ? "ok" : ""}"><b>${st.wire_len}</b><span>wire_len</span></div>` +
        `<div class="kpi ${st.legal ? "ok" : "bad"}"><b>${st.legal ? "OK" : "FAIL"}</b><span>DRC</span></div>`;
    }
    if (formula) {
      formula.textContent = `${st.key}: ${st.label}  |  cell_area=${st.cell_area}, wire_area=${st.wire_area}, WL=${st.wire_len}`;
    }
    if (deck) {
      const rows = [
        [st.legal, en ? "Spacing legal" : "间距规则合法", st.legal ? "OK" : "FAIL"],
        [st.wire_area <= 96, en ? "wire_area ≤ 96" : "含线面积 ≤ 96", `${st.wire_area}`],
        [st.wire_len <= 10, en ? "wire_len = 10 (best)" : "总线长 = 10 (最优)", `${st.wire_len}`],
        [cur !== "xy_unpinned", en ? "No 96→112 trap" : "避开 96→112 陷阱", cur === "xy_unpinned" ? "TRAP" : "OK"],
      ];
      deck.innerHTML = rows.map(([ok, k, v]) => `<div class="rule-row ${ok ? "is-ok" : "is-bad"}"><span>${ok ? "✓" : "✗"} ${esc(k)}</span><span class="mono">${esc(v)}</span></div>`).join("");
    }
    if (pyEl) pyEl.textContent = `st = eval_case(LAB)["${cur}"]\n# cell_area=${st.cell_area}, wire_area=${st.wire_area}, wire_len=${st.wire_len}`;
    if (jsonEl) jsonEl.textContent = JSON.stringify(st, null, 2);
  }

  picker?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { cur = b.dataset.plan; render(); }));
  root.querySelector("#lab-reset")?.addEventListener("click", () => {
    const en = getLang() === "en"; cur = MISSIONS[mi].init; render();
    if (fb) { fb.textContent = en ? "Reset to ticket preset." : "已恢复工单预置策略。"; fb.className = "lab-feedback"; }
  });
  root.querySelector("#lab-verify")?.addEventListener("click", () => {
    const en = getLang() === "en", m = MISSIONS[mi], st = all[cur];
    if (!fb) return;
    if (cur === m.init) { fb.textContent = en ? "Untouched: pick a different strategy to investigate." : "未切换策略：请选择另一套策略进行签核分析。"; fb.className = "lab-feedback warn"; }
    else if (cur === m.target) {
      cleared.add(mi);
      fb.textContent = en ? `✓ PASS (${m.id}): ${st.key} verified — wire_area=${st.wire_area}, WL=${st.wire_len}.` : `✓ 通过（${m.id}）：已确认 ${st.key} — 含线面积=${st.wire_area}，总线长=${st.wire_len}。`;
      fb.className = "lab-feedback ok";
      renderMissions();
    } else { fb.textContent = en ? `Not the target for ${m.id}: ${st.key} gives wire_area=${st.wire_area}, WL=${st.wire_len}.` : `不符合 ${m.id} 目标：${st.key} 的含线面积为 ${st.wire_area}，线长为 ${st.wire_len}。`; fb.className = "lab-feedback bad"; }
  });
  renderMissions(); render();
  return { refresh() { renderMissions(); render(); } };
}
