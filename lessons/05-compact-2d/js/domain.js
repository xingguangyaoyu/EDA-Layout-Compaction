// Layout Compaction Module 07 domain model: sequential two-axis (X then Y) compaction of axis-aligned rectangular
// cells with constraint graphs and topological longest paths, an independent legality checker, cell-only metrics,
// an operation trace for the film / lab / Try-it panel, and clearly labelled views of the source course's behaviour.
// Pure functions only (no DOM): shared by the page, the lab, the film timeline, the slides and the tests.
//
// Contract (docs/model-spec.md):
//   layout  {gap: integer >= 0, origin: [ox, oy] (integers), cells: [{id, x, y, w, h}], chip?, wires?}
//           (x, y) = lower-left corner; w, h positive integers; ids unique non-empty strings; x >= ox, y >= oy.
//   legal   every pair is separated on X or on Y:  a.x + a.w + gap <= b.x  (or the mirror)  /  the same on Y.
//           Gap 0: touching edges or corners are legal; positive-area overlap is not.
//   pass    axis X: for every pair NOT separated on Y keep its order, x[b] >= x[a] + w[a] + gap; x >= ox for every
//           cell (edge origin -> cell, weight 0). Kahn topological order, longest-path relaxation, move along X only.
//           Axis Y: the same with x and y exchanged, REBUILT on the layout the X pass produced.
//   output  {ok, errors, reference, passes: [{axis, graph, order, lb, pred, trace, cells, metrics, check}], cells,
//            metrics: {initial, final}, check, ops}
// Wires are zero-height context objects: drawn, never moved, never counted as cells or in a metric.

export const AXES = ['x', 'y'];
export const ORIGIN_NODE = 'O';
export const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const isInt = v => typeof v === 'number' && Number.isInteger(v);
export const LO = {x: 'x', y: 'y'};
export const SIZE = {x: 'w', y: 'h'};
export const OTHER = {x: 'y', y: 'x'};
export const AXIS_NAME = {x: 'X', y: 'Y'};
export const x1 = c => c.x + c.w;
export const y1 = c => c.y + c.h;
export const fmtCell = c => `${c.id} (${c.x}, ${c.y})`;
export const fmtRect = c => `${c.id} [${c.x}, ${c.y}, ${c.x + c.w}, ${c.y + c.h}]`;
export const fmtEdge = e => (e.from === ORIGIN_NODE ? `O → ${e.to}` : `${e.from} → ${e.to}`);
export const edgeId = e => `${e.from}>${e.to}`;
export const orderName = order => order.map(a => AXIS_NAME[a]).join('');

/** Separated on `axis` with at least `gap` between the two intervals. */
export function separated(a, b, axis, gap) {
  const lo = LO[axis], sz = SIZE[axis];
  return a[lo] + a[sz] + gap <= b[lo] || b[lo] + b[sz] + gap <= a[lo];
}
/** Signed clearance on one axis (negative = the intervals overlap by that much). */
export function clearance(a, b, axis) {
  const lo = LO[axis], sz = SIZE[axis];
  return Math.max(b[lo] - (a[lo] + a[sz]), a[lo] - (b[lo] + b[sz]));
}
export const pairLegal = (a, b, gap) => separated(a, b, 'x', gap) || separated(a, b, 'y', gap);

// ---------- validation ----------

/** Validate a layout; never throws. Errors are codes the UI translates. Initially illegal pairs are reported. */
export function validateLayout(layout) {
  const errors = [];
  const err = (code, detail = {}) => errors.push({code, ...detail});
  if (!layout || typeof layout !== 'object') return {ok: false, errors: [{code: 'not-a-layout'}]};
  const {gap, cells} = layout;
  const origin = layout.origin ?? [0, 0];
  if (!isInt(gap) || gap < 0) err('gap', {gap});
  if (!Array.isArray(origin) || origin.length !== 2 || !origin.every(isInt)) err('origin');
  if (!Array.isArray(cells)) return {ok: false, errors: [...errors, {code: 'cells'}]};
  const ids = new Set();
  cells.forEach((c, i) => {
    if (!c || typeof c !== 'object') { err('not-a-cell', {at: i}); return; }
    if (typeof c.id !== 'string' || !c.id.trim()) err('id', {at: i});
    else if (ids.has(c.id)) err('duplicate-id', {id: c.id});
    else ids.add(c.id);
    if (!isInt(c.x) || !isInt(c.y)) err('coord', {id: c.id});
    if (!isInt(c.w) || !isInt(c.h) || c.w <= 0 || c.h <= 0) err('size', {id: c.id});
    else if (isInt(c.x) && isInt(c.y) && Array.isArray(origin) && origin.every(isInt) && (c.x < origin[0] || c.y < origin[1])) err('below-origin', {id: c.id});
  });
  if (errors.length) return {ok: false, errors};
  const bad = illegalPairs(cells, gap);
  for (const [a, b] of bad) err('too-close', {a, b});
  return {ok: errors.length === 0, errors};
}

