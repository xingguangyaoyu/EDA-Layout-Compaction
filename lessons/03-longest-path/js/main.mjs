import { wirePlayerChrome } from "../../../js/lesson-player-ui.mjs";
import dataZh from "./data-zh.mjs?v=10";
import dataEn from "./data-en.mjs?v=10";
import wordsZh from "./words-zh.mjs?v=5";
import wordsEn from "./words-en.mjs?v=5";
import reaxMeta from "./reax-meta.mjs?v=10";
import { mountInteractive } from "./engine.mjs?v=10";
import { renderScene } from "./stage.mjs?v=10";
import { mountLab } from "./lab.mjs?v=10";
import { mountQuiz } from "./quiz.mjs?v=10";
import { COPY } from "./i18n.mjs?v=10";

const packs = { zh: dataZh, en: dataEn };
const wordsByLang = { zh: wordsZh, en: wordsEn };

const WHATIFS = {
  zh: [
    { key: "why", cue: "violation", label: "最短路间距违例" },
    { key: "alap", cue: "showBars", label: "ALAP 滑轨与松弛" },
    { key: "critical", cue: "runnerUp", label: "次瓶颈接管预警" },
    { key: "cycle", cue: "showLoop", label: "正权环无解判定" },
  ],
  en: [
    { key: "why", cue: "violation", label: "Shortest-path violation" },
    { key: "alap", cue: "showBars", label: "ALAP slack bars" },
    { key: "critical", cue: "runnerUp", label: "Runner-up takeover" },
    { key: "cycle", cue: "showLoop", label: "Positive-cycle infeasibility" },
  ],
};

const params = new URLSearchParams(location.search);
const initAudio = (params.get("lang") || params.get("audio") || localStorage.getItem("ctc-lang") || "zh") === "en" ? "en" : "zh";
const rawSub = params.get("sub");
let subMode = ["zh", "en", "both", "off"].includes(rawSub) ? rawSub : initAudio;
const engineInitSub = subMode === "both" ? initAudio : subMode;

let engineApi = null;
let curLang = initAudio;
let curSceneKey = "";
let curUttId = "";
let lastKaraokeKey = "";
let txQuery = "";

