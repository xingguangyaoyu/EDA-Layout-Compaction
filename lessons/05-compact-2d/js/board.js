// Shared SVG drawings for compaction layouts. The film renderer, the live lab, the Try-it panel, the lesson figures,
// the slides and the Python result view all call Board() and Graph(). They only DRAW a view; every coordinate,
// constraint, lower bound and metric they print comes from domain.js.
import {metrics, ORIGIN_NODE, OTHER, LO, SIZE, x1, y1, edgeId} from './domain.js';

// House palette (dark technical films): ivory text, gold focus, teal main accent, rose for an error.
export const THEME = {bg: '#081a22', tile: '#0c2129', grid: '#12303a', gridMajor: '#1b3d47', axis: '#3d5d64', tick: '#6f8a8c', ink: '#eeeadd', muted: '#8fa3a3',
  gold: '#ddbd78', teal: '#76cbb5', rose: '#d99a9a', sage: '#9fc79a', blue: '#86a9e0', violet: '#c9a0dc', wire: '#6f9ea0', cell: '#12383f', cellLine: '#76cbb5'};
export const ROLE = {cell: THEME.teal, ghost: THEME.muted, student: '#e0b0ff', ref: THEME.gold, edge: THEME.blue};

export const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const E = escapeText;
const n1 = v => Math.round(v * 10) / 10;
const isWide = ch => /[⺀-鿿豈-﫿＀-￯]/.test(ch);
export const textWidth = (str, fs, mono = true) => { let w = 0; for (const ch of String(str)) w += isWide(ch) ? fs : fs * (mono ? 0.6 : 0.55); return w; };

const L = {
  zh: {partial: (k, n) => `进行中：第 ${k} / ${n} 步`, invalid: '输入无效：先修正', wire: '导线（背景，不计入单元）', bbox: '单元包围盒', origin: '原点', chip: '芯片边框（固定）', tooClose: '太近', stale: '已过时'},
  en: {partial: (k, n) => `in progress: step ${k} of ${n}`, invalid: 'invalid input: fix it first', wire: 'wire (context, not a cell)', bbox: 'cell bounding box', origin: 'origin', chip: 'chip outline (fixed)', tooClose: 'too close', stale: 'stale'},
};

/** World extent used for a scene: the chip outline if any, else everything drawn plus a margin. Fixed per scene. */
export function extentOf(scene, extra = []) {
  if (scene.chip) return {...scene.chip};
  const all = [...(scene.cells ?? []), ...extra];
  const o = scene.origin ?? [0, 0];
  if (!all.length) return {x0: o[0], y0: o[1], x1: o[0] + 6, y1: o[1] + 4};
  return {x0: Math.min(o[0], ...all.map(c => c.x)), y0: Math.min(o[1], ...all.map(c => c.y)), x1: Math.max(...all.map(x1)) + 1, y1: Math.max(...all.map(y1)) + 1};
}

/** Layout geometry for a given pixel box: the SAME formula is used to draw and to invert pointer positions. */
export function frame(view, {width, height, compact = false}) {
  const ex = view.extent ?? extentOf(view.scene);
  const padL = compact ? 30 : 62, padR = compact ? 12 : 30, padT = (view.header || view.invalid || view.stale || (view.partial && view.partial.k < view.partial.n)) ? (compact ? 30 : 72) : (compact ? 14 : 34), padB = compact ? 26 : 64;
  const W = ex.x1 - ex.x0, H = ex.y1 - ex.y0;
  const s = Math.min((width - padL - padR) / W, (height - padT - padB) / H);
  const ox = padL + (width - padL - padR - s * W) / 2, oy = padT + (height - padT - padB - s * H) / 2;
  return {ex, s, ox, oy, X: x => ox + (x - ex.x0) * s, Y: y => oy + (ex.y1 - y) * s, toWorld: (px, py) => [ex.x0 + (px - ox) / s, ex.y1 - (py - oy) / s]};
}

/**
 * Board(view, opts) -> SVG string.
 * view: {scene, cells, ghost, bbox, bboxGhost, constraints, axis, hiEdge, hiCell, cand: {id, axis, value}, lb: {id: v},
 *        moves: [{id, from, to}], illegal: [[a, b]], wires: bool, origin: bool, header, partial: {k, n}, invalid,
 *        cellColor, ghostColor, ghostLabel, stale, labels: 'full' | 'id', extent}
 */
