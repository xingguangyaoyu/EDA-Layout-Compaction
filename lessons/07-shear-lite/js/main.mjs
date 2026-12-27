import dataZh from "./data-zh.mjs?v=2";
import dataEn from "./data-en.mjs?v=2";
import { mountInteractive } from "./engine.mjs?v=1";
import { renderScene } from "./stage.mjs?v=1";
import { UI } from "./i18n.mjs?v=1";
import { mountLab } from "./lab.mjs?v=1";
import { mountQuiz } from "./quiz.mjs?v=1";

const packs = { zh: dataZh, en: dataEn };
const params = new URLSearchParams(location.search);
const rawLang = params.get("lang") || params.get("audio") || localStorage.getItem("lc-lang") || "zh";
const initAudio = rawLang === "en" ? "en" : "zh";
const rawSub = params.get("sub");
let subMode = ["zh", "en", "both", "off"].includes(rawSub) ? rawSub : initAudio;
const engineInitSub = subMode === "both" ? initAudio : subMode;

let curLang = initAudio;
let engineApi = null;
let curSceneKey = "";
let curUttId = "";
let lastCapKey = "";

const fmt = (s) => {
  const sec = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function jumpToScene(key) {
  const sc = (packs[curLang]?.scenes || []).find((x) => x.key === key);
  if (sc && engineApi) {
    document.getElementById("watch")?.scrollIntoView({ behavior: "smooth", block: "start" });
    engineApi.locate(sc.start + 0.05);
  }
}

const labApi = mountLab(document.getElementById("lab"), () => curLang);
const quizApi = mountQuiz(document.getElementById("quiz-list"), () => curLang, jumpToScene);

function renderSidebars(data) {
  const ch = document.getElementById("chapters");
  if (ch) {
    ch.innerHTML = (data.scenes || []).map((sc, i) =>
      `<button type="button" data-seek="${sc.start}"><span class="mono">${fmt(sc.start)}</span> ${i + 1}. ${esc(sc.title)}</button>`
    ).join("");
    ch.querySelectorAll("[data-seek]").forEach((b) => {
      b.addEventListener("click", () => engineApi?.locate(Number(b.dataset.seek) + 0.05));
    });
  }
  const tr = document.getElementById("transcript");
  if (tr) {
    tr.innerHTML = (data.captions || []).map((c) =>
      `<button type="button" data-seek="${c.start}" data-uid="${c.utteranceId}"><span class="mono">${fmt(c.start)}</span> ${esc(c.text)}</button>`
    ).join("");
    tr.querySelectorAll("[data-seek]").forEach((b) => {
      b.addEventListener("click", () => engineApi?.locate(Number(b.dataset.seek) + 0.05));
    });
  }
  const mk = document.getElementById("seek-markers");
  if (mk && data.duration) {
    mk.innerHTML = (data.scenes || []).filter((sc) => sc.question).map((sc) => {
      const pct = Math.min(98, Math.max(2, (sc.end / data.duration) * 100));
      return `<span class="seek-dot" style="left:${pct.toFixed(2)}%" title="${esc(sc.title)}"></span>`;
    }).join("");
  }
}

function applyPage(lang) {
  curLang = lang === "en" ? "en" : "zh";
  try { localStorage.setItem("lc-lang", curLang); } catch (e) {}
  const s = UI[curLang] || UI.zh;
  document.documentElement.lang = curLang === "en" ? "en" : "zh-CN";
  document.title = curLang === "en" ? "Lesson 07 · Shear / Channel Lite" : "Layout Compaction 第 07 课 · 通道剪切（Shear / Channel Lite）";
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("brand-text", s.brand);
  set("nav-watch", s.navWatch);
  set("nav-lab", s.navLab);
  set("nav-quiz", s.navQuiz);
  set("page-eyebrow", s.eyebrow);
  set("page-h1", s.h1);
  set("page-lead", s.lead);
  set("page-byline", s.byline);
  document.getElementById("fact-list").innerHTML =
    `<div><dt>${s.factObjK}</dt><dd>${s.factObjV}</dd></div>` +
    `<div><dt>${s.factApiK}</dt><dd>${s.factApiV}</dd></div>` +
    `<div><dt>${s.factTrapK}</dt><dd>${s.factTrapV}</dd></div>`;
  set("lbl-speed", s.speed);
  set("lbl-audio", s.audio);
  set("lbl-sub", s.sub);
  set("btn-focus", document.getElementById("lesson-player")?.classList.contains("is-focus") ? (curLang === "en" ? "Exit focus (F)" : "退出专注 (F)") : s.focus);
  set("fullscreen", document.fullscreenElement ? (curLang === "en" ? "Exit" : "退出全屏") : s.fullscreen);
  set("tab-chapters", s.tabCh);
  set("tab-transcript", s.tabTr);
  set("tab-notes", s.tabNo);
  set("ckpt-label", s.ckptLabel);
  set("continue", s.continueBtn);
  set("hold", s.holdBtn);
  document.getElementById("note-box").placeholder = s.notePlaceholder;
  set("note-stamp", s.noteStamp);
  set("whatif-title", s.whatIfTitle);
  set("lab-kicker", s.labKicker);
  set("lab-h2", s.labH2);
  set("lab-lead", s.labLead);
  set("quiz-h2", s.quizH2);
  set("quiz-sub", s.quizSub);
  document.getElementById("top-zh")?.classList.toggle("is-on", curLang === "zh");
  document.getElementById("top-en")?.classList.toggle("is-on", curLang === "en");

  const subSel = document.getElementById("sub-lang");
  if (subSel) {
    const bothOpt = subSel.querySelector('option[value="both"]');
    const offOpt = subSel.querySelector('option[value="off"]');
    if (bothOpt) bothOpt.textContent = s.subBoth;
    if (offOpt) offOpt.textContent = s.subOff;
    if (subMode === "both") subSel.value = "both";
  }

  document.getElementById("whatif-list").innerHTML = s.whatIf.map((w) =>
    `<button type="button" data-wi="${w.scene}">→ ${esc(w.label)}</button>`
  ).join("");
  document.querySelectorAll("[data-wi]").forEach((btn) => {
    btn.addEventListener("click", () => jumpToScene(btn.dataset.wi));
  });

  lastCapKey = "";
  curSceneKey = "";
  curUttId = "";
  renderSidebars(packs[curLang]);
  labApi.render();
  quizApi.render();
  if (window.LC_API) window.LC_API.renderBar(curLang);
}

function updateBilingualOverlay(state, data) {
  if (subMode !== "both") return;
  const capEl = document.getElementById("caption");
  const qOpen = !document.getElementById("question")?.hidden;
  if (!capEl || qOpen || state.trial) return;
  const cue = (data.captions || []).find((c) => state.time >= c.start && state.time < c.end);
  if (!cue) return;
  const key = `${data.lang}|${cue.utteranceId}`;
  if (key === lastCapKey) return;
  lastCapKey = key;
  const other = data.lang === "zh" ? "en" : "zh";
  const alt = (packs[other].captions || []).find((c) => c.utteranceId === cue.utteranceId)?.text || "";
  capEl.innerHTML = `<span class="kw spoken">${esc(cue.text)}</span>` + (alt ? `<span class="cap-sub">${esc(alt)}</span>` : "");
  capEl.hidden = false;
}

const adapter = {
  renderScene: (scene, time, state, data) => renderScene(scene, time, state, data),
  trialBaseline: () => ({}),
  reportTrial: () => "",
  wire: (api) => {
    engineApi = api;
    // Intercept "both" subtitle mode cleanly
    const subSel = document.getElementById("sub-lang");
    subSel?.addEventListener("change", (ev) => {
      subMode = ev.target.value;
      lastCapKey = "";
      if (subMode === "both") {
        ev.stopImmediatePropagation();
        api.setCaptionLang(curLang);
        subSel.value = "both";
      }
    }, true);
  },
  syncBench: (state, scene, data) => {
    updateBilingualOverlay(state, data);
    if (scene?.key !== curSceneKey) {
      curSceneKey = scene?.key || "";
      document.querySelectorAll("#chapters button").forEach((b, i) => {
        b.classList.toggle("on", (data.scenes[i]?.key || "") === curSceneKey);
      });
    }
    const cue = (data.captions || []).find((c) => state.time >= c.start && state.time < c.end);
    const uid = cue?.utteranceId || "";
    if (uid !== curUttId) {
      curUttId = uid;
      document.querySelectorAll("#transcript button").forEach((b) => {
        b.classList.toggle("on", b.dataset.uid === curUttId);
      });
    }
  },
  applyI18n: (d) => applyPage(d.lang),
};

// Responsive mobile viewBox crop (focuses main diagram, hides side annotations)
const mq = matchMedia("(max-width: 640px)");
function syncViewBox() {
  const st = document.getElementById("stage");
  if (!st) return;
  const fs = document.fullscreenElement === document.getElementById("lesson-player");
  st.setAttribute("viewBox", mq.matches && !fs ? "0 0 704 548" : "0 0 960 640");
}
mq.addEventListener("change", syncViewBox);
document.addEventListener("fullscreenchange", syncViewBox);

// Sidebar tabs
document.querySelectorAll(".side-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".side-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".side-pane").forEach((p) => p.classList.toggle("active", p.id === "pane-" + tab.dataset.side));
  });
});

