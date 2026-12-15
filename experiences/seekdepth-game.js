const GAME_QUIPS = {
  big: [
    "Boomm shaka laka!",
    "That's a demolition derby!",
    "Look at that cascade!",
    "You just cleaned house.",
    "Absolute wrecking ball.",
    "That ray went to work.",
    "Chef's kiss.",
    "The cube never stood a chance.",
    "Big money, big blocks.",
    "That's how you crack a cube.",
  ],
  normal: [
    "That's the way you do it.",
    "Nice move.",
    "Clean line.",
    "Good read.",
    "Smooth.",
    "That opens things up.",
    "Solid pick.",
    "Right down the lane.",
    "Efficient.",
    "I saw that one coming.",
  ],
  small: [
    "Hmmm, I guess that's one way to do it.",
    "A move is a move.",
    "Bold strategy.",
    "Small steps.",
    "We'll take it.",
    "That counted. Technically.",
    "Not the line I would have picked.",
    "Saving the big ones for later?",
    "Tiny but mighty.",
    "Progress is progress.",
  ],
};
const GAME_IDLE_PROMPTS = [
  "Want me to take over for a minute?",
  "You still there? How about I drive...",
  "I can play while you grab a coffee.",
  "Need a hand with that cube?",
  "Say the word and I'll take the wheel.",
  "Stuck? I can drive for a bit.",
  "Want to see how I'd play this?",
  "I'm warmed up if you want a substitute.",
  "Take your time — or let me take over.",
  "Want me to play the next stretch?",
];

