import dataZh from "./data-zh.mjs?v=10";
import dataEn from "./data-en.mjs?v=10";
import { mountInteractive } from "./engine.mjs?v=10";
import { renderScene } from "./stage.mjs?v=12";
import { UI } from "./i18n.mjs?v=8";
import { mountLab } from "./lab.mjs?v=8";
import { mountQuiz } from "./quiz.mjs?v=8";

const packs = { zh: dataZh, en: dataEn };
const params = new URLSearchParams(location.search);
const initAudio = (params.get("lang") || localStorage.getItem("ctc-lang") || "zh") === "en" ? "en" : "zh";
let curLang = initAudio;
let subMode = ["zh", "en", "both", "off"].includes(params.get("sub")) ? params.get("sub") : initAudio;
let engineApi = null, curSceneKey = "", curUttId = "", lastCapSig = "";

const fmt = (s) => `${Math.floor(Math.max(0, Math.floor(s || 0)) / 60)}:${String(Math.max(0, Math.floor(s || 0)) % 60).padStart(2, "0")}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function jumpToScene(key, cueAction = "") {
  const sc = (packs[curLang]?.scenes || []).find((x) => x.key === key);
  if (!sc || !engineApi) return;
  let target = sc.start + 0.15;
  if (cueAction) {
    const cue = (sc.cues || []).find((c) => c.action === cueAction);
    if (cue && Number.isFinite(cue.from)) target = Math.max(sc.start + 0.08, Math.min(sc.end - 0.25, cue.from + 0.08));
  }
  const qEl = document.getElementById("question");
  if (qEl) qEl.hidden = true;
  document.getElementById("watch")?.scrollIntoView({ behavior: "smooth", block: "start" });
  engineApi.locate(target);
}

const labApi = mountLab(document.getElementById("lab"), () => curLang);
const quizApi = mountQuiz(document.getElementById("quiz-list"), () => curLang, jumpToScene);

function buildKaraokeHtml(text, words, time) {
  if (!Array.isArray(words) || !words.length) return `<span class="kw spoken">${esc(text)}</span>`;
  let spokenCount = 0;
  for (const w of words) {
    if (time >= w[1] - 0.02) spokenCount++;
    else break;
  }
  const isWordChar = (ch) => /[\p{L}\p{N}]/u.test(ch);
  let targetAlnum = 0;
  for (let i = 0; i < spokenCount; i++) {
    for (const ch of String(words[i][0] || "")) if (isWordChar(ch)) targetAlnum++;
  }
  let seen = 0, splitIdx = 0;
  for (let i = 0; i < text.length; i++) {
    if (seen >= targetAlnum) break;
    if (isWordChar(text[i])) seen++;
    splitIdx = i + 1;
  }
  while (splitIdx < text.length && !isWordChar(text[splitIdx]) && /[,.;:!?，。！？；：、]/.test(text[splitIdx])) {
    splitIdx++;
  }
  const head = text.slice(0, splitIdx);
  const tail = text.slice(splitIdx);
  return `<span class="kw spoken">${esc(head)}</span><span class="kw">${esc(tail)}</span>`;
}

// Single owner of #caption — zero flicker between engine and page
function renderCaption(capEl, ctx) {
  if (!capEl) return;
  if (ctx.state?.trial || ctx.qOpen || subMode === "off") {
    capEl.hidden = true;
    lastCapSig = "";
    return;
  }
  const cue = ctx.cue;
  if (!cue) {
    if (ctx.capText) {
      const sig = `held:${ctx.capText}`;
      if (sig !== lastCapSig) {
        capEl.innerHTML = `<span class="kw spoken">${esc(ctx.capText)}</span>`;
        lastCapSig = sig;
      }
      capEl.hidden = false;
    } else {
      capEl.hidden = true;
      lastCapSig = "";
    }
    return;
  }
  if (subMode === "both") {
    const other = ctx.data.lang === "zh" ? "en" : "zh";
    const alt = (packs[other]?.captions || []).find((c) => c.utteranceId === cue.utteranceId)?.text || "";
    const sig = `both:${ctx.data.lang}:${cue.utteranceId}`;
    if (sig !== lastCapSig) {
      capEl.innerHTML = `<span class="kw spoken">${esc(cue.text)}</span>` + (alt ? `<span class="cap-sub">${esc(alt)}</span>` : "");
      lastCapSig = sig;
    }
    capEl.hidden = false;
    return;
  }
  if (subMode === ctx.data.lang) {
    const t = ctx.state.time || 0;
    const words = cue.words || [];
    let sc = 0;
    for (const w of words) { if (t >= w[1] - 0.02) sc++; else break; }
    const sig = `k:${cue.utteranceId}:${sc}`;
    if (sig !== lastCapSig) {
      capEl.innerHTML = buildKaraokeHtml(cue.text, words, t);
      lastCapSig = sig;
    }
    capEl.hidden = false;
    return;
  }
  // Cross-language subtitle (audio zh, sub en or vice versa)
  const sig = `alt:${subMode}:${cue.utteranceId}`;
  if (sig !== lastCapSig) {
    capEl.innerHTML = `<span class="kw spoken">${esc(ctx.capText || cue.text)}</span>`;
    lastCapSig = sig;
  }
  capEl.hidden = false;
}

function renderSidebars(data) {
  const ch = document.getElementById("chapters");
  if (ch) {
    ch.innerHTML = (data.scenes || []).map((sc, i) => `<button type="button" data-seek="${sc.start + 0.15}"><span class="mono">${fmt(sc.start)}</span> ${i + 1}. ${esc(sc.title)}</button>`).join("");
    ch.querySelectorAll("[data-seek]").forEach((b) => b.addEventListener("click", () => {
      const qEl = document.getElementById("question");
      if (qEl) qEl.hidden = true;
      engineApi?.locate(Number(b.dataset.seek));
    }));
  }
  const tr = document.getElementById("transcript");
  if (tr) {
    tr.innerHTML = (data.captions || []).map((c) => `<button type="button" data-seek="${c.start}" data-uid="${c.utteranceId}"><span class="mono">${fmt(c.start)}</span> ${esc(c.text)}</button>`).join("");
    tr.querySelectorAll("[data-seek]").forEach((b) => b.addEventListener("click", () => {
      const qEl = document.getElementById("question");
      if (qEl) qEl.hidden = true;
      engineApi?.locate(Number(b.dataset.seek) + 0.05);
    }));
  }
  const mk = document.getElementById("seek-markers");
  if (mk && data.duration) mk.innerHTML = (data.scenes || []).filter((sc) => sc.question).map((sc) => `<span class="seek-dot" style="left:${Math.min(98, Math.max(2, (sc.end / data.duration) * 100)).toFixed(2)}%"></span>`).join("");
}

function applyPage(lang) {
  curLang = lang === "en" ? "en" : "zh";
  try { localStorage.setItem("ctc-lang", curLang); } catch {}
  const s = UI[curLang];
  document.documentElement.lang = curLang === "en" ? "en" : "zh-CN";
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set("brand-text", s.brand); set("nav-watch", s.navWatch); set("nav-lab", s.navLab); set("nav-quiz", s.navQuiz);
  set("page-eyebrow", s.eyebrow); set("page-h1", s.h1); set("page-lead", s.lead); set("page-byline", s.byline);
  set("tab-chapters", s.tabChapters); set("tab-transcript", s.tabTranscript); set("tab-notes", s.tabNotes);
  set("whatif-title", s.whatifTitle); set("note-stamp", s.noteStamp);
  set("lab-kicker", s.labKicker); set("lab-h2", s.labH2); set("lab-lead", s.labLead);
  set("lab-reset", s.labReset); set("lab-verify", s.labVerify); set("lab-code-sum", s.labCodeSum);
  set("lbl-chk-2d", s.chk2d); set("lbl-chk-wire", s.chkWire); set("lbl-chk-3d", s.chk3d);
  set("lab-sec-rules", s.labSecRules);
  set("btn-media-cfg", s.mediaCfg || (curLang === "en" ? "Audio & CC" : "音轨与字幕"));
  const tip = (id, label) => { const e = document.getElementById(id); if (e && label) { e.title = label; e.setAttribute("aria-label", label); } };
  tip("play", s.tipPlay); tip("btn-media-cfg", s.tipCfg); tip("mute", s.tipMute);
  tip("btn-focus", s.tipFocus); tip("fullscreen", s.tipFs);
  set("lbl-speed", curLang === "en" ? "Speed" : "倍速");
  set("lbl-audio-lang", curLang === "en" ? "Audio" : "音轨");
  set("lbl-sub-lang", curLang === "en" ? "Subtitles" : "字幕");
  set("quiz-kicker", s.quizKicker); set("quiz-h2", s.quizH2); set("quiz-sub", s.quizSub);
  const fl = document.getElementById("fact-list"); if (fl) fl.innerHTML = s.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  const wi = document.getElementById("whatif-list");
  if (wi) {
    wi.innerHTML = s.whatifs.map((w) => `<button type="button" data-key="${w.key}" data-cue="${w.cue || ""}">${esc(w.label)}</button>`).join("");
    wi.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => jumpToScene(b.dataset.key, b.dataset.cue)));
  }
  const nb = document.getElementById("note-box"); if (nb) nb.placeholder = s.notePlaceholder;
  lastCapSig = "";
  renderSidebars(packs[curLang]); labApi.refresh(); quizApi.refresh();
}

applyPage(curLang);

mountInteractive({
  data: packs[initAudio],
  lang: initAudio,
  audioUrl: `media/${initAudio}.m4a?v=${String(packs[initAudio].audioSha256 || "").slice(0, 10)}`,
  packs,
  audioLang: initAudio,
  subLang: subMode === "both" ? initAudio : subMode,
  adapter: {
    renderScene: (scene, time, state, data) => renderScene(scene, time, state, data),
    renderCaption,
    trialBaseline: () => ({}),
    reportTrial: () => "",
    wire: (api) => {
      engineApi = api;
      const subSel = document.getElementById("sub-lang");
      if (subSel) subSel.value = subMode;
      subSel?.addEventListener("change", (ev) => {
        subMode = ev.target.value; lastCapSig = "";
        if (subMode === "both") {
          ev.stopImmediatePropagation();
          api.setCaptionLang(curLang);
          subSel.value = "both";
        }
      }, true);
    },
    syncBench: (state, scene, data) => {
      const seekEl = document.getElementById("seek");
      if (seekEl && data.duration > 0) {
        const pct = Math.max(0, Math.min(100, (state.time / data.duration) * 100));
        seekEl.style.setProperty("--prog", `${pct.toFixed(2)}%`);
      }
      const playEl = document.getElementById("play");
      if (playEl && engineApi) playEl.classList.toggle("is-playing", Boolean(engineApi.playing));
      const audioEl = document.getElementById("interactive-audio");
      const muteEl = document.getElementById("mute");
      if (muteEl && audioEl) muteEl.classList.toggle("is-muted", Boolean(audioEl.muted));
      if (scene?.key !== curSceneKey) {
        curSceneKey = scene?.key || "";
        document.querySelectorAll("#chapters button").forEach((b, i) => b.classList.toggle("on", (data.scenes[i]?.key || "") === curSceneKey));
      }
      const cue = (data.captions || []).find((c) => state.time >= c.start && state.time < c.end);
      const uid = cue?.utteranceId || "";
      if (uid !== curUttId) {
        curUttId = uid;
        document.querySelectorAll("#transcript button").forEach((b) => b.classList.toggle("on", b.dataset.uid === curUttId));
      }
    },
    applyI18n: (d) => applyPage(d.lang),
  },
});

document.querySelectorAll(".side-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".side-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".side-pane").forEach((p) => p.classList.toggle("active", p.id === "pane-" + tab.dataset.side));
  });
});
document.getElementById("btn-focus")?.addEventListener("click", (e) => {
  const on = document.getElementById("lesson-player")?.classList.toggle("is-focus");
  e.currentTarget.classList.toggle("is-active", Boolean(on));
  setTimeout(() => engineApi?.fitStage?.(), 20);
});
document.addEventListener("fullscreenchange", () => {
  document.getElementById("fullscreen")?.classList.toggle("is-fs", Boolean(document.fullscreenElement));
});
const cfgBtn = document.getElementById("btn-media-cfg");
const cfgPop = document.getElementById("media-popover");
if (cfgBtn && cfgPop) {
  const closePop = () => { cfgPop.hidden = true; cfgBtn.setAttribute("aria-expanded", "false"); };
  cfgBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = cfgPop.hidden;
    cfgPop.hidden = !open;
    cfgBtn.setAttribute("aria-expanded", String(open));
  });
  cfgPop.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", closePop);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePop(); });
}
document.getElementById("note-stamp")?.addEventListener("click", () => {
  const nb = document.getElementById("note-box");
  if (nb) nb.value = (nb.value ? nb.value + "\n" : "") + `[${fmt(engineApi?.state?.time || 0)}] `;
});
window.addEventListener("message", (e) => {
  if (e.data && (e.data.type === "ctc-lang" || e.data.type === "lc-lang")) {
    const next = e.data.lang === "en" ? "en" : "zh";
    if (next !== curLang) { subMode = next; lastCapSig = ""; engineApi?.setAudioLang?.(next); }
  }
});