// Focus mode (F)
const toggleFocus = () => {
  const player = document.getElementById("lesson-player");
  const on = player.classList.toggle("is-focus");
  const btn = document.getElementById("btn-focus");
  if (btn) btn.textContent = on ? (curLang === "en" ? "Exit focus (F)" : "退出专注 (F)") : UI[curLang].focus;
  setTimeout(() => engineApi?.fitStage?.(), 20);
};
document.getElementById("btn-focus").addEventListener("click", toggleFocus);
document.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "f" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) {
    if (!document.fullscreenElement) toggleFocus();
  }
});

// Personal notes with localStorage + timestamp insert
const noteKey = "lc-shear-notes";
const noteBox = document.getElementById("note-box");
try { noteBox.value = localStorage.getItem(noteKey) || ""; } catch (e) {}
noteBox.addEventListener("input", () => { try { localStorage.setItem(noteKey, noteBox.value); } catch (e) {} });
document.getElementById("note-stamp").addEventListener("click", () => {
  const t = engineApi?.state?.time || 0;
  noteBox.value = (noteBox.value ? noteBox.value + "\n" : "") + `[${fmt(t)}] `;
  noteBox.focus();
  try { localStorage.setItem(noteKey, noteBox.value); } catch (e) {}
});

// Topbar language buttons sync with engine audio lang
function switchLang(l) {
  subMode = l;
  if (engineApi && engineApi.setAudioLang) {
    engineApi.setAudioLang(l);
  } else {
    applyPage(l);
  }
}
document.getElementById("top-zh")?.addEventListener("click", () => switchLang("zh"));
document.getElementById("top-en")?.addEventListener("click", () => switchLang("en"));
window.applyLcLang = switchLang;

// Mount engine
mountInteractive({
  data: packs[initAudio],
  lang: initAudio,
  audioUrl: `media/${initAudio}.m4a?v=${String(packs[initAudio].audioSha256 || "").slice(0, 10)}`,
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
syncViewBox();
