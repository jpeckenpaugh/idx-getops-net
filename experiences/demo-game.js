const EVENT_FILTERS = {
  "lose-only-lives-exhausted": (detail) =>
    detail.type !== "lose" || detail.reason === "lives-exhausted",
};

export function createExperience(ctx, siteConfig) {
  const config = siteConfig.config;
  const { escapeHtml } = ctx;

  const homeView = {
    type: "experience",
    key: `${config.id}:home`,
    experienceId: config.id,
    panel: "home",
  };
  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${config.id}:${panel}`,
    experienceId: config.id,
    panel,
  });

  let driving = false;
  let armedAt = 0;
  let eventHandler = null;

  const control = () => {
    if (typeof config.getControl === "function") {
      return config.getControl();
    }
    const game = window[config.api];
    return game && game.control ? game.control : null;
  };
  const startMethod = config.startMethod || "startDemo";
  const stopMethod = config.stopMethod || "stopDemo";
  const demoLabel = config.demoLabel || "Take the wheel";
  const welcomeDelay = config.welcomeDelay || 2600;
  const embedded = Boolean(ctx.IS_INDEX_EMBED);
  const eventFilter =
    typeof config.eventFilter === "function"
      ? config.eventFilter
      : config.eventFilterMode
        ? EVENT_FILTERS[config.eventFilterMode]
        : null;

  const stopDemo = (message = "") => {
    if (!driving && !message) {
      return;
    }
    driving = false;
    ctx.setDriving(false);
    const game = control();
    if (game && typeof game[stopMethod] === "function") {
      try {
        game[stopMethod]();
      } catch (error) {}
    }
    if (message) {
      ctx.showGameNote(message, "", null, 3000);
    } else {
      ctx.hideGameNote();
    }
  };

  const startDemo = () => {
    const game = control();
    if (!game || typeof game[startMethod] !== "function") {
      ctx.showGameNote(
        "I can't reach that game's demo yet. Try again in a moment.",
        "",
        null,
        4000,
      );
      return;
    }
    if (driving) {
      stopDemo();
    }
    driving = true;
    armedAt = performance.now() + 550;
    ctx.hideAssistant();
    ctx.setDriving(true);
    try {
      const started = game[startMethod]();
      if (started && typeof started.catch === "function") {
        started.catch(() => {
          driving = false;
          ctx.setDriving(false);
          ctx.showGameNote(
            "That demo could not start. The game is still yours to play.",
            "",
            null,
            4000,
          );
        });
      }
    } catch (error) {
      driving = false;
      ctx.setDriving(false);
      ctx.showGameNote(
        "That demo could not start. The game is still yours to play.",
        "",
        null,
        4000,
      );
      return;
    }
    ctx.showGameNote(
      config.playingNote ||
        "INDEX is playing — press any key or click to take over.",
      "Stop",
      () => stopDemo("Your turn."),
      120000,
    );
  };

  const onInput = (event) => {
    if (!driving || performance.now() < armedAt) {
      return;
    }
    if (!event.isTrusted) {
      return;
    }
    if (
      event.type === "pointerdown" &&
      event.target &&
      event.target.id === "idx-agent"
    ) {
      return;
    }
    stopDemo("Your turn.");
  };

  const onGameEvent = (event) => {
    const detail = event.detail;
    if (!detail || (detail.v != null && detail.v !== 1)) {
      return;
    }
    if (eventFilter && !eventFilter(detail)) {
      return;
    }
    const type = String(detail.type || "");
    const won =
      detail.won === true ||
      detail.result === "win" ||
      detail.result === "won";
    if (type === "turn") {
      if (detail.label === "tour-complete" || detail.label === "tour-blocked") {
        stopDemo("");
        ctx.showGameNote(
          detail.label === "tour-blocked"
            ? "I couldn't find a partner for that tour just now."
            : "Tour complete. The game is yours.",
          "",
          null,
          5000,
        );
        return;
      }
      if (won) {
        ctx.haptic("turnWin");
      }
      return;
    }
    if (type === "win" || type === "complete" || (type === "gameover" && won)) {
      ctx.haptic("gameWin");
      if (config.outcomeMode === "tour") {
        return;
      }
      stopDemo("");
      ctx.showGameNote(
        detail.label || "I won!",
        "Again",
        startDemo,
        20000,
      );
      return;
    }
    if (type === "lose" || (type === "gameover" && !won)) {
      ctx.haptic("gameLose");
      if (config.outcomeMode === "tour") {
        return;
      }
      stopDemo("");
      ctx.showGameNote(
        detail.label || "Game over.",
        "Again",
        startDemo,
        20000,
      );
      return;
    }
    if (type === "score" && detail.big) {
      ctx.haptic("bigScore");
    }
  };

  const backButton = `<button type="button" class="back" data-action="back">← Back</button>`;

  const guestPanel = () => `
    <div class="prompt">${escapeHtml(config.title)}</div>
    <p class="experience-copy">I'm INDEX. Want a quick demo? I can take the wheel for ${escapeHtml(config.title)}, or explain how it works first.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="demo">${escapeHtml(demoLabel)}</button>
      <button type="button" class="chip experience-action" data-experience-action="panel:rules">Explain the game</button>
      <button type="button" class="chip experience-action" data-experience-action="dismiss">Not now</button>
    </div>
  `;

  const homePanel = () => {
    if (embedded) {
      return guestPanel();
    }
    return `
      <div class="prompt">${escapeHtml(config.title)}</div>
      <p class="experience-copy">${config.blurb}</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="demo">${escapeHtml(demoLabel)}</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:rules">Controls</button>
        ${config.story ? `<button type="button" class="chip experience-action" data-experience-action="panel:story">How this was made</button>` : ""}
        <button type="button" class="chip experience-action" data-experience-action="network">Other games</button>
      </div>
    `;
  };

  const rulesPanel = () => `
    ${backButton}
    <div class="prompt">Controls</div>
    <p class="experience-copy">${config.controls}</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="demo">${escapeHtml(demoLabel)}</button>
      <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
    </div>
  `;

  const storyPanel = () => `
    ${backButton}
    <div class="prompt">How this was made</div>
    ${(config.story || [])
      .map((line) => `<p class="experience-copy">${line}</p>`)
      .join("")}
    ${
      config.links
        ? `<p class="experience-copy">${config.links
            .map(
              (link) =>
                `<a class="detail-link" href="${escapeHtml(link.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`,
            )
            .join("<br>")}</p>`
        : ""
    }
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="demo">${escapeHtml(demoLabel)}</button>
      <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
    </div>
  `;

  const panels = {
    home: homePanel,
    rules: rulesPanel,
    story: storyPanel,
  };

  const render = (panel) => {
    const build = panels[panel];
    if (!build) {
      return null;
    }
    return {
      html: build(),
      accessory: config.avatar || "game",
      avatar: config.avatar || "game",
    };
  };

  const onAction = (action) => {
    if (action === "home") {
      ctx.navigate(homeView, { reset: true });
      return;
    }
    if (action === "demo") {
      startDemo();
      return;
    }
    if (action === "network") {
      if (!embedded) {
        ctx.openNetwork();
      }
      return;
    }
    if (action === "dismiss") {
      ctx.hideAssistant();
      return;
    }
    if (action.startsWith("panel:")) {
      const panel = action.slice(6);
      if (panels[panel]) {
        ctx.navigate(viewForPanel(panel));
      }
    }
  };

  const mount = () => {
    ctx.blink();
    eventHandler = onGameEvent;
    window.addEventListener(config.eventName || `${config.id}:event`, eventHandler);
    window.addEventListener("keydown", onInput, true);
    window.addEventListener("pointerdown", onInput, true);
    if (embedded) {
      window.setTimeout(
        () => {
          if (ctx.isDismissed()) {
            return;
          }
          ctx.hideGameNote();
          ctx.navigate(homeView, { reset: true });
        },
        ctx.EMBED_AUTOSTART ? 450 : 1200,
      );
      return;
    }
    window.setTimeout(() => {
      if (ctx.isDismissed()) {
        return;
      }
      ctx.showGameNote(
        config.welcome ||
          `I'm INDEX. I can play ${config.title}. Want me to take the wheel?`,
        demoLabel,
        startDemo,
        15000,
      );
    }, welcomeDelay);
  };

  return {
    id: config.id,
    defaultAvatar: config.avatar || "game",
    homeLabel: "Play with INDEX",
    openOnClick: true,
    open() {
      ctx.navigate(homeView, { reset: true });
    },
    render,
    onAction,
    mount,
  };
}
