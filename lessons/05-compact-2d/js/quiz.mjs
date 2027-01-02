export const QUIZ = [
  {
    q: { zh: "1. 在二维顺序压缩（例如先 X 后 Y）中，第 1 趟结束后为什么必须基于新坐标重新构建第 2 轴约束图？", en: "1. In sequential 2D compaction (e.g., X→Y), why must the Pass-2 constraint graph be rebuilt from post-Pass-1 coordinates?" },
    opts: [
      { zh: "因为第 1 趟改变了单元 X 坐标，原先不相交的单元对可能新产生 X 重叠", en: "Because Pass 1 changes X positions, creating new X-overlaps between previously disjoint pairs" },
      { zh: "因为第 1 趟会把所有单元宽和高翻倍", en: "Because Pass 1 doubles every cell's width and height" },
      { zh: "纯属编码习惯，直接复用旧图结果完全一样", en: "Only for style — reusing the old graph always yields identical legal results" },
    ],
    ans: 0,
    why: { zh: "第 1 趟横移后，原本在 X 方向错开的单元（如 A 与 C）可能重叠到同一列；若不重建 Y 约束图，第 2 趟就会漏边导致静默重叠。", en: "After Pass 1 shifts cells horizontally, newly overlapping pairs like A-C require fresh vertical spacing edges to avoid silent collision." },
    reviewScene: "xy",
    reviewCue: "rebuildEdge",
  },
  {
    q: { zh: "2. 在讲解算例 A(0,0,4,3)、B(5,2,4,4)、C(6,7,4,2)、D(11,0,2,5)（min_gap=1）中，X→Y 和 Y→X 得到的合法面积分别是多少？", en: "2. On the 4-cell lecture layout (min_gap = 1), what legal areas do X→Y and Y→X produce?" },
    opts: [
      { zh: "都是 117", en: "Both give 117" },
      { zh: "X→Y 得 72（12×6），Y→X 得 84（12×7）", en: "X→Y gives 72 (12×6); Y→X gives 84 (12×7)" },
      { zh: "X→Y 得 84，Y→X 得 60", en: "X→Y gives 84; Y→X gives 60" },
    ],
    ans: 1,
    why: { zh: "X→Y 先左移让 C 跨到 A 上方，最终 12×6=72；Y→X 让 C 先卡在 B 上方，最终 12×7=84。", en: "X→Y packs C above A (12×6=72), while Y→X drops C onto B first (12×7=84)." },
    reviewScene: "tradeoff",
    reviewCue: "compareArea",
  },
  {
    q: { zh: "3. 若在 X→Y 的第 2 趟漏掉新建的 A-C 垂直约束边，包围盒面积看似从 72 降到了 60。这代表什么？", en: "3. Dropping the new A-C edge on Pass 2 shrinks bbox area from 72 to 60. What does that mean?" },
    opts: [
      { zh: "说明找到了更优的二维压缩解", en: "It found a strictly better legal 2D layout" },
      { zh: "说明 C 已经物理重叠在 A 上，属于静默 DRC 违例", en: "Cell C physically collided with A — a silent DRC violation" },
      { zh: "说明应该把 min_gap 设为 0", en: "min_gap should be set to 0" },
    ],
    ans: 1,
    why: { zh: "漏边后 C 落到 (0,0) 与 A 完全重叠，面积 60 只是假象；任何压缩结果都必须通过独立全图 2D 重叠校验。", en: "Without edge A→C, C drops to (0,0) right onto A; independent 2D DRC is mandatory after every compaction pass." },
    reviewScene: "stale",
    reviewCue: "crashAC",
  },
  {
    q: { zh: "4. 为什么二维顺序压缩的实验结果（如 9×10=90 对比 14×7=98）说明“更窄不等于更矮，也不一定满足所有芯片目标”？", en: "4. Why does comparing 9×10 = 90 vs 14×7 = 98 show that narrower is not always better?" },
    opts: [
      { zh: "因为不同封装或宏块长宽比对 W 与 H 各有上限约束", en: "Because floorplan or package budgets can cap height H or width W independently" },
      { zh: "因为二维压缩总会让总面积变大", en: "Because 2D compaction always increases die area" },
      { zh: "因为高度从来不计入面积计算", en: "Because height never counts in die area" },
    ],
    ans: 0,
    why: { zh: "X→Y 面积更小（90）但更高（10）；若版图槽位要求 H ≤ 8，反而必须选用 Y→X（14×7=98）。", en: "X→Y minimizes area (90) at height 10; under a strict H ≤ 8 slot, Y→X (14×7 = 98) is required." },
    reviewScene: "tradeoff",
    reviewCue: "compareArea",
  },
  {
    q: { zh: "5. 连续运行 X→Y 是否一定能保证找到全宇宙面积最小的二维合法解？", en: "5. Does sequential X→Y compaction guarantee the globally minimum legal 2D area?" },
    opts: [
      { zh: "一定能，它是全局精确优化器", en: "Yes — it is a globally exact 2D optimizer" },
      { zh: "不能，它只是贪心的顺序启发式，结果强依赖执行顺序与初始相对位置", en: "No — it is an order-dependent greedy heuristic sensitive to initial topology" },
      { zh: "只有单元数超过 100 时才保证最优", en: "Only when there are more than 100 cells" },
    ],
    ans: 1,
    why: { zh: "二维压缩一般属于 NP-难组合问题；顺序两趟 1D 压缩高效实用，但强依赖顺序（X→Y 与 Y→X 即可给出不同面积与长宽比）。", en: "General 2D compaction is NP-hard; chaining two 1D passes is fast and practical, yet inherently greedy and order-dependent." },
    reviewScene: "yx",
    reviewCue: "corridorClaim",
  },
];

export function mountQuiz(root, getLang, onReview) {
  const LETTERS = "ABCDEFGH";
  function render() {
    const lang = getLang(), en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) =>
      `<article class="quiz-item" data-i="${idx}"><p class="quiz-q">${item.q[lang]}</p>` +
      `<div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}"><span class="q-let">${LETTERS[j]}</span><span>${o[lang]}</span></button>`).join("")}</div>` +
      `<p class="quiz-fb" hidden></p></article>`
    ).join("");
    root.querySelectorAll(".quiz-item").forEach((art) => {
      const item = QUIZ[Number(art.dataset.i)];
      const fb = art.querySelector(".quiz-fb");
      art.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
        const j = Number(btn.dataset.j), ok = j === item.ans;
        art.querySelectorAll("button").forEach((b, k) => b.className = k === item.ans ? "is-ok" : (k === j ? "is-bad" : ""));
        fb.hidden = false;
        fb.className = "quiz-fb " + (ok ? "ok" : "bad");
        fb.innerHTML = `${ok ? "✓ " : "✗ "}${item.why[lang]} <a href="#watch" class="quiz-rev">${en ? "Review ↗" : "回看讲解 ↗"}</a>`;
        fb.querySelector(".quiz-rev")?.addEventListener("click", (e) => { e.preventDefault(); onReview?.(item.reviewScene, item.reviewCue); });
      }));
    });
  }
  render();
  return { refresh: render };
}
