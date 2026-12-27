/* Shared slim navigation bar, language persistence, completion bar & progress tracking. */
(function () {
  "use strict";
  const lessons = window.LC_CURRICULUM || [];

  function getLang() {
    try {
      const q = new URLSearchParams(location.search).get("lang");
      if (q === "zh" || q === "en") {
        localStorage.setItem("lc-lang", q);
        return q;
      }
      if (location.search === "?zh") { localStorage.setItem("lc-lang", "zh"); return "zh"; }
      if (location.search === "?en") { localStorage.setItem("lc-lang", "en"); return "en"; }
      const saved = localStorage.getItem("lc-lang");
      if (saved === "zh" || saved === "en") return saved;
    } catch (e) {}
    return (document.documentElement.lang || "").toLowerCase().startsWith("en") ? "en" : "zh";
  }

  function setLang(lang) {
    try { localStorage.setItem("lc-lang", lang); } catch (e) {}
    if (typeof window.applyLcLang === "function") {
      window.applyLcLang(lang);
      renderBar(lang);
      renderLessonFooter(lang);
      return;
    }
    const url = new URL(location.href);
    url.searchParams.set("lang", lang);
    location.href = url.toString();
  }

  function readSet(key) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "[]");
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (e) { return new Set(); }
  }
  function writeSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify([...set])); } catch (e) {}
  }

  function getVisited() { return [...readSet("lc-visited")]; }
  function markVisited(id) {
    if (!id) return;
    const s = readSet("lc-visited");
    s.add(id);
    writeSet("lc-visited", s);
  }
  function getCompleted() { return [...readSet("lc-completed")]; }
  function isCompleted(id) { return readSet("lc-completed").has(id); }
  function toggleCompleted(id) {
    const s = readSet("lc-completed");
    if (s.has(id)) s.delete(id); else s.add(id);
    writeSet("lc-completed", s);
    return s.has(id);
  }

  function detectContext() {
    const htmlId = document.documentElement.dataset.lcLesson;
    const htmlRoot = document.documentElement.dataset.lcRoot;
    if (htmlRoot) return { prefix: htmlRoot, currentId: htmlId || "" };
    const p = location.pathname.replace(/\\/g, "/");
    const m = p.match(/\/lessons\/([^/]+)\//);
    if (m) {
      const sub = p.split("/lessons/" + m[1] + "/")[1] || "";
      const depth = (sub.match(/\//g) || []).length;
      return { prefix: "../".repeat(depth + 2), currentId: htmlId || m[1] };
    }
    return { prefix: "./", currentId: htmlId || "" };
  }

  function renderBar(lang) {
    const ctx = detectContext();
    const isEn = lang === "en";
    const idx = lessons.findIndex((x) => x.id === ctx.currentId);
    const current = idx >= 0 ? lessons[idx] : null;
    const prev = idx > 0 ? lessons[idx - 1] : null;
    const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;
    const pageName = (location.pathname.split("/").pop() || "index.html").toLowerCase();

    let bar = document.getElementById("lc-topbar");
    if (!bar) {
      bar = document.createElement("nav");
      bar.id = "lc-topbar";
      bar.className = "lc-topbar";
      bar.setAttribute("aria-label", "Layout Compaction course navigation");
      document.body.insertBefore(bar, document.body.firstChild);
    }

    const opts = [
      `<option value="">${isEn ? "Jump to lesson…" : "选择课程…"}</option>`,
      ...lessons.map((l) => {
        const sel = l.id === ctx.currentId ? " selected" : "";
        const mark = isCompleted(l.id) ? "✓ " : "";
        return `<option value="${l.id}"${sel}>${mark}${l.num} · ${isEn ? l.titleEn : l.titleZh}</option>`;
      }),
    ].join("");

    const activeHome = !current && (pageName === "index.html" || pageName === "") ? " is-active" : "";
    const activeGloss = !current && pageName === "glossary.html" ? " is-active" : "";
    const activeComp = !current && pageName === "compare.html" ? " is-active" : "";
    const activeCred = !current && pageName === "credits.html" ? " is-active" : "";
    const onShell = Boolean(document.getElementById("ls-main"));

    bar.innerHTML = `
      <div class="lc-topbar-in">
        <a class="lc-brand" href="${ctx.prefix}index.html">
          <span class="lc-brand-mark">LC</span>
          <span>${isEn ? "Layout Compaction" : "版图压缩课程"}</span>
        </a>
        ${
          current
            ? `<a class="lc-nav-btn${prev ? "" : " is-disabled"}" href="${prev ? ctx.prefix + prev.path : "#"}">← ${isEn ? "Prev" : "上一课"}</a>
               <select class="lc-jump" id="lc-lesson-jump" aria-label="${isEn ? "Select lesson" : "选择课程"}">${opts}</select>
               <a class="lc-nav-btn${next ? "" : " is-disabled"}" href="${next ? ctx.prefix + next.path : "#"}">${isEn ? "Next" : "下一课"} →</a>`
            : ""
        }
        ${
          onShell
            ? `<span class="lc-sec-jumps" aria-label="${isEn ? "Lesson sections" : "本课小节"}">
                 <button type="button" class="lc-link" data-lc-sec="watch">${isEn ? "01 Watch" : "01 讲解"}</button>
                 <button type="button" class="lc-link" data-lc-sec="lab">${isEn ? "02 Lab" : "02 实验"}</button>
                 <button type="button" class="lc-link" data-lc-sec="quiz">${isEn ? "03 Quiz" : "03 自测"}</button>
               </span>`
            : ""
        }
        <span class="lc-spacer"></span>
        <div class="lc-links">
          <a class="lc-link${activeHome}" href="${ctx.prefix}index.html">${isEn ? "Lessons" : "课程目录"}</a>
          <a class="lc-link${activeGloss}" href="${ctx.prefix}glossary.html">${isEn ? "Glossary" : "术语对照"}</a>
          <a class="lc-link${activeComp}" href="${ctx.prefix}compare.html">${isEn ? "Compare" : "同例对比"}</a>
          <a class="lc-link${activeCred}" href="${ctx.prefix}credits.html">${isEn ? "Credits" : "关于课程"}</a>
        </div>
        <div class="lc-lang-toggle" role="group" aria-label="Language">
          <button type="button" data-lc-lang="zh" class="${isEn ? "" : "is-on"}">中文</button>
          <button type="button" data-lc-lang="en" class="${isEn ? "is-on" : ""}">EN</button>
        </div>
      </div>`;

    const sel = bar.querySelector("#lc-lesson-jump");
    if (sel) {
      sel.addEventListener("change", () => {
        const target = lessons.find((x) => x.id === sel.value);
        if (target) location.href = ctx.prefix + target.path;
      });
    }
    bar.querySelectorAll("[data-lc-lang]").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.dataset.lcLang));
    });
    bar.querySelectorAll("[data-lc-sec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof window.LC_JUMP_SECTION === "function") {
          window.LC_JUMP_SECTION(btn.dataset.lcSec);
        } else {
          document.getElementById(btn.dataset.lcSec)?.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }

  function renderLessonFooter(lang) {
    const ctx = detectContext();
    const idx = lessons.findIndex((x) => x.id === ctx.currentId);
    if (idx < 0) return;
    const isEn = lang === "en";
    const cur = lessons[idx];
    const prev = idx > 0 ? lessons[idx - 1] : null;
    const next = idx < lessons.length - 1 ? lessons[idx + 1] : null;
    const done = isCompleted(cur.id);

    let foot = document.getElementById("lc-lesson-footer");
    if (!foot) {
      foot = document.createElement("div");
      foot.id = "lc-lesson-footer";
      foot.className = "lc-lesson-footer";
      document.body.appendChild(foot);
    }

    foot.innerHTML = `
      <div class="lc-lesson-footer-in">
        <a class="lc-nav-btn${prev ? "" : " is-disabled"}" href="${prev ? ctx.prefix + prev.path : "#"}">← ${prev ? `${prev.num} · ${isEn ? prev.titleEn : prev.titleZh}` : (isEn ? "Start" : "起点")}</a>
        <button type="button" id="lc-mark-done" class="lc-complete-btn${done ? " is-done" : ""}">
          ${done ? (isEn ? "✓ Completed" : "✓ 已完成本课") : (isEn ? "Mark lesson complete" : "标记已完成本课")}
        </button>
        <a class="lc-nav-btn${next ? "" : " is-disabled"}" href="${next ? ctx.prefix + next.path : ctx.prefix + "index.html"}">
          ${next ? `${next.num} · ${isEn ? next.titleEn : next.titleZh} →` : (isEn ? "Back to Lessons →" : "返回课程目录 →")}
        </a>
      </div>`;

    foot.querySelector("#lc-mark-done")?.addEventListener("click", () => {
      toggleCompleted(cur.id);
      renderLessonFooter(lang);
      renderBar(lang);
    });
  }

  window.LC_API = { getLang, setLang, getVisited, markVisited, getCompleted, isCompleted, toggleCompleted, detectContext, renderBar, renderLessonFooter };

  function init() {
    if (new URLSearchParams(location.search).get("embed") === "1") {
      document.documentElement.classList.add("lc-embed");
      return;
    }
    const ctx = detectContext();
    if (ctx.currentId) markVisited(ctx.currentId);
    const lang = getLang();
    renderBar(lang);
    renderLessonFooter(lang);
    if (typeof window.applyLcLang === "function") window.applyLcLang(lang);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