const reaxAudio = new Audio();
const fmt = (s) => {
  const sec = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

function hideQuestionModal() {
  const qEl = document.getElementById("question");
  if (qEl) qEl.hidden = true;
}

function jumpToScene(key, cueAction = "") {
  const sc = (packs[curLang]?.scenes || []).find((x) => x.key === key);
  if (!sc || !engineApi) return;
  let target = sc.start + 0.15;
  if (cueAction) {
    const cue = (sc.cues || []).find((c) => c.action === cueAction);
    if (cue && Number.isFinite(cue.from)) target = Math.max(sc.start + 0.08, Math.min(sc.end - 0.25, cue.from + 0.08));
  }
  hideQuestionModal();
  document.getElementById("watch")?.scrollIntoView({ behavior: "smooth", block: "start" });
  engineApi.locate(target);
}

const sceneStartMap = (lang) =>
  Object.fromEntries(packs[lang].scenes.map((s) => [s.key, Math.round(s.start * 10) / 10]));

const lab = mountLab(document.getElementById("lab"));
const quiz = mountQuiz(document.getElementById("quiz-section"), {
  onReview: (sec) => {
    hideQuestionModal();
    document.getElementById("watch")?.scrollIntoView({ behavior: "smooth", block: "start" });
    engineApi?.locate(sec);
  },
});

function renderMarkers(data) {
  const box = document.getElementById("seek-markers");
  if (!box || !data?.duration) return;
  const dots = [];
  for (const s of data.scenes) {
    if (s.question) {
      const pct = Math.min(99, Math.max(1, (s.end / data.duration) * 100));
      dots.push(`<i class="seek-dot ckpt" style="left:${pct.toFixed(2)}%" title="${s.title}"></i>`);
    }
    if (s.params?.allowTrial) {
      const pct = Math.min(99, Math.max(1, (s.start / data.duration) * 100));
      dots.push(`<i class="seek-dot trial" style="left:${pct.toFixed(2)}%" title="${s.title}"></i>`);
    }
  }
  box.innerHTML = dots.join("");
}

function renderTranscript(data, activeUttId) {
  const list = document.getElementById("tx-list");
  if (!list) return;
  const L = COPY[curLang];
  const other = curLang === "zh" ? "en" : "zh";
  const otherIdx = Object.fromEntries(packs[other].captions.map((c) => [c.utteranceId, c.text]));
  const q = txQuery.trim().toLowerCase();

  const rows = data.captions.filter((c) => {
    if (!q) return true;
    const alt = otherIdx[c.utteranceId] || "";
    return c.text.toLowerCase().includes(q) || alt.toLowerCase().includes(q);
  });

  if (!rows.length) {
    list.innerHTML = `<p class="muted" style="padding:6px 4px;margin:0">${L.noMatches}</p>`;
    return;
  }

  list.innerHTML = rows
    .map(
      (c) => `<button type="button" class="tx-item${c.utteranceId === activeUttId ? " active" : ""}" data-seek="${c.start}">
        <span class="tx-t">${fmt(c.start)}</span>${escapeHtml(c.text)}
      </button>`
    )
    .join("");
  list.querySelectorAll("[data-seek]").forEach((btn) => {
    btn.addEventListener("click", () => {
      hideQuestionModal();
      engineApi?.locate(Number(btn.getAttribute("data-seek")) + 0.05);
    });
  });
}

function renderNotes(scene) {
  const box = document.getElementById("notes-box");
  if (!box || !scene) return;
  const L = COPY[curLang];
  const lines = L.sceneNotes[scene.key] || [];
  box.innerHTML = `
    <h4>${scene.chapter}. ${escapeHtml(scene.title)}</h4>
    <ul class="notes-list">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>
    <button type="button" class="notes-replay" id="btn-replay-scene">${L.replayScene}</button>
    <p class="notes-limit"><strong>${L.notesLimitTitle}：</strong>${escapeHtml(L.notesLimit)}</p>
  `;
  box.querySelector("#btn-replay-scene")?.addEventListener("click", () => {
    hideQuestionModal();
    engineApi?.locate(scene.start + 0.12);
  });
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildKaraokeHtml(text, words, spokenCount) {
  if (!words || !words.length) return `<span class="kw spoken">${escapeHtml(text)}</span>`;
  const isWordChar = (ch) => /[\p{L}\p{N}]/u.test(ch);
  let targetAlnum = 0;
  for (let i = 0; i < spokenCount; i++) {
    for (const ch of String(words[i][0] || "")) if (isWordChar(ch)) targetAlnum++;
  }
  let seen = 0;
  let splitIdx = 0;
  for (let i = 0; i < text.length; i++) {
    if (seen >= targetAlnum) break;
    if (isWordChar(text[i])) seen++;
    splitIdx = i + 1;
  }
  while (splitIdx < text.length && !isWordChar(text[splitIdx]) && /[,.;:!?，。！？；：、]/.test(text[splitIdx])) {
    splitIdx++;
  }
  return `<span class="kw spoken">${escapeHtml(text.slice(0, splitIdx))}</span><span class="kw">${escapeHtml(text.slice(splitIdx))}</span>`;
}

// Single owner of #caption — zero flicker between engine and page
function renderCaption(capEl, ctx) {
  if (!capEl) return;
  if (ctx.state?.trial || ctx.qOpen || subMode === "off") {
    capEl.hidden = true;
    lastKaraokeKey = "";
    return;
  }
  const cue = ctx.cue;
  if (!cue) {
    if (ctx.capText) {
      const sig = `held:${ctx.capText}`;
      if (sig !== lastKaraokeKey) {
        capEl.innerHTML = `<span class="kw spoken">${escapeHtml(ctx.capText)}</span>`;
        lastKaraokeKey = sig;
      }
      capEl.hidden = false;
    } else {
      capEl.hidden = true;
      lastKaraokeKey = "";
    }
    return;
  }
  const lang = ctx.data.lang;
  const other = lang === "zh" ? "en" : "zh";
  const words = (Array.isArray(cue.words) && cue.words.length) ? cue.words : (wordsByLang[lang]?.[cue.utteranceId] || []);

  if (subMode === "both") {
    const alt = packs[other].captions.find((c) => c.utteranceId === cue.utteranceId)?.text || "";
    const sig = `both:${lang}:${cue.utteranceId}`;
    if (sig !== lastKaraokeKey) {
      capEl.innerHTML = `<span class="kw spoken">${escapeHtml(cue.text)}</span>` + (alt ? `<span class="cap-sub">${escapeHtml(alt)}</span>` : "");
      lastKaraokeKey = sig;
    }
    capEl.hidden = false;
    return;
  }
  if (subMode === lang && words.length) {
    let spokenCount = 0;
    for (let i = 0; i < words.length; i++) {
      if ((ctx.state.time || 0) >= words[i][1] - 0.02) spokenCount = i + 1;
      else break;
    }
    const sig = `k:${lang}:${cue.utteranceId}:${spokenCount}`;
    if (sig !== lastKaraokeKey) {
      capEl.innerHTML = buildKaraokeHtml(cue.text, words, spokenCount);
      lastKaraokeKey = sig;
    }
    capEl.hidden = false;
    return;
  }
  const sig = `alt:${subMode}:${cue.utteranceId}`;
  if (sig !== lastKaraokeKey) {
    capEl.innerHTML = `<span class="kw spoken">${escapeHtml(ctx.capText || cue.text)}</span>`;
    lastKaraokeKey = sig;
  }
  capEl.hidden = false;
}

function applyPage(lang) {
  curLang = lang === "en" ? "en" : "zh";
  try { localStorage.setItem("ctc-lang", curLang); } catch {}
  const L = COPY[curLang];
  document.documentElement.lang = curLang === "en" ? "en" : "zh-CN";
  document.title = L.docTitle;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("skip-link", L.skip);
  set("brand-text", L.brand);
  set("nav-watch", L.navWatch);
  set("nav-lab", L.navLab);
  set("nav-quiz", L.navQuiz);
  set("page-eyebrow", L.eyebrow);
  set("page-h1", L.h1);
  set("page-subtitle", L.subtitle);
  set("page-footer", L.byline);
  set("lbl-speed", L.speed);
  set("lbl-audio", L.audio);
  set("lbl-sub", L.sub);
  set("fullscreen", document.fullscreenElement ? L.exitFullscreen : L.fullscreen);
  set("ckpt-label", L.ckptLabel);
  set("continue", L.cont);
  set("hold", L.hold);
  set("stage-action", L.tryBtn);
  set("return", L.returnBtn);
  set("page-colophon", L.colophon);
  set("tab-chapters", L.sideTabs.chapters);
  set("tab-transcript", L.sideTabs.transcript);
  set("tab-notes", L.sideTabs.notes);
  set("whatif-title", curLang === "en" ? "Key moments (direct cues)" : "关键瞬时（直达锚点）");

  const wi = document.getElementById("whatif-list");
  if (wi) {
    wi.innerHTML = WHATIFS[curLang].map((w) => `<button type="button" data-key="${w.key}" data-cue="${w.cue}">${escapeHtml(w.label)}</button>`).join("");
    wi.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => jumpToScene(b.dataset.key, b.dataset.cue)));
  }

  const focusBtn = document.getElementById("btn-focus");
  const isFocus = document.getElementById("lesson-player")?.classList.contains("is-focus");
  if (focusBtn) focusBtn.textContent = isFocus ? L.exitFocus : L.focus;

  const offOpt = document.querySelector('#sub-lang option[value="off"]');
  if (offOpt) offOpt.textContent = L.subOff;
  const bothOpt = document.querySelector('#sub-lang option[value="both"]');
  if (bothOpt) bothOpt.textContent = L.subBoth;

  const srch = document.getElementById("tx-search");
  if (srch) srch.placeholder = L.searchPh;

  const dl = document.getElementById("fact-list");
  if (dl) {
    dl.innerHTML = L.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  }

  const subSel = document.getElementById("sub-lang");
  if (subSel && subMode === "both") subSel.value = "both";

  renderMarkers(packs[curLang]);
  lastKaraokeKey = "";
  curSceneKey = "";
  curUttId = "";
  lab.setLang(curLang);
  quiz.setLang(curLang, sceneStartMap(curLang));
}

