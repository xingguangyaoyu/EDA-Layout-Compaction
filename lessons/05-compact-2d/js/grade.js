// Challenge definitions and grading. Grading recomputes every expected value with domain.js; the lab challenge reads
// the actual lab state (cells, gap, order, step) and re-runs the independent checker, never click counts or display text.
import {compact2d, sceneLayout, buildAxisConstraints, legacyAxis, checkLayout, metrics, validateLayout} from './domain.js';

/** kind: 'answer' (fields only) or 'state' (set up with "Start in the lab", graded from the lab state). */
export const CHALLENGES = [
  {id: 'c1', category: 'predict', difficulty: 1, kind: 'answer', fields: ['bx', 'cx', 'width']},
  {id: 'c2', category: 'compute', difficulty: 1, kind: 'answer', fields: ['before', 'after', 'ws']},
  {id: 'c3', category: 'construct', difficulty: 2, kind: 'answer', fields: ['edges']},
  {id: 'c4', category: 'diagnose', difficulty: 2, kind: 'answer', fields: ['missing', 'cx'], radio: {missing: ['AB', 'AC', 'BC']}},
  {id: 'c5', category: 'order', difficulty: 2, kind: 'answer', fields: ['xy', 'yx', 'better'], radio: {better: ['xy', 'yx', 'tie']}},
  {id: 'c6', category: 'repair', difficulty: 3, kind: 'state', fields: [], lab: {scene: 'buggy', lock: ['gap'], movable: ['C'], maxW: 7, maxH: 4}},
  {id: 'c7', category: 'invariant', difficulty: 3, kind: 'answer', fields: ['i1', 'i2', 'i3', 'i4'], radio: ['yes', 'no']},
  {id: 'c8', category: 'transfer', difficulty: 3, kind: 'answer', fields: ['w', 'h', 'area']},
];

export const parseNum = s => { const v = Number(String(s ?? '').trim()); return String(s ?? '').trim() !== '' && Number.isFinite(v) ? v : null; };

/** "A>B 5, A→C 5" / "A B 5; A C 5" -> ['A>B:5', 'A>C:5'] (sorted); null if unparsable. */
export function parseEdges(s) {
  const txt = String(s ?? '').replace(/[，、；;\n]/g, ',').trim();
  if (!txt) return null;
  const out = [];
  for (const part of txt.split(',').map(p => p.trim()).filter(Boolean)) {
    const m = part.match(/^([A-Za-z]\w*)\s*(?:->|→|>|-|\s)\s*([A-Za-z]\w*)\s*(?:[:=(（]|\s)\s*(-?\d+)\s*[)）]?$/);
    if (!m) return null;
    out.push(`${m[1].toUpperCase()}>${m[2].toUpperCase()}:${Number(m[3])}`);
  }
  return out.sort();
}

/** Truth table for c7, computed over every fixture that compacts. */
export function invariantFacts(fixtures) {
  let movedAway = false, otherAxisChanged = false, passIllegal = false, alwaysMin = true;
  for (const [id, sc] of Object.entries(fixtures)) {
    if (sc.diagnostic || !sc.cells) continue;
    const lay = sceneLayout(sc);
    const xy = compact2d(lay, {order: ['x', 'y']}), yx = compact2d(lay, {order: ['y', 'x']});
    if (!xy.ok) continue;
    let prev = lay.cells;
    for (const p of xy.passes) {
      const other = p.axis === 'x' ? 'y' : 'x';
      for (const c of p.cells) {
        const b = prev.find(q => q.id === c.id);
        if (c[p.axis] > b[p.axis]) movedAway = true;
        if (c[other] !== b[other]) otherAxisChanged = true;
      }
      if (!p.check.ok) passIllegal = true;
      prev = p.cells;
    }
    if (id === 'order' && xy.metrics.final.area !== yx.metrics.final.area) alwaysMin = false;
  }
  return {i1: movedAway ? 'yes' : 'no', i2: otherAxisChanged ? 'yes' : 'no', i3: passIllegal ? 'no' : 'yes', i4: alwaysMin ? 'yes' : 'no'};
}

