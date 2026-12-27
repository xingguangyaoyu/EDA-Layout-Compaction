// Checkpoint questions for the four films, and the small compaction model in the "Try it" panel.
// Every position, constraint, bound and metric the panel shows comes from domain.js (the same code as the lab).
// The panel works on its own copy of a scene; it never changes the film or the main lab.
import {compact2d, stateAtOp, sceneLayout, clone, legacyAxis, legacyPython2d, compactStale, compactRepeat, checkLayout, metrics, fmtEdge, edgeId, ORIGIN_NODE, AXIS_NAME} from './domain.js';
import {Board, extentOf, escapeText as E} from './board.js';

const t2 = (zh, en) => ({zh, en});

// after: the cue whose end is the pause point. answer: index of the correct option. `check` lets
// tests/checkpoints.test.mjs (and evaluate() below) recompute the answer from the model.
export const CHECKPOINTS = {
  story: [
    {id: 'exact', after: 's02', short: t2('恰好隔开 gap，合法吗？', 'Exactly gap apart: legal?'),
      q: t2('gap = 1。A 占 x ∈ [0, 2]，B 占 x ∈ [3, 5]，两者在同一行。这一对合法吗？', 'gap = 1. A spans x ∈ [0, 2] and B spans x ∈ [3, 5], in the same row. Is the pair legal?'),
      options: [t2('合法', 'Legal'), t2('不合法：要隔开大于 1', 'Illegal: they must be more than 1 apart'), t2('不合法：它们重叠了', 'Illegal: they overlap')], answer: 0, check: {kind: 'legal', scene: 'exact', options: [true, 'strict', false]},
      hints: [null, t2('规则是“至少隔开 gap”：2 + 1 ≤ 3 成立。', 'The rule is "at least gap apart": 2 + 1 ≤ 3 holds.'), t2('A 在 2 结束，B 从 3 开始：中间有 1 的空。', 'A ends at 2 and B starts at 3: there is a space of 1.')],
      explain: t2('A 的右边 2 加 gap 1 等于 3，不超过 B 的左边 3：恰好等于也合法。', 'A\'s right side 2 plus gap 1 is 3, not beyond B\'s left side 3: exactly equal is legal.'),
      try: {title: t2('改间距或移动 B，看合法性怎么变', 'Change the gap or move B and watch legality'), scene: 'exact', controls: ['gap', 'move']}},
    {id: 'order', after: 's09', short: t2('先 Y 后 X 的面积', 'Area with Y first'),
      q: t2('三个 2 × 2 单元，先 X 后 Y 得到 5 × 5 = 25。换成先 Y 后 X，最终面积是多少？', 'Three 2 × 2 cells: X then Y gives 5 × 5 = 25. With Y then X, what is the final area?'),
      options: [t2('16', '16'), t2('25', '25'), t2('20', '20'), t2('30', '30')], answer: 0, check: {kind: 'area', scene: 'order', order: 'yx', options: [16, 25, 20, 30]},
      hints: [null, t2('顺序会改变哪些单元对需要约束。', 'The order changes which pairs need a constraint.'), t2('20 是先 Y 那一遍之后（10 × 2）的面积，还没做 X。', '20 is the area after the Y pass alone (10 × 2), before X.'), t2('30 是先 X 那一遍之后的面积。', '30 is the area after the X pass of XY.')],
      explain: t2('先 Y：三个单元都落到 y = 0；再 X：排成一行 8 × 2 = 16。比 XY 的 25 小，但更宽。', 'Y first: all three drop to y = 0; then X lines them up: 8 × 2 = 16. Smaller than XY\'s 25, but wider.'),
      try: {title: t2('在 XY 和 YX 之间切换，逐步执行', 'Switch between XY and YX and step through'), scene: 'order', controls: ['order', 'step']}},
    {id: 'missed', after: 's10', short: t2('漏掉 A → C 会怎样？', 'What if A → C is missing?'),
      q: t2('建 X 图时只加了 A → B，漏掉了 A → C。X 步之后，C 的 x 是多少？', 'Building the X graph adds only A → B and misses A → C. After the X pass, what is C\'s x?'),
      options: [t2('0', '0'), t2('5', '5'), t2('10', '10')], answer: 0, check: {kind: 'legacyX', scene: 'missed', id: 'C', options: [0, 5, 10]},
      hints: [null, t2('5 是有 A → C 这条边时的结果。', '5 is the result WITH the edge A → C.'), t2('10 是 C 原来的位置：它没有任何约束挡着。', '10 is where C started: nothing holds it there.')],
      explain: t2('没有任何边指向 C，它的下界只来自原点：x = 0，压在 A 上。更窄，但不合法。', 'No edge points to C, so its only bound is the origin: x = 0, on top of A. Narrower, but illegal.'),
      try: {title: t2('打开“源代码的 break”，比较 C 的位置', 'Turn on "source break" and compare C\'s position'), scene: 'missed', controls: ['legacy', 'step']}},
  ],
  concise: [
    {id: 'qx', after: 'k03', short: t2('Q 推到哪里？', 'Where does Q go?'),
      q: t2('P 在 x = 0（宽 2），Q 在 x = 5，同一行，gap = 1。X 步之后 Q 的 x 是多少？', 'P is at x = 0 (width 2), Q at x = 5, in the same row, gap = 1. After the X pass, what is Q\'s x?'),
      options: [t2('3', '3'), t2('2', '2'), t2('5', '5'), t2('4', '4')], answer: 0, check: {kind: 'pos', scene: 'two', pass: 0, id: 'Q', field: 'x', options: [3, 2, 5, 4]},
      hints: [null, t2('2 是贴着 P，没有留 gap。', '2 touches P and leaves no gap.'), t2('5 是原来的位置：压缩会把它往左推。', '5 is where it started: compaction pushes it left.'), t2('x_Q ≥ 0 + 2 + 1：取最小的可行值。', 'x_Q ≥ 0 + 2 + 1: take the smallest feasible value.')],
      explain: t2('x_Q ≥ x_P + w_P + gap = 0 + 2 + 1 = 3。最长路径取最小的可行值 3。', 'x_Q ≥ x_P + w_P + gap = 0 + 2 + 1 = 3. The longest path takes the smallest feasible value, 3.'),
      try: {title: t2('改间距，单步看 Q 的下界', 'Change the gap and step through Q\'s bound'), scene: 'two', controls: ['gap', 'step']}},
    {id: 'pairs', after: 'k04', short: t2('哪几对要约束？', 'Which pairs need a constraint?'),
      q: t2('A [0,4]×[0,4]，B [6,8]×[0,1]，C [10,12]×[3,4]，gap = 1。X 步需要哪些单元之间的约束？', 'A [0,4]×[0,4], B [6,8]×[0,1], C [10,12]×[3,4], gap = 1. Which cell-to-cell constraints does the X pass need?'),
      options: [t2('A → B 和 A → C', 'A → B and A → C'), t2('只有 A → B', 'Only A → B'), t2('A → B、A → C、B → C', 'A → B, A → C, B → C'), t2('A → B 和 B → C', 'A → B and B → C')], answer: 0, check: {kind: 'pairs', scene: 'missed', options: [['A>B', 'A>C'], ['A>B'], ['A>B', 'A>C', 'B>C'], ['A>B', 'B>C']]},
      hints: [null, t2('这正是源代码 break 之后的结果：A 和 C 在 Y 上也重叠。', 'That is exactly what the source\'s break produces: A and C also overlap in Y.'), t2('B 在 y ≤ 1，C 在 y ≥ 3：在 Y 上已经隔开 2。', 'B is at y ≤ 1, C at y ≥ 3: already 2 apart in Y.'), t2('看 A 和 C 在 Y 上是否重叠。', 'Check whether A and C overlap in Y.')],
      explain: t2('A–B、A–C 在 Y 上重叠，需要 X 边；B–C 在 Y 上隔开 2 ≥ 1，不需要。', 'A–B and A–C overlap in Y and need X edges; B–C are 2 ≥ 1 apart in Y and need none.'),
      try: {title: t2('移动 C，看哪些对需要边', 'Move C and watch which pairs need an edge'), scene: 'missed', controls: ['move', 'step']}},
    {id: 'height', after: 'k07', short: t2('Y 步之后的高度', 'Height after the Y pass'),
      q: t2('X 步之后 A、B、C 在 X 上两两隔开。在这个布局上重建 Y 图，Y 步之后包围盒高度是多少？', 'After the X pass, A, B and C are pairwise apart in X. Rebuilding the Y graph on this layout, what is the box height after the Y pass?'),
      options: [t2('5', '5'), t2('6', '6'), t2('3', '3'), t2('11', '11')], answer: 0, check: {kind: 'metric', scene: 'source', key: 'height', options: [5, 6, 3, 11]},
      hints: [null, t2('6 是源 Python 把导线 W 算进去时的初始高度。', '6 is the source Python\'s initial height with wire W included.'), t2('3 是 A、B 的高度；C 有 5 高。', '3 is A\'s and B\'s height; C is 5 tall.'), t2('单元之间没有 Y 边，它们不会叠起来。', 'There is no Y edge between cells, so they do not stack.')],
      explain: t2('Y 图里只有原点边：A、B、C 都落到 y = 0，高度 = C 的高度 5。', 'The Y graph has only origin edges: A, B and C all drop to y = 0, and the height is C\'s height, 5.'),
      try: {title: t2('逐步执行 Y 步，看下界', 'Step through the Y pass and watch the bounds'), scene: 'source', controls: ['step', 'order']}},
    {id: 'narrow', after: 'k12', short: t2('一样窄但重叠，算成功吗？', 'Just as narrow but overlapping: a success?'),
      q: t2('源代码的 break 版本在“漏边”例子里也得到宽度 7，和正确结果一样窄，但 A 和 C 重叠。它能算成功吗？', 'On the missed-edge example the source break version also reaches width 7, as narrow as the correct result, but A and C overlap. Does it count as a success?'),
      options: [t2('不能：不合法的结果不能算成功', 'No: an illegal result is never a success'), t2('能：宽度已经最小了', 'Yes: the width is already minimal'), t2('能：只要面积变小', 'Yes, as long as the area shrank')], answer: 0, check: {kind: 'illegalNarrow', options: [false, true, true]},
      hints: [null, t2('宽度只是一个数；先要合法。', 'Width is just a number; legality comes first.'), t2('面积变小同样不能抵消违规。', 'A smaller area does not excuse a violation either.')],
      explain: t2('独立检查器发现 A–C 太近：不合法。更小的数字不能代替合法性。', 'The independent checker finds A–C too close: illegal. A smaller number never replaces legality.'),
      try: {title: t2('打开“源代码的 break”，看检查结果', 'Turn on "source break" and read the check'), scene: 'missed', controls: ['legacy']}},
  ],
  advanced: [
    {id: 'pyh', after: 'a01', short: t2('源 Python 的初始高度', 'The source Python\'s initial height'),
      q: t2('只算单元时，源例子的初始高度是 5。源 Python 把导线 W（在 y = 7）也算进包围盒，它报的初始高度是多少？', 'Counting cells only, the source example starts 5 tall. The source Python also counts wire W (at y = 7). What initial height does it report?'),
      options: [t2('6', '6'), t2('5', '5'), t2('7', '7'), t2('10', '10')], answer: 0, check: {kind: 'legacyHeight', when: 'initial', options: [6, 5, 7, 10]},
      hints: [null, t2('5 是只算单元的高度。', '5 is the cells-only height.'), t2('包围盒从最低的 y 开始，不是从 0。', 'The box starts at the lowest y, not at 0.'), t2('10 是芯片边框的高度。', '10 is the chip outline\'s height.')],
      explain: t2('单元最低在 y = 1，W 在 y = 7：7 − 1 = 6。范围不同，数字就不同。', 'The lowest cell starts at y = 1 and W sits at y = 7: 7 − 1 = 6. A different scope gives a different number.'),
      try: {title: t2('看导线 W 和单元包围盒', 'Look at wire W and the cell box'), scene: 'source', controls: ['step']}},
    {id: 'rebuild', after: 'a05', short: t2('不重建会怎样？', 'What if we do not rebuild?'),
      q: t2('顺序 XY。若 Y 步沿用在输入上建的 Y 图（不重建），B 会落到 y = ?', 'Order XY. If the Y pass reuses the Y graph built on the input (no rebuild), where does B land?'),
      options: [t2('y = 0', 'y = 0'), t2('y = 3', 'y = 3'), t2('y = 4', 'y = 4')], answer: 0, check: {kind: 'staleY', scene: 'order', id: 'B', options: [0, 3, 4]},
      hints: [null, t2('3 是重建之后的正确结果。', '3 is the correct, rebuilt result.'), t2('4 是 B 原来的高度位置。', '4 is where B started.')],
      explain: t2('输入时 A、B 在 X 上隔开，输入上的 Y 图没有 A → B；X 之后它们在同一列，B 落到 0，压在 A 上。', 'On the input A and B were apart in X, so the input\'s Y graph has no A → B; after X they share a column and B drops to 0, onto A.'),
      try: {title: t2('打开“不重建 Y 图（错误）”比较', 'Turn on "do not rebuild Y (wrong)" and compare'), scene: 'order', controls: ['stale', 'step']}},
    {id: 'repeat', after: 'a07', short: t2('重复能找到 8 × 2 吗？', 'Does repeating find 8 × 2?'),
      q: t2('把 XY 一遍遍重复，直到没有单元再动。三个 2 × 2 的例子最后是多少？', 'Repeat XY until no cell moves. What does the three 2 × 2 example end with?'),
      options: [t2('仍是 5 × 5', 'Still 5 × 5'), t2('8 × 2', '8 × 2'), t2('5 × 2', '5 × 2')], answer: 0, check: {kind: 'repeat', scene: 'order', options: ['5x5', '8x2', '5x2']},
      hints: [null, t2('每一遍都保留当前的次序：B 已经在 A 上面。', 'Every pass keeps the current order: B is already above A.'), t2('5 × 2 会让三个单元在 X 上放不下。', '5 × 2 cannot hold three cells side by side.')],
      explain: t2('第 1 轮后是 5 × 5，第 2 轮没有单元移动：停在 5 × 5。重复不会改变已经确定的上下次序。', 'After round 1 it is 5 × 5 and round 2 moves nothing: it stays 5 × 5. Repeating does not undo an order that has been set.'),
      try: {title: t2('切换顺序、单步执行', 'Switch order and step through'), scene: 'order', controls: ['order', 'step']}},
  ],
  lab: [
    {id: 'stale', after: 'w05', short: t2('拖动之后，旧结果还能用吗？', 'After a drag, is the old result still valid?'),
      q: t2('在实验台拖动一个单元之后，之前算出的约束和下界还能直接用吗？', 'After dragging a cell in the lab, can the previously computed constraints and bounds still be used?'),
      options: [t2('不能：输入变了，要重新建图、重新求解', 'No: the input changed; rebuild and solve again'), t2('能：只移动了一个单元', 'Yes: only one cell moved'), t2('能：只要它仍然合法', 'Yes, as long as it is still legal')], answer: 0, check: {kind: 'staleAfterMove', scene: 'play', id: 'S', to: [2, 4], options: [true, false, false]},
      hints: [null, t2('一个单元移动，可能改变哪些对在另一轴上重叠。', 'Moving one cell can change which pairs overlap on the other axis.'), t2('合法的输入也需要它自己的约束图。', 'A legal input still needs its own constraint graph.')],
      explain: t2('例如把 S 下移到 (2, 4)：布局仍然合法，但 S 现在和 Q、R 在 Y 上重叠，X 图多出 S → Q、S → R 两条边（12 条变 14 条）。旧的图不再对应这个输入。', 'For example, move S down to (2, 4): the layout is still legal, but S now overlaps Q and R in Y, and the X graph gains S → Q and S → R (12 edges become 14). The old graph no longer matches the input.'),
      try: {title: t2('选中 S 向下移动两格，看约束数变化', 'Select S, move it down two steps and watch the constraint count'), scene: 'play', controls: ['move', 'step']}},
    {id: 'yxarea', after: 'w06', short: t2('先 Y 后 X 的面积', 'Area with Y first'),
      q: t2('实验台默认的六个单元：先 X 后 Y 的最终面积是 77。先 Y 后 X 呢？', 'The lab\'s default six cells: X then Y ends with area 77. And Y then X?'),
      options: [t2('77', '77'), t2('91', '91'), t2('110', '110'), t2('70', '70')], answer: 0, check: {kind: 'area', scene: 'play', order: 'yx', options: [77, 91, 110, 70]},
      hints: [null, t2('91 是先 Y 那一遍之后（13 × 7）的面积。', '91 is the area after the Y pass alone (13 × 7).'), t2('110 是 XY 的 X 那一遍之后的面积。', '110 is the area after the X pass of XY.'), t2('70 小于这个布局能达到的结果。', '70 is below what this layout reaches.')],
      explain: t2('这里两种顺序都得到 11 × 7 = 77。顺序“可能”改变结果，不是“一定”改变。', 'Here both orders give 11 × 7 = 77. The order CAN change the result; it does not always.'),
      try: {title: t2('切换顺序比较', 'Switch the order and compare'), scene: 'play', controls: ['order', 'step']}},
  ],
};

