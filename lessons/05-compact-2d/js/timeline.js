// Deterministic random-access timeline: stateAt(t) depends only on t, the fixtures, the script and the clock.
// No wall clock, no randomness, no accumulated history. Every coordinate, constraint and bound is recomputed by
// domain.js (runs are memoised by their inputs only, which does not change any result).
import {runScene, stateAtOp, clone, edgeId, sceneLayout, legacyAxis, checkLayout, metrics, compactRepeat, compactStale, ORIGIN_NODE} from './domain.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = v => { const p = clamp(v); return p * p * (3 - 2 * p); };

/** Index of the cue whose picture window contains t (windows are contiguous and half-open). */
export function cueIndexAt(t, clock) {
  const segs = clock.segments;
  for (let i = 0; i < segs.length; i++) if (t < segs[i].sceneEnd) return i;
  return segs.length - 1;
}

export function validateClock(clock, script, {allowProvisional = false} = {}) {
  if (!clock || !Array.isArray(clock.segments) || !clock.segments.length) throw new TypeError('clock.segments required');
  if (clock.provisional && !allowProvisional) throw new Error('final film cannot use a provisional clock');
  let prev = 0;
  clock.segments.forEach((s, i) => {
    if (s.id !== script.cues[i]?.id) throw new Error(`clock/script order mismatch at ${i}: ${s.id}`);
    if (!(s.start >= 0 && s.start <= s.end && s.end <= s.sceneEnd && s.sceneEnd <= clock.duration)) throw new Error(`bad times in ${s.id}`);
    if (Math.abs(s.start - prev) > 1e-9) throw new Error(`gap before ${s.id}`);
    if (s.lines.length !== script.cues[i].lines.length) throw new Error(`line count mismatch in ${s.id}`);
    for (const L of s.lines) if (!(L.start >= s.start - 1e-9 && L.end <= s.end + 1e-9 && L.start < L.end)) throw new Error(`bad line in ${s.id}`);
    prev = s.sceneEnd;
  });
  if (Math.abs(prev - clock.duration) > 1e-9) throw new Error('clock does not end at duration');
  return true;
}

const memo = new Map();
/** The compaction run of a scene for an order (pure; memoised by scene id + order + fixture identity). */
export function runOf(FX, scene, order = 'xy') {
  const key = `${scene}|${order}`;
  let m = memo.get(FX);
  if (!m) { m = new Map(); memo.set(FX, m); }
  if (!m.has(key)) m.set(key, runScene(FX[scene], order.split('')));
  return m.get(key);
}
const find = (run, pred, from = 0) => { for (let i = from; i < run.ops.length; i++) if (pred(run.ops[i])) return i; return -1; };
/** Op indices of a pass: first/last op of a kind. */
export function opsOf(run, pass) {
  const idx = (op, last = false) => { let r = -1; run.ops.forEach((o, i) => { if (o.pass === pass && o.op === op && (last || r < 0)) r = i; }); return r; };
  return {axis: idx('axis'), origin: idx('origin'), firstEdge: find(run, o => o.pass === pass && (o.op === 'edge' || o.op === 'skip')), lastBuild: Math.max(idx('edge', true), idx('skip', true), idx('origin')),
    topo: idx('topo'), init: idx('init'), firstRelax: idx('relax'), lastRelax: idx('relax', true), apply: idx('apply'), verify: idx('verify')};
}
const lerpOp = (a, b, p) => Math.round(a + (b - a) * clamp(p));

// A board request: which scene and order, how far the run has gone (op index), what to show.
const B = (scene, o = {}) => ({scene, order: 'xy', ...o});

