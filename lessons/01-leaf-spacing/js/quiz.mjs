export const QUIZ = [
  {
    q: {
      zh: "1. 对讲解算例 tiny_compact，若把单元 B 移至 (5,2)、C 移至 (10,1) 而导线 W(4,7→16,7) 固定不动，包含导线的包围盒面积是多少？",
      en: "1. In tiny_compact, when B moves to (5,2) and C moves to (10,1) while wire W(4,7→16,7) stays fixed, what is the wire-inclusive bounding box area?",
    },
    opts: [
      { zh: "70（14×5）", en: "70 (14×5)" },
      { zh: "84（14×6）", en: "84 (14×6)" },
      { zh: "96（16×6）", en: "96 (16×6)" },
    ],
    ans: 2,
    why: {
      zh: "仅单元右界收到 x=14（14×5=70），但固定导线 W 仍伸到 x=16 且占 y=7，所以含导线包围盒是 16×6 = 96，多出右侧 +2 悬空宽度。",
      en: "Cells alone shrink to x≤14 (14×5=70), yet fixed wire W reaches x=16 at y=7 — making bbox_wire = 16×6 = 96 with a +2 overhang.",
    },
    reviewScene: "overhang",
    reviewCue: "wireOverhang",
  },
  {
    q: {
      zh: "2. 当两个单元的纵轴投影区间恰好端点相切（y_ov = 0，例如 A 占 [2,5]、B 占 [5,8]）时，一维 X 约束检查和完整二维 DRC 分别会怎么判？",
      en: "2. When two cells just touch in Y (y_ov = 0, e.g., A spans [2,5] and B spans [5,8]), how do 1D X-projection and full 2D DRC judge them?",
    },
    opts: [
      { zh: "两者都一定会触发 X 间距约束", en: "Both always trigger an X-spacing constraint" },
      { zh: "一维 X 约束不激活；但若 X 投影重叠，二维 Y 间距仍会判 y_gap = 0 违例", en: "1D X-check is inactive; if X-spans overlap, 2D Y-spacing still flags y_gap = 0 violation" },
      { zh: "无论横坐标如何，二维 DRC 也永远合法", en: "Full 2D DRC is always legal regardless of X coordinates" },
    ],
    ans: 1,
    why: {
      zh: "y_ov = 0 说明没有正的纵向重叠，横向约束不激活；但在完整二维检查里，只要 X 投影有重叠且 y_gap < min_gap（例如 0 < 1），依然会触发 Y 方向间距违例。",
      en: "y_ov = 0 skips the X check, but in full 2D DRC any positive X-overlap with y_gap < min_gap (0 < 1) still fails Y-spacing.",
    },
    reviewScene: "projection",
    reviewCue: "touchY5",
  },
  {
    q: {
      zh: "3. 已知单元 A 位于 [0, 2, 4, 5]（宽 w_A = 4），且与 B 在纵轴正重叠。若最小间距 d_min = 1，要求 B 严格在 A 右侧，写成左下角坐标不等式是什么？",
      en: "3. Cell A is at [0, 2, 4, 5] (w_A = 4) and overlaps B in Y. With d_min = 1 and B strictly to the right of A, what is the linear inequality on lower-left coordinates?",
    },
    opts: [
      { zh: "x0_B − x0_A ≥ 4", en: "x0_B − x0_A ≥ 4" },
      { zh: "x0_B − x0_A ≥ 5", en: "x0_B − x0_A ≥ 5" },
      { zh: "x0_B − x0_A ≤ 5", en: "x0_B − x0_A ≤ 5" },
    ],
    ans: 1,
    why: {
      zh: "x0_B − (x0_A + w_A) ≥ d_min，即 x0_B − x0_A ≥ w_A + d_min = 4 + 1 = 5。这正是第 02 课约束图有向边权重的由来。",
      en: "x0_B − (x0_A + w_A) ≥ d_min rearranges to x0_B − x0_A ≥ w_A + d_min = 4 + 1 = 5 — the exact edge weight in Lesson 02.",
    },
    reviewScene: "spacing",
    reviewCue: "ineqBridge",
  },
  {
    q: {
      zh: "4. 当 A=[0,2,4,5]、B=[3,2,7,5] 时，有符号水平间距 g_x(A,B) 等于多少？它表达什么物理意义？",
      en: "4. For A=[0,2,4,5] and B=[3,2,7,5], what is the signed horizontal gap g_x(A,B) and what does it mean?",
    },
    opts: [
      { zh: "g_x = 0，代表刚好贴边", en: "g_x = 0, exact edge touch" },
      { zh: "g_x = 1，代表仍合法", en: "g_x = 1, still legal" },
      { zh: "g_x = −1，代表两单元已在横向物理重叠 1 格", en: "g_x = −1, physical horizontal overlap of 1 unit" },
    ],
    ans: 2,
    why: {
      zh: "重叠时取 −min(x1_A − x0_B, x1_B − x0_A) = −1，负值直接区分“刚好贴死(0)”与“物理穿透(−1)”。",
      en: "Signed gap returns −min(x1_A − x0_B, x1_B − x0_A) = −1, distinguishing touch (0) from overlap (−1).",
    },
    reviewScene: "spacing",
    reviewCue: "slideOverlap",
  },
  {
    q: {
      zh: "5. 在 2.5D 叠层预览里把 M1 导线 W 向上抬高展示，但它对二维平面包围盒的贡献应该如何计算？",
      en: "5. In the 2.5D layer peek where M1 wire W is elevated visually, how should W contribute to the 2D bounding box?",
    },
    opts: [
      { zh: "按它飘起后的屏幕视觉高度计算", en: "By its visually elevated screen Y coordinate" },
      { zh: "仍按它真实平面坐标 (4,7)→(16,7) 的垂直投影计算", en: "By its true planar footprint (4,7)→(16,7) projected straight down" },
      { zh: "只要分层展示，导线就不再占用任何面积", en: "Once shown on another layer, wires occupy zero area" },
    ],
    ans: 1,
    why: {
      zh: "2.5D 抬高仅用于看清叠层与通孔关系，所有几何公式与包围盒（bbox_wire）都必须严格依据底平面的真实二维坐标投影。",
      en: "2.5D elevation only clarifies metal stack and vias; every bbox and DRC calculation still uses the true 2D planar footprint.",
    },
    reviewScene: "layers",
    reviewCue: "explode",
  },
];

export function mountQuiz(root, getLang, onReview) {
  const LETTERS = "ABCDEFGH";
  function render() {
    const lang = getLang();
    const en = lang === "en";
    root.innerHTML = QUIZ.map((item, idx) =>
      `<article class="quiz-item" data-i="${idx}">` +
      `<p class="quiz-q">${item.q[lang]}</p>` +
      `<div class="quiz-opts">${item.opts.map((o, j) => `<button type="button" data-j="${j}"><span class="q-let">${LETTERS[j]}</span><span>${o[lang]}</span></button>`).join("")}</div>` +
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
          fb.querySelector(".quiz-rev")?.addEventListener("click", (e) => {
            e.preventDefault();
            onReview?.(item.reviewScene, item.reviewCue);
          });
        });
      });
    });
  }
  render();
  return { refresh: render };
}