/** Recompute a checkpoint's correct option index from the model (used by tests and as a self-check). */
export function evaluate(check, FX) {
  const run = (sc, order = 'xy', over = {}) => compact2d(sceneLayout(FX[sc], over), {order: order.split('')});
  const pick = v => check.options.findIndex(o => JSON.stringify(o) === JSON.stringify(v));
  switch (check.kind) {
    case 'legal': return pick(checkLayout(FX[check.scene].cells, {reference: FX[check.scene].cells, gap: FX[check.scene].gap}).ok);
    case 'area': return pick(run(check.scene, check.order).metrics.final.area);
    case 'metric': return pick(run(check.scene, check.order ?? 'xy').metrics.final[check.key]);
    case 'pos': return pick(run(check.scene).passes[check.pass].cells.find(c => c.id === check.id)[check.field]);
    case 'pairs': return pick(run(check.scene).passes[0].graph.edges.filter(e => e.kind === 'sep').map(edgeId).sort());
    case 'legacyX': return pick(legacyAxis(FX[check.scene].cells, 'x', FX[check.scene].gap).cells.find(c => c.id === check.id).x);
    case 'legacyHeight': return pick(legacyPython2d(sceneLayout(FX.source))[check.when].height);
    case 'staleY': return pick(compactStale(sceneLayout(FX[check.scene]), ['x', 'y']).cells.find(c => c.id === check.id).y);
    case 'repeat': { const r = compactRepeat(sceneLayout(FX[check.scene])); const m = metrics(r.cells); return pick(`${m.width}x${m.height}`); }
    case 'illegalNarrow': { const sc = FX.missed, leg = legacyAxis(sc.cells, 'x', sc.gap); const notWider = metrics(leg.cells).width <= run('missed').passes[0].metrics.width; const ok = checkLayout(leg.cells, {reference: sc.cells, gap: sc.gap}).ok; return notWider ? pick(ok) : -1; }
    case 'staleAfterMove': {
      const a = run(check.scene).passes[0].graph.edges.map(edgeId).sort().join();
      const moved = FX[check.scene].cells.map(c => (c.id === check.id ? {...c, x: check.to[0], y: check.to[1]} : c));
      const r = compact2d({...sceneLayout(FX[check.scene]), cells: moved});
      if (!r.ok) return -1;
      const b = r.passes[0].graph.edges.map(edgeId).sort().join();
      return pick(a !== b);
    }
    default: return -1;
  }
}