/** Build the cue-specific picture. `c` holds timing helpers for this cue. */
const CUES = {
  // ---------- concise ----------
  title() { return {board: B('source', {step: 'input', bbox: true}), panel: {kind: 'title'}}; },
  problem(FX, c) { return {board: B('source', {step: 'input', bbox: c.li >= 1, wires: c.li >= 2}), panel: {kind: 'terms', reveal: c.li + 1}}; },
  legal(FX, c) {
    const sc = ['exact', 'touch', 'buggy'][c.li] ?? 'buggy';
    return {board: B(sc, {step: 'input', illegal: sc === 'buggy', gapMark: sc !== 'buggy'}), panel: {kind: 'legal', scene: sc, step: c.li}};
  },
  onex(FX, c) {
    const run = runOf(FX, 'two'), o = opsOf(run, 0);
    const step = c.li === 0 ? 0 : c.li === 1 ? o.lastBuild : lerpOp(o.firstRelax, o.verify, c.lp(2, 0.1, 0.8));
    return {board: B('two', {step, constraints: true, hi: 'current', lb: c.li >= 2, cand: c.li >= 2, ghost: c.li >= 2}), panel: {kind: 'ineq', scene: 'two', step: c.li}, intermediate: c.li === 2 && step < o.verify};
  },
  pairs(FX, c) {
    const run = runOf(FX, 'missed'), o = opsOf(run, 0);
    const build = []; for (let i = o.firstEdge; i <= o.lastBuild; i++) build.push(i);
    const step = build[Math.min(build.length - 1, c.li)] ?? o.lastBuild;
    return {board: B('missed', {step, constraints: true, hi: 'current', skipMark: true}), panel: {kind: 'pairs', scene: 'missed', axis: 'x', upto: c.li}, intermediate: true};
  },
  longest(FX, c) {
    const run = runOf(FX, 'source'), o = opsOf(run, 0);
    const step = c.li === 0 ? o.init : lerpOp(o.firstRelax, o.lastRelax, c.lp(c.li, 0, 0.85) * (c.li === 1 ? 0.5 : 1) + (c.li === 2 ? 0 : 0));
    const s2 = c.li >= 2 ? lerpOp(o.firstRelax + Math.floor((o.lastRelax - o.firstRelax) / 2), o.lastRelax, c.lp(2, 0, 0.8)) : step;
    return {board: B('source', {step: s2, constraints: true, hi: 'current', lb: true, cand: true}), panel: {kind: 'relax', scene: 'source', step: s2}, intermediate: true};
  },
  trace(FX, c) {
    const run = runOf(FX, 'source'), o = opsOf(run, 0);
    return {board: B('source', {step: c.li >= 1 ? o.verify : o.lastRelax, constraints: c.li === 0, lb: c.li === 0, ghost: c.li >= 1, moves: c.li >= 1}), panel: {kind: 'exec', scene: 'source', pass: 0, moved: c.li >= 1}, intermediate: c.li === 0};
  },
  ypass(FX, c) {
    const run = runOf(FX, 'source'), o = opsOf(run, 1);
    const step = c.li === 0 ? o.lastBuild : c.li === 1 ? o.lastRelax : run.ops.length - 1;
    return {board: B('source', {step, constraints: true, skipMark: c.li === 0, lb: c.li === 1, ghost: c.li >= 2 ? 'pass0' : false, moves: c.li >= 2, bbox: c.li >= 2}), panel: {kind: 'ypass', scene: 'source', step: c.li}, intermediate: c.li < 2};
  },
  metrics(FX, c) { return {board: B('source', {step: 'end', ghost: 'ref', bbox: true, bboxGhost: true, wires: true}), panel: {kind: 'metrics', scene: 'source', reveal: c.li + 1}}; },
  pseudo(FX, c) {
    const run = runOf(FX, 'source');
    const marks = [find(run, o => o.op === 'origin'), find(run, o => o.op === 'edge'), find(run, o => o.op === 'relax'), find(run, o => o.op === 'apply'), find(run, o => o.op === 'axis' && o.pass === 1)];
    const step = marks[Math.min(marks.length - 1, c.li)];
    return {board: B('source', {step, constraints: true, lb: c.li === 2, hi: 'current', cand: c.li === 2}), panel: {kind: 'code', scene: 'source', step, lines: [[4], [5, 6], [8, 9], [10, 11], [3, 4, 5]][c.li] ?? []}, intermediate: true};
  },
  proof(FX, c) { return {board: B('missed', {step: opsOf(runOf(FX, 'missed'), 0).verify, ghost: 'ref', constraints: 'pass0', moves: true}), panel: {kind: 'notes', set: 'proof', reveal: c.li + 1}}; },
  complexity(FX, c) { return {board: B('play', {step: opsOf(runOf(FX, 'play'), 0).lastBuild, constraints: true, labels: 'id'}), panel: {kind: 'complexity', reveal: c.li + 1}, intermediate: true}; },
  bug(FX, c) {
    if (c.li === 0) return {board: B('missed', {step: 'input', legacyEdges: true}), panel: {kind: 'bug', step: 0}};
    if (c.li === 1) return {board: B('buggy', {step: 'input', illegal: true, ghostScene: 'missed', bbox: true}), panel: {kind: 'bug', step: 1}};
    return {board: B('missed', {step: opsOf(runOf(FX, 'missed'), 0).verify, constraints: 'pass0', ghost: 'ref', bbox: true}), panel: {kind: 'bug', step: 2}};
  },
  order(FX, c) {
    const two = c.li >= 2;
    return {board: two ? null : B('order', {order: c.li === 1 ? 'yx' : 'xy', step: 'end', ghost: 'ref', bbox: true}), boards2: two ? [B('order', {order: 'xy', step: 'end', bbox: true, header: 'XY'}), B('order', {order: 'yx', step: 'end', bbox: true, header: 'YX'})] : null, panel: {kind: 'order', scene: 'order', step: c.li}};
  },
  takeaway(FX, c) { return {board: B('play', {step: 'end', ghost: 'ref', bbox: true}), panel: {kind: 'notes', set: 'summary', reveal: c.li + 1}}; },
  // ---------- advanced ----------
  conv(FX, c) { const sc = c.li === 0 ? 'exact' : c.li === 1 ? 'touch' : 'buggy'; return {board: B(sc, {step: 'input', illegal: sc === 'buggy', gapMark: sc !== 'buggy'}), panel: {kind: 'notes', set: 'conv', reveal: c.li + 1}}; },
  scopes(FX, c) { return {board: B('source', {step: c.li >= 1 ? 'end' : 'input', bbox: true, wires: true, ghost: c.li >= 1 ? 'ref' : false}), panel: {kind: 'scopes', step: c.li}}; },
  nodes(FX, c) { return {board: B('missed', {step: 'input', legacyEdges: true}), panel: {kind: 'nodes', step: c.li}}; },
  relaxrep(FX, c) { const run = runOf(FX, 'play'), o = opsOf(run, 0); return {board: B('play', {step: c.li === 0 ? o.lastBuild : o.lastRelax, constraints: true, lb: c.li >= 1, labels: 'id'}), panel: {kind: 'relaxrep', scene: 'play', step: c.li}, intermediate: true}; },
  order2(FX, c) { return {board: null, boards2: [B('order', {order: 'xy', step: 'end', bbox: true, header: 'XY'}), B('order', {order: 'yx', step: 'end', bbox: true, header: 'YX'})], panel: {kind: 'notes', set: 'order2', reveal: c.li + 1}}; },
  rebuild(FX, c) {
    if (c.li === 0) return {board: B('order', {step: opsOf(runOf(FX, 'order'), 0).verify, ghost: 'ref'}), panel: {kind: 'rebuild', step: 0}};
    if (c.li === 1) return {board: B('order', {stale: true, ghost: 'pass0'}), panel: {kind: 'rebuild', step: 1}};
    return {board: B('order', {step: 'end', ghost: 'pass0', constraints: 'pass1', bbox: true}), panel: {kind: 'rebuild', step: 2}};
  },
  degenerate(FX, c) { const sc = ['empty', 'single', 'origin'][Math.min(2, c.li)]; return {board: B(sc, {step: 'end', ghost: 'ref', bbox: true, moves: true}), panel: {kind: 'degenerate', scene: sc}}; },
  repeat(FX, c) { return {board: B('order', {step: 'end', ghost: 'ref', bbox: true}), panel: {kind: 'repeat', scene: 'order', step: c.li}}; },
  wires(FX, c) { return {board: B('source', {step: c.li === 0 ? 'input' : 'end', wires: true, ghost: c.li >= 1 ? 'ref' : false, bbox: true}), panel: {kind: 'notes', set: 'wires', reveal: c.li + 1}}; },
  limits(FX, c) { return {board: B('play', {step: 'end', ghost: 'ref', bbox: true}), panel: {kind: 'notes', set: 'limits', reveal: c.li + 1}}; },
  // ---------- popular-science film (cut to music) ----------
  city_story(FX, c) { return {board: B('city', {step: 'input', bbox: c.li >= 1, labels: 'id'}), panel: {kind: 'story', set: 'city', reveal: c.li + 1}}; },
  squeeze_story(FX, c) { return {board: B('city', {step: 'end', ghost: 'ref', ghostOnly: true, bbox: false, labels: 'id'}), panel: {kind: 'story', set: 'squeeze', reveal: c.li + 1}}; },
  rule_story(FX, c) { const sc = c.li === 2 ? 'buggy' : 'exact'; return {board: B(sc, {step: 'input', gapMark: sc === 'exact', illegal: sc === 'buggy'}), panel: {kind: 'story', set: 'rule', reveal: c.li + 1}}; },
  title_story(FX, c) {
    const hits = c.hits.filter(h => h >= c.seg.start - 0.05 && h <= (c.sections.lock ?? c.seg.start + 2) + 0.05);
    const shown = hits.filter(h => h <= c.T).length;
    return {board: B('city', {step: 'end', labels: 'id'}), dim: true, panel: {kind: 'title', shown: c.T >= (c.sections.lock ?? c.seg.start) + 0.8 ? 99 : shown}};
  },
  x_story(FX, c) {
    const run = runOf(FX, 'city'), o = opsOf(run, 0);
    const step = c.li === 0 ? o.lastBuild : lerpOp(o.firstRelax, o.verify, c.lp(1, 0, 0.8));
    return {board: B('city', {step, constraints: c.li === 0 || step < o.apply, lb: c.li === 1 && step < o.apply, ghost: step >= o.apply ? 'ref' : false, moves: step >= o.apply, labels: 'id'}), panel: {kind: 'story', set: 'x', reveal: c.li + 1}, intermediate: step < o.verify};
  },
  edge_story(FX, c) { const run = runOf(FX, 'two'), o = opsOf(run, 0); return {board: B('two', {step: o.lastBuild, constraints: true, hi: 'current', gapMark: true}), panel: {kind: 'ineq', scene: 'two', step: 1, story: true}, intermediate: true}; },
  longest_story(FX, c) {
    const run = runOf(FX, 'source'), o = opsOf(run, 0);
    const step = lerpOp(o.firstRelax, o.lastRelax, (c.li + c.lp(c.li, 0.05, 0.8)) / 3);
    return {board: B('source', {step, constraints: true, hi: 'current', lb: true, cand: true}), panel: {kind: 'story', set: 'longest', reveal: c.li + 1, graph: {scene: 'source', step}}, intermediate: true};
  },
  y_story(FX, c) {
    const run = runOf(FX, 'city'), o = opsOf(run, 1);
    const step = c.li === 0 ? o.lastBuild : lerpOp(o.firstRelax, o.verify, c.lp(1, 0, 0.8));
    return {board: B('city', {step, constraints: c.li === 0 || step < o.apply, ghost: step >= o.apply ? 'pass0' : false, moves: step >= o.apply, labels: 'id'}), panel: {kind: 'story', set: 'y', reveal: c.li + 1}, intermediate: step < o.verify};
  },
  result_story(FX, c) { return {board: B('city', {step: 'end', ghost: 'ref', bbox: true, bboxGhost: c.li >= 0, labels: 'id'}), panel: {kind: 'story', set: 'result', reveal: c.li + 1}}; },
  order_story(FX, c) { return {board: null, boards2: [B('order', {order: 'xy', step: 'end', bbox: true, header: 'XY'}), B('order', {order: 'yx', step: 'end', bbox: c.li >= 1, header: 'YX', hideCells: c.li === 0})], panel: {kind: 'story', set: 'order', reveal: c.li + 1}}; },
  missed_story(FX, c) { return {board: B(c.li === 0 ? 'missed' : 'buggy', {step: 'input', legacyEdges: c.li === 0, illegal: c.li >= 1}), panel: {kind: 'story', set: 'missed', reveal: c.li + 1}}; },
  wire_story(FX, c) { return {board: B('source', {step: c.li >= 1 ? 'end' : 'input', wires: true, ghost: c.li >= 1 ? 'ref' : false}), panel: {kind: 'story', set: 'wire', reveal: c.li + 1}}; },
  limits_story(FX, c) { return {board: null, boards2: [B('transfer', {order: 'xy', step: 'end', bbox: true, header: 'XY'}), B('transfer', {order: 'yx', step: 'end', bbox: true, header: 'YX'})], panel: {kind: 'story', set: 'limits', reveal: c.li + 1}}; },
  chip_story(FX, c) {
    const run = runOf(FX, 'play');
    const step = lerpOp(0, run.ops.length - 1, (c.li + c.lp(c.li, 0, 0.9)) / 6);
    return {board: B('play', {step, constraints: true, lb: false, ghost: 'ref', labels: 'id', bbox: step >= run.ops.length - 1}), panel: {kind: 'story', set: 'chip', reveal: c.li + 1}, intermediate: step < run.ops.length - 1};
  },
  end_story(FX, c) { return {board: B('play', {step: 'end', labels: 'id'}), dim: true, panel: {kind: 'end', credit: c.li >= 1}}; },
  // Lab walkthrough: recorded screenshots of the real page (scripts/record-walk.mjs), a cursor that travels between
  // the recorded pointer positions, and a click ring. Still a pure function of t and the recorded data.
  walk(FX, c) {
    const shots = c.walk?.shots?.[c.cue.id] ?? [];
    const u = clamp((c.T - c.seg.start) / Math.max(0.001, c.seg.sceneEnd - c.seg.start));
    let k = 0;
    shots.forEach((s, i) => { if (s.at <= u) k = i; });
    const cur = shots[k] ?? null, prev = shots[k - 1] ?? cur;
    const since = cur ? (c.T - (c.seg.start + cur.at * (c.seg.sceneEnd - c.seg.start))) : 0;
    const move = ease(since / 0.45);
    const cursor = cur && prev ? [prev.cursor[0] + (cur.cursor[0] - prev.cursor[0]) * move, prev.cursor[1] + (cur.cursor[1] - prev.cursor[1]) * move].map(v => +v.toFixed(2)) : null;
    const full = [0, 0, c.walk?.viewport?.w ?? 1440, c.walk?.viewport?.h ?? 810];
    const f0 = prev?.focus ?? full, f1 = cur?.focus ?? full;
    const focus = f0.map((v, i) => +(v + (f1[i] - v) * move).toFixed(2));
    const shown = cur && since < 0.45 && prev !== cur ? prev : cur;
    const click = cur?.click && since >= 0.45 && since < 0.95 ? +((since - 0.45) / 0.5).toFixed(3) : null;
    return {board: null, panel: {kind: 'walk', step: c.cue.id, n: c.nWalk}, walk: shown ? {img: shown.img, cursor, click, focus, viewport: c.walk.viewport} : null};
  },
};

