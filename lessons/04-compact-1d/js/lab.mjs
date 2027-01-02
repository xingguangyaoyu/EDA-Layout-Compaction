import { LAB_CELLS, compactLab } from "./model.mjs?v=10";
import { UI } from "./i18n.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawCaliperH } from "../../../js/silicon-kit.mjs";

const REF_PYTHON = `def compact_lab(min_gap=1, pins=[]):
    # U1[0,1,3,4], U2[8,1,12,4], V1[6,5,10,8], V2[14,3,18,7], U3[20,1,23,4]
    # Topological longest-path sweep with Y-projection gating (U1-V1 -> margin: None)
    xs = solve_1d(LAB_CELLS, min_gap, set(pins))
    xs2 = solve_1d(LAB_CELLS, min_gap, set(pins))
    return {"xs": xs, "width": max(xs[c.id]+c.w for c in LAB_CELLS), "pass2_moved": sum(xs2[k]!=xs[k] for k in xs)}`;

const MISSIONS = [
  { id: "m1-fixedpoint", init: { minGap: 1, pinU2: false, pinV1: false, ranPass2: false }, goalW: 17, exactW: true, needPin: false },
  { id: "m2-pin-budget", init: { minGap: 1, pinU2: true, pinV1: false, ranPass2: false }, goalW: 19, exactW: false, needPin: true },
  { id: "m3-gap2", init: { minGap: 2, pinU2: false, pinV1: false, ranPass2: false }, goalW: 20, exactW: true, needPin: false },
];