const L = {
  zh: {order: '顺序', gap: '间距', step: '单步', back: '后退', end: '走完', restart: '从头', size: '宽 × 高 = 面积', legal: '合法', cons: '单元间约束', op: '当前步骤', none: '无', sel: '点一个单元选中，再用箭头移动它。', legacy: '源代码的 break（漏边，仅作对比）', stale: '不重建 Y 图（错误做法）', bad: '不合法', ok: '合法', invalid: '输入不合法：不压缩', moveBtn: '移动'},
  en: {order: 'order', gap: 'gap', step: 'step', back: 'back', end: 'finish', restart: 'restart', size: 'width × height = area', legal: 'legal', cons: 'cell constraints', op: 'current step', none: 'none', sel: 'Click a cell to select it, then move it with the arrows.', legacy: 'source break (missing edge, comparison only)', stale: 'do not rebuild Y (wrong)', bad: 'illegal', ok: 'legal', invalid: 'illegal input: not compacted', moveBtn: 'move'},
};
const OPS = {zh: {validate: '检查输入', copy: '复制', axis: '开始一遍', origin: '原点边', edge: '加边', skip: '跳过', topo: '拓扑排序', init: '初始化', relax: '松弛', apply: '移动', verify: '检查', done: '完成'},
  en: {validate: 'validate', copy: 'copy', axis: 'start pass', origin: 'origin edges', edge: 'add edge', skip: 'skip', topo: 'topological sort', init: 'initialise', relax: 'relax', apply: 'move', verify: 'check', done: 'done'}};

