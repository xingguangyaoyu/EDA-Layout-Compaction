// Film scene composition: board(s) + panel + caption for one semantic state. Used by render.html (frame export) and
// by the in-page scene preview. Pure string output from state; no timing logic here. Every number on a panel
// comes from state.report / the resolved boards (computed by domain.js in timeline.resolveBoard).
import {Board, Graph, escapeText as E} from './board.js';
import {fmtEdge, edgeId, metrics, legacyAxis, legacyPython2d, sceneLayout, compactRepeat, compactStale, checkLayout, ORIGIN_NODE, AXIS_NAME} from './domain.js';
import {runOf} from './timeline.js';
import {PSEUDO} from './pseudo.js';

const TXT = {
  zh: {
    brand: 'Su3037 · Layout Compaction Module 07', titleWords: ['二', '维', '压', '缩'], titleSub: '先推 X，再推 Y', kicker2: '版图压缩 · 第 7 课', formula: 'X → Y',
    terms: ['单元：整数左下角 (x, y)，宽 w、高 h，名字唯一', '间距 gap、原点 (ox, oy)；输入本身必须合法', '输出：每个单元的新位置；只平移，不改尺寸', '导线 W：零高度，只作背景，不计入指标'],
    legal: {exact: ['gap = 1：A 的右边 2 + 1 = 3 ≤ B 的左边 3', '恰好等于 gap：合法'], touch: ['gap = 0：A、B 贴边，合法', '有面积的重叠才违规'], buggy: ['A、C 在 X、Y 上都太近', '违规：这一对必须报出来']},
    ineq: {head: 'P → Q', l1: 'x_Q ≥ x_P + w_P + gap', l2: (p, w, g, v) => `= ${p} + ${w} + ${g} = ${v}`, l3: (a, b) => `宽度 ${a} → ${b}`, origin: '原点边：x ≥ 0'},
    pairs: {head: ['单元对', 'Y 上的间隙', '需要 X 边？', '边与权'], yes: '需要', no: '不需要（已隔开）', ov: '重叠'},
    relax: {head: ['u → v', 'lb[u] + w', '原 lb[v]', '新 lb[v]'], max: (a, b, c) => `max(${a}, ${b}) = ${c}`, topo: '拓扑序'},
    exec: {head: ['#', 'u → v', 'w', '候选', '之前', '之后'], moved: (id, a, b) => `${id}: ${a} → ${b}`, size: (w0, h0, w1, h1) => `宽 ${w0} → ${w1} · 高 ${h0} → ${h1}`},
    ypass: ['在 X 步之后的布局上重建 Y 图', '三对都在 X 上隔开 ≥ 1 → 跳过', '只剩原点边：lb = 0', 'y 全部为 0：14 × 5'],
    mt: {head: ['指标', '之前', '之后'], w: '包围盒宽', h: '包围盒高', a: '包围盒面积', ca: '单元面积', ws: '包围盒空白', chip: '芯片空白（固定 24 × 10）', legal: '合法'},
    notes: {
      proof: ['另一轴已隔开的对：那个坐标不变，仍然隔开', '其余每一对都有边：满足边 ⇒ 次序与 gap 都保持', '最长路径 = 固定图下每个单元的最早可行坐标', '两遍合起来只是启发式：不保证二维面积最小'],
      summary: ['每一遍：所有需要的对 → 边；拓扑序；取最大值', '只沿一个轴移动；尺寸、ID 不变', '两遍之间重建；每遍之后独立检查', '宽、高、面积、合法性分开报；写明顺序'],
      conv: ['合法 ⇔ X 或 Y 上至少隔开 gap（逐对）', 'gap = 0：贴边贴角合法，重叠不合法', '轴向间距模型 ≠ 欧氏距离 ≠ 完整 DRC'],
      order2: ['XY：5 × 5 = 25 · YX：8 × 2 = 16', '穷举所有合法摆法：最小面积 = 16', '一遍 XY 不是全局最优；赢家会随布局变'],
      wires: ['W 零高度：不动、无面积、不进约束', '单元移动后不再保证电气连接', '导线拉伸、拐弯：下一个模块'],
      limits: ['只平移：不改尺寸、不旋转、不换层', '输入必须合法：不是去重叠', '一次 XY 是启发式', '间距是简化模型，不是完整 DRC'],
    },
    cx: ['逐对建约束：O(n²) 时间，O(n²) 条边', '拓扑排序 + 松弛：O(V + E)', '给单元排序（列表顺序）：O(n log n)', '两遍合计：O(n²)', '轨迹、快照、绘图：另算，不是算法'],
    bug: ['源代码：第一个投影重叠的邻居后就 break', '只有 A → B；A → C 被漏掉', 'C 推到 x = 0：压在 A 上，违规', '所有需要的对：C 停在 x = 5，合法'],
    order: {head: ['顺序', '宽', '高', '面积', '合法'], note: '更窄 ≠ 面积更小'},
    scopes: {head: ['实现', '初始', 'XY 之后', '算 W？'], py: '源 Python', js: '源浏览器', me: '本课（只算单元）', yes: '算', no: '不算'},
    nodes: ['节点：L_A、R_A（左/右边界）', '宽度边 (R_A, L_A, 4)：R_A ≥ L_A + 4', '间距边 (L_B, R_A, 1)：L_B ≥ R_A + 1', 'break：A → C 丢失'],
    rr: {topo: (n) => `拓扑序：每条边看 1 次，共 ${n} 次`, rep: (s, c) => `源代码式反复扫描：${s} 遍，共 ${c} 次边检查`, cyc: '有环：扫描停在上限，拓扑排序报错'},
    rebuild: ['X 之后：A、B 同在一列', '沿用输入的 Y 图：B 落到 y = 0，压在 A 上', '重建：A → B，权 3，B 在 y = 3'],
    deg: {empty: '空布局：0 个单元，包围盒为空', single: '一个单元：移到原点，尺寸不变', origin: '原点 (2, 1)：下界从原点开始'},
    rep: {head: ['轮', '宽 × 高', '有单元移动？'], yes: '是', no: '否', note: '扩展：最多 4 轮，到稳定为止'},
    story: {
      city: ['面积就是成本', '单元之间还有空白'],
      squeeze: ['推紧，但不能相碰'],
      rule: ['在某个方向上至少隔开 gap', '恰好等于 gap：合法', '两个方向都太近：违规'],
      x: ['沿 X 往左推', '碰到挡着的单元就停'],
      longest: ['每条约束：一个下界', '满足全部：取最大', '最长路径'],
      y: ['重建：谁挡着谁', '沿 Y 往下推'],
      result: ['17 × 7 → 14 × 5', '面积 119 → 70 · 单元面积 40', '一个没少，尺寸没变'],
      order: ['XY：25', 'YX：16', '更窄 ≠ 更小'],
      missed: ['漏一条约束', 'C 压到 A 上'],
      wire: ['真实设计规则多得多', 'W 只是背景', '这里只是模型'],
      limits: ['这次 XY 更好：42 对 60', '没有万能顺序，不保证最小'],
      chip: ['挡着的每一对 → 一条边', '拓扑序，最长路径', '沿一个轴移动', '重建，换另一个轴', '每一步都检查', '二维 = 两遍一维'],
    },
    end: {lab: '实验台 · 挑战 · 在线 Python', site: 'su3037.github.io/layout-compaction-lesson07-2d', credit: '音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成 · 不在本课的开放许可内'},
    partialTag: '进行中',
  },
  en: {
    brand: 'Su3037 · Layout Compaction Module 07', titleWords: ['2-D', ' com', 'pac', 'tion'], titleSub: 'Push X, then push Y', kicker2: 'Layout compaction · Lesson 7', formula: 'X → Y',
    terms: ['Cell: integer lower-left (x, y), width w, height h, unique id', 'Gap and origin (ox, oy); the input itself must be legal', 'Output: a new position per cell; translate only, never resize', 'Wire W: zero height, context only, in no metric'],
    legal: {exact: ['gap = 1: A\'s right side 2 + 1 = 3 ≤ B\'s left side 3', 'exactly the gap: legal'], touch: ['gap = 0: A and B touch: legal', 'only positive-area overlap is illegal'], buggy: ['A and C are too close on X and on Y', 'illegal: this pair must be reported']},
    ineq: {head: 'P → Q', l1: 'x_Q ≥ x_P + w_P + gap', l2: (p, w, g, v) => `= ${p} + ${w} + ${g} = ${v}`, l3: (a, b) => `width ${a} → ${b}`, origin: 'origin edges: x ≥ 0'},
    pairs: {head: ['pair', 'clearance in Y', 'X edge?', 'edge, weight'], yes: 'needed', no: 'not needed (apart)', ov: 'overlap'},
    relax: {head: ['u → v', 'lb[u] + w', 'old lb[v]', 'new lb[v]'], max: (a, b, c) => `max(${a}, ${b}) = ${c}`, topo: 'topological order'},
    exec: {head: ['#', 'u → v', 'w', 'candidate', 'before', 'after'], moved: (id, a, b) => `${id}: ${a} → ${b}`, size: (w0, h0, w1, h1) => `width ${w0} → ${w1} · height ${h0} → ${h1}`},
    ypass: ['rebuild the Y graph on the layout after X', 'all three pairs ≥ 1 apart in X → skipped', 'origin edges only: lb = 0', 'every y becomes 0: 14 × 5'],
    mt: {head: ['metric', 'before', 'after'], w: 'box width', h: 'box height', a: 'box area', ca: 'cell area', ws: 'box whitespace', chip: 'chip whitespace (fixed 24 × 10)', legal: 'legal'},
    notes: {
      proof: ['pairs apart on the other axis: that coordinate is fixed, they stay apart', 'every other pair has an edge: satisfied ⇒ order and gap kept', 'longest path = each cell\'s earliest feasible coordinate for the fixed graph', 'two passes together are a heuristic: no guarantee of the smallest 2-D area'],
      summary: ['each pass: every needed pair → an edge; topological order; maximum', 'move along one axis only; sizes and ids unchanged', 'rebuild between passes; check independently after each', 'report width, height, area and legality separately; state the order'],
      conv: ['legal ⇔ ≥ gap apart along X or along Y (every pair)', 'gap = 0: touching is legal, overlap is not', 'axis-spacing model ≠ Euclidean spacing ≠ full DRC'],
      order2: ['XY: 5 × 5 = 25 · YX: 8 × 2 = 16', 'all legal placements, exhaustively: smallest area = 16', 'one XY sequence is not a global optimum; the winner varies'],
      wires: ['W has zero height: never moved, no area, no constraint', 'connections are not preserved once cells move', 'stretching and jogging wires: the next module'],
      limits: ['translation only: no resize, rotation or layer change', 'the input must be legal: not an overlap remover', 'one XY sequence is a heuristic', 'spacing is a simplified model, not a full DRC'],
    },
    cx: ['pairwise constraints: O(n²) time, O(n²) edges', 'topological sort + relaxation: O(V + E)', 'sorting the cells (listing order): O(n log n)', 'two passes in total: O(n²)', 'trace, snapshots, drawing: separate, not the algorithm'],
    bug: ['source: break after the first projecting neighbour', 'only A → B; A → C is lost', 'C pushed to x = 0: on top of A, illegal', 'every needed pair: C stops at x = 5, legal'],
    order: {head: ['order', 'width', 'height', 'area', 'legal'], note: 'narrower ≠ smaller area'},
    scopes: {head: ['implementation', 'initial', 'after XY', 'counts W?'], py: 'source Python', js: 'source browser', me: 'this lesson (cells only)', yes: 'yes', no: 'no'},
    nodes: ['nodes: L_A, R_A (left/right boundaries)', 'width edge (R_A, L_A, 4): R_A ≥ L_A + 4', 'gap edge (L_B, R_A, 1): L_B ≥ R_A + 1', 'break: A → C is lost'],
    rr: {topo: (n) => `topological order: each edge once, ${n} looks`, rep: (s, c) => `source-style sweeps: ${s} sweeps, ${c} edge looks`, cyc: 'a cycle: sweeps stop at the cap, a topological sort reports it'},
    rebuild: ['after X: A and B share a column', 'reuse the input\'s Y graph: B drops to y = 0, onto A', 'rebuild: A → B, weight 3, B at y = 3'],
    deg: {empty: 'empty layout: 0 cells, an empty box', single: 'one cell: moved to the origin, size unchanged', origin: 'origin (2, 1): the bounds start there'},
    rep: {head: ['round', 'width × height', 'anything moved?'], yes: 'yes', no: 'no', note: 'extension: at most 4 rounds, until stable'},
    story: {
      city: ['area is cost', 'space left between cells'],
      squeeze: ['squeeze, but never touch'],
      rule: ['≥ gap apart in some direction', 'exactly the gap: legal', 'too close both ways: illegal'],
      x: ['push left along X', 'stop at the cell in the way'],
      longest: ['each constraint: a lower bound', 'meet them all: the maximum', 'a longest path'],
      y: ['rebuild: who blocks whom', 'push down along Y'],
      result: ['17 × 7 → 14 × 5', 'area 119 → 70 · cell area 40', 'none lost, no size changed'],
      order: ['XY: 25', 'YX: 16', 'narrower ≠ smaller'],
      missed: ['one constraint missing', 'C lands on A'],
      wire: ['real rules are many more', 'W is only context', 'this is a model'],
      limits: ['this time XY wins: 42 vs 60', 'no universal order, no guaranteed minimum'],
      chip: ['every blocking pair → an edge', 'topological order, longest paths', 'move along one axis', 'rebuild, switch axis', 'check every step', '2-D = two 1-D passes'],
    },
    end: {lab: 'Lab · Challenges · Online Python', site: 'su3037.github.io/layout-compaction-lesson07-2d', credit: 'Music: We Never (Remix) · Hi Noise / Qiucheng · not covered by this lesson\'s open licence'},
    partialTag: 'in progress',
  },
};

