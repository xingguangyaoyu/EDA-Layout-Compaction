// Shared progressive-enhancement UI wiring for the unified Direction 1 v4 player transport bar.
// Wires #btn-media-cfg / #media-popover + fullscreen icon state without duplicating existing
// per-lesson .side-tab or #btn-focus click handlers.

export function wirePlayerChrome(getEngineApi, { wireTabs = false, wireFocus = false } = {}) {
  if (wireTabs) {
    document.querySelectorAll(".side-tab").forEach((tab) => {
      if (tab.dataset.chromeWired) return;
      tab.dataset.chromeWired = "1";
      tab.addEventListener("click", () => {
        document.querySelectorAll(".side-tab").forEach((t) => t.classList.toggle("active", t === tab));
        document.querySelectorAll(".side-pane").forEach((p) => p.classList.toggle("active", p.id === "pane-" + tab.dataset.side));
      });
    });
  }

  if (wireFocus) {
    const focusBtn = document.getElementById("btn-focus");
    if (focusBtn && !focusBtn.dataset.chromeWired) {
      focusBtn.dataset.chromeWired = "1";
      focusBtn.addEventListener("click", (e) => {
        const on = document.getElementById("lesson-player")?.classList.toggle("is-focus");
        e.currentTarget.classList.toggle("is-active", Boolean(on));
        setTimeout(() => getEngineApi()?.fitStage?.(), 20);
      });
    }
  }

  if (!document.documentElement.dataset.fsChromeWired) {
    document.documentElement.dataset.fsChromeWired = "1";
    document.addEventListener("fullscreenchange", () => {
      document.getElementById("fullscreen")?.classList.toggle("is-fs", Boolean(document.fullscreenElement));
    });
  }

  const cfgBtn = document.getElementById("btn-media-cfg");
  const cfgPop = document.getElementById("media-popover");
  if (cfgBtn && cfgPop && !cfgBtn.dataset.chromeWired) {
    cfgBtn.dataset.chromeWired = "1";
    const closePop = () => {
      cfgPop.hidden = true;
      cfgBtn.setAttribute("aria-expanded", "false");
    };
    cfgBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = cfgPop.hidden;
      cfgPop.hidden = !open;
      cfgBtn.setAttribute("aria-expanded", String(open));
    });
    cfgPop.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", closePop);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePop();
    });
  }
}
