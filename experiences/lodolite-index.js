export function createExperience(ctx, siteConfig) {
  const { escapeHtml, chip, IS_INDEX_EMBED, EMBED_AUTOSTART } = ctx;
  const embedded = Boolean(IS_INDEX_EMBED);
  const autostart = Boolean(EMBED_AUTOSTART);
  const INTRO_KEY = "idx-lodolite-index-intro-v1";
  const STUDIO_URL = "https://lodolite.studio/";
  let embedAutostartTimer = 0;
  let embedAutostarted = false;

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `lodolite-index:${panel}`,
    experienceId: "lodolite-index",
    panel,
  });
  const homeView = viewForPanel("home");
  const introView = viewForPanel("intro");

  const readSeen = () => {
    try {
      return window.localStorage.getItem(INTRO_KEY) === "1";
    } catch (error) {
      return false;
    }
  };
  const markSeen = () => {
    try {
      window.localStorage.setItem(INTRO_KEY, "1");
    } catch (error) {}
  };
  const clearSeen = () => {
    try {
      window.localStorage.removeItem(INTRO_KEY);
    } catch (error) {}
  };
  const reduceMotion = () =>
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  const families = () =>
    Array.from(document.querySelectorAll(".family"))
      .map((section) => {
        const id = section.id;
        const label =
          section.querySelector("h2")?.textContent.trim() || "";
        return id && label ? { id, label } : null;
      })
      .filter(Boolean);

  const familyChips = () =>
    families()
      .map(
        ({ id, label }) =>
          `<button type="button" class="chip experience-action" data-experience-action="family:${escapeHtml(id)}">${escapeHtml(label)}</button>`,
      )
      .join("");

  let currentPanel = "home";

  const leaveIntro = () => {
    if (currentPanel === "intro") {
      ctx.navigate(homeView, { replace: true });
    }
    ctx.hideAssistant();
  };

  const introPanel = () => `
    <div class="prompt">Lodolite crate index</div>
    <p class="experience-copy">This is the Lodolite crate index: deterministic Rust crates, grouped by family. Filter by name, copy a <code>cargo add</code> command, or jump to a family.</p>
    <p class="experience-copy">The story behind the family is at <strong>Lodolite Studio</strong>.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="focus-filter">Browse crates</button>
      <button type="button" class="chip experience-action" data-experience-action="studio">Lodolite Studio ↗</button>
      <button type="button" class="chip experience-action" data-experience-action="network">Other projects</button>
    </div>
  `;

  const guestHomePanel = () => `
    <div class="prompt">Lodolite crate index</div>
    <p class="experience-copy">The crate index: deterministic, mostly <code>no_std</code> Rust crates, grouped by family. Pick a family or let me focus the filter.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="focus-filter">Browse crates</button>
      ${familyChips()}
    </div>
  `;

  const homePanel = () => {
    if (embedded) {
      return guestHomePanel();
    }
    return `
    <div class="prompt">Lodolite index</div>
    <p class="experience-copy">What are you looking for?</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="focus-filter">Filter crates</button>
      ${familyChips()}
    </div>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="studio">Lodolite Studio ↗</button>
      <button type="button" class="chip experience-action" data-experience-action="network">Other projects</button>
      <button type="button" class="chip experience-action" data-experience-action="replay">Replay intro</button>
    </div>
  `;
  };

  const render = (panel) => {
    const effectivePanel = embedded && panel === "intro" ? "home" : panel;
    currentPanel = effectivePanel;
    if (effectivePanel === "intro") {
      return { html: introPanel(), accessory: "web-apps", avatar: "web-apps" };
    }
    if (effectivePanel === "home") {
      return { html: homePanel(), accessory: "web-apps", avatar: "web-apps" };
    }
    return null;
  };

  const focusFilter = () => {
    const input = document.querySelector("#crate-filter");
    if (!input) {
      return;
    }
    leaveIntro();
    try {
      input.scrollIntoView({
        block: "center",
        behavior: reduceMotion() ? "auto" : "smooth",
      });
    } catch (error) {
      input.scrollIntoView();
    }
    window.setTimeout(
      () => {
        try {
          input.focus({ preventScroll: true });
        } catch (error) {
          input.focus();
        }
      },
      reduceMotion() ? 0 : 180,
    );
  };

  const goToFamily = (id) => {
    const section = document.getElementById(id);
    if (!section) {
      return;
    }
    ctx.hideAssistant();
    try {
      section.scrollIntoView({
        block: "start",
        behavior: reduceMotion() ? "auto" : "smooth",
      });
    } catch (error) {
      section.scrollIntoView();
    }
  };

  const onAction = (action) => {
    if (embedded) {
      embedAutostarted = true;
      if (embedAutostartTimer) {
        window.clearTimeout(embedAutostartTimer);
        embedAutostartTimer = 0;
      }
    }
    if (action === "home") {
      ctx.navigate(homeView, { reset: true });
      return;
    }
    if (action === "intro") {
      if (embedded) {
        ctx.navigate(homeView, { reset: true });
        return;
      }
      ctx.navigate(introView, { reset: true });
      return;
    }
    if (action === "replay") {
      if (embedded) {
        return;
      }
      clearSeen();
      ctx.navigate(introView, { reset: true });
      markSeen();
      return;
    }
    if (action === "focus-filter") {
      focusFilter();
      return;
    }
    if (action === "studio") {
      if (embedded) {
        return;
      }
      leaveIntro();
      window.open(STUDIO_URL, "_blank", "noopener");
      return;
    }
    if (action === "network") {
      if (embedded) {
        return;
      }
      currentPanel = "network";
      ctx.openNetwork();
      return;
    }
    if (action === "dismiss") {
      leaveIntro();
      return;
    }
    if (action.startsWith("family:")) {
      let id = action.slice(7);
      try {
        id = decodeURIComponent(id);
      } catch (error) {}
      goToFamily(id);
    }
  };

  let introTimer = 0;
  const cancelIntro = () => {
    if (introTimer) {
      window.clearTimeout(introTimer);
      introTimer = 0;
    }
    window.removeEventListener("scroll", cancelIntro, true);
    window.removeEventListener("pointerdown", cancelIntro, true);
    window.removeEventListener("keydown", cancelIntro, true);
  };

  const scheduleIntro = () => {
    if (embedded || readSeen() || ctx.isDismissed()) {
      return;
    }
    let fromStudio = false;
    try {
      fromStudio = /(^|\.)lodolite\.studio$/i.test(
        new URL(document.referrer).hostname,
      );
    } catch (error) {}
    if (fromStudio) {
      return;
    }
    window.addEventListener("scroll", cancelIntro, {
      capture: true,
      passive: true,
      once: true,
    });
    window.addEventListener("pointerdown", cancelIntro, {
      capture: true,
      once: true,
    });
    window.addEventListener("keydown", cancelIntro, {
      capture: true,
      once: true,
    });
    introTimer = window.setTimeout(() => {
      cancelIntro();
      if (ctx.isDismissed() || readSeen()) {
        return;
      }
      ctx.navigate(introView, { reset: true });
      markSeen();
      ctx.blink();
    }, 1100);
  };

  return {
    id: "lodolite-index",
    defaultAvatar: "web-apps",
    homeLabel: "Crate index",
    openOnClick: true,
    hideHome(view) {
      return view.panel === "intro";
    },
    open() {
      if (embedded) {
        embedAutostarted = true;
        if (embedAutostartTimer) {
          window.clearTimeout(embedAutostartTimer);
          embedAutostartTimer = 0;
        }
        ctx.navigate(homeView, { reset: true });
        return;
      }
      const first = !readSeen();
      ctx.navigate(first ? introView : homeView, { reset: true });
      if (first) {
        markSeen();
      }
    },
    render,
    onAction,
    mount() {
      ctx.blink();
      const mascot = document
        .querySelector("#idx-agent")
        ?.shadowRoot?.querySelector(".mascot");
      if (mascot) {
        mascot.addEventListener(
          "click",
          () => {
            if (currentPanel === "intro") {
              ctx.navigate(homeView, { replace: true });
            }
          },
          true,
        );
      }
      if (embedded) {
        if (autostart && !embedAutostarted && !embedAutostartTimer) {
          embedAutostartTimer = window.setTimeout(() => {
            embedAutostartTimer = 0;
            if (embedAutostarted || ctx.isDismissed()) {
              return;
            }
            embedAutostarted = true;
            ctx.navigate(homeView, { reset: true });
            ctx.blink();
          }, 450);
        }
        return;
      }
      scheduleIntro();
    },
  };
}

