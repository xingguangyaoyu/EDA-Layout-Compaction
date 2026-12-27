/* Canonical zero-hardcode Lesson Shell Controller.
 * Drives EVERY lesson from site/data/<id>.json with identical UX:
 *   Header (single bar) -> Compact Hero -> 01 Watch (Video + Chapters/Transcript/Notes) -> 02 Lab -> 03 Quiz -> Completion bar */
(function () {
  "use strict";

  const params = new URLSearchParams(location.search);
  const lessonId = params.get("id") || "01-leaf-spacing";
  document.documentElement.dataset.lcLesson = lessonId;

  let spec = null;
  let lang = (window.LC_API && window.LC_API.getLang()) || "zh";
  let subMode = "both";
  let txQuery = "";
  const picked = {};

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const fmt = (sec) => {
    sec = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  };

  function getL(obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    return obj[lang] ?? obj.zh ?? obj.en ?? "";
  }

  function applyChrome() {
    const en = lang === "en";
    const total = (window.LC_CURRICULUM || []).length || 9;
    const phaseMap = {
      1: { zh: "建模与图论基础", en: "Modeling & Graphs" },
      2: { zh: "一维 / 二维压缩", en: "1-D / 2-D Compaction" },
      3: { zh: "进阶与综合挑战", en: "Exploration & Capstone" },
    };
    const meta = (window.LC_CURRICULUM || []).find((x) => x.id === spec.id);
    const phaseLabel = meta && phaseMap[meta.phase] ? phaseMap[meta.phase][en ? "en" : "zh"] : "";

    document.documentElement.lang = en ? "en" : "zh-CN";
    document.title = `${spec.num} · ${getL(spec.title)} — Layout Compaction`;
    $("ls-num-pill").textContent = `${spec.num} / ${String(total).padStart(2, "0")}`;
    $("ls-eyebrow").textContent = en
      ? `LESSON ${spec.num}${phaseLabel ? " · " + phaseLabel.toUpperCase() : ""}`
      : `第 ${spec.num} 课${phaseLabel ? " · " + phaseLabel : ""}`;
    $("ls-title").textContent = getL(spec.title);
    $("ls-lead").textContent = getL(spec.lead);
    $("ls-chips").innerHTML = (spec.facts || [])
      .map((f) => `<span class="ls-chip"><b>${esc(getL(f.k))}</b>${esc(getL(f.v))}</span>`)
      .join("");
    $("ls-jump-lab").textContent = en ? "Jump to lab ↓" : "跳至实验 ↓";
    $("ls-side-next").textContent = en ? "02 Lab →" : "02 交互实验 →";
    const chCount = (spec.chapters || []).length;
    $("ls-ch-count").textContent = chCount ? (en ? `${chCount} chapters` : `共 ${chCount} 节`) : "";

    // Labels
    $("ls-lbl-speed").textContent = en ? "Speed" : "速度";
    $("ls-lbl-sub").textContent = en ? "Captions" : "字幕";
    $("ls-focus").textContent = $("ls-player").classList.contains("is-focus")
      ? (en ? "Exit focus (F)" : "退出专注 (F)")
      : (en ? "Focus (F)" : "专注 (F)");
    $("ls-fs").textContent = isFsActive() ? (en ? "Exit" : "退出全屏") : (en ? "Fullscreen" : "全屏");
    $("ls-tab-ch").textContent = en ? "Chapters" : "章节";
    $("ls-tab-tr").textContent = en ? "Transcript" : "字幕稿";
    $("ls-tab-no").textContent = en ? "Notes" : "笔记";
    $("ls-tx-search").placeholder = en ? "Search transcript…" : "搜索字幕…";
    $("ls-note-box").placeholder = en ? "Personal notes (saved locally)…" : "记录本课要点（仅存本机）…";
    $("ls-note-stamp").textContent = en ? "Insert timestamp" : "插入当前时间";
    $("ls-lab-kicker").textContent = en ? "02 INTERACTIVE LAB" : "02 交互实验";
    $("ls-lab-title").textContent = en ? "Hands-on practice" : "动手验证与实验";
    $("ls-quiz-kicker").textContent = en ? "03 QUICK QUIZ" : "03 随堂自测";
    $("ls-quiz-title").textContent = en ? "Check your understanding" : "检查理解";

    const subSel = $("ls-sub");
    if (subSel) {
      subSel.querySelector('option[value="both"]').textContent = en ? "Both" : "双语";
      subSel.querySelector('option[value="off"]').textContent = en ? "Off" : "关闭";
    }
    if (spec.extraLink) {
      const a = $("ls-extra-link");
      a.href = spec.extraLink.url;
      a.textContent = getL(spec.extraLink.label);
      a.hidden = false;
    }

    syncVideoButtons();
    renderChapters();
    renderTranscript();
    renderNotes();
    renderQuiz();
    updateCaption();

    // Update iframe language (L03/L07 direct select, L05/L08/L09 language sync, L01/L02 postMessage)
    const stFrame = $("ls-stage-iframe");
    if (spec.kind === "iframe-stage" && stFrame && stFrame.dataset.mounted === "1") {
      try {
        const w = stFrame.contentWindow;
        const d = w.document;
        if (d.getElementById("audio-lang")) {
          const sel = d.getElementById("audio-lang");
          if (sel.value !== lang) { sel.value = lang; sel.dispatchEvent(new Event("change")); }
        } else if (spec.id === "09-sequential" && d.getElementById(lang)) {
          d.getElementById(lang).click();
        } else if (spec.id === "08-live-2d" && d.getElementById("lang")) {
          const btn = d.getElementById("lang");
          const curIsZh = /english/i.test(btn.textContent || "");
          if ((lang === "en" && curIsZh) || (lang === "zh" && !curIsZh)) btn.click();
        } else if (spec.id === "05-compact-2d") {
          const want = `${spec.stageEmbed}&lang=${lang}`;
          if (!stFrame.src.includes(`lang=${lang}`)) stFrame.src = want;
        } else if (spec.id === "04-compact-1d") {
          const want = lang === "zh"
            ? "lessons/04-compact-1d/zh/index.html?embed=1"
            : "lessons/04-compact-1d/index.html?embed=1";
          if (!stFrame.getAttribute("src")?.endsWith(want)) stFrame.src = want;
        } else if (spec.id === "06-wire-jogs") {
          if (typeof w.setLang === "function") w.setLang(lang);
          else w.postMessage({ type: "lc-lang", lang }, "*");
        }
      } catch (e) {}
    }
    const labFrame = $("ls-lab-iframe");
    if (labFrame && labFrame.contentWindow && spec.labEmbed) {
      try { labFrame.contentWindow.postMessage({ type: "lc-lang", lang }, "*"); } catch (e) {}
    }
  }

  function syncVideoButtons() {
    const v = $("ls-video");
    const en = lang === "en";
    $("ls-play").textContent = v.paused ? (en ? "Play" : "播放") : (en ? "Pause" : "暂停");
    $("ls-mute").textContent = v.muted ? (en ? "Unmute" : "取消静音") : (en ? "Mute" : "静音");
    $("ls-player").classList.toggle("is-playing", !v.paused);
  }

  function renderChapters() {
    const box = $("ls-chapters");
    if (!spec.chapters) { box.innerHTML = ""; return; }
    box.innerHTML = spec.chapters
      .map((c, i) => `<button type="button" data-seek="${c.start}" data-ci="${i}"><span class="ch-t">${fmt(c.start)}</span><span>${esc(getL(c.title))}</span></button>`)
      .join("");
    box.querySelectorAll("[data-seek]").forEach((b) => {
      b.addEventListener("click", () => seekTo(Number(b.dataset.seek)));
    });
  }

  function renderTranscript() {
    const box = $("ls-transcript");
    if (!spec.transcript) { box.innerHTML = ""; return; }
    const q = txQuery.trim().toLowerCase();
    const other = lang === "en" ? "zh" : "en";
    const rows = spec.transcript.filter((r) => !q || (r.en + " " + r.zh).toLowerCase().includes(q));
    box.innerHTML = rows
      .map((r) => `<button type="button" data-seek="${r.start}" data-ts="${r.start}"><span class="tx-t">${fmt(r.start)}</span>${esc(r[lang] || r.en || r.zh)}<span class="tx-alt">${esc(r[other] || "")}</span></button>`)
      .join("");
    box.querySelectorAll("[data-seek]").forEach((b) => {
      b.addEventListener("click", () => seekTo(Number(b.dataset.seek)));
    });
  }

  function renderNotes() {
    const ul = $("ls-key-notes");
    const items = (spec.notes && spec.notes[lang]) || [];
    ul.innerHTML = items.map((x) => `<li>${esc(x)}</li>`).join("");
  }

  function renderQuiz() {
    const sec = $("quiz");
    if (!spec.quiz || !spec.quiz.length) { sec.hidden = true; return; }
    sec.hidden = false;
    const en = lang === "en";
    $("ls-quiz-list").innerHTML = spec.quiz
      .map((item, qi) => {
        const p = picked[qi];
        const ok = p === item.ans;
        return `<div class="ls-quiz-item">
          <p class="ls-quiz-q">${esc(getL(item.q))}</p>
          <div class="ls-quiz-opts">${item.opts.map((op, oi) => {
            const cls = p === oi ? (oi === item.ans ? "ok" : "bad") : "";
            return `<button type="button" class="ls-quiz-opt ${cls}" data-q="${qi}" data-o="${oi}">${esc(getL(op))}</button>`;
          }).join("")}</div>
          ${p !== undefined ? `<p class="ls-quiz-why ${ok ? "ok" : "bad"}">${esc(getL(item.why))}<button type="button" class="ls-review-btn" data-rev="${item.review ?? 0}">${en ? "Review" : "回看"} ${fmt(item.review ?? 0)}</button></p>` : ""}
        </div>`;
      })
      .join("");
    $("ls-quiz-list").querySelectorAll(".ls-quiz-opt").forEach((b) => {
      b.addEventListener("click", () => {
        picked[Number(b.dataset.q)] = Number(b.dataset.o);
        renderQuiz();
      });
    });
    $("ls-quiz-list").querySelectorAll(".ls-review-btn").forEach((b) => {
      b.addEventListener("click", () => {
        seekTo(Number(b.dataset.rev));
        $("watch").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function updateCaption() {
    const cap = $("ls-caption");
    if (!spec || spec.burnedCaptions || subMode === "off") { cap.hidden = true; return; }
    const t = $("ls-video").currentTime || 0;
    const cue = (spec.transcript || []).find((c) => t >= c.start && t <= c.end + 0.35);
    if (!cue) { cap.hidden = true; return; }
    cap.hidden = false;
    if (subMode === "both") {
      const p = lang === "en" ? cue.en : cue.zh;
      const s = lang === "en" ? cue.zh : cue.en;
      cap.innerHTML = `${esc(p)}${s ? `<span class="cap-sub">${esc(s)}</span>` : ""}`;
    } else {
      cap.textContent = cue[subMode] || cue.en || cue.zh || "";
    }
  }

  function seekTo(sec) {
    const v = $("ls-video");
    v.currentTime = Math.max(0, sec);
    v.play().catch(() => {});
  }

  function isFsActive() {
    const pl = $("ls-player");
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement || pl?.classList.contains("is-pseudo-fs"));
  }

  function unlockOrientation() {
    try { screen.orientation?.unlock?.(); } catch (e) {}
  }

  function lockLandscape() {
    try {
      const p = screen.orientation?.lock?.("landscape");
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) {}
  }

  function exitPseudoFs() {
    $("ls-player").classList.remove("is-pseudo-fs");
    document.body.classList.remove("ls-no-scroll");
    unlockOrientation();
    applyChrome();
  }

  function toggleFullscreen() {
    const pl = $("ls-player");
    const v = $("ls-video");
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      Promise.resolve(fn?.call(document)).catch(() => {});
      unlockOrientation();
      return;
    }
    if (pl.classList.contains("is-pseudo-fs")) {
      exitPseudoFs();
      return;
    }
    const req = pl.requestFullscreen || pl.webkitRequestFullscreen;
    if (typeof req === "function") {
      Promise.resolve(req.call(pl))
        .then(() => lockLandscape())
        .catch(() => {
          // iOS Safari / restricted webview fallback
          if (typeof v.webkitEnterFullscreen === "function") {
            try { v.webkitEnterFullscreen(); return; } catch (e) {}
          }
          pl.classList.add("is-pseudo-fs");
          document.body.classList.add("ls-no-scroll");
          lockLandscape();
          applyChrome();
        });
      return;
    }
    if (typeof v.webkitEnterFullscreen === "function") {
      try { v.webkitEnterFullscreen(); return; } catch (e) {}
    }
    pl.classList.add("is-pseudo-fs");
    document.body.classList.add("ls-no-scroll");
    lockLandscape();
    applyChrome();
  }

  function wirePlayer() {
    const v = $("ls-video");
    const seek = $("ls-seek");
    let scrubbing = false;

    const toggle = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); };
    $("ls-play").addEventListener("click", toggle);
    $("ls-big-play").addEventListener("click", toggle);
    $("ls-stage-wrap")?.addEventListener("click", (e) => {
      if (e.target === $("ls-big-play")) return;
      toggle();
    });
    $("ls-speed").addEventListener("change", (e) => { v.playbackRate = Number(e.target.value) || 1; });
    $("ls-sub").addEventListener("change", (e) => { subMode = e.target.value; updateCaption(); });
    $("ls-mute").addEventListener("click", () => { v.muted = !v.muted; syncVideoButtons(); });
    $("ls-fs").addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement) unlockOrientation();
      applyChrome();
    });
    document.addEventListener("webkitfullscreenchange", () => {
      if (!document.webkitFullscreenElement) unlockOrientation();
      applyChrome();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("ls-player").classList.contains("is-pseudo-fs")) exitPseudoFs();
    });

    const toggleFocus = () => {
      $("ls-player").classList.toggle("is-focus");
      applyChrome();
    };
    $("ls-focus").addEventListener("click", toggleFocus);
    document.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "f" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) {
        if (!document.fullscreenElement) toggleFocus();
      }
    });

    seek.addEventListener("input", () => { scrubbing = true; v.currentTime = Number(seek.value); });
    seek.addEventListener("change", () => { scrubbing = false; });

    v.addEventListener("loadedmetadata", () => {
      const d = Number.isFinite(v.duration) ? v.duration : spec.duration || 0;
      seek.max = String(d);
      $("ls-clock").textContent = `${fmt(v.currentTime)} / ${fmt(d)}`;
    });
    v.addEventListener("timeupdate", () => {
      const t = v.currentTime || 0;
      const d = Number.isFinite(v.duration) ? v.duration : spec.duration || 0;
      if (!scrubbing) seek.value = String(t);
      $("ls-clock").textContent = `${fmt(t)} / ${fmt(d)}`;
      updateCaption();
      // Active chapter highlight
      const chs = spec.chapters || [];
      let activeIdx = 0;
      for (let i = 0; i < chs.length; i++) if (t >= chs[i].start - 0.2) activeIdx = i;
      document.querySelectorAll("#ls-chapters button").forEach((b, i) => b.classList.toggle("on", i === activeIdx));
      // Active transcript highlight
      const cues = spec.transcript || [];
      let actCue = -1;
      for (let i = 0; i < cues.length; i++) if (t >= cues[i].start && t <= cues[i].end + 0.35) { actCue = i; break; }
      document.querySelectorAll("#ls-transcript button").forEach((b, i) => b.classList.toggle("on", i === actCue));
    });
    ["play", "pause", "volumechange", "ended"].forEach((ev) => v.addEventListener(ev, syncVideoButtons));

    // Tabs
    document.querySelectorAll(".ls-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".ls-tab").forEach((t) => t.classList.toggle("active", t === tab));
        document.querySelectorAll(".ls-pane").forEach((p) => p.classList.toggle("active", p.id === "ls-pane-" + tab.dataset.tab));
      });
    });

    // Transcript search
    $("ls-tx-search").addEventListener("input", (e) => { txQuery = e.target.value || ""; renderTranscript(); });

    // Local notes
    const nk = `lc-notes:${spec.id}`;
    try { $("ls-note-box").value = localStorage.getItem(nk) || ""; } catch (e) {}
    $("ls-note-box").addEventListener("input", (e) => { try { localStorage.setItem(nk, e.target.value); } catch (err) {} });
    $("ls-note-stamp").addEventListener("click", () => {
      const box = $("ls-note-box");
      box.value = (box.value ? box.value + "\n" : "") + `[${fmt(v.currentTime)}] `;
      box.focus();
      try { localStorage.setItem(nk, box.value); } catch (err) {}
    });
  }

  function autoSizeIframe(frame, minH = 680, targetSel = "") {
    let lastH = 0;
    function measure() {
      try {
        const doc = frame.contentDocument;
        if (!doc || !doc.body) return;
        const target = (targetSel && doc.querySelector(targetSel)) || doc.querySelector("main") || doc.body;
        const rectH = target.getBoundingClientRect ? Math.ceil(target.getBoundingClientRect().height) : 0;
        const padBottom = target === doc.body ? 0 : 24;
        const h = Math.max(minH, Math.min(rectH + padBottom, 16000));
        if (Math.abs(h - lastH) > 4) {
          lastH = h;
          frame.style.height = h + "px";
        }
      } catch (e) {}
    }
    frame.addEventListener("load", () => {
      measure();
      setTimeout(measure, 300);
      setTimeout(measure, 900);
      setTimeout(measure, 2000);
      try {
        const doc = frame.contentDocument;
        const target = (targetSel && doc.querySelector(targetSel)) || doc.querySelector("main") || doc.body;
        if (target && typeof ResizeObserver === "function") {
          new ResizeObserver(measure).observe(target);
        }
      } catch (e) {}
    });
    window.addEventListener("resize", measure);
  }

  window.LC_JUMP_SECTION = function (secId) {
    if (spec && spec.kind === "iframe-stage") {
      const fr = $("ls-stage-iframe");
      try {
        const doc = fr.contentDocument;
        const maps = {
          watch: ["watch", "lessons", "films", "video-lesson", "film", "player"],
          lab: ["lab", "sweep-lab", "challenge-lab", "work", "studio", "player"],
          quiz: ["quiz-section", "quiz", "challenges", "challenge", "implement", "sidebar"],
        };
        const cands = maps[secId] || [secId];
        const inner = cands.map((id) => doc?.getElementById(id)).find(Boolean);
        if (inner) {
          const top = fr.getBoundingClientRect().top + window.scrollY + inner.getBoundingClientRect().top - 8;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
          return;
        }
      } catch (e) {}
    }
    const el = $(secId);
    if (el && !el.hidden) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  window.applyLcLang = function (l) {
    lang = l === "en" ? "en" : "zh";
    if (spec) applyChrome();
  };

  async function boot() {
    const res = await fetch(`data/${lessonId}.json?v=3`);
    spec = await res.json();
    if (window.LC_API) {
      window.LC_API.markVisited(spec.id);
      lang = window.LC_API.getLang();
      window.LC_API.renderBar(lang);
      window.LC_API.renderLessonFooter(lang);
    }

    $("ls-jump-lab").addEventListener("click", () => window.LC_JUMP_SECTION("lab"));
    $("ls-side-next").addEventListener("click", () => window.LC_JUMP_SECTION("lab"));

    if (spec.kind === "iframe-stage") {
      // Mount live continuous-SVG lesson cleanly without duplicate topbar/hero
      $("watch").hidden = true;
      $("lab").hidden = true;
      $("quiz").hidden = true;
      $("ls-stage-embed-sec").hidden = false;
      const fr = $("ls-stage-iframe");
      if (spec.id === "04-compact-1d") {
        fr.src = lang === "zh"
          ? "lessons/04-compact-1d/zh/index.html?embed=1"
          : "lessons/04-compact-1d/index.html?embed=1";
      } else {
        const extra = spec.id === "05-compact-2d"
          ? `lang=${lang}`
          : `audio=${lang}&sub=${lang}&lang=${lang}`;
        fr.src = `${spec.stageEmbed}${spec.stageEmbed.includes("?") ? "&" : "?"}${extra}`;
      }
      fr.dataset.mounted = "1";
      autoSizeIframe(fr, 1100, "main");
    } else {
      $("watch").hidden = false;
      const v = $("ls-video");
      v.src = spec.video;
      // Hide caption selector when subtitles are already baked into video
      $("ls-sub-wrap").hidden = Boolean(spec.burnedCaptions);
      wirePlayer();
      if (spec.labEmbed) {
        $("lab").hidden = false;
        const fr = $("ls-lab-iframe");
        fr.src = `${spec.labEmbed}${spec.labEmbed.includes("?") ? "&" : "?"}lang=${lang}`;
        autoSizeIframe(fr, 700, "main");
      }
    }
    applyChrome();
  }

  boot().catch((e) => {
    $("ls-title").textContent = "Lesson failed to load";
    $("ls-lead").textContent = String(e);
  });
})();
