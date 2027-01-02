export const QUIZ = [
  {
    q: { zh: "1. 为何 X→Y 压紧单元到 y=0 后，含导线面积反而从 84 涨到 98？", en: "1. Why did Y compaction inflate wire-inclusive area from 84 to 98?" },
    opts: [
      { zh: "Y 压紧加宽了单元", en: "Widened cells" },
      { zh: "单元下移至 y=0，但导线 W 滞留 y=7 拉高了总高度", en: "Cells dropped to y=0 while W stayed at y=7" },
      { zh: "出现了正权环", en: "Positive cycle" },
    ],
    ans: 1,
    why: { zh: "总高度从 6 变成 7，14×7=98。", en: "Height grew 6 → 7, giving 14×7=98." },
    reviewScene: "surprise_84_98", reviewCue: "showShock",
  },
  {
    q: { zh: "2. 只压 X 不修齐导线 W 右端悬空时，含线面积卡在多少？", en: "2. After X pass without trimming wire W, wire-inclusive area stays at?" },
    opts: [
      { zh: "70", en: "70" },
      { zh: "84", en: "84" },
      { zh: "96", en: "96" },
    ],
    ans: 2,
    why: { zh: "W 右端停在 x=16，含线面积 16×6=96。", en: "Overhang to x=16 gives 16×6=96." },
    reviewScene: "five_plans", reviewCue: "showTable",
  },
  {
    q: { zh: "3. 为何签核不能只看纯单元面积 cell_area？", en: "3. Why can signoff never trust cell_area alone?" },
    opts: [
      { zh: "计算太慢", en: "Too slow" },
      { zh: "方案 2–5 的 cell_area 全是 70，掩盖了导线面积与线长差异", en: "Plans 2–5 all report 70, hiding wire area & WL swings" },
      { zh: "没有导线", en: "No wires" },
    ],
    ans: 1,
    why: { zh: "cell_area 看不见悬空与拉高，必须联合签核 wire_area 与 WL。", en: "Jointly inspect wire_area and wirelength." },
    reviewScene: "pareto_signoff", reviewCue: "showPareto",
  },
  {
    q: { zh: "4. 在实验 K1–K4 + BUS_M1 中，xy_co_opt 相比 x_refit 赢在哪里？", en: "4. How does xy_co_opt beat x_refit in lab K1–K4 + BUS_M1?" },
    opts: [
      { zh: "纯单元面积更小", en: "Smaller cell area" },
      { zh: "面积同为 96，总线长从 13 降到 10", en: "Same area 96 with shorter WL 10 vs 13" },
      { zh: "跳过 DRC", en: "Skips DRC" },
    ],
    ans: 1,
    why: { zh: "协同下移至 y=6 并修齐右端至 x=13，线长由 13 降至 10。", en: "Co-opt trims WL from 13 to 10 at area 96." },
    reviewScene: "lab_handoff", reviewCue: "labPreview",
  },
  {
    q: { zh: "5. 贯穿第 01–09 课的核心闭环是？", en: "5. Which loop spans Lessons 01–09?" },
    opts: [
      { zh: "几何 → 约束图与最长路 → 1D/2D → 弯折/剪切/活图 → 多目标签核", en: "Geometry → graph & longest path → 1D/2D → jog/shear/live → signoff" },
      { zh: "随机摆位", en: "Random place" },
      { zh: "单次 X 压缩", en: "Single X pass" },
    ],
    ans: 0,
    why: { zh: "全部 9 课构成完整的版图压缩工程闭环。", en: "All nine lessons connect into one signoff pipeline." },
    reviewScene: "capstone_hook", reviewCue: "showFlow",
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
