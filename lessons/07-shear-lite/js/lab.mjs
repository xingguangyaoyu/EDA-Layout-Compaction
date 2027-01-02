// Interactive Transfer Lab for Lesson 07 (Shear / Channel Lite): P, Q, R, U + Wire M.
import { LAB, evaluateLab } from "./model.mjs?v=11";
import { PAL, siliconDefs, drawSiliconCell } from "../../../js/silicon-kit.mjs";

const MISSIONS = [
  { id: "ECO-01", init: { xLo: 8, xHi: 12, dy: 0, reqGap: 2 }, title: { zh: "ECO-01 · 局部抬升 R (≥2)", en: "ECO-01 · Lift R (≥2)" }, goal: { zh: "在不移动 P、U 且不拖升导线 M 的前提下，使 Q-R 纵向净距 ≥ 2。", en: "Keep P, U fixed and wire M ≤ 8 while achieving Q-R vertical gap ≥ 2." } },
  { id: "ECO-02", init: { xLo: 10, xHi: 12, dy: 1, reqGap: 3 }, title: { zh: "ECO-02 · 余量加码 (≥3)", en: "ECO-02 · Headroom (≥3)" }, goal: { zh: "将 Q-R 净距扩至 ≥ 3，保持芯片界内且 P-R 脱开为对角 N/A。", en: "Reach Q-R gap ≥ 3 inside the chip with P-R decoupled diagonally (N/A)." } },
  { id: "ECO-03", init: { xLo: 10, xHi: 12, dy: -1, reqGap: 2 }, title: { zh: "ECO-03 · 碰撞恢复", en: "ECO-03 · Trap recovery" }, goal: { zh: "预置 [10,12], Δy=-1 令 R 撞上 Q；请修复为合法状态且 Q-R ≥ 2。", en: "Preset [10,12], Δy=-1 collides R onto Q. Recover to legal Q-R ≥ 2." } },
];

