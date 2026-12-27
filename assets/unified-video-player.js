/* Generic, zero-hardcode unified HTML5 video player enhancer.
 * Enhances any <video data-uvp="true"> (or matched via window.UVP_SELECTORS)
 * into a consistent theme-token-driven control bar without breaking existing listeners. */
(function () {
  "use strict";

  function fmt(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function isEn() {
    const htmlLang = (document.documentElement.lang || "").toLowerCase();
    try {
      const saved = localStorage.getItem("lc-lang");
      if (saved === "en" || saved === "zh") return saved === "en";
    } catch (e) {}
    return htmlLang.startsWith("en");
  }

  function enhance(video) {
    if (!video || video.dataset.uvpReady === "1") return;
    if (video.closest(".uvp-shell")) return;
    video.dataset.uvpReady = "1";
    video.removeAttribute("controls");

    const en = isEn();
    const shell = document.createElement("div");
    shell.className = "uvp-shell";
    const stage = document.createElement("div");
    stage.className = "uvp-stage";

    const bar = document.createElement("div");
    bar.className = "uvp-bar";
    bar.innerHTML = `
      <div class="uvp-seek-row">
        <input class="uvp-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="${en ? "Seek" : "进度"}">
        <span class="uvp-clock">0:00 / 0:00</span>
      </div>
      <div class="uvp-ctrl-row">
        <button type="button" class="uvp-btn uvp-btn-play">${en ? "Play" : "播放"}</button>
        <select class="uvp-speed" aria-label="${en ? "Playback speed" : "播放速度"}">
          <option value="0.75">0.75×</option>
          <option value="1" selected>1×</option>
          <option value="1.25">1.25×</option>
          <option value="1.5">1.5×</option>
          <option value="2">2×</option>
        </select>
        <span class="uvp-spacer"></span>
        <button type="button" class="uvp-btn uvp-btn-mute">${en ? "Mute" : "静音"}</button>
        <button type="button" class="uvp-btn uvp-btn-fs">${en ? "Fullscreen" : "全屏"}</button>
      </div>`;

    const parent = video.parentNode;
    parent.insertBefore(shell, video);
    stage.appendChild(video);
    shell.appendChild(stage);
    shell.appendChild(bar);

    const playBtn = bar.querySelector(".uvp-btn-play");
    const seek = bar.querySelector(".uvp-seek");
    const clock = bar.querySelector(".uvp-clock");
    const speed = bar.querySelector(".uvp-speed");
    const muteBtn = bar.querySelector(".uvp-btn-mute");
    const fsBtn = bar.querySelector(".uvp-btn-fs");

    let scrubbing = false;

    function syncPlay() {
      const lbl = isEn();
      playBtn.textContent = video.paused ? (lbl ? "Play" : "播放") : (lbl ? "Pause" : "暂停");
      muteBtn.textContent = video.muted ? (lbl ? "Unmute" : "取消静音") : (lbl ? "Mute" : "静音");
    }
    function syncTime() {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      if (!scrubbing) {
        seek.max = String(dur || 100);
        seek.value = String(video.currentTime || 0);
      }
      clock.textContent = `${fmt(video.currentTime)} / ${fmt(dur)}`;
    }
    function togglePlay() {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    }

    stage.addEventListener("click", (e) => {
      if (e.target === stage || e.target === video) togglePlay();
    });
    playBtn.addEventListener("click", togglePlay);
    speed.addEventListener("change", () => { video.playbackRate = Number(speed.value) || 1; });
    muteBtn.addEventListener("click", () => { video.muted = !video.muted; syncPlay(); });
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
      else shell.requestFullscreen?.().catch(() => {});
    });

    seek.addEventListener("input", () => {
      scrubbing = true;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Number(seek.value);
      }
      syncTime();
    });
    seek.addEventListener("change", () => { scrubbing = false; syncTime(); });

    ["play", "pause", "volumechange", "ended"].forEach((ev) => video.addEventListener(ev, syncPlay));
    ["loadedmetadata", "durationchange", "timeupdate", "seeked"].forEach((ev) => video.addEventListener(ev, syncTime));
    syncPlay();
    syncTime();
  }

  function scan() {
    const selectors = Array.isArray(window.UVP_SELECTORS) ? window.UVP_SELECTORS : ['video[data-uvp="true"]'];
    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach(enhance);
    }
  }

  window.UVP = { enhance, scan };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scan);
  } else {
    scan();
  }
})();
