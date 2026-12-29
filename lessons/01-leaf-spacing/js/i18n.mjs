export const UI = {
  zh: {
    brand: "Layout Compaction · 第 01 课",
    navWatch: "01 讲解", navLab: "02 实验", navQuiz: "03 自测",
    eyebrow: "LAYOUT COMPACTION · LESSON 01",
    h1: "叶单元、包围盒与间距规则",
    lead: "在动手压缩前，先把版图里的矩形坐标、2.5D 叠层、两种包围盒口径和纵轴投影间距规则看清。",
    byline: "统一重制（paper-ink 连续矢量 + 双语解耦音轨）· 讲解思路与叠层视角改编自 muranfei (Lab 02–03)",
    facts: [["示例", "tiny_compact (3 单元 + 1 线)"], ["口径", "仅单元 20×5 / 含线 20×6"], ["规则", "min_gap = 1"], ["自测", "4 题"]],
    tabChapters: "章节", tabTranscript: "字幕稿", tabNotes: "笔记",
    whatifTitle: "关键瞬时跳转",
    whatifs: [
      { key: "layers", label: "2.5D 叠层展开" },
      { key: "bbox", label: "两种包围盒口径" },
      { key: "spacing", label: "贴死违例瞬间" }
    ],
    notePlaceholder: "记下本课笔记（保存在当前浏览器）…",
    noteStamp: "插入当前时间戳",
    labKicker: "02 动手实验 · DIRECT MANIPULATION",
    labH2: "拖动单元 B，观察投影、间距与包围盒口径",
    labLead: "尝试把 B 左滑到 x=5（极限合法）与 x=4（贴死违例），再抬高到 y=6 看纵轴投影如何脱开。",
    labReset: "重置示例", labCodeSum: "查看参考 Python 与当前状态 JSON",
    chkWire: "包围盒计入导线 W", chk3d: "2.5D 叠层预览",
    quizH2: "03 随堂自测", quizSub: "点击选项即时判分，并可一键回看对应动画章节。"
  },
  en: {
    brand: "Layout Compaction · Lesson 01",
    navWatch: "01 Watch", navLab: "02 Lab", navQuiz: "03 Quiz",
    eyebrow: "LAYOUT COMPACTION · LESSON 01",
    h1: "Leaf Cells, Bounding Box & Spacing Rules",
    lead: "Before compacting anything, pin down exact rectangle coordinates, M1 layer separation, honest bbox rules, and Y-projection spacing checks.",
    byline: "Unified rebuild (paper-ink vector + decoupled narration) · Pedagogy adapted from muranfei (Lab 02–03)",
    facts: [["Example", "tiny_compact (3 cells + 1 wire)"], ["BBox", "cell 20×5 / wire 20×6"], ["Rule", "min_gap = 1"], ["Quiz", "4 items"]],
    tabChapters: "Chapters", tabTranscript: "Transcript", tabNotes: "Notes",
    whatifTitle: "Jump to key moment",
    whatifs: [
      { key: "layers", label: "2.5D layer peek" },
      { key: "bbox", label: "Two bbox rules" },
      { key: "spacing", label: "Touching violation" }
    ],
    notePlaceholder: "Jot down notes (stored locally in your browser)…",
    noteStamp: "Insert timestamp",
    labKicker: "02 HANDS-ON LAB",
    labH2: "Move Cell B to Test Projection, Gap & BBox",
    labLead: "Slide B to x=5 (tight legal limit) and x=4 (touching violation), then lift it to y=6 to see Y-overlap drop to zero.",
    labReset: "Reset", labCodeSum: "Inspect reference Python & live state JSON",
    chkWire: "Include wire W in bbox", chk3d: "2.5D layer peek",
    quizH2: "03 Quick Check", quizSub: "Instant feedback with one-click jump back to the matching animation."
  }
};
