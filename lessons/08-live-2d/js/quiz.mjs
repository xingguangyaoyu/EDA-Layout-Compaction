export const QUIZ = [
  {
    q: { zh: "1. 在正权 DAG 约束图中，边 u→v 是传递冗余边的充要条件是？", en: "1. In a positive-weight constraint DAG, when is u→v transitively redundant?" },
    opts: [
      { zh: "存在节点数更少的替代路", en: "Fewer hops exist" },
      { zh: "存在 ≥2 跳的替代路径 u→…→v，总权 ≥ w(u,v)", en: "An alternate ≥2-hop path has weight ≥ w(u,v)" },
      { zh: "u 和 v 同一行", en: "Same row" },
    ],
    ans: 1,
    why: { zh: "总权 ≥ w(u,v) 的替代路径已经强迫 dist[v] ≥ dist[u]+w(u,v)。", en: "Any ≥2-hop path weighing ≥ w(u,v) already enforces the bound." },
    reviewScene: "trans_proof", reviewCue: "proveRule",
  },
  {
    q: { zh: "2. 同排 A(w=3)→B(w=3)→C(w=3)、min_gap=1 中，为何 A→C(4) 可安全删除？", en: "2. In A(w=3)→B(w=3)→C(w=3) with min_gap=1, why can A→C(4) be pruned?" },
    opts: [
      { zh: "不相邻", en: "Non-adjacent" },
      { zh: "A→B→C 总权 4+4=8 ≥ 4，严格支配 A→C", en: "Path A→B→C weighs 8 ≥ 4, dominating A→C" },
      { zh: "C 宽度固定", en: "Fixed width" },
    ],
    ans: 1,
    why: { zh: "经过 B 的路径总权 8 ≥ 4，自动满足 A→C。", en: "8 ≥ 4 strictly dominates the direct edge." },
    reviewScene: "pruning_demo", reviewCue: "dropEdges",
  },
  {
    q: { zh: "3. 单元 Y 位移改变纵轴重叠关系后，约束图必须如何处理？", en: "3. When Y motion alters vertical overlaps, the graph must:" },
    opts: [
      { zh: "沿用旧边集只改权重", en: "Scale old weights" },
      { zh: "依据新 Y 重叠重建边集并重新裁剪", en: "Rebuild edges from new Y overlaps, then re-prune" },
      { zh: "只删最长边", en: "Drop longest edge" },
    ],
    ans: 1,
    why: { zh: "拓扑变化必须重建图并重裁剪，避免漏约束或过期边。", en: "Changed blocking pairs require a fresh rebuild and prune pass." },
    reviewScene: "live_shift", reviewCue: "shiftRow",
  },
  {
    q: { zh: "4. 传递边裁剪最直接的工程收益是？", en: "4. Primary engineering benefit of transitive pruning?" },
    opts: [
      { zh: "缩小芯片面积", en: "Smaller area" },
      { zh: "坐标严格不变的前提下降低边数与求解开销", en: "Fewer edges and faster solving with identical coordinates" },
      { zh: "自动消除正权环", en: "Removes positive cycles" },
    ],
    ans: 1,
    why: { zh: "零误差减少边数，加快后续求解并提升可读性。", en: "Preserves exact coordinates while reducing graph density." },
    reviewScene: "dense_dag", reviewCue: "showDense",
  },
  {
    q: { zh: "5. 若删掉某条边后某单元 X 坐标变小，说明什么？", en: "5. If removing an edge shrinks some cell's solved X, that proves:" },
    opts: [
      { zh: "该边确实冗余", en: "It was redundant" },
      { zh: "该边不是冗余边（是关键约束边）", en: "It was an essential (non-dominated) edge" },
      { zh: "版图已收敛", en: "Converged" },
    ],
    ans: 1,
    why: { zh: "真正冗余的边删除后所有 X 坐标严格不变。", en: "Deleting a truly redundant edge never changes any coordinate." },
    reviewScene: "lab_handoff", reviewCue: "labPreview",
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