/**
 * stateAt(t, fixtures, script, clock): the complete semantic state at time t.
 */
export function stateAt(time, fixtures, script, clock, {walk = null} = {}) {
  if (!Number.isFinite(time)) throw new TypeError('A finite time is required.');
  const t = clamp(time, 0, clock.duration);
  const i = cueIndexAt(t, clock);
  const seg = clock.segments[i], cue = script.cues[i];
  if (!cue || cue.id !== seg.id) throw new Error(`Missing script cue for ${seg.id}`);
  const L = seg.lines;
  let li = 0;
  for (let k = 0; k < L.length; k++) if (L[k].start <= t) li = k;
  const raw = k => (k < li ? 1 : k > li ? 0 : clamp((t - L[k].start) / (L[k].end - L[k].start)));
  const lp = (k, a = 0, b = 1) => ease((raw(k) - a) / (b - a));
  const scene = cue.scene ?? cue.id;
  const build = CUES[scene];
  if (!build) throw new Error(`No picture for scene ${scene} (cue ${cue.id})`);
  const nWalk = script.cues.filter(q => (q.scene ?? q.id) === 'walk').length;
  const pic = build(fixtures, {li, raw, lp, T: t, seg, hits: clock.track?.hits ?? [], sections: clock.track?.sections ?? {}, cue, walk, nWalk});
  const line = cue.lines[li];
  const captionOn = t >= L[li].start && t < L[li].end && Boolean(line.zh || line.en);
  const board = pic.board ? resolveBoard(fixtures, pic.board) : null;
  const boards2 = pic.boards2 ? pic.boards2.map(b => resolveBoard(fixtures, b)) : null;
  return {
    time: t, duration: clock.duration, cueIndex: i, cueId: cue.id, chapter: cue.chapter, layout: cue.layout,
    lineIndex: li, lineProgress: raw(li), cueProgress: clamp((t - seg.start) / (seg.sceneEnd - seg.start)),
    caption: captionOn ? {zh: cue.lines[li].zh, en: cue.lines[li].en, id: `${cue.id}-${li + 1}`} : null,
    intermediate: Boolean(pic.intermediate), dim: Boolean(pic.dim),
    board, boards2, panel: pic.panel, report: board?.info ?? boards2?.[0]?.info ?? null, walk: pic.walk ?? null,
  };
}

