// Lodalite INDEX experience controller.
//
// A deterministic guide to the 38-game browser library at lodalite.net.
// It reads only public route context (view/game/tableId/mode) from the
// window.lodaliteIndex bridge or the URL, and never inspects game state,
// hands, decks or other hidden information.

import {
  FAMILIES,
  GUIDE_LIST,
  findFamily,
  getGuide,
} from "./lodalite-guides/index.js";

const SITE_ID = "lodalite";
const DEFAULT_AVATAR = "games";
const WELCOME_KEY = "idx-lodalite-welcome-v1";
const WELCOME_DELAY_MS = 1100;
const TOTAL_GAMES = 38;
const QUERY_MAX = 200;
const GUIDE_SECTIONS = new Set(["rules", "controls", "advice"]);
const MODE_PANELS = new Set(["ai", "friends", "solo", "spectate"]);

const MODE_LABELS = {
  "two-seat": "Two-seat",
  euchre: "Euchre table",
  "local-four": "Local four-seat",
  solo: "Solo",
};

const MODE_PLAYING = {
  "two-seat": {
    title: "Playing on Lodalite — two-seat",
    items: [
      "Quick Play starts a match against the Regular AI; the lobby also lists named Easy, Regular, and Pro AI opponents.",
      "Create Table opens a table you can invite a friend to; available players can be invited from the lobby list.",
      "At the table, Share gives you the table link and a QR code, Players lists seats and spectators, and Rematch or New game starts another round.",
      "A host leaving closes the table; a guest leaving frees their seat for someone else.",
    ],
  },
  euchre: {
    title: "Playing on Lodalite — Euchre table",
    items: [
      "Quick Play deals a four-seat partnership game with you at South and three AI opponents.",
      "Configure Table offers target score (5, 7, or 10), stick the dealer, allow alone, loner points (2 or 4), and open or AI seats for West, North, and East.",
      "Open seats can be taken by other players in the lobby; AI seats use the game's named Easy, Regular, or Pro opponents.",
      "Use Share for the table link and QR code, Players for seats and spectators, and Rematch for another hand.",
    ],
  },
  "local-four": {
    title: "Playing on Lodalite — local four-seat",
    items: [
      "Play vs AI starts a local four-seat table with one human player and the game's three AI opponents.",
      "The other three seats are AI-only; invitations are not used for them.",
      "Use Share for the table link and QR code so spectators can watch, and Players to see everyone at the table.",
      "After the results screen, New game restarts the local table.",
    ],
  },
  solo: {
    title: "Playing on Lodalite — solo",
    items: [
      "Solo games start from the lobby's Play or Deal button as one-seat tables. They cannot be joined or invited to, but spectators can watch them from the lobby or a share link.",
      "Solitaire lets you choose Draw 1 or Draw 3 and Unlimited, 3, or 1 redeals before dealing.",
      "Use Share for the table link and QR code so spectators can watch, and Players to see who is watching.",
      "The results screen offers Play again for Gem Miner, New deal for Solitaire, and New game for the other solo games.",
    ],
  },
};

const MODE_PAGES = {
  ai: {
    title: "Playing against AI",
    paragraphs: [
      "Every two-seat, Euchre, and local four-seat game has named AI opponents in Easy, Regular, and Pro difficulty. In two-seat games the lobby lists them under AI opponents and Quick Play starts the Regular opponent immediately.",
      "Euchre's Configure Table lets you pick open seats or named AI opponents for the other three seats. Local four-seat games start from a Play vs AI button with three AI opponents.",
      "AI turns run after a short pause and use the same seat and move validation as human moves. Solo games are single-player puzzles without AI seats.",
    ],
  },
  friends: {
    title: "Play with friends",
    paragraphs: [
      "There are no accounts: each browser gets an auto-generated nickname like BraveOtter42. In a two-seat lobby, choose Create Table, or invite an available player from the players list; invitations expire after 30 seconds.",
      "At the table, Share gives you a table link and QR code, Players lists seats and spectators, and Rematch or New game starts another round. A host leaving closes the table; a guest leaving frees their seat.",
      "Euchre is a four-seat table with configurable open or AI seats. Local four-seat AI games and solo games are one-player tables that spectators can watch, not inviteable human seats.",
    ],
  },
  solo: {
    title: "Solo puzzles and one-seat tables",
    paragraphs: [
      "Solo games — Solitaire, Mastermind, Mahjong Solitaire, Peg Solitaire, and Sudoku — start as one-seat tables, so they cannot be joined or invited to. They can still appear in the lobby and spectators can watch them from the lobby or a share link. Gem Miner also has a Solo button alongside its two-seat Quick Play and tables.",
      "Solitaire lets you choose Draw 1 or Draw 3 plus Unlimited, 3, or 1 redeals before dealing. Other solo games start from the lobby's Play button and restart from the results screen.",
      "One-seat tables still support spectators, and Share gives you the table link and QR code.",
    ],
  },
  spectate: {
    title: "Spectate and share",
    paragraphs: [
      "Use Share in a table's action bar to copy the table link and show its QR code. Anyone who opens that link can watch as a spectator without taking a seat.",
      "Spectators see the latest board published by the host and cannot send moves. Players opens the participants drawer with seated players and spectators, and you can leave at any time.",
      "Share links only identify the game and table — they do not contain hands, codes, or other hidden state. In the lobby you can also observe a player who is currently at a table.",
    ],
  },
};