/** Every pair closer than the gap on both axes, as [idA, idB] (input order). O(n^2). */
export function illegalPairs(cells, gap) {
  const out = [];
  for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) if (!pairLegal(cells[i], cells[j], gap)) out.push([cells[i].id, cells[j].id]);
  return out;
}

// ---------- metrics (cells only) ----------

/** Cell-only bounding box, areas and whitespace. Chip whitespace uses the fixed chip outline, a different denominator. */
export function metrics(cells, {chip = null} = {}) {
  const cellArea = cells.reduce((s, c) => s + c.w * c.h, 0);
  const chipArea = chip ? (chip.x1 - chip.x0) * (chip.y1 - chip.y0) : null;
  if (!cells.length) return {count: 0, empty: true, bbox: null, width: 0, height: 0, area: 0, cellArea: 0, whitespace: 0, chipArea, chipWhitespace: chipArea};
  const bx0 = Math.min(...cells.map(c => c.x)), by0 = Math.min(...cells.map(c => c.y));
  const bx1 = Math.max(...cells.map(x1)), by1 = Math.max(...cells.map(y1));
  const width = bx1 - bx0, height = by1 - by0, area = width * height;
  return {count: cells.length, empty: false, bbox: {x0: bx0, y0: by0, x1: bx1, y1: by1}, width, height, area, cellArea, whitespace: area - cellArea, chipArea, chipWhitespace: chipArea === null ? null : chipArea - cellArea};
}

// ---------- constraint graph for one pass ----------

/** Rank cells along an axis (low coordinate, then the other coordinate, then id): a deterministic listing order. */
export function axisRank(cells, axis) {
  return [...cells].sort((a, b) => a[LO[axis]] - b[LO[axis]] || a[LO[OTHER[axis]]] - b[LO[OTHER[axis]]] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map(c => c.id);
}

/**
 * All necessary order-preserving constraints for one pass, plus the origin edges. Never stops at the first
 * overlapping neighbour (the source's `break`). Returns {ok, axis, nodes, edges, skipped, pairs, error?}.
 * edges: {from, to, weight, kind: 'origin'|'sep'}  meaning  pos[to] >= pos[from] + weight.
 */
export function buildAxisConstraints(cells, axis, gap) {
  const rank = axisRank(cells, axis);
  const byId = Object.fromEntries(cells.map(c => [c.id, c]));
  const sorted = rank.map(id => byId[id]);
  const other = OTHER[axis], lo = LO[axis], sz = SIZE[axis];
  const edges = sorted.map(c => ({from: ORIGIN_NODE, to: c.id, weight: 0, kind: 'origin'}));
  const skipped = [], pairs = [];
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length; j++) {
    const a = sorted[i], b = sorted[j];
    if (separated(a, b, other, gap)) { skipped.push({a: a.id, b: b.id, reason: 'separated', clearance: clearance(a, b, other)}); pairs.push({a: a.id, b: b.id, need: false}); continue; }
    let first, second;
    if (a[lo] + a[sz] + gap <= b[lo]) { first = a; second = b; }
    else if (b[lo] + b[sz] + gap <= a[lo]) { first = b; second = a; }
    else return {ok: false, axis, error: {code: 'too-close', a: a.id, b: b.id}, nodes: [ORIGIN_NODE, ...rank], edges, skipped, pairs};
    edges.push({from: first.id, to: second.id, weight: first[sz] + gap, kind: 'sep', size: first[sz], gap});
    pairs.push({a: a.id, b: b.id, need: true});
  }
  return {ok: true, axis, nodes: [ORIGIN_NODE, ...rank], edges, skipped, pairs};
}

/**
 * Kahn's topological order. Ties are broken by the node list order (deterministic). Detects cycles and unknown
 * nodes instead of iterating a fixed number of times.
 */
