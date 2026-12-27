import {createPythonLab} from '../python-lab/python-lab.js';
// Page bootstrap: language, sections, live lesson figures and tables, lab, film player, challenges, quiz, slides,
// Python practice with a result picture. Every number on the page is computed by domain.js at load time.
import {prepareFixtures, sceneLayout, compact2d, legacyAxis, legacyPython2d, checkLayout, metrics, fmtEdge, ORIGIN_NODE, illegalPairs} from './domain.js';
import {Board, Graph, escapeText as E, legendHtml, ROLE, THEME} from './board.js';
import {TEXT, REPO, SOURCE_URL} from './content.js';
import {PSEUDO, PSEUDO_NOTES} from './pseudo.js';
import {createLab} from './lab.js';
import {createPlayer} from './player.js';
import {CHECKPOINTS, createTryMount} from './tryit.js';
import {CHALLENGES, grade} from './grade.js';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'zh';
const T = TEXT[lang];
document.documentElement.lang = T.lang;
document.title = `${T.title} · Layout Compaction 07`;

async function data(path) { const r = await fetch(path); if (!r.ok) throw new Error(`${path} (HTTP ${r.status})`); return r.json(); }
const KEY = 'lc07';
const store = {
  get(k, d = {}) { try { return JSON.parse(localStorage.getItem(`${KEY}-${k}`) || 'null') ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`${KEY}-${k}`, JSON.stringify(v)); } catch { /* storage unavailable: state is per page view */ } },
};
const links = html => html.replace('href="REPO"', `href="${REPO}"`).replace('href="SOURCE_URL"', `href="${SOURCE_URL}"`);
const zh = lang === 'zh';
const box = m => `${m.width} × ${m.height}`;
const fmtProblem = p => (p.code === 'too-close' ? `${p.a}–${p.b} ${zh ? '太近' : 'too close'}` : `${p.id ?? ''} ${p.code}`.trim());
const cellsStr = cells => cells.map(c => `${c.id}(${c.x},${c.y})`).join(' ');

// ---------- lesson figures ----------
let figN = 0;
const FIG = {width: 520, height: 380, lang, compact: true};
const run = (sc, order = ['x', 'y']) => compact2d(sceneLayout(sc), {order});
function fig(F, kind) {
  const id = `fig-${kind}-${++figN}`;
  if (kind === 'cells') return Board({scene: F.source, bbox: true}, {...FIG, id});
  if (kind === 'legal') return Board({scene: F.exact, bbox: true}, {...FIG, id});
  if (kind === 'edge') { const p = run(F.two).passes[0]; return Board({scene: F.two, constraints: p.graph.edges, axis: 'x', hiEdge: 'P>Q'}, {...FIG, id}); }
  if (kind === 'graph') { const p = run(F.source).passes[0]; return Graph({nodes: p.order, edges: p.graph.edges, lb: p.lb, axis: 'x', done: new Set(p.graph.edges.map(e => `${e.from}>${e.to}`))}, {width: 520, height: 230, lang, compact: true, id}); }
  if (kind === 'longest') { const p = run(F.source).passes[0]; const lb = {...p.lb}; delete lb[ORIGIN_NODE]; return Board({scene: F.source, cells: p.cells, ghost: F.source.cells, lb, axis: 'x', constraints: p.graph.edges, moves: p.moves}, {...FIG, id}); }
  if (kind === 'passes') { const r = run(F.order); return Board({scene: F.order, cells: r.cells, ghost: F.order.cells, bbox: true, bboxGhost: true}, {...FIG, id}); }
  const sc = F[kind];
  const r = run(sc);
  return Board({scene: sc, cells: r.ok ? r.cells : sc.cells, ghost: sc.cells, bbox: (sc.cells ?? []).length > 0}, {...FIG, id});
}

