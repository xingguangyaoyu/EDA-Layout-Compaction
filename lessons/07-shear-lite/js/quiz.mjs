import { UI } from "./i18n.mjs";

export const QUIZ = [
  {
    q: { zh: "1. 在官方 shear_channel_lite(data, x_lo, x_hi, Δy) 中，判定跳过对象的条件是什么？", en: "1. In shear_channel_lite(data, x_lo, x_hi, Δy), when is an object skipped?" },
    opts: [
      { zh: "x1 ≤ x_lo 或 x0 ≥ x_hi（严格开区间）", en: "x1 ≤ x_lo or x0 ≥ x_hi (strict open band)" },
      { zh: "x1 < x_lo 或 x0 > x_hi（闭区间含端点）", en: "x1 < x_lo or x0 > x_hi (closed band)" },
      { zh: "只有当对象完全落在窗口内部时才移动", en: "Only objects wholly inside the band move" }
    ],
    ans: 0,
    why: {
      zh: "源码使用严格开区间：只要与 (x_lo, x_hi) 有正重叠就会移动，恰好相切于端点则跳过。",
      en: "The reference checks x1 <= x_lo or x0 >= x_hi — touching an endpoint is skipped, any positive overlap moves."
    },
    reviewScene: "hit-rule"
  },
  {
    q: { zh: "2. 对 tiny_compact 执行 shear_channel_lite(data, 7, 13, +1)，moved 是什么？", en: "2. Running shear_channel_lite(data, 7, 13, +1) on tiny_compact yields moved = ?" },
    opts: [
      { zh: '["B"]', en: '["B"]' },
      { zh: '["B", "W"]', en: '["B", "W"]' },
      { zh: '["A", "B", "W"]', en: '["A", "B", "W"]' }
    ],
    ans: 1,
    why: {
      zh: "导线 W 的横向区间是 [4, 16]，完整跨过 (7, 13)，因此与 B 一起上移到 y = 8。",
      en: "Wire W spans [4, 16], cutting straight across (7, 13), so it shifts up to y = 8 alongside B."
    },
    reviewScene: "wire-surprise"
  },
  {
    q: { zh: "3. 把窗口取在 [12, 16]（恰贴 B 的右边界 x1=12 与 C 的左边界 x0=16），哪些对象会移动？", en: "3. With band [12, 16] (touching B's x1=12 and C's x0=16), what moves?" },
    opts: [
      { zh: "B、W 和 C 全部移动", en: "B, W, and C" },
      { zh: "只有导线 W 移动", en: "Only wire W" },
      { zh: "没有任何对象移动", en: "Nothing moves" }
    ],
    ans: 1,
    why: {
      zh: "因开区间不含端点，B (x1=12) 和 C (x0=16) 均被跳过，只有跨过 [12, 16] 的导线 W 会移动。",
      en: "Because endpoints are excluded, B (x1=12) and C (x0=16) stay put — only W moves."
    },
    reviewScene: "legality"
  },
  {
    q: { zh: "4. 为什么每次执行 shear_channel_lite 后都必须重新检查间距合法性？", en: "4. Why must legality be re-checked after every shear_channel_lite call?" },
    opts: [
      { zh: "因为函数会随机修改单元宽度", en: "Because it randomly resizes cells" },
      { zh: "因为刚体平移可能撞上相邻单元或越界，且不会自动插导线弯折", en: "Because rigid shifts may collide, leave bounds, and do not auto-jog wires" },
      { zh: "因为只移动 X 坐标而 Y 不变", en: "Because only X coordinates change" }
    ],
    ans: 1,
    why: {
      zh: "教学版剪切只做刚体纵向平移，不自动校验新间隙或维护连通弯折。",
      en: "The lite API performs a rigid vertical shift without enforcing spacing or inserting jogs."
    },
    reviewScene: "legality"
  }
];

export function mountQuiz(root, getLang, onReview) {
  const picked = {};
  function render() {
    const lang = getLang();
    const s = UI[lang] || UI.zh;
    root.innerHTML = QUIZ.map((item, qi) => {
      const p = picked[qi];
      const ok = p === item.ans;
      return `<div class="quiz-item">
        <p class="quiz-q">${item.q[lang]}</p>
        <div class="quiz-opts">
          ${item.opts.map((op, oi) => {
            const cls = p === oi ? (oi === item.ans ? "is-ok" : "is-bad") : "";
            return `<button type="button" class="quiz-opt ${cls}" data-q="${qi}" data-o="${oi}">${op[lang]}</button>`;
          }).join("")}
        </div>
        ${p !== undefined ? `<p class="quiz-why ${ok ? "ok" : "bad"}">${item.why[lang]} <button type="button" class="quiz-review" data-scene="${item.reviewScene}">${s.reviewBtn}</button></p>` : ""}
      </div>`;
    }).join("");

    root.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        picked[Number(btn.dataset.q)] = Number(btn.dataset.o);
        render();
      });
    });
    root.querySelectorAll(".quiz-review").forEach((btn) => {
      btn.addEventListener("click", () => onReview(btn.dataset.scene));
    });
  }
  return { render };
}