const num = v => `<b class="num">${E(v)}</b>`;
const list = (items, reveal, cls = 'notes') => `<ul class="${cls}">${items.map((x, i) => `<li class="${i < reveal ? 'on' : 'off'}">${E(x)}</li>`).join('')}</ul>`;
const lbTxt = v => (v === -Infinity ? '−∞' : String(v));
const tbl = (head, rows) => `<table class="tbl"><tr>${head.map(h => `<th>${E(h)}</th>`).join('')}</tr>${rows.join('')}</table>`;

function code(lang, active) {
  return `<pre class="code">${PSEUDO[lang].map((line, i) => `<div class="${active.includes(i + 1) ? 'hl' : ''}"><i>${i + 1}</i>${E(line.split('//')[0].trimEnd())}</div>`).join('')}</pre>`;
}
function graphSvg(s, run, k, w = 680, h = 200) {
  const b = s.board?.graph;
  if (!b) return '';
  return `<div class="graph-wrap">${Graph(b, {width: w, height: h, lang: s.lang, id: 'film-graph'})}</div>`;
}

const PANELS = {
  walk: (s) => `<p class="walk-step num">${E(s.lang === 'zh' ? `第 ${Number(s.panel.step.slice(1))} 步，共 ${s.panel.n} 步` : `Step ${Number(s.panel.step.slice(1))} of ${s.panel.n}`)}</p>`,
  title(s, t) {
    const n = s.panel.shown === undefined ? Infinity : s.panel.shown;
    const head = t.titleWords.map((w, i) => `<span class="${i < n ? 'on' : 'off'}">${E(w)}</span>`).join('');
    return `<div class="title-card"><div class="kicker">${E(s.filmTitle)}</div><h1 class="latin">${head}</h1><div class="hpwl" style="opacity:${n > 3 ? 1 : 0}">${E(t.formula)}</div><p style="opacity:${n > 4 ? 1 : 0}">${E(t.kicker2)} · ${E(t.titleSub)}</p></div>`;
  },
  story(s, t) {
    let out = list(t.story[s.panel.set], s.panel.reveal, 'story');
    if (s.panel.graph) out += graphSvg(s);
    return out;
  },
  end: (s, t) => `<div class="end-card"><div class="kicker">${E(s.filmTitle)}</div><h1>${E(t.end.lab)}</h1><p class="site">${E(t.end.site)}</p><p class="credit ${s.panel.credit ? 'on' : 'off'}">${E(t.end.credit)}</p></div>`,
  notes: (s, t) => list(t.notes[s.panel.set], s.panel.reveal),
  terms: (s, t) => list(t.terms, s.panel.reveal + 1),
  legal(s, t) {
    const sc = s.panel.scene, cells = s.fixtures[sc].cells;
    const rows = cells.map(c => `<tr class="on"><td>${E(c.id)}</td><td>${num(`[${c.x}, ${c.x + c.w}]`)}</td><td>${num(`[${c.y}, ${c.y + c.h}]`)}</td></tr>`);
    return list(t.legal[sc], 2) + tbl(['id', 'x', 'y'], rows) + `<div class="eq">gap = ${num(s.fixtures[sc].gap)}</div>`;
  },
  ineq(s, t) {
    const run = runOf(s.fixtures, 'two'), e = run.passes[0].graph.edges.find(x => x.kind === 'sep');
    const P = run.reference.find(c => c.id === e.from), lbQ = run.passes[0].lb[e.to];
    const m0 = metrics(run.reference), m1 = metrics(run.passes[0].cells);
    return `<div class="eq big">${E(t.ineq.l1)}</div><div class="eq big">${E(t.ineq.l2(run.passes[0].lb[e.from], P.w, s.fixtures.two.gap, lbQ))}</div>${s.panel.step >= 1 ? `<div class="eq">${E(t.ineq.origin)}</div>` : ''}${s.panel.step >= 2 && !s.panel.story ? `<div class="note">${E(t.ineq.l3(m0.width, m1.width))}</div>` : ''}`;
  },
  pairs(s, t) {
    const run = runOf(s.fixtures, s.panel.scene), g = run.passes[0].graph;
    const byId = Object.fromEntries(run.reference.map(c => [c.id, c]));
    const rows = g.pairs.map((p, i) => {
      const a = byId[p.a], b = byId[p.b];
      const cl = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
      const e = g.edges.find(x => x.kind === 'sep' && ((x.from === p.a && x.to === p.b) || (x.from === p.b && x.to === p.a)));
      return `<tr class="${i <= s.panel.upto ? 'on' : 'off'}${i === s.panel.upto ? ' cur' : ''}"><td>${E(`${p.a}–${p.b}`)}</td><td>${cl < 0 ? E(t.pairs.ov) : num(cl)}</td><td>${E(p.need ? t.pairs.yes : t.pairs.no)}</td><td>${e ? `${E(fmtEdge(e))} · ${num(e.weight)}` : '—'}</td></tr>`;
    });
    return tbl(t.pairs.head, rows) + `<div class="eq">gap = ${num(s.fixtures[s.panel.scene].gap)}</div>`;
  },
  relax(s, t) {
    const r = s.report, op = r.op;
    let row = '';
    if (op.op === 'relax') { const x = op.relax; row = `<div class="eq big">${E(`${x.u === ORIGIN_NODE ? 'O' : x.u} → ${x.v}`)} · ${E(t.relax.max(lbTxt(x.before), `${x.cand}`, x.after))}</div>`; }
    return graphSvg(s) + row + `<div class="eq">${E(t.relax.topo)}: ${E((r.state.topo ?? []).join(' → '))}</div>`;
  },
  exec(s, t) {
    const run = runOf(s.fixtures, s.panel.scene), p = run.passes[s.panel.pass];
    const rows = p.trace.map((x, i) => `<tr class="on${x.improved ? '' : ' muted'}"><td>${i + 1}</td><td>${E(`${x.u} → ${x.v}`)}</td><td>${num(x.w)}</td><td>${num(x.cand)}</td><td>${num(lbTxt(x.before))}</td><td>${num(x.after)}</td></tr>`);
    const m0 = metrics(run.reference), m1 = metrics(p.cells);
    return tbl(t.exec.head, rows) + (s.panel.moved ? `<div class="eq">${E(p.moves.map(m => t.exec.moved(m.id, m.from, m.to)).join(' · '))}</div><div class="eq">${E(t.exec.size(m0.width, m0.height, m1.width, m1.height))}</div>` : '');
  },
  ypass: (s, t) => list(t.ypass, s.panel.step + 2),
  metrics(s, t) {
    const run = runOf(s.fixtures, s.panel.scene), sc = s.fixtures[s.panel.scene];
    const a = metrics(run.reference, sc), b = metrics(run.cells, sc);
    const row = (k, x, y, i) => `<tr class="${i < s.panel.reveal * 2 + 1 ? 'on' : 'off'}"><td>${E(k)}</td><td>${num(x)}</td><td>${num(y)}</td></tr>`;
    return tbl(t.mt.head, [row(t.mt.w, a.width, b.width, 0), row(t.mt.h, a.height, b.height, 1), row(t.mt.a, a.area, b.area, 2), row(t.mt.ca, a.cellArea, b.cellArea, 3), row(t.mt.ws, a.whitespace, b.whitespace, 4), row(t.mt.chip, a.chipWhitespace, b.chipWhitespace, 5), row(t.mt.legal, '✓', run.check.ok ? '✓' : '✗', 6)]);
  },
  code(s, t) { return code(s.lang, s.panel.lines) + (s.report.op ? `<div class="eq">${E(s.report.op.op)}${s.report.op.axis ? ` · ${AXIS_NAME[s.report.op.axis]}` : ''}</div>` : ''); },
  complexity: (s, t) => list(t.cx, s.panel.reveal + 2),
  bug(s, t) {
    const sc = s.fixtures.missed;
    const leg = legacyAxis(sc.cells, 'x', sc.gap), good = runOf(s.fixtures, 'missed').passes[0];
    const C1 = leg.cells.find(c => c.id === 'C'), C2 = good.cells.find(c => c.id === 'C');
    const chk = checkLayout(leg.cells, {reference: sc.cells, gap: sc.gap});
    return list(t.bug, s.panel.step + 2) + `<div class="eq">${E('break')}: C.x = ${num(C1.x)} · ${chk.ok ? '✓' : `✗ ${E(chk.illegal.map(p => p.join('–')).join(', '))}`}</div>${s.panel.step >= 2 ? `<div class="eq">${E('all pairs')}: C.x = ${num(C2.x)} · ✓</div>` : ''}`;
  },
  order(s, t) {
    const rows = ['xy', 'yx'].map((o, i) => { const r = runOf(s.fixtures, s.panel.scene, o), m = r.metrics.final; return `<tr class="${i <= s.panel.step ? 'on' : 'off'}"><td>${E(o.toUpperCase())}</td><td>${num(m.width)}</td><td>${num(m.height)}</td><td>${num(m.area)}</td><td>${r.check.ok ? '✓' : '✗'}</td></tr>`; });
    return tbl(t.order.head, rows) + (s.panel.step >= 2 ? `<div class="note">${E(t.order.note)}</div>` : '');
  },
  scopes(s, t) {
    const sc = s.fixtures.source, run = runOf(s.fixtures, 'source');
    const py = legacyPython2d(sceneLayout(sc)), py0 = py.initial;
    const m0 = metrics(run.reference), m1 = metrics(run.cells);
    const rows = [
      `<tr class="on"><td>${E(t.scopes.py)}</td><td>${num(`${py0.width} × ${py0.height}`)}</td><td>${num(`${py.final.width} × ${py.final.height}`)}</td><td>${E(t.scopes.yes)}</td></tr>`,
      `<tr class="${s.panel.step >= 1 ? 'on' : 'off'}"><td>${E(t.scopes.js)}</td><td>${num(`${m0.width} × ${m0.height}`)}</td><td>${num(`${m1.width} × ${m1.height}`)}</td><td>${E(t.scopes.no)}</td></tr>`,
      `<tr class="${s.panel.step >= 2 ? 'on cur' : 'off'}"><td>${E(t.scopes.me)}</td><td>${num(`${m0.width} × ${m0.height}`)}</td><td>${num(`${m1.width} × ${m1.height}`)}</td><td>${E(t.scopes.no)}</td></tr>`];
    return tbl(t.scopes.head, rows);
  },
  nodes(s, t) {
    const sc = s.fixtures.missed, leg = legacyAxis(sc.cells, 'x', sc.gap);
    return list(t.nodes, s.panel.step + 2) + `<pre class="code small">${E(leg.edges.map(e => `(${e.join(', ')})`).join('\n'))}</pre>`;
  },
  relaxrep(s, t) {
    const sc = s.fixtures[s.panel.scene], run = runOf(s.fixtures, s.panel.scene), leg = legacyAxis(sc.cells, 'x', sc.gap);
    return list([t.rr.topo(run.passes[0].trace.length), t.rr.rep(leg.sweeps, leg.checks), t.rr.cyc], s.panel.step + 1) + (s.panel.step >= 1 ? graphSvg(s, null, null, 680, 190) : '');
  },
  rebuild(s, t) {
    const sc = s.fixtures.order, st = compactStale(sceneLayout(sc), ['x', 'y']);
    const B1 = st.cells.find(c => c.id === 'B'), good = runOf(s.fixtures, 'order').cells.find(c => c.id === 'B');
    return list(t.rebuild, s.panel.step + 1) + `<div class="eq">${s.panel.step >= 1 ? `stale: B.y = ${num(B1.y)} · ` : ''}${s.panel.step >= 2 ? `rebuilt: B.y = ${num(good.y)}` : ''}</div>`;
  },
  degenerate(s, t) {
    const run = runOf(s.fixtures, s.panel.scene), m = run.metrics.final;
    return list([t.deg[s.panel.scene]], 1) + `<div class="eq big">${run.cells.length ? E(run.cells.map(c => `${c.id} (${c.x}, ${c.y}) ${c.w}×${c.h}`).join(' · ')) : '∅'}</div><div class="eq">${num(m.width)} × ${num(m.height)} = ${num(m.area)}</div>`;
  },
  repeat(s, t) {
    const rr = compactRepeat(sceneLayout(s.fixtures[s.panel.scene]), {maxRounds: 4});
    const rows = rr.rounds.map((r, i) => `<tr class="${i <= s.panel.step ? 'on' : 'off'}"><td>${i + 1}</td><td>${num(`${r.metrics.width} × ${r.metrics.height}`)}</td><td>${E(r.changed ? t.rep.yes : t.rep.no)}</td></tr>`);
    return `<div class="eq">${E(t.rep.note)}</div>` + tbl(t.rep.head, rows);
  },
};

