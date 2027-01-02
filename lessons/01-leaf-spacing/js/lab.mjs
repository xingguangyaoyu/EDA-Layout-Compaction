import { LAB_CASE, evaluateLab } from "./model.mjs?v=8";
import { UI } from "./i18n.mjs?v=8";
import { siliconDefs, drawSiliconCell, drawM1Wire, PAL } from "../../../js/silicon-kit.mjs";

const REF_PYTHON = `def check_pair(a, b, min_gap=1, check_2d=True):
    y_ov = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    x_gap = b[0] - a[2] if a[2] <= b[0] else (a[0] - b[2] if b[2] <= a[0] else -min(a[2]-b[0], b[2]-a[0]))
    x_active = y_ov > 0
    x_margin = (x_gap - min_gap) if x_active else None  # Honest: null when inactive!
    x_ov = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    y_gap = b[1] - a[3] if a[3] <= b[1] else (a[1] - b[3] if b[3] <= a[1] else -min(a[3]-b[1], b[3]-a[1]))
    y_active = check_2d and x_ov > 0
    return {"x_active": x_active, "x_margin": x_margin, "y_active": y_active, "y_gap": y_gap}`;

const PAD_L = 56, PAD_T = 26, W = 592, H = 278, MAX_X = 22, MAX_Y = 12;
const sx = (x) => PAD_L + (x / MAX_X) * W;
const sy = (y) => PAD_T + H - (y / MAX_Y) * H;
const ix = (px) => ((px - PAD_L) / W) * MAX_X;
const iy = (py) => ((PAD_T + H - py) / H) * MAX_Y;
const MONO = PAL.MONO;

