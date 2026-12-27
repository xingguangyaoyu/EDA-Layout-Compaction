// Direct-manipulation Channel Shear transfer lab with signed-margin overlays
import { shearChannelLite, evaluateLab } from "./model.mjs";
import { UI } from "./i18n.mjs";

export const LAB_CASE = {
  id: "shear-lab",
  name: "channel_relief_4cell",
  chip: { x0: 0, y0: 0, x1: 22, y1: 10 },
  min_gap: 1,
  objects: [
    { id: "P", x0: 1, y0: 1, x1: 5, y1: 4, kind: "cell" },
    { id: "Q", x0: 6, y0: 1, x1: 10, y1: 3, kind: "cell" },
    { id: "R", x0: 7, y0: 4, x1: 11, y1: 6, kind: "cell" },
    { id: "U", x0: 14, y0: 3, x1: 19, y1: 6, kind: "cell" },
    { id: "M", x0: 2, y0: 8, x1: 9, y1: 8, kind: "wire", layer: "M1" },
  ],
  goal: { targetPair: ["Q", "R"], minTargetGap: 2, keepFixed: ["P", "U"], wireMaxY: 8 },
};

const REF_PYTHON = `def shear_channel_lite(layout, x_lo, x_hi, delta_y):
    data = clone(layout)
    moved = []
    for o in data["objects"]:
        if int(o["x1"]) <= x_lo or int(o["x0"]) >= x_hi:
            continue  # strict open interval (x_lo, x_hi)
        o["y0"] += delta_y
        o["y1"] += delta_y
        moved.append(o["id"])
    return {"layout": data, "moved": moved}`;

const INK = "#172b29", MUTED = "#60736d", TEAL = "#2d685f", TEAL_SOFT = "#e6eee3";
const AMBER = "#b45309", AMBER_SOFT = "#fff4e5", CRIMSON = "#9f1239", CRIMSON_SOFT = "#fdecef";