export function createExperience(ctx, siteConfig) {
  const { chip, IS_INDEX_EMBED, EMBED_AUTOSTART } = ctx;
  const embedded = IS_INDEX_EMBED;
  const autostart = EMBED_AUTOSTART;
  let embedAutostartTimer = 0;
  let idlePromptTimer = 0;
  let activeTurnData = null;
  let autoplayActive = false;

  const vibrate = (pattern) => {
    try {
      if (
        navigator.userActivation &&
        !navigator.userActivation.hasBeenActive
      ) {
        return;
      }
      if (navigator && typeof navigator.vibrate === "function") {
        navigator.vibrate(pattern);
      }
    } catch (error) {}
  };

  const phraseBags = new Map();
  const phraseLast = new Map();
  const nextPhrase = (bucket, phrases) => {
    let bag = phraseBags.get(bucket);
    if (!bag || bag.length === 0) {
      bag = phrases.slice();
      for (let index = bag.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        [bag[index], bag[swap]] = [bag[swap], bag[index]];
      }
      const last = phraseLast.get(bucket);
      if (last && bag.length > 1 && bag[bag.length - 1] === last) {
        [bag[0], bag[bag.length - 1]] = [
          bag[bag.length - 1],
          bag[0],
        ];
      }
      phraseBags.set(bucket, bag);
    }
    const phrase = bag.pop();
    phraseLast.set(bucket, phrase);
    return phrase;
  };
  const gameControl = () =>
    window.seekdepth && window.seekdepth.control
      ? window.seekdepth.control
      : null;
  const gameActions = () =>
    window.seekdepth && window.seekdepth.actions
      ? window.seekdepth.actions
      : null;
  const clearIdlePrompt = () => {
    if (idlePromptTimer) {
      window.clearTimeout(idlePromptTimer);
      idlePromptTimer = 0;
    }
  };
  const startAutoplay = () => {
    const control = gameControl();
    if (!control || typeof control.startAutoplay !== "function") {
      return;
    }
    control.startAutoplay(60);
  };
  const scheduleIdlePrompt = (data) => {
    clearIdlePrompt();
    if (autoplayActive || !data) {
      return;
    }
    if (data.mode !== "1p" || data.player !== 0) {
      return;
    }
    idlePromptTimer = window.setTimeout(() => {
      idlePromptTimer = 0;
      if (autoplayActive) {
        return;
      }
      const prompt = nextPhrase("idle", GAME_IDLE_PROMPTS);
      ctx.showGameNote(
        prompt,
        "Let INDEX drive",
        startAutoplay,
        15000,
      );
    }, 10000);
  };
  const gameQuip = (cleared) => {
    if (cleared >= 4) {
      return nextPhrase("big", GAME_QUIPS.big);
    }
    if (cleared >= 2) {
      return nextPhrase("normal", GAME_QUIPS.normal);
    }
    return nextPhrase("small", GAME_QUIPS.small);
  };
  const resetIdleFromUser = () => {
    if (activeTurnData) {
      scheduleIdlePrompt(activeTurnData);
    }
  };

  const homeView = {
    type: "experience",
    key: "seekdepth:home",
    experienceId: "seekdepth-game",
    panel: "home",
  };
  const panelView = (panel, key) => ({
    type: "experience",
    key: `seekdepth:${key}`,
    experienceId: "seekdepth-game",
    panel,
  });
  const embedView = {
    type: "experience",
    key: "seekdepth:embed",
    experienceId: "seekdepth-game",
    panel: "home",
  };

  const clearEmbedAutostart = () => {
    if (embedAutostartTimer) {
      window.clearTimeout(embedAutostartTimer);
      embedAutostartTimer = 0;
    }
  };

  const startEmbeddedGame = () => {
    clearEmbedAutostart();
    ctx.hideAssistant();
    const actions = gameActions();
    if (actions && typeof actions.takeWheel === "function") {
      actions.takeWheel(60);
    } else {
      ctx.showGameNote("The game controls are not ready yet.", "", null, 3500);
    }
  };

  const dismissEmbedded = () => {
    clearEmbedAutostart();
    ctx.hideAssistant();
  };

  const embedPanel = () => `
    <div class="prompt">Oh hi there! I'm <strong>INDEX</strong> (oh wait, you already knew that). They say a picture is worth a thousand words… Wanna watch me play a round?</div>
    <p class="experience-copy">This is Seek-Depth: a 3D take on classic minesweeper. I can start a round, or explain the rules first.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="embed-start">Start a round</button>
      <button type="button" class="chip experience-action" data-experience-action="embed-rules">Explain the rules</button>
      <button type="button" class="chip experience-action" data-experience-action="embed-dismiss">Not now</button>
    </div>
  `;

  const render = (panel) => {
    if (embedded && (panel === "home" || panel === "embed")) {
      return {
        html: embedPanel(),
        accessory: null,
        avatar: "game",
      };
    }
    if (panel === "rules") {
      return {
        html: `
          <button type="button" class="back" data-action="back">← Back</button>
          <div class="prompt">How Seek-Depth works</div>
          <p class="experience-copy">Select a block, then click it again to clear the run behind it. Rotate the cube to expose longer runs. 2x and 4x blocks cascade across rows or columns, and the outer shell crumbles every couple of turns.</p>
          <div class="chips">
            <button type="button" class="chip experience-action" data-experience-action="rules-open">Open full rules</button>
            <button type="button" class="chip experience-action" data-experience-action="wheel">Take the wheel</button>
          </div>
        `,
        accessory: null,
        avatar: "game",
      };
    }
    if (panel === "code") {
      return {
        html: `
          <button type="button" class="back" data-action="back">← Back</button>
          <div class="prompt">Under the hood</div>
          <p class="experience-copy">Seek-Depth is a TypeScript and Three.js game built with Vite. The browser build ports the Python reference rules into a deterministic cube model, then layers on glass rendering, cascading multipliers, haptics, and an optional game-event stream. The GitHub repository is the primary source of truth.</p>
          <div class="detail-links">
            <a class="detail-link primary" href="https://github.com/jpeckenpaugh/seekdepth-game" target="_blank" rel="noopener noreferrer">View source on GitHub</a>
            <a class="detail-link" href="https://www.livive.net/p/seekdepth-game/" target="_blank" rel="noopener noreferrer">Livive project</a>
          </div>
        `,
        accessory: null,
        avatar: "game",
      };
    }
    return {
      html: `
        <div class="prompt">Oh, Seek-Depth</div>
        <p class="experience-copy">A 3D take on classic minesweeper: rotate the cube, clear runs of blocks, and out-score your rival before the board crumbles.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="rules">Explain the Rules</button>
          <button type="button" class="chip experience-action" data-experience-action="code">Tell Me About the Code</button>
          <button type="button" class="chip experience-action" data-experience-action="wheel">Take the Wheel</button>
          <button type="button" class="chip experience-action" data-experience-action="network">Other Projects</button>
        </div>
      `,
      accessory: null,
      avatar: "game",
    };
  };

  const onAction = (action) => {
    const actions = gameActions();
    if (action === "embed-start") {
      startEmbeddedGame();
      return;
    }
    if (action === "embed-rules") {
      clearEmbedAutostart();
      ctx.navigate(panelView("rules", "rules"));
      return;
    }
    if (action === "embed-dismiss") {
      dismissEmbedded();
      return;
    }
    if (action === "home") {
      ctx.navigate(embedded ? embedView : homeView, { reset: true });
      return;
    }
    if (action === "rules") {
      ctx.navigate(panelView("rules", "rules"));
      return;
    }
    if (action === "code") {
      ctx.navigate(panelView("code", "code"));
      return;
    }
    if (action === "rules-open") {
      if (actions && typeof actions.openRules === "function") {
        actions.openRules();
      }
      return;
    }
    if (action === "wheel") {
      if (actions && typeof actions.takeWheel === "function") {
        actions.takeWheel(60);
        ctx.hideAssistant();
      } else {
        ctx.showGameNote(
          "The game controls are not ready yet.",
          "",
          null,
          3500,
        );
      }
      return;
    }
    if (action === "network") {
      if (!embedded) {
        ctx.openNetwork();
      }
    }
  };

  const onEvent = (detail) => {
    const data = detail.data || {};
    if (detail.type === "turn.start") {
      clearIdlePrompt();
      activeTurnData =
        data.mode === "1p" && data.player === 0 ? data : null;
      if (activeTurnData) {
        scheduleIdlePrompt(activeTurnData);
      }
      return;
    }
    if (detail.type === "move.complete") {
      clearIdlePrompt();
      if (data.mode === "1p" && data.player === 0) {
        const cleared = Number(data.cleared) || 0;
        vibrate(cleared >= 4 ? [14, 24, 14] : 12);
        if (!autoplayActive) {
          ctx.showGameNote(gameQuip(cleared), "", null, 3500);
        }
      }
      return;
    }
    if (detail.type === "game.over") {
      clearIdlePrompt();
      activeTurnData = null;
      autoplayActive = false;
      ctx.setDriving(false);
      const scores = Array.isArray(data.scores) ? data.scores : [0, 0];
      const margin = Math.abs(
        Number(scores[0] || 0) - Number(scores[1] || 0),
      );
      let text = "Good game. Another round?";
      if (data.result === "win") {
        text = "Great game! Want another round?";
      } else if (data.result === "loss") {
        text =
          margin <= 3
            ? "Oh, so close. Wanna try again?"
            : "Tough board. Wanna try again?";
      } else if (data.result === "tie") {
        text = "A tie! Run it back?";
      }
      ctx.showGameNote(
        text,
        "Try again",
        () => {
          const again = document.querySelector("#again-btn");
          if (again instanceof HTMLElement) {
            again.click();
          }
        },
        12000,
      );
      vibrate([30, 50, 30, 50, 60]);
      ctx.blink();
      return;
    }
    if (detail.type === "autoplay.start") {
      autoplayActive = true;
      clearIdlePrompt();
      ctx.setDriving(true);
      ctx.showGameNote(
        "I'm driving for a minute. Tap anywhere to take back control.",
        "Take back",
        () => {
          const control = gameControl();
          if (control) {
            control.stopAutoplay("user");
          }
        },
        60000,
      );
      vibrate(20);
      return;
    }
    if (detail.type === "autoplay.stop") {
      autoplayActive = false;
      ctx.setDriving(false);
      if (data.reason !== "game-over") {
        ctx.showGameNote(
          data.reason === "timeout"
            ? "Time's up — back to you."
            : "Back to you.",
          "",
          null,
          3500,
        );
        vibrate(20);
      }
      return;
    }
    if (detail.type === "autoplay.input") {
      if (data.input === "press") {
        ctx.controllerPress();
      } else if (
        data.input === "rotate-left" ||
        data.input === "rotate-right" ||
        data.input === "rotate-up" ||
        data.input === "rotate-down"
      ) {
        ctx.controllerMove(String(data.input).replace("rotate-", ""));
      }
      return;
    }
    if (detail.type === "multiplier.trigger") {
      ctx.wink();
      vibrate([18, 30, 18]);
    } else if (detail.type === "board.crumble") {
      ctx.blink();
      vibrate([20, 40, 20]);
    }
  };

  return {
    id: "seekdepth-game",
    homeLabel: "Game intro",
    openOnClick: embedded,
    homeView,
    open() {
      ctx.hideGameNote();
      ctx.navigate(embedded ? embedView : homeView, { reset: true });
    },
    onWake() {
      if (autoplayActive) {
        const control = gameControl();
        if (control) {
          control.stopAutoplay("user");
        }
        autoplayActive = false;
      }
      ctx.setDriving(false);
      clearIdlePrompt();
    },
    render,
    onAction,
    onEvent,
    mount() {
      if (embedded) {
        embedAutostartTimer = window.setTimeout(() => {
          embedAutostartTimer = 0;
          if (ctx.isDismissed()) {
            return;
          }
          ctx.hideGameNote();
          ctx.navigate(embedView, { reset: true });
        }, autostart ? 450 : 1200);
      }
      window.addEventListener("seekdepth:event", (event) => {
        const detail = event.detail;
        if (!detail || detail.v !== 1) {
          return;
        }
        onEvent(detail);
      });
      document.addEventListener("pointerdown", resetIdleFromUser, true);
      document.addEventListener("keydown", resetIdleFromUser, true);
      ctx.blink();
    },
  };
}