export function Board(view, {width = 840, height = 600, lang = 'zh', compact = false, id = 'board', pickable = false, font = null} = {}) {
  const t = L[lang] ?? L.zh;
  const sc = view.scene;
  const gap = sc.gap ?? 0, origin = sc.origin ?? [0, 0];
  const F = frame(view, {width, height, compact});
  const {ex, s, X, Y} = F;
  const fs = font ?? (compact ? 12 : 20);
  // Film / page boards: no label smaller than 0.95 × the cell font (keeps every film label at ≥ 16.5 px on the 1920 frame).
  const S = v => compact ? v : Math.max(v, fs * 0.95);
  const cells = view.cells ?? sc.cells ?? [];
  const byId = Object.fromEntries(cells.map(c => [c.id, c]));
  const parts = [`<rect x="0" y="0" width="${width}" height="${height}" fill="${THEME.bg}"/>`];
  // grid: one line per unit, a stronger line every 5 units
  const step = s >= 14 ? 1 : 2;
  for (let x = ex.x0; x <= ex.x1; x += step) parts.push(`<line x1="${n1(X(x))}" y1="${n1(Y(ex.y0))}" x2="${n1(X(x))}" y2="${n1(Y(ex.y1))}" stroke="${x % 5 === 0 ? THEME.gridMajor : THEME.grid}" stroke-width="1"/>`);
  for (let y = ex.y0; y <= ex.y1; y += step) parts.push(`<line x1="${n1(X(ex.x0))}" y1="${n1(Y(y))}" x2="${n1(X(ex.x1))}" y2="${n1(Y(y))}" stroke="${y % 5 === 0 ? THEME.gridMajor : THEME.grid}" stroke-width="1"/>`);
  // ticks
  const af = compact ? 10 : S(Math.round(fs * 0.75));
  const tickEvery = s >= 34 ? 1 : s >= 16 ? 2 : 5;
  for (let x = ex.x0; x <= ex.x1; x++) if ((x - ex.x0) % tickEvery === 0) parts.push(`<text x="${n1(X(x))}" y="${n1(Y(ex.y0) + af + (compact ? 4 : 8))}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.tick}" text-anchor="middle">${x}</text>`);
  for (let y = ex.y0; y <= ex.y1; y++) if ((y - ex.y0) % tickEvery === 0) parts.push(`<text x="${n1(X(ex.x0) - (compact ? 5 : 10))}" y="${n1(Y(y) + af * 0.36)}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.tick}" text-anchor="end">${y}</text>`);
  if (!compact) parts.push(`<text x="${n1(X(ex.x1))}" y="${n1(Y(ex.y0) + af * 2 + 12)}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.axis}" text-anchor="end">x →</text><text x="${n1(X(ex.x0) - 10)}" y="${n1(Y(ex.y0) + af * 2 + 12)}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.axis}" text-anchor="end">y ↑</text>`);
  // chip outline (fixed canvas, a different denominator from the cell bbox)
  if (sc.chip && view.chip !== false) parts.push(`<rect x="${n1(X(sc.chip.x0))}" y="${n1(Y(sc.chip.y1))}" width="${n1((sc.chip.x1 - sc.chip.x0) * s)}" height="${n1((sc.chip.y1 - sc.chip.y0) * s)}" fill="none" stroke="${THEME.axis}" stroke-width="1.5"/>`);
  // origin lines (the virtual anchor of each pass)
  if (view.origin !== false && (origin[0] > ex.x0 || origin[1] > ex.y0 || view.axis)) {
    const showX = view.axis !== 'y', showY = view.axis !== 'x';
    if (showX) parts.push(`<line x1="${n1(X(origin[0]))}" y1="${n1(Y(ex.y0))}" x2="${n1(X(origin[0]))}" y2="${n1(Y(ex.y1))}" stroke="${THEME.gold}" stroke-width="${view.axis === 'x' ? 2 : 1}" stroke-dasharray="6 6" opacity="${view.axis === 'x' ? 0.9 : 0.45}"/>`);
    if (showY) parts.push(`<line x1="${n1(X(ex.x0))}" y1="${n1(Y(origin[1]))}" x2="${n1(X(ex.x1))}" y2="${n1(Y(origin[1]))}" stroke="${THEME.gold}" stroke-width="${view.axis === 'y' ? 2 : 1}" stroke-dasharray="6 6" opacity="${view.axis === 'y' ? 0.9 : 0.45}"/>`);
  }
  // context wires (zero height; never moved by the cell compactor)
  if (view.wires !== false) for (const w of sc.wires ?? []) {
    parts.push(`<line x1="${n1(X(w.x0))}" y1="${n1(Y(w.y0))}" x2="${n1(X(w.x1))}" y2="${n1(Y(w.y1))}" stroke="${THEME.wire}" stroke-width="${compact ? 2 : 4}" stroke-dasharray="${compact ? '4 3' : '10 7'}" opacity=".85"/>`);
    if (!compact) {
      // label right of the wire if it fits, otherwise above its left end
      const wl = `${w.id} · ${t.wire}`, wf = S(Math.round(fs * 0.72));
      const right = X(w.x1) + 8 + textWidth(wl, wf, false) < width - 6;
      parts.push(`<text x="${n1(right ? X(w.x1) + 8 : X(w.x0))}" y="${n1(right ? Y(w.y1) + fs * 0.35 : Y(w.y1) - 9)}" font-family="Noto Sans SC" font-size="${wf}" fill="${THEME.wire}" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">${E(wl)}</text>`);
    }
  }
  // highlighted constraint: the shared projection band and the inequality
  const hi = view.hiEdge ? (view.constraints ?? []).find(e => edgeId(e) === view.hiEdge) ?? view.hiEdgeObj : null;
  if (hi && hi.kind === 'sep' && byId[hi.from] && byId[hi.to]) {
    const a = byId[hi.from], b = byId[hi.to], ax = view.axis ?? 'x', o = OTHER[ax];
    const lo = Math.min(a[LO[o]], b[LO[o]]), hiV = Math.max(a[LO[o]] + a[SIZE[o]], b[LO[o]] + b[SIZE[o]]);
    if (ax === 'x') parts.push(`<rect x="${n1(X(ex.x0))}" y="${n1(Y(hiV))}" width="${n1((ex.x1 - ex.x0) * s)}" height="${n1((hiV - lo) * s)}" fill="${THEME.gold}" opacity=".07"/>`);
    else parts.push(`<rect x="${n1(X(lo))}" y="${n1(Y(ex.y1))}" width="${n1((hiV - lo) * s)}" height="${n1((ex.y1 - ex.y0) * s)}" fill="${THEME.gold}" opacity=".07"/>`);
  }
  // ghost cells (e.g. the reference positions) under the current ones
  for (const g of view.ghost ?? []) {
    parts.push(`<rect x="${n1(X(g.x) + 1)}" y="${n1(Y(y1(g)) + 1)}" width="${n1(g.w * s - 2)}" height="${n1(g.h * s - 2)}" fill="none" stroke="${view.ghostColor ?? THEME.muted}" stroke-width="1.5" stroke-dasharray="5 4" opacity=".75"/>`);
    if (view.ghostLabel && !compact) parts.push(`<text x="${n1(X(g.x) + 6)}" y="${n1(Y(y1(g)) + fs * 0.85)}" font-family="JetBrains Mono" font-size="${S(Math.round(fs * 0.62))}" fill="${view.ghostColor ?? THEME.muted}">${E(g.id)}</text>`);
  }
  if (view.bboxGhost && view.ghost?.length) {
    const m = metrics(view.ghost);
    parts.push(`<rect x="${n1(X(m.bbox.x0))}" y="${n1(Y(m.bbox.y1))}" width="${n1(m.width * s)}" height="${n1(m.height * s)}" fill="none" stroke="${THEME.muted}" stroke-width="1.2" stroke-dasharray="2 5"/>`);
  }
  // cells
  const illegalIds = new Set((view.illegal ?? []).flat());
  const col = view.cellColor ?? ROLE.cell;
  for (const c of cells) {
    const isHi = view.hiCell === c.id || (hi && (hi.from === c.id || hi.to === c.id));
    const bad = illegalIds.has(c.id);
    const stroke = bad ? THEME.rose : isHi ? THEME.gold : col;
    parts.push(`<g${pickable ? ` class="cellg" data-cell="${E(c.id)}" tabindex="0" role="button" aria-label="${E(c.id)} (${c.x}, ${c.y}) ${c.w}×${c.h}"` : ''}><rect x="${n1(X(c.x) + 1)}" y="${n1(Y(y1(c)) + 1)}" width="${n1(c.w * s - 2)}" height="${n1(c.h * s - 2)}" rx="${compact ? 1.5 : 3}" fill="${bad ? '#3a2a2e' : THEME.cell}" fill-opacity="${bad ? 0.75 : 0.88}" stroke="${stroke}" stroke-width="${isHi || bad ? (compact ? 2 : 3) : (compact ? 1.2 : 2)}"/>`);
    const cx = X(c.x + c.w / 2), cy = Y(c.y + c.h / 2);
    const big = compact ? Math.min(14, Math.max(9, s * 0.55)) : Math.min(30, Math.max(14, s * 0.62));
    parts.push(`<text x="${n1(cx)}" y="${n1(cy + (view.labels === 'id' || c.h * s < big * 2.6 ? big * 0.36 : -big * 0.1))}" font-family="Newsreader, Noto Serif SC" font-size="${n1(big)}" font-weight="600" fill="${bad ? THEME.rose : THEME.ink}" text-anchor="middle">${E(c.id)}</text>`);
    if (view.labels !== 'id' && c.h * s >= big * 2.6 && c.h * s / 2 >= big * 0.15 + S(big * 0.55) * 1.15 && c.w * s >= textWidth(`${c.w}×${c.h}`, S(big * 0.55)) + 4) parts.push(`<text x="${n1(cx)}" y="${n1(cy + big * 0.15 + S(big * 0.55) * 0.95)}" font-family="JetBrains Mono" font-size="${n1(S(big * 0.55))}" fill="${THEME.muted}" text-anchor="middle">${c.w}×${c.h}</text>`);
    parts.push('</g>');
  }
  // illegal pairs: shade the overlap / too-close region
  for (const [ia, ib] of view.illegal ?? []) {
    const a = byId[ia], b = byId[ib];
    if (!a || !b) continue;
    const ox0 = Math.max(a.x, b.x), ox1 = Math.min(x1(a), x1(b)), oy0 = Math.max(a.y, b.y), oy1 = Math.min(y1(a), y1(b));
    if (ox1 > ox0 && oy1 > oy0) parts.push(`<rect x="${n1(X(ox0))}" y="${n1(Y(oy1))}" width="${n1((ox1 - ox0) * s)}" height="${n1((oy1 - oy0) * s)}" fill="${THEME.rose}" opacity=".45"/>`);
    else { const mx = (Math.min(x1(a), x1(b)) + Math.max(a.x, b.x)) / 2, my = (Math.min(y1(a), y1(b)) + Math.max(a.y, b.y)) / 2; parts.push(`<circle cx="${n1(X(mx))}" cy="${n1(Y(my))}" r="${compact ? 6 : 12}" fill="none" stroke="${THEME.rose}" stroke-width="2.5"/>`); }
  }
  // constraint arrows (pos[to] >= pos[from] + weight), drawn between the cells' facing sides on the pass axis
  const labels = [];
  const ax = view.axis ?? 'x';
  const sepEdges = (view.constraints ?? []).filter(e => e.kind === 'sep' && byId[e.from] && byId[e.to]);
  sepEdges.forEach((e, i) => {
    const a = byId[e.from], b = byId[e.to], o = OTHER[ax];
    const lo = Math.max(a[LO[o]], b[LO[o]]), hv = Math.min(a[LO[o]] + a[SIZE[o]], b[LO[o]] + b[SIZE[o]]);
    let mid = hv > lo ? (lo + hv) / 2 : (a[LO[o]] + a[SIZE[o]] / 2 + b[LO[o]] + b[SIZE[o]] / 2) / 2;
    // spread arrows that would share a line
    const same = sepEdges.slice(0, i).filter(f => { const p = byId[f.from], q = byId[f.to]; const l2 = Math.max(p[LO[o]], q[LO[o]]), h2 = Math.min(p[LO[o]] + p[SIZE[o]], q[LO[o]] + q[SIZE[o]]); return Math.abs((h2 > l2 ? (l2 + h2) / 2 : 0) - mid) < 0.01; }).length;
    mid += same * 0.35 * (same % 2 ? 1 : -1);
    const isHi = view.hiEdge === edgeId(e);
    const colE = isHi ? THEME.gold : view.edgeColor ?? ROLE.edge;
    const p0 = ax === 'x' ? [X(x1(a)), Y(mid)] : [X(mid), Y(y1(a))];
    const p1 = ax === 'x' ? [X(b.x), Y(mid)] : [X(mid), Y(b.y)];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const aw = compact ? 5 : 10;
    const dir = [(p1[0] - p0[0]) / (len || 1), (p1[1] - p0[1]) / (len || 1)];
    const tip = p1, back = [tip[0] - dir[0] * aw, tip[1] - dir[1] * aw], nrm = [-dir[1] * aw * 0.55, dir[0] * aw * 0.55];
    parts.push(`<line x1="${n1(p0[0])}" y1="${n1(p0[1])}" x2="${n1(back[0])}" y2="${n1(back[1])}" stroke="${colE}" stroke-width="${isHi ? (compact ? 2.5 : 4) : (compact ? 1.5 : 2.5)}"/><path d="M${n1(tip[0])} ${n1(tip[1])} L${n1(back[0] + nrm[0])} ${n1(back[1] + nrm[1])} L${n1(back[0] - nrm[0])} ${n1(back[1] - nrm[1])} Z" fill="${colE}"/>`);
    let at = Math.min(len / 2, compact ? 14 : 30);
    // slide a weight label along its own arrow until it clears the labels already placed (stacked arrows share a start)
    const lfe = compact ? 10 : S(Math.round(fs * 0.72));
    const clash = q => labels.some(l => Math.abs(l.x - q[0]) < lfe * 1.4 && Math.abs(l.y - q[1]) < lfe * 1.15);
    while (clash([p0[0] + dir[0] * at, p0[1] + dir[1] * at]) && at + lfe * 1.5 < len - aw - 4) at += lfe * 1.5;
    if (!compact || isHi) labels.push({x: p0[0] + dir[0] * at, y: p0[1] + dir[1] * at, txt: `${e.weight}`, col: colE, hi: isHi});
  });
  const lf = compact ? 10 : S(Math.round(fs * 0.72));
  for (const l of labels) parts.push(`<text x="${n1(l.x + (ax === 'y' ? lf * 0.5 : 0))}" y="${n1(l.y - (ax === 'x' ? lf * 0.45 : -lf * 0.35))}" font-family="JetBrains Mono" font-size="${lf}" fill="${l.col}" text-anchor="${ax === 'x' ? 'middle' : 'start'}" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">${E(l.txt)}</text>`);
  // movement arrows (from the old low side to the new one)
  for (const m of view.moves ?? []) {
    const c = byId[m.id]; if (!c) continue;
    const axm = m.axis ?? ax;
    const p0 = axm === 'x' ? [X(m.from), Y(c.y + c.h / 2)] : [X(c.x + c.w / 2), Y(m.from)];
    const p1 = axm === 'x' ? [X(m.to), Y(c.y + c.h / 2)] : [X(c.x + c.w / 2), Y(m.to)];
    parts.push(`<line x1="${n1(p0[0])}" y1="${n1(p0[1])}" x2="${n1(p1[0])}" y2="${n1(p1[1])}" stroke="${THEME.sage}" stroke-width="${compact ? 1.5 : 2.5}" stroke-dasharray="3 4" marker-end="url(#${E(id)}-mv)"/>`);
  }
  // candidate position of a relaxation (dashed gold outline at lb[u] + w)
  if (view.cand && byId[view.cand.id]) {
    const c = byId[view.cand.id], v = view.cand.value, axc = view.cand.axis ?? ax;
    const g = axc === 'x' ? {...c, x: v} : {...c, y: v};
    parts.push(`<rect x="${n1(X(g.x) + 1)}" y="${n1(Y(y1(g)) + 1)}" width="${n1(g.w * s - 2)}" height="${n1(g.h * s - 2)}" fill="${THEME.gold}" fill-opacity=".08" stroke="${THEME.gold}" stroke-width="${compact ? 1.5 : 2.5}" stroke-dasharray="6 5"/>`);
    const lx = axc === 'x' ? X(v) : X(g.x + g.w / 2), ly = axc === 'x' ? Y(y1(g)) - 8 : Y(v) + lf + 4;
    if (!compact) parts.push(`<text x="${n1(lx)}" y="${n1(ly)}" font-family="JetBrains Mono" font-size="${lf}" fill="${THEME.gold}" text-anchor="${axc === 'x' ? 'start' : 'middle'}" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">${axc}=${v}</text>`);
  }
  // lower bounds next to the cells, during relaxation
  if (view.lb) for (const c of cells) {
    const v = view.lb[c.id];
    if (v === undefined) continue;
    const txt = v === -Infinity ? '−∞' : String(v);
    parts.push(`<text x="${n1(X(c.x) + 4)}" y="${n1(Y(c.y) - 5)}" font-family="JetBrains Mono" font-size="${S(Math.round(lf * 0.95))}" fill="${THEME.gold}" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">lb=${txt}</text>`);
  }
  // cell bounding box with its numbers
  if (view.bbox && cells.length) {
    const m = metrics(cells);
    parts.push(`<rect x="${n1(X(m.bbox.x0) - 3)}" y="${n1(Y(m.bbox.y1) - 3)}" width="${n1(m.width * s + 6)}" height="${n1(m.height * s + 6)}" fill="none" stroke="${view.bboxColor ?? THEME.gold}" stroke-width="${compact ? 1.2 : 2}" stroke-dasharray="${compact ? '3 3' : '8 6'}"/>`);
    const txt = `${m.width} × ${m.height} = ${m.area}`;
    const tx = X(m.bbox.x1) + 6, ty = Y(m.bbox.y1) - 8;
    const fits = tx + textWidth(txt, lf) < width - 4;
    parts.push(`<text x="${n1(fits ? tx : X(m.bbox.x1))}" y="${n1(Math.max(lf + 2, ty))}" font-family="JetBrains Mono" font-size="${lf}" fill="${view.bboxColor ?? THEME.gold}" text-anchor="${fits ? 'start' : 'end'}" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">${E(txt)}</text>`);
  }
  // header
  const head = [];
  if (view.header) head.push(view.header);
  if (view.invalid) head.push(t.invalid);
  else if (view.partial && view.partial.k < view.partial.n) head.push(t.partial(view.partial.k, view.partial.n));
  if (view.stale) head.push(t.stale);
  if (head.length) parts.push(`<text x="${compact ? 8 : 20}" y="${compact ? 19 : 42}" font-family="Noto Sans SC" font-size="${compact ? 12.5 : 22}" fill="${view.invalid || view.stale ? THEME.rose : view.partial && view.partial.k < view.partial.n ? THEME.gold : THEME.muted}">${E(head.join(' · '))}</text>`);
  const defs = `<defs><marker id="${E(id)}-mv" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${THEME.sage}"/></marker></defs>`;
  return `<svg id="${E(id)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${E(sc.title?.[lang] ?? sc.id ?? 'layout')}">${defs}${parts.join('')}</svg>`;
}

