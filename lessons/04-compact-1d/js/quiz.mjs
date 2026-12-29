export const QUIZ = [
  { q: { zh: "1. 刚完成一次合法 1D X 压缩后，再跑第二趟会移动几个单元？", en: "1. After one full 1D X pass, how many cells move on Pass 2?" }, opts: [{ zh: "0 个（不动点）", en: "0 (fixed point)" }, { zh: "至少 1 个", en: "At least 1" }], ans: 0, why: { zh: "所有关键间距已饱和到 min_gap，第二趟满足幂等性。", en: "Every critical gap already hits min_gap — Pass 2 is idempotent." }, reviewScene: "fixed" },
  { q: { zh: "2. 钉死 B 在 x=8（min_gap=1），C 最左能滑到哪一列？", en: "2. With B pinned at x=8 (min_gap=1), where does C land?" }, opts: [{ zh: "10", en: "10" }, { zh: "13", en: "13" }, { zh: "16", en: "16" }], ans: 1, why: { zh: "8 + 4(B 宽) + 1(gap) = 13。", en: "8 + 4 (width of B) + 1 (gap) = 13." }, reviewScene: "pin" },
  { q: { zh: "3. 纯一维 X 压缩过程中，单元的 Y 坐标变化量是？", en: "3. During a pure 1D X compaction pass, Δy is:" }, opts: [{ zh: "0（完全不变）", en: "0 (unchanged)" }, { zh: "随 X 等比例缩放", en: "Scaled with X" }], ans: 0, why: { zh: "一维 X 压缩只改写横坐标，严格保持 Y 不变。", en: "A 1D X pass touches X only, leaving Y untouched." }, reviewScene: "yinv" }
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