export function mountLab(root, getLang) {
  let state = {
    missionIdx: 0,
    selected: "M",
    mx: 7, my: 2,
    nx: 9, ny: 6,
    check2d: true,
    includeWire: true,
    view3d: false,
    focusRule: null, // "R1" | "R2" | "R3" | "R4" | null
    passed: [false, false, false],
    feedback: null,
  };
  let dragCell = null;
  let dragOffset = { x: 0, y: 0 };
  const el = (id) => document.getElementById(id);

  const curMission = () => UI.zh.missions[state.missionIdx];
  const minGap = () => curMission().minGap;

  function syncRangeFill(id) {
    const inp = el(id);
    if (!inp) return;
    const min = Number(inp.min || 0), max = Number(inp.max || 100), val = Number(inp.value || 0);
    inp.style.setProperty("--pct", `${(max > min ? ((val - min) / (max - min)) * 100 : 0).toFixed(1)}%`);
  }

  function isCellViol(id, ev) {
    return ev.violations.some((v) => v.pair.split("-").includes(id));
  }

  function computeRuleDeck(ev, lang) {
    const en = lang === "en";
    const M = ev.cells.M, N = ev.cells.N;
    const leftPairs = ["F1-M", "F2-M", "F1-N", "F2-N"];
    const rightPairs = ["F3-M", "F4-M", "F3-N", "F4-N"];
    const r1Viol = ev.violations.some((v) => leftPairs.includes(v.pair));
    const r2Viol = ev.violations.some((v) => rightPairs.includes(v.pair));
    const r3Viol = ev.violations.some((v) => v.pair === "M-N");

    const inY = (r) => r[1] >= 1 && r[3] <= 10;
    const inX20 = (r) => r[0] >= 0 && r[2] <= 20;
    let r4Ok = false, r4Label = "";
    if (state.missionIdx === 0) {
      r4Ok = M[0] <= 4 && inY(M);
      r4Label = en ? "R4 · M.x0 ≤ 4, y ∈ [1,10]" : "R4 · 目标 M.x0 ≤ 4";
    } else if (state.missionIdx === 1) {
      r4Ok = M[0] === 4 && N[2] <= 12 && inY(M) && inY(N);
      r4Label = en ? "R4 · M.x0=4 & N.x1≤12" : "R4 · M.x0=4 且 N.x1≤12";
    } else {
      r4Ok = inX20(M) && inY(M) && inX20(N) && inY(N);
      r4Label = en ? "R4 · x≤20, y∈[1,10] (d=2)" : "R4 · 双块在 [0,1,20,10]";
    }

    return [
      { id: "R1", ok: !r1Viol, label: en ? "R1 · Left F1/F2 clear" : "R1 · 左侧 F1/F2 间距", cells: ["F1", "F2", "M", "N"] },
      { id: "R2", ok: !r2Viol, label: en ? "R2 · Right F3/F4 clear" : "R2 · 右侧 F3/F4 间距", cells: ["F3", "F4", "M", "N"] },
      { id: "R3", ok: !r3Viol, label: en ? "R3 · Inter-cell M–N" : "R3 · 单元间 M–N 间距", cells: ["M", "N"] },
      { id: "R4", ok: r4Ok, label: r4Label, cells: state.missionIdx === 0 ? ["M"] : ["M", "N"] },
    ];
  }

  function evaluateMissionFeedback(lang) {
    const en = lang === "en";
    const mIdx = state.missionIdx;
    const gapReq = minGap();
    const ev = evaluateLab(state.mx, state.my, state.nx, state.ny, gapReq, state.includeWire, state.check2d);
    const M = ev.cells.M, N = ev.cells.N;
    const touched = !(state.mx === 7 && state.my === 2 && state.nx === 9 && state.ny === 6);

    if (!ev.legal) {
      const v = ev.violations[0];
      const msg = en
        ? `✗ DRC violation (${v.pair}, axis ${v.axis}): actual gap = ${v.gap} < required ${v.required} (short by ${v.required - v.gap}). ${ev.violations.length > 1 ? `(+${ev.violations.length - 1} more)` : ""}`
        : `✗ 间距违例（${v.pair}，${v.axis} 轴）：实际间距 ${v.gap} < 要求 ${v.required}（差 ${v.required - v.gap} 格）。${ev.violations.length > 1 ? `（另有 ${ev.violations.length - 1} 处冲突）` : ""}`;
      return { tone: "bad", text: msg, ok: false };
    }

    const ev2d = evaluateLab(state.mx, state.my, state.nx, state.ny, gapReq, state.includeWire, true);
    if (!ev2d.legal) {
      const v = ev2d.violations[0];
      return {
        tone: "warn",
        text: en
          ? `⚠ 1D X-only looks legal, but full 2D DRC catches ${v.pair} on axis ${v.axis} (gap = ${v.gap} < ${v.required}). Turn on "Full 2D spacing check" and lift away!`
          : `⚠ 仅 1D 检查看似合法，但完整 2D DRC 发现 ${v.pair} 在 ${v.axis} 轴违例（gap = ${v.gap} < ${v.required}）！请打开「2D 完整间距校验」并拉开垂直间距。`,
        ok: false,
      };
    }

    const inY = (r) => r[1] >= 1 && r[3] <= 10;
    const inX20 = (r) => r[0] >= 0 && r[2] <= 20;

    if (mIdx === 0) {
      if (!touched) {
        return { tone: "info", text: en ? "● Untouched default layout: drag M left to x0 ≤ 4 (try (4,5) first!), then click Verify." : "● 尚未移动：请把 M 向左拖至 x0 ≤ 4（可先试 (4,5) 体验二维陷阱），再点「提交校验」。", ok: false };
      }
      if (M[0] > 4) {
        return { tone: "warn", text: en ? `⚠ Legal, but goal unmet: M.x0 = ${M[0]} > 4. Keep moving M left.` : `⚠ 几何合法，但未达目标：M.x0 = ${M[0]} > 4，请继续左移。`, ok: false };
      }
      if (!inY(M)) {
        return { tone: "warn", text: en ? `⚠ Legal, but M is outside y ∈ [1, 10] (currently [${M[1]}, ${M[3]}]).` : `⚠ 几何合法，但 M 超出 y ∈ [1, 10]（当前 [${M[1]}, ${M[3]}]）。`, ok: false };
      }
      return { tone: "ok", text: en ? `✓ ECO-01 passed! ${UI.en.missions[0].concept}` : `✓ ECO-01 通关！${UI.zh.missions[0].concept}`, ok: true };
    }

    if (mIdx === 1) {
      if (!touched) {
        return { tone: "info", text: en ? "● Move M to x0 = 4 and pack N to x1 ≤ 12 (all 2D legal), then click Verify." : "● 请将 M 移至 x0 = 4，并让 N.x1 ≤ 12（全图 2D 合法），再点「提交校验」。", ok: false };
      }
      const lacks = [];
      if (M[0] !== 4) lacks.push(en ? `M.x0=${M[0]} (need 4)` : `M.x0=${M[0]}（需等于 4）`);
      if (N[2] > 12) lacks.push(en ? `N.x1=${N[2]} (need ≤12)` : `N.x1=${N[2]}（需 ≤12）`);
      if (!inY(M) || !inY(N)) lacks.push(en ? `keep M,N inside y∈[1,10]` : `M、N 需落在 y∈[1,10]`);
      if (lacks.length) {
        return { tone: "warn", text: en ? `⚠ Legal, goal unmet: ${lacks.join("; ")}.` : `⚠ 几何合法，未达目标：${lacks.join("；")}。`, ok: false };
      }
      return { tone: "ok", text: en ? `✓ ECO-02 passed! ${UI.en.missions[1].concept}` : `✓ ECO-02 通关！${UI.zh.missions[1].concept}`, ok: true };
    }

    const lacks = [];
    if (!inX20(M) || !inY(M)) lacks.push(`M[${M[0]},${M[1]}→${M[2]},${M[3]}]`);
    if (!inX20(N) || !inY(N)) lacks.push(`N[${N[0]},${N[1]}→${N[2]},${N[3]}]`);
    if (lacks.length) {
      return { tone: "warn", text: en ? `⚠ Legal under d=2, but outside [0,1,20,10]: ${lacks.join(", ")}.` : `⚠ d=2 下合法，但超出 [0,1,20,10]：${lacks.join("、")}。`, ok: false };
    }
    return { tone: "ok", text: en ? `✓ ECO-03 passed! ${UI.en.missions[2].concept}` : `✓ ECO-03 通关！${UI.zh.missions[2].concept}`, ok: true };
  }

  function render() {
    const lang = getLang();
    const en = lang === "en";
    const s = UI[lang] || UI.zh;
    const mSpec = s.missions[state.missionIdx];
    const gapReq = minGap();
    const ev = evaluateLab(state.mx, state.my, state.nx, state.ny, gapReq, state.includeWire, state.check2d);
    const rules = computeRuleDeck(ev, lang);
    const activeRule = rules.find((r) => r.id === state.focusRule) || null;

    // Mission tabs
    const mBar = el("lab-missions");
    if (mBar) {
      mBar.innerHTML = s.missions.map((m, i) =>
        `<button type="button" data-mission="${i}" class="${i === state.missionIdx ? "is-active" : ""}${state.passed[i] ? " is-passed" : ""}">` +
        `${state.passed[i] ? "✓ " : ""}${m.short}</button>`
      ).join("");
      mBar.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          state.missionIdx = Number(b.dataset.mission);
          state.feedback = null;
          state.focusRule = null;
          render();
        });
      });
    }
    const mg = el("lab-mission-goal");
    if (mg) mg.textContent = mSpec.goal;

    // Live Rule-Deck Checklist (clickable to locate/highlight on SVG!)
    const rdEl = el("lab-rule-deck");
    if (rdEl) {
      rdEl.innerHTML = rules.map((r) =>
        `<button type="button" data-rule="${r.id}" class="rule-row ${r.ok ? "is-ok" : "is-bad"}${state.focusRule === r.id ? " is-focus" : ""}">` +
        `<span class="rule-dot">${r.ok ? "✓" : "✗"}</span><span class="rule-lbl">${r.label}</span></button>`
      ).join("");
      rdEl.querySelectorAll("[data-rule]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.rule;
          state.focusRule = state.focusRule === id ? null : id;
          render();
        });
      });
    }

    // SVG rendering
    const svg = el("lab-svg");
    if (svg) {
      const lift = state.view3d ? 18 : 0;
      let g = siliconDefs("l1b-");
      g += `<rect width="680" height="350" fill="url(#l1b-wafer-bg)"/>`;
      g += `<path d="M12 20V12H20M668 20V12H660M12 330V338H20M668 330V338H660" fill="none" stroke="rgba(15,23,42,0.18)" stroke-width="1"/>`;

      // Mission target zone (brightens if R4 is focused!)
      const r4Hot = state.focusRule === "R4";
      if (state.missionIdx === 0) {
        g += `<rect x="${sx(0)}" y="${sy(10)}" width="${sx(8) - sx(0)}" height="${sy(1) - sy(10)}" fill="${r4Hot ? "rgba(242,226,5,0.14)" : "rgba(22,94,80,0.035)"}" stroke="${r4Hot ? PAL.AMBER : PAL.TEAL}" stroke-width="${r4Hot ? "2" : "1"}" stroke-dasharray="4 4" pointer-events="none"/>`;
        g += `<text x="${sx(0.3)}" y="${sy(10.3)}" font-family="${MONO}" font-size="8.5" font-weight="700" fill="${r4Hot ? PAL.AMBER : PAL.TEAL}">M.x0 ≤ 4</text>`;
      } else if (state.missionIdx === 1) {
        g += `<line x1="${sx(12)}" y1="${sy(10.2)}" x2="${sx(12)}" y2="${sy(0.8)}" stroke="${r4Hot ? PAL.AMBER : PAL.COBALT}" stroke-width="${r4Hot ? "2.4" : "1.3"}" stroke-dasharray="5 3" pointer-events="none"/>`;
        g += `<text x="${sx(12) + 4}" y="${sy(10.3)}" font-family="${MONO}" font-size="8.5" font-weight="700" fill="${r4Hot ? PAL.AMBER : PAL.COBALT}">N.x1 ≤ 12</text>`;
      } else {
        g += `<rect x="${sx(0)}" y="${sy(10)}" width="${sx(20) - sx(0)}" height="${sy(1) - sy(10)}" fill="${r4Hot ? "rgba(242,226,5,0.1)" : "none"}" stroke="${PAL.AMBER}" stroke-width="${r4Hot ? "2.2" : "1.2"}" stroke-dasharray="5 3" pointer-events="none"/>`;
        g += `<text x="${sx(20) - 4}" y="${sy(10.3)}" text-anchor="end" font-family="${MONO}" font-size="8.5" font-weight="700" fill="${PAL.AMBER}">x≤20, y∈[1,10], d≥2</text>`;
      }

      // Grid
      for (let x = 0; x <= MAX_X; x += 2) {
        const px = sx(x);
        if (x % 4 === 0) g += `<line x1="${px}" y1="${PAD_T}" x2="${px}" y2="${PAD_T + H}" stroke="rgba(20,20,19,0.045)"/>`;
        for (let y = 0; y <= MAX_Y; y += 2) g += `<circle cx="${px}" cy="${sy(y)}" r="0.9" fill="#D5D0C4"/>`;
        if (x % 2 === 0) g += `<text x="${px}" y="${PAD_T + H + 17}" text-anchor="middle" font-size="9.5" font-family="${MONO}" fill="#7A7872">${x}</text>`;
      }
      for (let y = 0; y <= MAX_Y; y += 2) {
        g += `<text x="${PAD_L - 10}" y="${sy(y) + 3.5}" text-anchor="end" font-size="9.5" font-family="${MONO}" fill="#7A7872">${y}</text>`;
      }
      g += `<line x1="${PAD_L}" y1="${PAD_T + H}" x2="${PAD_L + W}" y2="${PAD_T + H}" stroke="rgba(20,20,19,0.16)"/>`;
      g += `<line x1="${PAD_L}" y1="${PAD_T}" x2="${PAD_L}" y2="${PAD_T + H}" stroke="rgba(20,20,19,0.16)"/>`;
      g += `<text x="${PAD_L + W}" y="16" text-anchor="end" font-size="9.5" font-family="${MONO}" fill="#64748B">${en ? `Drag M or N · min_gap = ${gapReq}` : `直接拖动 M 或 N · min_gap = ${gapReq}`}</text>`;

      // 2D Bounding box on base plane (non-overlapping right-aligned label in 2.5D mode!)
      const bb = ev.bboxSelected;
      g += `<rect x="${sx(bb.x0)}" y="${sy(bb.y1)}" width="${sx(bb.x1) - sx(bb.x0)}" height="${sy(bb.y0) - sy(bb.y1)}" rx="2" fill="none" stroke="${state.includeWire ? PAL.INK : PAL.TEAL}" stroke-width="1.3" stroke-dasharray="5 4" opacity="0.72" pointer-events="none"/>`;
      if (state.view3d && state.includeWire) {
        g += `<text x="${sx(bb.x1) - 4}" y="${sy(bb.y1) + 11}" text-anchor="end" font-family="${MONO}" font-size="8" font-weight="700" fill="${PAL.INK}" opacity="0.78">2D BBox (y1=${bb.y1})</text>`;
      }

      // Highlight halo when a Rule-Deck row is clicked
      const drawRuleHalo = (id) => {
        if (!activeRule || !activeRule.cells.includes(id)) return "";
        const r = ev.cells[id];
        const x = sx(r[0]) - 5, y = sy(r[3]) - 5, w = sx(r[2]) - sx(r[0]) + 10, h = sy(r[1]) - sy(r[3]) + 10;
        const col = activeRule.ok ? PAL.TEAL : PAL.CRIMSON;
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="${col}" stroke-width="2.4" stroke-dasharray="5 3" opacity="0.92" pointer-events="none"/>`;
      };

      // Fixed obstacles F1–F4
      for (const id of ["F1", "F2", "F3", "F4"]) {
        const r = ev.cells[id];
        const x = sx(r[0]), y = sy(r[3]), w = sx(r[2]) - x, h = sy(r[1]) - y;
        g += drawRuleHalo(id);
        g += drawSiliconCell({
          pfx: "l1b-", id: "C", label: id, x, y, w, h,
          viol: isCellViol(id, ev), cmosOpacity: 0.42, badgeSize: 20, strokeW: 1.2,
          coord: `(${r[0]},${r[1]})`, coordFs: 6.8,
        });
      }

      // M1 Wire W with honest vertical drop lines in 2.5D mode
      const ws = LAB_CASE.wire.seg;
      const wx0 = sx(ws[0]), wx1 = sx(ws[2]), wyBase = sy(ws[1]), wy = wyBase - lift;
      if (state.view3d) {
        g += `<line x1="${wx0}" y1="${wyBase}" x2="${wx1}" y2="${wyBase}" stroke="rgba(20,24,31,0.35)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
        g += `<line x1="${wx0}" y1="${wyBase}" x2="${wx0}" y2="${wy}" stroke="${PAL.AMBER}" stroke-width="1.4" stroke-dasharray="3 3"/>`;
        g += `<line x1="${wx1}" y1="${wyBase}" x2="${wx1}" y2="${wy}" stroke="${PAL.AMBER}" stroke-width="1.4" stroke-dasharray="3 3"/>`;
      }
      g += drawM1Wire("l1b-", wx0, wx1, wy, state.view3d ? "W · M1 (visual lift)" : "W · M1", true);

      // Movable cells M & N
      for (const [id, colId] of [["M", "A"], ["N", "B"]]) {
        const r = ev.cells[id];
        const x = sx(r[0]), y = sy(r[3]), w = sx(r[2]) - x, h = sy(r[1]) - y;
        const viol = isCellViol(id, ev);
        const sel = state.selected === id;
        g += drawRuleHalo(id);
        g += drawSiliconCell({
          pfx: "l1b-", id: colId, label: id, x, y, w, h,
          viol, lifted: dragCell === id, cmosOpacity: 0.85, badgeSize: 22,
          grabMarks: sel || viol, grabColor: viol ? PAL.CRIMSON : (id === "M" ? PAL.TEAL : PAL.COBALT),
          coord: `(${r[0]},${r[1]})`, coordFs: 7.4,
          attrs: `data-drag="${id}" style="cursor:${dragCell === id ? "grabbing" : "grab"};touch-action:none"`,
        });
      }

      // Highlight conflict connectors
      for (const v of ev.violations.slice(0, 3)) {
        const [aId, bId] = v.pair.split("-");
        const a = ev.cells[aId], b = ev.cells[bId];
        const ax = sx((a[0] + a[2]) / 2), ay = sy((a[1] + a[3]) / 2);
        const bx = sx((b[0] + b[2]) / 2), by = sy((b[1] + b[3]) / 2);
        g += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${PAL.CRIMSON}" stroke-width="2" stroke-dasharray="4 3" pointer-events="none"/>`;
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        g += `<rect x="${mx - 34}" y="${my - 9}" width="68" height="17" rx="2" fill="${PAL.CRIMSON}" pointer-events="none"/>`;
        g += `<text x="${mx}" y="${my + 3}" text-anchor="middle" font-family="${MONO}" font-size="8.2" font-weight="700" fill="#FFFFFF">${v.pair} ${v.axis}:${v.gap}</text>`;
      }

      svg.innerHTML = g;
    }

    // KPIs
    const f1m = ev.f1m;
    const f1mMarginText = f1m.x.active ? `${f1m.x.margin >= 0 ? "+" : ""}${f1m.x.margin}` : "N/A";
    const mEl = el("lab-metrics");
    if (mEl) {
      mEl.innerHTML =
        `<div class="kpi"><b>${ev.violations.length}</b><span>${en ? "Violations" : "违例数"}</span></div>` +
        `<div class="kpi"><b>${f1mMarginText}</b><span>${en ? "F1–M X-margin" : "F1–M X余量"}</span></div>` +
        `<div class="kpi"><b>${ev.bboxSelected.w}×${ev.bboxSelected.h}=${ev.bboxSelected.area}</b><span>${state.includeWire ? (en ? "BBox (wire)" : "含线包围盒") : (en ? "BBox (cell)" : "仅单元包围盒")}</span></div>` +
        `<div class="kpi ${ev.legal ? "ok" : "bad"}"><b>${ev.legal ? (en ? "● Legal" : "● 合法") : (en ? "● Viol" : "● 违例")}</b><span>${en ? `Status (d=${gapReq})` : `状态 (d=${gapReq})`}</span></div>`;
    }

    // Formula bar
    const fEl = el("lab-formula");
    if (fEl) {
      if (f1m.x.active) {
        fEl.className = "lab-formula " + (f1m.x.viol ? "is-bad" : "is-ok");
        fEl.textContent = `F1–M: y_ov=${f1m.x.yOverlap}>0 ⇒ X-check active, gap=${f1m.x.gap}, margin=${f1m.x.margin}`;
      } else {
        fEl.className = "lab-formula " + (f1m.y.viol ? "is-bad" : "is-ok");
        fEl.textContent = en
          ? `F1–M: y_ov=0 ⇒ X-check inactive (margin=null) | 2D Y-check: ${f1m.y.active ? `x_ov=${f1m.y.xOverlap}>0, y_gap=${f1m.y.gap}` : "inactive"}`
          : `F1–M：y_ov=0 ⇒ X 约束未激活 (margin=null) ｜ 2D Y 检查：${f1m.y.active ? `x_ov=${f1m.y.xOverlap}>0, y_gap=${f1m.y.gap}` : "未激活"}`;
      }
    }

    const set = (id, v) => { const n = el(id); if (n) n.textContent = v; };
    set("lab-sec-controls", s.labSecControls);
    set("lab-sec-toggles", s.labSecToggles);
    set("lab-sec-rules", s.labSecRules);
    root?.querySelectorAll("[data-sel]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.sel === state.selected);
    });
    const cx = state.selected === "M" ? state.mx : state.nx;
    const cy = state.selected === "M" ? state.my : state.ny;
    el("rng-cx").value = String(cx);
    el("rng-cy").value = String(cy);
    set("lbl-cx", `${state.selected} · X`);
    set("val-cx", String(cx));
    set("lbl-cy", `${state.selected} · Y`);
    set("val-cy", String(cy));
    syncRangeFill("rng-cx");
    syncRangeFill("rng-cy");

    el("chk-2d").checked = state.check2d;
    el("chk-wire").checked = state.includeWire;
    el("chk-3d").checked = state.view3d;

    const fb = el("lab-feedback");
    if (fb) {
      if (state.feedback) {
        fb.className = `lab-feedback ${state.feedback.tone}`;
        fb.textContent = state.feedback.text;
      } else {
        fb.className = "lab-feedback info";
        fb.textContent = en ? `● Ready — drag M or N and click Verify.` : `● 就绪：调整 M 或 N 后点击「提交校验」。`;
      }
    }

    set("lab-py", REF_PYTHON);
    set("lab-json", JSON.stringify({
      mission: mSpec.id,
      min_gap: gapReq,
      check_2d: state.check2d,
      M: ev.cells.M,
      N: ev.cells.N,
      f1m: ev.f1m,
      mn: ev.mn,
      violations: ev.violations,
      bbox: ev.bboxSelected,
      legal: ev.legal,
    }, null, 2));
  }

  const svgEl = el("lab-svg");
  function toSvgCoords(e) {
    const pt = svgEl.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svgEl.getScreenCTM().inverse());
  }
  svgEl?.addEventListener("pointerdown", (e) => {
    const hit = e.target.closest?.("[data-drag]");
    if (!hit) return;
    const id = hit.getAttribute("data-drag");
    const p = toSvgCoords(e);
    state.selected = id;
    dragCell = id;
    const cx = id === "M" ? state.mx : state.nx;
    const cy = id === "M" ? state.my : state.ny;
    dragOffset = { x: ix(p.x) - cx, y: iy(p.y) - cy };
    svgEl.setPointerCapture?.(e.pointerId);
    render();
  });
  svgEl?.addEventListener("pointermove", (e) => {
    if (!dragCell) return;
    const p = toSvgCoords(e);
    const nx = Math.max(0, Math.min(18, Math.round(ix(p.x) - dragOffset.x)));
    const ny = Math.max(0, Math.min(9, Math.round(iy(p.y) - dragOffset.y)));
    if (dragCell === "M" && (nx !== state.mx || ny !== state.my)) {
      state.mx = nx; state.my = ny; state.feedback = null; render();
    } else if (dragCell === "N" && (nx !== state.nx || ny !== state.ny)) {
      state.nx = nx; state.ny = ny; state.feedback = null; render();
    }
  });
  const endDrag = () => { if (!dragCell) return; dragCell = null; render(); };
  svgEl?.addEventListener("pointerup", endDrag);
  svgEl?.addEventListener("pointercancel", endDrag);

  root?.querySelectorAll("[data-sel]").forEach((b) => {
    b.addEventListener("click", () => { state.selected = b.dataset.sel; render(); });
  });
  el("rng-cx")?.addEventListener("input", (e) => {
    const v = Number(e.target.value);
    if (state.selected === "M") state.mx = v; else state.nx = v;
    state.feedback = null;
    render();
  });
  el("rng-cy")?.addEventListener("input", (e) => {
    const v = Number(e.target.value);
    if (state.selected === "M") state.my = v; else state.ny = v;
    state.feedback = null;
    render();
  });
  el("chk-2d")?.addEventListener("change", (e) => { state.check2d = e.target.checked; state.feedback = null; render(); });
  el("chk-wire")?.addEventListener("change", (e) => { state.includeWire = e.target.checked; render(); });
  el("chk-3d")?.addEventListener("change", (e) => { state.view3d = e.target.checked; render(); });

  el("lab-verify")?.addEventListener("click", () => {
    const lang = getLang();
    const res = evaluateMissionFeedback(lang);
    state.feedback = { tone: res.tone, text: res.text };
    if (res.ok) state.passed[state.missionIdx] = true;
    render();
  });

  el("lab-reset")?.addEventListener("click", () => {
    const en = getLang() === "en";
    state.mx = 7; state.my = 2; state.nx = 9; state.ny = 6;
    state.check2d = true; state.includeWire = true; state.view3d = false;
    state.focusRule = null;
    state.feedback = {
      tone: "info",
      text: en ? "● Reset to initial legal layout and default parameters." : "● 已重置当前任务到初始合法布局与默认参数。",
    };
    render();
  });

  render();
  return { refresh: render };
}