export function mountLab(root, getLang) {
  let state = { xLo: 6, xHi: 12, dy: 0, submitted: false };

  function t() { return UI[getLang()] || UI.zh; }

  function render() {
    const lang = getLang();
    const isEn = lang === "en";
    const s = t();
    const xLo = Math.min(state.xLo, state.xHi);
    const xHi = Math.max(state.xLo, state.xHi);
    const ev = state.dy === 0
      ? { ok: false, moved: shearChannelLite(LAB_CASE, xLo, xHi, 0).moved, qrDy: 1, qrDx: 0, wireOk: true, inChip: true, legal: true, qrOk: false, puMoved: [], margins: evaluateLab(LAB_CASE, xLo, xHi, 0).margins, layout: LAB_CASE }
      : evaluateLab(LAB_CASE, xLo, xHi, state.dy);

    const svg = root.querySelector("#lab-svg");
    const padL = 46, padT = 30, padR = 24, padB = 34, W = 680, H = 320;
    const maxX = 22, minY = -1, maxY = 10;
    const sx = (x) => padL + (x / maxX) * (W - padL - padR);
    const sy = (y) => H - padB - ((y - minY) / (maxY - minY)) * (H - padT - padB);

    let out = `<rect x="0" y="0" width="${W}" height="${H}" fill="#fcfcf8"/>`;
    out += `<rect x="${padL}" y="${sy(10)}" width="${sx(22) - padL}" height="${sy(0) - sy(10)}" fill="#f8faf5" stroke="#cdd6cb"/>`;
    for (let x = 0; x <= maxX; x += 2) {
      out += `<line x1="${sx(x)}" y1="${sy(0)}" x2="${sx(x)}" y2="${sy(10)}" stroke="#e4e9e0"/>`;
      out += `<text x="${sx(x)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="${MUTED}">${x}</text>`;
    }
    for (let y = 0; y <= 10; y += 1) {
      out += `<line x1="${padL}" y1="${sy(y)}" x2="${sx(22)}" y2="${sy(y)}" stroke="${y === 0 ? "#9bb0a7" : "#ecefe9"}"/>`;
      out += `<text x="${padL - 8}" y="${sy(y) + 4}" text-anchor="end" font-size="11" fill="${MUTED}">${y}</text>`;
    }
    // Forbidden top rail y >= 9
    out += `<rect x="${padL}" y="${sy(10)}" width="${sx(22) - padL}" height="${sy(9) - sy(10)}" fill="rgba(159,18,57,0.08)"/>`;
    out += `<line x1="${padL}" y1="${sy(9)}" x2="${sx(22)}" y2="${sy(9)}" stroke="${CRIMSON}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    out += `<text x="${sx(21.6)}" y="${sy(9.45)}" text-anchor="end" font-size="10.5" font-weight="700" fill="${CRIMSON}">${isEn ? "Forbidden top rail (M ≤ 8)" : "禁区顶轨（M ≤ 8）"}</text>`;

    // Band highlight
    const bx = sx(xLo), bw = Math.max(2, sx(xHi) - bx);
    out += `<rect x="${bx}" y="${sy(10)}" width="${bw}" height="${sy(minY) - sy(10)}" fill="rgba(180,83,9,0.10)"/>`;
    out += `<line x1="${bx}" y1="${sy(10)}" x2="${bx}" y2="${sy(minY)}" stroke="${AMBER}" stroke-width="2" stroke-dasharray="5 4"/>`;
    out += `<line x1="${bx + bw}" y1="${sy(10)}" x2="${bx + bw}" y2="${sy(minY)}" stroke="${AMBER}" stroke-width="2" stroke-dasharray="5 4"/>`;

    // Original ghost outlines for moved items
    const movedSet = new Set(ev.moved);
    for (const o of LAB_CASE.objects) {
      if (!movedSet.has(o.id) || state.dy === 0) continue;
      if (o.kind === "wire") {
        out += `<line x1="${sx(o.x0)}" y1="${sy(o.y0)}" x2="${sx(o.x1)}" y2="${sy(o.y0)}" stroke="${MUTED}" stroke-dasharray="4 3" stroke-width="2" opacity="0.5"/>`;
      } else {
        out += `<rect x="${sx(o.x0)}" y="${sy(o.y1)}" width="${sx(o.x1) - sx(o.x0)}" height="${sy(o.y0) - sy(o.y1)}" rx="4" fill="none" stroke="${MUTED}" stroke-dasharray="4 3" opacity="0.5"/>`;
      }
    }

    // Live objects after preview shift
    for (const o of ev.layout.objects) {
      const hit = movedSet.has(o.id);
      const isBad = (o.id === "M" && !ev.wireOk) || ((o.id === "P" || o.id === "U") && hit && state.dy !== 0) || (o.y0 < 0 || o.y1 > 10);
      const stroke = isBad ? CRIMSON : hit ? AMBER : TEAL;
      const fill = isBad ? CRIMSON_SOFT : hit ? AMBER_SOFT : TEAL_SOFT;
      if (o.kind === "wire") {
        out += `<line x1="${sx(o.x0)}" y1="${sy(o.y0)}" x2="${sx(o.x1)}" y2="${sy(o.y0)}" stroke="${stroke}" stroke-width="4.5" stroke-linecap="round"/>`;
        out += `<circle cx="${sx(o.x0)}" cy="${sy(o.y0)}" r="4" fill="${stroke}"/><circle cx="${sx(o.x1)}" cy="${sy(o.y0)}" r="4" fill="${stroke}"/>`;
        out += `<text x="${(sx(o.x0) + sx(o.x1)) / 2}" y="${sy(o.y0) - 9}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${stroke}">M (${o.x0}..${o.x1}, y=${o.y0})</text>`;
      } else {
        const rx = sx(o.x0), ry = sy(o.y1), rw = sx(o.x1) - rx, rh = sy(o.y0) - ry;
        out += `<g class="lab-cell" data-id="${o.id}" style="cursor:pointer">`;
        out += `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${hit ? 2.4 : 1.9}"/>`;
        out += `<text x="${rx + rw / 2}" y="${ry + rh / 2 + 2}" text-anchor="middle" font-size="14.5" font-weight="750" fill="${INK}">${o.id}</text>`;
        out += `<text x="${rx + rw / 2}" y="${ry + rh / 2 + 16}" text-anchor="middle" font-size="10" fill="${MUTED}">${o.x0}..${o.x1}</text>`;
        out += `</g>`;
      }
    }

    // Signed Q-R gap badge
    const byId = Object.fromEntries(ev.layout.objects.map((o) => [o.id, o]));
    const gx = sx(8.5);
    const gy = (sy(byId.Q.y1) + sy(byId.R.y0)) / 2;
    const gapColor = ev.qrOk ? TEAL : CRIMSON;
    out += `<rect x="${gx - 38}" y="${gy - 11}" width="76" height="22" rx="4" fill="${ev.qrOk ? TEAL_SOFT : CRIMSON_SOFT}" stroke="${gapColor}" stroke-width="1.2"/>`;
    out += `<text x="${gx}" y="${gy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${gapColor}">Q–R: ${ev.qrDy}</text>`;

    svg.innerHTML = out;

    // Labels & readouts
    root.querySelector("#lbl-lab-xlo").textContent = `${s.labXLo}: ${xLo}`;
    root.querySelector("#lbl-lab-xhi").textContent = `${s.labXHi}: ${xHi}`;
    root.querySelector("#lbl-lab-dy").textContent = `${s.labDy}: ${state.dy > 0 ? "+" : ""}${state.dy}`;
    root.querySelector("#lab-submit").textContent = s.labSubmit;
    root.querySelector("#lab-reset").textContent = s.labReset;
    root.querySelector("#lab-code-sum").textContent = s.labCodeTitle;

    root.querySelector("#lab-metrics").innerHTML = `
      <div class="lab-stat"><span>${s.statusMoved}</span><strong>${ev.moved.length ? ev.moved.join(", ") : "—"}</strong></div>
      <div class="lab-stat ${ev.qrOk ? "ok" : "warn"}"><span>${s.statusGap}</span><strong>${ev.qrDy} / ≥2</strong></div>
      <div class="lab-stat ${ev.wireOk ? "ok" : "bad"}"><span>${s.statusWire}</span><strong>${byId.M.y0} / ≤8</strong></div>
      <div class="lab-stat ${ev.legal && ev.inChip ? "ok" : "bad"}"><span>${s.statusLegal}</span><strong>${ev.legal && ev.inChip ? (isEn ? "PASS" : "合法") : (isEn ? "FAIL" : "冲突")}</strong></div>`;

    root.querySelector("#lab-json").textContent = JSON.stringify({
      call: `shear_channel_lite(lab_case, ${xLo}, ${xHi}, ${state.dy})`,
      moved: ev.moved,
      margins: ev.margins,
    }, null, 2);
    root.querySelector("#lab-py").textContent = REF_PYTHON;
  }

  function feedback(msg, kind = "") {
    const el = root.querySelector("#lab-feedback");
    el.textContent = msg;
    el.className = "lab-feedback " + kind;
  }

  function check() {
    const isEn = getLang() === "en";
    const xLo = Math.min(state.xLo, state.xHi);
    const xHi = Math.max(state.xLo, state.xHi);
    if (xLo >= xHi || state.dy === 0) {
      feedback(t().labHintEmpty, "warn");
      return;
    }
    const ev = evaluateLab(LAB_CASE, xLo, xHi, state.dy);
    if (ev.ok) {
      const tip = ev.moved.includes("M")
        ? (isEn ? `Pass! Smart move: shifting [${xLo}, ${xHi}] down by ${state.dy} moves Q and M together while keeping M safely below y=8 and Q–R gap = ${ev.qrDy}.`
                : `验收通过！很巧的解法：窗口 [${xLo}, ${xHi}] 下移 ${state.dy}，同时移走 Q 和 M，M 仍低于顶轨且 Q–R 间距达 ${ev.qrDy}。`)
        : (isEn ? `Pass! Clean surgical shear: [${xLo}, ${xHi}] with Δy=${state.dy >= 0 ? "+" : ""}${state.dy} moves ONLY ${ev.moved.join(", ")}, opens Q–R gap to ${ev.qrDy}, and keeps P, U, and M untouched.`
                : `验收通过！精准局部剪切：窗口 [${xLo}, ${xHi}]、Δy=${state.dy >= 0 ? "+" : ""}${state.dy} 只移动了 ${ev.moved.join(", ")}，Q–R 间距拉大到 ${ev.qrDy}，P、U 和导线 M 全都完好。`);
      feedback(tip, "ok");
    } else if (!ev.wireOk) {
      feedback(isEn ? `Wire M was dragged up to y=${ev.layout.objects.find((o) => o.id === "M").y0}, hitting the forbidden top rail! M spans [2, 9] — move x_lo past 9 or shift downward.`
                    : `导线 M 被拖到了第 ${ev.layout.objects.find((o) => o.id === "M").y0} 行，撞上禁区顶轨！M 横跨 [2, 9]，试试把 x_lo 拉过 9 或改用向下偏移。`, "bad");
    } else if (ev.puMoved.length) {
      feedback(isEn ? `Window [${xLo}, ${xHi}] accidentally moved fixed cell(s): ${ev.puMoved.join(", ")}. Narrow the band to exclude P (1..5) and U (14..19).`
                    : `窗口 [${xLo}, ${xHi}] 误移了固定单元：${ev.puMoved.join(", ")}。请收窄窗口，避开 P (1..5) 与 U (14..19)。`, "bad");
    } else if (!ev.inChip) {
      feedback(isEn ? `An object left the chip bounds [0..22, 0..10]. Reduce |delta_y|.`
                    : `有对象移出了芯片边界 [0..22, 0..10]，请减小 |Δy|。`, "bad");
    } else if (!ev.legal) {
      const bad = ev.margins.filter((m) => !m.ok).map((m) => m.pair).join(", ");
      feedback(isEn ? `Spacing conflict created on pair(s): ${bad}. Re-check direction and delta_y.`
                    : `引发了新的间距违例：${bad}。请检查平移方向和 Δy 大小。`, "bad");
    } else {
      feedback(isEn ? `Almost there, but Q–R gap is still ${ev.qrDy} (< 2). Pick a band hitting only R or only Q.`
                    : `还差一步：当前 Q–R 间距只有 ${ev.qrDy}（需要 ≥ 2）。请选择能拉开两者距离的窗口与方向。`, "warn");
    }
  }

  root.querySelector("#rng-xlo").addEventListener("input", (e) => { state.xLo = Number(e.target.value); render(); });
  root.querySelector("#rng-xhi").addEventListener("input", (e) => { state.xHi = Number(e.target.value); render(); });
  root.querySelector("#rng-dy").addEventListener("input", (e) => { state.dy = Number(e.target.value); render(); });
  root.querySelector("#lab-submit").addEventListener("click", check);
  root.querySelector("#lab-reset").addEventListener("click", () => {
    state = { xLo: 6, xHi: 12, dy: 0 };
    root.querySelector("#rng-xlo").value = 6;
    root.querySelector("#rng-xhi").value = 12;
    root.querySelector("#rng-dy").value = 0;
    feedback("", "");
    render();
  });
  root.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [lo, hi, dy] = btn.dataset.preset.split(",").map(Number);
      state = { xLo: lo, xHi: hi, dy };
      root.querySelector("#rng-xlo").value = lo;
      root.querySelector("#rng-xhi").value = hi;
      root.querySelector("#rng-dy").value = dy;
      render();
      check();
    });
  });

  // Clicking empty area or a cell gives clear feedback
  root.querySelector("#lab-svg").addEventListener("click", (e) => {
    const cell = e.target.closest(".lab-cell");
    const isEn = getLang() === "en";
    if (!cell) {
      feedback(isEn ? "Use the band sliders (or click a cell to inspect its X span) and press Submit check."
                    : "请用滑块调整窗口 [x_lo, x_hi] 与 Δy，或点击单元查看它的横轴范围，再点「提交验收」。", "");
      return;
    }
    const id = cell.dataset.id;
    const o = LAB_CASE.objects.find((x) => x.id === id);
    feedback(isEn ? `Cell ${id} spans X = [${o.x0}, ${o.x1}], Y = [${o.y0}, ${o.y1}].`
                  : `单元 ${id} 的范围是 X = [${o.x0}, ${o.x1}]，Y = [${o.y0}, ${o.y1}]。`, "");
  });

  return { render };
}
