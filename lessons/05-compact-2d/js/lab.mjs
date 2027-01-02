import { LAB_CELLS, metrics, runLab } from "./model.mjs?v=10";
import { UI } from "./i18n.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell } from "../../../js/silicon-kit.mjs";

const REF_PYTHON = `def run_lab(order="XY", gap=1, rebuild=True):
    # M1[0,0,5,3], M2[5,3,4,3], M3[7,6,5,2], M4[10,2,3,4], M5[1,6,2,2]
    a1, a2 = ("x", "y") if order == "XY" else ("y", "x")
    s1 = compact_axis(LAB_CELLS, a1, gap)
    s2 = compact_axis(s1, a2, gap, ref_cells=(None if rebuild else LAB_CELLS))
    return metrics(s2, gap)`;

const MISSIONS = [
  { id: "m1-min-area", init: { order: "YX", gap: 1, rebuild: true }, check: (f) => f.legal && f.area <= 92 },
  { id: "m2-min-height", init: { order: "XY", gap: 1, rebuild: true }, check: (f) => f.legal && f.h <= 8 },
  { id: "m3-rebuild-d2", init: { order: "XY", gap: 2, rebuild: false }, check: (f) => f.legal && f.area <= 120 },
];

export function mountLab(root, getLang) {
  let mIdx = 0;
  let state = { ...MISSIONS[0].init };
  const cleared = new Set();
  const el = (id) => document.getElementById(id);

  function syncInputs() {
    el("rng-gap") && (el("rng-gap").value = String(state.gap));
    el("val-gap") && (el("val-gap").textContent = String(state.gap));
    el("chk-rebuild") && (el("chk-rebuild").checked = state.rebuild);
    root?.querySelectorAll("[data-order]").forEach((b) => b.classList.toggle("is-active", b.dataset.order === state.order));
  }

  function evaluate(res, m, en) {
    const f = res.final;
    if (!f.legal) {
      return {
        kind: "bad",
        msg: en
          ? `Silent overlap ${f.overlaps.join(", ")}! Fake area ${f.w}×${f.h}=${f.area} came from stale pre-Pass-1 constraints. Turn Pass-2 rebuild ON.`
          : `触发静默重叠 ${f.overlaps.join(", ")}！假面积 ${f.w}×${f.h}=${f.area} 源自跳过了第 2 趟图重建，请开启重建开关。`,
      };
    }
    if (!m.check(f)) {
      const targetTxt = mIdx === 0 ? (en ? "area ≤ 92" : "面积 ≤ 92") : mIdx === 1 ? (en ? "height H ≤ 8" : "高度 H ≤ 8") : (en ? "area ≤ 120" : "面积 ≤ 120");
      return {
        kind: "warn",
        msg: en
          ? `Legal (${f.w}×${f.h}=${f.area}), yet misses target ${targetTxt}. Try switching between X→Y and Y→X.`
          : `当前合法（${f.w}×${f.h}=${f.area}），但未达目标（${targetTxt}）。请尝试切换 X→Y 与 Y→X。`,
      };
    }
    cleared.add(mIdx);
    return {
      kind: "ok",
      msg: en ? `✓ Passed! ${state.order}: ${f.w}×${f.h}=${f.area}. ${UI.en.missions[mIdx].concept}` : `✓ 工单通过！${state.order}：${f.w}×${f.h}=${f.area}。${UI.zh.missions[mIdx].concept}`,
    };
  }

  function drawMini(pfx, res, ox, wBox, title, tone = "") {
    const borderCol = !res.legal ? PAL.CRIMSON : (tone === "best" ? PAL.TEAL : "rgba(15,23,42,0.14)");
    const sx = (x) => ox + 16 + (x / 17) * (wBox - 32);
    const sy = (y) => 296 - (y / 13) * 224;
    let s = `<rect x="${ox}" y="18" width="${wBox}" height="298" rx="5" fill="#FFFFFF" stroke="${borderCol}" stroke-width="${!res.legal || tone === "best" ? 2 : 1.1}"/>`;
    s += `<rect x="${ox}" y="18" width="${wBox}" height="32" rx="4" fill="${!res.legal ? "#FDF2F2" : (tone === "best" ? "#EEF7F3" : "#F8F9FB")}"/>`;
    s += `<text x="${ox + 12}" y="38.5" font-family="${PAL.SANS}" font-size="11.4" font-weight="700" fill="${!res.legal ? PAL.CRIMSON : PAL.INK}">${title}</text>`;
    s += `<text x="${ox + wBox - 12}" y="38.5" text-anchor="end" font-family="${PAL.MONO}" font-size="10.8" font-weight="700" fill="${!res.legal ? PAL.CRIMSON : (tone === "best" ? PAL.TEAL : PAL.INK)}">${res.w}×${res.h}=${res.area}${res.legal ? "" : " ✗"}</text>`;
    for (let gx = 0; gx <= 16; gx += 4) s += `<line x1="${sx(gx)}" y1="${sy(13)}" x2="${sx(gx)}" y2="${sy(0)}" stroke="${PAL.GRID_SOFT}"/>`;
    for (let gy = 0; gy <= 12; gy += 4) s += `<line x1="${sx(0)}" y1="${sy(gy)}" x2="${sx(17)}" y2="${sy(gy)}" stroke="${PAL.GRID_SOFT}"/>`;
    s += `<rect x="${sx(0)}" y="${sy(res.h)}" width="${sx(res.w) - sx(0)}" height="${sy(0) - sy(res.h)}" fill="none" stroke="${res.legal ? (tone === "best" ? PAL.TEAL : PAL.SLATE) : PAL.CRIMSON}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    for (const c of res.cellList) {
      const hit = res.overlaps.some((p) => p.includes(c.id));
      s += drawSiliconCell({ pfx, id: c.id, x: sx(c.x), y: sy(c.y + c.h), w: sx(c.x + c.w) - sx(c.x), h: sy(c.y) - sy(c.y + c.h), viol: hit, cmosOpacity: 0.55, badgeSize: 16 });
    }
    return s;
  }

  function render() {
    const lang = getLang(), en = lang === "en";
    const m = MISSIONS[mIdx];
    const base = metrics(LAB_CELLS, state.gap);
    const cur = runLab(state);
    const altOrder = state.order === "XY" ? "YX" : "XY";
    const alt = runLab({ order: altOrder, gap: state.gap, rebuild: true });

    const mb = el("lab-missions");
    if (mb) {
      mb.innerHTML = UI[lang].missions.map((ms, i) =>
        `<button type="button" role="tab" class="mission-tab${i === mIdx ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mission="${i}">${cleared.has(i) ? "✓ " : ""}${ms.short}</button>`
      ).join("");
      mb.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        mIdx = Number(b.dataset.mission);
        state = { ...MISSIONS[mIdx].init };
        syncInputs();
        render();
        const fb = el("lab-feedback");
        if (fb) { fb.className = "lab-feedback"; fb.textContent = en ? "Mission loaded — compare pass order and click Verify." : "已切换工单，请切换顺序/重建开关后点击「提交校验」。"; }
      }));
    }
    el("lab-mission-goal") && (el("lab-mission-goal").textContent = UI[lang].missions[mIdx].goal);

    const svg = el("lab-svg");
    if (svg) {
      const pfx = "l5-";
      const curBest = cur.final.legal && m.check(cur.final) ? "best" : "";
      svg.innerHTML = siliconDefs(pfx) +
        `<rect width="680" height="332" fill="url(#${pfx}wafer-bg)"/>` +
        drawMini(pfx, base, 14, 318, en ? "BASE (initial)" : "初态 BASE") +
        drawMini(pfx, cur.final, 348, 318, `${state.order === "XY" ? "X→Y" : "Y→X"}${state.rebuild ? "" : (en ? " (NO REBUILD)" : " (漏重建)")}`, curBest);
    }

    const mEl = el("lab-metrics");
    if (mEl) {
      const f = cur.final;
      mEl.innerHTML =
        `<div class="kpi ${m.check(f) ? "ok" : ""}"><b>${f.area}</b><span>${en ? "area" : "面积"}</span></div>` +
        `<div class="kpi"><b>${f.w}×${f.h}</b><span>W × H</span></div>` +
        `<div class="kpi"><b>${alt.final.area}</b><span>${altOrder === "XY" ? "X→Y" : "Y→X"}</span></div>` +
        `<div class="kpi ${f.legal ? "ok" : "bad"}"><b>${f.legal ? "OK" : f.overlaps.join(",")}</b><span>DRC</span></div>`;
    }
    const rd = el("lab-rule-deck");
    if (rd) {
      const f = cur.final;
      const disjointKey = Object.keys(f.pairChecks).find((k) => f.pairChecks[k].active === false) || "M1-M3";
      const rows = [
        { ok: f.legal, txt: f.legal ? (en ? "2D Overlaps: 0" : "二维重叠：0") : `OVERLAP: ${f.overlaps.join(", ")}` },
        { ok: state.rebuild, txt: state.rebuild ? (en ? "Pass-2 Rebuild: ON" : "第 2 趟重建：开启") : (en ? "Pass-2 Rebuild: OFF (stale!)" : "第 2 趟重建：关闭（旧图风险！）") },
        { ok: true, txt: `${disjointKey} (disjoint): margin=N/A` },
      ];
      rd.innerHTML = rows.map((r) => `<div class="rule-row ${r.ok ? "is-ok" : "is-bad"}"><span>${r.ok ? "✓" : "✗"} ${r.txt}</span></div>`).join("");
    }
    el("lab-formula") && (el("lab-formula").textContent = `${state.order}: ${cur.final.w}×${cur.final.h}=${cur.final.area} (rebuild=${state.rebuild})  ·  alt ${altOrder}: ${alt.final.w}×${alt.final.h}=${alt.final.area}`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify({ state, final: { w: cur.final.w, h: cur.final.h, area: cur.final.area, legal: cur.final.legal, overlaps: cur.final.overlaps }, pairChecks: cur.final.pairChecks }, null, 2));
  }

  root?.querySelectorAll("[data-order]").forEach((b) => b.addEventListener("click", () => { state.order = b.dataset.order; syncInputs(); render(); }));
  el("rng-gap")?.addEventListener("input", (e) => { state.gap = Number(e.target.value); el("val-gap").textContent = String(state.gap); render(); });
  el("chk-rebuild")?.addEventListener("change", (e) => { state.rebuild = e.target.checked; render(); });
  el("lab-verify")?.addEventListener("click", () => {
    const ev = evaluate(runLab(state), MISSIONS[mIdx], getLang() === "en");
    const fb = el("lab-feedback");
    if (fb) { fb.className = `lab-feedback ${ev.kind}`; fb.textContent = ev.msg; }
    render();
  });
  el("lab-reset")?.addEventListener("click", () => {
    state = { ...MISSIONS[mIdx].init };
    syncInputs();
    render();
    const fb = el("lab-feedback");
    if (fb) { fb.className = "lab-feedback"; fb.textContent = getLang() === "en" ? "● Mission reset." : "● 已重置当前工单。"; }
  });
  syncInputs();
  render();
  return { refresh: render };
}
