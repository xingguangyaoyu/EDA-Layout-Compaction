// Slide deck renderer: each slide is HTML with a figure drawn by the shared Board()/Graph() from the fixtures.
import {prepareFixtures, sceneLayout, compact2d, compactStale, legacyAxis, legacyPython2d, checkLayout, metrics, ORIGIN_NODE} from './domain.js';
import {Board, Graph, escapeText as E, THEME} from './board.js';
import {PSEUDO} from './pseudo.js';
import {TEXT} from './content.js';

let figN = 0;
const SIZE = {width: 680, height: 560, compact: false, font: 18};
const box = m => `${m.width} × ${m.height} = ${m.area}`;
export function slideFigure(fixtures, spec, lang) {
  const sc = fixtures[spec.scene];
  const id = `slide-fig-${spec.scene}-${spec.view}-${++figN}`;
  const o = {...SIZE, lang, id};
  const run = (order = ['x', 'y']) => compact2d(sceneLayout(sc), {order});
  const v = spec.view;
  if (v === 'input') return Board({scene: sc, bbox: true}, o);
  if (v === 'final') { const r = run(); return Board({scene: sc, cells: r.cells, ghost: sc.cells, bbox: true, header: `${box(r.metrics.initial)} → ${box(r.metrics.final)}`}, o); }
  if (v === 'edge' || v === 'pass0edges') { const p = run().passes[0]; return Board({scene: sc, constraints: p.graph.edges, axis: 'x', hiEdge: v === 'edge' ? `${p.graph.edges.find(e => e.kind === 'sep').from}>${p.graph.edges.find(e => e.kind === 'sep').to}` : null}, o); }
  if (v === 'pass0' || v === 'longest') { const p = run().passes[0]; const lb = {...p.lb}; delete lb[ORIGIN_NODE]; return Board({scene: sc, cells: p.cells, ghost: sc.cells, constraints: p.graph.edges, axis: 'x', lb: v === 'longest' ? lb : null, moves: p.moves, bbox: v === 'pass0'}, o); }
  if (v === 'graph') { const p = run().passes[0]; return Graph({nodes: p.order, edges: p.graph.edges, lb: p.lb, axis: 'x', done: new Set(p.graph.edges.map(e => `${e.from}>${e.to}`))}, {width: 680, height: 380, lang, compact: false, id}); }
  if (v === 'compare') {
    const a = run(['x', 'y']), b = run(['y', 'x']);
    const half = {width: 680, height: 280, compact: false, font: 15, lang};
    return `<div class="s-stack">${Board({scene: sc, cells: a.cells, ghost: sc.cells, bbox: true, header: `X → Y · ${box(a.metrics.final)}`}, {...half, id: `${id}-a`})}${Board({scene: sc, cells: b.cells, ghost: sc.cells, bbox: true, header: `Y → X · ${box(b.metrics.final)}`}, {...half, id: `${id}-b`})}</div>`;
  }
  if (v === 'stale') {
    const r = compactStale(sceneLayout(sc), ['x', 'y']);
    const chk = checkLayout(r.cells, {reference: sc.cells, gap: sc.gap});
    const good = run();
    return Board({scene: sc, cells: r.cells, ghost: good.cells, ghostColor: THEME.gold, ghostLabel: true, illegal: chk.illegal, header: lang === 'zh' ? '沿用旧 Y 图（虚线：重建后的正确结果）' : 'stale Y graph (dashed: correct result after rebuilding)'}, o);
  }
  if (v === 'scopes') { const py = legacyPython2d(sceneLayout(sc)); const r = run(); return Board({scene: sc, cells: r.cells, ghost: sc.cells, bbox: true, header: `Python ${py.final.width} × ${py.final.height} · ${lang === 'zh' ? '只看单元' : 'cells only'} ${r.metrics.final.width} × ${r.metrics.final.height}`}, o); }
  if (v === 'legacy') { const leg = legacyAxis(sc.cells, 'x', sc.gap); const chk = checkLayout(leg.cells, {reference: sc.cells, gap: sc.gap}); return Board({scene: sc, cells: leg.cells, ghost: sc.cells, illegal: chk.illegal, axis: 'x', header: lang === 'zh' ? '源代码 break：不合法' : 'source break: illegal'}, o); }
  return Board({scene: sc}, o);
}

function codeBlock(kind, lang) {
  if (kind === 'complexity') { const T = TEXT[lang]; return `<table class="s-table"><thead><tr>${T.complexityHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${T.complexityRows.map(r => `<tr>${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
  return `<pre class="s-code">${E(PSEUDO[lang].map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'))}</pre>`;
}

export function renderDeck(root, {fixtures, slides, lang}) {
  const n = slides.length;
  root.innerHTML = slides.map((s, i) => {
    const t = s[lang];
    const fig = s.fig ? `<div class="s-fig">${slideFigure(fixtures, s.fig, lang)}</div>` : s.code ? codeBlock(s.code, lang) : '';
    return `<section class="slide ${i === 0 ? 'title-slide' : ''}" data-i="${i + 1}"><h1>${E(t.title)}</h1><div class="s-body"><ul>${t.bullets.map(b => `<li>${E(b)}</li>`).join('')}</ul>${fig}</div>
      <footer><span>Layout Compaction Lesson 07 · ${lang === 'zh' ? '二维顺序压缩' : '2-D sequential compaction'}</span><span class="pn">p${i + 1}/${n}</span></footer></section>`;
  }).join('');
}

export async function boot() {
  const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  const [fx, deck] = await Promise.all([fetch('data/fixtures.json').then(r => r.json()), fetch('data/slides.json').then(r => r.json())]);
  renderDeck(document.getElementById('deck'), {fixtures: prepareFixtures(fx), slides: deck.slides, lang});
  await document.fonts.ready;
  window.deck = deck; window.slidesReady = true;
}
