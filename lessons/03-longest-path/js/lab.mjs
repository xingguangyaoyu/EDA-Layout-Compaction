// Direct-manipulation 3-step transfer lab on a DIFFERENT 6-cell chip (P,Q,R,U,V,W).
// Zero mouseenter innerHTML wiping (flicker-free!). Hit targets >= 28px. Submit never disabled.

import { LAB_CASE, solveLabWithFixes } from "./model.mjs";
import { COPY } from "./i18n.mjs";

const NODE_POS = {
  S: { x: 60, y: 196 },
  P: { x: 185, y: 82 },
  Q: { x: 185, y: 210 },
  W: { x: 340, y: 342 },
  R: { x: 380, y: 82 },
  U: { x: 380, y: 194 },
  V: { x: 380, y: 276 },
  T: { x: 590, y: 196 },
};

const TEAL = "#165E50";
const AMBER = "#8F470A";
const CRIMSON = "#C92A2A";
const MUTED = "#64748B";
const INK = "#14161A";

export function mountLab(container) {
  const state = {
    lang: "zh",
    step: 1, // 1 | 2 | 3
    pickedEdges: new Set(),
    pickedNode: null,
    appliedFixes: new Set(),
    previewFix: null,
    submitted: false,
    msgKey: "init",
    msgArgs: [],
    msgKind: "",
  };

  const base = solveLabWithFixes([]);

  function t() { return COPY[state.lang]; }

  function currentRes() {
    const active = new Set(state.appliedFixes);
    if (state.previewFix && !active.has(state.previewFix)) active.add(state.previewFix);
    return solveLabWithFixes(active);
  }

  function msgText() {
    const m = t().labMsgs[state.msgKey];
    return typeof m === "function" ? m(...state.msgArgs) : m || "";
  }

  function renderSvg() {
    const svg = container.querySelector("#lab-svg");
    if (!svg) return;
    const res = currentRes();
    const secPath = new Set(["S-Q", "Q-U", "U-T"]);

    let out = `<defs>
      <marker id="lm-ink" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" orient="auto"><path d="M0,0.6 L6.5,3.5 L0,6.4 Z" fill="${MUTED}"/></marker>
      <marker id="lm-crit" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" orient="auto"><path d="M0,0.6 L6.5,3.5 L0,6.4 Z" fill="${CRIMSON}"/></marker>
      <marker id="lm-sec" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" orient="auto"><path d="M0,0.6 L6.5,3.5 L0,6.4 Z" fill="${AMBER}"/></marker>
      <marker id="lm-ok" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" orient="auto"><path d="M0,0.6 L6.5,3.5 L0,6.4 Z" fill="${TEAL}"/></marker>
    </defs>`;

    // Full-area crisp wafer background & blank click target
    out += `<rect class="lab-blank" data-blank="1" x="0" y="0" width="680" height="410" fill="#F4F6F9"/>`;

    // Mini width gauge at top of SVG
    const barW = Math.min(260, res.width * 9);
    const barCol = res.width <= LAB_CASE.targetWidth ? TEAL : CRIMSON;
    out += `<text x="20" y="24" font-size="12" font-weight="700" fill="${INK}" style="font-variant-numeric:tabular-nums">W = ${res.width}${state.previewFix ? " (preview)" : ""} / ≤ 21</text>
      <rect x="135" y="13" width="240" height="12" rx="4" fill="#eaede7"/>
      <rect x="135" y="13" width="${Math.min(240, Math.round((res.width / 28) * 240))}" height="12" rx="4" fill="${barCol}"/>
      <line x1="${135 + Math.round((21 / 28) * 240)}" y1="9" x2="${135 + Math.round((21 / 28) * 240)}" y2="29" stroke="${TEAL}" stroke-width="2" stroke-dasharray="3 2"/>`;

    // Edges
    for (const e of LAB_CASE.edges) {
      const p1 = NODE_POS[e.u], p2 = NODE_POS[e.v];
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      const sx = p1.x + (dx / len) * 22, sy = p1.y + (dy / len) * 22;
      const ex = p2.x - (dx / len) * 24, ey = p2.y - (dy / len) * 24;
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;

      const applied = state.appliedFixes.has(e.id);
      const picked = state.pickedEdges.has(e.id);
      const isCrit = res.criticalEdges.has(e.id);
      const isSec = state.step >= 2 && secPath.has(e.id) && !isCrit;
      const wNow = res.allEdges.find((x) => x.id === e.id)?.w ?? e.w;

      let stroke = MUTED;
      let sw = 1.9;
      let mk = "lm-ink";
      let dash = "";
      if (applied) { stroke = TEAL; sw = 3.2; mk = "lm-ok"; }
      else if (state.step === 1 && picked) { stroke = CRIMSON; sw = 3.4; mk = "lm-crit"; }
      else if (state.step >= 2 && isCrit) { stroke = CRIMSON; sw = 3.2; mk = "lm-crit"; }
      else if (isSec) { stroke = AMBER; sw = 2.6; mk = "lm-sec"; dash = "5 3"; }

      const pillText = `${e.tunable ? "△ " : ""}+${wNow}${state.step >= 3 ? ` (${res.slacks[e.id]})` : ""}`;
      const pillW = pillText.length > 5 ? 60 : 44;

      out += `<g class="lab-edge-group" data-edge="${e.id}" role="button" tabindex="0" aria-label="Edge ${e.u} to ${e.v}">
        <line class="lab-edge-hit" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="transparent" stroke-width="26"/>
        <line class="lab-edge-line" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${stroke}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ""} marker-end="url(#${mk})"/>
        <rect class="lab-pill-bg" x="${mx - pillW / 2}" y="${my - 12}" width="${pillW}" height="24" rx="3" fill="#FFFFFF" stroke="${stroke}" stroke-width="${applied || picked ? 2 : 1.2}"/>
        <text x="${mx}" y="${my + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${stroke === MUTED ? INK : stroke}" style="font-variant-numeric:tabular-nums">${pillText}</text>
      </g>`;
    }

    // Nodes
    for (const id of LAB_CASE.nodes) {
      const pos = NODE_POS[id];
      const chosen = state.pickedNode === id;
      const stroke = chosen ? TEAL : (state.step >= 2 && res.nodeSlack[id] === 0 ? CRIMSON : INK);
      const fill = chosen ? "#e6eee3" : (state.step >= 2 && res.nodeSlack[id] === 0 ? "#fdf2f4" : "#fff");
      out += `<g class="lab-node-group" data-node="${id}" role="button" tabindex="0" aria-label="Node ${id}">
        <circle cx="${pos.x}" cy="${pos.y}" r="22" fill="${fill}" stroke="${stroke}" stroke-width="${chosen ? 3 : 2}"/>
        <text x="${pos.x}" y="${pos.y - 2}" text-anchor="middle" font-size="13.5" font-weight="700" fill="${INK}">${id}</text>
        <text x="${pos.x}" y="${pos.y + 12}" text-anchor="middle" font-size="10.5" fill="${TEAL}" style="font-variant-numeric:tabular-nums">${res.dist[id]}</text>
      </g>`;
    }

    // Note: keep event delegation on #lab-svg itself (never rebind inside mouseenter!)
    svg.innerHTML = out;
  }

  function render() {
    const L = t();
    const res = currentRes();
    const used = state.appliedFixes.size;
    const passed = state.submitted && res.width <= LAB_CASE.targetWidth && state.step === 3;

    const nowText = passed
      ? L.labNowDone(used, res.width)
      : state.step === 1
      ? L.labNowStep1(state.pickedEdges.size)
      : state.step === 2
      ? L.labNowStep2
      : L.labNowStep3(used, LAB_CASE.budgetMax, res.width);

    const badge = (s) => {
      if (state.step > s || (s === 3 && passed)) return `<span class="step-badge">${L.badgeDone}</span>`;
      if (state.step === s) return `<span class="step-badge">${L.badgeCurrent}</span>`;
      return `<span class="step-badge">${L.badgeLocked}</span>`;
    };
    const cls = (s) => (state.step > s || (s === 3 && passed) ? "is-done" : state.step === s ? "is-current" : "is-locked");

    const fixOrder = ["P-R", "R-T", "Q-U", "U-T", "P-U", "V-T"];
    const fixCardsHtml = fixOrder
      .map((id) => {
        const [title, sub] = L.fixLabels[id];
        const applied = state.appliedFixes.has(id);
        const decoy = id === "P-U" || id === "V-T";
        return `<button type="button" class="fix-card${decoy ? " decoy" : ""}" data-fix="${id}" aria-pressed="${applied}">
          <span><strong>${title}</strong><small>${sub}</small></span>
          <span class="fix-tag">${applied ? "✓" : "△"}</span>
        </button>`;
      })
      .join("");

    const s1Chips = LAB_CASE.step1Expected
      .map((id) => `<span class="chip${state.pickedEdges.has(id) ? " ok" : ""}">${id.replace("-", "→")}</span>`)
      .join("");

    container.innerHTML = `
      <p class="eyebrow">${L.labEyebrow}</p>
      <h2>${L.labTitle}</h2>
      <p class="lab-intro">${L.labIntro}</p>
      <div class="lab-wrap">
        <div class="lab-stage">
          <p class="lab-now${passed ? " done" : ""}">${nowText}</p>
          <svg id="lab-svg" viewBox="0 0 680 410" role="group" aria-label="Compaction Lab Graph"></svg>
          <p class="lab-hover mono" id="lab-hover">${L.labHoverIdle}</p>
          <div class="legend">
            <span><i class="swatch crit"></i>${L.labLegend[0]}</span>
            <span><i class="swatch sec"></i>${L.labLegend[1]}</span>
            <span><i class="swatch ok"></i>${L.labLegend[2]}</span>
            <span><i class="swatch dim"></i>${L.labLegend[3]}</span>
          </div>
        </div>
        <div class="lab-side">
          <div class="lab-step ${cls(1)}">
            <div class="lab-step-head"><h3>${L.step1Title}</h3>${badge(1)}</div>
            <p style="font-size:12.5px;margin:2px 0 4px">${L.step1Desc}</p>
            <div class="chips">${s1Chips}</div>
          </div>
          <div class="lab-step ${cls(2)}">
            <div class="lab-step-head"><h3>${L.step2Title}</h3>${badge(2)}</div>
            <p style="font-size:12.5px;margin:2px 0 0">${L.step2Desc}</p>
            ${state.pickedNode ? `<div class="chips"><span class="chip ok">${state.pickedNode}</span></div>` : ""}
          </div>
          <div class="lab-step ${cls(3)}">
            <div class="lab-step-head"><h3>${L.step3Title}</h3>${badge(3)}</div>
            <p style="font-size:12.5px;margin:2px 0 6px">${L.step3Desc}</p>
            <div class="fix-cards">${fixCardsHtml}</div>
          </div>
          <div class="lab-actions">
            <button type="button" class="primary" id="lab-submit">${L.submit}</button>
            <button type="button" class="ghost" id="lab-reset">${L.reset}</button>
          </div>
          <p class="lab-msg ${state.msgKind}" role="status">${msgText()}</p>
        </div>
      </div>`;

    renderSvg();
    wireEvents();
  }

  function handleEdgeClick(id) {
    const edge = LAB_CASE.edges.find((e) => e.id === id);
    if (!edge) return;
    state.submitted = false;

    if (state.step === 1) {
      if (base.criticalEdges.has(id)) {
        if (state.pickedEdges.has(id)) {
          state.pickedEdges.delete(id);
          state.msgKey = "step1Removed"; state.msgArgs = [id.replace("-", "→"), state.pickedEdges.size]; state.msgKind = "";
        } else {
          state.pickedEdges.add(id);
          if (state.pickedEdges.size === 3) {
            state.step = 2;
            state.msgKey = "step1Done"; state.msgArgs = []; state.msgKind = "ok";
          } else {
            state.msgKey = "step1Added"; state.msgArgs = [id.replace("-", "→"), state.pickedEdges.size]; state.msgKind = "ok";
          }
        }
      } else {
        state.msgKey = "step1Wrong"; state.msgArgs = [id.replace("-", "→"), base.slacks[id]]; state.msgKind = "warn";
      }
      render();
      return;
    }

    if (state.step === 2) {
      state.msgKey = "step2Locked"; state.msgArgs = []; state.msgKind = "warn";
      render();
      return;
    }

    // Step 3: apply/remove fix
    if (!edge.tunable) {
      state.msgKey = "notTunable"; state.msgArgs = [id.replace("-", "→")]; state.msgKind = "warn";
      render();
      return;
    }
    toggleFix(id);
  }

  function toggleFix(id) {
    state.submitted = false;
    state.previewFix = null;
    if (state.appliedFixes.has(id)) {
      state.appliedFixes.delete(id);
      const r = solveLabWithFixes(state.appliedFixes);
      state.msgKey = "fixRemoved"; state.msgArgs = [id.replace("-", "→"), r.width]; state.msgKind = "";
    } else {
      if (state.appliedFixes.size >= LAB_CASE.budgetMax) {
        state.msgKey = "budgetFull"; state.msgArgs = []; state.msgKind = "err";
        render();
        return;
      }
      state.appliedFixes.add(id);
      const r = solveLabWithFixes(state.appliedFixes);
      if (id === "P-U" || id === "V-T") {
        state.msgKey = "fixDecoy"; state.msgArgs = [id.replace("-", "→"), base.slacks[id], r.width]; state.msgKind = "warn";
      } else {
        state.msgKey = "fixApplied";
        state.msgArgs = [id.replace("-", "→"), r.width, [...r.criticalEdges].join(", ")];
        state.msgKind = r.width <= LAB_CASE.targetWidth ? "ok" : "";
      }
    }
    render();
  }

  function handleNodeClick(id) {
    state.submitted = false;
    if (state.step === 1) {
      state.msgKey = "step1Locked"; state.msgArgs = []; state.msgKind = "warn";
    } else if (state.step === 2) {
      if (id === LAB_CASE.step2Expected) {
        state.pickedNode = id;
        state.step = 3;
        state.msgKey = "step2Right"; state.msgArgs = []; state.msgKind = "ok";
      } else {
        state.msgKey = "step2Wrong"; state.msgArgs = [id, base.nodeSlack[id]]; state.msgKind = "warn";
      }
    } else {
      state.msgKey = "step2Already"; state.msgArgs = []; state.msgKind = "";
    }
    render();
  }

  function wireEvents() {
    const svg = container.querySelector("#lab-svg");
    if (svg) {
      svg.onclick = (ev) => {
        const edgeEl = ev.target.closest("[data-edge]");
        if (edgeEl) { handleEdgeClick(edgeEl.getAttribute("data-edge")); return; }
        const nodeEl = ev.target.closest("[data-node]");
        if (nodeEl) { handleNodeClick(nodeEl.getAttribute("data-node")); return; }
        state.msgKey = "blank"; state.msgArgs = []; state.msgKind = "warn";
        const msg = container.querySelector(".lab-msg");
        if (msg) { msg.className = "lab-msg warn"; msg.textContent = msgText(); }
      };
      svg.onpointerover = (ev) => {
        const hoverEl = container.querySelector("#lab-hover");
        if (!hoverEl) return;
        const res = currentRes();
        const edgeEl = ev.target.closest("[data-edge]");
        if (edgeEl) {
          const id = edgeEl.getAttribute("data-edge");
          const e = res.allEdges.find((x) => x.id === id);
          if (e) {
            const s = res.slacks[id];
            hoverEl.textContent = `Slack(${e.u}→${e.v}) = ALAP(${res.alap[e.v]}) − ASAP(${res.dist[e.u]}) − w(${e.w}) = ${s}`;
          }
          return;
        }
        const nodeEl = ev.target.closest("[data-node]");
        if (nodeEl) {
          const id = nodeEl.getAttribute("data-node");
          hoverEl.textContent = `${id}: ASAP = ${res.dist[id]}, ALAP = ${res.alap[id]}, Slack = ${res.nodeSlack[id]}`;
          return;
        }
      };
      svg.onpointerleave = () => {
        const hoverEl = container.querySelector("#lab-hover");
        if (hoverEl) hoverEl.textContent = t().labHoverIdle;
      };
      svg.onkeydown = (ev) => {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        const edgeEl = ev.target.closest("[data-edge]");
        if (edgeEl) { ev.preventDefault(); handleEdgeClick(edgeEl.getAttribute("data-edge")); return; }
        const nodeEl = ev.target.closest("[data-node]");
        if (nodeEl) { ev.preventDefault(); handleNodeClick(nodeEl.getAttribute("data-node")); }
      };
    }

    container.querySelectorAll("[data-fix]").forEach((btn) => {
      const id = btn.getAttribute("data-fix");
      btn.addEventListener("click", () => {
        if (state.step < 3) {
          state.msgKey = state.step === 1 ? "step1Locked" : "step2Locked";
          state.msgArgs = []; state.msgKind = "warn";
          render();
          return;
        }
        toggleFix(id);
      });
      btn.addEventListener("mouseenter", () => {
        if (state.step < 3 || state.appliedFixes.has(id)) return;
        state.previewFix = id;
        renderSvg();
      });
      btn.addEventListener("mouseleave", () => {
        if (!state.previewFix) return;
        state.previewFix = null;
        renderSvg();
      });
    });

    // Submit button is NEVER disabled — always gives concrete feedback!
    container.querySelector("#lab-submit")?.addEventListener("click", () => {
      if (state.step === 1) {
        state.msgKey = "submitNeed1"; state.msgArgs = [state.pickedEdges.size]; state.msgKind = "warn";
      } else if (state.step === 2) {
        state.msgKey = "submitNeed2"; state.msgArgs = []; state.msgKind = "warn";
      } else {
        const r = solveLabWithFixes(state.appliedFixes);
        if (r.width <= LAB_CASE.targetWidth) {
          state.submitted = true;
          state.msgKey = "submitPass"; state.msgArgs = [state.appliedFixes.size, r.width]; state.msgKind = "ok";
        } else {
          state.submitted = false;
          state.msgKey = "submitNeedWidth"; state.msgArgs = [r.width, state.appliedFixes.size]; state.msgKind = "err";
        }
      }
      render();
    });

    container.querySelector("#lab-reset")?.addEventListener("click", () => {
      state.step = 1;
      state.pickedEdges.clear();
      state.pickedNode = null;
      state.appliedFixes.clear();
      state.previewFix = null;
      state.submitted = false;
      state.msgKey = "init"; state.msgArgs = []; state.msgKind = "";
      render();
    });
  }

  render();
  return {
    setLang(lang) {
      state.lang = lang === "en" ? "en" : "zh";
      render();
    },
  };
}