export function topoOrder(nodes, edges) {
  const known = new Set(nodes);
  if (known.size !== nodes.length) return {ok: false, error: {code: 'duplicate-node'}};
  const rank = new Map(nodes.map((n, i) => [n, i]));
  const indeg = new Map(nodes.map(n => [n, 0]));
  const out = new Map(nodes.map(n => [n, []]));
  for (const e of edges) {
    if (!known.has(e.from) || !known.has(e.to)) return {ok: false, error: {code: 'unknown-node', edge: e}};
    if (!isInt(e.weight)) return {ok: false, error: {code: 'weight', edge: e}};
    out.get(e.from).push(e); indeg.set(e.to, indeg.get(e.to) + 1);
  }
  for (const list of out.values()) list.sort((p, q) => rank.get(p.to) - rank.get(q.to));
  const ready = nodes.filter(n => indeg.get(n) === 0);
  const order = [];
  while (ready.length) {
    ready.sort((p, q) => rank.get(p) - rank.get(q));
    const u = ready.shift();
    order.push(u);
    for (const e of out.get(u)) { indeg.set(e.to, indeg.get(e.to) - 1); if (indeg.get(e.to) === 0) ready.push(e.to); }
  }
  if (order.length !== nodes.length) return {ok: false, error: {code: 'cycle', remaining: nodes.filter(n => !order.includes(n))}, order};
  return {ok: true, order, out};
}

/**
 * Longest paths from the origin node in topological order. lb[O] = origin coordinate, every other node starts at
 * -Infinity and must be reached (the builder gives every cell an origin edge). One trace row per relaxation:
 * {u, v, w, before, cand, after, improved}. pred[v] = the edge that set lb[v] (a tight edge).
 */
export function longestPath(graph, originValue) {
  const topo = topoOrder(graph.nodes, graph.edges);
  if (!topo.ok) return {ok: false, error: topo.error, trace: []};
  const lb = Object.fromEntries(graph.nodes.map(n => [n, -Infinity]));
  lb[ORIGIN_NODE] = originValue;
  const pred = {};
  const trace = [];
  for (const u of topo.order) {
    if (lb[u] === -Infinity) return {ok: false, error: {code: 'unanchored', node: u}, trace};
    for (const e of topo.out.get(u)) {
      const before = lb[e.to], cand = lb[u] + e.weight;
      const improved = cand > before;
      if (improved) { lb[e.to] = cand; pred[e.to] = e; }
      trace.push({u, v: e.to, w: e.weight, kind: e.kind, before, cand, after: lb[e.to], improved});
    }
  }
  return {ok: true, order: topo.order, lb, pred, trace};
}

/** One pass along `axis`: build, sort, relax, move (sizes unchanged), check independently. */
export function compactAxis(cells, axis, gap, origin = [0, 0], {chip = null} = {}) {
  const graph = buildAxisConstraints(cells, axis, gap);
  if (!graph.ok) return {ok: false, axis, error: graph.error, graph};
  const lp = longestPath(graph, axis === 'x' ? origin[0] : origin[1]);
  if (!lp.ok) return {ok: false, axis, error: lp.error, graph};
  const lo = LO[axis];
  const moved = cells.map(c => ({...c, [lo]: lp.lb[c.id]}));
  const moves = cells.map((c, i) => ({id: c.id, from: c[lo], to: moved[i][lo]})).filter(m => m.from !== m.to);
  return {ok: true, axis, graph, order: lp.order, lb: lp.lb, pred: lp.pred, trace: lp.trace, cells: moved, moves,
    metrics: metrics(moved, {chip}), check: checkLayout(moved, {reference: cells, gap, origin})};
}

/**
 * Sequential 2-D compaction: one pass per axis in `order` (default X then Y), rebuilding the graph each time.
 * Never returns success with an illegal or resized layout. Pure: the input layout is not modified.
 */
export function compact2d(layout, {order = ['x', 'y']} = {}) {
  const v = validateLayout(layout);
  if (!Array.isArray(order) || order.length !== 2 || [...order].sort().join() !== 'x,y') v.errors.push({code: 'order'}), v.ok = false;
  const reference = clone(layout?.cells ?? []);
  if (!v.ok) return {ok: false, errors: v.errors, reference, passes: [], cells: null, metrics: {initial: Array.isArray(layout?.cells) && v.errors.every(e => e.code === 'too-close') ? metrics(layout.cells, layout) : null, final: null}, check: null, ops: []};
  const gap = layout.gap, origin = layout.origin ?? [0, 0], chip = layout.chip ?? null;
  let cur = clone(layout.cells);
  const passes = [];
  for (const axis of order) {
    const p = compactAxis(cur, axis, gap, origin, {chip});
    if (!p.ok) return {ok: false, errors: [p.error], reference, passes, cells: null, metrics: {initial: metrics(reference, {chip}), final: null}, check: null, ops: []};
    passes.push(p);
    cur = p.cells;
  }
  const check = checkLayout(cur, {reference, gap, origin});
  const out = {ok: check.ok, errors: check.ok ? [] : [{code: 'result-illegal'}], reference, order: [...order], gap, origin, passes, cells: cur,
    metrics: {initial: metrics(reference, {chip}), final: metrics(cur, {chip})}, check};
  out.ops = operations(out);
  return out;
}

