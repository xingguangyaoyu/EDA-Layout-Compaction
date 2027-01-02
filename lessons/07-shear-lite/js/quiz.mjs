export const QUIZ = [
  {
    q: { zh: "1. 开区间剪切窗口 [x_lo, x_hi] 移动对象 o 的充要条件是？", en: "1. When does open-interval shear [x_lo, x_hi] move object o?" },
    opts: [
      { zh: "o.x0 >= x_lo 且 o.x1 <= x_hi", en: "o.x0 >= x_lo and o.x1 <= x_hi" },
      { zh: "o.x1 > x_lo 且 o.x0 < x_hi", en: "o.x1 > x_lo and o.x0 < x_hi" },
      { zh: "o.x1 >= x_lo 且 o.x0 <= x_hi", en: "o.x1 >= x_lo and o.x0 <= x_hi" },
    ],
    ans: 1,
    why: { zh: "只有与开区间 (x_lo, x_hi) 存在正长度交集才移动；端点相切严格跳过。", en: "Positive horizontal overlap moves the object; touching edges are skipped." },
    reviewScene: "open_rule", reviewCue: "showBand",
  },
  {
    q: { zh: "2. 在 A[0,4]、B[8,12]、C[16,20]、W[4,16] 上执行 [12, 16], Δy=+1，哪些对象移动？", en: "2. On A[0,4], B[8,12], C[16,20], W[4,16], which objects move under [12,16], Δy=+1?" },
    opts: [
      { zh: "B, C, W 全部移动", en: "B, C, and W" },
      { zh: "只有 W 移动", en: "Only W" },
      { zh: "所有对象都不移动", en: "None" },
    ],
    ans: 1,
    why: { zh: "B.x1=12 与 C.x0=16 均仅相切，严格跳过；只有 W 与 (12,16) 正交叠。", en: "B ends at 12 and C starts at 16 (skipped); only W overlaps (12,16)." },
    reviewScene: "endpoint_skip", reviewCue: "testEdge",
  },
  {
    q: { zh: "3. 为何窄局部窗口有时会意外抬高顶部导线 W？", en: "3. Why can a narrow local window unexpectedly lift top wire W?" },
    opts: [
      { zh: "导线写死在顶层", en: "Wires are pinned globally" },
      { zh: "判定只看 X 投影，长导线横跨窗口就被整体刚性平移", en: "Pure X-interval overlap moves spanning wires rigidly" },
      { zh: "d_min 强制推高导线", en: "d_min lifts wires" },
    ],
    ans: 1,
    why: { zh: "纯 X 投影判定会整条拽走横跨窗口的长导线，引发顶轨越界风险。", en: "Spanning wires overlap the window in X and get shifted as rigid bars." },
    reviewScene: "wire_surprise", reviewCue: "badDrag",
  },
  {
    q: { zh: "4. 在实验版图 P[1,5], Q[6,10], R[7,11], U[14,19], M[2,9] 中，哪个窗口能单独抬升 R？", en: "4. In lab P[1,5], Q[6,10], R[7,11], U[14,19], M[2,9], which window moves ONLY R?" },
    opts: [
      { zh: "[8, 12]", en: "[8, 12]" },
      { zh: "[10, 12]", en: "[10, 12]" },
      { zh: "[6, 13]", en: "[6, 13]" },
    ],
    ans: 1,
    why: { zh: "[10, 12] 越过 M(9) 与 Q(10)，又停在 U(14) 之前，仅相交 R。", en: "[10, 12] clears M(9) and Q(10) and stops before U(14)." },
    reviewScene: "lab_handoff", reviewCue: "labPreview",
  },
  {
    q: { zh: "5. R 抬升至 y=[6,8] 后与 P(y=[1,4]) 两轴都分离，P-R 的轴向间距余量应记为？", en: "5. When R rises to y=[6,8] and separates from P(y=[1,4]) on both axes, P-R's axial margin is?" },
    opts: [
      { zh: "0", en: "0" },
      { zh: "N/A（无激活轴向约束）", en: "N/A (no active axial rule)" },
      { zh: "负数", en: "Negative" },
    ],
    ans: 1,
    why: { zh: "dx>0 且 dy>0 时没有激活的轴向规则，应诚实记为 N/A（null）。", en: "When both dx>0 and dy>0, report N/A (null) honestly." },
    reviewScene: "why_shear", reviewCue: "showConcept",
  },
];

export function mountQuiz(root, getLang, onReview) {
  if (!root) return { refresh() {} };
  const LETTERS = "ABCDEFGH";
  function render() {
    const lang = getLang(), en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) =>
      `<article class="quiz-item" data-i="${idx}"><p class="quiz-q">${item.q[lang]}</p>` +
      `<div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}"><span class="q-let">${LETTERS[j]}</span><span>${o[lang]}</span></button>`).join("")}</div>` +
      `<p class="quiz-fb" hidden></p></article>`
    ).join("");
    root.querySelectorAll(".quiz-item").forEach((art) => {
      const item = QUIZ[Number(art.dataset.i)], fb = art.querySelector(".quiz-fb");
      art.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
        const j = Number(btn.dataset.j), ok = j === item.ans;
        art.querySelectorAll("button").forEach((b, k) => b.className = k === item.ans ? "is-ok" : (k === j ? "is-bad" : ""));
        fb.hidden = false; fb.className = "quiz-fb " + (ok ? "ok" : "bad");
        fb.innerHTML = `${ok ? "✓ " : "✗ "}${item.why[lang]} <a href="#watch" class="quiz-rev">${en ? "Review ↗" : "回看讲解 ↗"}</a>`;
        fb.querySelector(".quiz-rev")?.addEventListener("click", (e) => { e.preventDefault(); onReview?.(item.reviewScene, item.reviewCue); });
      }));
    });
  }
  render();
  return { refresh: render };
}