const MODE_PANEL_CHIPS = {
  ai: [
    ["friends", "Play with friends"],
    ["solo", "Solo puzzles"],
    ["spectate", "Spectate & share"],
  ],
  friends: [
    ["ai", "How AI works"],
    ["solo", "Solo puzzles"],
    ["spectate", "Spectate & share"],
  ],
  solo: [
    ["ai", "How AI works"],
    ["friends", "Play with friends"],
    ["spectate", "Spectate & share"],
  ],
  spectate: [
    ["ai", "How AI works"],
    ["friends", "Play with friends"],
    ["solo", "Solo puzzles"],
  ],
};

function escapeFallback(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeString(value, max = 200) {
  if (value == null) return "";
  try {
    const raw = String(value);
    return raw.length > max ? raw.slice(0, max) : raw;
  } catch (error) {
    return "";
  }
}

function cleanQuery(value) {
  return safeString(value, QUERY_MAX)
    .replace(/\s+/g, " ")
    .trim();
}

function encodePart(value) {
  try {
    return encodeURIComponent(String(value == null ? "" : value));
  } catch (error) {
    return "";
  }
}

function decodePart(value) {
  try {
    return decodeURIComponent(String(value == null ? "" : value));
  } catch (error) {
    return String(value == null ? "" : value);
  }
}

function normalizeText(value) {
  return safeString(value, 400)
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normaliseRoute(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const view =
    source.view === "lobby" || source.view === "table"
      ? source.view
      : "home";
  const gameRaw = typeof source.game === "string" ? source.game.trim() : "";
  const game = /^[a-z0-9][a-z0-9-]{0,63}$/i.test(gameRaw)
    ? gameRaw
    : null;
  const tableRaw =
    typeof source.tableId === "string" ? source.tableId.trim() : "";
  const tableId = tableRaw
    ? safeString(tableRaw, 128).replace(/[^a-zA-Z0-9_-]/g, "")
    : null;
  const modeRaw =
    typeof source.mode === "string" ? source.mode.trim() : "";
  const mode = /^[a-z0-9-]{1,32}$/i.test(modeRaw) ? modeRaw : null;
  return {
    view,
    game: game || null,
    tableId: tableId || null,
    mode: mode || null,
  };
}

export function createExperience(ctx = {}, siteConfig = {}) {
  const context = ctx && typeof ctx === "object" ? ctx : {};
  const site = siteConfig && typeof siteConfig === "object" ? siteConfig : {};
  const escape =
    typeof context.escapeHtml === "function"
      ? (value) => context.escapeHtml(String(value == null ? "" : value))
      : escapeFallback;
  const ID = safeString(site.id, 64).trim() || SITE_ID;
  const AVATAR =
    safeString(site.defaultAvatar, 64).trim() || DEFAULT_AVATAR;
  const embedded = Boolean(context.IS_INDEX_EMBED);
  const autostart = Boolean(context.EMBED_AUTOSTART);

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${ID}:${panel}`,
    experienceId: ID,
    panel,
  });
  const homeView = viewForPanel("home");

  const getWindow = () => {
    try {
      return typeof window !== "undefined" && window ? window : null;
    } catch (error) {
      return null;
    }
  };

  const contextFromUrl = () => {
    const win = getWindow();
    let pathname = "";
    let search = "";
    try {
      pathname = safeString(win?.location?.pathname, 500);
      search = safeString(win?.location?.search, 1000);
    } catch (error) {}
    let params = null;
    try {
      params = new URLSearchParams(search);
    } catch (error) {
      params = null;
    }
    const game = params ? params.get("game") : null;
    const table = params ? params.get("table") : null;
    const mode = params ? params.get("mode") : null;
    let view = "home";
    if (/(^|\/)table\.html$/i.test(pathname) || table) {
      view = "table";
    } else if (/(^|\/)lobby\.html$/i.test(pathname)) {
      view = "lobby";
    }
    return normaliseRoute({
      view,
      game,
      tableId: table,
      mode,
    });
  };

  const readRouteContext = () => {
    const win = getWindow();
    try {
      const bridge = win && win.lodaliteIndex;
      if (bridge && typeof bridge.getContext === "function") {
        const raw = bridge.getContext();
        if (raw && typeof raw === "object") {
          return normaliseRoute(raw);
        }
      }
    } catch (error) {}
    return contextFromUrl();
  };

  let routeContext = readRouteContext();
  let currentPanel = "home";
  let mounted = false;
  let unmounted = false;
  let listenersAttached = false;
  let pageHideHandler = null;
  let autoIntroTimer = 0;
  let autoIntroHandler = null;
  let autoIntroCancelled = false;
  let hasRenderedPanel = false;

  const hideAssistant = () => {
    try {
      if (typeof context.hideAssistant === "function") {
        context.hideAssistant();
      }
    } catch (error) {}
  };
  const blink = () => {
    try {
      if (typeof context.blink === "function") context.blink();
    } catch (error) {}
  };
  const isDismissed = () => {
    try {
      return typeof context.isDismissed === "function"
        ? Boolean(context.isDismissed())
        : false;
    } catch (error) {
      return false;
    }
  };
  const readSeen = () => {
    try {
      const win = getWindow();
      return Boolean(
        win &&
          win.localStorage &&
          win.localStorage.getItem(WELCOME_KEY) === "1",
      );
    } catch (error) {
      return false;
    }
  };
  const markSeen = () => {
    try {
      const win = getWindow();
      if (win && win.localStorage) {
        win.localStorage.setItem(WELCOME_KEY, "1");
      }
    } catch (error) {}
  };
  const navigatePanel = (panel, options) => {
    currentPanel = panel;
    try {
      if (typeof context.navigate === "function") {
        context.navigate(viewForPanel(panel), options);
      }
    } catch (error) {}
  };

  const parseGuidePanel = (panel) => {
    if (typeof panel !== "string" || !panel.startsWith("game:")) {
      return null;
    }
    const rest = panel.slice(5);
    const separator = rest.indexOf(":");
    const id = separator === -1 ? rest : rest.slice(0, separator);
    const section =
      separator === -1 ? "" : rest.slice(separator + 1);
    if (!id || (section && !GUIDE_SECTIONS.has(section))) {
      return null;
    }
    const guide = getGuide(id);
    if (!guide) return null;
    return { id, section, guide };
  };

  const parseFamilyPanel = (panel) => {
    if (panel === "library") return { family: null };
    if (typeof panel !== "string" || !panel.startsWith("library:")) {
      return null;
    }
    const raw = panel.slice(8).trim();
    if (!raw || raw.toLowerCase() === "all") return { family: null };
    const family = findFamily(decodePart(raw));
    if (!family) return null;
    return { family };
  };

  const inGameContext = (id) =>
    Boolean(
      id &&
        routeContext &&
        (routeContext.view === "lobby" ||
          routeContext.view === "table") &&
        routeContext.game === id,
    );

  const panelChips = (items, className = "chips") => {
    const visible = embedded
      ? items.filter((item) => item.action !== "network")
      : items;
    return `
    <div class="${escape(className)}">
      ${visible
        .map(
          (item) =>
            `<button type="button" class="chip experience-action" data-experience-action="${escape(item.action)}"${item.pressed ? ' aria-pressed="true"' : ""}>${escape(item.label)}</button>`,
        )
        .join("\n      ")}
    </div>
  `;
  };

  const backButton = `<button type="button" class="back" data-action="back">← Back</button>`;

  const askForm = (value = "") => `
    <form class="experience-form" data-experience-form="ask">
      <input class="experience-input" name="query" type="search" value="${escape(value)}" placeholder="Ask about a game, e.g. chess controls" autocomplete="off" aria-label="Ask about a Lodalite game" />
      <button class="chip experience-action" type="submit">Ask INDEX</button>
    </form>
  `;

  const modeBlock = (mode, extraNote = "") => {
    const entry = MODE_PLAYING[mode] || MODE_PLAYING["two-seat"];
    return `
    <div class="section-label">${escape(MODE_LABELS[mode] || "Shared")} play on Lodalite</div>
    <p class="experience-copy"><strong>${escape(entry.title)}</strong></p>
    <ul class="experience-list">
      ${entry.items.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
    ${extraNote ? `<p class="experience-copy">${escape(extraNote)}</p>` : ""}
  `;
  };

  const welcomePanel = () => `
    <div class="prompt">Welcome to Lodalite</div>
    <p class="experience-copy">Lodalite is a browser game library with ${TOTAL_GAMES} games — no accounts to create. Pick a game and play. Quick Play starts the Regular AI right away; Create Table opens a table for a friend, with invites, share links, and QR codes.</p>
    <p class="experience-copy">There are four ways to play: two-seat games against the AI or a friend; Euchre at a configurable four-seat table; local four-seat AI games with one human and three AI opponents; and solo puzzles. Lobbies list named Easy, Regular, and Pro AI opponents, and spectators can watch tables.</p>
    <p class="experience-copy">Ask me about a game, or browse the library by family.</p>
    ${askForm()}
    ${panelChips([
      { action: "library", label: "Browse games" },
      { action: "ai", label: "How AI works" },
      { action: "friends", label: "Play with friends" },
      { action: "solo", label: "Solo puzzles" },
      { action: "spectate", label: "Spectate & share" },
      { action: "home", label: "Lodalite home" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const homePanel = () => `
    <div class="prompt">Lodalite</div>
    <p class="experience-copy"><strong>Lodalite</strong> is a library of ${TOTAL_GAMES} browser games: two-seat duels, a configurable Euchre table, local four-seat AI games, and solo puzzles. Ask me about a game or browse by family.</p>
    ${askForm()}
    ${panelChips([
      { action: "library", label: "Browse library" },
      { action: "welcome", label: "Welcome & overview" },
      { action: "ai", label: "How AI works" },
      { action: "friends", label: "Play with friends" },
      { action: "solo", label: "Solo puzzles" },
      { action: "spectate", label: "Spectate & share" },
      { action: "ask", label: "Ask INDEX" },
    ])}
    ${panelChips([
      { action: "start-over", label: "Start over" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const modePanel = (mode) => {
    const page = MODE_PAGES[mode];
    if (!page) return null;
    const otherChips = (MODE_PANEL_CHIPS[mode] || []).map(
      ([action, label]) => ({ action, label }),
    );
    return `
    ${backButton}
    <div class="prompt">${escape(page.title)}</div>
    ${page.paragraphs
      .map((copy) => `<p class="experience-copy">${escape(copy)}</p>`)
      .join("\n    ")}
    ${panelChips([
      { action: "library", label: "Browse games" },
      ...otherChips,
    ])}
    ${panelChips([
      { action: "home", label: "Lodalite home" },
      { action: "start-over", label: "Start over" },
      { action: "network", label: "Other projects" },
    ])}
  `;
  };

  const gameChip = (guide) => ({
    action: `game:${guide.id}`,
    label: guide.name,
  });

  const libraryPanel = (family) => {
    const games = family
      ? GUIDE_LIST.filter((guide) => guide.family === family)
      : GUIDE_LIST;
    const familyChips = [
      {
        action: "library",
        label: "All families",
        pressed: !family,
      },
      ...FAMILIES.map((name) => ({
        action: `library-family:${encodePart(name)}`,
        label: name,
        pressed: family === name,
      })),
    ];

    let content = "";
    if (!games.length) {
      content = `<p class="experience-copy">${family ? `No ${escape(family)} guides are ready yet. Try another family or ask me about a game.` : "Game guides are still being prepared. Try asking me about a game, or check another family."}</p>`;
    } else if (family) {
      content = `
    <div class="section-label">${escape(family)}</div>
    ${panelChips(games.map(gameChip))}
      `;
    } else {
      content = FAMILIES.map((name) => {
        const group = games.filter((guide) => guide.family === name);
        if (!group.length) return "";
        return `
    <div class="section-label">${escape(name)}</div>
    ${panelChips(group.map(gameChip))}
        `;
      }).join("\n");
    }

    return `
    ${backButton}
    <div class="prompt">Game library</div>
    <p class="experience-copy">${TOTAL_GAMES} games grouped by family. Pick a family or a game for its guide.</p>
    ${panelChips(familyChips)}
    ${content}
    ${panelChips([
      { action: "ask", label: "Ask INDEX" },
      { action: "home", label: "Lodalite home" },
      { action: "start-over", label: "Start over" },
      { action: "network", label: "Other projects" },
    ])}
  `;
  };

  const guideTabs = (id, selected) => {
    const tabs = [
      { action: `game:${id}`, label: "Overview", pressed: !selected },
      {
        action: `game:${id}:rules`,
        label: "Rules",
        pressed: selected === "rules",
      },
      {
        action: `game:${id}:controls`,
        label: "Controls",
        pressed: selected === "controls",
      },
      {
        action: `game:${id}:advice`,
        label: "Advice",
        pressed: selected === "advice",
      },
    ];
    return panelChips(tabs);
  };

  const guidePanel = (info) => {
    const { guide, id, section } = info;
    const extraNote = guide.alsoSolo
      ? "Gem Miner also has a Solo button in the lobby for a one-seat round alongside two-seat Quick Play and tables; spectators can watch from the lobby or a share link."
      : "";
    const canOpen = !inGameContext(id);
    const gameActions = [];
    if (canOpen) {
      gameActions.push({ action: `open-game:${id}`, label: "Open game" });
    }
    gameActions.push({ action: "library", label: "Browse library" });
    gameActions.push({ action: "ask", label: "Ask INDEX" });
    gameActions.push({ action: "start-over", label: "Start over" });
    gameActions.push({ action: "network", label: "Other projects" });

    return `
    ${backButton}
    <div class="prompt">${escape(guide.name)}</div>
    <p class="experience-copy"><strong>${escape(guide.name)}</strong> · ${escape(guide.family)} · ${escape(MODE_LABELS[guide.mode] || guide.mode)}</p>
    <p class="experience-copy">${escape(guide.summary)}</p>
    ${guideTabs(id, section)}
    ${modeBlock(guide.mode, extraNote)}
    <div class="section-label">Rules</div>
    <ul class="experience-list">
      ${guide.rules.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
    <div class="section-label">Controls</div>
    <ul class="experience-list">
      ${guide.controls.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
    <div class="section-label">Advice</div>
    <ul class="experience-list">
      ${guide.advice.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
    ${
      canOpen
        ? `<p class="experience-copy">Open ${escape(guide.name)} in its lobby when you are ready to play.</p>`
        : `<p class="experience-copy">You are already in ${escape(guide.name)}'s ${escape(routeContext.view === "table" ? "table" : "lobby")}.</p>`
    }
    ${panelChips(gameActions)}
  `;
  };

  const suggestionGuides = () => {
    if (GUIDE_LIST.length) {
      return GUIDE_LIST.slice(0, 3).map((guide) => ({
        action: `ask:${encodePart(`How do I play ${guide.name}?`)}`,
        label: `How do I play ${guide.name}?`,
      }));
    }
    return [
      { action: "ask:How do I play chess?", label: "How do I play chess?" },
      { action: "ask:Solitaire controls", label: "Solitaire controls" },
      { action: "ask:Euchre tips", label: "Euchre tips" },
    ];
  };

  const askSuggestions = (heading = "Try one of these") => `
    <div class="section-label">${escape(heading)}</div>
    ${panelChips([
      ...suggestionGuides(),
      { action: "library", label: "Browse library" },
      { action: "ask", label: "Ask again" },
    ])}
  `;

  const gameAnswerSection = (guide, intent) => {
    if (intent === "rules") {
      return `
    <div class="section-label">Rules</div>
    <ul class="experience-list">
      ${guide.rules.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
      `;
    }
    if (intent === "controls") {
      return `
    <div class="section-label">Controls</div>
    <ul class="experience-list">
      ${guide.controls.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
      `;
    }
    if (intent === "advice") {
      return `
    <div class="section-label">Advice</div>
    <ul class="experience-list">
      ${guide.advice.map((item) => `<li>${escape(item)}</li>`).join("\n      ")}
    </ul>
      `;
    }
    if (intent === "ai") {
      const copy =
        guide.mode === "two-seat"
          ? "Quick Play starts a match against the Regular AI, and the lobby lists named Easy, Regular, and Pro AI opponents. AI moves take a short pause and use the same seat and move validation as yours."
          : guide.mode === "euchre"
            ? "Quick Play starts a four-seat table with three AI opponents. Configure Table lets you choose open seats or named Easy, Regular, and Pro AI opponents for West, North, and East."
            : guide.mode === "local-four"
              ? "Use Play vs AI in the lobby to start a local four-seat table: you against three AI opponents. The other seats are AI-only."
              : "This is a single-player solo game with no AI seats; the puzzle logic runs locally in your browser.";
      return `<p class="experience-copy">${escape(copy)}</p>`;
    }
    if (intent === "friends") {
      const copy =
        guide.mode === "two-seat"
          ? "Create Table in the lobby, then invite an available player from the players list. Invitations last 30 seconds. At the table, Share gives you the link and QR code for spectators, and Rematch starts another round."
          : guide.mode === "euchre"
            ? "Configure Table lets you open seats for West, North, and East alongside AI options. Other players can take open seats from the lobby. Use Share at the table for the link and QR code."
            : guide.mode === "local-four"
              ? "This is a local four-seat game with one human and three AI seats, so there are no inviteable human seats. Other people can still watch as spectators through the Share link and QR code."
              : "This is a one-seat solo table, so there are no inviteable human seats. Spectators can still watch from the lobby or the Share link and QR code.";
      return `<p class="experience-copy">${escape(copy)}</p>`;
    }
    if (intent === "spectate") {
      const copy =
        "At the table, Share copies the table link and shows its QR code. Anyone opening it can watch as a spectator without taking a seat; spectators see the host's latest board and cannot send moves. Players lists seats and spectators.";
      return `<p class="experience-copy">${escape(copy)}</p>`;
    }
    if (intent === "solo") {
      const copy =
        guide.mode === "solo"
          ? "This is a solo game: start it from the lobby's Play or Deal button as a one-seat table (not joinable, but spectators can watch from the lobby or a share link). Solitaire offers Draw 1/3 and redeal options before dealing."
          : guide.alsoSolo
            ? "Gem Miner has a Solo button in the lobby for a one-seat game alongside Quick Play and two-seat tables; spectators can watch from the lobby or a share link."
            : "This game is not a solo puzzle; it uses its own table mode. Solo games in Lodalite are Solitaire, Mastermind, Mahjong Solitaire, Peg Solitaire, and Sudoku.";
      return `<p class="experience-copy">${escape(copy)}</p>`;
    }
    return `<p class="experience-copy">${escape(guide.summary)}</p>`;
  };

  const guideAnswerPanel = (guide, intent) => {
    const intentLabel =
      intent === "rules"
        ? "Rules"
        : intent === "controls"
          ? "Controls"
          : intent === "advice"
            ? "Advice"
            : intent === "ai"
              ? "Playing vs AI"
              : intent === "friends"
                ? "Friends & tables"
                : intent === "spectate"
                  ? "Spectating & sharing"
                  : intent === "solo"
                    ? "Solo"
                    : "Overview";
    const chips = [
      { action: `game:${guide.id}`, label: `Open ${guide.name} guide` },
    ];
    if (intent !== "rules") {
      chips.push({
        action: `ask:${encodePart(`${guide.name} rules`)}`,
        label: "Rules",
      });
    }
    if (intent !== "controls") {
      chips.push({
        action: `ask:${encodePart(`${guide.name} controls`)}`,
        label: "Controls",
      });
    }
    if (intent !== "advice") {
      chips.push({
        action: `ask:${encodePart(`${guide.name} tips`)}`,
        label: "Advice",
      });
    }
    if (intent !== "ai") {
      chips.push({
        action: `ask:${encodePart(`${guide.name} vs AI`)}`,
        label: "Vs AI",
      });
    }
    if (!inGameContext(guide.id)) {
      chips.push({
        action: `open-game:${guide.id}`,
        label: "Open game",
      });
    }
    chips.push({ action: "network", label: "Other projects" });
    return {
      prompt: `Ask INDEX · ${guide.name}`,
      html: `
    <div class="prompt">${escape(guide.name)} · ${escape(intentLabel)}</div>
    <p class="experience-copy">${escape(guide.name)} · ${escape(guide.family)} · ${escape(MODE_LABELS[guide.mode] || guide.mode)}</p>
    ${gameAnswerSection(guide, intent)}
    ${modeBlock(guide.mode)}
    ${panelChips(chips)}
    ${panelChips([
      { action: "ask", label: "Ask another question" },
      { action: "home", label: "Lodalite home" },
      { action: "network", label: "Other projects" },
    ])}
      `,
    };
  };

  const buildGameMatcher = () => {
    const entries = [];
    for (const guide of GUIDE_LIST) {
      const keys = new Set();
      const add = (value) => {
        const normalized = normalizeText(value);
        if (normalized && normalized.length >= 2) keys.add(normalized);
      };
      add(guide.id);
      add(guide.id.replace(/-/g, " "));
      add(guide.name);
      for (const alias of guide.aliases || []) add(alias);
      for (const key of keys) {
        entries.push({ key, guide });
      }
    }
    entries.sort((a, b) => b.key.length - a.key.length);
    return entries;
  };

  const gameMatchers = buildGameMatcher();

  const findAskGame = (normalizedQuery) => {
    if (!normalizedQuery) return null;
    const padded = ` ${normalizedQuery} `;
    for (const entry of gameMatchers) {
      if (padded.includes(` ${entry.key} `)) return entry.guide;
    }
    return null;
  };

  const detectIntent = (normalizedQuery) => {
    if (/\bwhat should i do\b/.test(normalizedQuery)) return "advice";
    if (
      /\b(controls?|click|tap|drag|keyboard|keys?|buttons?|interface|ui|right click|how do i move|how to move|select|selecting)\b/.test(
        normalizedQuery,
      )
    ) {
      return "controls";
    }
    if (/\b(spectat\w*|watch\w*|observer\w*)\b/.test(normalizedQuery)) {
      return "spectate";
    }
    if (
      /\b(multiplayer|friends?|invite\w*|tables?|lobby|share|sharing|qr|links?|play with)\b/.test(
        normalizedQuery,
      )
    ) {
      return "friends";
    }
    if (
      /\b(ai|computer|robot|bot|difficulty|opponent\w*|easy|regular|pro)\b/.test(
        normalizedQuery,
      )
    ) {
      return "ai";
    }
    if (
      /\b(tips?|advice|strateg\w*|hints?|beginner|improve|beat|better)\b/.test(
        normalizedQuery,
      )
    ) {
      return "advice";
    }
    if (
      /\b(rules?|how to play|how do i play|how does .* work|objective|win|winning|scor\w*|legal|setup|set up)\b/.test(
        normalizedQuery,
      )
    ) {
      return "rules";
    }
    if (/\b(solo|single player|puzzle)\b/.test(normalizedQuery)) {
      return "solo";
    }
    return "overview";
  };

  const resolveAsk = (rawQuery) => {
    const query = cleanQuery(rawQuery);
    const normalized = normalizeText(query);
    if (!normalized) return { kind: "empty", query };
    const guide = findAskGame(normalized);
    const intent = detectIntent(normalized);
    if (guide) return { kind: "game", query, guide, intent };
    if (
      intent === "ai" ||
      intent === "friends" ||
      intent === "solo" ||
      intent === "spectate"
    ) {
      return { kind: "mode", query, mode: intent };
    }
    if (intent === "advice" || intent === "rules" || intent === "controls") {
      return { kind: "help", query, intent };
    }
    return { kind: "unknown", query };
  };

  const answerPanel = (rawQuery) => {
    const answer = resolveAsk(rawQuery);
    if (answer.kind === "empty") {
      return askHomeHtml();
    }
    if (answer.kind === "game") {
      const panel = guideAnswerPanel(answer.guide, answer.intent);
      return `${backButton}\n${panel.html}`;
    }
    if (answer.kind === "mode") {
      return `${backButton}\n${modePanel(answer.mode).replace(backButton, "")}`;
    }
    if (answer.kind === "help") {
      const label =
        answer.intent === "advice"
          ? "advice"
          : answer.intent === "rules"
            ? "rules"
            : "controls";
      return `
    ${backButton}
    <div class="prompt">Which game?</div>
    <p class="experience-copy">I can help with ${escape(label)} for any game in Lodalite — tell me which game you mean. I won't guess at rules or controls.</p>
    ${askForm(answer.query)}
    ${askSuggestions("Pick a game")}
    ${panelChips([
      { action: "home", label: "Lodalite home" },
      { action: "network", label: "Other projects" },
    ])}
      `;
    }
    return `
    ${backButton}
    <div class="prompt">I don't know that one</div>
    <p class="experience-copy">I couldn't match “${escape(answer.query)}” to a Lodalite game or guide. I only answer from the game library here, so I won't make something up.</p>
    <p class="experience-copy">Try a game name or alias, or ask about rules, controls, advice, playing vs AI, friends, or spectating.</p>
    ${askForm(answer.query)}
    ${askSuggestions("Try a game")}
    ${panelChips([
      { action: "home", label: "Lodalite home" },
      { action: "library", label: "Browse library" },
      { action: "network", label: "Other projects" },
    ])}
    `;
  };

  const askHomeHtml = () => `
    ${backButton}
    <div class="prompt">Ask INDEX</div>
    <p class="experience-copy">Ask about any Lodalite game, or ask how to play, controls, tips, playing vs AI, playing with friends, or spectating. Answers come only from the game guides on this site.</p>
    ${askForm()}
    ${askSuggestions("Try a question")}
    ${panelChips([
      { action: "library", label: "Browse library" },
      { action: "home", label: "Lodalite home" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const panelHtml = (panel) => {
    if (typeof panel !== "string" || !panel) return null;
    if (panel === "welcome") return welcomePanel();
    if (panel === "home") return homePanel();
    if (MODE_PANELS.has(panel)) return modePanel(panel);
    if (panel === "library" || panel.startsWith("library:")) {
      const parsed = parseFamilyPanel(panel);
      if (!parsed) return null;
      return libraryPanel(parsed.family);
    }
    if (panel === "ask") return askHomeHtml();
    if (panel.startsWith("ask:")) {
      return answerPanel(decodePart(panel.slice(4)));
    }
    if (panel.startsWith("game:")) {
      const info = parseGuidePanel(panel);
      if (!info) return null;
      return guidePanel(info);
    }
    return null;
  };

  const render = (panel) => {
    try {
      if (typeof panel === "string" && panel) {
        currentPanel = panel;
        if (panel.startsWith("game:")) hasRenderedPanel = true;
      }
      let html = panelHtml(panel);
      if (html === null) return null;
      return { html, accessory: AVATAR, avatar: AVATAR };
    } catch (error) {
      try {
        return {
          html: `<div class="prompt">Lodalite</div><p class="experience-copy">Lodalite had a small interface hiccup. Try again, or ask me about a game.</p>`,
          accessory: AVATAR,
          avatar: AVATAR,
        };
      } catch (fallbackError) {
        return { html: "", accessory: AVATAR, avatar: AVATAR };
      }
    }
  };

  const parentPanel = (panel) => {
    if (typeof panel !== "string") return null;
    if (panel.startsWith("game:")) {
      const info = parseGuidePanel(panel);
      return info && info.section ? `game:${info.id}` : "library";
    }
    if (panel.startsWith("library:")) return "library";
    if (panel === "library") return "home";
    if (panel === "ask" || panel.startsWith("ask:")) return "home";
    if (MODE_PANELS.has(panel) || panel === "welcome") return "home";
    return null;
  };

  const openGame = (id) => {
    const guide = getGuide(id);
    if (!guide) return false;
    hideAssistant();
    if (inGameContext(id)) return true;
    const win = getWindow();
    const url = `/lobby.html?game=${encodePart(id)}`;
    try {
      if (win && win.location) {
        if (typeof win.location.assign === "function") {
          win.location.assign(url);
        } else {
          win.location.href = url;
        }
      }
    } catch (error) {}
    return true;
  };

  const handleRoute = (next) => {
    const previous = routeContext;
    routeContext = normalizeContext(next);
    if (!mounted || !previous) return;
    const info = parseGuidePanel(currentPanel);
    if (!info) return;
    if (
      previous.view === routeContext.view &&
      previous.game === routeContext.game
    ) {
      return;
    }
    const nextId = routeContext.game;
    if (nextId && getGuide(nextId)) {
      const suffix = info.section ? `:${info.section}` : "";
      navigatePanel(`game:${nextId}${suffix}`, { replace: true });
    } else if (routeContext.view === "home" || !nextId) {
      navigatePanel("home", { replace: true });
    } else {
      navigatePanel("home", { replace: true });
    }
  };

  const normalizeContext = (raw) => normaliseRoute(raw);

  const onRouteEvent = (event) => {
    try {
      const detail = event && event.detail;
      const next =
        detail && typeof detail === "object"
          ? normaliseRoute(detail)
          : readRouteContext();
      handleRoute(next);
    } catch (error) {}
  };

  const attachRouteListener = () => {
    if (listenersAttached) return;
    const win = getWindow();
    if (!win || typeof win.addEventListener !== "function") return;
    try {
      win.addEventListener("lodalite:route", onRouteEvent);
      listenersAttached = true;
    } catch (error) {}
  };

  const detachRouteListener = () => {
    if (!listenersAttached) return;
    const win = getWindow();
    if (win && typeof win.removeEventListener === "function") {
      try {
        win.removeEventListener("lodalite:route", onRouteEvent);
      } catch (error) {}
    }
    listenersAttached = false;
  };

  const detachPageHide = () => {
    const win = getWindow();
    if (win && pageHideHandler && typeof win.removeEventListener === "function") {
      try {
        win.removeEventListener("pagehide", pageHideHandler);
      } catch (error) {}
    }
    pageHideHandler = null;
  };

  const cancelAutoIntro = () => {
    if (autoIntroTimer) {
      const win = getWindow();
      if (win && typeof win.clearTimeout === "function") {
        try {
          win.clearTimeout(autoIntroTimer);
        } catch (error) {}
      }
    }
    autoIntroTimer = 0;
    const win = getWindow();
    if (
      win &&
      autoIntroHandler &&
      typeof win.removeEventListener === "function"
    ) {
      try {
        win.removeEventListener("pointerdown", autoIntroHandler, true);
        win.removeEventListener("keydown", autoIntroHandler, true);
        win.removeEventListener("scroll", autoIntroHandler, true);
      } catch (error) {}
    }
    autoIntroHandler = null;
  };

  const scheduleWelcome = () => {
    if (
      embedded ||
      readSeen() ||
      isDismissed() ||
      unmounted ||
      routeContext.view !== "home" ||
      currentPanel.startsWith("game:") ||
      currentPanel === "welcome"
    ) {
      return;
    }
    const win = getWindow();
    if (!win || typeof win.setTimeout !== "function") return;
    cancelAutoIntro();
    autoIntroCancelled = false;
    autoIntroHandler = () => {
      autoIntroCancelled = true;
      cancelAutoIntro();
    };
    if (typeof win.addEventListener === "function") {
      try {
        win.addEventListener("pointerdown", autoIntroHandler, {
          capture: true,
          once: true,
        });
        win.addEventListener("keydown", autoIntroHandler, {
          capture: true,
          once: true,
        });
        win.addEventListener("scroll", autoIntroHandler, {
          capture: true,
          once: true,
        });
      } catch (error) {}
    }
    autoIntroTimer = win.setTimeout(() => {
      try {
        autoIntroTimer = 0;
        cancelAutoIntro();
        if (
          autoIntroCancelled ||
          embedded ||
          unmounted ||
          isDismissed() ||
          readSeen() ||
          routeContext.view !== "home" ||
          currentPanel.startsWith("game:") ||
          currentPanel === "welcome"
        ) {
          return;
        }
        autoIntroCancelled = true;
        markSeen();
        navigatePanel("welcome", { reset: true });
        blink();
      } catch (error) {}
    }, WELCOME_DELAY_MS);
  };

  const welcomePanelForOpen = () => {
    if (
      routeContext.view === "home" &&
      !embedded &&
      !readSeen()
    ) {
      markSeen();
      return "welcome";
    }
    if (
      (routeContext.view === "lobby" || routeContext.view === "table") &&
      routeContext.game &&
      getGuide(routeContext.game)
    ) {
      return `game:${routeContext.game}`;
    }
    return "home";
  };

  const onAction = (rawAction) => {
    try {
      const action = safeString(rawAction, 400).trim();
      if (!action) return false;
      if (action === "home" || action === "start-over") {
        cancelAutoIntro();
        navigatePanel("home", { reset: true });
        return true;
      }
      if (action === "welcome" || action === "replay") {
        cancelAutoIntro();
        markSeen();
        navigatePanel("welcome", { reset: true });
        return true;
      }
      if (action === "dismiss") {
        cancelAutoIntro();
        hideAssistant();
        return true;
      }
      if (action === "network") {
        try {
          if (typeof context.openNetwork === "function") {
            context.openNetwork();
            return true;
          }
        } catch (error) {}
        return false;
      }
      if (action === "back") {
        const parent = parentPanel(currentPanel);
        if (!parent) return false;
        navigatePanel(parent);
        return true;
      }
      if (action === "library") {
        navigatePanel("library");
        return true;
      }
      if (MODE_PANELS.has(action)) {
        navigatePanel(action);
        return true;
      }
      if (action === "ask") {
        navigatePanel("ask");
        return true;
      }
      if (action.startsWith("ask:")) {
        const query = cleanQuery(decodePart(action.slice(4)));
        if (!query) return false;
        navigatePanel(`ask:${encodePart(query)}`);
        return true;
      }
      if (action.startsWith("panel:")) {
        const panel = action.slice(6);
        if (!panelHtml(panel)) return false;
        navigatePanel(panel);
        return true;
      }
      if (action.startsWith("mode:")) {
        const mode = action.slice(5);
        if (!MODE_PANELS.has(mode)) return false;
        navigatePanel(mode);
        return true;
      }
      if (action.startsWith("library-family:")) {
        const family = findFamily(decodePart(action.slice(15)));
        if (!family) return false;
        navigatePanel(`library:${encodePart(family)}`);
        return true;
      }
      if (action.startsWith("family:")) {
        const family = findFamily(decodePart(action.slice(7)));
        if (!family) return false;
        navigatePanel(`library:${encodePart(family)}`);
        return true;
      }
      if (action.startsWith("library:")) {
        const family = findFamily(decodePart(action.slice(8)));
        if (!family) return false;
        navigatePanel(`library:${encodePart(family)}`);
        return true;
      }
      if (action === "open-game") {
        const info = parseGuidePanel(currentPanel);
        if (!info) return false;
        return openGame(info.id);
      }
      if (action.startsWith("open-game:")) {
        const id = action.slice(10).trim();
        return openGame(id);
      }
      if (action.startsWith("game:")) {
        const info = parseGuidePanel(action);
        if (!info) return false;
        navigatePanel(action);
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  };

  const onSubmit = (form) => {
    try {
      if (!form) return;
      const input =
        (typeof form.querySelector === "function"
          ? form.querySelector("input.experience-input") ||
            form.querySelector(".experience-input") ||
            form.querySelector("input")
          : null) || null;
      const query = cleanQuery(input ? input.value : "");
      if (!query) {
        navigatePanel("ask");
        return;
      }
      navigatePanel(`ask:${encodePart(query)}`);
    } catch (error) {}
  };

  const cleanupListeners = () => {
    cancelAutoIntro();
    detachRouteListener();
    detachPageHide();
  };

  const onHide = () => {
    cancelAutoIntro();
  };

  const onWake = () => {
    if (unmounted) return;
    attachRouteListener();
    routeContext = readRouteContext();
  };

  const mount = () => {
    try {
      if (mounted || unmounted) return;
      mounted = true;
      attachRouteListener();
      const win = getWindow();
      if (win && typeof win.addEventListener === "function") {
        pageHideHandler = () => {
          cleanupListeners();
        };
        win.addEventListener("pagehide", pageHideHandler);
      }
      blink();
      if (embedded) {
        if (autostart && !isDismissed()) {
          const w = getWindow();
          if (w && typeof w.setTimeout === "function") {
            autoIntroTimer = w.setTimeout(() => {
              autoIntroTimer = 0;
              if (isDismissed() || unmounted) return;
              navigatePanel("home", { reset: true });
              blink();
            }, 450);
          }
        }
        return;
      }
      scheduleWelcome();
    } catch (error) {}
  };

  const unmount = () => {
    try {
      if (unmounted) return;
      unmounted = true;
      mounted = false;
      cleanupListeners();
    } catch (error) {}
  };

  return {
    id: ID,
    defaultAvatar: AVATAR,
    homeLabel: "Game guide",
    openOnClick: true,
    open() {
      try {
        cancelAutoIntro();
        routeContext = readRouteContext();
        const panel = welcomePanelForOpen();
        navigatePanel(panel, { reset: true });
      } catch (error) {}
    },
    render,
    onAction,
    onSubmit,
    mount,
    onHide,
    onWake,
    unmount,
  };
}
