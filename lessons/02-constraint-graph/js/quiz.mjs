export const QUIZ = [
  {
    q: { zh: "1. 双节点约束图里，尺寸边 L_A → R_A 的权重代表什么？", en: "1. In a dual-node graph, the size edge L_A → R_A represents:" },
    opts: [{ zh: "单元 A 自身宽度 w_A", en: "Cell A's own width w_A" }, { zh: "A 与 B 的最小间距", en: "Min spacing between A and B" }, { zh: "芯片总高度", en: "Chip height" }],
    ans: 0, why: { zh: "尺寸边保证 R_A − L_A ≥ w_A，防止单元被压扁。", en: "Size edges enforce R_A − L_A ≥ w_A." }, reviewScene: "families"
  },
  {
    q: { zh: "2. 若漏掉间距边 R_A → L_B，求解器会把 B 放到哪里？", en: "2. Dropping spacing edge R_A → L_B sends cell B to:" },
    opts: [{ zh: "x = 5（不变）", en: "x = 5 (unchanged)" }, { zh: "x = 0（与 A 重叠）", en: "x = 0 (overlapping A)" }, { zh: "x = 14", en: "x = 14" }],
    ans: 1, why: { zh: "失去前置约束后，B 的最长到达距离退化为 0，与 A 重叠。", en: "Without incoming constraints, B collapses to x = 0." }, reviewScene: "drop"
  },
  {
    q: { zh: "3. 将双节点图化简为单节点图时，边 A → B 的权重等于？", en: "3. When collapsing L/R nodes into one node per cell, edge A → B has weight:" },
    opts: [{ zh: "仅 gap", en: "gap only" }, { zh: "仅 w_A", en: "w_A only" }, { zh: "w_A + gap", en: "w_A + gap" }],
    ans: 2, why: { zh: "把尺寸边 w_A 与间距边 gap 串联相加即可。", en: "Summing size edge w_A and spacing edge gap gives w_A + gap." }, reviewScene: "bridge"
  }
];

export function mountQuiz(root, getLang, onReview) {
  function render() {
    const lang = getLang(), en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) =>
      `<article class="quiz-item" data-i="${idx}"><p class="quiz-q">${item.q[lang]}</p>` +
      `<div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}">${o[lang]}</button>`).join("")}</div>` +
      `<p class="quiz-fb" hidden></p></article>`).join("");
    root.querySelectorAll(".quiz-item").forEach((art) => {
      const item = QUIZ[Number(art.dataset.i)], fb = art.querySelector(".quiz-fb");
      art.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
        const j = Number(btn.dataset.j), ok = j === item.ans;
        art.querySelectorAll("button").forEach((b, k) => b.className = k === item.ans ? "is-ok" : (k === j ? "is-bad" : ""));
        fb.hidden = false; fb.className = "quiz-fb " + (ok ? "ok" : "bad");
        fb.innerHTML = `${ok ? "✓ " : "✗ "}${item.why[lang]} <a href="#watch" class="quiz-rev">${en ? "Review ↗" : "回看讲解 ↗"}</a>`;
        fb.querySelector(".quiz-rev")?.addEventListener("click", (e) => { e.preventDefault(); onReview?.(item.reviewScene); });
      }));
    });
  }
  render(); return { refresh: render };
}
