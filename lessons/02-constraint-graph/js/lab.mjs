import { LAB_CELLS, solveLab } from "./model.mjs?v=10";
import { UI } from "./i18n.mjs?v=10";
import { PAL, siliconDefs, drawSiliconCell, drawGraphNode, drawCaliperH } from "../../../js/silicon-kit.mjs";

const REF_PYTHON = `def solve_lab(use_size=True, edge_pq=True, edge_qs=True, edge_rs=True, edge_pr_spurious=False, min_gap=1):
    # P[0,1,3,4], Q[5,1,10,4], R[0,5,4,8], S[12,2,16,7]  (P-R has y_ov=0 -> margin: None)
    edges = [("SRC","L_P",0), ("SRC","L_R",0), ("R_S","DST",0)]
    edges += [(f"L_{k}", f"R_{k}", WIDTHS[k] if use_size else 0) for k in "PQRS"]
    if edge_pq: edges.append(("R_P", "L_Q", min_gap))
    if edge_qs: edges.append(("R_Q", "L_S", min_gap))
    if edge_rs: edges.append(("R_R", "L_S", min_gap))
    if edge_pr_spurious: edges.append(("R_P", "L_R", min_gap))  # spurious!`;

const MISSIONS = [
  { id: "m1-dropped", init: { useSize: true, edgePQ: true, edgeQS: false, edgeRS: true, edgePRSpurious: false, minGap: 1 }, goalW: 14, goalRX0: 0, goalEdges: 10 },
  { id: "m2-spurious", init: { useSize: true, edgePQ: true, edgeQS: true, edgeRS: true, edgePRSpurious: true, minGap: 1 }, goalW: 14, goalRX0: 0, goalEdges: 10 },
  { id: "m3-gap2", init: { useSize: true, edgePQ: true, edgeQS: false, edgeRS: true, edgePRSpurious: true, minGap: 2 }, goalW: 16, goalRX0: 0, goalEdges: 10 },
];

