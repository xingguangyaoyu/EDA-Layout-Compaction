export const QUIZ = [
  { q: { zh: "1. 在正权 DAG 里，删除被更长路径支配的传递冗余边后，坐标会变化吗？", en: "1. Dropping a transitive edge dominated by a longer path changes coordinates?" }, opts: [{ zh: "完全不变", en: "No, identical" }, { zh: "全部左移", en: "Shifts left" }], ans: 0, why: { zh: "最长路只由紧路径决定，冗余边永不生效。", en: "Longest paths depend only on binding paths." }, reviewScene: "prune" },
  { q: { zh: "2. 移动单元 B 的纵坐标 Y，为什么可能改变 X 方向总宽度？", en: "2. Why can changing B's Y coordinate change the X-axis total width?" }, opts: [{ zh: "改变了哪些单元在纵轴上重叠，从而改变了 X 约束图", en: "It changes Y-overlap pairs and rebuilds X constraints" }, { zh: "改变了 B 自身的宽度", en: "It changes B's width" }], ans: 0, why: { zh: "约束边由另一轴的投影重叠决定。", en: "X edges are determined by Y-axis overlaps." }, reviewScene: "live" }
];
export function mountQuiz(root, getLang, onReview) {
  function render() {
    const lang = getLang(), en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) => `<article class="quiz-item" data-i="${idx}"><p class="quiz-q">${item.q[lang]}</p><div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}">${o[lang]}</button>`).join("")}</div><p class="quiz-fb" hidden></p></article>`).join("");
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
