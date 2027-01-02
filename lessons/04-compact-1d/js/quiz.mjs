export const QUIZ = [
  {
    q: { zh: "1. 在讲解算例 A[0,4]、B[8,12]、C[16,20]、D[10,13]（D 在 y=[7,9]）中，执行 min_gap = 1 的一维 X 压缩后，D 的左边界落在哪里？", en: "1. In the lecture layout with Y-disjoint cell D[10,13] at y=[7,9], where does D land after 1D X-compaction (min_gap = 1)?" },
    opts: [
      { zh: "x = 0，因为 D 与 A、B、C 的纵轴投影均不相交", en: "x = 0, because D has zero Y-overlap with A, B, and C" },
      { zh: "x = 5，被 A 右界阻挡", en: "x = 5, blocked by A's right edge" },
      { zh: "x = 15，被 C 右界阻挡", en: "x = 15, blocked by C's right edge" },
    ],
    ans: 0,
    why: { zh: "D 在 y=[7,9]，与 A/B/C（最高到 y=6）的 y_ov 均为 0，因此没有任何前置约束边，直接滑到左边界 x = 0。", en: "D occupies y=[7,9] with y_ov = 0 against A, B, and C (max y=6), so zero incoming edges exist and D glides to x = 0." },
    reviewScene: "sweep",
    reviewCue: "slideD",
  },
  {
    q: { zh: "2. 如果把单元 B 固定锁定在 x = 8（其余不变，min_gap = 1），单元 C 的左边界和总宽度分别变为多少？", en: "2. If cell B is pinned at x = 8 (min_gap = 1), where does C land and what is the total width?" },
    opts: [
      { zh: "C = 10，总宽 14", en: "C = 10, width 14" },
      { zh: "C = 13，总宽 17", en: "C = 13, width 17" },
      { zh: "C = 16，总宽 20", en: "C = 16, width 20" },
    ],
    ans: 1,
    why: { zh: "B 固定在 [8,12] 形成阻挡链，下游 C 至少放到 12 + 1 = 13，总宽为 13 + 4 = 17。", en: "Pinned B at [8,12] blocks downstream C to 12 + 1 = 13, making total width 13 + 4 = 17." },
    reviewScene: "pins",
    reviewCue: "damB",
  },
  {
    q: { zh: "3. 对同一份约束图连续运行第 2 趟一维压缩，为什么每个单元的位移量一定等于 0？", en: "3. Running a second pass of 1D compaction on the same constraint graph moves zero cells. Why?" },
    opts: [
      { zh: "因为第 2 趟会把所有约束边权重清零", en: "Because Pass 2 zeroes all edge weights" },
      { zh: "因为第 1 趟的最长路径已令每条关键约束取等号饱和，即幂等不动点", en: "Because Pass 1 longest paths already saturate every tight constraint (idempotent fixed point)" },
      { zh: "因为算法只允许每个单元一生移动一次", en: "Because the algorithm forbids moving any cell twice" },
    ],
    ans: 1,
    why: { zh: "第 1 趟结束时，每个节点都已贴紧左界或紧靠其最长路前驱，x_i 恰好等于所有入边下界最大值，再跑一遍不会产生任何新位移。", en: "After Pass 1 every vertex already equals the maximum of its incoming lower bounds, so repeating relaxation leaves every coordinate unchanged." },
    reviewScene: "fixedpoint",
    reviewCue: "pass2Zero",
  },
  {
    q: { zh: "4. 初始版图 A[0,4]、B[8,12]、C[16,20] 的初始间隙为 4。若把 min_gap 提高到 5，一维压缩会发生什么？", en: "4. The initial layout has gaps of 4 between A, B, and C. If min_gap rises to 5, what does 1D compaction produce?" },
    opts: [
      { zh: "原封不动，总宽保持 20", en: "Unchanged, width stays 20" },
      { zh: "版图会自动合法化并向右扩张到总宽 22（saved = −2）", en: "It legalizes by expanding right to width 22 (saved = −2)" },
      { zh: "一定触发正权环无解", en: "Guaranteed positive-cycle infeasibility" },
    ],
    ans: 1,
    why: { zh: "最长路径既能收紧过大空隙，也能撑开违规窄缝：B 推到 9，C 推到 18，总宽 18+4 = 22（扩张 2 格）。", en: "Longest-path relaxation both shrinks excess slack and expands too-tight gaps: B moves to 9, C to 18, width = 22 (saved = −2)." },
    reviewScene: "fixedpoint",
    reviewCue: "expandG5",
  },
  {
    q: { zh: "5. 一维 X 轴压缩完成之后，以下哪项几何性质严格保持不变？", en: "5. Which geometric property stays strictly invariant after 1D X-axis compaction?" },
    opts: [
      { zh: "每个单元的 Y 坐标与上下行归属完全不变", en: "Every cell's Y coordinates and row membership remain unchanged" },
      { zh: "单元之间的水平间隙一定保持初始值 4", en: "All horizontal gaps remain at their initial value 4" },
      { zh: "垂直方向上的空洞会被自动消除", en: "Vertical empty pockets are automatically eliminated" },
    ],
    ans: 0,
    why: { zh: "一维 X 压缩只修改 x 坐标，严格保持 y 不变；因此纵向空洞必须留给第 05 课的二维顺序压缩去处理。", en: "1D X compaction modifies only X coordinates while locking Y strictly; vertical pockets wait for Lesson 05's 2D pass." },
    reviewScene: "yinvar",
    reviewCue: "yPocket",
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