export function mountLab(root, getLang) {
  let mIdx = 0;
  let state = { ...MISSIONS[0].init };
  let touched = false;
  let highlightPair = "";
  const cleared = new Set();
  const el = (id) => document.getElementById(id);

  function syncInputs() {
    el("chk-size") && (el("chk-size").checked = state.useSize);
    el("chk-pq") && (el("chk-pq").checked = state.edgePQ);
    el("chk-qs") && (el("chk-qs").checked = state.edgeQS);
    el("chk-rs") && (el("chk-rs").checked = state.edgeRS);
    el("chk-pr") && (el("chk-pr").checked = state.edgePRSpurious);
    el("rng-gap") && (el("rng-gap").value = String(state.minGap));
    el("val-gap") && (el("val-gap").textContent = String(state.minGap));
  }

  function evaluate(res, m, en) {
    if (!touched && res.legal && res.edgeCount === m.goalEdges && res.pos.R[0] === m.goalRX0 && res.width === m.goalW) {
      return { kind: "ok", msg: en ? "All constraints satisfied!" : "所有约束已满足！" };
    }
    if (!res.legal) {
      const faults = [];
      if (res.overlaps.length) faults.push((en ? "overlap " : "重叠 ") + res.overlaps.join(", "));
      if (res.collapsed.length) faults.push((en ? "collapsed " : "塌缩 ") + res.collapsed.join(", "));
      return {
        kind: "bad",
        msg: en
          ? `DRC violation: ${faults.join("; ")}. Check which Y-overlapping pair is missing its edge.`
          : `违例：${faults.join("；")}。请核查哪个 Y 重叠单元对漏掉了约束边。`,
      };
    }
    if (res.spuriousCount > 0 || res.pos.R[0] !== m.goalRX0) {
      return {
        kind: "warn",
        msg: en
          ? `Legal, but spurious edge P→R pushes R to x=${res.pos.R[0]} (${res.edgeCount} edges instead of ${m.goalEdges}). Remove R_P→L_R.`
          : `几何虽合法，但虚假边 P→R 把 R 推到了 x=${res.pos.R[0]}（共 ${res.edgeCount} 条边，应为 ${m.goalEdges} 条）。请关闭 R_P→L_R。`,
      };
    }
    if (res.width !== m.goalW || res.edgeCount !== m.goalEdges) {
      return {
        kind: "warn",
        msg: en
          ? `Legal, yet target mismatch: width=${res.width} (goal ${m.goalW}), edges=${res.edgeCount} (goal ${m.goalEdges}).`
          : `几何合法，但未达目标：当前宽 ${res.width}（目标 ${m.goalW}），边数 ${res.edgeCount}（目标 ${m.goalEdges}）。`,
      };
    }
    cleared.add(mIdx);
    const concept = UI[getLang()].missions[mIdx].concept;
    return {
      kind: "ok",
      msg: en ? `✓ ${m.id} passed! W=${res.width}, edges=${res.edgeCount}, R.x0=${res.pos.R[0]}. ${concept}` : `✓ 工单通过！W=${res.width}，边数 ${res.edgeCount}，R.x0=${res.pos.R[0]}。${concept}`,
    };
  }

  function render() {
    const lang = getLang(), en = lang === "en";
    const m = MISSIONS[mIdx];
    const res = solveLab(state);

    // Mission bar
    const mb = el("lab-missions");
    if (mb) {
      mb.innerHTML = UI[lang].missions.map((ms, i) =>
        `<button type="button" role="tab" class="mission-tab${i === mIdx ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mission="${i}">${cleared.has(i) ? "✓ " : ""}${ms.short}</button>`
      ).join("");
      mb.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        mIdx = Number(b.dataset.mission);
        state = { ...MISSIONS[mIdx].init };
        touched = false;
        highlightPair = "";
        syncInputs();
        render();
        const fb = el("lab-feedback");
        if (fb) { fb.className = "lab-feedback"; fb.textContent = en ? "Mission loaded — inspect the graph and click Verify anytime." : "已切换工单，请检查约束边与检查单，随时点击「提交校验」。"; }
      }));
    }
    el("lab-mission-goal") && (el("lab-mission-goal").textContent = UI[lang].missions[mIdx].goal);

    // SVG: Top compact dual-node DAG + Bottom 2D staggered layout
    const svg = el("lab-svg");
    if (svg) {
      const pfx = "l2-";
      const sx = (x) => 56 + (x / 18) * 572;
      const sy = (y) => 334 - (y / 9) * 150;
      let g = siliconDefs(pfx);
      g += `<rect width="680" height="356" fill="url(#${pfx}wafer-bg)"/>`;
      g += `<path d="M12 20V12H20M668 20V12H660M12 336V344H20M668 336V344H660" fill="none" stroke="rgba(15,23,42,0.18)" stroke-width="1"/>`;

      // Top DAG schematic (y: 44..136)
      const np = {
        SRC: [46, 92],
        L_P: [122, 62], R_P: [194, 62],
        L_Q: [274, 62], R_Q: [346, 62],
        L_R: [194, 114], R_R: [274, 114],
        L_S: [436, 92], R_S: [514, 92],
        DST: [614, 92],
      };
      for (const e of res.edges) {
        const [x1, y1] = np[e.u], [x2, y2] = np[e.v];
        const col = e.fam === "spurious" ? PAL.CRIMSON : e.fam === "size" ? PAL.TEAL : e.fam === "space" ? PAL.AMBER : PAL.SLATE;
        const mk = e.fam === "spurious" ? "arr-bad" : e.fam === "size" ? "arr-teal" : e.fam === "space" ? "arr-amber" : "arr-ink";
        const isHi = highlightPair && e.id === `SP-${highlightPair.replace("-", "")}`;
        g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${isHi ? 4 : 2.1}" ${e.fam === "spurious" ? 'stroke-dasharray="4 3"' : ""} marker-end="url(#${pfx}${mk})"/>`;
      }
      if (!state.edgeQS) {
        const [x1, y1] = np.R_Q, [x2, y2] = np.L_S;
        g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${PAL.CRIMSON}" stroke-width="1.8" stroke-dasharray="4 4" opacity="0.65"/>`;
      }
      Object.entries(np).forEach(([n, [x, y]]) => {
        const kind = n === "SRC" || n === "DST" ? n : n.endsWith("_P") ? "A" : n.endsWith("_Q") ? "B" : n.endsWith("_R") ? "C" : (res.overlaps.includes("Q-S") ? "BAD" : "A");
        g += drawGraphNode(pfx, x, y, n, { kind, r: 15 });
      });

      // Bottom physical layout grid
      for (let x = 0; x <= 18; x += 2) {
        g += `<line x1="${sx(x)}" y1="168" x2="${sx(x)}" y2="334" stroke="${x % 4 === 0 ? PAL.GRID : PAL.GRID_SOFT}"/>`;
        if (x % 4 === 0 || x === 18) g += `<text x="${sx(x)}" y="348" text-anchor="middle" font-size="9.5" font-family="${PAL.MONO}" fill="${PAL.MUTED}">${x}</text>`;
      }
      for (let y = 0; y <= 9; y += 3) {
        g += `<line x1="${sx(0)}" y1="${sy(y)}" x2="${sx(18)}" y2="${sy(y)}" stroke="${PAL.GRID}"/>`;
        g += `<text x="${sx(0) - 8}" y="${sy(y) + 3}" text-anchor="end" font-size="9.5" font-family="${PAL.MONO}" fill="${PAL.MUTED}">${y}</text>`;
      }

      for (const k of ["P", "Q", "R", "S"]) {
        const [x0, x1] = res.pos[k];
        const [, y0, , y1] = LAB_CELLS[k];
        const viol = res.overlaps.some((ov) => ov.includes(k)) || res.collapsed.includes(k);
        const hi = highlightPair && highlightPair.includes(k);
        const wPx = Math.max(8, sx(x1) - sx(x0)), hPx = sy(y0) - sy(y1);
        g += drawSiliconCell({ pfx, id: k, x: sx(x0), y: sy(y1), w: wPx, h: hPx, viol, lifted: hi, badgeSize: 18, coord: wPx >= 46 ? `[${x0},${x1}]` : "" });
      }
      // Overlap highlight
      if (res.overlaps.includes("Q-S")) {
        const q = res.pos.Q, s = res.pos.S;
        const ix0 = Math.max(q[0], s[0]), ix1 = Math.min(q[1], s[1]);
        if (ix1 > ix0) g += `<rect x="${sx(ix0)}" y="${sy(4)}" width="${sx(ix1) - sx(ix0)}" height="${sy(2) - sy(4)}" fill="url(#${pfx}viol)" stroke="${PAL.CRIMSON}" stroke-width="1.8"/>`;
      }
      g += drawCaliperH(pfx, sx(0), sx(res.width), 160, `DST = ${res.width}`, {
        bg: res.legal ? (state.edgePRSpurious ? PAL.AMBER : PAL.INK) : PAL.CRIMSON,
        fg: res.legal && !state.edgePRSpurious ? PAL.YELLOW : "#FFFFFF",
      });
      svg.innerHTML = g;
    }

    // Metrics
    const mEl = el("lab-metrics");
    if (mEl) {
      mEl.innerHTML =
        `<div class="kpi"><b>${res.width}</b><span>${en ? "width DST" : "总宽 DST"}</span></div>` +
        `<div class="kpi"><b>${res.edgeCount}</b><span>${en ? "edges" : "总边数"}</span></div>` +
        `<div class="kpi ${res.pos.R[0] > 0 ? "bad" : "ok"}"><b>${res.pos.R[0]}</b><span>R.x0</span></div>` +
        `<div class="kpi ${res.legal ? "ok" : "bad"}"><b>${res.legal ? (en ? "LEGAL" : "合法") : (en ? "FAIL" : "违例")}</b><span>DRC</span></div>`;
    }

    // Rule-Deck
    const rd = el("lab-rule-deck");
    if (rd) {
      const rules = [
        { pair: "P-Q", ok: res.pairChecks["P-Q"].margin >= 0, txt: `P-Q (y_ov=3): g=${res.pairChecks["P-Q"].gap}, m=${res.pairChecks["P-Q"].margin}` },
        { pair: "Q-S", ok: res.pairChecks["Q-S"].margin >= 0, txt: `Q-S (y_ov=2): g=${res.pairChecks["Q-S"].gap}, m=${res.pairChecks["Q-S"].margin}` },
        { pair: "R-S", ok: res.pairChecks["R-S"].margin >= 0, txt: `R-S (y_ov=2): g=${res.pairChecks["R-S"].gap}, m=${res.pairChecks["R-S"].margin}` },
        { pair: "P-R", ok: !state.edgePRSpurious, txt: `P-R (y_ov=0): margin=N/A${state.edgePRSpurious ? (en ? " · SPURIOUS!" : " · 多余假边!") : ""}` },
      ];
      rd.innerHTML = rules.map((r) =>
        `<button type="button" class="rule-row ${r.ok ? "is-ok" : "is-bad"}${highlightPair === r.pair ? " is-hi" : ""}" data-pair="${r.pair}"><span>${r.ok ? "✓" : "✗"} ${r.txt}</span></button>`
      ).join("");
      rd.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        highlightPair = highlightPair === b.dataset.pair ? "" : b.dataset.pair;
        render();
      }));
    }

    el("lab-formula") && (el("lab-formula").textContent = en
      ? `P-R pair: y_ov = 0 ⇒ inactive (margin: null)  ·  R.x0 = ${res.pos.R[0]}  ·  edges = ${res.edgeCount} (minimal: 10)`
      : `P-R 单元对：y_ov = 0 ⇒ 约束未激活 (margin: null)  ·  R.x0 = ${res.pos.R[0]}  ·  边数 = ${res.edgeCount}（最简：10）`);
    el("lab-py") && (el("lab-py").textContent = REF_PYTHON);
    el("lab-json") && (el("lab-json").textContent = JSON.stringify({ state, width: res.width, edgeCount: res.edgeCount, pos: res.pos, pairChecks: res.pairChecks, legal: res.legal }, null, 2));
  }

  const bindChk = (id, key) => el(id)?.addEventListener("change", (e) => { touched = true; state[key] = e.target.checked; render(); });
  bindChk("chk-size", "useSize");
  bindChk("chk-pq", "edgePQ");
  bindChk("chk-qs", "edgeQS");
  bindChk("chk-rs", "edgeRS");
  bindChk("chk-pr", "edgePRSpurious");
  el("rng-gap")?.addEventListener("input", (e) => { touched = true; state.minGap = Number(e.target.value); el("val-gap").textContent = String(state.minGap); render(); });
  el("lab-verify")?.addEventListener("click", () => {
    const res = solveLab(state);
    const m = MISSIONS[mIdx];
    const en = getLang() === "en";
    const fb = el("lab-feedback");
    if (!touched) {
      const ev = evaluate(res, m, en);
      if (fb) {
        fb.className = `lab-feedback ${ev.kind === "ok" ? "ok" : ev.kind === "bad" ? "bad" : "warn"}`;
        fb.textContent = (en ? "Current state: " : "当前初始态提示：") + ev.msg;
      }
      render();
      return;
    }
    const ev = evaluate(res, m, en);
    if (fb) { fb.className = `lab-feedback ${ev.kind}`; fb.textContent = ev.msg; }
    render();
  });
  el("lab-reset")?.addEventListener("click", () => {
    state = { ...MISSIONS[mIdx].init };
    touched = false;
    highlightPair = "";
    syncInputs();
    render();
    const fb = el("lab-feedback");
    if (fb) { fb.className = "lab-feedback"; fb.textContent = getLang() === "en" ? "● Mission reset to initial state." : "● 已重置当前工单到初始状态。"; }
  });

  syncInputs();
  render();
  return { refresh: render };
}
