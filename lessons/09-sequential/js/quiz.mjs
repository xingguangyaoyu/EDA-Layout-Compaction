export const QUIZ = [
  { q: { zh: "1. 在 X+refit W 方案（14×6=84）上直接把单元落到 y=0 但不移动 W（y=7），含线面积变成？", en: "1. Dropping cells to y=0 while keeping W at y=7 turns area 84 into:" }, opts: [{ zh: "70", en: "70" }, { zh: "84", en: "84" }, { zh: "98", en: "98" }], ans: 2, why: { zh: "高度从 [1,7]=6 拉大到 [0,7]=7，14×7 = 98！", en: "Height expands from [1,7]=6 to [0,7]=7, so 14×7 = 98!" }, reviewScene: "surprise" },
  { q: { zh: "2. 下面哪种策略同时满足宽≤14、含线面积≤84、线长≤10？", en: "2. Which strategies pass width ≤ 14, +wire area ≤ 84, and length ≤ 10?" }, opts: [{ zh: "X-pass + refit W 与 X→Y + refit W (y=6)", en: "X-pass + refit W & X→Y + refit W (y=6)" }, { zh: "Original", en: "Original" }], ans: 0, why: { zh: "两方案均把宽压到 14、含线面积压到 84、线长压到 10。", en: "Both hit width 14, area 84, and wirelength 10." }, reviewScene: "fix" }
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