function opDetail(o) {
  if (o.op === 'axis') return `${o.axis.toUpperCase()}`;
  if (o.op === 'origin') return `${o.n} × (O → ·, 0)`;
  if (o.op === 'edge') return `${o.edge.from} → ${o.edge.to}, ${o.edge.weight}`;
  if (o.op === 'skip') return `${o.a}–${o.b}: ${zh ? '另一轴间距' : 'other-axis clearance'} ${o.clearance}`;
  if (o.op === 'topo') return o.order.join(' ');
  if (o.op === 'relax') { const r = o.relax; const inf = v => (v === null || v === -Infinity ? '−∞' : v); return `${r.u} → ${r.v}: ${inf(r.before)} → ${r.after}${r.improved ? '' : (zh ? '（不变）' : ' (no change)')}`; }
  if (o.op === 'apply') return o.moves.length ? o.moves.map(m => `${m.id} ${m.from}→${m.to}`).join(', ') : (zh ? '不移动' : 'no move');
  if (o.op === 'verify') return o.ok ? '✓' : '✗';
  return '';
}
function traceTable(r) {
  const rows = r.ops.map((o, i) => `<tr><td>${i}</td><td>${o.line}</td><td>${E(T.traceOps[o.op] ?? o.op)}${o.pass !== undefined ? ` <small>${E(o.axis?.toUpperCase() ?? '')}</small>` : ''}</td><td>${opDetail(o) ? `<code>${E(opDetail(o))}</code>` : ''}</td></tr>`).join('');
  return `<div class="table-wrap"><table class="contrib trace"><thead><tr>${T.traceHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function orderTable(sc) {
  const rows = [['xy', ['x', 'y']], ['yx', ['y', 'x']]].map(([k, o]) => ({k, r: run(sc, o)}));
  const best = Math.min(...rows.map(x => x.r.metrics.final.area));
  return `<div class="table-wrap"><table class="contrib"><thead><tr>${T.cmpHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(({k, r}) => {
    const m = r.metrics.final, p1 = r.passes[0].metrics;
    return `<tr${m.area === best ? ' class="best"' : ''}><td><b>${k === 'xy' ? 'X → Y' : 'Y → X'}</b></td><td>${box(p1)} = ${p1.area}</td><td>${box(m)}</td><td><b>${m.area}</b></td><td>${m.whitespace}</td><td>${r.check.ok ? '✓' : '✗'}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function orderFigure(sc, kind) {
  const a = run(sc, ['x', 'y']), b = run(sc, ['y', 'x']);
  return `<div class="fig-pair"><figure><figcaption>X → Y</figcaption>${Board({scene: sc, cells: a.cells, ghost: sc.cells, bbox: true}, {width: 300, height: 250, lang, compact: true, id: `fig-ord-${kind}-xy-${++figN}`})}</figure>
    <figure><figcaption>Y → X</figcaption>${Board({scene: sc, cells: b.cells, ghost: sc.cells, bbox: true}, {width: 300, height: 250, lang, compact: true, id: `fig-ord-${kind}-yx-${++figN}`})}</figure></div>`;
}

function complexityTable() {
  return `<div class="table-wrap"><table class="contrib"><thead><tr>${T.complexityHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${T.complexityRows.map(r => `<tr>${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function auditTable(F) {
  const lay = sceneLayout(F.source);
  const py = legacyPython2d(lay), mine = run(F.source);
  const rows = [
    [zh ? '源 Python（含导线 W）' : 'source Python (wire W included)', `${box(py.initial)} = ${py.initial.width * py.initial.height}`, `${box(py.final)} = ${py.final.width * py.final.height}`, zh ? `对象面积 ${py.initial.objectArea}，对象数 ${py.initial.objectCount}` : `object area ${py.initial.objectArea}, ${py.initial.objectCount} objects`],
    [zh ? '源浏览器 / 本课（只看单元）' : 'source browser / this lesson (cells only)', `${box(mine.metrics.initial)} = ${mine.metrics.initial.area}`, `${box(mine.metrics.final)} = ${mine.metrics.final.area}`, zh ? `单元面积 ${mine.metrics.final.cellArea}，空白 ${mine.metrics.initial.whitespace} → ${mine.metrics.final.whitespace}` : `cell area ${mine.metrics.final.cellArea}, whitespace ${mine.metrics.initial.whitespace} → ${mine.metrics.final.whitespace}`],
    [zh ? '固定芯片（另一个分母）' : 'fixed chip (another denominator)', `${F.source.chip.x1 - F.source.chip.x0} × ${F.source.chip.y1 - F.source.chip.y0}`, '—', zh ? `芯片空白 ${mine.metrics.final.chipWhitespace}，不随单元移动而变` : `chip whitespace ${mine.metrics.final.chipWhitespace}, unchanged by moving cells`],
  ];
  return `<ul>${T.auditRules.map(([a, b]) => `<li><b>${E(a)}</b>: ${E(b)}</li>`).join('')}</ul>
  <div class="table-wrap"><table class="contrib"><thead><tr>${T.auditHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function missedFigure(F) {
  const sc = F.missed;
  const good = run(sc).passes[0], leg = legacyAxis(sc.cells, 'x', sc.gap);
  const chk = checkLayout(leg.cells, {reference: sc.cells, gap: sc.gap});
  return `<div class="fig-pair"><figure><figcaption>${zh ? '全部成对建边（本课）' : 'edges for every pair (this lesson)'}</figcaption>${Board({scene: sc, cells: good.cells, ghost: sc.cells, constraints: good.graph.edges, axis: 'x', bbox: true}, {width: 300, height: 250, lang, compact: true, id: `fig-missed-ok-${++figN}`})}</figure>
    <figure><figcaption>${zh ? '源代码的 break（漏 A → C）' : 'source break (misses A → C)'}</figcaption>${Board({scene: sc, cells: leg.cells, ghost: sc.cells, illegal: chk.illegal, axis: 'x', header: zh ? '不合法' : 'illegal'}, {width: 300, height: 250, lang, compact: true, id: `fig-missed-bad-${++figN}`})}</figure></div>
    <p class="small muted">${zh ? '本课' : 'this lesson'}: <code>${E(cellsStr(good.cells))}</code> · ${zh ? '源代码' : 'source'}: <code>${E(cellsStr(leg.cells))}</code> · ${zh ? '检查' : 'check'}: <span class="badc">${E(chk.problems.slice(0, 2).map(fmtProblem).join('; '))}</span></p>`;
}

function partBody(id, F) {
  const P = arr => arr.map(p => `<p>${p}</p>`).join('');
  if (id === 'why') { const r = run(F.city); return `${P(T.why)}<div class="fig-pair wide-fig"><figure><figcaption>${zh ? '压缩前' : 'before'} · ${box(r.metrics.initial)} = ${r.metrics.initial.area}</figcaption>${Board({scene: F.city, bbox: true}, {width: 420, height: 260, lang, compact: true, id: 'fig-why-a'})}</figure><figure><figcaption>${zh ? '先 X 后 Y 之后' : 'after X then Y'} · ${box(r.metrics.final)} = ${r.metrics.final.area}</figcaption>${Board({scene: F.city, cells: r.cells, ghost: F.city.cells, bbox: true}, {width: 420, height: 260, lang, compact: true, id: 'fig-why-b'})}</figure></div>${legendHtml(lang)}`; }
  if (id === 'terms') return `<div class="defs">${T.terms.map(d => `<article class="def"><div class="fig">${fig(F, d.fig)}</div><h4>${d.term}</h4><p>${d.text}</p></article>`).join('')}</div>`;
  if (id === 'contract') return P(T.contractText);
  if (id === 'worked') {
    const r = run(F.source);
    return `<p>${T.workedIntro}</p><div class="fig-row"><div class="fig">${Board({scene: F.source, cells: r.cells, ghost: F.source.cells, bbox: true, bboxGhost: true}, {...FIG, id: 'fig-worked'})}</div>${traceTable(r)}</div><p class="callout">${T.workedNote}</p>`;
  }
  if (id === 'algo') return `<p>${T.algoIntro}</p><pre class="code">${E(PSEUDO[lang].map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'))}</pre><ul>${PSEUDO_NOTES[lang].map(n => `<li>${n}</li>`).join('')}</ul>`;
  if (id === 'proof') return P(T.proofText);
  if (id === 'complexity') return `${P(T.complexityText)}${complexityTable()}`;
  if (id === 'degenerate') return `<p>${T.degenerateIntro}</p><div class="defs">${T.degenerate.map(([fx, h, t]) => { const r = run(F[fx]); const m = r.metrics.final; return `<article class="def"><div class="fig">${fig(F, fx)}</div><h4>${h}</h4><p>${t}</p><p class="small muted">${box(m)} = ${m.area} · ${zh ? '空白' : 'whitespace'} ${m.whitespace} · <code>${E(cellsStr(r.cells) || '—')}</code></p></article>`; }).join('')}</div><p class="callout">${T.degenerateNote}</p>`;
  if (id === 'order') return `<p>${T.orderIntro}</p><div class="defs two">${T.orderCases.map(([fx, h, t]) => `<article class="def">${orderFigure(F[fx], fx)}<h4>${h}</h4><p>${t}</p>${orderTable(F[fx])}</article>`).join('')}</div><p class="callout">${T.orderNote}</p>`;
  if (id === 'source') return `<p>${T.sourceIntro}</p>${auditTable(F)}<h4>${zh ? '漏边的例子' : 'The missed-edge example'}</h4><p>${T.missedIntro}</p>${missedFigure(F)}<p class="callout">${T.missedNote}</p>`;
  if (id === 'limits') return P(T.limitsText);
  return '';
}

// ---------- challenges ----------
function challengeCard(ch) {
  const c = T.ch[ch.id], ui = T.chUi;
  const opts = k => Array.isArray(ch.radio) ? ch.radio : ch.radio?.[k];
  const field = k => {
    const o = opts(k);
    if (o) return `<fieldset><legend>${E(c.labels[k])}</legend>${o.map(v => `<label><input type="radio" name="${ch.id}-${k}" value="${v}"> ${E(T.opt[v])}</label>`).join('')}</fieldset>`;
    return `<label class="numfield">${E(c.labels[k])} <input type="text" name="${ch.id}-${k}" autocomplete="off" spellcheck="false"></label>`;
  };
  return `<article class="challenge" id="${ch.id}" data-id="${ch.id}">
    <header><h3>${E(c.title)}</h3><span class="tag cat">${E(T.cat[ch.category])}</span><span class="tag diff d${ch.difficulty}">${E(T.diff[ch.difficulty])}</span><span class="tag progress" data-k="progress"></span></header>
    <p class="goal"><b>${ui.goal}:</b> ${E(c.goal)}</p><p>${E(c.prompt)}</p>
    <form>${ch.fields.map(field).join('')}
      <div class="ch-actions">${ch.kind === 'state' ? `<button type="button" data-a="start">${ui.start}</button>` : ''}<button type="submit" class="primary">${ui.check}</button><button type="button" data-a="hint">${ui.hint1}</button><button type="button" data-a="answer">${ui.showAnswer}</button><button type="reset">${ui.retry}</button></div>
    </form>
    <div class="ch-hints" data-k="hints"></div><div class="ch-result" data-k="result" aria-live="polite"></div></article>`;
}

function wireChallenges(root, fixtures, lab) {
  const progress = store.get('progress');
  const drafts = store.get('drafts');
  const paint = () => root.querySelectorAll('.challenge').forEach(el => {
    const p = progress[el.dataset.id];
    const badge = el.querySelector('[data-k="progress"]');
    badge.textContent = p?.done ? (p.studied ? T.chUi.studied : T.chUi.independent) : T.chUi.notYet;
    badge.className = `tag progress ${p?.done ? (p.studied ? 'studied' : 'indep') : ''}`;
  });
  root.querySelectorAll('.challenge').forEach(el => {
    const ch = CHALLENGES.find(c => c.id === el.dataset.id), c = T.ch[ch.id];
    let hintLevel = 0;
    const form = el.querySelector('form');
    const answers = () => {
      const out = {};
      for (const k of ch.fields) {
        const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
        out[k] = inputs[0]?.type === 'radio' ? (inputs.find(i => i.checked)?.value ?? null) : (inputs[0]?.value ?? '');
      }
      return out;
    };
    // restore drafts (survive a language switch or reload)
    for (const [k, v] of Object.entries(drafts[ch.id] ?? {})) {
      const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
      if (inputs[0]?.type === 'radio') inputs.forEach(i => { i.checked = i.value === v; });
      else if (inputs[0]) inputs[0].value = v ?? '';
    }
    form.addEventListener('input', () => { drafts[ch.id] = answers(); store.set('drafts', drafts); });
    form.addEventListener('change', () => { drafts[ch.id] = answers(); store.set('drafts', drafts); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const isState = ch.kind === 'state';
      const active = isState && lab.activeChallenge() === ch.id;
      const g = grade(ch.id, {state: active ? lab.getState() : null, answers: answers(), fixtures, ops: active ? lab.ops() : {}});
      const names = {lab: zh ? '先点“在实验台中开始”，在实验台里完成' : 'press “Start in the lab” and do it there', ...(c.labels ?? {}), ...(c.check ?? {})};
      const res = el.querySelector('[data-k="result"]');
      if (g.pass) {
        progress[ch.id] = {...(progress[ch.id] ?? {}), done: true, studied: Boolean(progress[ch.id]?.sawAnswer)};
        store.set('progress', progress);
        res.className = 'ch-result ok';
        res.innerHTML = `<b>${T.chUi.pass}</b> ${E(c.explain)}`;
      } else {
        res.className = 'ch-result bad';
        res.innerHTML = `<b>${T.chUi.fail}</b> ${g.checks.map(x => `<span class="${x.ok ? 'okc' : 'badc'}">${x.ok ? '✓' : '✗'} ${E(names[x.key] ?? x.key)}${x.got !== undefined && x.got !== null && !x.ok ? ` (${E(x.got)})` : ''}</span>`).join(' ')}`;
      }
      paint();
    });
    form.addEventListener('reset', () => {
      el.querySelector('[data-k="result"]').textContent = ''; hintLevel = 0; el.querySelector('[data-k="hints"]').innerHTML = '';
      const hb = el.querySelector('[data-a="hint"]'); hb.textContent = T.chUi.hint1; hb.disabled = false;
      delete drafts[ch.id]; store.set('drafts', drafts);
      if (ch.kind === 'state' && lab.activeChallenge() === ch.id) lab.setup(ch);
    });
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'start') { lab.setup(ch); document.getElementById('lab').scrollIntoView(); }
      if (a === 'hint' && hintLevel < 2) {
        el.querySelector('[data-k="hints"]').innerHTML += `<p class="hint">${hintLevel === 0 ? T.chUi.hint1 : T.chUi.hint2}: ${E(c.hints[hintLevel])}</p>`;
        hintLevel++;
        e.target.textContent = T.chUi.hint2;
        e.target.disabled = hintLevel >= 2;
      }
      if (a === 'answer') {
        progress[ch.id] = {...(progress[ch.id] ?? {}), sawAnswer: true}; store.set('progress', progress);
        el.querySelector('[data-k="hints"]').innerHTML += `<p class="answer">${E(c.answer)}</p>`;
        paint();
      }
    });
  });
  paint();
}

function wireQuiz(root) {
  root.querySelectorAll('.quiz-item').forEach((el, i) => el.addEventListener('change', e => {
    const q = T.quiz[i], pick = Number(e.target.value);
    const fb = el.querySelector('.fb');
    fb.className = `fb ${pick === q.ok ? 'ok' : 'bad'}`;
    fb.textContent = `${pick === q.ok ? '✓' : '✗'} ${q.why}`;
  }));
}

function wireSlides(root, manifest) {
  const slides = manifest?.[lang] ?? manifest?.zh;
  if (!slides?.length) { root.querySelector('.slide-view').textContent = '—'; return; }
  let i = 0;
  const show = () => {
    const s = slides[i];
    root.querySelector('.slide-img').src = s.img; root.querySelector('.slide-img').alt = s.title;
    root.querySelector('.slide-notes-text').textContent = s.notes;
    root.querySelector('.slide-page').textContent = T.page(i + 1, slides.length);
  };
  root.querySelector('[data-a="prev"]').addEventListener('click', () => { i = Math.max(0, i - 1); show(); });
  root.querySelector('[data-a="next"]').addEventListener('click', () => { i = Math.min(slides.length - 1, i + 1); show(); });
  show();
}

// ---------- Python result picture: the layouts the learner's compact_2d returned, drawn and checked independently ----------
function pyViz(root, fixtures) {
  const V = T.pyViz;
  const asCells = v => (Array.isArray(v) ? v.map(c => ({id: String(c?.id ?? '?'), x: Number(c?.x), y: Number(c?.y), w: Number(c?.w), h: Number(c?.h)})) : null);
  const draw = (result, stale = false) => {
    const viz = result?.viz;
    if (!viz) { root.innerHTML = `<h4>${E(V.title)}</h4><p class="muted">${E(result ? V.bad : V.none)}</p>`; return; }
    const cards = Object.entries(viz).map(([sid, v]) => {
      const sc = fixtures[sid];
      if (!sc) return '';
      const ref = run(sc);
      const passes = Array.isArray(v?.passes) ? v.passes.map(asCells) : null;
      if (!passes || !passes.length || passes.some(p => !p)) return `<div class="pyviz-card bad"><h5>${E(sc.title[lang])}</h5><p class="bad">${E(V.bad)}${v?.error ? `: ${E(v.error)}` : ''}</p></div>`;
      const fin = passes[passes.length - 1];
      const drawable = fin.filter(c => [c.x, c.y, c.w, c.h].every(Number.isFinite));
      const chk = checkLayout(drawable, {reference: sc.cells, gap: sc.gap, origin: sc.origin ?? [0, 0]});
      const byId = Object.fromEntries(ref.cells.map(c => [c.id, c]));
      const diff = drawable.filter(c => !byId[c.id] || byId[c.id].x !== c.x || byId[c.id].y !== c.y).map(c => c.id);
      const perPass = passes.map((p, i) => { const rp = ref.passes[i]; const same = rp && p.length === rp.cells.length && p.every(c => { const q = rp.cells.find(d => d.id === c.id); return q && q.x === c.x && q.y === c.y; }); return `<span class="${same ? 'okc' : 'badc'}">${same ? '✓' : '✗'} ${E(V.pass)}${i + 1}${E(V.passSuffix)}</span>`; }).join(' ');
      const match = !v.stopped && chk.ok && diff.length === 0 && drawable.length === ref.cells.length && passes.length === ref.passes.length;
      const m = drawable.length ? metrics(drawable) : null;
      const svg = Board({scene: sc, cells: drawable, ghost: ref.cells, ghostColor: ROLE.ref, cellColor: ROLE.student, illegal: chk.illegal, bbox: drawable.length > 0}, {width: 440, height: 300, lang, compact: true, id: `pyviz-${sid}`});
      return `<div class="pyviz-card ${match ? 'ok' : 'bad'}"><h5>${E(sc.title[lang])}</h5>${svg}
        <p><b>${E(V.yours)}:</b> <code>${E(cellsStr(drawable) || '—')}</code>${m ? ` · ${box(m)} = ${m.area}` : ''}</p><p><b>${E(V.ref)}:</b> <code>${E(cellsStr(ref.cells) || '—')}</code> · ${box(ref.metrics.final)} = ${ref.metrics.final.area}</p>
        <p>${perPass}</p>${v.stopped ? `<p class="badc">${E(V.stopped)}: ${E(v.error ?? '')}</p>` : ''}<p class="${match ? 'okc' : 'badc'}">${match ? '✓ ' + E(V.match) : `✗ ${E(V.mismatch)}${chk.ok ? '' : ` · ${E(V.illegal)}: ${E(chk.problems.slice(0, 2).map(fmtProblem).join('; '))}`}${diff.length ? ` · ${E(V.diff)}: ${E(diff.join(', '))}` : ''}`}</p></div>`;
    }).join('');
    root.innerHTML = `<h4>${E(V.title)}</h4>${stale ? `<p class="python-stale">${E(V.stale)}</p>` : ''}<div class="pyviz-grid">${cards}</div>`;
  };
  draw(null);
  let last = null;
  return {result(r) { last = r; draw(r); }, stale() { if (last) draw(last, true); }};
}

const sec = (id, no, title, intro, body, cls = '') => `<section id="${id}" class="section ${cls}"><div class="wrap">
  <div class="section-head"><div><p class="eyebrow">${no} / ${E(T.nav.find(n => n[0] === id)?.[1] ?? '')}</p><h2>${title}</h2></div>${intro ? `<p>${intro}</p>` : ''}</div>${body}</div></section>`;
const BRAND = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M3 3V23H23" fill="none" stroke="#0f6b5c" stroke-width="1.8"/><rect x="5.5" y="14.5" width="6" height="6" fill="#946a17"/><rect x="13.5" y="16.5" width="4" height="4" fill="#0f6b5c"/><rect x="5.5" y="6.5" width="4" height="6" fill="#0f6b5c" opacity=".7"/><path d="M22 10H16M18 8L16 10L18 12" fill="none" stroke="#946a17" stroke-width="1.4"/></svg>';

function wireNav() {
  const navLinks = [...document.querySelectorAll('.module-nav a')];
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === `#${en.target.id}`));
  }), {rootMargin: '-45% 0px -50% 0px'});
  navLinks.forEach(a => { const el = document.querySelector(a.hash); if (el) io.observe(el); });
}