/**
 * Bounded, explicitly labelled extension (not the source algorithm): repeat the X/Y sequence until no cell moves,
 * at most `maxRounds` times. Each round is a full compact2d; the result reports how many rounds changed anything.
 */
export function compactRepeat(layout, {order = ['x', 'y'], maxRounds = 4} = {}) {
  let cur = layout, rounds = [];
  for (let k = 0; k < maxRounds; k++) {
    const r = compact2d(cur, {order});
    if (!r.ok) return {ok: false, errors: r.errors, rounds};
    const changed = r.passes.some(p => p.moves.length);
    rounds.push({cells: r.cells, metrics: r.metrics.final, changed});
    if (!changed) return {ok: true, stable: true, rounds, cells: r.cells};
    cur = {...cur, cells: r.cells};
  }
  return {ok: true, stable: false, rounds, cells: rounds[rounds.length - 1].cells};
}


/**
 * A deliberately WRONG variant for teaching (never used to grade): the second pass reuses the graph built on the
 * INPUT layout instead of rebuilding it on the layout the first pass produced.
 */
export function compactStale(layout, order = ['x', 'y']) {
  const first = compactAxis(layout.cells, order[0], layout.gap, layout.origin ?? [0, 0]);
  const g = buildAxisConstraints(layout.cells, order[1], layout.gap);
  const lp = longestPath(g, order[1] === 'x' ? (layout.origin ?? [0, 0])[0] : (layout.origin ?? [0, 0])[1]);
  const lo = LO[order[1]];
  return {graph: g, cells: first.cells.map(c => ({...c, [lo]: lp.lb[c.id]}))};
}

/**
 * The source's solver style, for comparison only: sweep the whole edge list again and again until nothing changes,
 * at most |E| + |V| + 1 sweeps. Returns how many sweeps and edge checks that took, next to the topological count.
 */
export function repeatedRelaxation(graph, originValue) {
  const lb = Object.fromEntries(graph.nodes.map(n => [n, n === ORIGIN_NODE ? originValue : -Infinity]));
  let sweeps = 0, checks = 0;
  for (let it = 0; it < graph.edges.length + graph.nodes.length + 1; it++) {
    sweeps++;
    let changed = false;
    for (const e of [...graph.edges].reverse()) { checks++; if (lb[e.from] + e.weight > lb[e.to]) { lb[e.to] = lb[e.from] + e.weight; changed = true; } }
    if (!changed) break;
  }
  return {sweeps, checks, lb, topoChecks: graph.edges.length};
}

// ---------- independent checker (used to grade every result: solver, learner, challenge) ----------

/**
 * Check ANY returned layout against the contract without trusting it: same ids as the reference, integer
 * coordinates, unchanged sizes, inside the origin, every pair legal. Never reads a reported success flag.
 */
export function checkLayout(cells, {reference, gap, origin = [0, 0]}) {
  const problems = [];
  if (!Array.isArray(cells)) return {ok: false, problems: [{code: 'not-a-list'}], illegal: []};
  const ref = new Map(reference.map(c => [c.id, c]));
  const seen = new Set(), good = [];
  cells.forEach((c, i) => {
    if (!c || typeof c !== 'object' || typeof c.id !== 'string') { problems.push({code: 'not-a-cell', at: i}); return; }
    if (seen.has(c.id)) { problems.push({code: 'duplicate', id: c.id}); return; }
    seen.add(c.id);
    if (!ref.has(c.id)) { problems.push({code: 'unknown', id: c.id}); return; }
    if (![c.x, c.y, c.w, c.h].every(isInt)) { problems.push({code: 'not-integer', id: c.id}); return; }
    const r = ref.get(c.id);
    if (c.w !== r.w || c.h !== r.h) problems.push({code: 'resized', id: c.id, from: [r.w, r.h], to: [c.w, c.h]});
    if (c.x < origin[0] || c.y < origin[1]) problems.push({code: 'below-origin', id: c.id});
    good.push(c);
  });
  for (const id of ref.keys()) if (!seen.has(id)) problems.push({code: 'missing', id});
  const illegal = illegalPairs(good, gap);
  for (const [a, b] of illegal) problems.push({code: 'too-close', a, b});
  return {ok: problems.length === 0, problems, illegal};
}