export function Scene(state, script, {lang = 'zh', captions = true, fixtures = null} = {}) {
  const t = TXT[lang];
  const cue = script.cues[state.cueIndex];
  const chapter = script.chapters[state.chapter][lang];
  const s = {...state, lang, filmTitle: script.title[lang], fixtures};
  let boards = '';
  if (state.panel.kind === 'walk') boards = walkStage(state, lang);
  else if (state.boards2) boards = `<div class="boards two">${state.boards2.map((b, i) => `<figure>${Board(b, {width: 530, height: 445, id: `film-board-${i}`, lang, font: 19})}</figure>`).join('')}</div>`;
  else if (state.board && state.layout === 'wide') boards = `<div class="boards wide${state.dim ? ' faded' : ''}">${Board(state.board, {width: 1110, height: 776, id: 'film-board', lang, font: 22})}</div>`;
  else if (state.board) boards = `<div class="boards one ${state.layout === 'title' || state.dim ? 'faded' : ''}">${Board(state.board, {width: 1060, height: 706, id: 'film-board', lang, font: 22})}</div>`;
  const panel = PANELS[state.panel.kind](s, t);
  const cap = captions && state.caption ? `<div class="caption"><div class="shade"></div><p class="main">${E(state.caption[lang])}</p>${lang === 'zh' && state.caption.en ? `<p class="second">${E(state.caption.en)}</p>` : ''}</div>` : '';
  const pcls = state.panel.kind === 'walk' ? ' walk' : !state.board && !state.boards2 ? ' full' : state.layout === 'wide' ? ' narrow' : '';
  return `<section class="film-frame layout-${state.layout}" data-cue="${state.cueId}" lang="${lang === 'zh' ? 'zh-CN' : 'en'}"><header><span class="brand">${E(t.brand)}</span><span class="chap">${E(chapter)}</span><span class="film">${E(script.title[lang].split(' · ')[0])}</span></header>${boards}<div class="panel${pcls}"><h2>${E(cue.title[lang])}</h2>${panel}</div>${cap}</section>`;
}