function wireSidebarAndFocus() {
  document.querySelectorAll(".side-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-side");
      document.querySelectorAll(".side-tab").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll(".side-pane").forEach((p) => p.classList.toggle("active", p.id === `pane-${target}`));
    });
  });

  document.getElementById("chapters")?.addEventListener("click", (ev) => {
    if (ev.target.closest("button")) hideQuestionModal();
  }, true);

  document.getElementById("tx-search")?.addEventListener("input", (ev) => {
    txQuery = ev.target.value || "";
    renderTranscript(packs[curLang], curUttId);
  });

  const toggleFocus = () => {
    const playerEl = document.getElementById("lesson-player");
    if (!playerEl) return;
    const on = playerEl.classList.toggle("is-focus");
    const btn = document.getElementById("btn-focus");
    if (btn) btn.textContent = on ? COPY[curLang].exitFocus : COPY[curLang].focus;
    setTimeout(() => engineApi?.fitStage?.(), 20);
  };
  document.getElementById("btn-focus")?.addEventListener("click", toggleFocus);
  document.addEventListener("keydown", (ev) => {
    if (ev.key.toLowerCase() === "f" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      if (!document.fullscreenElement) toggleFocus();
    }
  });

  const subSel = document.getElementById("sub-lang");
  subSel?.addEventListener("change", (ev) => {
    const v = ev.target.value;
    subMode = v;
    lastKaraokeKey = "";
    if (v === "both") {
      ev.stopImmediatePropagation();
      engineApi?.setCaptionLang(curLang);
      subSel.value = "both";
    }
  }, true);

  document.getElementById("choices")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button");
    if (!btn) return;
    const idx = Array.from(btn.parentElement.children).indexOf(btn);
    const scene = engineApi?.sceneAt(engineApi.state.time);
    const clip = scene ? reaxMeta[scene.key]?.[curLang]?.[idx] : null;
    const muted = document.getElementById("interactive-audio")?.muted;
    reaxAudio.pause();
    if (clip && !muted) {
      reaxAudio.src = clip;
      reaxAudio.currentTime = 0;
      reaxAudio.play().catch(() => {});
    }
  });
}

