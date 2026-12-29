export const QUIZ = [
  {
    q: { zh: "1. 对示例版图，仅统计单元 A、B、C 时包围盒面积是多少？", en: "1. What is the cell-only bounding box area of A, B, and C?" },
    opts: [{ zh: "100 (20×5)", en: "100 (20×5)" }, { zh: "120 (20×6)", en: "120 (20×6)" }, { zh: "140 (20×7)", en: "140 (20×7)" }],
    ans: 0,
    why: { zh: "单元横跨 x∈[0,20]、y∈[1,6]，所以仅单元包围盒为 20×5 = 100。", en: "Cells span x∈[0,20], y∈[1,6], giving 20×5 = 100." },
    reviewScene: "bbox"
  },
  {
    q: { zh: "2. 两个单元在纵轴上完全不重叠时，需要检查它们之间的 X 间距吗？", en: "2. When two cells have zero Y-overlap, is an X-spacing constraint active?" },
    opts: [{ zh: "需要，一律检查", en: "Yes, always" }, { zh: "不需要，纵轴脱开就不会横向相撞", en: "No, disjoint Y-spans cannot collide horizontally" }, { zh: "只在有导线时检查", en: "Only when a wire is present" }],
    ans: 1,
    why: { zh: "投影到纵轴有正重叠，两个单元才真正横向相对。", en: "Only positive Y-overlap creates a horizontal spacing pair." },
    reviewScene: "spacing"
  },
  {
    q: { zh: "3. 当 min_gap = 1 时，B 贴紧 A（gap = 0）属于合法还是违例？", en: "3. With min_gap = 1, is touching (gap = 0) legal or a violation?" },
    opts: [{ zh: "合法", en: "Legal" }, { zh: "违例（0 < 1）", en: "Violation (0 < 1)" }],
    ans: 1,
    why: { zh: "严格要求 gap ≥ min_gap，所以贴死 0 违反最小间距 1，B 最多左滑到 x=5。", en: "gap must be ≥ min_gap, so gap = 0 violates min_gap = 1." },
    reviewScene: "spacing"
  },
  {
    q: { zh: "4. 本课把导线 W 放在 2.5D 上方展示的主要目的是什么？", en: "4. Why does the lesson show wire W elevated in the 2.5D layer peek?" },
    opts: [{ zh: "让金属层 M1 与下方叶单元清楚区分", en: "To separate metal layer M1 cleanly from leaf cells" }, { zh: "因为导线不能有二维坐标", en: "Because wires lack 2D coordinates" }],
    ans: 0,
    why: { zh: "区分单元层与金属层有助于正确计算包围盒口径和后续层间规则。", en: "Separating layers clarifies bbox conventions and multi-layer rules." },
    reviewScene: "layers"
  }
];

export function mountQuiz(root, getLang, onReview) {
  function render() {
    const lang = getLang();
    const en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) =>
      `<article class="quiz-item" data-i="${idx}">` +
      `<p class="quiz-q">${item.q[lang]}</p>` +
      `<div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}">${o[lang]}</button>`).join("")}</div>` +
      `<p class="quiz-fb" hidden></p>` +
      `</article>`
    ).join("");
    root.querySelectorAll(".quiz-item").forEach((art) => {
      const i = Number(art.dataset.i);
      const item = QUIZ[i];
      const fb = art.querySelector(".quiz-fb");
      art.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          const j = Number(btn.dataset.j);
          const ok = j === item.ans;
          art.querySelectorAll("button").forEach((b, k) => b.className = k === item.ans ? "is-ok" : (k === j ? "is-bad" : ""));
          fb.hidden = false;
          fb.className = "quiz-fb " + (ok ? "ok" : "bad");
          fb.innerHTML = `${ok ? "✓ " : "✗ "}${item.why[lang]} <a href="#watch" class="quiz-rev">${en ? "Review ↗" : "回看讲解 ↗"}</a>`;
          fb.querySelector(".quiz-rev")?.addEventListener("click", (e) => { e.preventDefault(); onReview?.(item.reviewScene); });
        });
      });
    });
  }
  render();
  return { refresh: render };
}
