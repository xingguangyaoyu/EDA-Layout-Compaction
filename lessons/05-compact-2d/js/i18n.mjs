export const UI = {
  zh: {
    brand: "Layout Compaction · 第 05 课", navWatch: "01 讲解", navLab: "02 实验", navQuiz: "03 自测",
    eyebrow: "LAYOUT COMPACTION · LESSON 05", h1: "二维顺序压缩（X→Y vs Y→X）",
    lead: "并排对比两趟顺序压缩：为什么第二趟前必须重建约束图、为什么顺序敏感且窄不等于小，以及漏边故障演示。",
    byline: "统一双语配音 · 对比思路改编自 Su3037 (Lab 07, MIT)",
    facts: [["策略", "X→Y vs Y→X"], ["初始", "13×9 = 117"], ["反例", "漏边静默重叠"], ["自测", "2 题"]],
    tabChapters: "章节", tabTranscript: "字幕稿", tabNotes: "笔记",
    whatifTitle: "关键反例直达", whatifs: [{ key: "xy", label: "第 2 趟重建图" }, { key: "yx", label: "X→Y vs Y→X" }, { key: "fault", label: "漏掉 C-A 边" }],
    notePlaceholder: "记下本课笔记…", noteStamp: "插入当前时间戳",
    labKicker: "02 并排实验 · ORDER & FAULT INJECTION", labH2: "同步步进 X→Y 与 Y→X，并注入漏边故障",
    labLead: "点“初始 / 第 1 趟 / 第 2 趟”同步观察两侧变形；勾选漏掉 C-A 边看静默重叠如何发生。",
    labReset: "重置终态", labCodeSum: "查看参考 Python 与当前状态 JSON",
    chkDrop: "故障注入：漏掉 C-A 交叉边", quizH2: "03 随堂自测", quizSub: "点击选项即时判分，并可一键回看对应动画章节。"
  },
  en: {
    brand: "Layout Compaction · Lesson 05", navWatch: "01 Watch", navLab: "02 Lab", navQuiz: "03 Quiz",
    eyebrow: "LAYOUT COMPACTION · LESSON 05", h1: "2D Sequential Compaction (X→Y vs Y→X)",
    lead: "Race X→Y against Y→X side by side, see why Pass 2 must rebuild constraints, and trigger silent overlap by dropping a cross edge.",
    byline: "Unified bilingual narration · Adapted from Su3037 (Lab 07, MIT)",
    facts: [["Compare", "X→Y vs Y→X"], ["Base", "13×9 = 117"], ["Fault", "missing cross edge"], ["Quiz", "2 items"]],
    tabChapters: "Chapters", tabTranscript: "Transcript", tabNotes: "Notes",
    whatifTitle: "Jump to counterexample", whatifs: [{ key: "xy", label: "Pass 2 rebuild" }, { key: "yx", label: "X→Y vs Y→X" }, { key: "fault", label: "Drop C-A edge" }],
    notePlaceholder: "Jot down notes…", noteStamp: "Insert timestamp",
    labKicker: "02 SIDE-BY-SIDE LAB · FAULT INJECTION", labH2: "Step X→Y & Y→X Together and Inject a Missing Edge",
    labLead: "Step through Base / Pass 1 / Final, then toggle dropping C-A to watch silent overlap appear.",
    labReset: "Reset final", labCodeSum: "Inspect reference Python & live state JSON",
    chkDrop: "Fault: drop C-A cross edge", quizH2: "03 Quick Check", quizSub: "Instant feedback with one-click jump back to the matching scene."
  }
};