export function mountLab(root, getLang) {
  if (!root) return { refresh() {} };
  let mi = 0, st = { ...MISSIONS[0].init };
  const cleared = new Set();
  const svg = root.querySelector("#lab-svg");
  const rLo = root.querySelector("#rng-xlo"), rHi = root.querySelector("#rng-xhi"), rDy = root.querySelector("#rng-dy");
  const vLo = root.querySelector("#val-xlo"), vHi = root.querySelector("#val-xhi"), vDy = root.querySelector("#val-dy");
  const bar = root.querySelector("#lab-missions"), goalEl = root.querySelector("#lab-mission-goal");
  const metrics = root.querySelector("#lab-metrics"), formula = root.querySelector("#lab-formula");
  const deck = root.querySelector("#lab-rule-deck"), fb = root.querySelector("#lab-feedback");
  const pyEl = root.querySelector("#lab-py"), jsonEl = root.querySelector("#lab-json");

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function sx(x) { return 48 + (x / 22) * 604; }
  function sy(y) { return 300 - (y / 10) * 268; }

  function renderMissions() {
    const lang = getLang();
    if (!bar) return;
    bar.innerHTML = MISSIONS.map((m, i) => `<button type="button" role="tab" class="mission-tab${i === mi ? " is-active" : ""}${cleared.has(i) ? " is-done" : ""}" data-mi="${i}">${cleared.has(i) ? "✓ " : ""}${esc(m.title[lang])}</button>`).join("");
    bar.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      mi = Number(b.dataset.mi); st = { ...MISSIONS[mi].init };
      if (fb) { fb.textContent = lang === "en" ? "Ticket reset to preset." : "已重置为当前工单初始状态。"; fb.className = "lab-feedback"; }
      syncInputs(); render();
    }));
    if (goalEl) goalEl.textContent = MISSIONS[mi].goal[lang];
  }
  function syncInputs() {
    if (rLo) rLo.value = st.xLo; if (rHi) rHi.value = st.xHi; if (rDy) rDy.value = st.dy;
    if (vLo) vLo.textContent = st.xLo; if (vHi) vHi.textContent = st.xHi; if (vDy) vDy.textContent = st.dy > 0 ? `+${st.dy}` : `${st.dy}`;
  }
  function render() {
    const lang = getLang(), en = lang === "en";
    const ev = evaluateLab(LAB, st.xLo, st.xHi, st.dy, st.reqGap);
    const badBand = st.xLo >= st.xHi;

    if (svg) {
      const pfx = "l7-";
      let s = siliconDefs(pfx);
      s += `<rect width="680" height="332" fill="url(#${pfx}wafer-bg)"/>`;
      s += `<rect x="48" y="32" width="604" height="268" fill="#FAFBFD" stroke="rgba(15,23,42,0.12)" rx="4"/>`;
      for (let x = 0; x <= 22; x += 2) {
        s += `<line x1="${sx(x)}" y1="32" x2="${sx(x)}" y2="300" stroke="${PAL.GRID_SOFT}"/>`;
        s += `<text x="${sx(x)}" y="317" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${x}</text>`;
      }
      for (let y = 0; y <= 10; y += 2) {
        s += `<line x1="48" y1="${sy(y)}" x2="652" y2="${sy(y)}" stroke="${PAL.GRID_SOFT}"/>`;
        s += `<text x="40" y="${sy(y) + 3}" text-anchor="end" font-family="${PAL.MONO}" font-size="9.5" fill="${PAL.MUTED}">${y}</text>`;
      }
      const ry = sy(9);
      s += `<line x1="48" y1="${ry}" x2="652" y2="${ry}" stroke="${PAL.CRIMSON}" stroke-width="1.4" stroke-dasharray="5 3"/>`;
      s += `<text x="646" y="${ry - 5}" text-anchor="end" font-family="${PAL.MONO}" font-size="9" font-weight="700" fill="${PAL.CRIMSON}">TOP RAIL y=9</text>`;
      if (!badBand) {
        const bx0 = sx(st.xLo), bx1 = sx(st.xHi);
        s += `<rect x="${bx0}" y="32" width="${bx1 - bx0}" height="268" fill="${ev.ok ? "rgba(22,94,80,0.10)" : "rgba(30,80,134,0.09)"}"/>`;
        s += `<line x1="${bx0}" y1="32" x2="${bx0}" y2="300" stroke="${ev.ok ? PAL.TEAL : PAL.COBALT}" stroke-width="1.8" stroke-dasharray="5 3"/>`;
        s += `<line x1="${bx1}" y1="32" x2="${bx1}" y2="300" stroke="${ev.ok ? PAL.TEAL : PAL.COBALT}" stroke-width="1.8" stroke-dasharray="5 3"/>`;
      }
      const objs = ev.layout?.objects || LAB.objects;
      for (const o of objs) {
        const moved = ev.moved.includes(o.id);
        if (o.kind === "wire") {
          const y = sy(o.y0);
          const col = !ev.wire_ok ? PAL.CRIMSON : moved ? PAL.AMBER : PAL.INK;
          s += `<line x1="${sx(o.x0)}" y1="${y}" x2="${sx(o.x1)}" y2="${y}" stroke="${col}" stroke-width="5.5" stroke-linecap="square"/>`;
          s += `<text x="${sx((o.x0 + o.x1) / 2)}" y="${y - 8}" text-anchor="middle" font-family="${PAL.MONO}" font-size="9.5" font-weight="700" fill="${col}">M [${o.x0},${o.x1}] y=${o.y0}</text>`;
        } else {
          const bad = (!ev.legal && (o.id === "Q" || o.id === "R")) || ev.p_u_moved.includes(o.id);
          const x = sx(o.x0), y = sy(o.y1), w = sx(o.x1) - x, h = sy(o.y0) - y;
          s += drawSiliconCell({
            pfx, id: o.id, x, y, w, h,
            viol: bad, active: moved && !bad, badgeSize: 18,
            coord: `y=[${o.y0},${o.y1}]`,
          });
        }
      }
      svg.innerHTML = s;
    }
    if (metrics) {
      metrics.innerHTML =
        `<div class="kpi ${ev.moved.length ? "" : "bad"}"><b>[${ev.moved.join(",") || "∅"}]</b><span>moved</span></div>` +
        `<div class="kpi ${ev.qr_ok ? "ok" : "bad"}"><b>${ev.qr_dy} / ≥${st.reqGap}</b><span>Q-R Δy</span></div>` +
        `<div class="kpi ${ev.wire_ok ? "ok" : "bad"}"><b>${ev.wire_y ?? "—"}</b><span>${en ? "wire M.y" : "导线 M.y"}</span></div>` +
        `<div class="kpi ${ev.legal && ev.in_chip ? "ok" : "bad"}"><b>${ev.legal && ev.in_chip ? "OK" : "FAIL"}</b><span>DRC</span></div>`;
    }
    if (formula) {
      formula.textContent = badBand
        ? (en ? "Invalid window: x_lo must be strictly less than x_hi." : "非法窗口：x_lo 必须严格小于 x_hi。")
        : `skip iff (x1 ≤ ${st.xLo} || x0 ≥ ${st.xHi})  ⇒  moved = [${ev.moved.join(", ") || "none"}]`;
    }
    if (deck) {
      const pr = ev.margins.find((m) => m.pair === "P-R");
      const items = [
        [ev.p_u_moved.length === 0, en ? "Keep P, U fixed" : "保持 P、U 不动", ev.p_u_moved.length ? `moved ${ev.p_u_moved.join(",")}` : "OK"],
        [ev.wire_ok, en ? "Wire M ≤ 8" : "导线 M ≤ 8", `y=${ev.wire_y}`],
        [ev.legal && ev.in_chip, en ? "All cells legal & in chip" : "无重叠且在芯片界内", ev.legal && ev.in_chip ? "OK" : "FAIL"],
        [ev.qr_ok && st.dy !== 0, en ? `Q-R gap ≥ ${st.reqGap}` : `Q-R 净距 ≥ ${st.reqGap}`, `Δy=${ev.qr_dy}`],
        [true, "P-R axis margin", pr ? (pr.margin === null ? "N/A (diag)" : `${pr.margin} (${pr.axis})`) : "—"],
      ];
      deck.innerHTML = items.map(([ok, k, v]) => `<div class="rule-row ${ok ? "is-ok" : "is-bad"}"><span>${ok ? "✓" : "✗"} ${esc(k)}</span><span class="mono">${esc(v)}</span></div>`).join("");
    }
    if (pyEl) pyEl.textContent = `def shear_channel_lite(layout, x_lo=${st.xLo}, x_hi=${st.xHi}, dy=${st.dy}):\n    moved = []\n    for o in layout["objects"]:\n        if o["x1"] <= x_lo or o["x0"] >= x_hi:\n            continue\n        o["y0"] += dy; o["y1"] += dy\n        moved.append(o["id"])\n    return moved  # -> ${JSON.stringify(ev.moved)}`;
    if (jsonEl) jsonEl.textContent = JSON.stringify({ band: [st.xLo, st.xHi], dy: st.dy, moved: ev.moved, qr_dy: ev.qr_dy, wire_y: ev.wire_y, legal: ev.legal, ok: ev.ok }, null, 2);
  }

  rLo?.addEventListener("input", () => { st.xLo = Number(rLo.value); syncInputs(); render(); });
  rHi?.addEventListener("input", () => { st.xHi = Number(rHi.value); syncInputs(); render(); });
  rDy?.addEventListener("input", () => { st.dy = Number(rDy.value); syncInputs(); render(); });
  root.querySelector("#lab-reset")?.addEventListener("click", () => {
    const en = getLang() === "en"; st = { ...MISSIONS[mi].init }; syncInputs(); render();
    if (fb) { fb.textContent = en ? "Reset to ticket initial preset." : "已恢复本工单初始预置。"; fb.className = "lab-feedback"; }
  });
  root.querySelector("#lab-verify")?.addEventListener("click", () => {
    const en = getLang() === "en";
    const ev = evaluateLab(LAB, st.xLo, st.xHi, st.dy, st.reqGap);
    if (!fb) return;
    if (st.xLo >= st.xHi || st.dy === 0) {
      fb.textContent = en ? "Untouched: pick a valid open band (x_lo < x_hi) and non-zero Δy." : "未生效：请先设置 x_lo < x_hi 且 Δy ≠ 0。";
      fb.className = "lab-feedback warn";
    } else if (ev.p_u_moved.length || !ev.wire_ok || !ev.legal || !ev.in_chip) {
      const why = ev.p_u_moved.length ? `moved ${ev.p_u_moved.join(",")}` : !ev.wire_ok ? `wire M dragged to y=${ev.wire_y}` : !ev.in_chip ? "out of chip" : "Q-R collision/overlap";
      fb.textContent = en ? `Violation: ${why}.` : `违例：${why}。`;
      fb.className = "lab-feedback bad";
    } else if (!ev.qr_ok) {
      fb.textContent = en ? `Legal, but Q-R gap ${ev.qr_dy} < ${st.reqGap}.` : `当前合法，但 Q-R 净距 ${ev.qr_dy} 未达目标 ${st.reqGap}。`;
      fb.className = "lab-feedback warn";
    } else {
      cleared.add(mi);
      fb.textContent = en ? `✓ PASS (${MISSIONS[mi].id}): isolated [${ev.moved.join(",")}], Q-R=${ev.qr_dy}, wire M safe at y=${ev.wire_y}.` : `✓ 通过（${MISSIONS[mi].id}）：仅移动 [${ev.moved.join(",")}]，Q-R=${ev.qr_dy}，导线 M 保持在 y=${ev.wire_y}。`;
      fb.className = "lab-feedback ok";
      renderMissions();
    }
  });
  renderMissions(); syncInputs(); render();
  return { refresh() { renderMissions(); render(); } };
}
