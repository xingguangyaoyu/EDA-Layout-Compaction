export const QUIZ = [
  {
    q: { zh: "1. 在讲解算例里，单元 B 顶部升到 y = 8，导线原在 y = 7（min_gap = 1）。绕过 B 所需抬高量 Δy = 2，新增的曼哈顿线长代价是多少？", en: "1. In the lecture example, B rises to top y = 8 while the wire sits at y = 7 (min_gap = 1). With detour Δy = 2, what is the extra Manhattan wirelength?" },
    opts: [{ zh: "2（只算抬起一侧）", en: "2 (rising edge only)" }, { zh: "4（上折 +2 与下折 +2，共 2·Δy）", en: "4 (rise +2 and drop +2, total 2·Δy)" }, { zh: "6（还会改变横跨长度）", en: "6 (also expands horizontal span)" }],
    ans: 1,
    why: { zh: "正交绕行只在水平起点与终点各引入一段竖直段，长度各为 Δy，因此总代价严格等于 2·Δy = 4（总长 10 → 14）。", en: "An orthogonal jog adds one rising and one falling vertical segment of height Δy each, giving exact penalty 2·Δy = 4 (WL 10 → 14)." },
    reviewScene: "tradeoff", reviewCue: "costFormula",
  },
  {
    q: { zh: "2. 压缩单元使总宽从 20 降到 14 后，若未修剪原本伸到 x = 16 的固定导线 W，会出现什么问题？", en: "2. After compacting cells from W = 20 to W = 14, what happens if fixed wire W (reaching x = 16) is not trimmed?" },
    opts: [{ zh: "产生 +2 右侧悬空，含导线包围盒宽度仍停在 16", en: "It leaves a +2 overhang, pinning bbox_wire width at 16" }, { zh: "导线会自动跟随单元收缩到 14", en: "The wire automatically snaps back to 14" }, { zh: "完全不影响面积与布线资源", en: "It has zero impact on area or routing tracks" }],
    ans: 0,
    why: { zh: "未修齐的 +2 悬空会把含导线包围盒宽卡在 16（16×6=96），修齐后才能真正降到 14（14×6=84）。", en: "Untrimmed overhang pins bbox_wire width at 16 (96); trimming right to x = 14 recovers true compacted footprint 84." },
    reviewScene: "overhang", reviewCue: "trimEnd",
  },
  {
    q: { zh: "3. 讲解算例的正交绕行折线顶点列表至少需要几个顶点来完整表达从 (4,7) 经 y=9 回到 (14,7) 的路径？", en: "3. How many vertices are needed to represent the lecture jog path from (4,7) over y = 9 back to (14,7)?" },
    opts: [{ zh: "3 个顶点", en: "3 vertices" }, { zh: "4 个顶点", en: "4 vertices" }, { zh: "5 个顶点：[(4,7), (4,9), (10,9), (10,7), (14,7)]", en: "5 vertices: [(4,7), (4,9), (10,9), (10,7), (14,7)]" }],
    ans: 2,
    why: { zh: "绕行段本身有 4 个角点 (4,7)-(4,9)-(10,9)-(10,7)，加上右端终点 (14,7) 共 5 个顶点，每相邻两点仅有一轴变化，保证严格正交。", en: "Four detour corners plus the right endpoint (14,7) yield 5 vertices, with every segment strictly horizontal or vertical." },
    reviewScene: "jog", reviewCue: "addDetour",
  },
  {
    q: { zh: "4. 在实验双障碍通道中（K1 顶 8、K2 顶 7，min_gap = 1），为什么 single-span（WL=24）比 dual-jog（WL=28）更优？", en: "4. In the dual-blocker lab (K1 top=8, K2 top=7, min_gap = 1), why does single-span (WL = 24) beat dual-jog (WL = 28)?" },
    opts: [{ zh: "因为 dual-jog 在 K1 与 K2 之间多下折又上折了一次，浪费了 2·(8−6) = 4 格竖直线长", en: "Because dual-jog dips back down between K1 and K2 and climbs again, wasting 4 vertical units" }, { zh: "因为 dual-jog 违反了间距规则", en: "Because dual-jog violates spacing rules" }, { zh: "因为 single-span 允许走斜线", en: "Because single-span uses diagonal segments" }],
    ans: 0,
    why: { zh: "K1 与 K2 之间只有 3 格宽，中途回落到 y=6 再爬上 y=8 多出 2+2 = 4 格额外线长，且增加两个拐角与通孔寄生风险。", en: "Dipping down to y = 6 between close blockers and climbing back to y = 8 wastes 2+2 = 4 Manhattan units and adds two extra corners." },
    reviewScene: "tradeoff", reviewCue: "costFormula",
  },
  {
    q: { zh: "5. 若真实芯片除了 2·Δy 曼哈顿线长外还要考虑电学延迟，插入弯折（jog）还会引入什么额外代价？", en: "5. Beyond the 2·Δy Manhattan length penalty, what real-chip electrical cost can wire jogs introduce?" },
    opts: [{ zh: "拐角寄生电容/电阻与潜在换层通孔电阻", en: "Corner parasitic R/C and potential via resistance if changing metal layers" }, { zh: "没有任何副作用", en: "Zero side effects" }, { zh: "自动消除所有时序违例", en: "Automatically clears all timing violations" }],
    ans: 0,
    why: { zh: "弯折越多，局部拥塞、拐角寄生与通孔压降/延迟越大；因此工程里只在必要处引入最少量合法弯折。", en: "Extra bends increase local congestion, parasitic capacitance, and via resistance, so compactors minimize jog count." },
    reviewScene: "tradeoff", reviewCue: "labPreview",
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
  render(); return { refresh: render };
}