// ---------- operation list: the step-by-step trace shared by the lab, the films and the panel ----------
// One op per visible step; `line` is the pseudocode line (site/js/pseudo.js). The layout only changes at 'apply'.

export function operations(run) {
  const ops = [{op: 'validate', line: 1}, {op: 'copy', line: 2}];
  run.passes.forEach((p, pi) => {
    ops.push({op: 'axis', line: 3, pass: pi, axis: p.axis});
    ops.push({op: 'origin', line: 4, pass: pi, axis: p.axis, n: p.graph.edges.filter(e => e.kind === 'origin').length});
    const sep = p.graph.edges.filter(e => e.kind === 'sep');
    let ei = 0;
    for (const pr of p.graph.pairs) {
      if (pr.need) { const e = sep[ei++]; ops.push({op: 'edge', line: 6, pass: pi, axis: p.axis, edge: e}); }
      else { const sk = p.graph.skipped.find(s => s.a === pr.a && s.b === pr.b); ops.push({op: 'skip', line: 5, pass: pi, axis: p.axis, a: pr.a, b: pr.b, clearance: sk.clearance}); }
    }
    ops.push({op: 'topo', line: 7, pass: pi, axis: p.axis, order: p.order});
    ops.push({op: 'init', line: 8, pass: pi, axis: p.axis});
    p.trace.forEach((r, ri) => ops.push({op: 'relax', line: 9, pass: pi, axis: p.axis, relax: r, ri}));
    ops.push({op: 'apply', line: 10, pass: pi, axis: p.axis, moves: p.moves});
    ops.push({op: 'verify', line: 11, pass: pi, axis: p.axis, ok: p.check.ok});
  });
  ops.push({op: 'done', line: 12});
  return ops;
}

/**
 * The state after op k (inclusive), kept partial: which pass, which constraints exist so far, which lower bounds
 * are known, and the cells as they stand (they move only at an 'apply'). Never silently completes.
 */
export function stateAtOp(run, k) {
  if (!run?.ok) return null;
  const n = run.ops.length - 1;
  const kk = Math.max(0, Math.min(n, k));
  const op = run.ops[kk];
  let cells = clone(run.reference), pass = -1, built = [], lb = null, relaxed = 0, applied = -1, topo = null, skipped = [];
  for (let i = 0; i <= kk; i++) {
    const o = run.ops[i];
    if (o.op === 'axis') { pass = o.pass; built = []; skipped = []; lb = null; relaxed = 0; topo = null; }
    if (o.op === 'origin') built = run.passes[o.pass].graph.edges.filter(e => e.kind === 'origin');
    if (o.op === 'edge') built = [...built, o.edge];
    if (o.op === 'skip') skipped = [...skipped, {a: o.a, b: o.b, clearance: o.clearance}];
    if (o.op === 'topo') topo = o.order;
    if (o.op === 'init') { lb = Object.fromEntries(run.passes[o.pass].graph.nodes.map(v => [v, -Infinity])); lb[ORIGIN_NODE] = run.origin[o.axis === 'x' ? 0 : 1]; }
    if (o.op === 'relax') { lb = {...lb, [o.relax.v]: o.relax.after}; relaxed++; }
    if (o.op === 'apply') { cells = clone(run.passes[o.pass].cells); applied = o.pass; }
  }
  return {k: kk, of: n, op, complete: kk >= n, pass, axis: pass >= 0 ? run.passes[pass].axis : null, built, skipped, topo, lb, relaxed, applied, cells,
    metrics: metrics(cells, run), check: checkLayout(cells, {reference: run.reference, gap: run.gap, origin: run.origin})};
}

/** Index of the first op of a kind in a pass (handy for film cues and the lab's "jump to" buttons). */
export const opIndex = (run, pred) => run.ops.findIndex(pred);

// ---------- upstream views (reported separately, never used for grading) ----------
// Written independently from the audited behaviour (docs/source-audit.md); they are not the original code.

/**
 * The source Python build_constraint_graph + longest_path_compact on cells (boundary nodes L_/R_ or B_/T_, tuples
 * (dst, src, weight)), INCLUDING its first-projecting-neighbour `break`, its projection-only test and its bounded
 * repeated relaxation. Used only to show the missing-constraint counterexample.
 */
