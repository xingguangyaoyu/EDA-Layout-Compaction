export const QUIZ = [
  { q: { zh: "1. 二维顺序压缩（X→Y 与 Y→X）保证能找到全局最小面积吗？", en: "1. Does sequential 2D compaction (X→Y or Y→X) guarantee global min area?" }, opts: [{ zh: "保证", en: "Yes, always" }, { zh: "不保证，结果对顺序敏感", en: "No, it is order-sensitive" }], ans: 1, why: { zh: "先动的那一轴抢占空隙走廊，可能卡住另一轴，属于局部贪心。", en: "Whichever axis runs first claims corridor space — a greedy heuristic." }, reviewScene: "yx" },
  { q: { zh: "2. 若第一趟移动后不重建图、漏掉交叉约束边，会有什么后果？", en: "2. Skipping graph rebuild after Pass 1 causes:" }, opts: [{ zh: "速度变慢但结果不变", en: "Slower runtime, same output" }, { zh: "看似更紧却出现静默重叠", en: "Smaller-looking box with silent overlap" }], ans: 1, why: { zh: "第二趟看不到新对齐的单元对，直接压进彼此内部。", en: "Stale constraints miss newly aligned pairs, causing collisions." }, reviewScene: "fault" }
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