async function main() {
  const app = document.getElementById('app');
  app.textContent = T.loading;
  const [fx, films] = await Promise.all([data('data/fixtures.json'), data('data/films/index.json')]);
  const slidesManifest = await data('slides/manifest.json').catch(() => null);
  const fixtures = prepareFixtures(fx);
  const other = zh ? 'en' : 'zh';
  app.innerHTML = `
  <a class="skip" href="#main">${zh ? '跳到正文' : 'Skip to content'}</a>
  <header class="topbar"><div class="wrap"><a class="brand" href="./${lang === 'en' ? '?lang=en' : ''}">${BRAND}<span class="brand-name">Layout Compaction 07</span><span class="brand-sub">${E(T.title)}</span></a>
    <nav class="topnav" aria-label="${zh ? '页面' : 'Page'}"><a href="#films">${E(T.nav[1][1])}</a><a href="#lab">${E(T.nav[4][1])}</a><a href="#challenges">${E(T.nav[5][1])}</a><a href="${REPO}">GitHub</a></nav>
    <div class="lang-switch" role="group" aria-label="Language">${zh ? '<span aria-current="true" lang="zh-CN">中文</span><a href="?lang=en" lang="en" data-lang-switch>EN</a>' : '<a href="?lang=zh" lang="zh-CN" data-lang-switch>中文</a><span aria-current="true" lang="en">EN</span>'}</div></div></header>
  <nav class="module-nav" aria-label="${zh ? '本课各部分' : 'Sections'}"><div class="wrap">${T.nav.map(([id, l, n]) => `<a href="#${id}"><span>${n}</span>${E(l)}</a>`).join('')}</div></nav>
  <main id="main">
  <header class="mod-hero"><div class="wrap"><div><p class="eyebrow">${E(T.eyebrow)}</p><h1>${E(T.title)}</h1><p class="sub">${E(T.heroSub)}</p><p class="byline">${E(T.meta)}</p></div>
    <aside class="factbox"><dl>${T.facts.map(([k, v]) => `<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}</dl></aside></div></header>
  ${sec('goals', '01', T.outcomesTitle, '', `<div class="grid-2"><div><ol class="objectives">${T.outcomes.map(o => `<li>${o}</li>`).join('')}</ol></div>
    <div><h3>${T.problemTitle}</h3><div class="problem">${T.problem.map(([k, v]) => `<div><b>${E(k)}</b><p>${E(v)}</p></div>`).join('')}</div></div></div>`)}
  ${sec('films', '02', T.filmsTitle, T.filmsIntro, '<div data-k="player"></div>', 'dark')}
  ${sec('lesson', '03', T.lessonTitle, '', `<div class="lesson-layout"><nav class="lesson-toc">${T.parts.map(([id, t], i) => `<a href="#${id}"><span>03.${i + 1}</span>${E(t)}</a>`).join('')}</nav>
    <div class="prose wide">${T.parts.map(([id, t], i) => `<div class="lesson-part" id="${id}"><span class="part-no">03.${i + 1}</span><h3>${t}</h3>${partBody(id, fixtures)}</div>`).join('')}</div></div>`)}
  ${sec('slides', '04', T.slidesTitle, `${T.slidesIntro} <a href="slides/compact2d-slides.${lang}.pdf">${T.slidesPdf}</a> · <a href="slides/compact2d-slides.${lang}.pptx">${T.slidesPptx}</a>`,
    `<div class="slides slide-view"><div class="slide-bar"><button type="button" class="btn small" data-a="prev">${T.prev}</button><span class="pageno slide-page"></span><button type="button" class="btn small" data-a="next">${T.next}</button></div>
     <div class="slide-stage"><img class="slide-img" alt="" width="1600" height="900"></div><div class="slide-notes"><h4>${zh ? '讲稿' : 'Notes'}</h4><p class="slide-notes-text"></p></div></div>`)}
  ${sec('lab', '05', T.labTitle, T.labIntro, '<div data-k="lab" class="lab"></div>', 'dark')}
  ${sec('challenges', '06', T.challengesTitle, T.challengesIntro, `<div class="challenges">${CHALLENGES.map(challengeCard).join('')}</div>`)}
  ${sec('quiz', '07', T.quizTitle, '', T.quiz.map((q, i) => `<fieldset class="quiz-item"><legend><span>${String(i + 1).padStart(2, '0')}</span> ${E(q.q)}</legend>${q.a.map((a, j) => `<label><input type="radio" name="quiz-${i}" value="${j}"> ${E(a)}</label>`).join('')}<p class="fb" aria-live="polite"></p></fieldset>`).join(''))}
  ${sec('python', '08', T.pythonTitle, T.pythonIntro, `<div data-python-lab></div><div class="pyviz" data-k="pyviz" aria-live="polite"></div><details class="offline-practice"><summary>${zh ? '离线练习与下载（可选）' : 'Offline practice and download (optional)'}</summary><ol class="objectives">${T.pythonSteps.map(s => `<li>${s}</li>`).join('')}</ol><p class="btn-row"><a class="btn" href="downloads/compact2d-python.zip" download>${T.pythonDownload}</a></p><p class="small muted">${T.pythonNote}</p></details>`)}
  ${sec('mistakes', '09', T.mistakesTitle, '', `<div class="mistakes">${T.mistakes.map(([a, b]) => `<div class="mistake"><h4>${a}</h4><p>${b}</p></div>`).join('')}</div>
    <div class="limits"><h3>${T.limitsTitle}</h3><ul class="prose">${T.limits.map(l => `<li>${l}</li>`).join('')}</ul></div>`)}
  ${sec('repro', '10', T.reproTitle, '', `<div class="grid-2"><div class="prose">${T.repro.map(p => `<p>${links(p)}</p>`).join('')}</div><div><h3>${T.sourcesTitle}</h3><ul class="credits-list">${T.sources.map(s => `<li>${links(s)}</li>`).join('')}</ul></div></div>`)}
  </main>
  <footer class="footer"><div class="wrap"><p>${T.footer}</p><p><a href="${REPO}">GitHub</a> · <a href="?lang=${other}" data-lang-switch>${T.switchTo}</a></p></div></footer>`;
  const savedLab = store.get('lab', null);
  const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, text: T, lang, onChange: l => store.set('lab', l.save?.() ?? null)});
  if (savedLab) lab.restore(savedLab);
  window.zLab = lab; // exposed for the browser tests
  window.zPlayer = createPlayer(app.querySelector('[data-k="player"]'), {fixtures, films, text: T, lang, lab, checkpoints: {defs: CHECKPOINTS, mountTry: createTryMount(fixtures), storeKey: KEY}});
  wireChallenges(app.querySelector('#challenges'), fixtures, lab);
  wireQuiz(app.querySelector('#quiz'));
  wireSlides(app.querySelector('#slides'), slidesManifest);
  wireNav();
  // Keep the reader's place when switching language.
  app.querySelectorAll('[data-lang-switch]').forEach(a => a.addEventListener('click', () => {
    store.set('lab', lab.save());
    const c = window.zPlayer.current();
    if (c) store.set('film', {film: c.film, vlang: c.vlang, t: c.t, cue: c.state.cueId});
    const nearest = [...document.querySelectorAll('section.section')].find(s => s.getBoundingClientRect().bottom > 80);
    if (nearest) a.href = `${a.getAttribute('href').split('#')[0]}#${nearest.id}`;
  }));
  const viz = pyViz(app.querySelector('[data-k="pyviz"]'), fixtures);
  window.zPyViz = viz;
  await createPythonLab(app.querySelector('[data-python-lab]'), {lang, onResult: r => viz.result(r), onEdit: () => viz.stale()});
  await window.zPlayer.ready.catch(e => console.error(e));
  // Resume the film where the reader was before a language switch (same film, same cue, same time).
  const savedFilm = store.get('film', null);
  if (savedFilm?.film) {
    store.set('film', null);
    await window.zPlayer.load(savedFilm.film, savedFilm.vlang).catch(() => {});
    const v = window.zPlayer.video;
    const seek = () => { v.currentTime = savedFilm.t + 0.001; };
    if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, {once: true});
  }
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  window.appReady = true;
}

main().catch(e => {
  document.getElementById('app').innerHTML = `<p class="fatal">${E(T.loadError)}${E(String(e.message ?? e))}</p>`;
  window.appError = String(e);
  console.error(e);
});
