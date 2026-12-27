// Live 2-D compaction lab. Draws with the shared Board()/Graph() and recomputes with domain.js after every edit.
// State = one input layout (cells, gap, origin) + a pass order + an operation index (null = complete). Every number
// shown is computed from that state; nothing is typed in by hand.
import {Board, Graph, worldAt, escapeText as E, legendHtml, extentOf} from './board.js';
import {compact2d, stateAtOp, clone, metrics, validateLayout, checkLayout, edgeId, fmtEdge, ORIGIN_NODE, AXIS_NAME} from './domain.js';
import {PSEUDO} from './pseudo.js';

const W = 560, H = 430;
export const LAB_SCENES = ['play', 'source', 'two', 'missed', 'order', 'touch', 'exact', 'origin', 'single', 'empty', 'city', 'transfer', 'buggy'];

const LT = {
  zh: {scene: '场景', gap: '间距 gap', order: '顺序', xy: '先 X 后 Y', yx: '先 Y 后 X', ref: '参考（输入，可拖动）', cur: '当前（执行到这一步）', graph: '当前这一遍的约束图（拓扑序，下方是 lb）',
    step: '单步', all: '走完', restart: '从头', nextPass: '跳到下一遍', undo: '撤销', redo: '重做', reset: '重置场景', snap: '存快照', export: '导出 JSON',
    sel: '选中的单元', none: '无', move: '移动', keys: '提示：拖动左边的单元，或选中后用方向键 / 输入框改坐标。坐标总是整数。',
    out: {w: '宽', h: '高', a: '面积', ca: '单元面积', ws: '包围盒空白', chip: '芯片空白', legal: '合法', before: '之前', after: '之后', metric: '指标'},
    ok: '合法 ✓（独立检查）', bad: '不合法', partial: (k, n) => `进行中：第 ${k} / ${n} 步。最终指标要等走完。`, done: '完成：每一遍之后都检查过。',
    invalid: '输入不合法，不会压缩（这不是去重叠算法）：', err: {gap: '间距必须是非负整数', origin: '原点无效', 'duplicate-id': '名字重复', coord: '坐标不是整数', size: '尺寸必须是正整数', 'below-origin': '有单元低于原点', 'too-close': '太近', id: '缺少名字', order: '顺序无效'},
    traceHead: ['#', '行', '操作', '内容'], ops: {validate: '检查输入', copy: '复制', axis: '开始一遍', origin: '原点边', edge: '加约束边', skip: '跳过（另一轴已隔开）', topo: '拓扑排序', init: '初始化 lb', relax: '松弛', apply: '移动单元', verify: '独立检查', done: '完成'},
    consTitle: '这一遍的约束（点一条看两单元的投影和不等式）', consHead: ['边', '不等式', '状态'], tight: '紧', slack: (v) => `余 ${v}`,
    cmpTitle: '两种顺序（同一输入、同一间距、同一指标）', cmpHead: ['顺序', '宽', '高', '面积', '空白', '合法'],
    why: {start: '改一个输入，这里会用实际的数字说明变了什么、为什么。', cell: (id, a, b) => `${id} 从 ${a} 移到 ${b}：输入变了，旧的约束和下界作废，执行从头开始。`, gap: (a, b) => `间距从 ${a} 改成 ${b}：这是改了规则，不是算法变好了。`, order: (a, b) => `顺序从 ${a} 改成 ${b}：同一个输入，换了一个启发式。`,
      delta: (a, b) => `最终包围盒 ${a} → ${b}。`, legalNow: '输入仍然合法。', illegalNow: p => `输入现在不合法：${p}。`},
    snapTitle: '快照对比（之前 → 现在）', snapNone: '还没有快照。按“存快照”记住当前状态，再改输入。', snapRule: '注意：两次的间距或顺序不同，比较的是不同的问题。', fromFilm: (cue, t, partial) => `来自影片 ${cue}（${t}）的画面${partial ? '，执行到一半，保持部分状态' : ''}。`, back: '回到影片', challenge: t => `挑战：${t}。`, locked: '这个挑战不允许改这一项。',
    undone: '已撤销。', resetDone: '已重置。', snapSaved: '已保存快照。', ineq: (e, a, w, b) => `${e}：${b} ≥ ${a} + ${w}`},
  en: {scene: 'Scene', gap: 'gap', order: 'Order', xy: 'X then Y', yx: 'Y then X', ref: 'Reference (input, draggable)', cur: 'Current (after this step)', graph: 'This pass\'s constraint graph (topological order, lb below)',
    step: 'Step', all: 'Finish', restart: 'Restart', nextPass: 'Next pass', undo: 'Undo', redo: 'Redo', reset: 'Reset scene', snap: 'Snapshot', export: 'Export JSON',
    sel: 'Selected cell', none: 'none', move: 'move', keys: 'Tip: drag a cell on the left, or select it and use the arrow keys / number fields. Coordinates are always integers.',
    out: {w: 'width', h: 'height', a: 'area', ca: 'cell area', ws: 'box whitespace', chip: 'chip whitespace', legal: 'legal', before: 'before', after: 'after', metric: 'metric'},
    ok: 'legal ✓ (independent check)', bad: 'illegal', partial: (k, n) => `In progress: step ${k} of ${n}. Final metrics wait until it is complete.`, done: 'Done: checked after every pass.',
    invalid: 'The input is illegal and will not be compacted (this is not an overlap remover): ', err: {gap: 'the gap must be a non-negative integer', origin: 'invalid origin', 'duplicate-id': 'duplicate name', coord: 'a coordinate is not an integer', size: 'sizes must be positive integers', 'below-origin': 'a cell lies below the origin', 'too-close': 'too close', id: 'missing name', order: 'invalid order'},
    traceHead: ['#', 'line', 'operation', 'detail'], ops: {validate: 'validate', copy: 'copy', axis: 'start a pass', origin: 'origin edges', edge: 'add edge', skip: 'skip (apart on the other axis)', topo: 'topological sort', init: 'initialise lb', relax: 'relax', apply: 'move cells', verify: 'independent check', done: 'done'},
    consTitle: 'This pass\'s constraints (click one to see the projections and the inequality)', consHead: ['edge', 'inequality', 'status'], tight: 'tight', slack: (v) => `slack ${v}`,
    cmpTitle: 'Both orders (same input, same gap, same metrics)', cmpHead: ['order', 'width', 'height', 'area', 'whitespace', 'legal'],
    why: {start: 'Change an input and this note explains, with the actual numbers, what changed and why.', cell: (id, a, b) => `${id} moved from ${a} to ${b}: the input changed, so the old constraints and bounds are discarded and the run starts over.`, gap: (a, b) => `Gap changed from ${a} to ${b}: the rule changed, the algorithm did not get better.`, order: (a, b) => `Order changed from ${a} to ${b}: the same input under another heuristic.`,
      delta: (a, b) => `Final bounding box ${a} → ${b}.`, legalNow: 'The input is still legal.', illegalNow: p => `The input is now illegal: ${p}.`},
    snapTitle: 'Snapshot comparison (before → now)', snapNone: 'No snapshot yet. Press Snapshot to remember this state, then change an input.', snapRule: 'Note: the gap or order differs between the two, so they are different problems.', fromFilm: (cue, t, partial) => `Frame from film cue ${cue} (${t})${partial ? ', half-run: kept as a partial state' : ''}.`, back: 'Back to the film', challenge: t => `Challenge: ${t}.`, locked: 'This challenge does not allow changing that.',
    undone: 'Undone.', resetDone: 'Reset.', snapSaved: 'Snapshot saved.', ineq: (e, a, w, b) => `${e}: ${b} ≥ ${a} + ${w}`},
};
const box = m => (m ? `${m.width} × ${m.height} = ${m.area}` : '—');