/**
 * resolveBoard(fixtures, request) -> {view (for Board), graph (for Graph), info (numbers for the panel), request}.
 * Everything is recomputed here from the scene input; nothing is stored in the films.
 */
export function resolveBoard(FX, req) {
  const base = FX[req.scene];
  if (!base) throw new Error(`unknown scene ${req.scene}`);
  const scene = clone(base);
  const order = req.order ?? 'xy';
  // diagnostic scenes (an illegal input) are drawn as they are; nothing is compacted
  if (base.diagnostic) {
    const ref = req.ghostScene ? FX[req.ghostScene].cells : null;
    const chk = checkLayout(base.cells, {reference: base.cells, gap: base.gap, origin: base.origin});
    const view = {scene, cells: base.cells, illegal: req.illegal ? chk.illegal : [], bbox: Boolean(req.bbox), ghost: ref, header: req.header, labels: req.labels};
    return {...view, view, graph: null, info: {scene: req.scene, diagnostic: true, order, cells: base.cells, illegal: chk.illegal, metrics: metrics(base.cells, scene), partial: false, k: null}, request: clone(req)};
  }
  const run = runOf(FX, req.scene, order);
  const n = run.ops.length - 1;
  if (req.stale) {
    const st = compactStale(sceneLayout(base), order.split(''));
    const chk = checkLayout(st.cells, {reference: base.cells, gap: base.gap, origin: base.origin});
    const view = {scene, cells: st.cells, ghost: req.ghost === 'pass0' ? run.passes[0].cells : null, illegal: chk.illegal, bbox: false, header: req.header, axis: order[1]};
    return {...view, view, graph: null, info: {scene: req.scene, order, stale: st, illegal: chk.illegal, cells: st.cells, partial: false, k: null, run}, request: clone(req)};
  }
  const k = req.step === 'input' ? 0 : req.step === 'end' || req.step === undefined ? n : Math.max(0, Math.min(n, req.step));
  const st = stateAtOp(run, k);
  const op = st.op;
  const passIdx = st.pass;
  const p = passIdx >= 0 ? run.passes[passIdx] : null;
  let constraints = [];
  if (req.constraints === true) constraints = st.built;
  else if (req.constraints === 'pass0') constraints = run.passes[0].graph.edges;
  else if (req.constraints === 'pass1') constraints = run.passes[1].graph.edges;
  let legacy = null;
  if (req.legacyEdges) {
    legacy = legacyAxis(base.cells, 'x', base.gap);
    constraints = legacy.edges.filter(([d, s]) => d.startsWith('L_') && s.startsWith('R_')).map(([d, s, w]) => ({from: s.slice(2), to: d.slice(2), weight: base.cells.find(c => c.id === s.slice(2)).w + w, kind: 'sep'}));
  }
  const axis = req.constraints === 'pass1' ? run.passes[1].axis : req.constraints === 'pass0' ? run.passes[0].axis : st.axis ?? 'x';
  const curEdge = op.op === 'edge' ? op.edge : op.op === 'relax' ? (p?.graph.edges.find(e => e.from === op.relax.u && e.to === op.relax.v) ?? null) : null;
  const hiEdge = req.hi === 'current' && curEdge ? edgeId(curEdge) : typeof req.hi === 'string' && req.hi !== 'current' ? req.hi : null;
  const ghost = req.ghost === 'ref' || req.ghost === true ? run.reference : req.ghost === 'pass0' ? run.passes[0].cells : null;
  const moves = req.moves && st.applied >= 0 ? run.passes[st.applied].moves.map(m => ({...m, axis: run.passes[st.applied].axis})) : [];
  const cand = req.cand && op.op === 'relax' && op.relax.v !== ORIGIN_NODE ? {id: op.relax.v, value: op.relax.cand, axis: op.axis} : null;
  const lbCells = req.lb && st.lb ? Object.fromEntries(Object.entries(st.lb).filter(([id]) => id !== ORIGIN_NODE)) : null;
  const view = {
    scene, cells: req.hideCells ? [] : req.ghostOnly ? run.reference : st.cells, ghost: req.ghostOnly ? st.cells : ghost, ghostColor: req.ghostOnly ? '#76cbb5' : undefined,
    constraints, axis, hiEdge, hiEdgeObj: curEdge, cand, lb: lbCells, moves, bbox: Boolean(req.bbox), bboxGhost: Boolean(req.bboxGhost),
    wires: req.wires !== false, illegal: req.illegal ? st.check.illegal : [], header: req.header, labels: req.labels,
    partial: st.complete || req.step === 'input' || req.step === 0 ? null : {k: st.k, n},
  };
  const graph = p && st.topo ? {nodes: st.topo, edges: st.built, lb: st.lb, hi: curEdge && op.op === 'relax' ? edgeId(curEdge) : null, axis: p.axis,
    done: new Set(run.ops.slice(0, k + 1).filter(o => o.op === 'relax' && o.pass === passIdx).map(o => `${o.relax.u}>${o.relax.v}`))} : p ? {nodes: p.graph.nodes, edges: st.built, lb: null, axis: p.axis, done: new Set()} : null;
  const info = {scene: req.scene, order, run, k, n, op, state: st, partial: !st.complete && req.step !== 'input', pass: passIdx, axis: st.axis, cells: st.cells,
    metrics: st.metrics, check: st.check, legacy, curEdge};
  return {...view, view, graph, info, request: clone(req)};
}

/** What "Try this frame" hands to the lab: the actual scene, order, input layout and op index on screen. */
export function labHandoff(state) {
  const b = state.board ?? state.boards2?.[0];
  if (!b || state.layout === 'title' || b.info.diagnostic || b.info.stale) return b?.info?.diagnostic && state.layout !== 'title' ? {
    scene: b.info.scene, order: 'xy', layout: {gap: b.scene.gap, origin: clone(b.scene.origin), cells: clone(b.info.cells)}, step: null, diagnostic: true,
    cueId: state.cueId, time: state.time, intermediate: state.intermediate} : null;
  const run = b.info.run;
  return {
    scene: b.info.scene, order: b.info.order, layout: {gap: run.gap, origin: clone(run.origin), cells: clone(run.reference)},
    step: b.info.partial ? b.info.k : null, cueId: state.cueId, time: state.time, intermediate: state.intermediate,
  };
}

/** Frame index <-> time mapping used by both the renderer and the web player. */
export const frameTime = (frame, fps) => frame / fps;
export const frameAt = (seconds, fps) => Math.floor(seconds * fps + 1e-6);
