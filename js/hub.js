/* Precision Course Hub Controller driven by data/manifest.json (Direction 1 v4). */
(function () {
  "use strict";

  var LANG_KEY = window.CTC_LANG_KEY || "ctc-lang";
  var lang = "zh";
  try {
    var p = new URLSearchParams(location.search).get("lang");
    if (p === "zh" || p === "en") lang = p;
    else if (localStorage.getItem(LANG_KEY) === "en") lang = "en";
  } catch (e) {}

  var UI = {
    zh: {
      start: "观看专题导览 (00) →",
      start01: "直接开始第 01 课",
      previewOn: "预览压缩状态",
      previewOff: "恢复初始状态",
      statusInit: "初始布局 · W = 20",
      statusCompact: "已压缩 · W = 14 (−30%)",
      syllabusLink: "课程目录",
      lessonsLbl: "课程",
      langLbl: "语言",
      colophonTitle: "署名与说明",
      foot: "各课讲解、图表与实验版权归原作者所有，点击任意课程页尾可查看原仓库链接。",
      loadErr: "无法加载 data/manifest.json，请通过本地 HTTP 服务打开。"
    },
    en: {
      start: "Watch Overview (00) →",
      start01: "Start Lesson 01",
      previewOn: "Preview compacted",
      previewOff: "Reset layout",
      statusInit: "Initial · W = 20",
      statusCompact: "Compacted · W = 14 (−30%)",
      syllabusLink: "Syllabus",
      lessonsLbl: "LESSONS",
      langLbl: "LANG",
      colophonTitle: "Credits & Colophon",
      foot: "Texts, visuals, and labs remain with their original authors; see each lesson footer for source links.",
      loadErr: "Could not load data/manifest.json. Serve this folder over local HTTP."
    }
  };

  function pick(v) {
    if (v && typeof v === "object") return v[lang] || v.zh || v.en || "";
    return v == null ? "" : String(v);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(id) { return document.getElementById(id); }

  /* -------- Physical-Depth 2.5D Axonometric Silicon Die Hero -------- */
  var compact = false;
  function renderHeroDie() {
    var svg = $("hub-hero-svg");
    if (!svg) return;
    var MONO = "'JetBrains Mono','Cascadia Code',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
    var SANS = "'Segoe UI Variable Display','Noto Sans SC','PingFang SC','Segoe UI','Microsoft YaHei UI',sans-serif";
    var YELLOW = "#F2E205";
    var bx0 = compact ? 5 : 8;
    var cx0 = compact ? 10 : 16;
    var gap = compact ? 1 : 4;
    var bboxW = compact ? 14 : 20;

    var OX = 54, OY = 256, UX = 16.5, UY = 3.2, VX = 8.8, VY = -15.0, VZ = -20.0;
    function iso(x, y, z) { return [OX + x * UX + y * VX, OY + x * UY + y * VY + (z || 0) * VZ]; }
    function pts(arr) { return arr.map(function (pt) { return pt[0].toFixed(1) + "," + pt[1].toFixed(1); }).join(" "); }

    function drawBox(x0, y0, x1, y1, z0, z1, topFill, leftFill, rightFill, stroke, label) {
      var b00 = iso(x0, y0, z0), b10 = iso(x1, y0, z0), b11 = iso(x1, y1, z0), b01 = iso(x0, y1, z0);
      var t00 = iso(x0, y0, z1), t10 = iso(x1, y0, z1), t11 = iso(x1, y1, z1), t01 = iso(x0, y1, z1);
      var g = "<g>";
      g += '<polygon points="' + pts([iso(x0 + 0.35, y0 - 0.35, 0), iso(x1 + 0.35, y0 - 0.35, 0), iso(x1 + 0.35, y1 - 0.35, 0), iso(x0 + 0.35, y1 - 0.35, 0)]) + '" fill="rgba(15,23,42,0.12)"/>';
      g += '<polygon points="' + pts([b00, b10, t10, t00]) + '" fill="' + leftFill + '" stroke="' + stroke + '" stroke-width="0.95"/>';
      g += '<polygon points="' + pts([b10, b11, t11, t10]) + '" fill="' + rightFill + '" stroke="' + stroke + '" stroke-width="0.95"/>';
      g += '<polygon points="' + pts([t00, t10, t11, t01]) + '" fill="' + topFill + '" stroke="' + stroke + '" stroke-width="1.3"/>';
      var r1a = iso(x0 + 0.25, y1 - 0.42, z1), r1b = iso(x1 - 0.25, y1 - 0.42, z1);
      var r2a = iso(x0 + 0.25, y0 + 0.42, z1), r2b = iso(x1 - 0.25, y0 + 0.42, z1);
      g += '<line x1="' + r1a[0].toFixed(1) + '" y1="' + r1a[1].toFixed(1) + '" x2="' + r1b[0].toFixed(1) + '" y2="' + r1b[1].toFixed(1) + '" stroke="' + stroke + '" stroke-width="1.5" stroke-opacity="0.32"/>';
      g += '<line x1="' + r2a[0].toFixed(1) + '" y1="' + r2a[1].toFixed(1) + '" x2="' + r2b[0].toFixed(1) + '" y2="' + r2b[1].toFixed(1) + '" stroke="' + stroke + '" stroke-width="1.5" stroke-opacity="0.32"/>';
      for (var k = 1; k <= 3; k++) {
        var px = x0 + (x1 - x0) * (k / 4);
        var pa = iso(px, y0 + 0.65, z1), pb = iso(px, y1 - 0.65, z1);
        g += '<line x1="' + pa[0].toFixed(1) + '" y1="' + pa[1].toFixed(1) + '" x2="' + pb[0].toFixed(1) + '" y2="' + pb[1].toFixed(1) + '" stroke="#A65E3E" stroke-width="1.2" stroke-opacity="0.36"/>';
      }
      g += '<line x1="' + t01[0].toFixed(1) + '" y1="' + t01[1].toFixed(1) + '" x2="' + t11[0].toFixed(1) + '" y2="' + t11[1].toFixed(1) + '" stroke="rgba(255,255,255,0.85)" stroke-width="1.1"/>';
      var c = iso((x0 + x1) / 2, (y0 + y1) / 2, z1);
      g += '<rect x="' + (c[0] - 10).toFixed(1) + '" y="' + (c[1] - 10).toFixed(1) + '" width="20" height="20" rx="2" fill="rgba(255,255,255,0.88)" stroke="' + stroke + '" stroke-opacity="0.4" stroke-width="0.9"/>';
      g += '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 4.6).toFixed(1) + '" text-anchor="middle" font-family="' + SANS + '" font-size="12" font-weight="800" fill="' + stroke + '">' + label + '</text>';
      return g + "</g>";
    }

    var s = "<defs>" +
      '<linearGradient id="hb-wf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F8F9FB"/><stop offset="100%" stop-color="#ECEFF4"/></linearGradient>' +
      '<linearGradient id="hb-ca" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E6F5F0"/><stop offset="100%" stop-color="#C9E5DB"/></linearGradient>' +
      '<linearGradient id="hb-cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E5F0FB"/><stop offset="100%" stop-color="#C8DCF2"/></linearGradient>' +
      '<linearGradient id="hb-cc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#EEF0F3"/><stop offset="100%" stop-color="#D7DDE4"/></linearGradient>' +
      '<pattern id="hb-ht" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(20,24,31,0.12)" stroke-width="1.2"/></pattern>' +
      '<filter id="hb-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.14"/></filter>' +
      '<filter id="hb-ts" x="-18%" y="-25%" width="136%" height="165%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0F172A" flood-opacity="0.12"/></filter>' +
      "</defs>";

    s += '<rect width="600" height="388" fill="url(#hb-wf)"/>';
    s += '<polygon points="' + pts([iso(0.4, -0.4, -0.45), iso(24.4, -0.4, -0.45), iso(24.4, 9.6, -0.45), iso(0.4, 9.6, -0.45)]) + '" fill="rgba(15,23,42,0.11)" filter="url(#hb-sh)"/>';
    var sb00 = iso(0, 0, -0.36), sb10 = iso(24, 0, -0.36), sb11 = iso(24, 10, -0.36);
    var st00 = iso(0, 0, 0), st10 = iso(24, 0, 0), st11 = iso(24, 10, 0), st01 = iso(0, 10, 0);
    s += '<polygon points="' + pts([sb00, sb10, st10, st00]) + '" fill="#CBD2DC" stroke="#8C96A5" stroke-width="0.9"/>';
    s += '<polygon points="' + pts([sb10, sb11, st11, st10]) + '" fill="#B6BFCC" stroke="#8C96A5" stroke-width="0.9"/>';
    s += '<polygon points="' + pts([st00, st10, st11, st01]) + '" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1"/>';

    for (var gx = 0; gx <= 24; gx += 4) {
      var a = iso(gx, 0, 0), b = iso(gx, 10, 0);
      s += '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="rgba(20,24,31,0.07)" stroke-width="0.9"/>';
      var tx = iso(gx, -0.65, -0.38);
      s += '<text x="' + tx[0].toFixed(1) + '" y="' + (tx[1] + 5).toFixed(1) + '" text-anchor="middle" font-family="' + MONO + '" font-size="8.6" font-weight="600" fill="#64748B">' + gx + '</text>';
    }
    for (var gy = 0; gy <= 10; gy += 2) {
      var ya = iso(0, gy, 0), yb = iso(24, gy, 0);
      s += '<line x1="' + ya[0].toFixed(1) + '" y1="' + ya[1].toFixed(1) + '" x2="' + yb[0].toFixed(1) + '" y2="' + yb[1].toFixed(1) + '" stroke="rgba(20,24,31,0.06)" stroke-width="0.9"/>';
      var ty = iso(-0.85, gy, 0);
      s += '<text x="' + (ty[0] - 4).toFixed(1) + '" y="' + (ty[1] + 3).toFixed(1) + '" text-anchor="end" font-family="' + MONO + '" font-size="8.5" font-weight="600" fill="#64748B">' + gy + '</text>';
    }
    var xl = iso(24.85, -0.58, -0.38), yl = iso(-1.25, 10.65, 0);
    s += '<text x="' + xl[0].toFixed(1) + '" y="' + (xl[1] + 5).toFixed(1) + '" font-family="' + MONO + '" font-size="9.2" font-weight="700" fill="#14161A">X</text>';
    s += '<text x="' + yl[0].toFixed(1) + '" y="' + (yl[1] + 3).toFixed(1) + '" font-family="' + MONO + '" font-size="9.2" font-weight="700" fill="#14161A">Y</text>';

    if (compact) {
      [[8, 2, 12, 5], [16, 1, 20, 6]].forEach(function (r) {
        s += '<polygon points="' + pts([iso(r[0], r[1], 0), iso(r[2], r[1], 0), iso(r[2], r[3], 0), iso(r[0], r[3], 0)]) + '" fill="none" stroke="rgba(20,24,31,0.26)" stroke-width="1" stroke-dasharray="3 3"/>';
      });
      var tagC = iso(18, 5.7, 0.15);
      s += '<rect x="' + (tagC[0] - 26).toFixed(1) + '" y="' + (tagC[1] - 8).toFixed(1) + '" width="52" height="16" rx="2" fill="#14161A"/>';
      s += '<text x="' + tagC[0].toFixed(1) + '" y="' + (tagC[1] + 3).toFixed(1) + '" text-anchor="middle" font-family="' + MONO + '" font-size="8.2" font-weight="700" fill="' + YELLOW + '">16 → 10</text>';
    }

    [[4, bx0], [bx0 + 4, cx0]].forEach(function (pair, i) {
      s += '<polygon points="' + pts([iso(pair[0], 2, 0), iso(pair[1], 2, 0), iso(pair[1], 5, 0), iso(pair[0], 5, 0)]) + '" fill="url(#hb-ht)" stroke="rgba(20,24,31,0.28)" stroke-width="0.8" stroke-dasharray="3 2"/>';
      var p0 = iso(pair[0], 1.25, 0), p1 = iso(pair[1], 1.25, 0);
      var mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
      var edgePt = iso((pair[0] + pair[1]) / 2, 0, -0.36);
      var py = Math.max(mid[1] + 22, edgePt[1] + (i === 1 ? 20 : 16));
      s += '<line x1="' + p0[0].toFixed(1) + '" y1="' + p0[1].toFixed(1) + '" x2="' + p1[0].toFixed(1) + '" y2="' + p1[1].toFixed(1) + '" stroke="#14161A" stroke-width="1"/>';
      s += '<line x1="' + mid[0].toFixed(1) + '" y1="' + mid[1].toFixed(1) + '" x2="' + mid[0].toFixed(1) + '" y2="' + py.toFixed(1) + '" stroke="rgba(20,24,31,0.34)" stroke-width="0.9" stroke-dasharray="2 2"/>';
      s += '<rect x="' + (mid[0] - 23).toFixed(1) + '" y="' + py.toFixed(1) + '" width="46" height="16" rx="2" fill="' + (compact ? YELLOW : "#14161A") + '" stroke="#14161A" stroke-width="0.9"/>';
      s += '<text x="' + mid[0].toFixed(1) + '" y="' + (py + 11.2).toFixed(1) + '" text-anchor="middle" font-family="' + MONO + '" font-size="8.4" font-weight="700" fill="' + (compact ? "#14161A" : YELLOW) + '">GAP=' + gap + '</text>';
    });

    s += drawBox(0, 2, 4, 5, 0, 0.65, "url(#hb-ca)", "#B9DDD0", "#9CCBB9", "#165E50", "A");
    s += drawBox(bx0, 2, bx0 + 4, 5, 0, 0.65, "url(#hb-cb)", "#B8D2EC", "#9BBBE0", "#1E5086", "B");
    s += drawBox(cx0, 1, cx0 + 4, 6, 0, 0.65, "url(#hb-cc)", "#C7D0DB", "#B1BCC9", "#383F4B", "C");

    var bb0 = iso(0, 0, 0), bb1 = iso(bboxW, 0, 0);
    s += '<line x1="' + bb0[0].toFixed(1) + '" y1="' + bb0[1].toFixed(1) + '" x2="' + bb1[0].toFixed(1) + '" y2="' + bb1[1].toFixed(1) + '" stroke="#14161A" stroke-width="2.4"/>';
    var bbt = iso(bboxW, -0.35, 0);
    s += '<rect x="' + (bbt[0] - 2.2).toFixed(1) + '" y="' + (bbt[1] - 4.5).toFixed(1) + '" width="4.4" height="10" fill="' + YELLOW + '" stroke="#14161A" stroke-width="0.9"/>';

    var wx0 = 4, wx1 = 16, wy = 7, mz = 2.6;
    var sh0 = iso(wx0 + 0.35, wy - 0.35, 0), sh1 = iso(wx1 + 0.35, wy - 0.35, 0);
    s += '<line x1="' + sh0[0].toFixed(1) + '" y1="' + sh0[1].toFixed(1) + '" x2="' + sh1[0].toFixed(1) + '" y2="' + sh1[1].toFixed(1) + '" stroke="rgba(15,23,42,0.16)" stroke-width="6" stroke-linecap="square"/>';
    s += '<polygon points="' + pts([iso(2, 6.2, mz), iso(18, 6.2, mz), iso(18, 7.8, mz), iso(2, 7.8, mz)]) + '" fill="rgba(255,255,255,0.72)" stroke="rgba(20,24,31,0.30)" stroke-width="1" stroke-dasharray="4 3"/>';
    [wx0, wx1].forEach(function (vx) {
      var topP = iso(vx, wy, mz), botP = iso(vx, wy, 0);
      s += '<line x1="' + topP[0].toFixed(1) + '" y1="' + topP[1].toFixed(1) + '" x2="' + botP[0].toFixed(1) + '" y2="' + botP[1].toFixed(1) + '" stroke="#475569" stroke-width="1.2" stroke-dasharray="3 3"/>';
      s += '<rect x="' + (botP[0] - 3).toFixed(1) + '" y="' + (botP[1] - 3).toFixed(1) + '" width="6" height="6" fill="rgba(20,24,31,0.14)" stroke="#475569" stroke-width="1"/>';
    });
    var mp0 = iso(wx0, wy, mz), mp1 = iso(wx1, wy, mz);
    s += '<line x1="' + mp0[0].toFixed(1) + '" y1="' + mp0[1].toFixed(1) + '" x2="' + mp1[0].toFixed(1) + '" y2="' + mp1[1].toFixed(1) + '" stroke="#1E232B" stroke-width="5.6" stroke-linecap="square"/>';
    s += '<line x1="' + mp0[0].toFixed(1) + '" y1="' + (mp0[1] - 1.4).toFixed(1) + '" x2="' + mp1[0].toFixed(1) + '" y2="' + (mp1[1] - 1.4).toFixed(1) + '" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>';
    [mp0, mp1].forEach(function (vp) {
      s += '<rect x="' + (vp[0] - 5.5).toFixed(1) + '" y="' + (vp[1] - 5.5).toFixed(1) + '" width="11" height="11" rx="1" fill="#14161A" stroke="#475161" stroke-width="1"/>';
      s += '<rect x="' + (vp[0] - 2).toFixed(1) + '" y="' + (vp[1] - 2).toFixed(1) + '" width="4" height="4" fill="' + YELLOW + '"/>';
    });
    var ml = iso(10, 7.65, mz + 0.9);
    s += '<rect x="' + (ml[0] - 60).toFixed(1) + '" y="' + (ml[1] - 10).toFixed(1) + '" width="120" height="18" rx="2" fill="#FFFFFF" stroke="rgba(20,24,31,0.18)" stroke-width="1" filter="url(#hb-ts)"/>';
    s += '<text x="' + ml[0].toFixed(1) + '" y="' + (ml[1] + 2).toFixed(1) + '" text-anchor="middle" font-family="' + MONO + '" font-size="8.8" font-weight="700" fill="#14161A">M1 · W (4,7)→(16,7)</text>';

    s += '<g font-family="' + MONO + '" font-size="8.8" font-weight="600" fill="#64748B">';
    s += '<text x="16" y="22">L02 · M1 METAL LAYER</text>';
    s += '<text x="16" y="374">L01 · STANDARD CELLS</text>';
    s += '<text x="584" y="22" text-anchor="end" fill="#14161A">BBOX W = ' + bboxW + (compact ? " (−30%)" : "") + '</text>';
    s += '</g>';

    svg.innerHTML = s;
    var T = UI[lang];
    if ($("hub-bp-status")) {
      $("hub-bp-status").textContent = compact ? T.statusCompact : T.statusInit;
      $("hub-bp-status").classList.toggle("is-compact", compact);
    }
    if ($("hub-bp-coords")) {
      $("hub-bp-coords").textContent = compact
        ? "A [0,2→4,5] · B [5,2→9,5] · C [10,1→14,6]"
        : "A [0,2→4,5] · B [8,2→12,5] · C [16,1→20,6]";
    }
    var btn = $("hub-compact-btn");
    if (btn) {
      btn.classList.toggle("is-on", compact);
      var sp = btn.querySelector("span");
      if (sp) sp.textContent = compact ? T.previewOff : T.previewOn;
    }
  }

  var data = null;

  function render() {
    var T = UI[lang];
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    document.querySelectorAll(".ctc-lang button").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-lang") === lang);
    });
    if ($("hub-syllabus-link")) $("hub-syllabus-link").textContent = T.syllabusLink;
    if ($("hub-spec-lessons-lbl")) $("hub-spec-lessons-lbl").textContent = T.lessonsLbl;
    if ($("hub-spec-lang-lbl")) $("hub-spec-lang-lbl").textContent = T.langLbl;
    renderHeroDie();
    if (!data) return;

    var tp = data.topic || {};
    var lessons = data.lessons || [];
    var name = pick(tp.name);
    document.title = name || "Course";
    if ($("hub-badge")) $("hub-badge").textContent = String(tp.badge || (name || "C")).slice(0, 2).toUpperCase();
    if ($("hub-brand")) $("hub-brand").textContent = name;
    if ($("hub-eyebrow")) $("hub-eyebrow").textContent = pick(tp.eyebrow);
    if ($("hub-title")) $("hub-title").textContent = name;
    if ($("hub-lead")) $("hub-lead").textContent = pick(tp.lead);
    var coreLessons = lessons.filter(function (x) { return x.num !== "00"; });
    if ($("hub-spec-lessons")) $("hub-spec-lessons").textContent = String(coreLessons.length).padStart(2, "0");

    var origin = $("hub-origin");
    if (origin) {
      if (tp.originUrl) {
        origin.href = tp.originUrl;
        origin.textContent = pick(tp.originLabel) || "Source ↗";
        origin.hidden = false;
      } else origin.hidden = true;
    }

    var startBtn = $("hub-start");
    if (startBtn && lessons.length) {
      var introItem = lessons.find(function (x) { return x.num === "00"; }) || lessons[0];
      startBtn.href = "lesson.html?id=" + encodeURIComponent(introItem.id) + "&lang=" + lang;
      startBtn.textContent = T.start;
    }
    var start01Btn = $("hub-start-01");
    if (start01Btn) {
      var firstCore = coreLessons[0] || lessons[0];
      if (firstCore) start01Btn.href = "lesson.html?id=" + encodeURIComponent(firstCore.id) + "&lang=" + lang;
      start01Btn.textContent = T.start01;
    }

    var byId = {};
    lessons.forEach(function (it) { byId[it.id] = it; });
    var phases = Array.isArray(tp.phases) && tp.phases.length
      ? tp.phases
      : [{ num: "", title: { zh: "全部课程", en: "All Lessons" }, note: { zh: "", en: "" }, ids: lessons.map(function (x) { return x.id; }) }];

    var syllabusEl = $("hub-syllabus");
    if (syllabusEl) {
      syllabusEl.innerHTML = phases.map(function (ph) {
        var rows = (ph.ids || []).map(function (id) { return byId[id]; }).filter(Boolean);
        return (
          '<section class="ctc-phase">' +
            '<div class="ctc-phase-head">' +
              (ph.num ? '<span class="ctc-phase-num">' + esc(ph.num) + "</span>" : "") +
              "<h2>" + esc(pick(ph.title)) + "</h2>" +
              (pick(ph.note) ? "<p>" + esc(pick(ph.note)) + "</p>" : "") +
            "</div>" +
            '<div class="ctc-lesson-list">' +
              rows.map(function (item) {
                return (
                  '<a class="ctc-lesson-row" href="lesson.html?id=' + encodeURIComponent(item.id) + "&lang=" + lang + '">' +
                    '<span class="ctc-row-num">' + esc(item.num) + "</span>" +
                    '<div class="ctc-row-body">' +
                      "<h3>" + esc(pick(item.title)) + "</h3>" +
                      "<p>" + esc(pick(item.summary)) + "</p>" +
                    "</div>" +
                    '<span class="ctc-row-meta">' +
                      '<time>' + esc(pick(item.duration)) + "</time>" +
                      '<span class="ctc-row-arrow" aria-hidden="true">→</span>' +
                    "</span>" +
                  "</a>"
                );
              }).join("") +
            "</div>" +
          "</section>"
        );
      }).join("");
    }

    var ab = tp.about || {};
    var footEl = $("hub-foot");
    if (footEl) {
      footEl.innerHTML =
        '<div class="ctc-colophon-label">' + esc(T.colophonTitle) + "</div>" +
        '<div class="ctc-colophon-copy">' +
          (ab.credits ? "<p>" + esc(pick(ab.credits)) + "</p>" : "") +
          '<p class="ctc-colophon-note">' + esc(T.foot) + "</p>" +
        "</div>";
    }
  }

  document.querySelectorAll(".ctc-lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      var next = b.getAttribute("data-lang");
      if (next !== "zh" && next !== "en") return;
      lang = next;
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
      render();
    });
  });

  if ($("hub-compact-btn")) {
    $("hub-compact-btn").addEventListener("click", function () {
      compact = !compact;
      renderHeroDie();
    });
  }

  fetch("data/manifest.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (json) { data = json; render(); })
    .catch(function () {
      if ($("hub-syllabus")) $("hub-syllabus").innerHTML = '<p class="ctc-error">' + esc(UI[lang].loadErr) + "</p>";
    });
})();