/** Mount the compaction model for one checkpoint into `el`. All numbers come from domain.js. */
export function createTryMount(fixtures) {
  return function mountTry(el, spec, lang) {
    const l = L[lang];
    const base = fixtures[spec.scene];
    const st = {order: 'xy', gap: base.gap, cells: clone(base.cells), step: null, sel: null, legacy: false, stale: false};
    const extent = extentOf(base);
    let alive = true;
    function render() {
      if (!alive) return;
      const lay = {...sceneLayout(base), gap: st.gap, cells: st.cells};
      const run = compact2d(lay, {order: st.order.split('')});
      let cells, partial = null, constraints = [], axis = 'x', status, nCons = 0, opTxt = '—', illegal = [];
      if (st.legacy) {
        cells = legacyAxis(st.cells, 'x', st.gap).cells;
        const chk = checkLayout(cells, {reference: st.cells, gap: st.gap});
        illegal = chk.illegal; status = chk.ok; opTxt = 'X (break)';
      } else if (st.stale && run.ok) {
        cells = compactStale(lay, st.order.split('')).cells;
        const chk = checkLayout(cells, {reference: st.cells, gap: st.gap});
        illegal = chk.illegal; status = chk.ok; opTxt = `${st.order.toUpperCase()} (stale)`;
      } else if (run.ok) {
        const part = stateAtOp(run, st.step === null ? Infinity : st.step);
        cells = part.cells; constraints = part.applied < part.pass ? part.built : []; axis = part.axis ?? 'x';
        partial = part.complete ? null : {k: part.k, n: part.of};
        status = part.check.ok; illegal = part.check.illegal;
        nCons = run.passes.reduce((s, p) => s + p.graph.edges.filter(e => e.kind === 'sep').length, 0);
        const o = part.op;
        opTxt = `${OPS[lang][o.op]}${o.axis ? ` ${AXIS_NAME[o.axis]}` : ''}${o.op === 'edge' ? ` ${fmtEdge(o.edge)} = ${o.edge.weight}` : o.op === 'relax' ? ` ${o.relax.u}→${o.relax.v}: ${o.relax.after}` : ''}`;
      } else {
        cells = st.cells; status = false; illegal = checkLayout(st.cells, {reference: st.cells, gap: st.gap}).illegal; opTxt = l.invalid;
      }
      const m = metrics(cells);
      const svg = Board({scene: {...base, gap: st.gap, cells: st.cells}, cells, ghost: st.cells, extent, constraints, axis, bbox: true, partial, illegal, hiCell: st.sel, invalid: !run.ok && !st.legacy}, {width: 340, height: 230, lang, compact: true, id: 'try-board', pickable: spec.controls.includes('move')});
      const c = spec.controls;
      el.innerHTML = `
        ${c.includes('order') ? `<div class="try-tabs" role="group" aria-label="${l.order}">${['xy', 'yx'].map(o => `<button type="button" data-o="${o}" aria-pressed="${o === st.order}">${o.toUpperCase()}</button>`).join('')}</div>` : ''}
        <div class="try-svg-wrap">${svg.replace('<svg ', '<svg class="try-svg" ')}</div>
        <div class="try-ctl">
          ${c.includes('gap') ? `<label>${l.gap} <button type="button" class="btn small" data-g="-1" aria-label="−">−</button> <b>${st.gap}</b> <button type="button" class="btn small" data-g="1" aria-label="+">+</button></label>` : ''}
          ${c.includes('step') ? `<span class="try-step"><button type="button" class="btn small" data-s="restart">${l.restart}</button><button type="button" class="btn small" data-s="back">${l.back}</button><button type="button" class="btn small" data-s="step">${l.step}</button><button type="button" class="btn small" data-s="end">${l.end}</button></span>` : ''}
          ${c.includes('move') ? `<span class="try-move">${['←', '→', '↑', '↓'].map((a, i) => `<button type="button" class="btn small" data-m="${i}" aria-label="${l.moveBtn} ${a}"${st.sel ? '' : ' disabled'}>${a}</button>`).join('')}</span>` : ''}
          ${c.includes('legacy') ? `<label><input type="checkbox" data-c="legacy"${st.legacy ? ' checked' : ''}> ${E(l.legacy)}</label>` : ''}
          ${c.includes('stale') ? `<label><input type="checkbox" data-c="stale"${st.stale ? ' checked' : ''}> ${E(l.stale)}</label>` : ''}
        </div>
        ${c.includes('move') ? `<p class="try-sel">${E(st.sel ? `${st.sel} (${st.cells.find(q => q.id === st.sel).x}, ${st.cells.find(q => q.id === st.sel).y})` : l.sel)}</p>` : ''}
        <dl class="try-out" aria-live="polite">
          <div><dt>${l.op}</dt><dd>${E(opTxt)}</dd></div>
          <div><dt>${l.size}</dt><dd class="big">${m.width} × ${m.height} = ${m.area}${partial ? '*' : ''}</dd></div>
          <div><dt>${l.legal}</dt><dd class="${status ? 'ok' : 'bad'}">${status ? l.ok : `${l.bad}${illegal.length ? ` · ${E(illegal.map(p => p.join('–')).join(', '))}` : ''}`}</dd></div>
          ${!st.legacy && !st.stale && run.ok ? `<div><dt>${l.cons}</dt><dd>${nCons}</dd></div>` : ''}
        </dl>`;
    }
    const onClick = e => {
      const o = e.target.closest('[data-o]'); if (o) { st.order = o.dataset.o; st.step = null; render(); return; }
      const g = e.target.closest('[data-g]'); if (g) { st.gap = Math.max(0, st.gap + Number(g.dataset.g)); st.step = null; render(); return; }
      const s = e.target.closest('[data-s]');
      if (s) {
        const run = compact2d({...sceneLayout(base), gap: st.gap, cells: st.cells}, {order: st.order.split('')});
        const n = run.ok ? run.ops.length - 1 : 0, k = st.step === null ? n : st.step;
        st.step = s.dataset.s === 'restart' ? 0 : s.dataset.s === 'end' ? null : s.dataset.s === 'back' ? Math.max(0, k - 1) : (k + 1 >= n ? null : k + 1);
        render(); return;
      }
      const mv = e.target.closest('[data-m]');
      if (mv && st.sel) { const d = [[-1, 0], [1, 0], [0, 1], [0, -1]][Number(mv.dataset.m)]; st.cells = st.cells.map(q => (q.id === st.sel ? {...q, x: q.x + d[0], y: q.y + d[1]} : q)); st.step = null; render(); return; }
      const cell = e.target.closest('[data-cell]');
      if (cell && spec.controls.includes('move')) { st.sel = cell.dataset.cell; render(); }
    };
    const onChange = e => { const k = e.target.dataset.c; if (k === 'legacy' || k === 'stale') { st[k] = e.target.checked; render(); } };
    el.addEventListener('click', onClick); el.addEventListener('change', onChange);
    render();
    return {destroy() { alive = false; el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); }, state: () => clone(st)};
  };
}
