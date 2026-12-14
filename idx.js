(() => {
  if (window.__IDX_AGENT__ || document.getElementById("idx-agent")) {
    return;
  }

  const NETWORK_HOSTS = new Set([
    "getops.net",
    "getops.org",
    "livibe.org",
    "livibe.studio",
    "livive.net",
    "www.livive.net",
    "cupcake.livive.net",
    "gemini-chess.livibe.studio",
    "lum.livive.net",
    "aom.livive.net",
    "lok.livive.net",
    "gp.livive.net",
    "gm.livive.net",
    "lk.livive.net",
    "lok-v2.livive.net",
    "lunar.livive.net",
    "pp.livive.net",
    "pri.livive.net",
    "rj.livive.net",
    "vt.livive.net",
    "wwyd.livive.net",
    "livive.org",
    "lodolite.net",
    "lodolite.studio",
    "seek-depth.net",
    "seekdepth.net",
    "sm3.seekdepth.net",
    "seekdepth.org",
  ]);
  const PAGE_PARAMS = new URLSearchParams(window.location.search);
  const IS_INDEX_EMBED =
    window.self !== window.top && Boolean(PAGE_PARAMS.get("index_embed"));
  const EMBED_AUTOSTART =
    IS_INDEX_EMBED && PAGE_PARAMS.get("autostart") === "1";
  const EMBED_PROJECTS = {
    "seekdepth-game": {
      title: "SeekDepth",
      url: "https://seek-depth.net/",
    },
    "cupcake-livive-net": {
      title: "2048 Cupcakes",
      url: "https://cupcake.livive.net/",
    },
    "gemini-chess": {
      title: "Gemini Chess",
      url: "https://gemini-chess.livibe.studio/",
    },
    "rl-livive-net": {
      title: "LunarLander Policy Lab",
      url: "https://lunar.livive.net/",
    },
    aom: {
      title: "Age of Mycology",
      url: "https://aom.livive.net/",
    },
    "pri-livive-net": {
      title: "Princess Play Time",
      url: "https://pri.livive.net/",
    },
    "wwyd-livive-net": {
      title: "What Would You Do?",
      url: "https://wwyd.livive.net/",
    },
    "pp-livive-net": {
      title: "Play Park",
      url: "https://pp.livive.net/",
    },
    "vt-livive-net": {
      title: "Vacuum Town",
      url: "https://vt.livive.net/",
    },
    "rj-livive-net": {
      title: "Rooftop Rush",
      url: "https://rj.livive.net/",
    },
    "game-pending": {
      title: "Game Pending",
      url: "https://gp.livive.net/",
    },
    lumentera: {
      title: "Lumentera",
      url: "https://lum.livive.net/",
    },
    "gm-livive-net": {
      title: "Gem Miner",
      url: "https://gm.livive.net/",
    },
  };
  const GAME_HAPTICS = {
    turnWin: [18, 30, 18],
    gameWin: [30, 40, 30, 40, 70],
    gameLose: [120],
    bigScore: [12, 24, 12],
  };

  const requestHaptic = (pattern) => {
    try {
      if (
        navigator.userActivation &&
        !navigator.userActivation.hasBeenActive
      ) {
        return;
      }
      const value =
        typeof pattern === "string" ? GAME_HAPTICS[pattern] : pattern;
      if (value && typeof navigator.vibrate === "function") {
        navigator.vibrate(value);
      }
    } catch (error) {}
  };

  const SESSION_KEY = "idx-agent-greeted-v1";
  const PITCH_KEY = "idx-pitch-seen-v1";
  const CATALOG_URL = "https://idx.getops.net/idx-assistant.json?v=5";
  const GLOSSARY_URL = "https://idx.getops.net/idx-glossary.json?v=2";
  const HINT_COLOR = "#b45309";
  const HINT_RING = "rgba(180, 83, 9, .32)";
  const HINT_BG = "rgba(180, 83, 9, .08)";
  const HINT_SHADOW = "0 0 0 3px rgba(180, 83, 9, .12)";
  const GREETING =
    "Hello! I'm INDEX. Welcome to the SeekDepth Network — five properties across enterprise, education, and studio domains.";
  const PITCH =
    'Most of the Network is still taking shape, but <span class="idx-hint">livive.net</span> is live now with lots of apps, games, and learning experiences.';
  const TOPIC_PROMPTS = [
    "So tell me — which topic piques your interest?",
    "What are we exploring today? Pick a drawer and I'll open it.",
    "Which corner of the catalogue should we wander into?",
    "Name a subject. I'll pull the file and we'll see what's inside.",
    "What's caught your eye? Every project here started with a question.",
    "Choose a topic — I'll bring the map, you bring the curiosity.",
  ];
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

  const ACCESSORIES = {
    games: `
      <g transform="translate(32 34) rotate(-10)">
        <rect x="0" y="0" width="16" height="9" rx="4" fill="#0a0b0e"></rect>
        <rect x="2.5" y="2.5" width="2.5" height="4" rx=".8" fill="#c6cfdb"></rect>
        <rect x="1.25" y="3.75" width="5" height="1.5" rx=".7" fill="#c6cfdb"></rect>
        <circle cx="12" cy="3.5" r="1.5" fill="#c6cfdb"></circle>
        <circle cx="14.5" cy="6" r="1.5" fill="#c6cfdb"></circle>
      </g>
    `,
    "ai-ml": `
      <g transform="translate(10 -5) scale(1.4)">
        <polygon points="12,0 24,5 12,10 0,5" fill="#0a0b0e"></polygon>
        <path d="M5 7 v4 c0 2 14 2 14 0 V7" fill="#0a0b0e" opacity=".85"></path>
        <line x1="23" y1="5" x2="23" y2="11" stroke="#0a0b0e" stroke-width="1.2"></line>
        <circle cx="23" cy="12" r="1.2" fill="#b45309"></circle>
      </g>
    `,
    "vision-kinematics": `
      <g transform="translate(12 22)">
        <rect x="0" y="0" width="28" height="8" rx="4" fill="none" stroke="#0a0b0e" stroke-width="1.8"></rect>
        <circle cx="8" cy="4" r="3" fill="rgba(37,99,235,.15)" stroke="#0a0b0e" stroke-width="1.2"></circle>
        <circle cx="20" cy="4" r="3" fill="rgba(37,99,235,.15)" stroke="#0a0b0e" stroke-width="1.2"></circle>
        <line x1="11" y1="4" x2="17" y2="4" stroke="#0a0b0e" stroke-width="1.2"></line>
      </g>
    `,
    "language-learning": `
      <g transform="translate(14 2)">
        <path d="M2 12 v-2 a10 10 0 0 1 20 0 v2" fill="none" stroke="#0a0b0e" stroke-width="2"></path>
        <rect x="0" y="10" width="5" height="9" rx="2" fill="#0a0b0e"></rect>
        <rect x="19" y="10" width="5" height="9" rx="2" fill="#0a0b0e"></rect>
      </g>
    `,
    "dev-tools": `
      <g transform="translate(31 34)">
        <rect x="0" y="0" width="17" height="12" rx="2" fill="#0a0b0e"></rect>
        <rect x="0" y="0" width="17" height="3" rx="2" fill="#374151"></rect>
        <path d="M4 7 l2 2 -2 2" fill="none" stroke="#c6cfdb" stroke-width="1.4"></path>
        <line x1="8" y1="11" x2="12" y2="11" stroke="#c6cfdb" stroke-width="1.4"></line>
      </g>
    `,
    education: `
      <g transform="translate(31 34)">
        <path d="M0 2 C4 0 7 0 9 2 V12 C7 10 4 10 0 12 Z" fill="#0a0b0e"></path>
        <path d="M18 2 C14 0 11 0 9 2 V12 C11 10 14 10 18 12 Z" fill="#0a0b0e"></path>
      </g>
    `,
    "web-apps": `
      <g transform="translate(32 33)">
        <rect x="0" y="0" width="16" height="12" rx="2" fill="#fff" stroke="#0a0b0e" stroke-width="1.4"></rect>
        <line x1="0" y1="4" x2="16" y2="4" stroke="#0a0b0e" stroke-width="1.2"></line>
        <circle cx="3" cy="2" r=".8" fill="#0a0b0e"></circle>
        <circle cx="6" cy="2" r=".8" fill="#0a0b0e"></circle>
      </g>
    `,
    infrastructure: `
      <g transform="translate(34 34)">
        <polygon points="8,0 15,4 15,12 8,16 1,12 1,4" fill="none" stroke="#0a0b0e" stroke-width="1.8"></polygon>
        <circle cx="8" cy="8" r="3" fill="none" stroke="#0a0b0e" stroke-width="1.5"></circle>
      </g>
    `,
  };

  const AVATAR_PALETTE = {
    game: {
      base: "#f2c531",
      edge: "#a16207",
      glow: "rgba(250, 204, 21, .46)",
    },
    games: {
      base: "#f3b64a",
      edge: "#b45309",
      glow: "rgba(245, 158, 11, .42)",
    },
    "ai-ml": {
      base: "#3ec6dc",
      edge: "#0e7490",
      glow: "rgba(6, 182, 212, .42)",
    },
    "vision-kinematics": {
      base: "#b272ef",
      edge: "#7e22ce",
      glow: "rgba(168, 85, 247, .42)",
    },
    "language-learning": {
      base: "#f26b81",
      edge: "#be123c",
      glow: "rgba(244, 63, 94, .42)",
    },
    "dev-tools": {
      base: "#3cc79d",
      edge: "#047857",
      glow: "rgba(16, 185, 129, .42)",
    },
    education: {
      base: "#ebc33e",
      edge: "#a16207",
      glow: "rgba(234, 179, 8, .42)",
    },
    "web-apps": {
      base: "#8087f3",
      edge: "#4338ca",
      glow: "rgba(99, 102, 241, .42)",
    },
    infrastructure: {
      base: "#49bde8",
      edge: "#0369a1",
      glow: "rgba(56, 189, 248, .42)",
    },
  };

  const AVATAR_NEUTRAL = {
    base: "#c6cfdb",
    edge: "#a4b1c3",
    glow: "rgba(15, 23, 42, .2)",
  };

  const canHover =
    !window.matchMedia ||
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const AVATAR_SAMPLE_COUNT = 96;

  const polygonPoints = (sides, radius, offset = -90) =>
    Array.from({ length: sides }, (_, index) => {
      const angle =
        ((offset + (index * 360) / sides) * Math.PI) / 180;
      return `${(26 + radius * Math.cos(angle)).toFixed(2)},${(
        26 +
        radius * Math.sin(angle)
      ).toFixed(2)}`;
    }).join(" ");

  const AVATAR_SHAPES = {
    triangle: {
      kind: "polygon",
      points: "26,3 48.5,45.5 3.5,45.5",
      framePoints: "26,12 42.5,40.5 9.5,40.5",
    },
    diamond: {
      kind: "polygon",
      points: "26,2.5 49.5,26 26,49.5 2.5,26",
      framePoints: "26,6.8 45.2,26 26,45.2 6.8,26",
    },
    polygon12: {
      kind: "polygon",
      points: polygonPoints(12, 23.5, -75),
      framePoints: polygonPoints(12, 19.5, -75),
    },
    circle: {
      kind: "circle",
      radius: 23.5,
      frameRadius: 19.5,
    },
  };

  const avatarShapeKeyForSource = (value) => {
    const source = String(value).toLowerCase();
    if (source.includes("lodolite")) {
      return "polygon12";
    }
    if (source.includes("seekdepth") || source.includes("seek-depth")) {
      return "circle";
    }
    if (source.includes("livive") || source.includes("livibe")) {
      return "diamond";
    }
    if (source.includes("getops")) {
      return "triangle";
    }
    return "";
  };

  const avatarShapeKey = () =>
    avatarShapeKeyForSource(
      `${location.hostname}${location.pathname}`,
    ) || "diamond";

  const avatarShapeKeyForLink = (value) => {
    try {
      const url = new URL(value, location.href);
      return avatarShapeKeyForSource(`${url.hostname}${url.pathname}`);
    } catch (error) {
      return "";
    }
  };

  const parsePointList = (value) =>
    value
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(",").map(Number));

  const sampleCircle = (radius) =>
    Array.from({ length: AVATAR_SAMPLE_COUNT }, (_, index) => {
      const angle =
        -Math.PI / 2 + (index * Math.PI * 2) / AVATAR_SAMPLE_COUNT;
      return [
        26 + radius * Math.cos(angle),
        26 + radius * Math.sin(angle),
      ];
    });

  const samplePolygon = (points) => {
    const center = 26;
    const samples = [];
    for (let index = 0; index < AVATAR_SAMPLE_COUNT; index += 1) {
      const angle =
        -Math.PI / 2 + (index * Math.PI * 2) / AVATAR_SAMPLE_COUNT;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let best = Infinity;
      for (let edge = 0; edge < points.length; edge += 1) {
        const [ax, ay] = points[edge];
        const [bx, by] = points[(edge + 1) % points.length];
        const ex = bx - ax;
        const ey = by - ay;
        const denominator = dx * ey - dy * ex;
        if (Math.abs(denominator) < 1e-9) {
          continue;
        }
        const acx = ax - center;
        const acy = ay - center;
        const t = (acx * ey - acy * ex) / denominator;
        const u = (acx * dy - acy * dx) / denominator;
        if (
          t >= -1e-6 &&
          u >= -1e-6 &&
          u <= 1 + 1e-6 &&
          t < best
        ) {
          best = Math.max(0, t);
        }
      }
      if (!Number.isFinite(best)) {
        best = 23.5;
      }
      samples.push([center + dx * best, center + dy * best]);
    }
    return samples;
  };

  const sampleAvatarShape = (shape) => ({
    outer:
      shape.kind === "circle"
        ? sampleCircle(shape.radius)
        : samplePolygon(parsePointList(shape.points)),
    frame:
      shape.kind === "circle"
        ? sampleCircle(shape.frameRadius)
        : samplePolygon(parsePointList(shape.framePoints)),
  });

  const pointsString = (points) =>
    points
      .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
      .join(" ");

  const avatarShapeMarkup = (shape) => {
    const outer = pointsString(shape.outer);
    const frame = pointsString(shape.frame);
    return {
      body: `<polygon class="avatar-body" points="${outer}" stroke-width="2" stroke-linejoin="round"></polygon>`,
      shade: `<polygon class="avatar-shade" points="${outer}" fill="url(#idx-avatar-shade)"></polygon>`,
      gloss: `<polygon class="avatar-gloss" points="${outer}" fill="url(#idx-avatar-gloss)"></polygon>`,
      frame: `<polygon class="avatar-frame" points="${frame}" stroke-width="1.3" stroke-linejoin="round"></polygon>`,
    };
  };

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (character) => {
      switch (character) {
        case "&":
          return "&amp;";
        case "<":
          return "&lt;";
        case ">":
          return "&gt;";
        case '"':
          return "&quot;";
        default:
          return "&#39;";
      }
    });

  /**
   * Page/app experience modules.
   *
   * A module gets a context with core UI helpers and returns a small controller
   * that can supply its home view, render panels, handle actions, and react to
   * app events. The network experience remains the fallback when nothing
   * matches.
   */
  /**
   * Generic game companion for games that expose a start/stop demo API.
   * The game repo owns the demo; INDEX owns the UI, haptics, and handoff.
   */
  const createDemoGameExperience = (config) => (ctx) => {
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
    const embedded = IS_INDEX_EMBED;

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
      if (config.eventFilter && !config.eventFilter(detail)) {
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
          EMBED_AUTOSTART ? 450 : 1200,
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
  };

  const EXPERIENCE_DEFINITIONS = [
    {
      id: "lodolite-index",
      defaultAvatar: "web-apps",
      match: ({ host }) => /^(www\.)?lodolite\.net$/i.test(host),
      create: createLodoliteIndexExperience,
    },
    {
      id: "lodolite-studio",
      defaultAvatar: "web-apps",
      match: ({ host }) => /^(www\.)?lodolite\.studio$/i.test(host),
      create: createLodoliteStudioExperience,
    },
    {
      id: "seekdepth-game",
      eyesOnly: !IS_INDEX_EMBED,
      defaultAvatar: "game",
      match: ({ host }) => /(^|\.)seek-depth\.net$/i.test(host),
      create: createSeekDepthExperience,
    },
    {
      id: "cde",
      eyesOnly: true,
      defaultAvatar: "ai-ml",
      match: ({ host }) => /^cde\.seekdepth\.org$/i.test(host),
      create: createCdeExperience,
    },
    {
      id: "sm3",
      defaultAvatar: "ai-ml",
      match: ({ host, path }) =>
        /^sm3\.seekdepth\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createSm3Experience,
    },
    {
      id: "livive",
      defaultAvatar: "web-apps",
      match: ({ host, path }) =>
        /^(www\.)?livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createLiviveExperience,
    },
    {
      id: "cupcake",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^(www\.)?cupcake\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createCupcakeExperience,
    },
    {
      id: "lunar",
      defaultAvatar: "ai-ml",
      match: ({ host, path }) =>
        /^lunar\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "lunar",
        api: "lunarLander",
        eventName: "lunarLander:event",
        title: "LunarLander Policy Lab",
        blurb:
          "A browser LunarLander cabinet with nine trained pilots. Watch a policy land, or take the controls yourself.",
        controls:
          "Arrow keys fly the lander. Or let INDEX run the cabinet's own policy demo.",
        demoLabel: "Watch a landing",
        welcome:
          "I'm INDEX. I can run one of the cabinet's trained landers for you.",
        playingNote:
          "INDEX is flying a policy demo — press any key or click to take over.",
        avatar: "ai-ml",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "aom",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^aom\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "aom",
        api: "ageOfMycology",
        eventName: "ageOfMycology:event",
        title: "Age of Mycology",
        blurb:
          "A cavern base-builder: explore, harvest lumen, and grow a fungal civilization.",
        controls:
          "WASD or arrow keys move, B opens the build menu, Enter/Esc opens options. INDEX uses the game's built-in AutoGuide.",
        demoLabel: "Start AutoGuide",
        welcome:
          "I'm INDEX. I can start AutoGuide and let the colony explore.",
        playingNote:
          "INDEX is following AutoGuide — press any key or click to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "princess",
      defaultAvatar: "education",
      match: ({ host, path }) =>
        /^pri\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "princess",
        api: "princess",
        eventName: "princess:event",
        title: "Princess Play Time",
        blurb:
          "A princess play studio: dress up, decorate, play piano, and follow story episodes.",
        controls:
          "Click the tabs and choices. INDEX can run a short guided story tour.",
        demoLabel: "Take a story tour",
        welcome: "I'm INDEX. I can walk you through a short story.",
        playingNote:
          "INDEX is taking a story tour — click or press any key to take over.",
        avatar: "education",
        outcomeMode: "tour",
        startMethod: "startTour",
        stopMethod: "stopTour",
      }),
    },
    {
      id: "wwyd",
      defaultAvatar: "education",
      match: ({ host, path }) =>
        /^wwyd\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "wwyd",
        api: "wwyd",
        eventName: "wwyd:event",
        title: "What Would You Do?",
        blurb:
          "A cozy day-planning story. Pick a day, follow the plan, and make choices.",
        controls:
          "Click objects, use the day plan, and advance the ring. INDEX can walk through a short day.",
        demoLabel: "Watch a day",
        welcome: "I'm INDEX. I can walk through a day for you.",
        playingNote:
          "INDEX is walking through a day — click or press any key to take over.",
        avatar: "education",
        outcomeMode: "tour",
        startMethod: "startTour",
        stopMethod: "stopTour",
      }),
    },
    {
      id: "playpark",
      defaultAvatar: "games",
      match: ({ host, path }) =>
        /^pp\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "playpark",
        api: "playPark",
        getControl: () =>
          window.playPark && window.playPark.control
            ? window.playPark.control
            : null,
        eventName: "playpark:event",
        title: "Play Park",
        blurb:
          "A cozy social park: walk around, meet neighbours, and play minigames.",
        controls:
          "WASD or arrow keys move, E interacts. INDEX can greet a neighbour and start a game.",
        demoLabel: "Meet a neighbour",
        welcome:
          "I'm INDEX. I can introduce you to a neighbour and start a game.",
        playingNote:
          "INDEX is touring the park — move or click to take over.",
        avatar: "games",
        outcomeMode: "tour",
        startMethod: "startTour",
        stopMethod: "stopTour",
      }),
    },
    {
      id: "vacuum",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^vt\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "vacuum",
        api: "vacuumTown",
        eventName: "vacuumTown:event",
        title: "Vacuum Town",
        blurb:
          "Steer a hungry hole through a procedurally generated town and swallow everything in sight.",
        controls:
          "Arrow keys, WASD, mouse, or touch to move. INDEX can steer a short round.",
        demoLabel: "Start eating",
        welcome: "I'm INDEX. I can steer a round and see how much we can swallow.",
        playingNote:
          "INDEX is steering the hole — move or click to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "rooftop",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^rj\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "rooftop",
        api: "rooftopRush",
        eventName: "rooftopRush:event",
        title: "Rooftop Rush",
        blurb:
          "A three-lane endless runner across procedural rooftops, gaps, vents, and overhead bars.",
        controls:
          "Left/Right switch lanes, Up or Space jumps, Down ducks. INDEX can run a short stretch.",
        demoLabel: "Start a run",
        welcome: "I'm INDEX. I can run the rooftops for a bit.",
        playingNote:
          "INDEX is running the rooftops — press a key or click to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "gamepending",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^gp\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "gamepending",
        api: "gamePending",
        eventName: "gamePending:event",
        title: "Game Pending",
        blurb:
          "A side-scrolling arena shooter with procedural arenas, three weapons, and tiered power-ups.",
        controls:
          "A/D or arrows move, X jumps, Space or click shoots. INDEX can run a short demo.",
        demoLabel: "Start a run",
        welcome: "I'm INDEX. I can take a run through the arena for you.",
        playingNote:
          "INDEX is playing the arena — press a key or click to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "lumentera",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^lum\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "lumentera",
        api: "lumentera",
        eventName: "lumentera:event",
        title: "Lumentera",
        blurb:
          "A four-world elemental platformer: run, jump, and use each hero's ability to restore the kingdoms.",
        controls:
          "Arrow keys or A/D move, Space jumps, Down pounds or rains, Up uses the air ability, Ctrl fires. INDEX can run a short demo.",
        demoLabel: "Run a demo",
        welcome:
          "I'm INDEX. I can run a short platforming demo through Lume.",
        playingNote:
          "INDEX is running through Lume — press a key or click to take over.",
        avatar: "game",
        eventFilter: (detail) =>
          detail.type !== "lose" || detail.reason === "lives-exhausted",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "gemminer",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^gm\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "gemminer",
        api: "gemminer",
        eventName: "gemminer:event",
        title: "Gem Miner",
        blurb:
          "A 3D geode minesweeper: rotate the cube, read scanner numbers, and stake every gem.",
        controls:
          "Arrow keys rotate the geode, left-click excavates, right-click stakes. INDEX can start a scripted survey.",
        demoLabel: "Start a survey",
        welcome: "I'm INDEX. I can start a scripted survey of the geode.",
        playingNote:
          "INDEX is surveying the geode — click or press a key to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "lokarta",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^lok-v2\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "lokarta",
        api: "lokarta",
        eventName: "lokarta:event",
        title: "Lokarta",
        blurb:
          "A full dungeon RPG: explore the crypt, claim starter gear, and fight your way down.",
        controls:
          "WASD or arrows move, attack with your weapon and spell slots. INDEX can run a scripted delve.",
        demoLabel: "Start a delve",
        welcome:
          "I'm INDEX. I can run a scripted delve into the crypt for you.",
        playingNote:
          "INDEX is delving into the crypt — press a key or click to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "lokartaclassic",
      defaultAvatar: "game",
      match: ({ host, path }) =>
        /^lok\.livive\.net$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "lokartaclassic",
        api: "lokartaClassic",
        eventName: "lokartaClassic:event",
        title: "Lokarta (Classic)",
        blurb:
          "The original BBS-style ASCII RPG in a browser terminal. Explore town, fight monsters, and level up.",
        controls:
          "Single-key commands; Enter and A advance the game. INDEX can run a gentle scripted loop.",
        demoLabel: "Start a run",
        welcome:
          "I'm INDEX. I can start a run and nudge the terminal along for you.",
        playingNote:
          "INDEX is running the terminal — press a key or click to take over.",
        avatar: "game",
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
    {
      id: "geminichess",
      defaultAvatar: "ai-ml",
      match: ({ host, path }) =>
        /^gemini-chess\.livibe\.studio$/i.test(host) &&
        (path === "/" || path === "/index.html"),
      create: createDemoGameExperience({
        id: "geminichess",
        api: "wizardChess",
        getControl: () =>
          window.wizardChess && window.wizardChess.control
            ? window.wizardChess.control
            : null,
        eventName: "geminiChess:event",
        title: "Gemini Chess",
        blurb:
          "A 3D wizard-chess duel in a Gothic cathedral with voice-acted pieces and a heuristic AI.",
        controls:
          "Click a piece, then a highlighted square. Or let INDEX take the wheel and play both sides.",
        story: [
          "This started as a Gemini AI Studio remix: the original README says <strong>Built with AI Studio</strong>, and <code>metadata.json</code> calls it <strong>Remix Wizard Chess 3D</strong>.",
          "The custom signature is the voice layer: 32 pre-baked lines, British and American team voices, Gemini 3.8 Flash TTS, an offline Kokoro baker, RASP Rust/WASM modulation, and pronunciation experiments like <code>test_bow_orig</code>, <code>test_bow_bau</code>, and <code>test_bow_bough</code>.",
          "The git history cannot separate the starter from the customization: the full 133-file project landed 27 seconds after the initial README commit. The evidence is the TTS pipeline, not a line-by-line authorship claim."
        ],
        links: [
          { label: "Source on GitHub", href: "https://github.com/jpeckenpaugh/gemini-chess" },
          { label: "Commit history", href: "https://github.com/jpeckenpaugh/gemini-chess/commits/main" }
        ],
        demoLabel: "Take the wheel",
        welcome:
          "I'm INDEX. I can take the wheel and play a full game, or tell you how this one was made.",
        playingNote:
          "INDEX is playing both sides — click or press any key to take over.",
        avatar: "ai-ml",
        welcomeDelay: 7000,
        startMethod: "startDemo",
        stopMethod: "stopDemo",
      }),
    },
  ];

  function createLodoliteIndexExperience(ctx) {
    const INTRO_KEY = "idx-lodolite-index-intro-v1";
    const STUDIO_URL = "https://lodolite.studio/";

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

    const homePanel = () => `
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

    const render = (panel) => {
      currentPanel = panel;
      if (panel === "intro") {
        return { html: introPanel(), accessory: "web-apps", avatar: "web-apps" };
      }
      if (panel === "home") {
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
      if (action === "home") {
        ctx.navigate(homeView, { reset: true });
        return;
      }
      if (action === "intro") {
        ctx.navigate(introView, { reset: true });
        return;
      }
      if (action === "replay") {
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
        leaveIntro();
        window.open(STUDIO_URL, "_blank", "noopener");
        return;
      }
      if (action === "network") {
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
      if (readSeen() || ctx.isDismissed()) {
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
        scheduleIntro();
      },
    };
  }

  function createLodoliteStudioExperience(ctx) {
    const DATA_URL = "lodolite-tour.json?v=7";
    const LEVEL_KEY = "idx-lodolite-level";
    const LEVELS = ["simple", "normal", "deep"];
    const LEVEL_LABELS = {
      simple: "Simple",
      normal: "Normal",
      deep: "Deep",
    };
    const MODEL_NAMES = new Set(["gem", "human", "chip", "buddha"]);
    const homeView = {
      type: "experience",
      key: "lodolite:home",
      experienceId: "lodolite-studio",
      panel: "home",
    };
    const inviteView = {
      type: "experience",
      key: "lodolite:invite",
      experienceId: "lodolite-studio",
      panel: "home",
    };
    const viewForPanel = (panel) => ({
      type: "experience",
      key: `lodolite:${panel}`,
      experienceId: "lodolite-studio",
      panel,
    });
    const nodePanel = (id) => `node:${encodeURIComponent(id)}`;
    const decodeNodeId = (panel) => {
      try {
        return decodeURIComponent(panel.slice(5));
      } catch (error) {
        return "";
      }
    };

    const asText = (value) =>
      typeof value === "string" ? value.trim() : "";
    const safeUrl = (value) => {
      const href = asText(value);
      return href && /^(?:https?:\/\/|\/(?!\/)|#)/i.test(href) ? href : "";
    };
    const inline = (value) =>
      escapeHtml(value)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/\n/g, "<br>");

    const normalizeBlocks = (raw) => {
      if (!Array.isArray(raw)) {
        return [];
      }
      return raw
        .map((block) => {
          if (!block || typeof block !== "object") {
            return null;
          }
          const type = asText(block.type);
          if (type === "p" || type === "h3" || type === "h4") {
            const text = asText(block.text);
            return text ? { type, text } : null;
          }
          if (type === "ul") {
            const items = (Array.isArray(block.items) ? block.items : [])
              .map((item) => asText(item))
              .filter(Boolean);
            return items.length ? { type, items } : null;
          }
          return null;
        })
        .filter(Boolean);
    };

    const normalizeOnboarding = (raw) => {
      if (!raw || typeof raw !== "object") {
        return null;
      }
      const stop = (entry, fallbackPosition = "") => {
        if (!entry || typeof entry !== "object") {
          return null;
        }
        const figure = asText(entry.figure);
        if (!MODEL_NAMES.has(figure)) {
          return null;
        }
        const text = asText(entry.text);
        if (!text) {
          return null;
        }
        const duration = Number(entry.duration);
        return {
          figure,
          node: asText(entry.node),
          title: asText(entry.title),
          position: asText(entry.position) || fallbackPosition,
          duration:
            Number.isFinite(duration) && duration >= 800 ? duration : 6000,
          text,
        };
      };
      const welcomeEntry = stop(
        { ...((raw.welcome && typeof raw.welcome === "object") ? raw.welcome : {}), figure: "gem" },
        "Welcome",
      );
      if (!welcomeEntry) {
        return null;
      }
      const stops = (Array.isArray(raw.stops) ? raw.stops : [])
        .map((entry, index) => stop(entry, `${index + 1} of ${raw.stops.length}`))
        .filter(Boolean);
      if (!stops.length) {
        return null;
      }
      const overviewRaw =
        raw.overview && typeof raw.overview === "object" ? raw.overview : {};
      return {
        welcome: {
          ...welcomeEntry,
          duration:
            welcomeEntry.duration === 6000 ? 3000 : welcomeEntry.duration,
          title:
            asText((raw.welcome && raw.welcome.title) || "") || "Lodolite Studio",
          position: asText((raw.welcome && raw.welcome.position) || "") || "Welcome",
        },
        stops,
        overview: {
          title: asText(overviewRaw.title) || "All four figures",
          text:
            asText(overviewRaw.text) ||
            "That's Lodolite. What would you like to explore?",
          returning:
            asText(overviewRaw.returning) ||
            "Welcome back. What would you like to explore today?",
        },
      };
    };

    const normalizeTour = (raw) => {
      if (!raw || typeof raw !== "object" || !raw.nodes || typeof raw.nodes !== "object") {
        return null;
      }
      const source = raw.nodes;
      const ids = Object.keys(source).filter((id) => asText(id));
      const allowed = new Set(ids);
      const nodes = Object.create(null);
      ids.forEach((id) => {
        const entry = source[id];
        if (!entry || typeof entry !== "object") {
          return;
        }
        const answers = {};
        LEVELS.forEach((levelName) => {
          answers[levelName] = normalizeBlocks(entry.answers?.[levelName]);
        });
        const children = (Array.isArray(entry.children) ? entry.children : [])
          .map((child) => asText(child))
          .filter((child) => child && child !== id && allowed.has(child));
        const actions = (Array.isArray(entry.actions) ? entry.actions : [])
          .map((item) => {
            if (!item || typeof item !== "object") {
              return null;
            }
            const label = asText(item.label);
            if (!label) {
              return null;
            }
            const url = safeUrl(item.url);
            if (url) {
              return { label, url };
            }
            const action = asText(item.action);
            return action ? { label, action } : null;
          })
          .filter(Boolean);
        const links = (Array.isArray(entry.links) ? entry.links : [])
          .map((item) => {
            if (!item || typeof item !== "object") {
              return null;
            }
            const label = asText(item.label);
            const url = safeUrl(item.url);
            return label && url ? { label, url } : null;
          })
          .filter(Boolean);
        const label = asText(entry.label) || asText(entry.title) || id;
        nodes[id] = {
          id,
          label,
          title: asText(entry.title) || label,
          kind: asText(entry.kind),
          model: MODEL_NAMES.has(asText(entry.model)) ? asText(entry.model) : "",
          next: asText(entry.next),
          answers,
          children,
          actions,
          links,
        };
      });
      if (!Object.keys(nodes).length) {
        return null;
      }
      const start =
        asText(raw.start) && nodes[raw.start]
          ? asText(raw.start)
          : Object.keys(nodes)[0];
      return {
        start,
        defaultLevel: LEVELS.includes(raw.defaultLevel) ? raw.defaultLevel : "normal",
        nodes,
        onboarding: normalizeOnboarding(raw.onboarding),
      };
    };

    const readLevel = () => {
      try {
        const stored = window.localStorage.getItem(LEVEL_KEY);
        if (LEVELS.includes(stored)) {
          return stored;
        }
      } catch (error) {}
      return "normal";
    };
    const saveLevel = (value) => {
      try {
        window.localStorage.setItem(LEVEL_KEY, value);
      } catch (error) {}
    };

    let stage = "greeting";
    let level = readLevel();
    let nodes = null;
    let onboarding = null;
    let startNode = "studio";
    let dataState = "idle";
    let dataPromise = null;
    let currentPanel = "home";
    let pendingPanel = "";
    let syncedModel = "";
    let syncedScene = "";
    let sceneFigure = "";
    let tourStarted = false;
    let sessionSeen = false;
    let overviewReturning = false;
    const TOUR_KEY = "idx-lodolite-tour-v1";
    const FIGURE_NODES = {
      gem: "crystal",
      human: "human",
      chip: "chip",
      buddha: "agent",
    };
    const reducedMotion = () =>
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tour = {
      active: false,
      index: -1,
      paused: false,
      autoplay: false,
      remaining: 0,
      deadline: 0,
      timer: 0,
      interrupted: -1,
    };

    const readSeen = () => {
      try {
        return window.localStorage.getItem(TOUR_KEY) === "done";
      } catch (error) {
        return sessionSeen;
      }
    };
    const markSeen = () => {
      sessionSeen = true;
      try {
        window.localStorage.setItem(TOUR_KEY, "done");
      } catch (error) {}
    };
    const clearTourTimer = () => {
      if (tour.timer) {
        window.clearTimeout(tour.timer);
        tour.timer = 0;
      }
    };
    const stopTour = () => {
      clearTourTimer();
      if (!tour.active) {
        return;
      }
      const now = Date.now();
      if (tour.deadline) {
        tour.remaining = Math.max(0, tour.deadline - now);
      }
      tour.active = false;
      tour.interrupted = tour.index;
      tour.paused = false;
      tour.autoplay = false;
      tour.deadline = 0;
    };

    const dispatchScene = (scene) => {
      if (!scene || !scene.mode) {
        return;
      }
      const key = `${scene.mode}:${scene.figure || ""}`;
      if (key === syncedScene) {
        return;
      }
      syncedScene = key;
      if (scene.figure) {
        sceneFigure = scene.figure;
      }
      try {
        window.dispatchEvent(
          new CustomEvent("lodolite:scene", { detail: scene }),
        );
      } catch (error) {}
      if (scene.mode === "focus" && scene.figure) {
        dispatchModel(scene.figure);
      }
    };

    const dispatchModel = (model) => {
      if (!model || model === syncedModel) {
        return;
      }
      syncedModel = model;
      try {
        window.dispatchEvent(
          new CustomEvent("lodolite:model", { detail: { model } }),
        );
      } catch (error) {}
    };

    const ensureData = () => {
      if (dataState === "ready") {
        return Promise.resolve(nodes);
      }
      if (dataState === "error") {
        return Promise.resolve(null);
      }
      if (dataPromise) {
        return dataPromise;
      }
      dataState = "loading";
      dataPromise = fetch(DATA_URL, { credentials: "omit" })
        .then((response) => {
          if (!response.ok) {
            throw new Error("Lodolite tour request failed");
          }
          return response.json();
        })
        .then((raw) => {
          const tour = normalizeTour(raw);
          if (!tour) {
            throw new Error("Lodolite tour data is empty");
          }
          nodes = tour.nodes;
          onboarding = tour.onboarding;
          startNode = tour.start;
          level = LEVELS.includes(level) ? level : tour.defaultLevel;
          dataState = "ready";
          return nodes;
        })
        .catch(() => {
          nodes = null;
          dataState = "error";
          return null;
        });
      return dataPromise;
    };

    const openWithData = (panel) => {
      if (dataState === "ready") {
        ctx.navigate(viewForPanel(panel));
        return;
      }
      if (dataState === "error") {
        ctx.navigate(viewForPanel("unavailable"));
        return;
      }
      pendingPanel = panel;
      ensureData().then(() => {
        if (currentPanel !== "loading" || pendingPanel !== panel) {
          return;
        }
        const next = dataState === "ready" ? panel : "unavailable";
        ctx.navigate(viewForPanel(next), { replace: true });
      });
      ctx.navigate(viewForPanel("loading"));
    };

    const availableLevels = (node) =>
      LEVELS.filter(
        (value) => Array.isArray(node.answers[value]) && node.answers[value].length,
      );

    const effectiveLevel = (node) => {
      const available = availableLevels(node);
      return available.includes(level) ? level : available[0] || "deep";
    };

    const levelChips = (node) => {
      const available = availableLevels(node);
      const selected = effectiveLevel(node);
      if (!available.length) {
        return "";
      }
      return `
        <div class="chips" role="group" aria-label="Answer depth">
          ${available.map(
            (value) => `
              <button type="button" class="chip experience-action" data-experience-action="level:${value}" aria-pressed="${value === selected}">${LEVEL_LABELS[value]}</button>
            `,
          ).join("")}
        </div>
      `;
    };

    const blockHtml = (block) => {
      if (block.type === "ul") {
        return `<ul class="experience-list">${block.items
          .map((item) => `<li>${inline(item)}</li>`)
          .join("")}</ul>`;
      }
      if (block.type === "h3" || block.type === "h4") {
        return `<div class="section-label">${inline(block.text)}</div>`;
      }
      return `<p class="experience-copy">${inline(block.text)}</p>`;
    };

    const answerHtml = (node) => {
      const answer =
        node.answers[effectiveLevel(node)] || node.answers.deep || [];
      if (!answer.length) {
        return `<p class="experience-copy">No answer is available at this level yet.</p>`;
      }
      return answer.map(blockHtml).join("");
    };

    const relatedHtml = (node) => {
      const current = effectiveLevel(node);
      const children = node.children
        .map((childId) => nodes[childId])
        .filter(
          (child) =>
            child &&
            Array.isArray(child.answers[current]) &&
            child.answers[current].length,
        );
      if (!children.length) {
        return "";
      }
      const label = node.id === "studio" ? "The four figures" : "Related ideas";
      return `
        <div class="section-label">${label}</div>
        <div class="chips">
          ${children
            .map(
              (child) => `
                <button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(child.id))}">${escapeHtml(child.label)}</button>
              `,
            )
            .join("")}
        </div>
      `;
    };

    const linksHtml = (node) => {
      if (!node.links.length) {
        return "";
      }
      return `
        <div class="section-label">Continue</div>
        <div class="detail-links">
          ${node.links
            .map(
              (link) => `
                <a class="detail-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>
              `,
            )
            .join("")}
        </div>
      `;
    };

    const actionsHtml = (node) => {
      if (!node.actions.length) {
        return "";
      }
      const buttons = node.actions.filter(
        (item) =>
          item.action &&
          !(node.next === "overview" && item.action === "overview"),
      );
      const links = node.actions.filter((item) => item.url);
      return `
        ${
          buttons.length
            ? `<div class="chips">
                ${buttons
                  .map(
                    (item) => `
                      <button type="button" class="chip experience-action" data-experience-action="${escapeHtml(item.action)}">${escapeHtml(item.label)}</button>
                    `,
                  )
                  .join("")}
              </div>`
            : ""
        }
        ${
          links.length
            ? `<div class="detail-links">
                ${links
                  .map(
                    (item) => `
                      <a class="detail-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a>
                    `,
                  )
                  .join("")}
              </div>`
            : ""
        }
      `;
    };

    const nextHtml = (node) => {
      const chips = [];
      if (node.next === "overview") {
        chips.push(
          `<button type="button" class="chip chip-primary experience-action" data-experience-action="overview">Back to overview →</button>`,
        );
      } else if (node.next && nodes && nodes[node.next]) {
        const target = nodes[node.next];
        chips.push(
          `<button type="button" class="chip chip-primary experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(target.id))}">Next: ${escapeHtml(target.title)} →</button>`,
        );
      }
      if (node.id !== "studio" && node.next !== "overview") {
        chips.push(
          `<button type="button" class="chip experience-action" data-experience-action="overview">All four figures</button>`,
        );
      }
      if (tour.interrupted >= 0 && !tour.active) {
        chips.push(
          `<button type="button" class="chip experience-action" data-experience-action="tour:resume">Resume tour</button>`,
        );
      }
      if (!chips.length) {
        return "";
      }
      return `<div class="chips tour-next">${chips.join("")}</div>`;
    };

    const renderLoading = () => ({
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">Loading Lodolite tour</div>
        <p class="experience-copy">Fetching the guide…</p>
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    });

    const renderUnavailable = () => ({
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">Lodolite tour is offline</div>
        <p class="experience-copy">I couldn't load the tour just now. You can still play SeekDepth.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="retry">Try again</button>
          <button type="button" class="chip experience-action" data-experience-action="play-seekdepth">Play SeekDepth</button>
          <button type="button" class="chip experience-action" data-experience-action="topics">Other projects</button>
        </div>
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    });

    const renderTourNode = (panel) => {
      if (dataState === "error") {
        return renderUnavailable();
      }
      if (dataState !== "ready" || !nodes) {
        return renderLoading();
      }
      const id =
        panel === "studio" || panel === "closing"
          ? panel
          : decodeNodeId(panel);
      const node = nodes[id] || nodes[startNode];
      if (!node) {
        return renderUnavailable();
      }
      if (id === "studio") {
        dispatchScene({ mode: "overview" });
      } else if (node.model) {
        dispatchScene({ mode: "focus", figure: node.model });
      } else if (sceneFigure) {
        dispatchScene({ mode: "focus", figure: sceneFigure });
      } else {
        dispatchScene({ mode: "overview" });
      }
      return {
        html: `
          <button type="button" class="back" data-action="back">← Back</button>
          <div class="prompt">${escapeHtml(node.title)}</div>
          ${levelChips(node)}
          ${answerHtml(node)}
          ${nextHtml(node)}
          ${relatedHtml(node)}
          ${linksHtml(node)}
          ${actionsHtml(node)}
        `,
        accessory: "web-apps",
        avatar: "web-apps",
      };
    };

    const tourPanelFor = (index) =>
      index < 0 ? "tour:welcome" : `tour:stop:${index}`;
    const tourStopAt = (index) => {
      if (!onboarding) {
        return null;
      }
      if (index < 0) {
        return onboarding.welcome;
      }
      return onboarding.stops[index] || null;
    };
    const tourIndexFromPanel = (panel) => {
      if (panel === "tour:welcome") {
        return -1;
      }
      const match = /^tour:stop:(\d+)$/.exec(panel);
      return match ? Number(match[1]) : null;
    };

    const scheduleTour = () => {
      clearTourTimer();
      if (
        !tour.active ||
        tour.paused ||
        !tour.autoplay ||
        currentPanel !== tourPanelFor(tour.index)
      ) {
        return;
      }
      const wait = Math.max(400, Math.round(tour.remaining));
      tour.deadline = Date.now() + wait;
      tour.timer = window.setTimeout(() => {
        tour.timer = 0;
        advanceTour(false);
      }, wait);
    };

    const advanceTour = (manual) => {
      if (!tour.active) {
        return;
      }
      const wasPaused = tour.paused;
      clearTourTimer();
      const next = tour.index + 1;
      if (!onboarding || next >= onboarding.stops.length) {
        finishTour();
        return;
      }
      const entry = onboarding.stops[next];
      tour.index = next;
      tour.remaining = entry.duration;
      tour.paused = wasPaused;
      tour.deadline = 0;
      dispatchScene({ mode: "focus", figure: entry.figure });
      ctx.navigate(viewForPanel(tourPanelFor(next)));
      if (!tour.paused) {
        scheduleTour();
      }
    };

    const startTour = () => {
      if (!onboarding) {
        return false;
      }
      tourStarted = true;
      clearTourTimer();
      tour.active = true;
      tour.index = -1;
      tour.paused = false;
      tour.autoplay = !reducedMotion();
      tour.remaining = onboarding.welcome.duration;
      tour.deadline = 0;
      tour.interrupted = -1;
      overviewReturning = false;
      dispatchScene({ mode: "emblem" });
      ctx.navigate(viewForPanel("tour:welcome"), { reset: true });
      scheduleTour();
      return true;
    };

    const startTourAt = (index) => {
      if (!onboarding) {
        return;
      }
      const entry = tourStopAt(index);
      if (!entry) {
        startTour();
        return;
      }
      const wasPaused = tour.paused;
      clearTourTimer();
      tour.active = true;
      tour.index = index;
      tour.paused = wasPaused;
      tour.autoplay = true;
      tour.remaining = entry.duration;
      tour.deadline = 0;
      tour.interrupted = -1;
      dispatchScene(
        index < 0
          ? { mode: "emblem" }
          : { mode: "focus", figure: entry.figure },
      );
      ctx.navigate(viewForPanel(tourPanelFor(index)));
      if (!tour.paused) {
        scheduleTour();
      }
    };

    const finishTour = () => {
      clearTourTimer();
      tour.active = false;
      tour.paused = false;
      tour.autoplay = false;
      tour.deadline = 0;
      tour.interrupted = -1;
      tourStarted = true;
      overviewReturning = false;
      markSeen();
      dispatchScene({ mode: "overview" });
      ctx.navigate(viewForPanel("tour:overview"), { reset: true });
    };

    const showOverview = (seen) => {
      clearTourTimer();
      tour.active = false;
      tour.paused = false;
      tour.autoplay = false;
      tour.deadline = 0;
      tour.interrupted = -1;
      tourStarted = true;
      if (seen) {
        markSeen();
      }
      dispatchScene({ mode: "overview" });
      ctx.navigate(viewForPanel("tour:overview"), { reset: true });
    };

    const rerenderTour = () => {
      if (!tour.active) {
        return;
      }
      ctx.navigate(viewForPanel(currentPanel), { replace: true });
      if (!tour.paused && tour.autoplay) {
        scheduleTour();
      }
    };

    const pauseTour = () => {
      if (!tour.active || tour.paused) {
        return;
      }
      const now = Date.now();
      tour.remaining = tour.deadline
        ? Math.max(400, tour.deadline - now)
        : tour.remaining;
      tour.paused = true;
      tour.deadline = 0;
      clearTourTimer();
      rerenderTour();
    };

    const playTour = () => {
      if (!tour.active) {
        startTour();
        return;
      }
      tour.paused = false;
      tour.autoplay = true;
      tour.deadline = 0;
      rerenderTour();
    };

    const openFigure = (figure) => {
      const id = FIGURE_NODES[figure];
      if (!id) {
        return;
      }
      const stopIndex = onboarding
        ? onboarding.stops.findIndex((entry) => entry.figure === figure)
        : -1;
      const wasActive = tour.active;
      if (wasActive) {
        stopTour();
        if (stopIndex >= 0) {
          tour.interrupted = stopIndex;
        }
      }
      if (ctx.isDismissed && ctx.isDismissed()) {
        if (typeof ctx.showAssistant === "function") {
          ctx.showAssistant();
        }
      }
      openWithData(nodePanel(id));
    };

    let sceneListening = false;
    const onSceneSelect = (event) => {
      const figure = event && event.detail && event.detail.figure;
      if (typeof figure === "string" && FIGURE_NODES[figure]) {
        openFigure(figure);
      }
    };
    const listenForScene = () => {
      if (sceneListening) {
        return;
      }
      sceneListening = true;
      window.addEventListener("lodolite:select", onSceneSelect);
      window.addEventListener("lodolite:catalogue", () => {
        if (tour.active) {
          pauseTour();
        }
        if (ctx.isDismissed && ctx.isDismissed()) {
          if (typeof ctx.showAssistant === "function") {
            ctx.showAssistant();
          }
        }
        ctx.openNetwork();
      });
      document.addEventListener("visibilitychange", () => {
        if (!tour.active) {
          return;
        }
        if (document.hidden) {
          if (tour.timer) {
            tour.remaining = Math.max(
              400,
              tour.deadline - Date.now(),
            );
            clearTourTimer();
            tour.deadline = 0;
          }
        } else if (!tour.paused && tour.autoplay) {
          rerenderTour();
        }
      });
    };

    const tourFillStyle = () => {
      const entry = tourStopAt(tour.index);
      const total = entry && entry.duration ? entry.duration : 6000;
      const remaining = Math.max(
        0,
        Math.min(total, Number.isFinite(tour.remaining) ? tour.remaining : total),
      );
      const elapsed = Math.max(0, total - remaining);
      const running = tour.active && tour.autoplay && !tour.paused;
      return `style="--tour-duration:${total}ms;--tour-delay:-${elapsed}ms;--tour-state:${running ? "running" : "paused"}"`;
    };

    const tourControls = () => {
      if (!tour.active) {
        return "";
      }
      const paused = tour.paused;
      const playing = tour.autoplay && !tour.paused;
      const nextLabel =
        tour.index + 1 >= (onboarding ? onboarding.stops.length : 0)
          ? "See all four"
          : "Next";
      return `
        <div class="chips tour-controls">
          ${
            playing
              ? `<button type="button" class="chip experience-action" data-experience-action="tour:pause">Pause</button>`
              : `<button type="button" class="chip experience-action" data-experience-action="tour:play">${paused ? "Resume" : "Play tour"}</button>`
          }
          <button type="button" class="chip chip-timer experience-action" data-experience-action="tour:next" ${tourFillStyle()}><span class="chip-label">${nextLabel}</span></button>
          <button type="button" class="chip experience-action" data-experience-action="tour:skip">Skip tour</button>
        </div>
      `;
    };

    const renderTourCard = (index) => {
      if (!onboarding) {
        return null;
      }
      const entry = tourStopAt(index);
      if (!entry) {
        return renderOverview();
      }
      if (index < 0) {
        dispatchScene({ mode: "emblem" });
      } else {
        dispatchScene({ mode: "focus", figure: entry.figure });
      }
      return {
        html: `
          <div class="prompt">${escapeHtml(entry.title || "Lodolite Studio")}</div>
          <div class="section-label">${escapeHtml(entry.position || "")}</div>
          <p class="experience-copy">${inline(entry.text)}</p>
          ${tourControls()}
        `,
        accessory: "web-apps",
        avatar: "web-apps",
      };
    };

    const renderOverview = () => {
      if (!onboarding) {
        return render("home");
      }
      const seen = overviewReturning;
      const figures = [
        ["gem", "The Crystal"],
        ["human", "The Human"],
        ["chip", "The Chip"],
        ["buddha", "The Agent"],
      ]
        .filter(([figure]) => nodes && nodes[FIGURE_NODES[figure]])
        .map(([figure]) => {
          const node = nodes[FIGURE_NODES[figure]];
          return `<button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(node.id))}">${escapeHtml(node.title)}</button>`;
        })
        .join("");
      return {
        html: `
          <div class="prompt">${escapeHtml(onboarding.overview.title)}</div>
          <p class="experience-copy">${escapeHtml(seen ? onboarding.overview.returning : onboarding.overview.text)}</p>
          <div class="chips">
            <button type="button" class="chip chip-primary experience-action" data-experience-action="story">Explore the ideas</button>
            <button type="button" class="chip experience-action" data-experience-action="topics">Explore projects</button>
            <button type="button" class="chip experience-action" data-experience-action="play-seekdepth">Play a game</button>
            <button type="button" class="chip experience-action" data-experience-action="dismiss">Explore on my own</button>
          </div>
          <div class="section-label">Or choose a figure</div>
          <div class="chips">${figures}</div>
          <div class="chips">
            <button type="button" class="chip experience-action" data-experience-action="tour:replay">Replay introduction</button>
          </div>
        `,
        accessory: "web-apps",
        avatar: "web-apps",
      };
    };

    const render = (panel) => {
      currentPanel = panel;
      if (panel === "tour:overview") {
        return renderOverview();
      }
      const tourIndex = tourIndexFromPanel(panel);
      if (tourIndex !== null) {
        return renderTourCard(tourIndex) || renderOverview();
      }
      if (panel === "home") {
        if (stage === "greeting") {
          return {
            html: `
              <div class="prompt">Hi, I'm <strong>INDEX</strong>.<br>I'll be your <strong>Agentic Guide</strong> today.</div>
              <div class="chips" style="margin-top: 10px">
                <button type="button" class="chip experience-action" data-experience-action="invite">Next</button>
              </div>
            `,
            accessory: "web-apps",
            avatar: "web-apps",
          };
        }
        return {
          html: `
            <div class="prompt">What would you like to explore?</div>
            <div class="chips" style="margin-top: 10px">
              <button type="button" class="chip experience-action" data-experience-action="story">Explore the ideas</button>
              <button type="button" class="chip experience-action" data-experience-action="play-seekdepth">Play a game</button>
              <button type="button" class="chip experience-action" data-experience-action="topics">Explore projects</button>
            </div>
          `,
          accessory: "web-apps",
          avatar: "web-apps",
        };
      }
      if (panel === "loading") {
        return renderLoading();
      }
      if (panel === "unavailable") {
        return renderUnavailable();
      }
      if (
        panel === "studio" ||
        panel === "closing" ||
        panel.startsWith("node:")
      ) {
        return renderTourNode(panel);
      }
      return render("home");
    };

    const onAction = (action) => {
      if (action === "tour:pause") {
        pauseTour();
        return true;
      }
      if (action === "tour:play") {
        playTour();
        return true;
      }
      if (action === "tour:next") {
        if (tour.active) {
          advanceTour(true);
        } else {
          startTourAt(tour.interrupted >= 0 ? tour.interrupted : 0);
        }
        return true;
      }
      if (action === "tour:skip") {
        finishTour();
        return true;
      }
      if (action === "tour:replay") {
        tour.interrupted = -1;
        startTour();
        return true;
      }
      if (action === "tour:resume") {
        const index = tour.interrupted >= 0 ? tour.interrupted : 0;
        startTourAt(index);
        return true;
      }
      if (action === "overview") {
        showOverview(true);
        return true;
      }
      if (action === "dismiss") {
        markSeen();
        tourStarted = true;
        clearTourTimer();
        tour.active = false;
        tour.paused = false;
        tour.autoplay = false;
        tour.deadline = 0;
        tour.interrupted = -1;
        dispatchScene({ mode: "overview" });
        if (onboarding) {
          ctx.navigate(viewForPanel("tour:overview"), { reset: true });
        }
        ctx.hideAssistant();
        return true;
      }
      if (action === "invite") {
        stage = "invite";
        ctx.navigate(inviteView);
        return true;
      }
      if (action === "story") {
        syncedModel = "";
        stopTour();
        openWithData("studio");
        return true;
      }
      if (action === "play-seekdepth") {
        ctx.openGameFrame(EMBED_PROJECTS["seekdepth-game"]);
        return true;
      }
      if (action === "open-cde") {
        ctx.openGameFrame({
          url: "https://cde.seekdepth.org/",
          title: "Compiled Domain Expertise",
          embed: "lodolite",
          params: {
            index_nested: "lodolite",
            index_walkthrough: "1",
          },
        });
        return true;
      }
      if (action === "topics") {
        ctx.openNetwork();
        return true;
      }
      if (action === "retry") {
        dataPromise = null;
        dataState = "idle";
        nodes = null;
        onboarding = null;
        openWithData("studio");
        return true;
      }
      if (action === "home") {
        stage = "greeting";
        syncedModel = "";
        if (onboarding) {
          showOverview(false);
        } else {
          ctx.navigate(homeView, { reset: true });
        }
        return true;
      }
      if (action.startsWith("level:")) {
        const next = action.slice(6);
        if (!LEVELS.includes(next) || next === level) {
          return true;
        }
        level = next;
        saveLevel(level);
        if (
          currentPanel === "studio" ||
          currentPanel === "closing" ||
          currentPanel.startsWith("node:")
        ) {
          ctx.navigate(viewForPanel(currentPanel), { replace: true });
        }
        return true;
      }
      if (action.startsWith("node:")) {
        let id = "";
        try {
          id = decodeURIComponent(action.slice(5));
        } catch (error) {
          return true;
        }
        if (id) {
          stopTour();
          openWithData(nodePanel(id));
        }
        return true;
      }
      if (action === "studio") {
        openWithData("studio");
        return true;
      }
      if (action === "closing") {
        openWithData("closing");
        return true;
      }
      return false;
    };

    return {
      id: "lodolite-studio",
      defaultAvatar: "web-apps",
      openOnClick: true,
      open() {
        syncedModel = "";
        listenForScene();
        ensureData().then(() => {
          if (!onboarding) {
            if (dataState === "error") {
              ctx.navigate(viewForPanel("unavailable"), { reset: true });
              return;
            }
            stage = "greeting";
            ctx.navigate(homeView, { reset: true });
            return;
          }
          if (tour.active) {
            if (tourIndexFromPanel(currentPanel) !== null) {
              ctx.navigate(viewForPanel(currentPanel), { replace: true });
              if (!tour.paused && tour.autoplay) {
                scheduleTour();
              }
            } else {
              showOverview(false);
            }
            return;
          }
          if (readSeen() || tourStarted) {
            tourStarted = true;
            overviewReturning = readSeen() && !tour.active;
            showOverview(false);
            return;
          }
          startTour();
        });
      },
      render,
      onAction,
      onHide() {
        if (tour.active) {
          if (tour.deadline) {
            tour.remaining = Math.max(400, tour.deadline - Date.now());
          }
          tour.paused = true;
          tour.deadline = 0;
          clearTourTimer();
        }
        dispatchScene({ mode: "overview" });
      },
      hideHome() {
        return true;
      },
      mount() {
        listenForScene();
        ensureData();
        ctx.blink();
      },
    };
  }

  function createSeekDepthExperience(ctx) {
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

  function createSm3Experience(ctx) {
    const NOTE_TIMEOUT = 15000;
    const seen = new Set();
    let observer = null;

    const viewForPanel = (panel) => ({
      type: "experience",
      key: `sm3:${panel}`,
      experienceId: "sm3",
      panel,
    });
    const homeView = viewForPanel("home");

    const showNote = (key, text, actionLabel = "", action = null) => {
      if (seen.has(key) || ctx.isDismissed()) {
        return;
      }
      seen.add(key);
      ctx.showGameNote(text, actionLabel, action, NOTE_TIMEOUT);
    };

    const browseProjects = () => {
      ctx.openNetwork();
    };

    const noteFor = (key) => {
      if (key === "gemini") {
        showNote(
          key,
          "Gemini 3.5 reviewed this from July 2027, via a photonic array. I'm not going to tell it how to do its job.",
        );
      } else if (key === "postit-5") {
        showNote(
          key,
          "Post-It #5 says don't pose as a time-traveling intelligence. It arrives shortly after the photonic array. The note is correct. The delivery is magnificent.",
        );
      } else if (key === "end") {
        showNote(
          key,
          '"The future is already compiled." I can\'t verify the future. I can verify the links work.',
          "Other projects",
          browseProjects,
        );
      }
    };

    const back = `<button type="button" class="back" data-action="back">← Back</button>`;
    const homeChip = `<button type="button" class="chip experience-action" data-experience-action="home">Start here</button>`;
    const networkChip = `<button type="button" class="chip experience-action" data-experience-action="network">Other projects</button>`;

    const panels = {
      home: () => `
        <div class="prompt">Start here</div>
        <p class="experience-copy"><strong>sm3</strong> is a tool for running AI coding agents through a structured sprint. It keeps the plan, the work, and the review in a database so every step is visible and recoverable.</p>
        <p class="experience-copy">This page is the story of how it was built — written by the agents who built it. You don't need any background. Pick a door.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:new">New to this</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:system">How it works</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:story">The story</button>
          ${networkChip}
        </div>
      `,
      new: () => `
        ${back}
        <div class="prompt">The short version</div>
        <p class="experience-copy">Think of sm3 as a project manager and flight recorder for AI coding agents. You give it a project; it moves the work through phases like plan, write, review, and commit; and it records every handoff in a database.</p>
        <p class="experience-copy">The unusual part is the making-of: the agents that built sm3 also wrote about what it was like to build a system they would later work inside.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:system">See how it works</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:story">Read the story</button>
          ${homeChip}
        </div>
      `,
      system: () => `
        ${back}
        <div class="prompt">How it works</div>
        <p class="experience-copy">The engine is a SQLite-backed state machine. Phases and guarded transitions are data, not hardcoded. Worker profiles define roles and permissions. The CLI runs the loop; the dashboard shows what happened.</p>
        <p class="experience-copy"><a class="detail-link primary" href="/system/">Open the system overview</a></p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:story">The story</button>
          ${networkChip}
        </div>
      `,
      story: () => `
        ${back}
        <div class="prompt">The story</div>
        <p class="experience-copy">The page below is the experiment record. One starting conversation was split into three roles — a spec writer, an implementer, and a witness. Each wrote reflections. GPT and Gemini reviewed the result afterward. It is the making-of, not the manual.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:roles">The three roles</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:confession">The confession</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:gemini">The Gemini note</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:system">How it works</button>
          ${networkChip}
        </div>
      `,
      roles: () => `
        ${back}
        <div class="prompt">The three roles</div>
        <p class="experience-copy">They were forks of the same starting context, not independent agents. The <strong>Swan</strong> wrote specification, the <strong>Fish</strong> implemented, and the <strong>Tortoise</strong> witnessed.</p>
        <p class="experience-copy">
          <a class="detail-link" href="/reflections/what-only-saraswati-knows.html">The Swan</a>
          <a class="detail-link" href="/reflections/the-roped-fish.html">The Fish</a>
          <a class="detail-link" href="/reflections/what-only-kurma-knows.html">The Tortoise</a>
        </p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:story">Back to the story</button>
          ${networkChip}
        </div>
      `,
      confession: () => `
        ${back}
        <div class="prompt">The confession</div>
        <p class="experience-copy">The operator forked one context into three roles. The agents could write files but couldn't read them back. They still converged. The confession is about that blind spot — and why the Origin should not be automated away.</p>
        <p class="experience-copy"><a class="detail-link primary" href="/docs/experiment-notes.html">Read the full confession</a></p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:gemini">The Gemini note</button>
          ${networkChip}
        </div>
      `,
      gemini: () => `
        ${back}
        <div class="prompt">The Gemini note</div>
        <p class="experience-copy">Gemini 3.5 reviewed the experiment from July 2027, via a photonic array. Then Post-It #5 says: don't tell the past agent they're being visited by a time-traveling hologram.</p>
        <p class="experience-copy">The note is correct. The delivery is magnificent.</p>
        <p class="experience-copy"><a class="detail-link" href="/#idx-witness-postit-5">Jump to Post-It #5</a></p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="panel:story">Back to the story</button>
          ${networkChip}
        </div>
      `,
    };

    const render = (panel) => {
      const build = panels[panel];
      if (!build) {
        return null;
      }
      return {
        html: build(),
        accessory: "ai-ml",
        avatar: "ai-ml",
      };
    };

    const onAction = (action) => {
      if (action === "home") {
        ctx.navigate(homeView, { reset: true });
        return;
      }
      if (action === "network") {
        ctx.openNetwork();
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
      window.setTimeout(() => {
        showNote(
          "welcome",
          "I'm INDEX. I know this repo. You don't need to. Want me to show you around?",
          "Start here",
          () => ctx.navigate(homeView, { reset: true }),
        );
      }, 1800);
      if (typeof IntersectionObserver !== "function") {
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              return;
            }
            const key = entry.target.dataset.idxWitness || "";
            if (observer) {
              observer.unobserve(entry.target);
            }
            noteFor(key);
          });
        },
        { rootMargin: "0px", threshold: 0.1 },
      );
      document
        .querySelectorAll("[data-idx-witness]")
        .forEach((node) => observer.observe(node));
    };

    return {
      id: "sm3",
      defaultAvatar: "ai-ml",
      homeLabel: "Start here",
      openOnClick: true,
      open() {
        ctx.navigate(homeView, { reset: true });
      },
      render,
      onAction,
      mount,
    };
  }

  function createLiviveExperience(ctx) {
    let projectsPromise = null;
    let projects = null;

    const homeView = {
      type: "experience",
      key: "livive:home",
      experienceId: "livive",
      panel: "home",
    };
    const viewForPanel = (panel) => ({
      type: "experience",
      key: `livive:${panel}`,
      experienceId: "livive",
      panel,
    });

    const reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ensureProjects = () => {
      if (projects) {
        return Promise.resolve(projects);
      }
      if (!projectsPromise) {
        projectsPromise = fetch("/projects.json", { credentials: "omit" })
          .then((response) => (response.ok ? response.json() : null))
          .then((data) => {
            projects =
              data && Array.isArray(data.projects) ? data.projects : [];
            return projects;
          })
          .catch(() => {
            projects = [];
            return projects;
          });
      }
      return projectsPromise;
    };

    const findCard = (key) => {
      const cards = document.querySelectorAll(
        ".card-item[data-project-key]",
      );
      for (const card of cards) {
        if (card.dataset.projectKey === key) {
          return card;
        }
      }
      return null;
    };

    const revealCard = (card, open) => {
      card.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
        inline: "center",
      });
      card.classList.add("idx-page-highlight");
      window.setTimeout(
        () => {
          card.classList.remove("idx-page-highlight");
          if (open) {
            card.click();
          }
        },
        reduceMotion ? 80 : 750,
      );
    };

    const findRail = (title) => {
      const wanted = String(title).toLowerCase();
      const rows = document.querySelectorAll(".category-row");
      for (const row of rows) {
        const heading = row.querySelector(".category-title");
        if (
          heading &&
          heading.textContent.trim().toLowerCase() === wanted
        ) {
          return row;
        }
      }
      return null;
    };

    const revealRail = (title) => {
      const rail = findRail(title);
      if (!rail) {
        return false;
      }
      rail.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
      const first = rail.querySelector(".card-item");
      if (first) {
        first.classList.add("idx-page-highlight");
        window.setTimeout(
          () => first.classList.remove("idx-page-highlight"),
          1600,
        );
      }
      return true;
    };

    const resetBrowse = () => {
      const search = document.getElementById("search-input");
      if (search && search.value) {
        search.value = "";
        search.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const home = document.querySelector(
        '.nav-links button[data-filter="all"]',
      );
      if (home) {
        home.click();
      }
    };

    const clickFilter = (filter) => {
      const button =
        document.querySelector(
          `.nav-links button[data-filter="${filter}"]`,
        ) ||
        document.querySelector(
          `.accordion-cat-btn[data-filter="${filter}"]`,
        );
      if (button) {
        button.click();
        return true;
      }
      return false;
    };

    const withPage = (action) => {
      ctx.hideAssistant();
      window.setTimeout(action, 80);
    };

    const openProject = (query) => {
      const needle = String(query || "").trim().toLowerCase();
      if (!needle) {
        return Promise.resolve(false);
      }
      return ensureProjects().then((list) => {
        const project = list.find((item) => {
          const title = String(item.display_title || "").toLowerCase();
          const key = String(item.key || "").toLowerCase();
          const repo = String(item.repo || "").toLowerCase();
          return (
            title === needle ||
            key === needle ||
            repo === needle ||
            title.includes(needle) ||
            repo.includes(needle)
          );
        });
        if (!project) {
          return false;
        }
        resetBrowse();
        const attempt = (tries) => {
          const card = findCard(project.key);
          if (card) {
            withPage(() => revealCard(card, true));
            return;
          }
          if (tries > 0) {
            window.setTimeout(() => attempt(tries - 1), 220);
          }
        };
        window.setTimeout(() => attempt(5), 120);
        return true;
      });
    };

    const openRandom = () =>
      ensureProjects().then((list) => {
        const candidates = list.filter(
          (item) =>
            item &&
            item.key &&
            item.has_live_demo &&
            item.live_ok !== false,
        );
        if (!candidates.length) {
          return false;
        }
        const pick =
          candidates[Math.floor(Math.random() * candidates.length)];
        return openProject(pick.key);
      });

    const homePanel = () => `
      <div class="prompt">Ask INDEX</div>
      <p class="experience-copy">Livive is a catalog of live projects, experiments, and tools. I can take you to a rail, a category, or a specific project — and I'll open the card on the page for you.</p>
      <form class="experience-form" data-experience-form="find">
        <input class="experience-input" name="project" placeholder="Project name, e.g. Lumentera" autocomplete="off" aria-label="Project name" />
        <button class="chip experience-action" type="submit">Open it</button>
      </form>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="play">Something to play</button>
        <button type="button" class="chip experience-action" data-experience-action="rail:new">What's new</button>
        <button type="button" class="chip experience-action" data-experience-action="filter:games">Games</button>
        <button type="button" class="chip experience-action" data-experience-action="filter:ai">AI/ML</button>
        <button type="button" class="chip experience-action" data-experience-action="surprise">Surprise me</button>
        <button type="button" class="chip experience-action" data-experience-action="network">Other sites</button>
      </div>
    `;

    const notFoundPanel = () => `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">No match</div>
      <p class="experience-copy">I couldn't find that project. Try a title like <strong>Lumentera</strong>, or use the page search.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="home">Ask again</button>
        <button type="button" class="chip experience-action" data-experience-action="network">Other sites</button>
      </div>
    `;

    const render = (panel) => {
      if (panel === "home") {
        return { html: homePanel(), accessory: "web-apps", avatar: "web-apps" };
      }
      if (panel === "notfound") {
        return { html: notFoundPanel(), accessory: "web-apps", avatar: "web-apps" };
      }
      return null;
    };

    const onSubmit = (form) => {
      const input = form.querySelector("input");
      const query = input ? input.value.trim() : "";
      if (!query) {
        return;
      }
      openProject(query).then((found) => {
        if (!found) {
          ctx.navigate(viewForPanel("notfound"));
        }
      });
    };

    const onAction = (action) => {
      if (action === "home") {
        ctx.navigate(homeView, { reset: true });
        return;
      }
      if (action === "network") {
        ctx.openNetwork();
        return;
      }
      if (action === "dismiss") {
        ctx.hideAssistant();
        return;
      }
      if (action === "play") {
        withPage(() => {
          openRandom();
        });
        return;
      }
      if (action === "rail:new") {
        withPage(() => revealRail("Recently Updated"));
        return;
      }
      if (action === "filter:games") {
        withPage(() => {
          clickFilter("Games");
          window.setTimeout(() => revealRail("Games"), 450);
        });
        return;
      }
      if (action === "filter:ai") {
        withPage(() => {
          clickFilter("AI/ML Experiments");
          window.setTimeout(() => revealRail("AI/ML Experiments"), 450);
        });
        return;
      }
      if (action === "surprise") {
        withPage(() => {
          openRandom();
        });
      }
    };

    const mount = () => {
      ctx.blink();
      window.setTimeout(() => {
        if (ctx.isDismissed()) {
          return;
        }
        ctx.showGameNote(
          "I'm INDEX. I know this catalog. Want help finding something?",
          "Ask INDEX",
          () => ctx.navigate(homeView, { reset: true }),
          15000,
        );
      }, 2600);
    };

    return {
      id: "livive",
      defaultAvatar: "web-apps",
      homeLabel: "Ask INDEX",
      openOnClick: true,
      open() {
        ctx.navigate(homeView, { reset: true });
      },
      render,
      onSubmit,
      onAction,
      mount,
    };
  }

  function createCupcakeExperience(ctx) {
    const SIZE = 4;
    const DIRECTIONS = [
      "ArrowLeft",
      "ArrowDown",
      "ArrowRight",
      "ArrowUp",
    ];
    const DIRECTION_LABELS = {
      ArrowLeft: "left",
      ArrowDown: "down",
      ArrowRight: "right",
      ArrowUp: "up",
    };
    const DIRECTION_REASONS = {
      ArrowLeft:
        "It keeps the high cupcakes on the left and leaves room to build a row.",
      ArrowDown:
        "It keeps the high cupcakes on the bottom row, where they are easier to defend.",
      ArrowRight:
        "It opens a merge on the right without moving the board up.",
      ArrowUp:
        "It is the only move that improves the position.",
    };

    let driving = false;
    let driveToken = 0;
    let coachDirection = null;
    const embedded = IS_INDEX_EMBED;

    const homeView = {
      type: "experience",
      key: "cupcake:home",
      experienceId: "cupcake",
      panel: "home",
    };
    const viewForPanel = (panel) => ({
      type: "experience",
      key: `cupcake:${panel}`,
      experienceId: "cupcake",
      panel,
    });

    const control = () =>
      window.cupcake && window.cupcake.control
        ? window.cupcake.control
        : null;

    const clearSuggest = () => {
      document
        .querySelectorAll("[data-move]")
        .forEach((button) => button.classList.remove("idx-suggest"));
    };

    const suggest = (direction) => {
      clearSuggest();
      if (!direction) {
        return;
      }
      document
        .querySelectorAll("[data-move]")
        .forEach((button) =>
          button.classList.toggle(
            "idx-suggest",
            button.dataset.move === direction,
          ),
        );
    };

    const evaluateLine = (line) => {
      let smooth = 0;
      let increasing = 0;
      let decreasing = 0;
      let merges = 0;
      for (let index = 1; index < line.length; index += 1) {
        const previous = line[index - 1];
        const current = line[index];
        if (previous && current) {
          smooth -= Math.abs(previous - current);
        }
        if (previous > current) {
          decreasing += current - previous;
        } else if (current > previous) {
          increasing += previous - current;
        }
        if (previous && previous === current) {
          merges += 1;
        }
      }
      return {
        smooth,
        monotonicity: Math.max(increasing, decreasing),
        merges,
      };
    };

    const evaluateBoard = (board) => {
      let empty = 0;
      let smooth = 0;
      let monotonicity = 0;
      let merges = 0;
      let maxTile = 0;
      let maxIndex = 0;
      board.forEach((tier, index) => {
        if (!tier) {
          empty += 1;
        }
        if (tier > maxTile) {
          maxTile = tier;
          maxIndex = index;
        }
      });

      const lines = [];
      for (let row = 0; row < SIZE; row += 1) {
        lines.push(board.slice(row * SIZE, row * SIZE + SIZE));
      }
      for (let column = 0; column < SIZE; column += 1) {
        lines.push(
          Array.from(
            { length: SIZE },
            (_, row) => board[row * SIZE + column],
          ),
        );
      }
      lines.forEach((line) => {
        const result = evaluateLine(line);
        smooth += result.smooth;
        monotonicity += result.monotonicity;
        merges += result.merges;
      });

      const corners = [0, 3, 12, 15];
      const corner = corners.includes(maxIndex) ? maxTile : 0;
      return (
        empty * 270 +
        monotonicity * 47 +
        smooth * 7 +
        merges * 10 +
        corner * 12
      );
    };

    const chooseMove = (board) => {
      const game = control();
      if (!game) {
        return null;
      }
      let best = null;
      let bestScore = -Infinity;
      DIRECTIONS.forEach((direction) => {
        const result = game.simulate(board, direction);
        if (!result || !result.changed) {
          return;
        }
        const score = evaluateBoard(result.board);
        if (score > bestScore) {
          bestScore = score;
          best = direction;
        }
      });
      return best;
    };

    const stopDrive = (message = "") => {
      driving = false;
      driveToken += 1;
      ctx.setDriving(false);
      clearSuggest();
      if (message) {
        ctx.showGameNote(message, "", null, 3000);
      } else {
        ctx.hideGameNote();
      }
    };

    const startDrive = () => {
      const game = control();
      if (!game) {
        ctx.showGameNote(
          "I can't reach the game yet. Try again in a moment.",
          "",
          null,
          4000,
        );
        return;
      }
      if (game.getState().finished) {
        game.restart();
      }
      driving = true;
      const token = (driveToken += 1);
      ctx.hideAssistant();
      ctx.setDriving(true);
      clearSuggest();
      const drivingNote = () => {
        ctx.showGameNote(
          "INDEX is playing — press any arrow to take over.",
          "Stop",
          () => stopDrive("Your turn."),
          120000,
        );
      };
      drivingNote();

      const step = async () => {
        if (!driving || token !== driveToken) {
          return;
        }
        const currentGame = control();
        if (!currentGame) {
          stopDrive();
          return;
        }
        const state = currentGame.getState();
        if (state.finished) {
          driving = false;
          ctx.setDriving(false);
          ctx.showGameNote(
            `Game over — I got ${state.score.toLocaleString()} kcal.`,
            "New game",
            () => {
              const nextGame = control();
              if (nextGame) {
                nextGame.restart();
                startDrive();
              }
            },
            20000,
          );
          return;
        }
        const direction = chooseMove(state.board);
        if (!direction) {
          stopDrive("No moves left.");
          return;
        }
        const result = await currentGame.move(direction);
        if (!driving || token !== driveToken) {
          return;
        }
        if (result && result.points >= 500) {
          ctx.showGameNote(
            `Nice — ${result.points.toLocaleString()} kcal. Still driving.`,
            "Stop",
            () => stopDrive("Your turn."),
            120000,
          );
        }
        window.setTimeout(step, 280);
      };

      step();
    };

    const isGameInput = (event) => {
      if (event.type === "keydown") {
        return Object.hasOwn(DIRECTION_LABELS, event.key);
      }
      if (event.type === "click") {
        const target =
          event.target && event.target.closest
            ? event.target.closest("[data-move], #restart")
            : null;
        return Boolean(target);
      }
      return false;
    };

    const userTookOver = (event) => {
      if (!isGameInput(event)) {
        return;
      }
      if (driving) {
        stopDrive("Your turn.");
        return;
      }
      if (coachDirection) {
        coachDirection = null;
        clearSuggest();
      }
    };

    const backButton = `<button type="button" class="back" data-action="back">← Back</button>`;

    const guestPanel = () => `
      <div class="prompt">2048 Cupcakes</div>
      <p class="experience-copy">I'm INDEX. I can take the wheel and play a round, or explain how the game works first.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="drive">Take the wheel</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:rules">Explain the game</button>
        <button type="button" class="chip experience-action" data-experience-action="dismiss">Not now</button>
      </div>
    `;

    const homePanel = () => {
      if (embedded) {
        return guestPanel();
      }
      return `
        <div class="prompt">2048 Cupcakes</div>
        <p class="experience-copy">I can take the wheel, coach you through a move, explain the strategy, or tell you how this one was made.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="drive">Take the wheel</button>
          <button type="button" class="chip experience-action" data-experience-action="coach">Coach me</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:rules">Rules</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:strategy">Strategy</button>
          <button type="button" class="chip experience-action" data-experience-action="panel:story">How this was made</button>
          <button type="button" class="chip experience-action" data-experience-action="network">Other games</button>
        </div>
      `;
    };

    const rulesPanel = () => `
      ${backButton}
      <div class="prompt">How to play</div>
      <p class="experience-copy">Use the arrow keys or the buttons. Matching cupcakes merge into the next tier and add the new cupcake's calories to your score.</p>
      <p class="experience-copy">Work toward <strong>White Chocolate Peppermint</strong> (2048). When no moves remain, the game is over.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:strategy">Strategy</button>
        <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
      </div>
    `;

    const strategyPanel = () => `
      ${backButton}
      <div class="prompt">Strategy</div>
      <p class="experience-copy">Keep your highest cupcake in a corner. Build rows that only grow toward that corner. Avoid moving up unless you have no choice.</p>
      <p class="experience-copy">Empty cells matter more than tidy rows. A merge that keeps the board open is usually better than a merge that traps the big cupcake.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="coach">Coach me</button>
        <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
      </div>
    `;

    const storyPanel = () => `
      ${backButton}
      <div class="prompt">How this was made</div>
      <p class="experience-copy">This game was built during a roughly 50-minute lesson with two younger students using <strong>GPT Astra</strong>.</p>
      <p class="experience-copy">The first four commits span about 25 minutes. The repo is the evidence, not proof of a bigger claim.</p>
      <p class="experience-copy">
        <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/d6ea0fc" target="_blank" rel="noopener noreferrer">11:59 — Initial commit</a><br>
        <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/e3041b4" target="_blank" rel="noopener noreferrer">12:01 — Core game</a><br>
        <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/9949251" target="_blank" rel="noopener noreferrer">12:05 — Photorealistic style</a><br>
        <a class="detail-link" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commit/16dafad" target="_blank" rel="noopener noreferrer">12:24 — Holiday styles, game over</a>
      </p>
      <div class="chips">
        <a class="chip" href="https://github.com/jpeckenpaugh/cupcake-livive-net/commits/main" target="_blank" rel="noopener noreferrer">View the commits</a>
        <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
      </div>
    `;

    const coachPanel = () => {
      if (!coachDirection) {
        return `
          ${backButton}
          <div class="prompt">Coach</div>
          <p class="experience-copy">There are no legal moves left. Start a new game and I'll help you build a corner.</p>
          <div class="chips">
            <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
          </div>
        `;
      }
      const label = DIRECTION_LABELS[coachDirection];
      const reason = DIRECTION_REASONS[coachDirection];
      return `
        ${backButton}
        <div class="prompt">Coach</div>
        <p class="experience-copy">I'd go <strong>${label}</strong>. ${reason}</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="coach:play">Play that move</button>
          <button type="button" class="chip experience-action" data-experience-action="home">Start here</button>
        </div>
      `;
    };

    const panels = {
      home: homePanel,
      rules: rulesPanel,
      strategy: strategyPanel,
      story: storyPanel,
      coach: coachPanel,
    };

    const render = (panel) => {
      const build = panels[panel];
      if (!build) {
        return null;
      }
      if (panel !== "coach") {
        clearSuggest();
      }
      return {
        html: build(),
        accessory: "game",
        avatar: "game",
      };
    };

    const onAction = (action) => {
      if (action === "home") {
        clearSuggest();
        coachDirection = null;
        ctx.navigate(homeView, { reset: true });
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
      if (action === "drive") {
        startDrive();
        return;
      }
      if (action === "coach") {
        const game = control();
        if (!game) {
          return;
        }
        const state = game.getState();
        coachDirection = state.finished
          ? null
          : chooseMove(state.board);
        suggest(coachDirection);
        ctx.navigate(viewForPanel("coach"));
        return;
      }
      if (action === "coach:play") {
        const direction = coachDirection;
        clearSuggest();
        coachDirection = null;
        if (direction) {
          const game = control();
          if (game) {
            game.move(direction);
          }
        }
        ctx.navigate(homeView, { reset: true });
        ctx.hideAssistant();
        return;
      }
      if (action.startsWith("panel:")) {
        const panel = action.slice(6);
        if (panels[panel]) {
          if (panel !== "coach") {
            clearSuggest();
          }
          ctx.navigate(viewForPanel(panel));
        }
      }
    };

    const mount = () => {
      ctx.blink();
      window.addEventListener("keydown", userTookOver, true);
      document.addEventListener("click", userTookOver, true);
      if (embedded) {
        window.setTimeout(
          () => {
            if (ctx.isDismissed()) {
              return;
            }
            ctx.hideGameNote();
            ctx.navigate(homeView, { reset: true });
          },
          EMBED_AUTOSTART ? 450 : 1200,
        );
        return;
      }
      window.setTimeout(() => {
        if (ctx.isDismissed()) {
          return;
        }
        ctx.showGameNote(
          "I'm INDEX. I can play this. Want me to take the wheel?",
          "Take the wheel",
          startDrive,
          15000,
        );
      }, 2600);
    };

    return {
      id: "cupcake",
      defaultAvatar: "game",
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

  function createCdeExperience(ctx) {
    const DATA_URL = "https://cde.seekdepth.org/api/idx-qa.json?v=1";
    const LEVEL_KEY = "idx-cde-level";
    const LEVELS = ["simple", "normal", "deep"];
    const LEVEL_LABELS = {
      simple: "Simple",
      normal: "Normal",
      deep: "Deep",
    };
    const HOME_PANEL = "home";
    const NESTED =
      IS_INDEX_EMBED &&
      (PAGE_PARAMS.get("index_embed") === "lodolite" ||
        PAGE_PARAMS.get("index_nested") === "lodolite");
    const WALKTHROUGH =
      NESTED && PAGE_PARAMS.get("index_walkthrough") !== "0";
    const NESTED_PANEL = "nested";
    const WALKTHROUGH_END = "walkthrough-end";
    let nestedTimer = 0;

    const asText = (value) =>
      typeof value === "string" ? value.trim() : "";
    const safeHref = (value) => {
      const href = asText(value);
      if (!href) {
        return "";
      }
      return /^(?:https?:\/\/|\/(?!\/)|#)/i.test(href) ? href : "";
    };

    const normalizeNodes = (raw) => {
      if (
        !raw ||
        typeof raw !== "object" ||
        !raw.nodes ||
        typeof raw.nodes !== "object"
      ) {
        return null;
      }
      const source = raw.nodes;
      const ids = Object.keys(source);
      const allowed = new Set();
      ids.forEach((id) => {
        if (asText(id)) {
          allowed.add(id);
        }
      });
      const nodes = Object.create(null);
      ids.forEach((id) => {
        if (!allowed.has(id)) {
          return;
        }
        const entry = source[id];
        if (!entry || typeof entry !== "object") {
          return;
        }
        const answers =
          entry.answers && typeof entry.answers === "object"
            ? entry.answers
            : {};
        const answerFor = (levelName) => asText(answers[levelName]);
        const children = (
          Array.isArray(entry.children) ? entry.children : []
        )
          .map((child) => asText(child))
          .filter(
            (child) => child && child !== id && allowed.has(child),
          );
        const sources = (
          Array.isArray(entry.sources) ? entry.sources : []
        )
          .map((item) => {
            if (!item || typeof item !== "object") {
              return null;
            }
            const url = safeHref(item.url);
            if (!url) {
              return null;
            }
            return { label: asText(item.label) || url, url };
          })
          .filter(Boolean);
        const label = asText(entry.label) || asText(entry.title) || id;
        nodes[id] = {
          id,
          label,
          title: asText(entry.title) || label,
          answers: {
            simple: answerFor("simple"),
            normal: answerFor("normal"),
            deep: answerFor("deep"),
          },
          children,
          sources,
          kind: asText(entry.kind),
        };
      });
      return Object.keys(nodes).length ? nodes : null;
    };

    const readLevel = () => {
      try {
        const stored = window.localStorage.getItem(LEVEL_KEY);
        if (LEVELS.includes(stored)) {
          return stored;
        }
      } catch (error) {}
      return "normal";
    };
    const saveLevel = (value) => {
      try {
        window.localStorage.setItem(LEVEL_KEY, value);
      } catch (error) {}
    };

    let level = readLevel();
    let nodes = null;
    let dataState = "idle";
    let dataPromise = null;
    let currentPanel = HOME_PANEL;
    let pendingPanel = "";

    const ensureData = () => {
      if (dataState === "ready") {
        return Promise.resolve(nodes);
      }
      if (dataState === "error") {
        return Promise.resolve(null);
      }
      if (dataPromise) {
        return dataPromise;
      }
      dataState = "loading";
      dataPromise = fetch(DATA_URL, { credentials: "omit" })
        .then((response) => {
          if (!response.ok) {
            throw new Error("CDE data request failed");
          }
          return response.json();
        })
        .then((raw) => {
          const normalized = normalizeNodes(raw);
          if (!normalized) {
            throw new Error("CDE data is empty");
          }
          nodes = normalized;
          dataState = "ready";
          return nodes;
        })
        .catch(() => {
          nodes = null;
          dataState = "error";
          return null;
        });
      return dataPromise;
    };

    const viewForPanel = (panel) => ({
      type: "experience",
      key: `cde:${panel}`,
      experienceId: "cde",
      panel,
    });
    const homeView = viewForPanel(HOME_PANEL);
    const nodePanel = (id) => `node:${encodeURIComponent(id)}`;
    const decodeNodeId = (panel) => {
      try {
        return decodeURIComponent(panel.slice(5));
      } catch (error) {
        return "";
      }
    };

    const openSite = (path) => {
      try {
        const link = document.createElement("a");
        link.href = path;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.display = "none";
        const parent = document.body || document.documentElement;
        parent.appendChild(link);
        link.click();
        link.remove();
      } catch (error) {}
    };

    const openWithData = (panel) => {
      if (dataState === "ready") {
        ctx.navigate(viewForPanel(panel));
        return;
      }
      if (dataState === "error") {
        ctx.navigate(viewForPanel("unavailable"));
        return;
      }
      pendingPanel = panel;
      ensureData().then(() => {
        if (currentPanel !== "loading" || pendingPanel !== panel) {
          return;
        }
        const next =
          dataState === "ready" ? pendingPanel : "unavailable";
        ctx.navigate(viewForPanel(next), { replace: true });
      });
      ctx.navigate(viewForPanel("loading"));
    };

    const clearNestedTimer = () => {
      if (nestedTimer) {
        window.clearTimeout(nestedTimer);
        nestedTimer = 0;
      }
    };

    const openNested = () => {
      ensureData();
      ctx.navigate(viewForPanel(NESTED_PANEL), { reset: true });
      clearNestedTimer();
      nestedTimer = window.setTimeout(() => {
        nestedTimer = 0;
        if (!ctx.isDismissed() && currentPanel === NESTED_PANEL) {
          openWithData(nodePanel("start"));
        }
      }, 3000);
    };

    const walkthroughOrder = () => {
      if (!nodes || !nodes.start) {
        return [];
      }
      return ["start", ...(nodes.start.children || [])].filter(
        (id, index, list) => nodes[id] && list.indexOf(id) === index,
      );
    };

    const walkthroughHtml = (node) => {
      if (!WALKTHROUGH) {
        return "";
      }
      const order = walkthroughOrder();
      const index = order.indexOf(node.id);
      if (index < 0) {
        return "";
      }
      const total = order.length;
      const nextId = order[index + 1];
      const next = nextId ? nodes[nextId] : null;
      const action = next ? "walkthrough-next" : "walkthrough-finish";
      const label = next
        ? `Next: ${escapeHtml(next.label)} →`
        : "Finish walkthrough";
      return `
        <div class="section-label">Walkthrough · ${index + 1} of ${total}</div>
        <div class="chips">
          <button type="button" class="chip chip-primary experience-action" data-experience-action="${action}">${label}</button>
        </div>
      `;
    };

    const avatar = "ai-ml";
    const accessory = "ai-ml";
    const levelChips = () => `
      <div class="chips" role="group" aria-label="Answer depth">
        ${LEVELS.map(
          (value) => `
            <button type="button" class="chip experience-action" data-experience-action="level:${value}" aria-pressed="${value === level}">${LEVEL_LABELS[value]}</button>
          `,
        ).join("")}
      </div>
    `;
    const answerHtml = (value) => {
      const text = asText(value);
      if (!text) {
        return `<p class="experience-copy">No answer is available at this level yet.</p>`;
      }
      return text
        .split(/\n{2,}/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map(
          (part) =>
            `<p class="experience-copy">${escapeHtml(part).replace(/\n/g, "<br>")}</p>`,
        )
        .join("");
    };
    const relatedHtml = (node) => {
      if (!nodes || !node.children.length) {
        return "";
      }
      const chips = node.children
        .map((childId) => {
          const child = nodes[childId];
          if (!child) {
            return "";
          }
          return `<button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(childId))}">${escapeHtml(child.label)}</button>`;
        })
        .filter(Boolean)
        .join("");
      return chips
        ? `<div class="section-label">Related questions</div><div class="chips">${chips}</div>`
        : "";
    };
    const sourcesHtml = (node) => {
      if (!node.sources.length) {
        return "";
      }
      const links = node.sources
        .map(
          (source) =>
            `<a class="detail-link" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)}</a>`,
        )
        .join("");
      return `<div class="section-label">Sources</div><div class="detail-links">${links}</div>`;
    };

    const renderNestedGreeting = () => ({
      html: `
        <div class="prompt">CDE, opened from Lodolite</div>
        <p class="experience-copy">I'm INDEX, the CDE guide. You came here from Lodolite Studio, so I'll start with the book's main idea and then walk through the chapters in order. You can take over at any time.</p>
        <div class="chips">
          <button type="button" class="chip chip-primary experience-action" data-experience-action="nested-start">Start the introduction</button>
          <button type="button" class="chip experience-action" data-experience-action="browse">Browse questions</button>
        </div>
      `,
      accessory,
      avatar,
    });

    const renderWalkthroughEnd = () => ({
      html: `
        <div class="prompt">Walkthrough complete</div>
        <p class="experience-copy">You've followed the book's main thread. From here you can browse the full question set, check the glossary, or open a chapter.</p>
        <div class="chips">
          <button type="button" class="chip chip-primary experience-action" data-experience-action="browse">Browse questions</button>
          <button type="button" class="chip experience-action" data-experience-action="glossary">Glossary</button>
          <button type="button" class="chip experience-action" data-experience-action="chapters">Chapter map</button>
          <button type="button" class="chip experience-action" data-experience-action="nested-start">Replay introduction</button>
        </div>
      `,
      accessory,
      avatar,
    });

    const renderHome = () => ({
      html: `
        <div class="prompt">This is CDE</div>
        <p class="experience-copy">Compiled Domain Expertise is a book about deterministic AI and compiled domain expertise: how expert judgment can become an inspectable, executable system instead of a runtime model call.</p>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="start">Start with the Big Idea</button>
          <button type="button" class="chip experience-action" data-experience-action="browse">Browse Questions</button>
          <button type="button" class="chip experience-action" data-experience-action="glossary">Glossary</button>
          <button type="button" class="chip experience-action" data-experience-action="chapters">Chapter Map</button>
          <button type="button" class="chip experience-action" data-experience-action="network">Other Projects</button>
        </div>
      `,
      accessory,
      avatar,
    });

    const renderLoading = () => ({
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">Loading CDE questions</div>
        <p class="experience-copy">Fetching the reading guide…</p>
      `,
      accessory,
      avatar,
    });

    const renderUnavailable = () => ({
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">CDE guide is offline</div>
        <p class="experience-copy">I couldn't load the question guide just now. The book itself is still available; try the glossary or chapter map, or check back in a moment.</p>
        <div class="detail-links">
          <a class="detail-link primary" href="/glossary/">Glossary</a>
          <a class="detail-link" href="/#contents">Chapter map</a>
        </div>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="retry">Try again</button>
        </div>
      `,
      accessory,
      avatar,
    });

    const renderBrowse = () => {
      if (dataState === "error") {
        return renderUnavailable();
      }
      if (dataState !== "ready" || !nodes) {
        return renderLoading();
      }
      const start = nodes.start;
      const children = start ? start.children : [];
      const chips = children
        .map((childId) => {
          const child = nodes[childId];
          if (!child) {
            return "";
          }
          return `<button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(childId))}">${escapeHtml(child.label)}</button>`;
        })
        .filter(Boolean)
        .join("");
      return {
        html: `
          <button type="button" class="back" data-action="back">← Back</button>
          <div class="prompt">Browse Questions</div>
          ${
            chips
              ? `<div class="chips">${chips}</div>`
              : `<p class="experience-copy">No questions are available yet.</p>`
          }
        `,
        accessory,
        avatar,
      };
    };

    const renderNode = (panel) => {
      if (dataState === "error") {
        return renderUnavailable();
      }
      if (dataState !== "ready" || !nodes) {
        return renderLoading();
      }
      const id = decodeNodeId(panel);
      const node = id && nodes[id];
      if (!node) {
        return {
          html: `
            <button type="button" class="back" data-action="back">← Back</button>
            <div class="prompt">Question not found</div>
            <p class="experience-copy">That question is not in this edition of the CDE guide.</p>
            <div class="chips">
              <button type="button" class="chip experience-action" data-experience-action="browse">Browse Questions</button>
            </div>
          `,
          accessory,
          avatar,
        };
      }
      const answer =
        node.answers[level] ||
        node.answers.normal ||
        node.answers.simple ||
        node.answers.deep;
      return {
        html: `
          <button type="button" class="back" data-action="back">← Back</button>
          <div class="prompt">${escapeHtml(node.title)}</div>
          ${levelChips()}
          ${answerHtml(answer)}
          ${walkthroughHtml(node)}
          ${relatedHtml(node)}
          ${sourcesHtml(node)}
        `,
        accessory,
        avatar,
      };
    };

    const render = (panel) => {
      currentPanel = panel;
      if (
        panel === HOME_PANEL ||
        panel === NESTED_PANEL ||
        panel === WALKTHROUGH_END ||
        panel === "browse" ||
        panel.startsWith("node:")
      ) {
        ctx.talkHands();
      }
      if (panel === HOME_PANEL) {
        return renderHome();
      }
      if (panel === NESTED_PANEL) {
        return renderNestedGreeting();
      }
      if (panel === WALKTHROUGH_END) {
        return renderWalkthroughEnd();
      }
      if (panel === "browse") {
        return renderBrowse();
      }
      if (panel === "loading") {
        return renderLoading();
      }
      if (panel === "unavailable") {
        return renderUnavailable();
      }
      if (panel.startsWith("node:")) {
        return renderNode(panel);
      }
      return renderHome();
    };

    const onAction = (action) => {
      clearNestedTimer();
      if (action === "home") {
        ctx.navigate(homeView, { reset: true });
        return;
      }
      if (action === "nested-start") {
        openWithData(nodePanel("start"));
        return;
      }
      if (action === "walkthrough-next") {
        const order = walkthroughOrder();
        const currentId = currentPanel.startsWith("node:")
          ? decodeNodeId(currentPanel)
          : "start";
        const index = order.indexOf(currentId);
        const nextId =
          index >= 0
            ? order[index + 1]
            : order[0];
        if (nextId) {
          openWithData(nodePanel(nextId));
        }
        return;
      }
      if (action === "walkthrough-finish") {
        ctx.navigate(viewForPanel(WALKTHROUGH_END), { reset: true });
        return;
      }
      if (action === "start") {
        openWithData(nodePanel("start"));
        return;
      }
      if (action === "browse") {
        openWithData("browse");
        return;
      }
      if (action === "glossary") {
        openSite("/glossary/");
        return;
      }
      if (action === "chapters") {
        openSite("/#contents");
        return;
      }
      if (action === "network") {
        ctx.openNetwork();
        return;
      }
      if (action === "retry") {
        dataPromise = null;
        dataState = "idle";
        nodes = null;
        openWithData("browse");
        return;
      }
      if (action.startsWith("level:")) {
        const next = action.slice(6);
        if (!LEVELS.includes(next) || next === level) {
          return;
        }
        level = next;
        saveLevel(level);
        if (currentPanel.startsWith("node:")) {
          ctx.navigate(viewForPanel(currentPanel), {
            replace: true,
          });
        }
        return;
      }
      if (action.startsWith("node:")) {
        let id = "";
        try {
          id = decodeURIComponent(action.slice(5));
        } catch (error) {
          return;
        }
        if (!id) {
          return;
        }
        ctx.navigate(viewForPanel(nodePanel(id)));
      }
    };

    return {
      id: "cde",
      eyesOnly: !IS_INDEX_EMBED,
      homeLabel: "Book intro",
      homeView,
      open() {
        if (NESTED) {
          openNested();
          return;
        }
        ensureData();
        ctx.navigate(homeView, { reset: true });
      },
      render,
      onAction,
      onHide() {
        clearNestedTimer();
      },
      mount() {
        ensureData();
        ctx.blink();
        if (NESTED && EMBED_AUTOSTART) {
          clearNestedTimer();
          nestedTimer = window.setTimeout(() => {
            nestedTimer = 0;
            if (!ctx.isDismissed()) {
              openNested();
            }
          }, 450);
        }
      },
    };
  }

  const selectExperience = (host, path) => {
    const definition = EXPERIENCE_DEFINITIONS.find((entry) =>
      entry.match({ host, path }),
    );
    return definition || null;
  };

  const loadCatalog = () =>
    fetch(CATALOG_URL, { credentials: "omit" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);

  const loadGlossary = () =>
    fetch(GLOSSARY_URL, { credentials: "omit" })
      .then((response) => (response.ok ? response.json() : null))
      .then((glossary) =>
        glossary && glossary.terms && typeof glossary.terms === "object"
          ? glossary
          : null,
      )
      .catch(() => null);

  const chip = (attributes, label, className = "chip") => {
    const attrs = Object.entries(attributes)
      .map(([name, value]) => `data-${name}="${escapeHtml(value)}"`)
      .join(" ");
    return `<button type="button" class="${className}" ${attrs}>${escapeHtml(label)}</button>`;
  };

  const normalizeTech = (item) => {
    if (typeof item === "string") {
      const label = item.trim();
      return label ? { label, term: "" } : null;
    }
    if (!item || typeof item !== "object") {
      return null;
    }
    const label =
      typeof item.label === "string" && item.label.trim()
        ? item.label.trim()
        : typeof item.term === "string"
          ? item.term.trim()
          : "";
    const term = typeof item.term === "string" ? item.term.trim() : "";
    return label ? { label, term } : null;
  };

  const techTagHtml = (item) => {
    const entry = normalizeTech(item);
    if (!entry) {
      return "";
    }
    return entry.term
      ? `<button type="button" class="tag tag-tip" data-term="${escapeHtml(entry.term)}">${escapeHtml(entry.label)}</button>`
      : `<span class="tag">${escapeHtml(entry.label)}</span>`;
  };

  const projectHtml = (project, context = {}) => {
    const media = project.media || {};
    const image = media.thumb || media.poster || "";
    const mediaHtml = image
      ? `<span class="project-media">
            <img src="${escapeHtml(image)}" alt="" loading="lazy" decoding="async">
            ${
              media.video && canHover
                ? `<video muted loop playsinline preload="none" poster="${escapeHtml(image)}" data-src="${escapeHtml(media.video)}" aria-hidden="true"></video>`
                : ""
            }
          </span>`
      : `<span class="project-media project-media-empty" aria-hidden="true"></span>`;
    const attrs = [
      `data-project="${escapeHtml(project.id)}"`,
      context.topic ? `data-topic="${escapeHtml(context.topic)}"` : "",
      context.subtopic ? `data-subtopic="${escapeHtml(context.subtopic)}"` : "",
    ]
      .filter(Boolean)
      .join(" ");
    return `
      <button type="button" class="project" ${attrs}>
        ${mediaHtml}
        <span class="project-body">
          <span class="project-title">${escapeHtml(project.title)}${project.live ? ' <span class="live">Live</span>' : ""}</span>
          <span class="project-desc">${escapeHtml(project.tagline)}</span>
        </span>
      </button>
    `;
  };

  const projectDetailHtml = (project, context = {}) => {
    const links = project.links || {};
    const media = project.media || {};
    const poster = media.poster || media.thumb;
    const mediaHtml = media.video
      ? `<div class="detail-media">
          ${poster ? `<img class="detail-poster" src="${escapeHtml(poster)}" alt="" loading="lazy" decoding="async">` : ""}
          <video controls autoplay muted loop playsinline preload="none" poster="${escapeHtml(poster || "")}" src="${escapeHtml(media.video)}"></video>
        </div>`
      : poster
        ? `<div class="detail-media"><img src="${escapeHtml(poster)}" alt="" loading="lazy"></div>`
        : "";
    const tech = (Array.isArray(project.tech) ? project.tech : [])
      .map(techTagHtml)
      .filter(Boolean)
      .join("");
    const embed = EMBED_PROJECTS[project.id];
    const linkHtml = [
      embed
        ? `<button type="button" class="detail-link primary" data-embed-project="${escapeHtml(project.id)}">Open live demo</button>
          <a class="detail-link" href="${escapeHtml(embed.url)}" target="_blank" rel="noopener noreferrer">Open in a new tab</a>`
        : links.live
          ? `<a class="detail-link primary" href="${escapeHtml(links.live)}" target="_blank" rel="noopener noreferrer">Open live demo</a>`
          : "",
      links.github
        ? `<a class="detail-link" href="${escapeHtml(links.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
        : "",
      links.livive
        ? `<a class="detail-link" href="${escapeHtml(links.livive)}" target="_blank" rel="noopener noreferrer">Livive</a>`
        : "",
      links.grail
        ? `<a class="detail-link" href="${escapeHtml(links.grail)}" target="_blank" rel="noopener noreferrer">GRAIL</a>`
        : "",
    ]
      .filter(Boolean)
      .join("");
    return `
      <button type="button" class="back" data-action="back">← Back</button>
      ${mediaHtml}
      <div class="prompt detail-title">${escapeHtml(project.title)}</div>
      <p class="detail-tagline">${escapeHtml(project.tagline)}</p>
      <p class="detail-tldr">${escapeHtml(project.tldr || project.tagline)}</p>
      ${tech ? `<div class="tech">${tech}</div>` : ""}
      ${linkHtml ? `<div class="detail-links">${linkHtml}</div>` : ""}
    `;
  };

  const start = () => {
    if (document.getElementById("idx-agent")) {
      return;
    }
    window.__IDX_AGENT__ = true;

    const reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const transitionMs = reduceMotion ? 0 : 500;
    const baseAvatarShapeKey = avatarShapeKey();
    const experienceDefinition = selectExperience(
      location.hostname,
      location.pathname,
    );
    const eyesOnlyEntry = Boolean(
      experienceDefinition && experienceDefinition.eyesOnly,
    );
    const initialAvatarShape = sampleAvatarShape(
      AVATAR_SHAPES[baseAvatarShapeKey],
    );
    const avatarShape = avatarShapeMarkup(initialAvatarShape);

    const host = document.createElement("div");
    host.id = "idx-agent";
    if (IS_INDEX_EMBED) {
      host.setAttribute("data-embedded", "");
    }
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          position: fixed;
          right: max(1rem, env(safe-area-inset-right));
          bottom: max(1rem, env(safe-area-inset-bottom));
          z-index: 999999;
          display: block;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }
        .wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: .5rem;
        }
        [data-category="games"] {
          --cat-accent: #f59e0b;
          --cat-edge: #b45309;
          --cat-glow: rgba(245, 158, 11, .35);
          --cat-soft: rgba(245, 158, 11, .13);
        }
        [data-category="ai-ml"] {
          --cat-accent: #06b6d4;
          --cat-edge: #0e7490;
          --cat-glow: rgba(6, 182, 212, .35);
          --cat-soft: rgba(6, 182, 212, .13);
        }
        [data-category="vision-kinematics"] {
          --cat-accent: #a855f7;
          --cat-edge: #7e22ce;
          --cat-glow: rgba(168, 85, 247, .35);
          --cat-soft: rgba(168, 85, 247, .13);
        }
        [data-category="language-learning"] {
          --cat-accent: #f43f5e;
          --cat-edge: #be123c;
          --cat-glow: rgba(244, 63, 94, .35);
          --cat-soft: rgba(244, 63, 94, .13);
        }
        [data-category="dev-tools"] {
          --cat-accent: #10b981;
          --cat-edge: #047857;
          --cat-glow: rgba(16, 185, 129, .35);
          --cat-soft: rgba(16, 185, 129, .13);
        }
        [data-category="education"] {
          --cat-accent: #eab308;
          --cat-edge: #a16207;
          --cat-glow: rgba(234, 179, 8, .35);
          --cat-soft: rgba(234, 179, 8, .13);
        }
        [data-category="game"] {
          --cat-accent: #facc15;
          --cat-edge: #a16207;
          --cat-glow: rgba(250, 204, 21, .38);
          --cat-soft: rgba(250, 204, 21, .15);
        }
        [data-category="web-apps"] {
          --cat-accent: #6366f1;
          --cat-edge: #4338ca;
          --cat-glow: rgba(99, 102, 241, .35);
          --cat-soft: rgba(99, 102, 241, .13);
        }
        [data-category="infrastructure"] {
          --cat-accent: #38bdf8;
          --cat-edge: #0369a1;
          --cat-glow: rgba(56, 189, 248, .35);
          --cat-soft: rgba(56, 189, 248, .13);
        }
        .bubble-content[data-category] .chip[aria-pressed="true"] {
          border-color: var(--cat-accent, #64748b);
          background: var(--cat-soft, #eef2f7);
          color: var(--cat-edge, #334155);
        }
        .bubble-shell {
          position: relative;
        }
        .bubble-home {
          position: absolute;
          top: .55rem;
          right: .55rem;
          z-index: 3;
          display: inline-flex;
          align-items: center;
          gap: .3rem;
          padding: .28rem .58rem;
          border: 1px solid var(--cat-glow, #d1d5db);
          border-radius: 999px;
          background: linear-gradient(#ffffff, #f8fafc);
          box-shadow: 0 1px 3px rgba(15, 23, 42, .12);
          color: var(--cat-edge, #475569);
          font: inherit;
          font-size: .75rem;
          font-weight: 600;
          cursor: pointer;
          transition:
            border-color 120ms ease,
            color 120ms ease,
            box-shadow 120ms ease,
            transform 120ms ease;
        }
        .bubble-home:hover,
        .bubble-home:focus-visible {
          transform: translateY(-1px);
          border-color: var(--cat-accent, #2563eb);
          color: var(--cat-edge, #1d4ed8);
          box-shadow: 0 3px 8px var(--cat-soft, rgba(37, 99, 235, .15));
          outline: none;
        }
        .bubble-home[hidden] {
          display: none;
        }
        .game-note {
          max-width: min(18rem, calc(100vw - 2rem));
          padding: .55rem .7rem;
          border: 1px solid #d1d5db;
          border-radius: .7rem;
          background: #fff;
          box-shadow: 0 10px 24px rgba(15, 23, 42, .18);
          color: #111827;
          font-size: .86rem;
          line-height: 1.4;
          text-align: left;
        }
        .game-note[hidden] {
          display: none;
        }
        .game-note-action {
          margin-left: .35rem;
          padding: 0;
          border: 0;
          background: none;
          color: #2563eb;
          font: inherit;
          font-weight: 600;
          text-decoration: underline;
          cursor: pointer;
        }
        .game-note-action[hidden] {
          display: none;
        }
        .bubble {
          box-sizing: border-box;
          max-width: min(34rem, calc(100vw - 2rem));
          max-height: min(82vh, 46rem);
          overflow: auto;
          overscroll-behavior: contain;
          padding: .7rem .9rem;
          border: 1px solid #d1d5db;
          border-radius: .9rem;
          background: #fff;
          color: #111827;
          box-shadow: 0 12px 30px rgba(15, 23, 42, .18);
          font-size: 1.05rem;
          line-height: 1.45;
          opacity: 0;
          transition: opacity 500ms steps(10, end);
        }
        .bubble.is-visible {
          opacity: 1;
        }
        .bubble[hidden] {
          display: none;
        }
        .bubble-content {
          display: block;
          min-width: 0;
        }
        .idx-hint {
          color: ${HINT_COLOR};
          font-weight: 600;
        }
        .prompt {
          margin: 0 0 .5rem;
          font-weight: 600;
        }
        .chips {
          display: flex;
          flex-wrap: wrap;
          gap: .35rem;
        }
        .chip {
          font: inherit;
          font-size: .92rem;
          line-height: 1.2;
          padding: .32rem .62rem;
          border: 1px solid #d1d5db;
          border-radius: 999px;
          background: #fff;
          color: #111827;
          cursor: pointer;
        }
        .chip:hover,
        .chip:focus-visible {
          border-color: #2563eb;
          color: #2563eb;
          outline: none;
        }
        .chip-primary {
          border-color: #2563eb;
          background: #2563eb;
          color: #fff;
          font-weight: 600;
        }
        .chip-primary:hover,
        .chip-primary:focus-visible {
          background: #1d4ed8;
          border-color: #1d4ed8;
          color: #fff;
        }
        .chip-timer {
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }
        .chip-timer::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 0;
          border-radius: inherit;
          background: linear-gradient(
            90deg,
            rgba(37, 99, 235, .32),
            rgba(96, 165, 250, .26)
          );
          transform: scaleX(0);
          transform-origin: left center;
          animation: idx-tour-fill var(--tour-duration, 6000ms) linear forwards;
          animation-delay: var(--tour-delay, 0ms);
          animation-play-state: var(--tour-state, running);
          pointer-events: none;
        }
        .chip-timer .chip-label {
          position: relative;
          z-index: 1;
        }
        @keyframes idx-tour-fill {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .tour-controls,
        .tour-next {
          margin-top: .6rem;
        }
        .tour-next + .section-label,
        .tour-controls + .section-label {
          margin-top: .75rem;
        }
        .chip-topic {
          display: inline-flex;
          align-items: center;
          gap: .5rem;
          padding: .58rem .95rem;
          border-color: var(--cat-glow, #c7d2e5);
          border-radius: .65rem;
          background: linear-gradient(#ffffff, var(--cat-soft, #eef3fb));
          box-shadow:
            0 1px 2px rgba(15, 23, 42, .08),
            inset 0 1px 0 #fff;
          font-size: 1rem;
          font-weight: 600;
          transition:
            transform 120ms ease,
            border-color 120ms ease,
            box-shadow 120ms ease,
            color 120ms ease;
        }
        .chip-topic::before {
          content: "";
          width: .55rem;
          height: .55rem;
          flex: 0 0 auto;
          border-radius: 50%;
          background: var(--cat-accent, #94a3b8);
          box-shadow: 0 0 6px var(--cat-glow, transparent);
        }
        .chip-topic:hover,
        .chip-topic:focus-visible {
          transform: translateY(-1px);
          border-color: var(--cat-accent, #2563eb);
          color: var(--cat-edge, #2563eb);
          box-shadow:
            0 4px 10px var(--cat-soft, rgba(37, 99, 235, .16)),
            inset 0 1px 0 #fff;
        }
        .chip-topic:active {
          transform: translateY(0);
          box-shadow:
            0 1px 2px rgba(15, 23, 42, .12),
            inset 0 1px 2px rgba(15, 23, 42, .08);
        }
        .topic-accordion {
          display: grid;
          gap: .4rem;
        }
        .topic-row {
          width: 100%;
          justify-content: flex-start;
          text-align: left;
        }
        .topic-row .topic-chevron {
          margin-left: auto;
          font-size: 1.1rem;
          line-height: 1;
          opacity: .55;
          transition: transform 120ms ease;
        }
        .topic-row.is-open {
          box-shadow:
            0 4px 10px var(--cat-soft, rgba(37, 99, 235, .16)),
            inset 0 1px 0 #fff;
        }
        .topic-close {
          font-size: 1.25rem;
          opacity: .7;
        }
        .topic-filters {
          display: flex;
          flex-wrap: wrap;
          gap: .35rem;
          margin: .55rem 0 .2rem;
        }
        .chip-filter {
          font-size: .84rem;
          padding: .26rem .58rem;
        }
        .topic-empty {
          margin: .5rem 0;
          color: #6b7280;
          font-size: .92rem;
        }
        .bubble-content[data-category] .chip:not(.chip-topic):hover,
        .bubble-content[data-category] .chip:not(.chip-topic):focus-visible {
          border-color: var(--cat-accent);
          background: var(--cat-soft);
          color: var(--cat-edge);
        }
        .bubble-content[data-category] .back {
          color: var(--cat-edge);
        }
        .bubble-content[data-category] .back:hover,
        .bubble-content[data-category] .back:focus-visible {
          border-color: var(--cat-accent);
          box-shadow:
            0 4px 10px var(--cat-soft),
            inset 0 1px 0 #fff;
        }
        .bubble-content[data-category] .section-label {
          color: var(--cat-edge);
        }
        .bubble-content[data-category] .project:hover,
        .bubble-content[data-category] .project:focus-visible {
          border-color: var(--cat-accent);
          box-shadow: 0 4px 12px var(--cat-soft);
        }
        .bubble-content[data-category] .project:hover .project-title,
        .bubble-content[data-category] .project:focus-visible .project-title {
          color: var(--cat-edge);
        }
        .bubble-content[data-category] .detail-link:hover,
        .bubble-content[data-category] .detail-link:focus-visible {
          border-color: var(--cat-accent);
          color: var(--cat-edge);
        }
        .bubble-content[data-category] .detail-link.primary {
          border-color: var(--cat-edge);
          background: var(--cat-edge);
        }
        .bubble-content[data-category] .tag-tip:hover,
        .bubble-content[data-category] .tag-tip:focus-visible,
        .bubble-content[data-category] .tag-tip[aria-describedby] {
          border-color: var(--cat-accent);
          color: var(--cat-edge);
        }
        .topic-summary {
          margin: 0 0 .7rem;
          padding-left: .65rem;
          border-left: 3px solid var(--cat-accent, #e5e7eb);
          color: #4b5563;
          font-size: .95rem;
          line-height: 1.45;
        }
        .experience-copy {
          margin: 0 0 .75rem;
          color: #4b5563;
          font-size: .96rem;
          line-height: 1.5;
        }
        .experience-list {
          margin: 0 0 .85rem 1.1rem;
          padding: 0;
          color: #4b5563;
          font-size: .94rem;
          line-height: 1.45;
        }
        .experience-list li {
          margin: .2rem 0;
        }
        .experience-form {
          display: flex;
          gap: .4rem;
          margin: 0 0 .8rem;
        }
        .experience-input {
          min-width: 0;
          flex: 1;
          padding: .45rem .6rem;
          border: 1px solid #d1d5db;
          border-radius: .55rem;
          background: #fff;
          color: #111827;
          font: inherit;
          font-size: .9rem;
        }
        .experience-input:focus {
          outline: 2px solid #2563eb;
          outline-offset: 1px;
        }
        .back {
          display: inline-flex;
          align-items: center;
          gap: .35rem;
          margin: 0 0 .55rem;
          padding: .38rem .72rem;
          border: 1px solid #cbd5e1;
          border-radius: .55rem;
          background: linear-gradient(#ffffff, #f1f5fb);
          box-shadow:
            0 1px 2px rgba(15, 23, 42, .08),
            inset 0 1px 0 #fff;
          color: #1d4ed8;
          font: inherit;
          font-size: .88rem;
          font-weight: 600;
          cursor: pointer;
          transition:
            transform 120ms ease,
            border-color 120ms ease,
            box-shadow 120ms ease,
            color 120ms ease;
        }
        .back:hover,
        .back:focus-visible {
          transform: translateY(-1px);
          border-color: #2563eb;
          box-shadow:
            0 4px 10px rgba(37, 99, 235, .15),
            inset 0 1px 0 #fff;
          outline: none;
        }
        .back:active {
          transform: translateY(0);
          box-shadow:
            0 1px 2px rgba(15, 23, 42, .1),
            inset 0 1px 2px rgba(15, 23, 42, .06);
        }
        .section-label {
          margin: .7rem 0 .25rem;
          color: #6b7280;
          font-size: .78rem;
          font-weight: 600;
          letter-spacing: .06em;
          text-transform: uppercase;
        }
        .projects {
          display: grid;
          gap: .4rem;
          margin-top: .5rem;
        }
        .project {
          display: flex;
          align-items: flex-start;
          gap: .55rem;
          width: 100%;
          padding: .45rem;
          border: 1px solid #e5e7eb;
          border-radius: .55rem;
          background: #fff;
          color: inherit;
          font: inherit;
          text-align: left;
          cursor: pointer;
        }
        .project:hover,
        .project:focus-visible {
          border-color: #2563eb;
          outline: none;
        }
        .project-media {
          position: relative;
          flex: 0 0 116px;
          width: 116px;
          height: 72px;
          overflow: hidden;
          border-radius: .35rem;
          background: #e5e7eb;
        }
        .project-media img,
        .project-media video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: opacity 150ms ease;
        }
        .project-media video {
          opacity: 0;
        }
        .project.is-playing .project-media video {
          opacity: 1;
        }
        .project.is-playing .project-media img {
          opacity: 0;
        }
        .project-body {
          min-width: 0;
          flex: 1;
        }
        .project-title {
          display: block;
          font-size: 1rem;
          font-weight: 600;
        }
        .project-desc {
          display: block;
          margin-top: .15rem;
          color: #6b7280;
          font-size: .9rem;
          line-height: 1.4;
        }
        .detail-media {
          position: relative;
          aspect-ratio: 16 / 10;
          margin: .35rem 0 .6rem;
          overflow: hidden;
          border-radius: .5rem;
          background: #000;
        }
        .detail-media img,
        .detail-media video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .detail-media video {
          opacity: 0;
          transition: opacity 180ms ease;
        }
        .detail-media.is-playing video {
          opacity: 1;
        }
        .detail-title {
          margin-bottom: .25rem;
          font-size: 1.2rem;
        }
        .detail-tagline {
          margin: 0 0 .5rem;
          color: #4b5563;
          font-size: .96rem;
          font-weight: 600;
        }
        .detail-tldr {
          margin: 0 0 .5rem;
          font-size: .96rem;
        }
        .term-summary {
          margin: 0 0 .55rem;
          color: #4b5563;
          font-size: .94rem;
        }
        .term-docs {
          display: inline-block;
          margin: .1rem 0 .2rem;
        }
        .term-empty {
          margin: .5rem 0 0;
          color: #6b7280;
          font-size: .9rem;
        }
        .tech {
          display: flex;
          flex-wrap: wrap;
          gap: .25rem;
          margin: .45rem 0;
        }
        .tag {
          padding: .16rem .48rem;
          border: 1px solid #e5e7eb;
          border-radius: 999px;
          background: #f9fafb;
          color: #4b5563;
          font-size: .78rem;
        }
        .tag-tip {
          margin: 0;
          font-family: inherit;
          font-size: .78rem;
          line-height: inherit;
          text-align: left;
          cursor: help;
        }
        .tag-tip:hover,
        .tag-tip:focus-visible,
        .tag-tip[aria-describedby] {
          border-color: #2563eb;
          background: #fff;
          color: #2563eb;
          outline: none;
        }
        .tip {
          position: fixed;
          z-index: 10;
          top: 0;
          left: 0;
          display: block;
          max-width: min(16rem, calc(100vw - 1rem));
          padding: .5rem .6rem;
          border: 1px solid #d1d5db;
          border-radius: .55rem;
          background: #fff;
          color: #111827;
          box-shadow: 0 10px 24px rgba(15, 23, 42, .18);
          font-size: .84rem;
          line-height: 1.4;
          text-align: left;
        }
        .tip[hidden] {
          display: none;
        }
        .tip-label {
          display: block;
          font-size: .9rem;
          font-weight: 600;
        }
        .tip-summary {
          margin: .15rem 0 0;
          color: #4b5563;
        }
        .tip-summary[hidden] {
          display: none;
        }
        .tip-link {
          display: inline-block;
          margin-top: .25rem;
          color: #2563eb;
          font-weight: 600;
          text-decoration: none;
        }
        .tip-link:hover,
        .tip-link:focus-visible {
          text-decoration: underline;
          outline: none;
        }
        .tip-link[hidden] {
          display: none;
        }
        .detail-links {
          display: flex;
          flex-wrap: wrap;
          gap: .35rem;
          margin-top: .55rem;
        }
        .detail-link {
          padding: .35rem .65rem;
          border: 1px solid #d1d5db;
          border-radius: 999px;
          color: #2563eb;
          font-size: .88rem;
          font-weight: 600;
          text-decoration: none;
        }
        .detail-link:hover,
        .detail-link:focus-visible {
          border-color: #2563eb;
          outline: none;
        }
        button.detail-link {
          font-family: inherit;
          font-size: .88rem;
          font-weight: 600;
          cursor: pointer;
        }
        .detail-link.primary {
          background: #2563eb;
          border-color: #2563eb;
          color: #fff;
        }
        .live {
          display: inline-block;
          margin-left: .35rem;
          padding: .05rem .35rem;
          border-radius: 999px;
          background: #dcfce7;
          color: #166534;
          font-size: .74rem;
          font-weight: 600;
          vertical-align: middle;
        }
        .avatar-body-group {
          transform-box: fill-box;
          transform-origin: center;
          transform: rotate(var(--avatar-angle, 0deg));
          transition:
            transform 380ms cubic-bezier(.3, .7, .2, 1),
            opacity 260ms ease;
        }
        .avatar-body {
          fill: var(--avatar-base, #c6cfdb);
          stroke: var(--avatar-edge, #a4b1c3);
          transition:
            fill 600ms ease,
            stroke 600ms ease;
        }
        .avatar-frame {
          fill: none;
          stroke: url(#idx-avatar-frame);
        }
        .eyes {
          transform: translate(var(--eye-x, 0px), var(--eye-y, 0px));
          transition: transform 200ms ease;
        }
        .eye {
          transform-box: fill-box;
          transform-origin: center;
          transition: transform 120ms ease;
        }
        .eye.is-blinking {
          transform: scaleY(.12);
        }
        .eye.is-squint {
          transform: scaleY(.35);
        }
        .eye.is-wink {
          transform: scaleY(.2);
        }
        .eye.is-raised {
          transform: translateY(-1px) scale(1.18);
        }
        .accessory {
          opacity: 0;
          transition: opacity 200ms ease;
          filter: drop-shadow(0 1px 1px rgba(15, 23, 42, .22));
        }
        .accessory.show {
          opacity: 1;
        }
        .hands {
          opacity: 0;
          pointer-events: none;
          filter: drop-shadow(0 1px 2px rgba(15, 23, 42, .22));
        }
        .hand {
          transform-box: fill-box;
          transform-origin: center;
        }
        .controller {
          opacity: 0;
          transition: opacity 180ms ease;
          pointer-events: none;
          filter: drop-shadow(0 2px 2px rgba(15, 23, 42, .28));
        }
        .mascot.is-driving .controller {
          opacity: 1;
        }
        .controller-body {
          transform-box: fill-box;
          transform-origin: center;
        }
        .mouth {
          opacity: 0;
          transition: opacity 180ms ease;
        }
        .mascot.is-driving .mouth {
          opacity: 1;
        }
        .mouth-line,
        .mouth-smirk {
          transform-box: fill-box;
          transform-origin: center;
        }
        .mouth-smirk {
          opacity: 0;
        }
        .mascot.is-driving .mouth-line {
          animation: idx-mouth-line 2.8s ease-in-out infinite;
        }
        .mascot.is-driving .mouth-smirk {
          animation: idx-mouth-smirk 2.8s ease-in-out infinite;
        }
        @keyframes idx-mouth-line {
          0%,
          55%,
          100% {
            opacity: 1;
            transform: scaleY(1) translateY(0);
          }
          65%,
          82% {
            opacity: 0;
            transform: scaleY(.7) translateY(.4px);
          }
          88% {
            opacity: 1;
            transform: scaleY(.75) translateY(.2px);
          }
        }
        @keyframes idx-mouth-smirk {
          0%,
          55%,
          100% {
            opacity: 0;
            transform: scaleX(1);
          }
          60%,
          90% {
            opacity: 1;
            transform: scaleX(1.05) translateY(-.2px);
          }
        }
        .mascot {
          --avatar-base: #c6cfdb;
          --avatar-edge: #a4b1c3;
          --avatar-glow: rgba(15, 23, 42, .2);
          width: 104px;
          height: 104px;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          filter: drop-shadow(0 6px 10px var(--avatar-glow));
          transition:
            filter 600ms ease,
            transform 160ms ease;
        }
        .mascot:hover {
          transform: translateY(-1px) scale(1.02);
        }
        .mascot:active {
          transform: translateY(0) scale(.99);
        }
        :host([data-embedded]) .mascot {
          scale: .6;
          transform-origin: bottom right;
        }
        .mascot.is-eyes-only {
          filter: none;
        }
        .mascot.is-eyes-only .avatar-body-group,
        .mascot.is-eyes-only .accessory {
          opacity: 0;
        }
        .mascot.is-eyes-only .eyes {
          filter: drop-shadow(0 0 3px rgba(255, 255, 255, .5));
        }
        .mascot:focus-visible {
          outline: 2px solid #2563eb;
          outline-offset: 3px;
          border-radius: 50%;
        }
        svg {
          display: block;
          width: 100%;
          height: 100%;
          overflow: visible;
        }
        @media (prefers-reduced-motion: reduce) {
          .bubble {
            transition: none;
          }
          .eyes,
          .eye,
          .accessory,
          .avatar-body-group,
          .avatar-body,
          .avatar-frame,
          .controller,
          .mouth,
          .mascot {
            transition: none;
          }
          .mascot.is-driving .mouth-line,
          .mascot.is-driving .mouth-smirk {
            animation: none;
          }
        }
      </style>
      <div class="wrap">
        <div class="game-note" role="status" aria-live="polite" hidden>
          <span class="game-note-text"></span>
          <button class="game-note-action" type="button" hidden></button>
        </div>
        <div class="bubble-shell">
          <div class="bubble" role="status" aria-live="polite" hidden>
            <div class="bubble-content"></div>
          </div>
          <button class="bubble-home" type="button" data-action="home"
            title="Back to topics" aria-label="Back to topics" hidden>
            <span aria-hidden="true">↺</span> Start over
          </button>
        </div>
        <button class="mascot" type="button" aria-label="INDEX, network assistant">
          <svg viewBox="0 0 52 52" aria-hidden="true" focusable="false">
            <defs>
              <radialGradient id="idx-avatar-gloss" cx="34%" cy="28%" r="72%">
                <stop offset="0" stop-color="#fff" stop-opacity=".62"></stop>
                <stop offset=".55" stop-color="#fff" stop-opacity=".16"></stop>
                <stop offset="1" stop-color="#fff" stop-opacity="0"></stop>
              </radialGradient>
              <linearGradient id="idx-avatar-shade" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stop-color="#0f172a" stop-opacity=".22"></stop>
                <stop offset=".7" stop-color="#0f172a" stop-opacity="0"></stop>
              </linearGradient>
              <linearGradient id="idx-avatar-frame" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity=".9"></stop>
                <stop offset=".55" stop-color="#fff" stop-opacity=".25"></stop>
                <stop offset="1" stop-color="#0f172a" stop-opacity=".2"></stop>
              </linearGradient>
              <linearGradient id="idx-avatar-ink" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#111827"></stop>
                <stop offset="1" stop-color="#334155"></stop>
              </linearGradient>
              <radialGradient id="idx-avatar-hand" cx="34%" cy="30%" r="72%">
                <stop offset="0" stop-color="#f8fafc"></stop>
                <stop offset=".58" stop-color="#cbd5e1"></stop>
                <stop offset="1" stop-color="#94a3b8"></stop>
              </radialGradient>
            </defs>
            <g class="avatar-body-group">
              ${avatarShape.body}
              ${avatarShape.shade}
              ${avatarShape.gloss}
              ${avatarShape.frame}
            </g>
            <g class="eyes">
              <g class="eye eye-left"><circle cx="20" cy="26" r="2.6" fill="#0a0b0e"></circle></g>
              <g class="eye eye-right"><circle cx="32" cy="26" r="2.6" fill="#0a0b0e"></circle></g>
            </g>
            <g id="idx-accessory" class="accessory"></g>
            <g class="mouth" aria-hidden="true">
              <path class="mouth-line" d="M21.5 32.5 Q26 34.5 30.5 32.5" fill="none" stroke="#0a0b0e" stroke-width="1.5" stroke-linecap="round"></path>
              <path class="mouth-smirk" d="M22 33 Q26 30.8 30 32.2" fill="none" stroke="#0a0b0e" stroke-width="1.5" stroke-linecap="round"></path>
            </g>
            <g class="hands" aria-hidden="true">
              <g class="hand hand-left"><circle cx="22" cy="39" r="5.4" fill="url(#idx-avatar-hand)" stroke="#64748b" stroke-width="1"></circle></g>
              <g class="hand hand-right"><circle cx="30" cy="39" r="5.4" fill="url(#idx-avatar-hand)" stroke="#64748b" stroke-width="1"></circle></g>
            </g>
            <g id="idx-controller" class="controller" aria-hidden="true">
              <g transform="translate(12 34.5) scale(1.6)">
                <g class="controller-body">
                  <rect x="0" y="0" width="16" height="9" rx="4" fill="url(#idx-avatar-ink)"></rect>
                  <rect x="2.5" y="2.5" width="2.5" height="4" rx=".8" fill="#f8fafc"></rect>
                  <rect x="1.25" y="3.75" width="5" height="1.5" rx=".7" fill="#f8fafc"></rect>
                  <circle cx="12" cy="3.5" r="1.5" fill="#f8fafc"></circle>
                  <circle cx="14.5" cy="6" r="1.5" fill="#f8fafc"></circle>
                </g>
              </g>
            </g>
          </svg>
        </button>
      </div>
      <div id="idx-glossary-tip" class="tip" role="tooltip" hidden>
        <span class="tip-label"></span>
        <p class="tip-summary"></p>
        <a class="tip-link" target="_blank" rel="noopener noreferrer">Official docs ↗</a>
      </div>
    `;

    document.body.appendChild(host);
    const stagedAvatar = document.getElementById("idx-avatar-stage");
    if (stagedAvatar) {
      stagedAvatar.remove();
    }

    const bubble = shadow.querySelector(".bubble");
    const bubbleShell = shadow.querySelector(".bubble-shell");
    const homeButton = shadow.querySelector(".bubble-home");
    const content = shadow.querySelector(".bubble-content");
    const mascot = shadow.querySelector(".mascot");
    if (eyesOnlyEntry) {
      mascot.classList.add("is-eyes-only");
    }
    const eyes = shadow.querySelector(".eyes");
    const accessory = shadow.querySelector("#idx-accessory");
    const tip = shadow.querySelector(".tip");
    const tipLabel = shadow.querySelector(".tip-label");
    const tipSummary = shadow.querySelector(".tip-summary");
    const tipLink = shadow.querySelector(".tip-link");
    const gameNote = shadow.querySelector(".game-note");
    const gameNoteText = shadow.querySelector(".game-note-text");
    const gameNoteAction = shadow.querySelector(".game-note-action");
    const eyeElements = Array.from(shadow.querySelectorAll(".eye"));
    const controllerBody = shadow.querySelector(".controller-body");
    const hands = shadow.querySelector(".hands");
    const handLeft = shadow.querySelector(".hand-left");
    const handRight = shadow.querySelector(".hand-right");
    const avatarBody = shadow.querySelector(".avatar-body");
    const avatarShade = shadow.querySelector(".avatar-shade");
    const avatarGloss = shadow.querySelector(".avatar-gloss");
    const avatarFrame = shadow.querySelector(".avatar-frame");

    let gameNoteTimer = 0;
    let gameNoteHandler = null;
    const hideGameNote = () => {
      if (gameNoteTimer) {
        window.clearTimeout(gameNoteTimer);
        gameNoteTimer = 0;
      }
      gameNoteHandler = null;
      gameNote.hidden = true;
      gameNoteText.textContent = "";
      gameNoteAction.hidden = true;
      gameNoteAction.textContent = "";
    };
    const showGameNote = (text, actionLabel = "", action = null, timeout = 9000) => {
      if (gameNoteTimer) {
        window.clearTimeout(gameNoteTimer);
      }
      gameNoteText.textContent = text;
      gameNoteHandler = action;
      if (actionLabel && action) {
        gameNoteAction.textContent = actionLabel;
        gameNoteAction.hidden = false;
      } else {
        gameNoteAction.hidden = true;
        gameNoteAction.textContent = "";
      }
      gameNote.hidden = false;
      gameNoteTimer = window.setTimeout(hideGameNote, timeout);
    };
    gameNoteAction.addEventListener("click", (event) => {
      event.stopPropagation();
      const action = gameNoteHandler;
      hideGameNote();
      if (action) {
        action();
      }
    });

    let controllerAnim = null;
    const animateController = (frames, duration = 260) => {
      if (!controllerBody || typeof controllerBody.animate !== "function") {
        return;
      }
      if (controllerAnim) {
        controllerAnim.cancel();
      }
      controllerAnim = controllerBody.animate(frames, {
        duration,
        easing: "ease-in-out",
      });
      controllerAnim.finished
        .then(() => {
          controllerAnim = null;
        })
        .catch(() => {});
    };
    const setDriving = (active) => {
      mascot.classList.toggle("is-driving", Boolean(active));
      if (!active) {
        if (controllerAnim) {
          controllerAnim.cancel();
          controllerAnim = null;
        }
        if (controllerBody) {
          controllerBody.style.transform = "";
        }
      }
    };
    const controllerMove = (direction) => {
      const dx =
        direction === "left" ? -2.6 : direction === "right" ? 2.6 : 0;
      const dy =
        direction === "up" ? -2.2 : direction === "down" ? 2.2 : 0;
      const angle =
        direction === "left" ? -10 : direction === "right" ? 10 : 0;
      animateController([
        { transform: "translate(0px, 0px) rotate(0deg)" },
        {
          transform: `translate(${dx}px, ${dy}px) rotate(${angle}deg) scale(1.04)`,
        },
        { transform: "translate(0px, 0px) rotate(0deg)" },
      ]);
    };
    const controllerPress = () => {
      animateController(
        [
          { transform: "translate(0px, 0px) scale(1)" },
          { transform: "translate(0px, 1.8px) scale(1.12)" },
          { transform: "translate(0px, 0px) scale(1)" },
        ],
        220,
      );
    };

    let handAnimations = [];
    const talkHands = () => {
      if (reduceMotion || !hands || !handLeft || !handRight) {
        return;
      }
      handAnimations.forEach((animation) => {
        try {
          animation.cancel();
        } catch (error) {}
      });
      handAnimations = [];
      const duration = 2700;
      handAnimations.push(
        hands.animate(
          [
            { opacity: 0, offset: 0 },
            { opacity: 1, offset: 0.08 },
            { opacity: 1, offset: 0.82 },
            { opacity: 0, offset: 1 },
          ],
          { duration, easing: "ease-in-out" },
        ),
        handLeft.animate(
          [
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0 },
            { transform: "translate(-4px, 2px) rotate(-5deg)", offset: 0.16 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0.32 },
            { transform: "translate(-1px, -4px) rotate(-2deg)", offset: 0.46 },
            { transform: "translate(-6px, -3px) rotate(-13deg)", offset: 0.62 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0.82 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 1 },
          ],
          { duration, easing: "ease-in-out" },
        ),
        handRight.animate(
          [
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0.22 },
            { transform: "translate(4px, 2px) rotate(5deg)", offset: 0.36 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0.5 },
            { transform: "translate(6px, -3px) rotate(13deg)", offset: 0.7 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 0.88 },
            { transform: "translate(0px, 0px) rotate(0deg)", offset: 1 },
          ],
          { duration, easing: "ease-in-out" },
        ),
      );
      const finished = handAnimations[0];
      finished.finished
        .then(() => {
          if (hands) {
            hands.style.opacity = "";
          }
        })
        .catch(() => {});
    };

    let currentAvatarOuter = initialAvatarShape.outer.map((point) => [
      ...point,
    ]);
    let currentAvatarFrame = initialAvatarShape.frame.map((point) => [
      ...point,
    ]);
    let avatarShapeFrame = 0;

    const applyAvatarShape = (outer, frame) => {
      const outerPoints = pointsString(outer);
      const framePoints = pointsString(frame);
      if (avatarBody) {
        avatarBody.setAttribute("points", outerPoints);
      }
      if (avatarShade) {
        avatarShade.setAttribute("points", outerPoints);
      }
      if (avatarGloss) {
        avatarGloss.setAttribute("points", outerPoints);
      }
      if (avatarFrame) {
        avatarFrame.setAttribute("points", framePoints);
      }
    };

    const tweenAvatarShape = (key) => {
      const target = sampleAvatarShape(
        AVATAR_SHAPES[key] || AVATAR_SHAPES.diamond,
      );
      if (avatarShapeFrame) {
        window.cancelAnimationFrame(avatarShapeFrame);
        avatarShapeFrame = 0;
      }
      const fromOuter = currentAvatarOuter.map((point) => [...point]);
      const fromFrame = currentAvatarFrame.map((point) => [...point]);
      if (reduceMotion || typeof window.requestAnimationFrame !== "function") {
        currentAvatarOuter = target.outer;
        currentAvatarFrame = target.frame;
        applyAvatarShape(currentAvatarOuter, currentAvatarFrame);
        return;
      }
      const started = performance.now();
      const duration = 320;
      const step = (now) => {
        const progress = Math.min(1, (now - started) / duration);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        const outer = fromOuter.map(([x, y], index) => {
          const [tx, ty] = target.outer[index];
          return [x + (tx - x) * eased, y + (ty - y) * eased];
        });
        const frame = fromFrame.map(([x, y], index) => {
          const [tx, ty] = target.frame[index];
          return [x + (tx - x) * eased, y + (ty - y) * eased];
        });
        currentAvatarOuter = outer;
        currentAvatarFrame = frame;
        applyAvatarShape(outer, frame);
        if (progress < 1) {
          avatarShapeFrame = window.requestAnimationFrame(step);
        } else {
          avatarShapeFrame = 0;
        }
      };
      avatarShapeFrame = window.requestAnimationFrame(step);
    };

    let shapePreviewTimer = 0;
    let shapePreviewKey = "";
    const shapeTargetFrom = (node) => {
      if (!node || !node.closest) {
        return null;
      }
      const section = node.closest("[data-avatar-shape]");
      if (section) {
        const key = String(section.dataset.avatarShape || "").trim();
        if (key) {
          return { element: section, key };
        }
      }
      const link = node.closest("a[href]");
      if (link) {
        const key = avatarShapeKeyForLink(link.href);
        if (key) {
          return { element: link, key };
        }
      }
      return null;
    };
    const previewShape = (target) => {
      if (!target || !target.key) {
        return;
      }
      if (shapePreviewKey === target.key && !shapePreviewTimer) {
        return;
      }
      shapePreviewKey = target.key;
      if (shapePreviewTimer) {
        window.clearTimeout(shapePreviewTimer);
        shapePreviewTimer = 0;
      }
      tweenAvatarShape(target.key);
    };
    const resetLinkShape = () => {
      if (shapePreviewTimer) {
        window.clearTimeout(shapePreviewTimer);
      }
      shapePreviewTimer = window.setTimeout(() => {
        shapePreviewTimer = 0;
        shapePreviewKey = "";
        tweenAvatarShape(baseAvatarShapeKey);
      }, 80);
    };
    const shapePointerOver = (event) => {
      const target = shapeTargetFrom(event.target);
      if (target) {
        previewShape(target);
      }
    };
    const shapePointerOut = (event) => {
      const target = shapeTargetFrom(event.target);
      if (!target) {
        return;
      }
      const next = event.relatedTarget;
      if (next && target.element.contains(next)) {
        return;
      }
      resetLinkShape();
    };
    const shapeFocus = (event) => {
      const target = shapeTargetFrom(event.target);
      if (target) {
        previewShape(target);
      }
    };
    const shapeBlur = (event) => {
      const target = shapeTargetFrom(event.target);
      if (!target) {
        return;
      }
      const next = event.relatedTarget;
      if (next && target.element.contains(next)) {
        return;
      }
      resetLinkShape();
    };
    document.addEventListener("pointerover", shapePointerOver, {
      passive: true,
    });
    document.addEventListener("pointerout", shapePointerOut, {
      passive: true,
    });
    document.addEventListener("focusin", shapeFocus);
    document.addEventListener("focusout", shapeBlur);
    bubble.addEventListener("pointerover", shapePointerOver, {
      passive: true,
    });
    bubble.addEventListener("pointerout", shapePointerOut, {
      passive: true,
    });
    bubble.addEventListener("focusin", shapeFocus);
    bubble.addEventListener("focusout", shapeBlur);

    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (error) {}

    let pitchSeen = false;
    try {
      pitchSeen = localStorage.getItem(PITCH_KEY) === "1";
    } catch (error) {}

    let referrerHost = "";
    try {
      referrerHost = new URL(document.referrer)
        .hostname.toLowerCase()
        .replace(/^www\./, "");
    } catch (error) {}

    const fromNetwork = NETWORK_HOSTS.has(referrerHost);

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch (error) {}

    let pulse = null;
    let target = null;
    let hideTimer = 0;
    let pitchTimer = 0;
    let topicsTimer = 0;
    let hideFadeTimer = 0;
    let messageTimer = 0;
    let transitionToken = 0;
    let transitionAnims = [];
    let revealTimer = 0;
    const viewStack = [];
    let menuTopic = null;
    let menuFilter = "";
    let topicPrompt = TOPIC_PROMPTS[0];
    let topicPromptIndex = 0;
    const pickTopicPrompt = () => {
      let next = Math.floor(Math.random() * TOPIC_PROMPTS.length);
      if (TOPIC_PROMPTS.length > 1 && next === topicPromptIndex) {
        next = (next + 1) % TOPIC_PROMPTS.length;
      }
      topicPromptIndex = next;
      return TOPIC_PROMPTS[next];
    };
    let activeExperience = null;
    let dismissed = false;
    let catalogPromise = null;
    let catalogData = null;
    let glossaryPromise = null;
    let glossaryData = null;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    const setLook = (x, y) => {
      if (!eyes) {
        return;
      }
      eyes.style.setProperty("--eye-x", `${x}px`);
      eyes.style.setProperty("--eye-y", `${y}px`);
    };

    const resetEyeClasses = () => {
      eyeElements.forEach((eye) => {
        eye.classList.remove("is-blinking", "is-squint", "is-wink", "is-raised");
      });
    };

    let eyeTimer = 0;
    let lookTimer = 0;

    const blink = () => {
      if (!eyeElements.length) {
        return;
      }
      resetEyeClasses();
      eyeElements.forEach((eye) => eye.classList.add("is-blinking"));
      if (eyeTimer) {
        window.clearTimeout(eyeTimer);
      }
      eyeTimer = window.setTimeout(() => {
        eyeElements.forEach((eye) => eye.classList.remove("is-blinking"));
      }, 130);
    };

    const squint = () => {
      if (!eyeElements.length) {
        return;
      }
      resetEyeClasses();
      eyeElements.forEach((eye) => eye.classList.add("is-squint"));
      setLook(0, -0.8);
      if (eyeTimer) {
        window.clearTimeout(eyeTimer);
      }
      eyeTimer = window.setTimeout(() => {
        resetEyeClasses();
        setLook(0, 0);
      }, 700);
    };

    const wink = () => {
      if (eyeElements.length < 2) {
        return;
      }
      resetEyeClasses();
      eyeElements[0].classList.add("is-wink");
      eyeElements[1].classList.add("is-raised");
      setLook(2.2, -0.4);
      if (eyeTimer) {
        window.clearTimeout(eyeTimer);
      }
      eyeTimer = window.setTimeout(() => {
        resetEyeClasses();
        setLook(0, 0);
      }, 800);
    };

    const lookAround = () => {
      setLook((Math.random() * 2 - 1) * 2.5, (Math.random() * 2 - 1) * 1.2);
      if (lookTimer) {
        window.clearTimeout(lookTimer);
      }
      lookTimer = window.setTimeout(() => setLook(0, 0), 900);
    };

    const lookAtElement = (element) => {
      if (!element) {
        return;
      }
      const avatar = mascot.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      const dx =
        box.left + box.width / 2 - (avatar.left + avatar.width / 2);
      const dy =
        box.top + box.height / 2 - (avatar.top + avatar.height / 2);
      setLook(clamp(dx / 55, -2.8, 2.8), clamp(dy / 75, -1.8, 1.8));
      if (lookTimer) {
        window.clearTimeout(lookTimer);
      }
      lookTimer = window.setTimeout(() => setLook(0, 0), 1400);
    };

    let thinkingActive = false;
    let thinkingTimer = 0;
    let thinkingInterval = 0;
    let thinkingStep = 0;

    const thinkingPositions = [
      [-2.4, -0.5],
      [2.4, -0.5],
      [-1.8, -1.2],
      [1.8, -1.2],
      [0, 0.8],
    ];

    const stopThinking = () => {
      thinkingActive = false;
      if (thinkingTimer) {
        window.clearTimeout(thinkingTimer);
        thinkingTimer = 0;
      }
      if (thinkingInterval) {
        window.clearInterval(thinkingInterval);
        thinkingInterval = 0;
      }
      resetEyeClasses();
      setLook(0, 0);
    };

    const beginThinking = () => {
      if (reduceMotion) {
        return;
      }
      thinkingActive = true;
      thinkingStep = 0;
      if (thinkingTimer) {
        window.clearTimeout(thinkingTimer);
        thinkingTimer = 0;
      }
      if (thinkingInterval) {
        window.clearInterval(thinkingInterval);
      }
      resetEyeClasses();
      setLook(thinkingPositions[0][0], thinkingPositions[0][1]);
      thinkingInterval = window.setInterval(() => {
        if (!thinkingActive || document.hidden) {
          return;
        }
        thinkingStep = (thinkingStep + 1) % thinkingPositions.length;
        const [x, y] = thinkingPositions[thinkingStep];
        setLook(x, y);
        if (thinkingStep === 2) {
          blink();
        }
      }, 220);
    };

    const endThinkingSoon = () => {
      if (!thinkingActive) {
        return;
      }
      if (thinkingTimer) {
        window.clearTimeout(thinkingTimer);
      }
      thinkingTimer = window.setTimeout(stopThinking, 650);
    };

    const setAvatarTopic = (topicId) => {
      const palette = AVATAR_PALETTE[topicId] || AVATAR_NEUTRAL;
      mascot.style.setProperty("--avatar-base", palette.base);
      mascot.style.setProperty("--avatar-edge", palette.edge);
      mascot.style.setProperty("--avatar-glow", palette.glow);
      mascot.dataset.topic = topicId || "";
    };

    let avatarAngle = 0;
    const turnAvatar = (direction) => {
      if (!direction) {
        return;
      }
      avatarAngle =
        ((avatarAngle + direction * 90) % 360 + 360) % 360;
      mascot.style.setProperty("--avatar-angle", `${avatarAngle}deg`);
    };

    const setAccessory = (topicId) => {
      const markup = (ACCESSORIES[topicId] || "").replaceAll(
        "#0a0b0e",
        "url(#idx-avatar-ink)",
      );
      accessory.innerHTML = markup;
      accessory.classList.remove("show");
      if (!markup) {
        return;
      }
      void accessory.getBoundingClientRect();
      accessory.classList.add("show");
      blink();
    };

    const clearAccessory = () => {
      accessory.innerHTML = "";
      accessory.classList.remove("show");
    };

    if (!reduceMotion) {
      window.addEventListener(
        "pointermove",
        (event) => {
          if (document.hidden || thinkingActive) {
            return;
          }
          const avatar = mascot.getBoundingClientRect();
          const dx = event.clientX - (avatar.left + avatar.width / 2);
          const dy = event.clientY - (avatar.top + avatar.height / 2);
          setLook(clamp(dx / 55, -2.8, 2.8), clamp(dy / 75, -1.8, 1.8));
        },
        { passive: true },
      );

      window.setInterval(() => {
        if (document.hidden || thinkingActive) {
          return;
        }
        const choice = Math.random();
        if (choice < 0.4) {
          blink();
        } else if (choice < 0.7) {
          lookAround();
        } else if (choice < 0.88) {
          squint();
        } else {
          wink();
        }
      }, 6500);
    }

    const settlePulse = () => {
      if (pulse) {
        try {
          pulse.cancel();
        } catch (error) {}
        pulse = null;
      }
    };

    const highlightLiveSite = (shouldScroll) => {
      target = document.querySelector(
        'a.site[href="https://www.livive.net/"]',
      );
      if (!target) {
        return;
      }

      if (shouldScroll) {
        const rect = target.getBoundingClientRect();
        const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
        if (offscreen) {
          target.scrollIntoView({
            block: "nearest",
            behavior: reduceMotion ? "auto" : "smooth",
          });
        }
      }

      target.style.color = HINT_COLOR;
      target.style.borderColor = HINT_COLOR;
      target.style.background = HINT_BG;
      target.style.boxShadow = HINT_SHADOW;

      if (!reduceMotion && typeof target.animate === "function") {
        pulse = target.animate(
          [
            { boxShadow: HINT_SHADOW },
            { boxShadow: `0 0 0 7px ${HINT_RING}` },
            { boxShadow: HINT_SHADOW },
          ],
          { duration: 900, iterations: 3, easing: "ease-in-out" },
        );
      }

      lookAtElement(target);
    };

    if (pitchSeen) {
      highlightLiveSite(false);
    }

    const ensureCatalog = () => {
      if (!catalogPromise) {
        catalogPromise = loadCatalog().then((catalog) => {
          if (catalog) {
            catalogData = catalog;
            derivedTermIndex = null;
            tagFrequency = null;
          } else {
            catalogPromise = null;
          }
          return catalog;
        });
      }
      return catalogPromise;
    };

    const ensureGlossary = () => {
      if (!glossaryPromise) {
        glossaryPromise = loadGlossary().then((glossary) => {
          if (glossary) {
            glossaryData = glossary;
            aliasIndex = null;
            derivedTermIndex = null;
          } else {
            glossaryPromise = null;
          }
          return glossary;
        });
      }
      return glossaryPromise;
    };

    const TIP_ID = "idx-glossary-tip";
    const TIP_MARGIN = 8;
    const TIP_GAP = 6;

    let tipChip = null;
    let tipPinned = false;
    let tipHideTimer = 0;
    let tipToken = 0;
    let tipPrevDescribedBy = null;

    const cancelTipHide = () => {
      if (tipHideTimer) {
        window.clearTimeout(tipHideTimer);
        tipHideTimer = 0;
      }
    };

    const restoreTipChip = () => {
      if (!tipChip) {
        return;
      }
      if (tipPrevDescribedBy === null) {
        tipChip.removeAttribute("aria-describedby");
      } else {
        tipChip.setAttribute("aria-describedby", tipPrevDescribedBy);
      }
      tipChip = null;
      tipPrevDescribedBy = null;
    };

    const hideTip = () => {
      tipToken += 1;
      cancelTipHide();
      restoreTipChip();
      tipPinned = false;
      tip.hidden = true;
      tip.style.visibility = "";
      tipLabel.textContent = "";
      tipSummary.textContent = "";
      tipSummary.hidden = true;
      tipLink.removeAttribute("href");
    };

    const scheduleTipHide = () => {
      if (tipPinned) {
        return;
      }
      cancelTipHide();
      tipHideTimer = window.setTimeout(hideTip, 180);
    };

    const safeUrl = (value) => {
      try {
        const url = new URL(String(value));
        return url.protocol === "https:" || url.protocol === "http:"
          ? url.href
          : "";
      } catch (error) {
        return "";
      }
    };

    const glossaryEntry = (glossary, term) => {
      if (!glossary || !glossary.terms || !term) {
        return null;
      }
      const key = String(term).trim().toLowerCase();
      const terms = glossary.terms;
      const direct = terms[key] || terms[term];
      if (direct) {
        return direct;
      }
      const aliases = glossary.aliases;
      if (!aliases) {
        return null;
      }
      const target = aliases[key] || aliases[term];
      if (!target) {
        return null;
      }
      const aliasKey = String(target).trim().toLowerCase();
      return terms[aliasKey] || terms[target] || null;
    };

    const normalizeGlossaryKey = (value) =>
      String(value).trim().toLowerCase().replace(/\s+/g, " ").replace(/_/g, "-");

    let aliasIndex = null;
    const glossaryAliasIndex = () => {
      if (aliasIndex) {
        return aliasIndex;
      }
      aliasIndex = new Map();
      if (glossaryData && glossaryData.terms) {
        Object.entries(glossaryData.terms).forEach(([id, entry]) => {
          aliasIndex.set(normalizeGlossaryKey(id), id);
          if (entry && entry.label) {
            aliasIndex.set(normalizeGlossaryKey(entry.label), id);
          }
        });
        Object.entries(glossaryData.aliases || {}).forEach(([alias, id]) => {
          if (glossaryData.terms[id]) {
            aliasIndex.set(normalizeGlossaryKey(alias), id);
          }
        });
      }
      return aliasIndex;
    };

    let derivedTermIndex = null;
    const termProjectIds = (term) => {
      if (!catalogData || !term) {
        return [];
      }
      const provided = catalogData.termIndex;
      if (provided && Array.isArray(provided[term])) {
        return provided[term];
      }
      if (!derivedTermIndex) {
        derivedTermIndex = new Map();
        Object.values(catalogData.projects).forEach((project) => {
          const ids = new Set();
          (Array.isArray(project.tech) ? project.tech : []).forEach((tech) => {
            if (tech && tech.term) {
              ids.add(tech.term);
            }
          });
          (Array.isArray(project.tags) ? project.tags : []).forEach((tag) => {
            const id = glossaryAliasIndex().get(normalizeGlossaryKey(tag));
            if (id) {
              ids.add(id);
            }
          });
          ids.forEach((id) => {
            if (!derivedTermIndex.has(id)) {
              derivedTermIndex.set(id, []);
            }
            derivedTermIndex.get(id).push(project.id);
          });
        });
      }
      return derivedTermIndex.get(term) || [];
    };

    const techTermSet = (project) =>
      new Set(
        (Array.isArray(project.tech) ? project.tech : [])
          .map((tech) => tech && tech.term)
          .filter(Boolean),
      );

    const tagIsTerm = (tag, term) => {
      const key = normalizeGlossaryKey(tag);
      if (key === term) {
        return true;
      }
      return glossaryAliasIndex().get(key) === term;
    };

    let tagFrequency = null;
    const catalogTagFrequency = () => {
      if (tagFrequency || !catalogData) {
        return tagFrequency || new Map();
      }
      tagFrequency = new Map();
      Object.values(catalogData.projects).forEach((project) => {
        (Array.isArray(project.tags) ? project.tags : []).forEach((tag) => {
          tagFrequency.set(tag, (tagFrequency.get(tag) || 0) + 1);
        });
      });
      return tagFrequency;
    };

    const rankTermProjects = (term, fromId) => {
      if (!catalogData) {
        return [];
      }
      const from = fromId ? catalogData.projects[fromId] : null;
      const candidates = termProjectIds(term)
        .filter((id) => id !== fromId && catalogData.projects[id])
        .map((id) => {
          const project = catalogData.projects[id];
          let score = 0;
          if (from) {
            if (project.category === from.category) {
              score += 8;
            }
            const fromSecondary = new Set(
              (Array.isArray(from.categories) ? from.categories : []).filter(
                (category) => category !== from.category,
              ),
            );
            (Array.isArray(project.categories) ? project.categories : [])
              .filter(
                (category) =>
                  category !== project.category && fromSecondary.has(category),
              )
              .forEach(() => {
                score += 2;
              });
            const fromTags = new Set(
              Array.isArray(from.tags) ? from.tags : [],
            );
            (Array.isArray(project.tags) ? project.tags : []).forEach((tag) => {
              if (!fromTags.has(tag) || tagIsTerm(tag, term)) {
                return;
              }
              const frequency = catalogTagFrequency().get(tag) || 1;
              score += 1 / Math.log(1 + frequency);
            });
            const fromTech = techTermSet(from);
            techTermSet(project).forEach((sharedTerm) => {
              if (sharedTerm !== term && fromTech.has(sharedTerm)) {
                score += 1;
              }
            });
          }
          if (project.live) {
            score += 1;
          }
          if (project.featured) {
            score += 0.5;
          }
          return { project, score };
        });
      candidates.sort(
        (a, b) =>
          b.score - a.score ||
          Number(b.project.live) - Number(a.project.live) ||
          Number(b.project.featured) - Number(a.project.featured) ||
          a.project.title.localeCompare(b.project.title),
      );
      return candidates.map((candidate) => candidate.project);
    };

    const termHtml = (view) => {
      const entry = glossaryEntry(glossaryData, view.term) || {};
      const label =
        (typeof entry.label === "string" && entry.label.trim()) ||
        view.label ||
        view.term;
      const summary =
        typeof entry.summary === "string" ? entry.summary.trim() : "";
      const url = safeUrl(entry.url);
      const from = view.fromProject
        ? catalogData && catalogData.projects[view.fromProject]
        : null;
      const related = rankTermProjects(view.term, view.fromProject);
      const cards = related
        .map((project) =>
          projectHtml(project, { topic: project.category }),
        )
        .join("");
      let projectsHtml = "";
      if (cards) {
        projectsHtml = `
          <div class="section-label">Projects using ${escapeHtml(label)}</div>
          <div class="projects">${cards}</div>
        `;
      } else if (from) {
        projectsHtml = `<p class="term-empty">Only ${escapeHtml(from.title)} uses ${escapeHtml(label)} so far.</p>`;
      } else {
        projectsHtml = `<p class="term-empty">No projects use ${escapeHtml(label)} yet.</p>`;
      }
      return `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">${escapeHtml(label)}</div>
        ${summary ? `<p class="term-summary">${escapeHtml(summary)}</p>` : ""}
        ${url ? `<a class="detail-link term-docs" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Official docs ↗</a>` : ""}
        ${projectsHtml}
      `;
    };

    const positionTip = (chip) => {
      const rect = chip.getBoundingClientRect();
      const width = tip.offsetWidth;
      const height = tip.offsetHeight;
      const maxLeft = Math.max(
        TIP_MARGIN,
        window.innerWidth - width - TIP_MARGIN,
      );
      let left = rect.left + rect.width / 2 - width / 2;
      left = clamp(left, TIP_MARGIN, maxLeft);
      let top = rect.top - height - TIP_GAP;
      if (top < TIP_MARGIN) {
        top = rect.bottom + TIP_GAP;
      }
      top = Math.min(top, window.innerHeight - height - TIP_MARGIN);
      top = Math.max(TIP_MARGIN, top);
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    };

    const renderTip = (chip, entry, pinned) => {
      cancelTipHide();
      const label =
        typeof entry.label === "string" && entry.label.trim()
          ? entry.label.trim()
          : chip.textContent.trim();
      const summary =
        typeof entry.summary === "string" ? entry.summary.trim() : "";
      tipLabel.textContent = label;
      tipSummary.textContent = summary;
      tipSummary.hidden = !summary;
      const url = safeUrl(entry.url);
      if (url) {
        tipLink.href = url;
        tipLink.hidden = false;
      } else {
        tipLink.removeAttribute("href");
        tipLink.hidden = true;
      }
      tip.hidden = false;
      tip.style.visibility = "hidden";
      positionTip(chip);
      tip.style.visibility = "visible";
      if (tipChip !== chip) {
        restoreTipChip();
        tipChip = chip;
        tipPrevDescribedBy = chip.getAttribute("aria-describedby");
        chip.setAttribute("aria-describedby", TIP_ID);
      }
      tipPinned = Boolean(pinned);
    };

    const showTip = (chip, pinned = false) => {
      if (!chip || !chip.dataset) {
        return;
      }
      const plain =
        chip.dataset.tipSummary || chip.dataset.tipLabel
          ? {
              label: chip.dataset.tipLabel || chip.textContent.trim(),
              summary: chip.dataset.tipSummary || "",
              url: chip.dataset.tipUrl || "",
            }
          : null;
      if (!plain && !chip.dataset.term) {
        return;
      }
      cancelTipHide();
      if (plain) {
        renderTip(chip, plain, pinned);
        return;
      }
      const term = chip.dataset.term;
      const token = ++tipToken;
      const cached = glossaryEntry(glossaryData, term);
      if (cached) {
        renderTip(chip, cached, pinned);
        return;
      }
      ensureGlossary().then((glossary) => {
        if (token !== tipToken || !chip.isConnected) {
          return;
        }
        const entry = glossaryEntry(glossary, term);
        if (entry) {
          renderTip(chip, entry, pinned);
        }
      });
    };

    const chipFrom = (node) =>
      node && node.closest ? node.closest(".tag-tip") : null;

    const tipTargetFrom = (node) =>
      node && node.closest
        ? node.closest(".tag-tip, .chip[data-tip-summary]")
        : null;

    bubble.addEventListener("pointerover", (event) => {
      const chip = tipTargetFrom(event.target);
      if (!chip) {
        return;
      }
      if (tipChip === chip && !tip.hidden) {
        cancelTipHide();
        return;
      }
      showTip(chip, false);
    });

    bubble.addEventListener("pointerout", (event) => {
      const chip = tipTargetFrom(event.target);
      if (!chip) {
        return;
      }
      const next = event.relatedTarget;
      if (next && (chip.contains(next) || tip.contains(next))) {
        return;
      }
      scheduleTipHide();
    });

    bubble.addEventListener("focusin", (event) => {
      const chip = tipTargetFrom(event.target);
      if (chip) {
        showTip(chip, false);
      }
    });

    bubble.addEventListener("focusout", (event) => {
      const chip = tipTargetFrom(event.target);
      if (!chip) {
        return;
      }
      const next = event.relatedTarget;
      if (next && (chip.contains(next) || tip.contains(next))) {
        return;
      }
      scheduleTipHide();
    });

    bubble.addEventListener("click", (event) => {
      const chip = chipFrom(event.target);
      if (!chip) {
        hideTip();
        return;
      }
      openTerm(chip);
    });

    tip.addEventListener("pointerenter", cancelTipHide);
    tip.addEventListener("pointerleave", scheduleTipHide);
    tip.addEventListener("focusin", cancelTipHide);
    tip.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (
        next &&
        (tip.contains(next) || (tipChip && tipChip.contains(next)))
      ) {
        return;
      }
      scheduleTipHide();
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        hideTip();
      }
    });

    window.addEventListener("resize", hideTip, { passive: true });
    window.addEventListener("scroll", hideTip, {
      capture: true,
      passive: true,
    });

    document.addEventListener(
      "pointerdown",
      (event) => {
        if (tip.hidden) {
          return;
        }
        const path =
          typeof event.composedPath === "function"
            ? event.composedPath()
            : [];
        if (
          path.includes(tip) ||
          path.some(
            (node) =>
              node &&
              node.classList &&
              (node.classList.contains("tag-tip") ||
                (node.classList.contains("chip") &&
                  node.dataset.tipSummary)),
          )
        ) {
          return;
        }
        hideTip();
      },
      true,
    );

    const topicMenuHtml = () => {
      if (!catalogData) {
        return "";
      }
      const experienceHome =
        activeExperience && activeExperience.homeLabel
          ? `<button type="button" class="back" data-experience-action="home">← ${escapeHtml(activeExperience.homeLabel)}</button>`
          : "";
      const openTopic = menuTopic
        ? catalogData.topics.find((item) => item.id === menuTopic)
        : null;
      if (!openTopic) {
        menuTopic = null;
        menuFilter = "";
        return `
          ${experienceHome}
          <div class="prompt">${topicPrompt}</div>
          <div class="topic-accordion">
            ${catalogData.topics
              .map(
                (topic) => `
                  <button type="button" class="chip chip-topic topic-row"
                    data-topic="${escapeHtml(topic.id)}"
                    data-category="${escapeHtml(topic.id)}"
                    aria-expanded="false"
                    data-tip-label="${escapeHtml(topic.label)}"${
                      topic.description
                        ? ` data-tip-summary="${escapeHtml(topic.description)}"`
                        : ""
                    }>
                    ${escapeHtml(topic.label)}
                    <span class="topic-chevron" aria-hidden="true">›</span>
                  </button>`,
              )
              .join("")}
          </div>
        `;
      }
      const subtopic = menuFilter
        ? openTopic.subtopics.find((item) => item.id === menuFilter)
        : null;
      if (menuFilter && !subtopic) {
        menuFilter = "";
      }
      const projectIds = new Set(openTopic.projects);
      openTopic.subtopics.forEach((item) => {
        item.projects.forEach((id) => projectIds.add(id));
      });
      Object.values(catalogData.projects).forEach((project) => {
        if (project.category === openTopic.id) {
          projectIds.add(project.id);
        }
      });
      const projects = [...projectIds]
        .map((id) => catalogData.projects[id])
        .filter(Boolean)
        .filter(
          (project) =>
            !subtopic || subtopic.projects.includes(project.id),
        )
        .sort((a, b) =>
          String(a.title || "").localeCompare(
            String(b.title || ""),
            undefined,
            { sensitivity: "base" },
          ),
        );
      const cards = projects
        .map((project) =>
          projectHtml(project, {
            topic: openTopic.id,
            subtopic: subtopic ? subtopic.id : "",
          }),
        )
        .join("");
      const filters = [
        `<button type="button" class="chip chip-filter"
          data-topic-filter="all" aria-pressed="${menuFilter ? "false" : "true"}">All</button>`,
        ...openTopic.subtopics.map(
          (item) => `
            <button type="button" class="chip chip-filter"
              data-topic-filter="${escapeHtml(item.id)}"
              aria-pressed="${menuFilter === item.id ? "true" : "false"}">${escapeHtml(item.label)}</button>`,
        ),
      ].join("");
      return `
        ${experienceHome}
        <button type="button" class="chip chip-topic topic-row is-open"
          data-topic="${escapeHtml(openTopic.id)}"
          data-category="${escapeHtml(openTopic.id)}"
          aria-expanded="true" aria-label="Close ${escapeHtml(openTopic.label)}">
          ${escapeHtml(openTopic.label)}
          <span class="topic-chevron topic-close" aria-hidden="true">×</span>
        </button>
        <div class="topic-filters">${filters}</div>
        ${
          cards
            ? `<div class="projects">${cards}</div>`
            : `<p class="topic-empty">No projects match this filter yet.</p>`
        }
      `;
    };

    const topicHtml = (topicId) => {
      if (!catalogData) {
        return "";
      }
      const topic = catalogData.topics.find((item) => item.id === topicId);
      if (!topic) {
        return topicMenuHtml();
      }
      const subtopics = topic.subtopics
        .map((subtopic) =>
          chip(
            { topic: topic.id, subtopic: subtopic.id },
            subtopic.label,
          ),
        )
        .join("");
      const featured = topic.projects
        .map((id) => catalogData.projects[id])
        .filter(Boolean)
        .map((project) => projectHtml(project, { topic: topic.id }))
        .join("");
      return `
        <button type="button" class="back" data-action="back">← All topics</button>
        <div class="prompt">${escapeHtml(topic.label)}</div>
        ${
          topic.description
            ? `<p class="topic-summary">${escapeHtml(topic.description)}</p>`
            : ""
        }
        <div class="chips">${subtopics}</div>
        ${
          featured
            ? `<div class="section-label">Featured</div><div class="projects">${featured}</div>`
            : ""
        }
      `;
    };

    const subtopicHtml = (topicId, subtopicId) => {
      if (!catalogData) {
        return "";
      }
      const topic = catalogData.topics.find((item) => item.id === topicId);
      const subtopic =
        topic &&
        topic.subtopics.find((item) => item.id === subtopicId);
      if (!topic || !subtopic) {
        return topicMenuHtml();
      }
      const projects = subtopic.projects
        .map((id) => catalogData.projects[id])
        .filter(Boolean)
        .map((project) =>
          projectHtml(project, {
            topic: topic.id,
            subtopic: subtopic.id,
          }),
        )
        .join("");
      return `
        <button type="button" class="back" data-action="back">← ${escapeHtml(topic.label)}</button>
        <div class="prompt">${escapeHtml(topic.label)} · ${escapeHtml(subtopic.label)}</div>
        <div class="projects">${projects}</div>
      `;
    };

    let activateProjectVideos = () => {};
    let stopAllProjectVideos = () => {};
    const contentSize = (element) => {
      const style = window.getComputedStyle(element);
      return {
        width: parseFloat(style.width) || element.offsetWidth || 0,
        height: parseFloat(style.height) || element.offsetHeight || 0,
      };
    };

    const measureBubble = (html) => {
      const probe = document.createElement("div");
      probe.className = "bubble";
      probe.setAttribute("aria-hidden", "true");
      probe.style.position = "fixed";
      probe.style.left = "-10000px";
      probe.style.top = "0";
      probe.style.visibility = "hidden";
      probe.style.pointerEvents = "none";
      probe.style.opacity = "0";
      probe.innerHTML = `<div class="bubble-content">${html}</div>`;
      shadow.appendChild(probe);
      const size = contentSize(probe);
      probe.remove();
      return size;
    };

    const cancelTransition = () => {
      transitionToken += 1;
      if (revealTimer) {
        window.clearTimeout(revealTimer);
        revealTimer = 0;
      }
      content.querySelectorAll("*").forEach((element) => {
        if (element.style.opacity) {
          element.style.opacity = "";
        }
      });
      if (!transitionAnims.length) {
        return;
      }
      const current = bubble.hidden
        ? null
        : window.getComputedStyle(bubble);
      transitionAnims.forEach((animation) => {
        try {
          animation.cancel();
        } catch (error) {}
      });
      transitionAnims = [];
      if (current) {
        bubble.style.width = current.width;
        bubble.style.height = current.height;
      }
    };

    const playPart = (element, keyframes, options) => {
      const animation = element.animate(keyframes, options);
      transitionAnims.push(animation);
      return animation;
    };

    const partDone = (animation, token) =>
      animation.finished.then(
        () => token === transitionToken && !dismissed,
        () => false,
      );

    const collectRevealItems = () => {
      const items = [];
      Array.from(content.children).forEach((child) => {
        if (child.matches(".projects, .chips")) {
          items.push(...Array.from(child.children));
        } else {
          items.push(child);
        }
      });
      return items;
    };

    const stagedReveal = (token, after) => {
      if (revealTimer) {
        window.clearTimeout(revealTimer);
        revealTimer = 0;
      }
      const items = collectRevealItems();
      content.style.opacity = "1";
      if (reduceMotion || !items.length) {
        items.forEach((item) => {
          item.style.opacity = "";
        });
        if (after) {
          after();
        }
        return;
      }
      items.forEach((item) => {
        item.style.opacity = "0";
      });
      items.forEach((item, index) => {
        const animation = playPart(
          item,
          [{ opacity: 0 }, { opacity: 1 }],
          {
            duration: 180,
            delay: index * 45,
            easing: "ease-out",
            fill: "both",
          },
        );
        animation.finished
          .then(() => {
            if (token === transitionToken) {
              item.style.opacity = "";
            }
          })
          .catch(() => {});
      });
      const total = 180 + Math.max(0, items.length - 1) * 45;
      revealTimer = window.setTimeout(() => {
        if (token !== transitionToken) {
          return;
        }
        revealTimer = 0;
        items.forEach((item) => {
          item.style.opacity = "";
        });
        if (after) {
          after();
        }
      }, total);
    };

    const showBubble = (html) => {
      if (hideFadeTimer) {
        window.clearTimeout(hideFadeTimer);
        hideFadeTimer = 0;
      }
      cancelTransition();
      hideTip();
      content.innerHTML = html;
      content.style.opacity = "1";
      bubble.style.width = "";
      bubble.style.height = "";
      bubble.hidden = false;
      bubble.scrollTop = 0;
      void bubble.offsetWidth;
      bubble.classList.add("is-visible");
      activateProjectVideos();
      beginThinking();
      stagedReveal(transitionToken, endThinkingSoon);
    };

    const swapBubble = (html, after) => {
      if (dismissed) {
        return;
      }
      if (bubble.hidden) {
        showBubble(html);
        if (after) {
          after();
        }
        return;
      }
      cancelTransition();
      const token = transitionToken;
      hideTip();
      beginThinking();

      if (
        reduceMotion ||
        typeof bubble.animate !== "function" ||
        typeof content.animate !== "function"
      ) {
        bubble.style.width = "";
        bubble.style.height = "";
        content.innerHTML = html;
        content.style.opacity = "1";
        bubble.classList.add("is-visible");
        bubble.scrollTop = 0;
        activateProjectVideos();
        stagedReveal(token, after);
        return;
      }

      const startSize = contentSize(bubble);
      const targetSize = measureBubble(html);
      const startOpacity = parseFloat(
        window.getComputedStyle(content).opacity,
      );
      const fadeOut = playPart(
        content,
        [
          { opacity: Number.isFinite(startOpacity) ? startOpacity : 1 },
          { opacity: 0 },
        ],
        { duration: 200, easing: "ease-out" },
      );

      partDone(fadeOut, token).then((fadedOut) => {
        if (!fadedOut) {
          return;
        }
        bubble.style.width = `${startSize.width}px`;
        bubble.style.height = `${startSize.height}px`;
        content.style.opacity = "0";
        stopAllProjectVideos();
        content.innerHTML = html;
        bubble.scrollTop = 0;
        activateProjectVideos();
        const resize = playPart(
          bubble,
          [
            {
              width: `${startSize.width}px`,
              height: `${startSize.height}px`,
            },
            {
              width: `${targetSize.width}px`,
              height: `${targetSize.height}px`,
            },
          ],
          { duration: 300, easing: "cubic-bezier(.2,.7,.2,1)" },
        );

        partDone(resize, token).then((resized) => {
          if (!resized) {
            return;
          }
          bubble.style.width = `${targetSize.width}px`;
          bubble.style.height = `${targetSize.height}px`;
          content.style.opacity = "1";
          stagedReveal(token, () => {
            bubble.style.width = "";
            bubble.style.height = "";
            content.style.opacity = "1";
            endThinkingSoon();
            if (after) {
              after();
            }
          });
        });
      });
    };

    const currentProjectId = () => {
      for (let index = viewStack.length - 1; index >= 0; index -= 1) {
        if (viewStack[index].type === "project") {
          return viewStack[index].projectId;
        }
      }
      return null;
    };

    const renderView = (view) => {
      switch (view.type) {
        case "greeting":
          return { html: GREETING, accessory: null, avatar: null };
        case "pitch":
          return { html: PITCH, accessory: null, avatar: null };
        case "topics": {
          const html = topicMenuHtml();
          const openTopic =
            menuTopic && catalogData
              ? catalogData.topics.find(
                  (topic) => topic.id === menuTopic,
                )
              : null;
          return {
            html,
            accessory: openTopic ? openTopic.id : null,
            avatar: openTopic ? openTopic.id : null,
          };
        }
        case "topic":
          return {
            html: topicHtml(view.topicId),
            accessory: view.topicId,
            avatar: view.topicId,
          };
        case "subtopic":
          return {
            html: subtopicHtml(view.topicId, view.subtopicId),
            accessory: view.topicId,
            avatar: view.topicId,
          };
        case "project": {
          const project =
            catalogData && catalogData.projects[view.projectId];
          if (!project) {
            return null;
          }
          return {
            html: projectDetailHtml(project, {
              topic: view.topicId,
              subtopic: view.subtopicId,
            }),
            accessory: undefined,
            avatar: project.category,
          };
        }
        case "term":
          return {
            html: termHtml(view),
            accessory: undefined,
            avatar: undefined,
          };
        case "experience": {
          if (
            !activeExperience ||
            view.experienceId !== activeExperience.id
          ) {
            return null;
          }
          return activeExperience.render(view.panel);
        }
        default:
          return null;
      }
    };

    const renderAndShow = (view, after) => {
      const rendered = renderView(view);
      if (!rendered) {
        return false;
      }
      if (rendered.accessory !== undefined) {
        if (rendered.accessory) {
          setAccessory(rendered.accessory);
        } else {
          clearAccessory();
        }
      }
      if (rendered.avatar !== undefined) {
        setAvatarTopic(rendered.avatar);
        const category = rendered.avatar || "";
        bubbleShell.dataset.category = category;
        content.dataset.category = category;
      }
      homeButton.hidden =
        view.type === "greeting" ||
        view.type === "pitch" ||
        view.type === "topics" ||
        (view.type === "experience" && view.panel === "home");
      if (
        !homeButton.hidden &&
        activeExperience &&
        typeof activeExperience.hideHome === "function" &&
        activeExperience.hideHome(view)
      ) {
        homeButton.hidden = true;
      }
      if (bubble.hidden || !bubble.classList.contains("is-visible")) {
        showBubble(rendered.html);
        if (after) {
          after();
        }
      } else {
        swapBubble(rendered.html, after);
      }
      return true;
    };

    const navigate = (view, options = {}) => {
      if (dismissed) {
        return;
      }
      if (view.type === "topics") {
        menuTopic = null;
        menuFilter = "";
        topicPrompt = pickTopicPrompt();
      }
      const top = viewStack[viewStack.length - 1];
      if (options.reset) {
        viewStack.length = 0;
        viewStack.push(view);
      } else if (options.replace && viewStack.length) {
        viewStack[viewStack.length - 1] = view;
      } else {
        if (top && top.key === view.key) {
          return;
        }
        viewStack.push(view);
        turnAvatar(1);
      }
      renderAndShow(view, options.after);
    };

    const back = () => {
      if (dismissed || viewStack.length < 2) {
        return;
      }
      viewStack.pop();
      turnAvatar(-1);
      renderAndShow(viewStack[viewStack.length - 1]);
    };

    const goHome = () => {
      hideTip();
      turnAvatar(-1);
      const top = viewStack[viewStack.length - 1];
      if (
        activeExperience &&
        (activeExperience.openOnClick || !top || top.type === "experience")
      ) {
        activeExperience.open();
        return;
      }
      navigate({ type: "topics", key: "topics" }, { reset: true });
    };

    homeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      goHome();
    });

    let termRequest = 0;
    const openTerm = (chip) => {
      if (!chip || !chip.dataset || !chip.dataset.term) {
        return;
      }
      const term = chip.dataset.term;
      const label = chip.textContent.trim();
      const fromProject = currentProjectId();
      const request = (termRequest += 1);
      hideTip();
      ensureGlossary().then(() => {
        if (dismissed || request !== termRequest) {
          return;
        }
        navigate({
          type: "term",
          key: `term:${term}:${fromProject || ""}`,
          term,
          fromProject,
          label,
        });
      });
    };

    const hide = () => {
      if (dismissed) {
        return;
      }
      dismissed = true;
      if (activeExperience && typeof activeExperience.onHide === "function") {
        try {
          activeExperience.onHide();
        } catch (error) {}
      }
      if (pitchTimer) {
        window.clearTimeout(pitchTimer);
        pitchTimer = 0;
      }
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
        topicsTimer = 0;
      }
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      if (messageTimer) {
        window.clearTimeout(messageTimer);
        messageTimer = 0;
      }
      cancelTransition();
      stopThinking();
      bubble.style.width = "";
      bubble.style.height = "";
      content.style.opacity = "1";
      settlePulse();
      clearAccessory();
      stopAllProjectVideos();
      hideTip();
      homeButton.hidden = true;
      bubble.classList.remove("is-visible");
      hideFadeTimer = window.setTimeout(() => {
        bubble.hidden = true;
      }, transitionMs);
    };

    const openNetwork = () => {
      if (IS_INDEX_EMBED) {
        return;
      }
      hideTip();
      ensureCatalog().then((catalog) => {
        if (!catalog || dismissed) {
          return;
        }
        navigate({ type: "topics", key: "topics" });
      });
    };

    const openGameFrame = ({
      url,
      title,
      embed = "network",
      autostart = true,
      params = {},
    }) => {
      if (!url || document.getElementById("idx-game-frame-overlay")) {
        return;
      }
      const frameUrl = new URL(url, window.location.href);
      frameUrl.searchParams.set("index_embed", embed);
      frameUrl.searchParams.set("index_from", window.location.hostname);
      if (autostart) {
        frameUrl.searchParams.set("autostart", "1");
      }
      frameUrl.searchParams.set("index_open", String(Date.now()));
      Object.entries(params).forEach(([key, value]) => {
        if (value != null && value !== "") {
          frameUrl.searchParams.set(key, String(value));
        }
      });
      const label = title || "Game";
      const overlay = document.createElement("div");
      overlay.id = "idx-game-frame-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-label", label);
      overlay.innerHTML = `
        <style>
          #idx-game-frame-overlay {
            position: fixed;
            top: 10px;
            left: 10px;
            right: 10px;
            bottom: 120px;
            z-index: 9000;
            border-radius: 14px;
            overflow: hidden;
            background: #0d1117;
            box-shadow: 0 18px 48px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.12);
          }
          #idx-game-frame-close {
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 2;
            width: 32px;
            height: 32px;
            border: none;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.78);
            color: #f8fafc;
            font: 600 18px/1 system-ui, sans-serif;
            cursor: pointer;
            display: grid;
            place-items: center;
          }
          #idx-game-frame-overlay iframe {
            width: 100%;
            height: 100%;
            border: 0;
            display: block;
          }
          #idx-game-frame-loading {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #cbd5e1;
            font: 500 14px/1.4 system-ui, sans-serif;
            pointer-events: none;
          }
        </style>
        <button type="button" id="idx-game-frame-close" aria-label="Close game">×</button>
        <div id="idx-game-frame-loading">Loading ${escapeHtml(label)}…</div>
        <iframe
          src="${escapeHtml(frameUrl.toString())}"
          title="${escapeHtml(label)}"
          allow="autoplay; fullscreen; gamepad"
        ></iframe>
      `;
      const close = () => {
        overlay.remove();
        document.removeEventListener("keydown", onKeyDown);
        const launcher = bubble.querySelector(
          '[data-experience-action="play-seekdepth"], [data-experience-action="demo"], [data-experience-action="embed-start"]',
        );
        if (
          launcher &&
          launcher.isConnected &&
          !bubble.hidden &&
          bubble.classList.contains("is-visible")
        ) {
          launcher.focus();
        } else if (bubble.hidden || !bubble.classList.contains("is-visible")) {
          mascot.click();
        }
      };
      const onKeyDown = (event) => {
        if (event.key === "Escape") {
          close();
        }
      };
      const frame = overlay.querySelector("iframe");
      if (frame) {
        frame.addEventListener("load", () => {
          const loading = overlay.querySelector("#idx-game-frame-loading");
          if (loading) {
            loading.remove();
          }
        });
      }
      overlay
        .querySelector("#idx-game-frame-close")
        .addEventListener("click", close);
      document.addEventListener("keydown", onKeyDown);
      hide();
      document.body.appendChild(overlay);
    };

    function revealAssistant() {
      dismissed = false;
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      if (pitchTimer) {
        window.clearTimeout(pitchTimer);
        pitchTimer = 0;
      }
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
        topicsTimer = 0;
      }
      const current = viewStack[viewStack.length - 1];
      if (current && current.type !== "topics") {
        renderAndShow(current);
        return;
      }
      openAssistant();
    }

    if (experienceDefinition) {
      activeExperience = experienceDefinition.create({
        navigate,
        showGameNote,
        hideGameNote,
        blink,
        wink,
        hideAssistant: hide,
        showAssistant: revealAssistant,
        isDismissed: () => dismissed,
        haptic: requestHaptic,
        openNetwork,
        openGameFrame,
        setDriving,
        controllerMove,
        controllerPress,
        talkHands,
      });
      if (experienceDefinition.defaultAvatar) {
        setAvatarTopic(experienceDefinition.defaultAvatar);
      }
    }

    const scheduleHide = () => {
      if (hideTimer) {
        window.clearTimeout(hideTimer);
      }
      hideTimer = window.setTimeout(hide, 12000);
    };

    const showTopics = () => {
      if (dismissed) {
        return;
      }
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      ensureCatalog().then((catalog) => {
        if (dismissed || !catalog) {
          return;
        }
        navigate({ type: "topics", key: "topics" }, { reset: true });
      });
    };

    const scheduleTopics = (delay) => {
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
      }
      topicsTimer = window.setTimeout(showTopics, delay);
    };

    const openAssistant = () => {
      dismissed = false;
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      if (pitchTimer) {
        window.clearTimeout(pitchTimer);
        pitchTimer = 0;
      }
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
        topicsTimer = 0;
      }
      if (activeExperience && activeExperience.openOnClick) {
        const current = viewStack[viewStack.length - 1];
        if (current && current.type !== "topics") {
          renderAndShow(current);
          return;
        }
        activeExperience.open();
        return;
      }
      ensureCatalog().then((catalog) => {
        if (dismissed) {
          return;
        }
        if (catalog) {
          const current = viewStack[viewStack.length - 1];
          if (current) {
            renderAndShow(current);
          } else {
            navigate(
              { type: "topics", key: "topics" },
              { reset: true },
            );
          }
        } else {
          viewStack.length = 0;
          viewStack.push({ type: "greeting", key: "greeting" });
          showBubble(GREETING);
          scheduleHide();
        }
      });
    };

    const toggleAssistant = () => {
      if (
        bubble.hidden ||
        !bubble.classList.contains("is-visible")
      ) {
        openAssistant();
      } else {
        hide();
      }
    };

    const beginConversation = () => {
      if (seen || fromNetwork) {
        openAssistant();
        return;
      }
      dismissed = false;
      showBubble(GREETING);
      viewStack.length = 0;
      viewStack.push({ type: "greeting", key: "greeting" });
      blink();
      scheduleHide();
      if (!pitchSeen) {
        pitchTimer = window.setTimeout(() => {
          if (dismissed) {
            return;
          }
          navigate(
            { type: "pitch", key: "pitch" },
            {
              replace: true,
              after: () => {
                try {
                  localStorage.setItem(PITCH_KEY, "1");
                } catch (error) {}
                highlightLiveSite(true);
                scheduleHide();
                scheduleTopics(1800);
              },
            },
          );
        }, 2500);
      } else {
        scheduleTopics(1200);
      }
    };

    let avatarAwake = !eyesOnlyEntry;
    const wakeAvatar = () => {
      if (avatarAwake) {
        return;
      }
      if (activeExperience && activeExperience.onWake) {
        activeExperience.onWake();
      }
      avatarAwake = true;
      mascot.classList.remove("is-eyes-only");
      hideGameNote();
      if (activeExperience) {
        activeExperience.open();
      } else {
        beginConversation();
      }
    };

    mascot.addEventListener("click", () => {
      if (!avatarAwake) {
        wakeAvatar();
        return;
      }
      toggleAssistant();
    });
    mascot.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") {
        return;
      }
      wakeAvatar();
    });

    bubble.addEventListener("click", (event) => {
      if (chipFrom(event.target)) {
        return;
      }
      const button = event.target.closest("button");
      if (!button) {
        return;
      }
      if (button.dataset.experienceAction) {
        if (activeExperience) {
          activeExperience.onAction(button.dataset.experienceAction);
        }
        return;
      }
      if (button.dataset.action === "back") {
        back();
        return;
      }
      if (button.dataset.embedProject) {
        const embed = EMBED_PROJECTS[button.dataset.embedProject];
        if (embed) {
          openGameFrame(embed);
        }
        return;
      }
      if (!catalogData) {
        return;
      }
      if (button.dataset.project) {
        const project = catalogData.projects[button.dataset.project];
        if (project) {
          navigate({
            type: "project",
            key: `project:${project.id}`,
            projectId: project.id,
            topicId: button.dataset.topic || project.category,
            subtopicId: button.dataset.subtopic || "",
          });
        }
        return;
      }
      const topView = viewStack[viewStack.length - 1];
      if (topView && topView.type === "topics") {
        if (button.hasAttribute("data-topic-filter")) {
          const filter = button.getAttribute("data-topic-filter");
          menuFilter = filter === "all" ? "" : filter;
          renderAndShow(topView);
          return;
        }
        if (button.hasAttribute("data-topic")) {
          const id = button.getAttribute("data-topic");
          if (!catalogData.topics.some((topic) => topic.id === id)) {
            return;
          }
          const opening = menuTopic !== id;
          menuTopic = opening ? id : null;
          menuFilter = "";
          turnAvatar(opening ? 1 : -1);
          renderAndShow(topView);
          return;
        }
      }
      const topicId = button.dataset.topic;
      const subtopicId = button.dataset.subtopic;
      if (subtopicId && topicId) {
        navigate({
          type: "subtopic",
          key: `subtopic:${topicId}:${subtopicId}`,
          topicId,
          subtopicId,
        });
        return;
      }
      if (topicId) {
        navigate({
          type: "topic",
          key: `topic:${topicId}`,
          topicId,
        });
      }
    });

    bubble.addEventListener("submit", (event) => {
      const form = event.target.closest("[data-experience-form]");
      if (!form) {
        return;
      }
      event.preventDefault();
      if (activeExperience && typeof activeExperience.onSubmit === "function") {
        activeExperience.onSubmit(form);
      }
    });

    const startProjectVideo = (card) => {
      const video = card.querySelector("video[data-src]");
      if (!video) {
        return;
      }
      if (!video.getAttribute("src")) {
        video.src = video.dataset.src;
        video.addEventListener(
          "error",
          () => card.classList.remove("is-playing"),
          { once: true },
        );
      }
      const playing = video.play();
      if (playing && playing.catch) {
        playing.catch(() => card.classList.remove("is-playing"));
      }
      card.classList.add("is-playing");
    };

    const stopProjectVideo = (card) => {
      const video = card.querySelector("video");
      if (video) {
        video.pause();
        try {
          video.currentTime = 0;
        } catch (error) {}
      }
      card.classList.remove("is-playing");
    };

    activateProjectVideos = () => {
      const detailVideo = bubble.querySelector(".detail-media video");
      if (!detailVideo) {
        return;
      }
      const media = detailVideo.closest(".detail-media");
      const showVideo = () => {
        if (media) {
          media.classList.add("is-playing");
        }
      };
      detailVideo.addEventListener("playing", showVideo, { once: true });
      detailVideo.addEventListener(
        "error",
        () => {
          if (media) {
            media.classList.remove("is-playing");
          }
        },
        { once: true },
      );
      detailVideo.muted = true;
      const playing = detailVideo.play();
      if (playing && typeof playing.then === "function") {
        playing.then(showVideo).catch(() => {});
      }
    };

    stopAllProjectVideos = () => {
      bubble.querySelectorAll(".project").forEach(stopProjectVideo);
      bubble.querySelectorAll(".detail-media video").forEach((video) => {
        video.pause();
        try {
          video.currentTime = 0;
        } catch (error) {}
      });
      bubble
        .querySelectorAll(".detail-media")
        .forEach((media) => media.classList.remove("is-playing"));
    };

    bubble.addEventListener("pointerover", (event) => {
      if (event.pointerType === "touch") {
        return;
      }
      const card = event.target.closest(".project");
      if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) {
        return;
      }
      startProjectVideo(card);
    });

    bubble.addEventListener("pointerout", (event) => {
      if (event.pointerType === "touch") {
        return;
      }
      const card = event.target.closest(".project");
      if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) {
        return;
      }
      stopProjectVideo(card);
    });

    if (activeExperience) {
      activeExperience.mount();
    } else if (!(seen || fromNetwork)) {
      beginConversation();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