export function createLab(root, {fixtures, text, lang, onChange = () => {}}) {
  const T = LT[lang];
  const fromScene = id => { const s = fixtures[id]; return {scene: id, gap: s.gap, origin: clone(s.origin ?? [0, 0]), cells: clone(s.cells), order: 'xy', step: null}; };
  let st = fromScene('play');
  let ui = {sel: null, selEdge: null, why: null, message: '', banner: '', snapshot: null, challenge: null, returnTo: null};
  const undo = [], redo = [];
  let spec = null; // active challenge spec

  root.innerHTML = `
  <div class="lab-controls">
    <label>${E(T.scene)} <select data-k="scene">${LAB_SCENES.map(id => `<option value="${id}">${E(fixtures[id].title[lang])}</option>`).join('')}</select></label>
    <label>${E(T.gap)} <input data-k="gap" type="number" step="1" min="0" inputmode="numeric" style="width:4em"></label>
    <fieldset class="mode"><legend>${E(T.order)}</legend><label><input type="radio" name="lab-order" value="xy"> ${E(T.xy)}</label><label><input type="radio" name="lab-order" value="yx"> ${E(T.yx)}</label></fieldset>
  </div>
  <div class="lab-banner" data-k="banner" hidden></div>
  <div class="lab-main">
    <div class="lab-board">
      <div class="lab-pair"><figure><figcaption>${E(T.ref)}</figcaption><div data-k="refb" class="cboard"></div></figure><figure><figcaption>${E(T.cur)}</figcaption><div data-k="curb" class="cboard"></div></figure></div>
      <figure class="lab-graph"><figcaption>${E(T.graph)}</figcaption><div data-k="graph"></div></figure>
      ${legendHtml(lang)}<p class="small muted">${E(T.keys)}</p>
      <div class="lab-row"><span>${E(T.sel)}:</span> <b data-k="selname">${E(T.none)}</b>
        <label>x <input data-k="cx" type="number" step="1" style="width:4em"></label><label>y <input data-k="cy" type="number" step="1" style="width:4em"></label></div>
    </div>
    <div class="lab-side"><div class="lab-side-a">
      <div class="lab-total" data-k="total"></div>
      <div class="lab-row"><button type="button" data-a="step">${E(T.step)}</button><button type="button" data-a="all">${E(T.all)}</button><button type="button" data-a="restart">${E(T.restart)}</button><button type="button" data-a="next">${E(T.nextPass)}</button></div>
      <p data-k="steplog" class="scanlog"></p>
      <pre class="code lab-code" data-k="code"></pre>
      <div class="table-wrap trace-wrap"><table class="contrib trace" data-k="trace"></table></div>
    </div><div class="lab-side-b">
      <h4>${E(T.consTitle)}</h4>
      <div class="table-wrap"><table class="contrib" data-k="cons"></table></div>
      <div class="lab-row"><button type="button" data-a="undo">${E(T.undo)}</button><button type="button" data-a="redo">${E(T.redo)}</button><button type="button" data-a="reset">${E(T.reset)}</button>
        <button type="button" data-a="snap">${E(T.snap)}</button><button type="button" data-a="export">${E(T.export)}</button></div>
      <p class="lab-status" data-k="status" aria-live="polite"></p>
      <div class="lab-why" data-k="why"></div>
      <h4>${E(T.cmpTitle)}</h4>
      <div class="table-wrap"><table class="contrib" data-k="cmp"></table></div>
      <div class="lab-snap" data-k="snapout"></div>
    </div></div>
  </div>`;
  const $ = k => root.querySelector(`[data-k="${k}"]`);
  const refEl = $('refb'), curEl = $('curb');

  const layoutOf = s => ({gap: s.gap, origin: s.origin, cells: s.cells, chip: fixtures[s.scene]?.chip ?? null, wires: fixtures[s.scene]?.wires ?? []});
  const sceneOf = s => ({...fixtures[s.scene], gap: s.gap, origin: s.origin, cells: s.cells});
  function compute(s) {
    const run = compact2d(layoutOf(s), {order: s.order.split('')});
    if (!run.ok) return {run, part: null, v: validateLayout(layoutOf(s))};
    const part = stateAtOp(run, s.step === null ? Infinity : s.step);
    return {run, part};
  }
  // a fixed world extent per scene, so before/after boards share one scale even while cells are dragged
  let extent = null, extentScene = null;
  const extentFor = s => { if (extentScene !== s.scene || !extent) { extent = extentOf(fixtures[s.scene]); extentScene = s.scene; } return extent; };

  function explain(before, after, lead) {
    const b = compute(before), a = compute(after);
    const out = [lead];
    const v = validateLayout(layoutOf(after));
    if (!v.ok) out.push(T.why.illegalNow(v.errors.map(e => e.code === 'too-close' ? `${e.a}–${e.b} ${T.err['too-close']}` : T.err[e.code] ?? e.code).join(', ')));
    if (b.run.ok && a.run.ok) out.push(T.why.delta(box(b.run.metrics.final), box(a.run.metrics.final)));
    return out.join(' ');
  }
  function commit(next, message = '') {
    undo.push(clone(st)); if (undo.length > 200) undo.shift();
    redo.length = 0;
    st = next; ui.message = message;
    render();
  }
  const locked = what => spec?.lock?.includes(what);
  const movable = id => !spec?.movable || spec.movable.includes(id);

  function render() {
    const {run, part, v} = compute(st);
    const sc = sceneOf(st);
    const ex = extentFor(st);
    const refIllegal = run.ok ? [] : checkLayout(st.cells, {reference: st.cells, gap: st.gap, origin: st.origin}).illegal;
    const had = document.activeElement && refEl.contains(document.activeElement) ? document.activeElement.dataset?.cell : null;
    refEl.innerHTML = Board({scene: sc, cells: st.cells, extent: ex, bbox: true, illegal: refIllegal, hiCell: ui.sel, invalid: !run.ok}, {width: W, height: H, id: 'lab-ref-svg', lang, pickable: true, compact: true, font: 13});
    if (had) refEl.querySelector(`[data-cell="${CSS.escape(had)}"]`)?.focus({preventScroll: true});
    if (run.ok) {
      const p = part.pass >= 0 ? run.passes[part.pass] : null;
      const op = part.op;
      const curEdge = op.op === 'edge' ? op.edge : op.op === 'relax' ? p.graph.edges.find(e => e.from === op.relax.u && e.to === op.relax.v) : null;
      const selEdge = ui.selEdge && part.built.some(e => edgeId(e) === ui.selEdge) ? ui.selEdge : curEdge ? edgeId(curEdge) : null;
      const cand = op.op === 'relax' && op.relax.v !== ORIGIN_NODE ? {id: op.relax.v, value: op.relax.cand, axis: op.axis} : null;
      const lb = part.lb && !part.complete && part.applied < part.pass ? Object.fromEntries(Object.entries(part.lb).filter(([k]) => k !== ORIGIN_NODE)) : null;
      curEl.innerHTML = Board({scene: sc, cells: part.cells, ghost: st.cells, extent: ex, constraints: part.applied < part.pass || part.pass < 0 ? part.built : [], axis: part.axis ?? 'x', hiEdge: selEdge, hiEdgeObj: curEdge, cand, lb, bbox: true,
        partial: part.complete ? null : {k: part.k, n: part.of}, illegal: part.check.illegal}, {width: W, height: H, id: 'lab-cur-svg', lang, compact: true, font: 13});
      $('graph').innerHTML = p ? Graph({nodes: part.topo ?? p.graph.nodes, edges: part.built, lb: part.lb, hi: op.op === 'relax' && curEdge ? edgeId(curEdge) : selEdge, header: `${AXIS_NAME[p.axis]} · ${E(T.ops[op.op] ?? op.op)}`}, {width: 1120, height: 190, lang, compact: true, id: 'lab-graph-svg'}) : '';
    } else {
      curEl.innerHTML = Board({scene: sc, cells: st.cells, extent: ex, illegal: refIllegal, invalid: true}, {width: W, height: H, id: 'lab-cur-svg', lang, compact: true, font: 13});
      $('graph').innerHTML = '';
    }
    // controls
    $('scene').value = st.scene;
    if (document.activeElement !== $('gap')) $('gap').value = st.gap;
    root.querySelectorAll('input[name="lab-order"]').forEach(x => { x.checked = x.value === st.order; });
    const selCell = st.cells.find(c => c.id === ui.sel);
    $('selname').textContent = selCell ? `${selCell.id} · ${selCell.w}×${selCell.h}` : T.none;
    for (const [k, f] of [['cx', 'x'], ['cy', 'y']]) { $(k).disabled = !selCell; if (document.activeElement !== $(k)) $(k).value = selCell ? selCell[f] : ''; }
    // summary
    if (!run.ok) {
      $('total').innerHTML = `<span>${E(T.invalid)}</span><b class="bad">${E((v?.errors ?? run.errors).map(e => e.code === 'too-close' ? `${e.a}–${e.b} ${T.err['too-close']}` : T.err[e.code] ?? e.code).join(' · '))}</b>`;
    } else {
      const m0 = run.metrics.initial, mk = part.complete ? run.metrics.final : part.metrics;
      const row = (k, a, b) => `<span>${E(k)}</span><b>${E(a)} → ${part.complete ? E(b) : `<span class="muted">${E(b)}*</span>`}</b>`;
      $('total').innerHTML = `${row(`${T.out.w} × ${T.out.h}`, `${m0.width} × ${m0.height}`, `${mk.width} × ${mk.height}`)}${row(T.out.a, m0.area, mk.area)}${row(T.out.ca, m0.cellArea, mk.cellArea)}${row(T.out.ws, m0.whitespace, mk.whitespace)}${m0.chipWhitespace !== null ? `<span>${E(T.out.chip)}</span><b>${m0.chipWhitespace} → ${mk.chipWhitespace ?? m0.chipWhitespace}</b>` : ''}
        <span>${E(T.out.legal)}</span><b class="${part.check.ok ? 'ok' : 'bad'}">${part.complete ? E(run.check.ok ? T.ok : T.bad) : E(part.check.ok ? `${T.ok}*` : T.bad)}</b>`;
    }
    $('steplog').textContent = run.ok ? (part.complete ? T.done : T.partial(part.k, part.of)) : '';
    const lineNow = run.ok ? part.op.line : null;
    $('code').innerHTML = PSEUDO[lang].map((line, i) => `<div class="${lineNow === i + 1 ? 'hl' : ''}"><i>${i + 1}</i>${E(line.replace(/\s+\/\/.*$/, ''))}</div>`).join('');
    if (run.ok) {
      const upto = part.k + 1;
      const detail = o => o.op === 'edge' ? `${fmtEdge(o.edge)} · ${o.edge.weight}` : o.op === 'skip' ? `${o.a}–${o.b} · ${o.clearance}` : o.op === 'relax' ? `${o.relax.u} → ${o.relax.v}: max(${o.relax.before === -Infinity ? '−∞' : o.relax.before}, ${o.relax.cand}) = ${o.relax.after}` : o.op === 'apply' ? o.moves.map(m => `${m.id} ${m.from}→${m.to}`).join(', ') || '—' : o.op === 'axis' ? AXIS_NAME[o.axis] : o.op === 'topo' ? o.order.join(' ') : o.op === 'verify' ? (o.ok ? '✓' : '✗') : '';
      const first = Math.max(0, upto - 14);
      $('trace').innerHTML = `<thead><tr>${T.traceHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${run.ops.slice(first, upto).map((o, i) => `<tr class="${first + i === upto - 1 ? 'sel' : ''}"><td>${first + i}</td><td>${o.line}</td><td>${E(T.ops[o.op])}${o.axis ? ` ${AXIS_NAME[o.axis]}` : ''}</td><td>${E(detail(o))}</td></tr>`).join('')}</tbody>`;
      // constraints of the current (or last) pass with tight / slack status against the cells at this step
      const p = run.passes[Math.max(0, part.pass)];
      const pos = Object.fromEntries(part.cells.map(c => [c.id, c]));
      const lo = p.axis;
      const rows = part.built.length ? part.built : p.graph.edges;
      $('cons').innerHTML = `<thead><tr>${T.consHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.filter(e => e.kind === 'sep').map(e => {
        const a = pos[e.from], b = pos[e.to], slack = b[lo] - a[lo] - e.weight;
        return `<tr class="${ui.selEdge === edgeId(e) ? 'sel' : ''}" data-edge="${E(edgeId(e))}" tabindex="0"><th scope="row">${E(fmtEdge(e))}</th><td>${E(T.ineq(AXIS_NAME[lo], `${lo}_${e.from}`, `${e.weight}`, `${lo}_${e.to}`))}</td><td>${E(slack === 0 ? T.tight : T.slack(slack))}</td></tr>`;
      }).join('')}</tbody>`;
      const cmp = ['xy', 'yx'].map(o => ({o, r: compact2d(layoutOf(st), {order: o.split('')})}));
      $('cmp').innerHTML = `<thead><tr>${T.cmpHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${cmp.map(({o, r}) => `<tr class="${o === st.order ? 'sel' : ''}"><th scope="row">${o.toUpperCase()}</th><td>${r.metrics.final.width}</td><td>${r.metrics.final.height}</td><td>${r.metrics.final.area}</td><td>${r.metrics.final.whitespace}</td><td>${r.check.ok ? '✓' : '✗'}</td></tr>`).join('')}</tbody>`;
    } else { $('trace').innerHTML = ''; $('cons').innerHTML = ''; $('cmp').innerHTML = ''; }
    $('status').textContent = ui.message;
    $('why').innerHTML = `<p>${E(ui.why ?? T.why.start)}</p>`;
    if (ui.snapshot) {
      const b = compute(ui.snapshot), a = {run};
      const fm = x => (x.run.ok ? box(x.run.metrics.final) : '—');
      const row = (k, f) => `<tr><th scope="row">${E(k)}</th><td>${E(f(b, ui.snapshot))}</td><td>${E(f(a, st))}</td></tr>`;
      const diffRule = ui.snapshot.gap !== st.gap || ui.snapshot.order !== st.order;
      $('snapout').innerHTML = `<h4>${E(T.snapTitle)}</h4><table class="contrib"><tbody>${row(T.gap, (x, s) => s.gap)}${row(T.order, (x, s) => s.order.toUpperCase())}${row(`${T.out.w} × ${T.out.h} = ${T.out.a}`, x => fm(x))}${row(T.out.ws, x => (x.run.ok ? x.run.metrics.final.whitespace : '—'))}${row(T.out.legal, x => (x.run.ok ? (x.run.check.ok ? '✓' : '✗') : '✗'))}</tbody></table>${diffRule ? `<p class="small">${E(T.snapRule)}</p>` : ''}`;
    } else $('snapout').innerHTML = `<p class="small muted">${E(T.snapNone)}</p>`;
    $('banner').hidden = !ui.banner; $('banner').innerHTML = ui.banner;
    onChange(api);
  }

  const setCell = (id, x, y) => {
    if (locked('cells') || !movable(id)) { ui.message = T.locked; render(); return; }
    const c = st.cells.find(q => q.id === id);
    if (!c || (c.x === x && c.y === y)) return;
    const next = {...st, cells: st.cells.map(q => (q.id === id ? {...q, x, y} : q)), step: 0};
    ui.why = explain(st, next, T.why.cell(id, `(${c.x}, ${c.y})`, `(${x}, ${y})`));
    if (ui.challenge) ui.challenge.ops.moved = [...new Set([...(ui.challenge.ops.moved ?? []), id])];
    commit(next);
  };
  // pointer: drag a cell on the reference board (snapped to integers)
  let drag = null;
  const toLocal = ev => { const svg = refEl.querySelector('svg'); const b = svg.getBoundingClientRect(); return [(ev.clientX - b.left) * W / b.width, (ev.clientY - b.top) * H / b.height]; };
  const viewFor = () => ({scene: sceneOf(st), extent: extentFor(st)});
  refEl.addEventListener('pointerdown', ev => {
    const g = ev.target.closest('[data-cell]'); if (!g) return;
    const id = g.dataset.cell, c = st.cells.find(q => q.id === id);
    ui.sel = id; ui.selEdge = null;
    const [wx, wy] = worldAt(viewFor(), {width: W, height: H, compact: true}, ...toLocal(ev));
    drag = {id, dx: wx - c.x, dy: wy - c.y, x: c.x, y: c.y, moved: false};
    refEl.setPointerCapture?.(ev.pointerId); ev.preventDefault();
    render();
  });
  refEl.addEventListener('pointermove', ev => {
    if (!drag) return;
    const [wx, wy] = worldAt(viewFor(), {width: W, height: H, compact: true}, ...toLocal(ev));
    const nx = Math.round(wx - drag.dx), ny = Math.round(wy - drag.dy);
    if (nx !== drag.x || ny !== drag.y) {
      drag.x = nx; drag.y = ny; drag.moved = true;
      const cells = st.cells.map(q => (q.id === drag.id ? {...q, x: nx, y: ny} : q));
      refEl.innerHTML = Board({scene: {...sceneOf(st), cells}, cells, extent: extentFor(st), bbox: true, hiCell: drag.id, illegal: checkLayout(cells, {reference: cells, gap: st.gap, origin: st.origin}).illegal}, {width: W, height: H, id: 'lab-ref-svg', lang, pickable: true, compact: true, font: 13});
    }
  });
  const endDrag = () => { if (!drag) return; const d = drag; drag = null; if (d.moved) setCell(d.id, d.x, d.y); else render(); };
  refEl.addEventListener('pointerup', endDrag); refEl.addEventListener('pointercancel', endDrag);
  refEl.addEventListener('keydown', ev => {
    const g = ev.target.closest('[data-cell]'); if (!g) return;
    const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[ev.key];
    if (ev.key === 'Enter' || ev.key === ' ') { ui.sel = g.dataset.cell; ev.preventDefault(); render(); return; }
    if (!d) return;
    ev.preventDefault();
    const c = st.cells.find(q => q.id === g.dataset.cell);
    ui.sel = c.id; setCell(c.id, c.x + d[0], c.y + d[1]);
  });
  root.addEventListener('click', ev => {
    const tr = ev.target.closest('[data-edge]');
    if (tr && root.contains(tr) && tr.closest('[data-k="cons"]')) { ui.selEdge = ui.selEdge === tr.dataset.edge ? null : tr.dataset.edge; render(); return; }
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    const {run} = compute(st);
    const n = run.ok ? run.ops.length - 1 : 0;
    if (a === 'step' && run.ok) { const k = st.step === null ? 0 : Math.min(n, st.step + 1); commit({...st, step: k >= n ? null : k}); }
    if (a === 'all') commit({...st, step: null});
    if (a === 'restart') commit({...st, step: 0});
    if (a === 'next' && run.ok) { const k = st.step === null ? n : st.step; const nx = run.ops.findIndex((o, i) => i > k && (o.op === 'axis' || o.op === 'done')); commit({...st, step: nx < 0 || nx >= n ? null : nx}); }
    if (a === 'undo' && undo.length) { redo.push(clone(st)); st = undo.pop(); ui.message = T.undone; render(); }
    if (a === 'redo' && redo.length) { undo.push(clone(st)); st = redo.pop(); render(); }
    if (a === 'reset') { ui.why = null; ui.sel = null; ui.selEdge = null; if (ui.challenge) ui.challenge.ops = {}; commit(spec ? startOf(spec) : fromScene(st.scene), T.resetDone); }
    if (a === 'snap') { ui.snapshot = clone(st); ui.message = T.snapSaved; render(); }
    if (a === 'export') {
      const blob = new Blob([JSON.stringify({input: layoutOf(st), order: st.order, result: run.ok ? {cells: run.cells, passes: run.passes.map(p => ({axis: p.axis, constraints: p.graph.edges, order: p.order, lb: p.lb, cells: p.cells})), metrics: run.metrics, legal: run.check.ok} : {errors: run.errors}}, null, 1)], {type: 'application/json'});
      const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'compaction-lab.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
    if (a === 'back' && ui.returnTo) { const fn = ui.returnTo; ui.returnTo = null; ui.banner = ''; render(); fn(); }
  });
  root.addEventListener('change', ev => {
    const k = ev.target.dataset.k;
    if (ev.target.name === 'lab-order') {
      if (locked('order')) { ui.message = T.locked; render(); return; }
      const next = {...st, order: ev.target.value, step: null};
      ui.why = explain(st, next, T.why.order(st.order.toUpperCase(), next.order.toUpperCase())); commit(next); return;
    }
    if (k === 'scene') {
      // Picking another scene always leaves the challenge (same as the Z/Lee labs), so a learner is never trapped.
      spec = null; ui.challenge = null; ui.banner = ''; ui.sel = null; ui.selEdge = null; ui.why = null; commit(fromScene(ev.target.value));
    }
    if (k === 'gap') {
      if (locked('gap')) { ev.target.value = st.gap; ui.message = T.locked; render(); return; }
      const v = Number(ev.target.value); if (!Number.isInteger(v) || v < 0) { render(); return; }
      const next = {...st, gap: v, step: null}; ui.why = explain(st, next, T.why.gap(st.gap, v)); commit(next);
    }
    if ((k === 'cx' || k === 'cy') && ui.sel) {
      const v = Number(ev.target.value), c = st.cells.find(q => q.id === ui.sel);
      if (!Number.isInteger(v) || !c) { render(); return; }
      setCell(c.id, k === 'cx' ? v : c.x, k === 'cy' ? v : c.y);
    }
  });
  const startOf = lab => ({...fromScene(lab.scene), ...(lab.order ? {order: lab.order} : {}), ...(lab.gap !== undefined ? {gap: lab.gap} : {}), step: null});

  const api = {
    getState: () => clone(st),
    result: () => { const c = compute(st); return {ok: c.run.ok, errors: c.run.errors, cells: c.run.cells, metrics: c.run.metrics, legal: c.run.check?.ok ?? false, partial: c.part ? !c.part.complete : null, step: c.part?.k ?? null, of: c.part?.of ?? null, op: c.part?.op?.op ?? null, partialCells: c.part?.cells ?? null}; },
    snapshot: () => ui.snapshot && clone(ui.snapshot),
    ops: () => clone(ui.challenge?.ops ?? {}),
    activeChallenge: () => ui.challenge?.id ?? null,
    why: () => ui.why,
    /** Take over a film frame: the exact input layout, order and operation index on screen (not a chapter preset). */
    load(h, {returnTo = null} = {}) {
      if (!h) return;
      spec = null; ui.challenge = null; ui.returnTo = returnTo; ui.why = null; ui.sel = null; ui.selEdge = null;
      const mm = Math.floor(h.time / 60), ss = String(Math.floor(h.time % 60)).padStart(2, '0');
      ui.banner = `${E(T.fromFilm(h.cueId, `${mm}:${ss}`, h.step !== null))}${returnTo ? ` <button type="button" class="btn small" data-a="back">${E(T.back)}</button>` : ''}`;
      commit({scene: LAB_SCENES.includes(h.scene) ? h.scene : 'play', gap: h.layout.gap, origin: clone(h.layout.origin), cells: clone(h.layout.cells), order: h.order ?? 'xy', step: h.step});
    },
    setup(ch) {
      spec = ch.lab; ui.challenge = {id: ch.id, ops: {}}; ui.why = null; ui.sel = null; ui.selEdge = null;
      ui.banner = E(T.challenge(text.ch[ch.id].title));
      commit(startOf(ch.lab), text.ch[ch.id].goal);
    },
    setCell: (id, x, y) => setCell(id, x, y),
    select(id) { ui.sel = id; render(); },
    setOrder(o) { const el = root.querySelector(`input[name="lab-order"][value="${o}"]`); el.checked = true; el.dispatchEvent(new Event('change', {bubbles: true})); },
    setGap(v) { const el = $('gap'); el.value = v; el.dispatchEvent(new Event('change', {bubbles: true})); },
    selectEdge(k) { ui.selEdge = k; render(); },
    step() { root.querySelector('[data-a="step"]').click(); },
    loadScene(id) { const el = $('scene'); el.value = id; el.dispatchEvent(new Event('change', {bubbles: true})); },
    message: () => ui.message,
    save: () => ({v: 1, st: clone(st), sel: ui.sel, snapshot: ui.snapshot && clone(ui.snapshot)}),
    restore(saved) {
      if (saved?.v !== 1 || !saved?.st?.cells || !fixtures[saved.st.scene]) return;
      ui.sel = saved.sel ?? null; ui.snapshot = saved.snapshot ?? null;
      commit(clone(saved.st), '');
    },
  };
  render();
  return api;
}