const WALK = {zh: {missing: '（实验台截图尚未录制：运行 scripts/record-walk.mjs）'}, en: {missing: '(Lab screenshots not recorded yet: run scripts/record-walk.mjs)'}};
const CURSOR = '<path d="M0 0 L0 30 L8 23 L13.5 35 L18.5 33 L13 21.5 L23 21.5 Z" fill="#fffdf8" stroke="#0b1b1f" stroke-width="2" stroke-linejoin="round"/>';
function walkStage(state, lang) {
  const w = state.walk;
  if (!w) return `<div class="walk-stage"><div class="walk-missing">${E(WALK[lang].missing)}</div></div>`;
  const W = 1380, H = Math.round(W * w.viewport.h / w.viewport.w);
  const [fx, fy, fw] = w.focus ?? [0, 0, w.viewport.w, w.viewport.h];
  const k = W / fw;
  const [cx0, cy0] = w.cursor ?? [w.viewport.w / 2, w.viewport.h / 2];
  const cx = (cx0 - fx) * k, cy = (cy0 - fy) * k;
  const ring = w.click == null ? '' : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(12 + 40 * w.click).toFixed(1)}" fill="none" stroke="#ddbd78" stroke-width="4" opacity="${(1 - w.click).toFixed(3)}"/>`;
  return `<div class="walk-stage"><div class="walk-chrome"><i></i><i></i><i></i><span>su3037.github.io/layout-compaction-lesson07-2d/${lang === 'en' ? '?lang=en' : ''}</span></div>
    <div class="walk-shot" style="width:${W}px;height:${H}px"><img src="${E(w.img)}" style="left:${(-fx * k).toFixed(1)}px;top:${(-fy * k).toFixed(1)}px;width:${(w.viewport.w * k).toFixed(1)}px;height:${(w.viewport.h * k).toFixed(1)}px" alt="">
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ring}<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(1.25)">${CURSOR}</g></svg></div></div>`;
}

export {TXT as SCENE_TEXT};