const adapter = {
  renderScene: (scene, time, state, data) => renderScene(scene, time, state, data),
  renderCaption,
  trialBaseline: () => ({ upperU: 10 }),
  trialBad: (state) => 7 - Number(state.trial?.upperU ?? 10) > 0,
  reportTrial: (state, _scene, data) => {
    const L = COPY[data.lang === "en" ? "en" : "zh"];
    const u = Number(state.trial?.upperU ?? 10);
    const cw = 7 - u;
    return cw <= 0 ? L.trialFeasible(u, cw) : L.trialInfeasible(u, cw);
  },
  wire: (api) => {
    engineApi = api;
    document.getElementById("stage-action")?.addEventListener("click", () => {
      const scene = api.sceneAt(api.state.time);
      if (scene?.params?.allowTrial) api.beginTrial(scene);
    });
    document.getElementById("return")?.addEventListener("click", () => api.endTrial());
    wireSidebarAndFocus();
  },
  syncBench: (state, scene, data) => {
    const seekEl = document.getElementById("seek");
    if (seekEl && data.duration > 0) {
      seekEl.style.setProperty("--prog", `${Math.max(0, Math.min(100, (state.time / data.duration) * 100)).toFixed(2)}%`);
    }
    const playEl = document.getElementById("play");
    if (playEl && engineApi) playEl.classList.toggle("is-playing", Boolean(engineApi.playing));
    const audioEl = document.getElementById("interactive-audio");
    const muteEl = document.getElementById("mute");
    if (muteEl && audioEl) muteEl.classList.toggle("is-muted", Boolean(audioEl.muted));

    if (scene?.key !== curSceneKey) {
      curSceneKey = scene?.key || "";
      renderNotes(scene);
      renderTranscript(data, curUttId);
    }
    const activeCue = data.captions.find((c) => state.time >= c.start && state.time < c.end);
    const nextUtt = activeCue?.utteranceId || "";
    if (nextUtt !== curUttId) {
      curUttId = nextUtt;
      document.querySelectorAll("#tx-list .tx-item").forEach((el, idx) => {
        const cap = data.captions[idx];
        if (!txQuery.trim() && cap) el.classList.toggle("active", cap.utteranceId === curUttId);
      });
    }

    const actionBtn = document.getElementById("stage-action");
    if (actionBtn) actionBtn.hidden = Boolean(state.trial) || !scene?.params?.allowTrial;

    const banner = document.getElementById("trial-banner");
    const desc = document.getElementById("trial-description");
    if (!banner || !desc) return;
    banner.hidden = !state.trial;
    if (!state.trial) return;

    const L = COPY[data.lang === "en" ? "en" : "zh"];
    const u = Number(state.trial.upperU ?? 10);
    let wrap = banner.querySelector(".trial-inline");
    if (!wrap) {
      wrap = document.createElement("span");
      wrap.className = "trial-inline";
      wrap.innerHTML = `<input id="trial-u" type="range" min="3" max="12" step="1" value="${u}" aria-label="Upper bound U"><strong class="mono" id="trial-u-val">U = ${u}</strong>`;
      banner.insertBefore(wrap, document.getElementById("return"));
      wrap.querySelector("#trial-u").addEventListener("input", (ev) => {
        const val = Number(ev.target.value);
        const valEl = wrap.querySelector("#trial-u-val");
        if (valEl) valEl.textContent = `U = ${val}`;
        engineApi?.editTrial((tr) => { tr.upperU = val; });
      });
    } else {
      const inp = wrap.querySelector("#trial-u");
      if (inp && Number(inp.value) !== u) inp.value = String(u);
      const valEl = wrap.querySelector("#trial-u-val");
      if (valEl) valEl.textContent = `U = ${val}`;
    }
    desc.textContent = L.trialPrompt;
  },
  applyI18n: (d) => applyPage(d.lang),
};

mountInteractive({
  data: packs[initAudio],
  lang: initAudio,
  audioUrl: `media/${initAudio}.m4a?v=${packs[initAudio].audioSha256.slice(0, 10)}`,
  packs,
  audioLang: initAudio,
  subLang: engineInitSub,
  adapter,
});

if (subMode === "both") {
  const subSel = document.getElementById("sub-lang");
  if (subSel) subSel.value = "both";
}

applyPage(initAudio);

const seekParam = Number(params.get("t"));
if (Number.isFinite(seekParam) && seekParam > 0 && engineApi) {
  setTimeout(() => engineApi.locate(seekParam), 80);
}

wirePlayerChrome(() => engineApi);

window.addEventListener("message", (e) => {
  if (e.data && (e.data.type === "ctc-lang" || e.data.type === "lc-lang")) {
    const next = e.data.lang === "en" ? "en" : "zh";
    if (next !== curLang) { subMode = next; lastKaraokeKey = ""; engineApi?.setAudioLang?.(next); }
  }
});