export function legacyAxis(cells, axis, gap) {
  const lo = LO[axis], sz = SIZE[axis], other = OTHER[axis];
  const node = (c, hi) => (axis === 'x' ? (hi ? 'R_' : 'L_') : (hi ? 'T_' : 'B_')) + c.id;
  const edges = [], nodes = [];
  for (const c of cells) { nodes.push(node(c, false), node(c, true)); edges.push([node(c, true), node(c, false), c[sz]]); }
  const proj = (a, b) => a[LO[other]] < b[LO[other]] + b[SIZE[other]] && b[LO[other]] < a[LO[other]] + a[SIZE[other]];
  const ordered = [...cells].sort((a, b) => a[lo] - b[lo]);
  for (let i = 0; i < ordered.length; i++) for (let j = i + 1; j < ordered.length; j++) {
    const l = ordered[i], r = ordered[j];
    if (!proj(l, r)) continue;
    if (l[lo] + l[sz] <= r[lo]) edges.push([node(r, false), node(l, true), gap]);
    else if (r[lo] + r[sz] <= l[lo]) edges.push([node(l, false), node(r, true), gap]);
    break; // the source stops at the first projecting neighbour
  }
  const pos = Object.fromEntries(nodes.map(n => [n, 0]));
  let sweeps = 0, checks = 0;
  for (let it = 0; it < edges.length + nodes.length + 1; it++) {
    let changed = false;
    sweeps++;
    for (const [d, s, w] of edges) { checks++; if (pos[s] + w > pos[d]) { pos[d] = pos[s] + w; changed = true; } }
    if (!changed) break;
  }
  return {edges, sweeps, checks, cells: cells.map(c => ({...c, [lo]: pos[node(c, false)]}))};
}


/**
 * The source Python's compact_2d on the source fixture, wires included the way the source does it: a wire takes
 * part in the X graph (as a zero-height object) but not in the Y graph, and the bounding box counts it.
 * Reproduces the reported 20 x 6 -> 14 x 7. Comparison view only.
 */
export function legacyPython2d(layout) {
  const wires = (layout.wires ?? []).map(w => ({id: w.id, x: w.x0, y: w.y0, w: w.x1 - w.x0, h: w.y1 - w.y0, wire: true}));
  const objs = [...layout.cells, ...wires];
  const afterX = legacyAxis(objs, 'x', layout.gap).cells;
  const cellsX = afterX.filter(o => !o.wire), wiresX = afterX.filter(o => o.wire);
  const afterY = legacyAxis(cellsX, 'y', layout.gap).cells;
  const toWire = o => ({id: o.id, x0: o.x, y0: o.y, x1: o.x + o.w, y1: o.y + o.h});
  const final = {cells: afterY, wires: wiresX.map(toWire)};
  return {initial: legacyPythonStats(layout), final: legacyPythonStats(final), cells: afterY, wires: final.wires};
}

/** Source Python layout_stats bbox (wires included, zero-height counted as height 1 in object area). */
export function legacyPythonStats(layout) {
  const objs = [...layout.cells.map(c => ({x0: c.x, y0: c.y, x1: x1(c), y1: y1(c)})), ...(layout.wires ?? [])];
  const bx0 = Math.min(...objs.map(o => o.x0)), by0 = Math.min(...objs.map(o => o.y0)), bx1 = Math.max(...objs.map(o => o.x1)), by1 = Math.max(...objs.map(o => o.y1));
  const area = objs.reduce((s, o) => s + (o.x1 - o.x0) * Math.max(1, o.y1 - o.y0), 0);
  return {width: bx1 - bx0, height: by1 - by0, objectArea: area, objectCount: objs.length};
}

// ---------- fixtures ----------

/** Prepare the fixture file: scenes keep their declared inputs. */
export function prepareFixtures(raw) {
  const out = {};
  for (const [id, s] of Object.entries(raw.scenes)) out[id] = {...clone(s), id};
  out._source = clone(raw.source ?? null);
  return out;
}
/** The layout object of a scene (with optional overrides), ready for compact2d(). */
export const sceneLayout = (s, over = {}) => ({gap: s.gap, origin: s.origin ?? [0, 0], cells: s.cells, chip: s.chip ?? null, wires: s.wires ?? [], ...over});
export const runScene = (s, order = ['x', 'y'], over = {}) => compact2d(sceneLayout(s, over), {order});
