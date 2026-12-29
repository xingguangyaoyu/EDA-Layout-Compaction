export const UI = {
  zh: {
    brand: "Layout Compaction · 第 04 课", navWatch: "01 讲解", navLab: "02 实验", navQuiz: "03 自测",
    eyebrow: "LAYOUT COMPACTION · LESSON 04", h1: "一维压缩（X 轴单趟）",
    lead: "逐块沿 X 轴左推，看间距饱和到 min_gap、第二趟零位移不动点、固定模块 Pin 阻挡链与 Y 坐标不变性。",
    byline: "统一双语配音 · 讲解思路改编自 Capeur (Lab 06)",
    facts: [["压缩", "20 → 14 (−30%)"], ["不动点", "第 2 趟 Δ = 0"], ["Pin B", "20 → 17"], ["自测", "3 题"]],
    tabChapters: "章节", tabTranscript: "字幕稿", tabNotes: "笔记",
    whatifTitle: "关键瞬时跳转", whatifs: [{ key: "fixed", label: "第二趟不动点" }, { key: "pin", label: "钉死 B 阻挡 C" }, { key: "yinv", label: "Y 坐标不变性" }],
    notePlaceholder: "记下本课笔记…", noteStamp: "插入当前时间戳",
    labKicker: "02 动手实验 · PIN & FIXED-POINT", labH2: "调节 min_gap 与固定 Pin，亲手跑第二趟验证不动点",
    labLead: "勾选 Pin B 看总宽如何从 14 升到 17；把 min_gap 调到 4 感受零余量；点“运行第 2 趟”验证幂等性。",
    labReset: "重置示例", labCodeSum: "查看参考 Python 与当前状态 JSON",
    chkPinA: "固定 A (x=0)", chkPinB: "固定 B (x=8)", btnPass2: "运行第 2 趟（验证不动点）",
    quizH2: "03 随堂自测", quizSub: "点击选项即时判分，并可一键回看对应动画章节。"
  },
  en: {
    brand: "Layout Compaction · Lesson 04", navWatch: "01 Watch", navLab: "02 Lab", navQuiz: "03 Quiz",
    eyebrow: "LAYOUT COMPACTION · LESSON 04", h1: "1D X-Axis Compaction",
    lead: "Sweep cells left along X, verify saturated gaps and fixed-point idempotence, lock pins, and confirm Y invariance.",
    byline: "Unified bilingual narration · Pedagogy adapted from Capeur (Lab 06)",
    facts: [["Compact", "20 → 14 (−30%)"], ["Fixed pt", "Pass 2 Δ = 0"], ["Pin B", "20 → 17"], ["Quiz", "3 items"]],
    tabChapters: "Chapters", tabTranscript: "Transcript", tabNotes: "Notes",
    whatifTitle: "Jump to moment", whatifs: [{ key: "fixed", label: "Pass 2 fixed pt" }, { key: "pin", label: "Pin B blocks C" }, { key: "yinv", label: "Y invariance" }],
    notePlaceholder: "Jot down notes…", noteStamp: "Insert timestamp",
    labKicker: "02 HANDS-ON LAB · PIN & FIXED-POINT", labH2: "Tune min_gap, Lock Pins & Run Pass 2",
    labLead: "Lock Pin B to watch width jump 14 → 17, raise min_gap to 4 for zero savings, and run Pass 2 to confirm Δ=0.",
    labReset: "Reset", labCodeSum: "Inspect reference Python & live state JSON",
    chkPinA: "Pin A (x=0)", chkPinB: "Pin B (x=8)", btnPass2: "Run Pass 2 (verify Δ=0)",
    quizH2: "03 Quick Check", quizSub: "Instant feedback with one-click jump back to the matching scene."
  }
};
