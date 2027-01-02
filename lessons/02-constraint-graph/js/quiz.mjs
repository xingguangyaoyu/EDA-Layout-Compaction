export const QUIZ = [
  {
    q: { zh: "1. 在双节点约束图里，若把所有单元的尺寸边（L_i → R_i）权值误设为 0，求解结果会出现什么现象？", en: "1. In a dual-node constraint graph, what happens if all size edges (L_i → R_i) are accidentally set to weight 0?" },
    opts: [
      { zh: "单元坐标保持不变，仅总宽度不变", en: "Cell coordinates stay intact and total width is unchanged" },
      { zh: "所有单元被压扁为零宽度，只剩间距之和 2", en: "Every cell collapses to zero width, leaving only the sum of gaps (2)" },
      { zh: "图会产生正权环导致无解", en: "The graph forms a positive cycle and becomes infeasible" },
    ],
    ans: 1,
    why: { zh: "没有尺寸边 w_i 撑开左右边界，R_i 会与 L_i 重合（宽为 0），tiny_compact 三块单元只剩下两条 d_min=1 间距，总宽塌缩为 2。", en: "Without size edges w_i separating L_i and R_i, each cell collapses to width 0; only the two d_min=1 spacing edges remain (width 2)." },
    reviewScene: "faults",
    reviewCue: "dropSize",
  },
  {
    q: { zh: "2. 当把双节点图收缩为单节点图时，原本的尺寸边 L_i → R_i（权 w_i）和间距边 R_i → L_j（权 d_min）合并成哪条边？", en: "2. When contracting a dual-node graph to a single-node graph, how do L_i → R_i (w_i) and R_i → L_j (d_min) merge?" },
    opts: [
      { zh: "从 i 指向 j，权值为 w_i − d_min", en: "From i to j with weight w_i − d_min" },
      { zh: "从 i 指向 j，权值为 w_i + d_min", en: "From i to j with weight w_i + d_min" },
      { zh: "从 j 指向 i，权值为 −w_i", en: "From j to i with weight −w_i" },
    ],
    ans: 1,
    why: { zh: "由 R_i = L_i + w_i 代入 L_j ≥ R_i + d_min，得到 L_j − L_i ≥ w_i + d_min，因此合并边权为 w_i + d_min。", en: "Substituting R_i = L_i + w_i into L_j ≥ R_i + d_min yields L_j − L_i ≥ w_i + d_min." },
    reviewScene: "contract",
    reviewCue: "mergeNode",
  },
  {
    q: { zh: "3. 对两个纵轴投影完全不相交（y_ov = 0）的单元 P 与 R，约束图里是否应该添加间距边 R_P → L_R？", en: "3. For two cells P and R with zero Y-projection overlap (y_ov = 0), should edge R_P → L_R be added?" },
    opts: [
      { zh: "应该添加，否则一定会发生重叠", en: "Yes, otherwise they will definitely overlap" },
      { zh: "不应添加，否则会产生虚假约束并可能无故推远 R", en: "No — it creates a spurious constraint that can needlessly push R right" },
      { zh: "只有在 d_min = 0 时才应该添加", en: "Only when d_min = 0" },
    ],
    ans: 1,
    why: { zh: "y_ov = 0 时水平间距约束未激活（margin = null），强加假边会把本可留在第 0 列的 R 无故推到 x=4。", en: "With y_ov = 0 the horizontal spacing rule is inactive (margin = null); adding a spurious edge needlessly pushes R from x=0 to x=4." },
    reviewScene: "dual",
    reviewCue: "splitLR",
  },
  {
    q: { zh: "4. 在讲解算例 A、B、C（宽均为 4）的双节点图里，若把 d_min 从 1 改为 2，需要改哪些边的权值，总宽度变为多少？", en: "4. In the lecture A, B, C dual-node graph (each w=4), if d_min changes from 1 to 2, which edge weights change and what is the new width?" },
    opts: [
      { zh: "仅改间距边（1→2），总宽度变为 16", en: "Only spacing edges (1→2); total width becomes 16" },
      { zh: "尺寸边和间距边都加 1，总宽度变为 19", en: "Both size and spacing edges +1; total width becomes 19" },
      { zh: "仅改锚点边，总宽度保持 14", en: "Only anchor edges; total width stays 14" },
    ],
    ans: 0,
    why: { zh: "双节点把尺寸（4）和全局规则（d_min）彻底解耦：只改两条间距边 1→2，总宽 4+2+4+2+4 = 16。", en: "Dual nodes decouple cell widths (4) from global spacing (d_min): updating only the two spacing edges gives 4+2+4+2+4 = 16." },
    reviewScene: "chain",
    reviewCue: "gapTwo",
  },
  {
    q: { zh: "5. 漏掉 R_A → L_B 间距边后，求解器输出总宽度从 14 降到 9。这个“更窄”的结果说明什么？", en: "5. Dropping spacing edge R_A → L_B shrinks reported width from 14 to 9. What does this narrower output mean?" },
    opts: [
      { zh: "说明删边优化找到了更优解", en: "Pruning the edge discovered a strictly better legal solution" },
      { zh: "说明求解器未察觉 A 与 B 已经重叠，产生了静默违例", en: "The solver missed the physical overlap between A and B — a silent violation" },
      { zh: "说明 SRC 锚点边权重设置过大", en: "The SRC anchor weight was set too large" },
    ],
    ans: 1,
    why: { zh: "求解器只保证满足“图里写出的约束”。漏掉 R_A → L_B 后 B 直接落到 x=0 与 A 完全重叠，必须配合独立几何 DRC 核验。", en: "The solver enforces only the constraints present in the graph; omitting R_A → L_B places B at x=0 directly on top of A." },
    reviewScene: "faults",
    reviewCue: "dropAB",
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