export function mountLab(root, getLang) {
  let mIdx = 0;
  let state = { ...MISSIONS[0].init };
  let highlightPair = "";
  const cleared = new Set();
  const el = (id) => document.getElementById(id);

  const curPins = () => [...(state.pinU2 ? ["U2"] : []), ...(state.pinV1 ? ["V1"] : [])];
  function syncInputs() {
    el("rng-gap") && (el("rng-gap").value = String(state.minGap));
    el("val-gap") && (el("val-gap").textContent = String(state.minGap));
    el("chk-pinu2") && (el("chk-pinu2").checked = state.pinU2);
    el("chk-pinv1") && (el("chk-pinv1").checked = state.pinV1);
  }

  function evaluate(res, m, en) {
    if (!res.legal) {
      return { kind: "bad", msg: en ? `Overlap violation: ${res.overlaps.join(", ")}.` : `触发重叠违例：${res.overlaps.join(", ")}。` };
    }
    if (m.needPin && curPins().length === 0) {
      return { kind: "warn", msg: en ? "Lock at least one pin (U2 or V1) to test blocking chains." : "请至少锁定 U2 或 V1 中的一个引脚以完成预算测试。" };
    }
    if (m.exactW ? res.width !== m.goalW : res.width > m.goalW) {
      return {
        kind: "warn",
        msg: en
          ? `Legal, yet width = ${res.width} exceeds target ${m.exactW ? "=" : "≤"} ${m.goalW}. Try changing which cell is pinned or min_gap.`
          : `当前布局合法，但总宽 = ${res.width} 未达目标 ${m.exactW ? "=" : "≤"} ${m.goalW}。试试切换锁定引脚或调整 min_gap。`,
      };
    }
    if (!state.ranPass2) {
      return { kind: "warn", msg: en ? `Target width ${res.width} reached! Click "Run Pass 2" to confirm fixed-point convergence.` : `已达目标宽 ${res.width}！请点击「运行 Pass 2」确认第 2 趟不动点。` };
    }
    cleared.add(mIdx);
    return {
      kind: "ok",
      msg: en ? `✓ Passed! W=${res.width}, pass2Moved=${res.pass2Moved}. ${UI.en.missions[mIdx].concept}` : `✓ 工单通过！W=${res.width}，第 2 趟位移=${res.pass2Moved}。${UI.zh.missions[mIdx].concept}`,
    };
  }

  function render() {
    const lang = getLang(), en = lang === "en";
    const m = MISSIONS[mIdx];
    const res = compactLab({ minGap: state.minGap, pins: curPins() });

    const mb = el("lab-missions");
    if (mb) {
      mb.innerHTML = UI[lang].missions.map((ms, i) =>
        `<button type="button" role="tab" class="mission-tab${i === mIdx ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mission="${i}">${cleared.has(i) ? "✓ " : ""}${ms.short}</button>`
      ).join("");
      mb.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        mIdx = Number(b.dataset.mission);
        state = { ...MISSIONS[mIdx].init };
        highlightPair = "";
        syncInputs();
        render();
        const fb = el("lab-feedback");
        if (fb) { fb.className = "lab-feedback"; fb.textContent = en ? "Mission loaded — inspect blocking chains and click Verify." : "已切换工单，请调节参数或锁引脚，随时点击「提交校验」。"; }
      }));
    }
    el("lab-mission-goal") && (el("lab-mission-goal").textContent = UI[lang].missions[mIdx].goal);

    const svg = el("lab-svg");
    if (svg) {
      const pfx = "l4-";
      const sx = (x) => 44 + (x / 24) * 594;
      const sy = (y) => 286 - (y / 9) * 214;
      let g = siliconDefs(pfx);
      g += `<rect width="680" height="330" fill="url(#${pfx}wafer-bg)"/>`;
      g += `<path d="M12 20V12H20M668 20V12H660M12 310V318H20M668 310V318H660" fill="none" stroke="rgba(15,23,42,0.18)" stroke-width="1"/>`;
      for (let x = 0; x <= 24; x += 4) {
        g += `<line x1="${sx(x)}" y1="56" x2="${sx(x)}" y2="286" stroke="${PAL.GRID}"/>`;
        g += `<text x="${sx(x)}" y="304" text-anchor="middle" font-size="9.5" font-family="${PAL.MONO}" fill="${PAL.MUTED}">${x}</text>`;
      }
      for (let y = 0; y <= 9; y += 3) {
        g += `<line x1="${sx(0)}" y1="${sy(y)}" x2="${sx(24)}" y2="${sy(y)}" stroke="${PAL.GRID_SOFT}"/>`;
        g += `<text x="${sx(0) - 8}" y="${sy(y) + 3}" text-anchor="end" font-size="9.5" font-family="${PAL.MONO}" fill="${PAL.MUTED}">${y}</text>`;
      }
      for (const c of LAB_CELLS) {
        g += `<rect x="${sx(c.x0)}" y="${sy(c.y0 + c.h)}" width="${sx(c.x0 + c.w) - sx(c.x0)}" height="${sy(c.y0) - sy(c.y0 + c.h)}" fill="none" stroke="rgba(15,23,42,0.22)" stroke-dasharray="4 3"/>`;
      }
      for (const c of LAB_CELLS) {
        const nx = res.xs[c.id];
        const pin = (c.id === "U2" && state.pinU2) || (c.id === "V1" && state.pinV1);
        const hi = highlightPair && highlightPair.includes(c.id);
        g += drawSiliconCell({
          pfx, id: c.id, x: sx(nx), y: sy(c.y0 + c.h),
          w: sx(nx + c.w) - sx(nx), h: sy(c.y0) - sy(c.y0 + c.h),
          pinned: pin, lifted: hi, badgeSize: 18, coord: `[${nx},${nx + c.w}]`,
        });
      }
      g += drawCaliperH(pfx, sx(0), sx(res.width), 42, `W = ${res.width} (saved ${res.saved >= 0 ? res.saved : res.saved})`, {
        bg: res.width <= m.goalW ? PAL.INK : PAL.AMBER, fg: res.width <= m.goalW ? PAL.YELLOW : "#FFFFFF",
      });
      if (state.ranPass2) {
        g += `<rect x="464" y="14" width="174" height="22" rx="3" fill="${PAL.TEAL}"/>`;
        g += `<text x="551" y="29" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.5" font-weight="700" fill="#FFFFFF">PASS 2: Δ = ${res.pass2Moved} (FIXED)</text>`;
      }
      svg.innerHTML = g;
    }

    const mEl = el("lab-metrics");
    if (mEl) {
      mEl.innerHTML =
        `<div class="kpi ${m.exactW ? (res.width === m.goalW ? "ok" : "") : (res.width <= m.goalW ? "ok" : "bad")}"><b>${res.width}</b><span>${en ? "width" : "总宽"}</span></div>` +
        `<div class="kpi"><b>−${res.saved}</b><span>${en ? "saved" : "节省"}</span></div>` +
        `<div class="kpi ${state.ranPass2 ? "ok" : ""}"><b>${state.ranPass2 ? res.pass2Moved : "—"}</b><span>${en ? "pass 2 Δ" : "Pass 2 Δ"}</span></div>` +
        `<div class="kpi ok"><b>0</b><span>Δy</span></div>`;
    }
    const rd = el("lab-rule-deck");
    if (rd) {
      const rows = [
        { pair: "U1-V1", ok: true, txt: "U1-V1 (y_ov=0): margin=N/A" },
        { pair: "U2-V2", ok: res.pairChecks["U2-V2"].margin >= 0, txt: `U2-V2 (y_ov=1): g=${res.pairChecks["U2-V2"].gap}, m=${res.pairChecks["U2-V2"].margin}` },
        { pair: "V1-V2", ok: res.pairChecks["V1-V2"].margin >= 0, txt: `V1-V2 (y_ov=2): g=${res.pairChecks["V1-V2"].gap}, m=${res.pairChecks["V1-V2"].margin}` },
        { pair: "V2-U3", ok: res.pairChecks["V2-U3"].margin >= 0, txt: `V2-U3 (y_ov=1): g=${res.pairChecks["V2-U3"].gap}, m=${res.pairChecks["V2-U3"].margin}` },
      ];
      rd.innerHTML = rows.map((r) => `<button type="button" class="rule-row ${r.ok ? "is-ok" : "is-bad"}${highlightPair === r.pair ? " is-hi" : ""}" data-pair="${r.pair}"><span>${r.ok ? "✓" : "✗"} ${r.txt}</span></button>`).join("");
      rd.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { highlightPair = highlightPair === b.dataset.pair ? "" : b.dataset.pair; render(); }));
    }
    el("lab-formula") && (el("lab-formula").textContent = `U1-V1 y_ov=0 (margin: null) · Δy = 0 · U2=${res.xs.U2} V1=${res.xs.V1} V2=${res.xs.V2} U3=${res.xs.U3}`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify({ state, ...res }, null, 2));
  }

  el("rng-gap")?.addEventListener("input", (e) => { state.minGap = Number(e.target.value); state.ranPass2 = false; el("val-gap").textContent = String(state.minGap); render(); });
  el("chk-pinu2")?.addEventListener("change", (e) => { state.pinU2 = e.target.checked; state.ranPass2 = false; render(); });
  el("chk-pinv1")?.addEventListener("change", (e) => { state.pinV1 = e.target.checked; state.ranPass2 = false; render(); });
  el("btn-pass2")?.addEventListener("click", () => { state.ranPass2 = true; render(); });
  el("lab-verify")?.addEventListener("click", () => {
    const ev = evaluate(compactLab({ minGap: state.minGap, pins: curPins() }), MISSIONS[mIdx], getLang() === "en");
    const fb = el("lab-feedback");
    if (fb) { fb.className = `lab-feedback ${ev.kind}`; fb.textContent = ev.msg; }
    render();
  });
  el("lab-reset")?.addEventListener("click", () => {
    state = { ...MISSIONS[mIdx].init };
    highlightPair = "";
    syncInputs();
    render();
    const fb = el("lab-feedback");
    if (fb) { fb.className = "lab-feedback"; fb.textContent = getLang() === "en" ? "● Mission reset." : "● 已重置当前工单。"; }
  });
  syncInputs();
  render();
  return { refresh: render };
}
