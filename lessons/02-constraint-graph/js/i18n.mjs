export const UI = {
  zh: {
    brand: "Layout Compaction · 第 02 课", navWatch: "01 讲解", navLab: "02 实验", navQuiz: "03 自测",
    eyebrow: "LAYOUT COMPACTION · LESSON 02", h1: "约束图建模",
    lead: "把每个单元拆成左右边界双节点，用尺寸、间距、锚点三类有向边把几何规则变成线性不等式，并等价化简到单节点图。",
    byline: "统一双语配音 · 建模思路改编自 stephQ-lab (Lab 04)",
    facts: [["节点", "8 个 (SRC/L/R/DST)"], ["边家族", "尺寸 / 间距 / 锚点"], ["故障反例", "漏边重叠 · 去尺寸压扁"], ["自测", "3 题"]],
    tabChapters: "章节", tabTranscript: "字幕稿", tabNotes: "笔记",
    whatifTitle: "关键反例直达", whatifs: [{ key: "families", label: "三类边分工" }, { key: "drop", label: "漏掉间距边" }, { key: "bridge", label: "化简为单节点" }],
    notePlaceholder: "记下本课笔记…", noteStamp: "插入当前时间戳",
    labKicker: "02 动手实验 · FAULT INJECTION", labH2: "开关边家族与漏边反例，看求解结果如何失真",
    labLead: "尝试关掉尺寸边（观察零宽塌缩）、删掉 R_A→L_B（观察非法重叠），或增大 min_gap 到 2。",
    labReset: "重置完整图", labCodeSum: "查看参考 Python 与当前状态 JSON",
    chkSize: "保留尺寸边 (L_i → R_i)", chkSpace: "保留间距边 (R_i → L_j)", chkDrop: "故意漏掉 R_A → L_B",
    quizH2: "03 随堂自测", quizSub: "点击选项即时判分，并可一键回看对应动画章节。"
  },
  en: {
    brand: "Layout Compaction · Lesson 02", navWatch: "01 Watch", navLab: "02 Lab", navQuiz: "03 Quiz",
    eyebrow: "LAYOUT COMPACTION · LESSON 02", h1: "Constraint Graph Modeling",
    lead: "Split each cell into L/R boundary nodes, encode size, spacing, and anchor rules as directed edges, and reduce cleanly to single-node form.",
    byline: "Unified bilingual narration · Modeling pedagogy adapted from stephQ-lab (Lab 04)",
    facts: [["Nodes", "8 (SRC/L/R/DST)"], ["Families", "size / space / anchor"], ["Faults", "drop edge · collapse"], ["Quiz", "3 items"]],
    tabChapters: "Chapters", tabTranscript: "Transcript", tabNotes: "Notes",
    whatifTitle: "Jump to counterexample", whatifs: [{ key: "families", label: "3 edge families" }, { key: "drop", label: "Dropped edge" }, { key: "bridge", label: "Single-node bridge" }],
    notePlaceholder: "Jot down notes…", noteStamp: "Insert timestamp",
    labKicker: "02 HANDS-ON LAB · FAULT INJECTION", labH2: "Toggle Edge Families & Inject a Missing Edge",
    labLead: "Turn off size edges (watch cells collapse to 0), drop R_A→L_B (trigger overlap), or raise min_gap to 2.",
    labReset: "Reset full graph", labCodeSum: "Inspect reference Python & live state JSON",
    chkSize: "Keep size edges (L_i → R_i)", chkSpace: "Keep spacing edges (R_i → L_j)", chkDrop: "Drop edge R_A → L_B",
    quizH2: "03 Quick Check", quizSub: "Instant feedback with one-click jump back to the matching scene."
  }
};