export function grade(id, {state = null, answers = {}, fixtures}) {
  const A = answers, checks = [];
  const add = (key, ok, got) => checks.push({key, ok: Boolean(ok), got});
  const run = (sc, order = ['x', 'y']) => compact2d(sceneLayout(fixtures[sc]), {order});
  if (id === 'c1') {
    const r = run('source'), p0 = r.passes[0].cells;
    add('bx', parseNum(A.bx) === p0.find(c => c.id === 'B').x, A.bx);
    add('cx', parseNum(A.cx) === p0.find(c => c.id === 'C').x, A.cx);
    add('width', parseNum(A.width) === r.metrics.final.width, A.width);
  } else if (id === 'c2') {
    const r = run('source');
    add('before', parseNum(A.before) === r.metrics.initial.area, A.before);
    add('after', parseNum(A.after) === r.metrics.final.area, A.after);
    add('ws', parseNum(A.ws) === r.metrics.final.whitespace, A.ws);
  } else if (id === 'c3') {
    const sc = fixtures.missed;
    const g = buildAxisConstraints(sc.cells, 'x', sc.gap);
    const want = g.edges.filter(e => e.kind === 'sep').map(e => `${e.from}>${e.to}:${e.weight}`).sort();
    const got = parseEdges(A.edges);
    add('format', got !== null, got === null ? A.edges : undefined);
    add('edges', got !== null && got.join() === want.join(), got ? got.map(s => s.replace(':', ' ')).join(', ') : undefined);
  } else if (id === 'c4') {
    const sc = fixtures.missed;
    const full = buildAxisConstraints(sc.cells, 'x', sc.gap).edges.filter(e => e.kind === 'sep').map(e => [e.from, e.to].sort().join(''));
    const leg = legacyAxis(sc.cells, 'x', sc.gap);
    // legacy edges join boundary nodes such as ['L_B', 'R_A', gap]; keep the ones between two different cells
    const legSet = new Set(leg.edges.map(e => [String(e[0]).slice(2), String(e[1]).slice(2)]).filter(([a, b]) => a !== b).map(p => p.sort().join('')));
    const missing = full.filter(k => !legSet.has(k));
    add('missing', missing.length === 1 && A.missing === missing[0]);
    add('cx', parseNum(A.cx) === leg.cells.find(c => c.id === 'C').x, A.cx);
  } else if (id === 'c5') {
    const a = run('order', ['x', 'y']).metrics.final.area, b = run('order', ['y', 'x']).metrics.final.area;
    add('xy', parseNum(A.xy) === a, A.xy);
    add('yx', parseNum(A.yx) === b, A.yx);
    add('better', A.better === (a < b ? 'xy' : b < a ? 'yx' : 'tie'));
  } else if (id === 'c6') {
    // fixed gap and fixed A, B: move only C so that the INPUT is legal and its box fits; then run the compaction to the end
    const spec = CHALLENGES.find(c => c.id === 'c6').lab;
    const base = fixtures.buggy;
    if (!state?.cells) { add('lab', false); return {pass: false, checks}; }
    add('gap', state.gap === base.gap);
    const fixed = base.cells.filter(c => !spec.movable.includes(c.id));
    add('fixed', fixed.every(f => state.cells.some(c => c.id === f.id && c.x === f.x && c.y === f.y && c.w === f.w && c.h === f.h)) && state.cells.length === base.cells.length);
    const lay = {gap: state.gap, origin: base.origin ?? [0, 0], cells: state.cells};
    const v = validateLayout(lay);
    add('legal', v.ok, v.ok ? undefined : v.errors.map(e => e.code + (e.a ? ` ${e.a}–${e.b}` : '')).join(', '));
    const m = metrics(state.cells);
    add('box', v.ok && m.width <= spec.maxW && m.height <= spec.maxH, `${m.width} × ${m.height}`);
    const r = v.ok ? compact2d(lay, {order: state.order.split('')}) : null;
    add('compacted', Boolean(r?.ok && checkLayout(r.cells, {reference: state.cells, gap: state.gap, origin: lay.origin}).ok));
    add('complete', state.step === null);
  } else if (id === 'c7') {
    const f = invariantFacts(fixtures);
    for (const k of ['i1', 'i2', 'i3', 'i4']) add(k, A[k] === f[k]);
  } else if (id === 'c8') {
    const r = run('transfer');
    add('w', parseNum(A.w) === r.metrics.final.width, A.w);
    add('h', parseNum(A.h) === r.metrics.final.height, A.h);
    add('area', parseNum(A.area) === r.metrics.final.area, A.area);
  }
  return {pass: checks.length > 0 && checks.every(c => c.ok), checks};
}
