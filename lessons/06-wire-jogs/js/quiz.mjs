export const QUIZ = [
  {
    q: { zh: "1. 单元压紧到 x=[0,14] 后，stretch_wire_to_bbox 会把原本停在 16 的导线右端改为？", en: "1. After compacting cells to x=[0,14], stretch_wire_to_bbox trims wire W from 16 to:" },
    opts: [{ zh: "12", en: "12" }, { zh: "14", en: "14" }, { zh: "16（保持不变）", en: "16 (unchanged)" }],
    ans: 1,
    why: { zh: "修齐到包围盒右边界 14，消除 2 格悬空。", en: "Trimming to x=14 removes the 2-unit overhang." },
    reviewScene: "refit"
  },
  {
    q: { zh: "2. 导线绕过障碍物上移 Δy=2 再回到原行，总长度增加多少？", en: "2. Detouring up Δy=2 and returning to the original row adds:" },
    opts: [{ zh: "+2", en: "+2" }, { zh: "+4", en: "+4" }, { zh: "+6", en: "+6" }],
    ans: 1,
    why: { zh: "上升段与下降段各贡献 Δy，总代价为 2·Δy = 4。", en: "Going up and back down each add Δy: total penalty = 2·Δy = 4." },
    reviewScene: "jog"
  },
  {
    q: { zh: "3. 当 B 的顶边为 y=5、导线在 y=7（min_gap=1）时，是否需要弯折？", en: "3. With B top at y=5 and wire W at y=7 (min_gap=1), is a jog needed?" },
    opts: [{ zh: "需要", en: "Yes" }, { zh: "不需要，当前余量 2 ≥ 1", en: "No, clearance 2 ≥ 1" }],
    ans: 1,
    why: { zh: "直线余量已有 2 格，保持直线线长最短。", en: "Straight wire already clears B by 2 units, minimizing length." },
    reviewScene: "refit"
  }
];

export function mountQuiz(root, getLang, onReview) {
  function render() {
    const lang = getLang(); const en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) =>
      `<article class="quiz-item" data-i="${idx}"><p class="quiz-q">${item.q[lang]}</p>` +
      `<div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}">${o[lang]}</button>`).join("")}</div>` +
      `<p class="quiz-fb" hidden></p></article>`
    ).join("");
    root.querySelectorAll(".quiz-item").forEach((art) => {
      const item = QUIZ[Number(art.dataset.i)]; const fb = art.querySelector(".quiz-fb");
      art.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          const j = Number(btn.dataset.j); const ok = j === item.ans;
          art.querySelectorAll("button").forEach((b, k) => b.className = k === item.ans ? "is-ok" : (k === j ? "is-bad" : ""));
          fb.hidden = false; fb.className = "quiz-fb " + (ok ? "ok" : "bad");
          fb.innerHTML = `${ok ? "✓ " : "✗ "}${item.why[lang]} <a href="#watch" class="quiz-rev">${en ? "Review ↗" : "回看讲解 ↗"}</a>`;
          fb.querySelector(".quiz-rev")?.addEventListener("click", (e) => { e.preventDefault(); onReview?.(item.reviewScene); });
        });
      });
    });
  }
  render();
  return { refresh: render };
}