/** Pointer -> world coordinates (the lab inverts clicks with the SAME frame() used to draw). */
export function worldAt(view, opts, px, py) { return frame(view, opts).toWorld(px, py); }

/**
 * Graph(view, opts): the constraint graph of one pass as a strip of nodes in topological order (origin first), arcs
 * above with their weights, lower bounds below. view: {nodes (topological order), edges, lb, hi: edgeId, axis, done: Set}
 */
export function Graph(view, {width = 760, height = 260, lang = 'zh', compact = false, id = 'graph'} = {}) {
  const nodes = view.nodes ?? [];
  const parts = [`<rect x="0" y="0" width="${width}" height="${height}" fill="${THEME.bg}"/>`];
  if (!nodes.length) return `<svg id="${E(id)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
  const fs = compact ? 12 : 19;
  const pad = compact ? 26 : 50;
  const gx = i => pad + (nodes.length === 1 ? (width - 2 * pad) / 2 : i * (width - 2 * pad) / (nodes.length - 1));
  const base = height * (compact ? 0.62 : 0.6);
  const idx = Object.fromEntries(nodes.map((n, i) => [n, i]));
  const r = compact ? 11 : 19;
  const edges = (view.edges ?? []).filter(e => idx[e.from] !== undefined && idx[e.to] !== undefined);
  const maxSpan = Math.max(1, ...edges.map(e => Math.abs(idx[e.to] - idx[e.from])));
  const wLabels = [];
  for (const e of edges) {
    const a = gx(idx[e.from]), b = gx(idx[e.to]);
    const span = Math.abs(idx[e.to] - idx[e.from]);
    const hgt = (base - (compact ? 22 : 40)) * (0.28 + 0.72 * span / maxSpan);
    const isHi = view.hi === edgeId(e);
    const done = view.done?.has(edgeId(e));
    const col = isHi ? THEME.gold : e.kind === 'origin' ? THEME.axis : done ? THEME.teal : THEME.blue;
    const mx = (a + b) / 2, top = base - r - hgt;
    parts.push(`<path d="M${n1(a)} ${n1(base - r)} Q ${n1(mx)} ${n1(top)} ${n1(b)} ${n1(base - r)}" fill="none" stroke="${col}" stroke-width="${isHi ? 3.2 : e.kind === 'origin' ? 1 : 1.8}" opacity="${e.kind === 'origin' && !isHi ? 0.55 : 1}" marker-end="url(#${E(id)}-ar-${isHi ? 'h' : 'n'})"/>`);
    // weight label on the arc; if it would sit on a label already placed, try other points along the same arc
    const wf = Math.round(fs * 0.95), cy0 = base - r;
    const onArc = t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * mx + t * t * b, (1 - t) ** 2 * cy0 + 2 * t * (1 - t) * top + t * t * cy0 - 3];
    let wp = onArc(0.5);
    for (const t of [0.5, 0.36, 0.64, 0.26, 0.74]) { const q = onArc(t); if (!wLabels.some(l => Math.abs(l[0] - q[0]) < wf * 1.2 && Math.abs(l[1] - q[1]) < wf * 1.05)) { wp = q; break; } }
    if (e.kind !== 'origin' || isHi) wLabels.push(wp);
    if (e.kind !== 'origin' || isHi) parts.push(`<text x="${n1(wp[0])}" y="${n1(wp[1])}" font-family="JetBrains Mono" font-size="${Math.round(fs * 0.95)}" fill="${col}" text-anchor="middle" stroke="${THEME.bg}" stroke-width="4" paint-order="stroke">${e.weight}</text>`);
  }
  nodes.forEach((n, i) => {
    const x = gx(i);
    const isO = n === ORIGIN_NODE;
    const isHiNode = view.hiNode === n;
    parts.push(`<circle cx="${n1(x)}" cy="${n1(base)}" r="${r}" fill="${isO ? '#2a2414' : THEME.cell}" stroke="${isHiNode ? THEME.gold : isO ? THEME.gold : THEME.teal}" stroke-width="${isHiNode ? 3 : 1.8}"/>`);
    parts.push(`<text x="${n1(x)}" y="${n1(base + fs * 0.36)}" font-family="Newsreader, Noto Serif SC" font-size="${fs}" font-weight="600" fill="${THEME.ink}" text-anchor="middle">${E(n)}</text>`);
    if (view.lb && n in view.lb) {
      const v = view.lb[n];
      parts.push(`<text x="${n1(x)}" y="${n1(base + r + fs * 1.2)}" font-family="JetBrains Mono" font-size="${Math.round(fs * 0.95)}" fill="${v === -Infinity ? THEME.muted : THEME.gold}" text-anchor="middle">${v === -Infinity ? '−∞' : v}</text>`);
    }
  });
  if (view.lb && !compact) parts.push(`<text x="8" y="${n1(base + r + fs * 1.2)}" font-family="JetBrains Mono" font-size="${Math.round(fs * 0.95)}" fill="${THEME.muted}">lb</text>`);
  if (view.header) parts.push(`<text x="${compact ? 8 : 16}" y="${compact ? 16 : 28}" font-family="Noto Sans SC" font-size="${compact ? 12 : 19}" fill="${THEME.muted}">${E(view.header)}</text>`);
  const mk = (k, c) => `<marker id="${E(id)}-ar-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${compact ? 5 : 6}" markerHeight="${compact ? 5 : 6}" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
  return `<svg id="${E(id)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="constraint graph"><defs>${mk('n', THEME.blue)}${mk('h', THEME.gold)}</defs>${parts.join('')}</svg>`;
}

/** Strings used next to boards (legend). */
export function legendHtml(lang = 'zh') {
  const zh = lang === 'zh';
  const sw = (c, s, dash = false) => `<span class="lg"><i style="--c:${c}${dash ? ';border-top-style:dashed' : ''}"></i>${E(s)}</span>`;
  return `<div class="legend">${sw(ROLE.cell, zh ? '单元（当前位置）' : 'cell (current position)')}${sw(THEME.muted, zh ? '参考位置（虚线）' : 'reference position (dashed)', true)}${sw(ROLE.edge, zh ? '约束 a → b：b ≥ a + 宽 + 间距' : 'constraint a → b: b ≥ a + size + gap')}${sw(THEME.gold, zh ? '原点线 / 包围盒 / 候选' : 'origin line / bbox / candidate', true)}${sw(THEME.rose, zh ? '违规（太近或重叠）' : 'violation (too close or overlapping)')}</div>`;
}
