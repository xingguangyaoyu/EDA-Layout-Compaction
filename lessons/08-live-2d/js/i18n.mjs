export const UI = {
  zh: {
    brand: "Layout Compaction · 第 08 课", navWatch: "01 讲解", navLab: "02 实验", navQuiz: "03 自测",
    eyebrow: "LAYOUT COMPACTION · LESSON 08", h1: "2D 活图重算与冗余边裁剪",
    lead: "证明为什么删掉被更长路径支配的传递冗余边后坐标纹丝不动，并在 6 单元活图沙盒里拖动高度实时联动整张约束图。",
    byline: "统一双语配音 · 活图思想改编自 FanqinZeng (Lab 09, MIT)",
    facts: [["沙盒", "6 单元多行"], ["核心", "传递边裁剪"], ["交互", "活图联动重算"], ["自测", "2 题"]],
    tabChapters: "章节", tabTranscript: "字幕稿", tabNotes: "笔记",
    whatifTitle: "关键瞬时跳转", whatifs: [{ key: "prune", label: "传递边裁剪证明" }, { key: "live", label: "移 B 联动重算" }],
    notePlaceholder: "记下本课笔记…", noteStamp: "插入当前时间戳",
    labKicker: "02 活图沙盒 · LIVE DAG RECOMPUTE", labH2: "移动 B 与 E 高度，切换传递边裁剪",
    labLead: "观察橙色虚线冗余边如何随位置变化，开启裁剪后确认总宽度与所有坐标完全不变。",
    labReset: "重置沙盒", labCodeSum: "查看参考 Python 与当前状态 JSON",
    chkPrune: "裁剪传递冗余边（保留虚线提示）", quizH2: "03 随堂自测", quizSub: "点击选项即时判分，并可一键回看对应动画章节。"
  },
  en: {
    brand: "Layout Compaction · Lesson 08", navWatch: "01 Watch", navLab: "02 Lab", navQuiz: "03 Quiz",
    eyebrow: "LAYOUT COMPACTION · LESSON 08", h1: "Live Graph Recompute & Transitive Pruning",
    lead: "Prove why removing dominated transitive edges preserves every coordinate, and drag cell heights in a 6-cell live-graph sandbox.",
    byline: "Unified bilingual narration · Adapted from FanqinZeng (Lab 09, MIT)",
    facts: [["Sandbox", "6 cells, 2 rows"], ["Core", "transitive pruning"], ["Live", "real-time DAG"], ["Quiz", "2 items"]],
    tabChapters: "Chapters", tabTranscript: "Transcript", tabNotes: "Notes",
    whatifTitle: "Jump to moment", whatifs: [{ key: "prune", label: "Pruning proof" }, { key: "live", label: "Live move B" }],
    notePlaceholder: "Jot down notes…", noteStamp: "Insert timestamp",
    labKicker: "02 LIVE SANDBOX · DAG RECOMPUTE", labH2: "Move B & E Vertically and Toggle Transitive Pruning",
    labLead: "Watch dashed amber redundant edges update live, then prune them and verify identical width.",
    labReset: "Reset sandbox", labCodeSum: "Inspect reference Python & live state JSON",
    chkPrune: "Prune redundant transitive edges", quizH2: "03 Quick Check", quizSub: "Instant feedback with one-click jump back to the matching scene."
  }
};
