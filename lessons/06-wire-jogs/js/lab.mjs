import { LAB, evaluateLab } from "./model.mjs?v=10";
import { UI } from "./i18n.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawCaliperH } from "../../../js/silicon-kit.mjs";

const REF_PYTHON = `def evaluate_lab(refit=True, mode="single-span", jy=9, min_gap=1):
    # K1[5,2,9,8], K2[12,2,16,7], wire y=6 (x:3->23, refit x:3->21)
    # single-span: [(3,6),(4,6),(4,jy),(17,jy),(17,6),(rx,6)]
    # dual-jog adds extra dip between K1 and K2 (+4 Manhattan length!)`;

const MISSIONS = [
  { id: "m1-clear-overhang", init: { refit: false, mode: "straight", jy: 6, minGap: 1 }, maxWL: 24 },
  { id: "m2-span-vs-dual", init: { refit: true, mode: "dual-jog", jy: 9, minGap: 1 }, maxWL: 24 },
  { id: "m3-gap2-detour", init: { refit: true, mode: "single-span", jy: 9, minGap: 2 }, maxWL: 26 },
];

export function mountLab(root, getLang) {
  let mIdx = 0, state = { ...MISSIONS[0].init };
  const cleared = new Set();
  const el = (id) => document.getElementById(id);

  function syncInputs() {
    el("chk-refit") && (el("chk-refit").checked = state.refit);
    el("rng-jy") && (el("rng-jy").value = String(state.jy));
    el("val-jy") && (el("val-jy").textContent = String(state.jy));
    el("rng-gap") && (el("rng-gap").value = String(state.minGap));
    el("val-gap") && (el("val-gap").textContent = String(state.minGap));
    root?.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("is-active", b.dataset.mode === state.mode));
  }

  function evaluate(res, m, en) {
    if (!res.legal) {
      const reasons = [];
      if (res.overhang > 0) reasons.push(en ? `overhang +${res.overhang}` : `右侧悬空 +${res.overhang}`);
      if (res.blockers.length) reasons.push((en ? "collides with " : "碰撞 ") + res.blockers.join(", "));
      return { kind: "bad", msg: en ? `DRC fail: ${reasons.join("; ")}. Trim overhang and raise detour height.` : `违例：${reasons.join("；")}。请修齐右界并抬高绕行。` };
    }
    if (res.length > m.maxWL) {
      return { kind: "warn", msg: en ? `Legal, yet WL=${res.length} exceeds budget ≤ ${m.maxWL}. Try single-span or tighter jy.` : `已合法，但线长 WL=${res.length} 超出预算 ≤ ${m.maxWL}。请尝试 single-span 或降低冗余高度。` };
    }
    cleared.add(mIdx);
    return { kind: "ok", msg: en ? `✓ Passed! WL=${res.length}, penalty=+${res.penalty}. ${UI.en.missions[mIdx].concept}` : `✓ 工单通过！WL=${res.length}，绕行代价=+${res.penalty}。${UI.zh.missions[mIdx].concept}` };
  }

  function render() {
    const lang = getLang(), en = lang === "en";
    const m = MISSIONS[mIdx];
    const res = evaluateLab(state);

    const mb = el("lab-missions");
    if (mb) {
      mb.innerHTML = UI[lang].missions.map((ms, i) => `<button type="button" role="tab" class="mission-tab${i === mIdx ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mission="${i}">${cleared.has(i) ? "✓ " : ""}${ms.short}</button>`).join("");
      mb.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        mIdx = Number(b.dataset.mission); state = { ...MISSIONS[mIdx].init }; syncInputs(); render();
        const fb = el("lab-feedback"); if (fb) { fb.className = "lab-feedback"; fb.textContent = en ? "Mission loaded — adjust controls and click Verify." : "已切换工单，请调节参数后点击「提交校验」。"; }
      }));
    }
    el("lab-mission-goal") && (el("lab-mission-goal").textContent = UI[lang].missions[mIdx].goal);

    const svg = el("lab-svg");
    if (svg) {
      const pfx = "l6-";
      const sx = (x) => 42 + (x / 24) * 598, sy = (y) => 296 - (y / 12) * 244;
      let g = siliconDefs(pfx);
      g += `<rect width="680" height="332" fill="url(#${pfx}wafer-bg)"/>`;
      for (let x = 0; x <= 24; x += 4) { g += `<line x1="${sx(x)}" y1="42" x2="${sx(x)}" y2="296" stroke="${PAL.GRID_SOFT}"/>`; g += `<text x="${sx(x)}" y="314" text-anchor="middle" font-size="9.5" font-family="${PAL.MONO}" fill="${PAL.MUTED}">${x}</text>`; }
      for (let y = 0; y <= 12; y += 2) { g += `<line x1="${sx(0)}" y1="${sy(y)}" x2="${sx(24)}" y2="${sy(y)}" stroke="${PAL.GRID_SOFT}"/>`; g += `<text x="${sx(0) - 8}" y="${sy(y) + 3}" text-anchor="end" font-size="9.5" font-family="${PAL.MONO}" fill="${PAL.MUTED}">${y}</text>`; }
      if (res.overhang > 0) g += `<rect x="${sx(21)}" y="${sy(11)}" width="${sx(23) - sx(21)}" height="${sy(1) - sy(11)}" fill="rgba(242,226,5,0.22)" stroke="${PAL.AMBER}" stroke-dasharray="4 3"/>`;
      for (const [id, r] of Object.entries(LAB.cells)) {
        g += drawSiliconCell({ pfx, id, x: sx(r[0]), y: sy(r[3]), w: sx(r[2]) - sx(r[0]), h: sy(r[1]) - sy(r[3]), viol: res.blockers.includes(id), badgeSize: 18, coord: `t=${r[3]}` });
      }
      const d = res.pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ");
      g += `<polyline points="${d}" fill="none" stroke="${res.legal ? PAL.TEAL : PAL.CRIMSON}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="square"/>`;
      for (const [x, y] of res.pts) g += `<circle cx="${sx(x).toFixed(1)}" cy="${sy(y).toFixed(1)}" r="3.5" fill="${PAL.YELLOW}" stroke="${PAL.INK}" stroke-width="1.2"/>`;
      g += drawCaliperH(pfx, sx(3), sx(res.rightX), 36, `WL = ${res.length} (pen +${res.penalty})`, { bg: res.legal ? (res.length <= m.maxWL ? PAL.TEAL : PAL.AMBER) : PAL.CRIMSON, fg: "#FFFFFF", border: "transparent" });
      svg.innerHTML = g;
    }

    const mEl = el("lab-metrics");
    if (mEl) {
      mEl.innerHTML =
        `<div class="kpi ${res.length <= m.maxWL ? "ok" : "bad"}"><b>${res.length}</b><span>WL</span></div>` +
        `<div class="kpi"><b>+${res.penalty}</b><span>${en ? "penalty" : "代价"}</span></div>` +
        `<div class="kpi ${res.overhang > 0 ? "bad" : "ok"}"><b>+${res.overhang}</b><span>${en ? "overhang" : "悬空"}</span></div>` +
        `<div class="kpi ${res.legal ? "ok" : "bad"}"><b>${res.legal ? "OK" : "FAIL"}</b><span>DRC</span></div>`;
    }
    const rd = el("lab-rule-deck");
    if (rd) {
      rd.innerHTML = [
        { ok: res.checks["wire-K1"].margin >= 0, txt: `wire-K1: clr=${res.checks["wire-K1"].clearance}, m=${res.checks["wire-K1"].margin}` },
        { ok: res.checks["wire-K2"].margin >= 0, txt: `wire-K2: clr=${res.checks["wire-K2"].clearance}, m=${res.checks["wire-K2"].margin}` },
        { ok: true, txt: "wire-D1 / D2: margin=N/A" },
      ].map((r) => `<div class="rule-row ${r.ok ? "is-ok" : "is-bad"}"><span>${r.ok ? "✓" : "✗"} ${r.txt}</span></div>`).join("");
    }
    el("lab-formula") && (el("lab-formula").textContent = `mode=${state.mode} · jy=${state.jy} · pts=${res.pts.length} · WL=${res.length} (budget ≤ ${m.maxWL}) · wire-D1 margin: null`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify(res, null, 2));
  }

  el("chk-refit")?.addEventListener("change", (e) => { state.refit = e.target.checked; render(); });
  el("rng-jy")?.addEventListener("input", (e) => { state.jy = Number(e.target.value); el("val-jy").textContent = String(state.jy); render(); });
  el("rng-gap")?.addEventListener("input", (e) => { state.minGap = Number(e.target.value); el("val-gap").textContent = String(state.minGap); render(); });
  root?.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { state.mode = b.dataset.mode; syncInputs(); render(); }));
  el("lab-verify")?.addEventListener("click", () => {
    const ev = evaluate(evaluateLab(state), MISSIONS[mIdx], getLang() === "en");
    const fb = el("lab-feedback"); if (fb) { fb.className = `lab-feedback ${ev.kind}`; fb.textContent = ev.msg; }
    render();
  });
  el("lab-reset")?.addEventListener("click", () => {
    state = { ...MISSIONS[mIdx].init }; syncInputs(); render();
    const fb = el("lab-feedback"); if (fb) { fb.className = "lab-feedback"; fb.textContent = getLang() === "en" ? "● Mission reset." : "● 已重置当前工单。"; }
  });
  syncInputs(); render();
  return { refresh: render };
}
