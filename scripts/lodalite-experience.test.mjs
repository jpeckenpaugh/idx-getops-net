import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createExperience } from "../experiences/lodalite.js";
import {
  FAMILIES,
  GUIDE_ERRORS,
  GUIDE_LIST,
  GROUPS,
  GUIDES,
  IS_COMPLETE,
  EXPECTED_GAME_IDS,
  MODES,
  REQUIRED_MODES,
  buildGuides,
  findFamily,
  getGuide,
  validateGuideEntry,
} from "../experiences/lodalite-guides/index.js";
import {
  createEnv,
  makeContext,
} from "./experience-test-support.mjs";

const SITE = JSON.parse(
  readFileSync(
    new URL("../sites/lodalite.net.json", import.meta.url),
    "utf8",
  ),
);
const IDX_SOURCE = readFileSync(
  new URL("../idx.js", import.meta.url),
  "utf8",
);
const WELCOME_KEY = "idx-lodalite-welcome-v1";
const hasGuides = GUIDE_LIST.length > 0;
const fullGuides = GUIDE_LIST.length === EXPECTED_GAME_IDS.length;

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map);
    },
  };
}

function installStorage(env, initial = {}) {
  const storage = memoryStorage(initial);
  env.window.localStorage = storage;
  env.localStorage = storage;
  return storage;
}

function runTimers(env) {
  for (const [id, timer] of Array.from(env.timers)) {
    env.timers.delete(id);
    timer.fn();
  }
}

function makeAskForm(env, value = "") {
  const form = env.addToDoc("form", { "data-experience-form": "ask" });
  env.add(form, "input", { class: "experience-input", value });
  return form;
}

function allRenderedHtml(app) {
  const panels = [
    "welcome",
    "home",
    "ai",
    "friends",
    "solo",
    "spectate",
    "library",
    "library:Classic",
    "library:Cards &amp; Dice",
    "ask",
    "ask:chess rules",
    "ask:spectate",
    "ask:zzzznotalodalitegame",
    ...GUIDE_LIST.map((guide) => `game:${guide.id}`),
    ...(GUIDE_LIST[0]
      ? [
          `game:${GUIDE_LIST[0].id}:rules`,
          `game:${GUIDE_LIST[0].id}:controls`,
          `game:${GUIDE_LIST[0].id}:advice`,
        ]
      : []),
  ];
  return panels
    .map((panel) => app.controller.render(panel))
    .filter(Boolean)
    .map((rendered) => rendered.html)
    .join("\n");
}

test("lodalite site config and NETWORK_HOSTS entry", () => {
  assert.deepEqual(SITE, {
    id: "lodalite",
    host: "lodalite.net",
    defaultAvatar: "games",
    module: "experiences/lodalite.js?v=1",
  });
  const match = IDX_SOURCE.match(
    /const NETWORK_HOSTS = new Set\(\[([\s\S]*?)\]\);/,
  );
  assert.ok(match, "NETWORK_HOSTS declaration is present");
  assert.match(match[1], /"lodalite\.net"/);
});

test("guide aggregator validates entries and tolerates placeholder groups", (t) => {
  assert.ok(Array.isArray(FAMILIES));
  assert.ok(Array.isArray(MODES));
  assert.ok(Array.isArray(EXPECTED_GAME_IDS));
  assert.equal(EXPECTED_GAME_IDS.length, 38);
  assert.equal(EXPECTED_GAME_IDS.length, Object.keys(REQUIRED_MODES).length);
  assert.ok(GUIDES && typeof GUIDES === "object");
  assert.ok(Array.isArray(GUIDE_LIST));
  assert.ok(Array.isArray(GUIDE_ERRORS));
  assert.ok(GROUPS && typeof GROUPS === "object");
  assert.equal(typeof IS_COMPLETE, "boolean");

  const valid = {
    name: "Tic-Tac-Toe",
    family: "Classic",
    mode: "two-seat",
    aliases: ["tic tac toe", "noughts and crosses"],
    summary: "Three in a row on a small grid.",
    rules: ["One", "Two", "Three", "Four"],
    controls: ["Tap a square", "Press New game", "Watch the turn highlight"],
    advice: ["Take the center", "Block threats", "Build a fork"],
  };
  const synthetic = buildGuides({
    classic: { "tic-tac-toe": valid },
  });
  assert.equal(synthetic.list.length, 1);
  assert.equal(synthetic.guides["tic-tac-toe"].name, "Tic-Tac-Toe");
  assert.equal(synthetic.errors.length, 0);
  assert.equal(synthetic.missing.length, 37);

  const invalidFamily = validateGuideEntry("tic-tac-toe", {
    ...valid,
    family: "Not A Family",
  });
  assert.ok(invalidFamily.errors.length > 0);
  assert.equal(invalidFamily.value, null);

  const htmlInText = validateGuideEntry("tic-tac-toe", {
    ...valid,
    summary: "<b>Three</b> in a row",
  });
  assert.ok(htmlInText.errors.some((error) => /HTML/.test(error)));
  assert.equal(htmlInText.value, null);

  const missingAlsoSolo = validateGuideEntry("gem-miner", {
    ...valid,
    name: "Gem Miner",
    aliases: ["minesweeper"],
  });
  assert.ok(
    missingAlsoSolo.errors.some((error) => /alsoSolo/.test(error)),
  );
  assert.equal(missingAlsoSolo.value, null);

  const empty = buildGuides({ classic: {}, strategy: {}, cards: {}, "word-solo": {} });
  assert.equal(empty.list.length, 0);
  assert.equal(empty.errors.length, 0);
  assert.equal(empty.missing.length, 38);

  if (!hasGuides) {
    t.diagnostic("guide groups are placeholders; fixture-specific assertions skipped");
    assert.equal(getGuide("chess"), null);
    return;
  }
  for (const guide of GUIDE_LIST) {
    const result = validateGuideEntry(guide.id, guide);
    assert.deepEqual(result.errors, [], `${guide.id} should validate`);
    assert.equal(guide.mode, REQUIRED_MODES[guide.id]);
  }
  assert.equal(findFamily("classic"), "Classic");
  assert.equal(findFamily("nope"), null);
  if (fullGuides) {
    assert.equal(GUIDE_ERRORS.length, 0, JSON.stringify(GUIDE_ERRORS));
    assert.equal(IS_COMPLETE, true);
  }
});

test("controller contract, open behavior, and missing APIs", (t) => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  const storage = installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  assert.equal(app.controller.id, "lodalite");
  assert.equal(app.controller.defaultAvatar, "games");
  assert.equal(typeof app.controller.homeLabel, "string");
  assert.equal(app.controller.homeLabel.length > 0, true);
  assert.equal(app.controller.openOnClick, true);
  for (const method of [
    "open",
    "render",
    "onAction",
    "onSubmit",
    "mount",
    "onHide",
    "onWake",
  ]) {
    assert.equal(typeof app.controller[method], "function", method);
  }

  app.controller.mount();
  assert.equal(app.blinkCalls(), 1);
  assert.equal(app.navigations.length, 0);
  assert.equal(app.notes.length, 0);
  assert.equal(env.timers.size, 0, "seen welcome should not schedule");
  app.controller.open();
  assert.equal(app.navigations.length, 1);
  assert.deepEqual(app.lastNavigation(), {
    view: {
      type: "experience",
      key: "lodalite:home",
      experienceId: "lodalite",
      panel: "home",
    },
    options: { reset: true },
  });

  assert.equal(app.controller.render("does-not-exist"), null);
  assert.equal(app.controller.render(""), null);
  assert.equal(app.controller.render("game:not-a-game"), null);
  if (hasGuides) {
    assert.equal(app.controller.render(`game:${GUIDE_LIST[0].id}:bogus`), null);
  }
  assert.equal(app.controller.onAction("unknown-action"), false);

  // Missing browser APIs must not throw during mount/render/cleanup.
  const bare = createEnv({ pathname: "/", host: "lodalite.net" });
  bare.window.addEventListener = undefined;
  bare.window.removeEventListener = undefined;
  delete bare.window.localStorage;
  bare.window.lodaliteIndex = undefined;
  const bareApp = makeContext(createExperience, SITE, bare);
  assert.doesNotThrow(() => bareApp.controller.mount());
  assert.equal(bareApp.controller.render("home") !== null, true);
  assert.doesNotThrow(() => bareApp.controller.onHide());
  assert.doesNotThrow(() => bareApp.controller.onWake());
  assert.doesNotThrow(() => bareApp.controller.unmount());

  // Custom site avatar is honoured, with "games" as the default.
  const custom = makeContext(createExperience, {
    ...SITE,
    defaultAvatar: undefined,
  }, createEnv({ pathname: "/", host: "lodalite.net" }));
  assert.equal(custom.controller.defaultAvatar, "games");
  void storage;
  void t;
});

test("welcome, home hub, and mode explainer panels", () => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  const welcome = app.controller.render("welcome");
  assert.ok(welcome);
  assert.equal(welcome.avatar, "games");
  assert.equal(welcome.accessory, "games");
  assert.match(welcome.html, /Welcome to Lodalite/);
  assert.match(welcome.html, /38 games/);
  assert.match(welcome.html, /Quick Play/);
  assert.match(welcome.html, /Create Table/);
  assert.match(welcome.html, /invite/i);
  assert.match(welcome.html, /Share/i);
  assert.match(welcome.html, /QR/);
  assert.match(welcome.html, /spectators?/i);
  assert.match(welcome.html, /Easy, Regular, and Pro/);
  assert.match(welcome.html, /data-experience-form="ask"/);
  assert.match(welcome.html, /class="experience-input"/);
  for (const action of [
    "library",
    "ai",
    "friends",
    "solo",
    "spectate",
    "home",
    "network",
  ]) {
    assert.match(
      welcome.html,
      new RegExp(`data-experience-action="${action}"`),
    );
  }

  const home = app.controller.render("home");
  assert.ok(home);
  assert.match(home.html, /class="prompt">Lodalite</);
  assert.match(home.html, /38 browser games/);
  assert.match(home.html, /data-experience-form="ask"/);
  assert.match(home.html, /class="experience-input"/);
  for (const action of [
    "library",
    "welcome",
    "ai",
    "friends",
    "solo",
    "spectate",
    "ask",
    "start-over",
    "network",
  ]) {
    assert.match(
      home.html,
      new RegExp(`data-experience-action="${action}"`),
    );
  }

  const ai = app.controller.render("ai");
  assert.match(ai.html, /Playing against AI/);
  assert.match(
    ai.html,
    /Every two-seat, Euchre, and local four-seat game has named AI opponents/,
  );
  assert.match(ai.html, /Easy, Regular, and Pro/);
  assert.match(ai.html, /Quick Play/);
  assert.match(ai.html, /Configure Table/);
  assert.match(ai.html, /Play vs AI/);
  assert.match(
    ai.html,
    /Solo games are single-player puzzles without AI seats/,
  );
  assert.doesNotMatch(ai.html, /Every game has named AI/);
  assert.match(ai.html, /data-experience-action="friends"/);

  const friends = app.controller.render("friends");
  assert.match(friends.html, /Play with friends/);
  assert.match(friends.html, /Create Table/);
  assert.match(friends.html, /invite/i);
  assert.match(friends.html, /QR/);
  assert.match(friends.html, /Rematch/);

  const solo = app.controller.render("solo");
  assert.match(solo.html, /Solo puzzles/);
  assert.match(solo.html, /Solitaire/);
  assert.match(solo.html, /Draw 1/);
  assert.match(solo.html, /redeal/i);
  assert.match(solo.html, /Gem Miner/);
  assert.match(solo.html, /one-seat tables/);
  assert.match(solo.html, /cannot be joined or invited to/);
  assert.match(solo.html, /spectators can watch them from the lobby or a share link/);
  assert.doesNotMatch(solo.html, /private local|not listed in the public lobby/);

  const spectate = app.controller.render("spectate");
  assert.match(spectate.html, /Spectate and share/);
  assert.match(spectate.html, /QR/);
  assert.match(spectate.html, /spectator/i);
  assert.match(spectate.html, /cannot send moves/);

  for (const panel of ["welcome", "home", "ai", "friends", "solo", "spectate"]) {
    const rendered = app.controller.render(panel);
    assert.doesNotMatch(rendered.html, /undefined|NaN|\[object Object\]/);
    assert.doesNotMatch(rendered.html, /<script/i);
  }
});

test("welcome auto-opens once on home view only", (t) => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  const storage = installStorage(env);
  const app = makeContext(createExperience, SITE, env);
  app.controller.mount();
  assert.equal(env.timers.size, 1);
  assert.equal(app.navigations.length, 0);
  const timer = Array.from(env.timers.values())[0];
  assert.ok(timer.ms > 0 && timer.ms <= 3000);
  runTimers(env);
  assert.equal(app.navigations.length, 1);
  assert.deepEqual(app.lastNavigation(), {
    view: {
      type: "experience",
      key: "lodalite:welcome",
      experienceId: "lodalite",
      panel: "welcome",
    },
    options: { reset: true },
  });
  assert.equal(app.blinkCalls(), 2);
  assert.equal(storage.getItem(WELCOME_KEY), "1");

  // A second visit does not auto-open again.
  const secondEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(secondEnv, storage.dump());
  const second = makeContext(createExperience, SITE, secondEnv);
  second.controller.mount();
  assert.equal(secondEnv.timers.size, 0);
  assert.equal(second.navigations.length, 0);

  // User interaction cancels the pending intro.
  const cancelEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  const cancelStore = installStorage(cancelEnv);
  const cancel = makeContext(createExperience, SITE, cancelEnv);
  cancel.controller.mount();
  assert.equal(cancelEnv.timers.size, 1);
  cancelEnv.window.dispatchEvent({ type: "pointerdown" });
  assert.equal(cancelEnv.timers.size, 0);
  assert.equal(cancel.navigations.length, 0);
  assert.equal(cancelStore.getItem(WELCOME_KEY), null);

  // No auto-open on lobby or table views.
  for (const where of [
    { pathname: "/lobby.html", search: "?game=chess" },
    { pathname: "/table.html", search: "?game=chess&table=abc" },
  ]) {
    const viewEnv = createEnv({
      pathname: where.pathname,
      search: where.search,
      host: "lodalite.net",
    });
    installStorage(viewEnv);
    const viewApp = makeContext(createExperience, SITE, viewEnv);
    viewApp.controller.mount();
    assert.equal(viewEnv.timers.size, 0, where.pathname);
    assert.equal(viewApp.navigations.length, 0);
  }

  // Dismissed assistant does not schedule.
  const dismissedEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(dismissedEnv);
  const dismissed = makeContext(createExperience, SITE, dismissedEnv);
  dismissed.ctx.hideAssistant();
  dismissed.controller.mount();
  assert.equal(dismissedEnv.timers.size, 0);

  // Embedded mode does not auto-open.
  const embeddedEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(embeddedEnv);
  const base = makeContext(createExperience, SITE, embeddedEnv);
  const embedded = createExperience(
    { ...base.ctx, IS_INDEX_EMBED: true },
    SITE,
  );
  embedded.mount();
  assert.equal(embeddedEnv.timers.size, 0);

  // Bridge context on lobby wins over a home-looking URL.
  const bridgeEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(bridgeEnv);
  bridgeEnv.window.lodaliteIndex = {
    getContext: () => ({ view: "lobby", game: "chess" }),
  };
  const bridgeApp = makeContext(createExperience, SITE, bridgeEnv);
  bridgeApp.controller.mount();
  assert.equal(bridgeEnv.timers.size, 0);
  void t;
});

test("explicit open shows welcome on first home visit only", (t) => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  const storage = installStorage(env);
  const app = makeContext(createExperience, SITE, env);
  app.controller.open();
  assert.equal(app.lastNavigation().view.panel, "welcome");
  assert.equal(app.lastNavigation().options.reset, true);
  assert.equal(storage.getItem(WELCOME_KEY), "1");

  const second = makeContext(createExperience, SITE, env);
  second.controller.open();
  assert.equal(second.lastNavigation().view.panel, "home");

  const lobbyEnv = createEnv({
    pathname: "/lobby.html",
    search: `?game=${hasGuides ? GUIDE_LIST[0].id : "chess"}`,
    host: "lodalite.net",
  });
  installStorage(lobbyEnv);
  const lobbyApp = makeContext(createExperience, SITE, lobbyEnv);
  lobbyApp.controller.open();
  if (hasGuides) {
    assert.equal(
      lobbyApp.lastNavigation().view.panel,
      `game:${GUIDE_LIST[0].id}`,
    );
  } else {
    t.diagnostic("placeholder guides: lobby open falls back to home");
    assert.equal(lobbyApp.lastNavigation().view.panel, "home");
  }
});

test("library lists families and navigates family choices", (t) => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  const library = app.controller.render("library");
  assert.ok(library);
  assert.match(library.html, /Game library/);
  assert.match(library.html, /All families/);
  for (const family of FAMILIES) {
    assert.ok(library.html.includes(escapeHtml(family)), family);
    assert.ok(
      library.html.includes(
        `data-experience-action="library-family:${encodeURIComponent(family)}"`,
      ),
      `family action for ${family}`,
    );
  }

  assert.equal(app.controller.onAction("library-family:Classic"), true);
  assert.equal(
    app.lastNavigation().view.panel,
    `library:${encodeURIComponent("Classic")}`,
  );
  const classic = app.controller.render(
    app.lastNavigation().view.panel,
  );
  assert.ok(classic);
  assert.match(classic.html, /aria-pressed="true">Classic</);
  assert.equal(app.controller.onAction("family:Cards & Dice"), true);
  assert.equal(app.controller.onAction("library-family:Nope"), false);
  assert.equal(app.controller.render("library:Nope"), null);
  assert.equal(app.controller.onAction("panel:library"), true);
  assert.equal(app.lastNavigation().view.panel, "library");

  if (!hasGuides) {
    t.diagnostic("placeholder guides: game chips skipped");
    assert.match(library.html, /still being prepared/);
    assert.match(classic.html, /No Classic guides are ready yet/);
    return;
  }

  const sample = GUIDE_LIST[0];
  assert.ok(library.html.includes(`data-experience-action="game:${sample.id}"`));
  assert.ok(library.html.includes(escapeHtml(sample.name)));
  const family = sample.family;
  assert.equal(
    app.controller.onAction(
      `library-family:${encodeURIComponent(family)}`,
    ),
    true,
  );
  const filtered = app.controller.render(app.lastNavigation().view.panel);
  assert.ok(filtered.html.includes(`data-experience-action="game:${sample.id}"`));
  const countInFamily = GUIDE_LIST.filter((g) => g.family === family).length;
  const renderedGameChips = (filtered.html.match(/data-experience-action="game:/g) || []).length;
  assert.equal(renderedGameChips, countInFamily);
});

test("every guide renders rules, controls, advice, and shared mode block", (t) => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  if (!hasGuides) {
    t.diagnostic("placeholder guides: guide rendering assertions skipped");
    assert.equal(app.controller.render("game:chess"), null);
    return;
  }

  for (const guide of GUIDE_LIST) {
    const rendered = app.controller.render(`game:${guide.id}`);
    assert.ok(rendered, guide.id);
    const html = rendered.html;
    assert.ok(html.includes(escapeHtml(guide.name)), guide.id);
    assert.ok(html.includes(escapeHtml(guide.summary)), guide.id);
    for (const item of [...guide.rules, ...guide.controls, ...guide.advice]) {
      assert.ok(html.includes(escapeHtml(item)), `${guide.id}: ${item}`);
    }
    assert.match(html, /Playing on Lodalite/);
    assert.match(html, /Rules/);
    assert.match(html, /Controls/);
    assert.match(html, /Advice/);
    assert.ok(
      html.includes(`data-experience-action="game:${guide.id}:rules"`),
    );
    assert.ok(
      html.includes(`data-experience-action="game:${guide.id}:controls"`),
    );
    assert.ok(
      html.includes(`data-experience-action="game:${guide.id}:advice"`),
    );
    assert.ok(
      html.includes(`data-experience-action="open-game:${guide.id}"`),
    );
    if (guide.alsoSolo) {
      assert.match(html, /Solo button/);
      assert.match(html, /Gem Miner/);
      assert.match(html, /one-seat round/);
      assert.match(html, /spectators can watch from the lobby or a share link/);
      assert.doesNotMatch(html, /private local/);
    }
    if (guide.mode === "solo") {
      assert.match(
        html,
        /Play again for Gem Miner, New deal for Solitaire, and New game for the other solo games/,
      );
      assert.doesNotMatch(html, /private local|not listed in the public lobby/);
    }
    if (guide.mode === "local-four") {
      assert.match(html, /New game restarts the local table/);
      assert.doesNotMatch(html, /Play again or New game restarts/);
    }
    assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/);
  }

  const sample = GUIDE_LIST[0];
  for (const section of ["rules", "controls", "advice"]) {
    const rendered = app.controller.render(`game:${sample.id}:${section}`);
    assert.ok(rendered);
    assert.ok(
      rendered.html.includes(`data-experience-action="game:${sample.id}:${section}"`),
    );
    assert.match(
      rendered.html,
      new RegExp(`aria-pressed="true">${section[0].toUpperCase()}${section.slice(1)}<`),
    );
    for (const item of sample[section]) {
      assert.ok(rendered.html.includes(escapeHtml(item)));
    }
  }

  // Open game disappears when already in that game's lobby or table.
  const lobbyEnv = createEnv({
    pathname: "/lobby.html",
    search: `?game=${sample.id}`,
    host: "lodalite.net",
  });
  installStorage(lobbyEnv, { [WELCOME_KEY]: "1" });
  const lobbyApp = makeContext(createExperience, SITE, lobbyEnv);
  const inLobby = lobbyApp.controller.render(`game:${sample.id}`);
  assert.ok(inLobby);
  assert.doesNotMatch(inLobby.html, /data-experience-action="open-game:/);
  assert.match(inLobby.html, /already in/);
  assert.doesNotMatch(inLobby.html, /Open game/);

  const tableEnv = createEnv({
    pathname: "/table.html",
    search: `?game=${sample.id}&table=abc`,
    host: "lodalite.net",
  });
  installStorage(tableEnv, { [WELCOME_KEY]: "1" });
  const tableApp = makeContext(createExperience, SITE, tableEnv);
  const atTable = tableApp.controller.render(`game:${sample.id}`);
  assert.doesNotMatch(atTable.html, /data-experience-action="open-game:/);
  assert.match(atTable.html, /table/);
});

test("Ask form parses game names, aliases, intents, and unknown fallback", (t) => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  const emptyForm = makeAskForm(env, "   ");
  app.controller.onSubmit(emptyForm);
  assert.equal(app.lastNavigation().view.panel, "ask");

  const unknownForm = makeAskForm(env, "zzzznotalodalitegame");
  app.controller.onSubmit(unknownForm);
  assert.ok(app.lastNavigation().view.panel.startsWith("ask:"));
  const unknownPanel = app.controller.render(app.lastNavigation().view.panel);
  assert.ok(unknownPanel);
  assert.match(unknownPanel.html, /couldn't match/);
  assert.match(unknownPanel.html, /only answer from the game library/);
  assert.match(unknownPanel.html, /Try a game/);
  assert.match(unknownPanel.html, /data-experience-action="library"/);
  assert.match(unknownPanel.html, /data-experience-action="ask:/);
  assert.doesNotMatch(unknownPanel.html, /<ul class="experience-list">/);

  // Intent-only queries still route to explainer content without inventing rules.
  const spectate = app.controller.render("ask:how do I spectate");
  assert.match(spectate.html, /Spectate and share/);
  assert.match(spectate.html, /cannot send moves/);
  const friends = app.controller.render("ask:how do I play with friends");
  assert.match(friends.html, /Play with friends/);
  assert.match(friends.html, /Create Table/);
  const ai = app.controller.render("ask:vs AI");
  assert.match(ai.html, /Playing against AI/);
  const advice = app.controller.render("ask:what should I do");
  assert.match(advice.html, /Which game/);
  assert.match(advice.html, /Pick a game/);
  assert.match(advice.html, /won't guess/);
  const solo = app.controller.render("ask:solo");
  assert.match(solo.html, /Solo puzzles/);

  if (!hasGuides) {
    t.diagnostic("placeholder guides: guide-matched Ask assertions skipped");
    return;
  }

  const sample = GUIDE_LIST.find((guide) => guide.aliases.length > 0) || GUIDE_LIST[0];
  const rules = app.controller.render(
    `ask:${encodeURIComponent(`How do I play ${sample.name}?`)}`,
  );
  assert.ok(rules.html.includes(escapeHtml(sample.rules[0])));
  assert.ok(rules.html.includes(`data-experience-action="game:${sample.id}"`));

  const controls = app.controller.render(
    `ask:${encodeURIComponent(`${sample.name} controls`)}`,
  );
  assert.ok(controls.html.includes(escapeHtml(sample.controls[0])));

  const tips = app.controller.render(
    `ask:${encodeURIComponent(`what should I do in ${sample.name}`)}`,
  );
  assert.ok(tips.html.includes(escapeHtml(sample.advice[0])));

  const vsAi = app.controller.render(
    `ask:${encodeURIComponent(`${sample.name} vs AI`)}`,
  );
  assert.match(vsAi.html, /AI|solo/);
  assert.ok(vsAi.html.includes(escapeHtml(sample.name)));

  const multi = app.controller.render(
    `ask:${encodeURIComponent(`${sample.name} friends`)}`,
  );
  assert.match(multi.html, /table|spectator/i);

  const watch = app.controller.render(
    `ask:${encodeURIComponent(`${sample.name} spectate`)}`,
  );
  assert.match(watch.html, /spectator/i);

  const idQuery = sample.id.replace(/-/g, " ");
  const byId = app.controller.render(
    `ask:${encodeURIComponent(idQuery)}`,
  );
  assert.ok(byId.html.includes(escapeHtml(sample.name)));

  if (sample.aliases.length) {
    const alias = sample.aliases[0];
    const byAlias = app.controller.render(
      `ask:${encodeURIComponent(alias)}`,
    );
    assert.ok(
      byAlias.html.includes(escapeHtml(sample.name)),
      `alias "${alias}" should match ${sample.id}`,
    );
  }

  // Specific aliases should win over shorter overlapping names when present.
  const chinese = getGuide("chinese-checkers");
  if (chinese) {
    const alias =
      chinese.aliases.find((item) => /chinese/i.test(item)) ||
      "chinese checkers";
    const answer = app.controller.render(
      `ask:${encodeURIComponent(`how do I play ${alias}?`)}`,
    );
    assert.ok(answer.html.includes("Chinese Checkers"));
  }
});

test("action handling covers navigation, back, start over, network, and dismiss", () => {
  const env = createEnv({
    pathname: "/",
    host: "lodalite.net",
    href: "https://lodalite.net/",
  });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  const expectPanel = (action, panel, options) => {
    assert.equal(app.controller.onAction(action), true, action);
    assert.equal(app.lastNavigation().view.panel, panel, action);
    if (options) assert.deepEqual(app.lastNavigation().options, options);
  };

  expectPanel("library", "library");
  expectPanel("panel:ai", "ai");
  expectPanel("ai", "ai");
  expectPanel("friends", "friends");
  expectPanel("solo", "solo");
  expectPanel("spectate", "spectate");
  expectPanel("ask", "ask");
  expectPanel("ask:chess rules", `ask:${encodeURIComponent("chess rules")}`);
  expectPanel("home", "home", { reset: true });
  expectPanel("start-over", "home", { reset: true });
  expectPanel("welcome", "welcome", { reset: true });

  expectPanel("friends", "friends");
  assert.equal(app.controller.onAction("back"), true);
  assert.equal(app.lastNavigation().view.panel, "home");
  expectPanel("library", "library");
  assert.equal(app.controller.onAction("back"), true);
  assert.equal(app.lastNavigation().view.panel, "home");

  assert.equal(app.controller.onAction("panel:missing"), false);
  assert.equal(app.controller.onAction("mode:missing"), false);
  assert.equal(app.controller.onAction("open-game"), false);
  assert.equal(app.controller.onAction("open-game:nope"), false);

  const navBefore = app.navigations.length;
  assert.equal(app.controller.onAction("network"), true);
  assert.equal(app.networks(), 1);
  assert.equal(app.navigations.length, navBefore);
  assert.equal(app.controller.onAction("dismiss"), true);
  assert.equal(app.hideCalls(), 1);

  if (!hasGuides) return;
  const sample = GUIDE_LIST[0];
  // Ensure currentPanel is the guide when using the bare open-game action.
  app.controller.render(`game:${sample.id}`);
  const hideBefore = app.hideCalls();
  assert.equal(app.controller.onAction("open-game"), true);
  assert.equal(
    app.lastNavigation().view.panel,
    `confirm:${sample.id}`,
    "open-game should open a confirmation panel first",
  );
  assert.equal(app.hideCalls(), hideBefore, "no navigation before confirmation");
  assert.equal(env.location.assigned.length, 0);
  const confirmHtml = app.controller.render(`confirm:${sample.id}`).html;
  assert.match(confirmHtml, /Start /);
  assert.ok(
    confirmHtml.includes(`data-experience-action="launch:${sample.id}:lobby"`),
  );
  assert.equal(app.controller.onAction(`launch:${sample.id}:lobby`), true);
  assert.equal(app.hideCalls(), hideBefore + 1);
  assert.equal(env.location.assigned.length, 1);
  assert.ok(env.location.assigned[0].includes(`/lobby.html?game=${sample.id}`));

  // Intent is passed through the URL fallback only after confirmation.
  assert.equal(app.controller.onAction(`launch:${sample.id}:quick`), true);
  assert.ok(env.location.assigned[1].includes("&intent=quick"));

  // Already in that game's lobby: opening the confirmation still works, and
  // the lobby choice succeeds without navigating.
  const lobbyEnv = createEnv({
    pathname: "/lobby.html",
    search: `?game=${sample.id}`,
    host: "lodalite.net",
  });
  installStorage(lobbyEnv, { [WELCOME_KEY]: "1" });
  const lobbyApp = makeContext(createExperience, SITE, lobbyEnv);
  assert.equal(
    lobbyApp.controller.onAction(`open-game:${sample.id}`),
    true,
  );
  assert.equal(lobbyApp.lastNavigation().view.panel, `confirm:${sample.id}`);
  assert.equal(
    lobbyApp.controller.onAction(`launch:${sample.id}:lobby`),
    true,
  );
  assert.equal(lobbyEnv.location.assigned.length, 0);
});

test("route context comes from bridge or URL, and route events refresh guides", (t) => {
  // Bridge takes precedence over URL and drops non-public fields.
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  env.window.lodaliteIndex = {
    getContext: () => ({
      view: "lobby",
      game: "chess",
      tableId: "table-1",
      mode: "join",
      hand: ["SECRET_HAND_AS"],
      hiddenToken: "hidden-token",
    }),
  };
  const app = makeContext(createExperience, SITE, env);
  const html = allRenderedHtml(app);
  assert.doesNotMatch(html, /SECRET_HAND_AS|hidden-token/);
  if (hasGuides && getGuide("chess")) {
    const guide = app.controller.render("game:chess");
    assert.doesNotMatch(guide.html, /data-experience-action="open-game:/);
  }

  // URL fallback: /lobby.html?game=... and /table.html.
  const lobbyEnv = createEnv({
    pathname: "/lobby.html",
    search: "?game=chess",
    host: "lodalite.net",
  });
  installStorage(lobbyEnv);
  const lobbyApp = makeContext(createExperience, SITE, lobbyEnv);
  lobbyApp.controller.mount();
  assert.equal(lobbyEnv.timers.size, 0);
  if (hasGuides && getGuide("chess")) {
    const guide = lobbyApp.controller.render("game:chess");
    assert.doesNotMatch(guide.html, /data-experience-action="open-game:/);
  }

  const tableEnv = createEnv({
    pathname: "/table.html",
    search: "?game=chess&table=t1",
    host: "lodalite.net",
  });
  installStorage(tableEnv, { [WELCOME_KEY]: "1" });
  const tableApp = makeContext(createExperience, SITE, tableEnv);
  tableApp.controller.mount();
  if (hasGuides && getGuide("chess")) {
    const guide = tableApp.controller.render("game:chess");
    assert.doesNotMatch(guide.html, /data-experience-action="open-game:/);
    assert.match(guide.html, /table/);
  }

  if (!hasGuides) {
    t.diagnostic("placeholder guides: route event guide refresh skipped");
    // Route events still must not throw without guides/listeners attached.
    const plainEnv = createEnv({ pathname: "/", host: "lodalite.net" });
    installStorage(plainEnv, { [WELCOME_KEY]: "1" });
    const plain = makeContext(createExperience, SITE, plainEnv);
    plain.controller.mount();
    assert.doesNotThrow(() =>
      plainEnv.window.dispatchEvent({
        type: "lodalite:route",
        detail: { view: "lobby", game: "chess" },
      }),
    );
    plain.controller.unmount();
    return;
  }

  const routeEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(routeEnv, { [WELCOME_KEY]: "1" });
  const routeApp = makeContext(createExperience, SITE, routeEnv);
  routeApp.controller.mount();
  const first = GUIDE_LIST[0];
  const second = GUIDE_LIST[1];
  routeApp.controller.render(`game:${first.id}:rules`);

  routeEnv.window.dispatchEvent({
    type: "lodalite:route",
    detail: { view: "lobby", game: second.id, tableId: null, mode: "visitor" },
  });
  assert.equal(routeApp.lastNavigation().view.panel, `game:${second.id}:rules`);
  assert.equal(routeApp.lastNavigation().options.replace, true);

  routeEnv.window.dispatchEvent({
    type: "lodalite:route",
    detail: { view: "home", game: null, tableId: null, mode: "visitor" },
  });
  assert.equal(routeApp.lastNavigation().view.panel, "home");

  // Route events while not on a guide panel do not hijack the current panel.
  const before = routeApp.navigations.length;
  routeApp.controller.onAction("ask");
  routeEnv.window.dispatchEvent({
    type: "lodalite:route",
    detail: { view: "lobby", game: first.id, tableId: null, mode: "join" },
  });
  assert.equal(routeApp.navigations.length, before + 1);

  // Listeners are removed on unmount and not duplicated by onWake/mount.
  const routeListeners = () =>
    routeEnv.window.listeners.get("lodalite:route");
  assert.equal(routeListeners().size, 1);
  routeApp.controller.onWake();
  routeApp.controller.mount();
  assert.equal(routeListeners().size, 1);
  routeApp.controller.unmount();
  assert.equal(routeListeners().size, 0);
  const afterUnmount = routeApp.navigations.length;
  routeEnv.window.dispatchEvent({
    type: "lodalite:route",
    detail: { view: "lobby", game: second.id, tableId: null, mode: "join" },
  });
  assert.equal(routeApp.navigations.length, afterUnmount);

  // onHide clears the auto-intro timer while leaving route listeners mounted.
  const hideEnv = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(hideEnv);
  const hideApp = makeContext(createExperience, SITE, hideEnv);
  hideApp.controller.mount();
  assert.equal(hideEnv.timers.size, 1);
  hideApp.controller.onHide();
  assert.equal(hideEnv.timers.size, 0);
  assert.equal(hideEnv.window.listeners.get("lodalite:route").size, 1);
  hideApp.controller.unmount();
});

test("rendered output stays plain text and never touches hidden game state", () => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  env.window.lodaliteIndex = {
    getContext: () => ({
      view: "table",
      game: "chess",
      tableId: "t1",
      mode: "watch",
      hand: "SECRET_HAND",
      secret: "SECRET_CODE",
      gameState: { hidden: true },
    }),
  };
  Object.defineProperty(env.window, "lodaliteGameState", {
    configurable: true,
    get() {
      throw new Error("experience must not read hidden game state");
    },
  });
  const app = makeContext(createExperience, SITE, env);
  const html = allRenderedHtml(app);
  assert.ok(html.length > 0);
  assert.doesNotMatch(html, /SECRET_HAND|SECRET_CODE|hidden-token/);
  assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /https?:\/\//);
});

test("discovers games by family, player count, solo and availability", (t) => {
  if (!hasGuides) {
    t.diagnostic("placeholder guides: discovery assertions skipped");
    return;
  }
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const app = makeContext(createExperience, SITE, env);

  const twoPlayerCards = app.controller.render(
    `ask:${encodeURIComponent("2 player card game")}`,
  );
  assert.ok(twoPlayerCards);
  assert.match(twoPlayerCards.html, /Game finder/);
  assert.match(twoPlayerCards.html, /for 2 players/);
  assert.ok(twoPlayerCards.html.includes("Gin Rummy"));
  assert.ok(twoPlayerCards.html.includes("Cribbage"));
  assert.ok(
    twoPlayerCards.html.includes('data-experience-action="game:gin-rummy"'),
  );
  assert.ok(!twoPlayerCards.html.includes('data-experience-action="game:euchre"'));

  const boardForTwo = app.controller.render(
    `ask:${encodeURIComponent("board games for 2")}`,
  );
  assert.match(boardForTwo.html, /Board games · for 2 players/);
  assert.ok(boardForTwo.html.includes("Chess"));
  assert.ok(boardForTwo.html.includes("Checkers"));
  assert.ok(!boardForTwo.html.includes('data-experience-action="game:euchre"'));
  assert.ok(!boardForTwo.html.includes('data-experience-action="game:backgammon"'));

  const soloPuzzle = app.controller.render(
    `ask:${encodeURIComponent("solo puzzle")}`,
  );
  assert.match(soloPuzzle.html, /Puzzles games/);
  assert.ok(soloPuzzle.html.includes("Sudoku"));
  assert.ok(soloPuzzle.html.includes("Gem Miner"));
  assert.ok(!soloPuzzle.html.includes('data-experience-action="game:chess"'));

  // Bridge availability drives the "available games" filter.
  env.window.lodaliteIndex = {
    getContext: () => ({ view: "home", game: null, tableId: null, mode: null }),
    getAvailability: () => ({
      chess: { players: 3, openTables: 1, totalTables: 2, playingTables: 1, available: 2 },
      checkers: { players: 1, openTables: 0, totalTables: 0, playingTables: 0, available: 0 },
      euchre: { players: 4, openTables: 0, totalTables: 1, playingTables: 1, available: 1 },
    }),
  };
  const available = app.controller.render("ask:available%20games");
  assert.ok(available);
  assert.match(available.html, /available now/);
  assert.ok(available.html.includes('data-experience-action="game:chess"'));
  assert.ok(available.html.includes('data-experience-action="game:euchre"'));
  assert.ok(!available.html.includes('data-experience-action="game:checkers"'));
  assert.match(available.html, /3 players, 1 open table/);

  // Bridge catalog aliases and families are used when present.
  env.window.lodaliteIndex = {
    getContext: () => ({ view: "home", game: null, tableId: null, mode: null }),
    getCatalog: () => [
      {
        id: "chess",
        name: "Chess",
        aliases: ["chess", "royal game"],
        family: "board",
        seats: 2,
        modes: { solo: false, ai: true, online: true, watch: true },
      },
      {
        id: "solitaire",
        name: "Solitaire",
        aliases: ["klondike"],
        family: "cards",
        seats: 1,
        modes: { solo: true, ai: false, online: false, watch: true },
      },
    ],
  };
  const royal = app.controller.render(
    `ask:${encodeURIComponent("how do I play royal game?")}`,
  );
  assert.ok(royal.html.includes("Chess"));
  const oneCard = app.controller.render(
    `ask:${encodeURIComponent("1 player card game")}`,
  );
  assert.ok(oneCard.html.includes("Solitaire"));
  assert.ok(!oneCard.html.includes('data-experience-action="game:chess"'));
});

test("confirmation panel gates lobby, quick, create and solo actions", (t) => {
  if (!hasGuides) {
    t.diagnostic("placeholder guides: confirmation assertions skipped");
    return;
  }
  const env = createEnv({
    pathname: "/",
    host: "lodalite.net",
    href: "https://lodalite.net/",
  });
  installStorage(env, { [WELCOME_KEY]: "1" });
  const opened = [];
  env.window.lodaliteIndex = {
    getContext: () => ({ view: "home", game: null, tableId: null, mode: null }),
    openGame(id, options) {
      opened.push({ id, options });
      return true;
    },
  };
  const app = makeContext(createExperience, SITE, env);

  app.controller.render("game:chess");
  assert.equal(app.controller.onAction("open-game:chess"), true);
  assert.equal(app.lastNavigation().view.panel, "confirm:chess");
  assert.equal(opened.length, 0, "confirmation must not call openGame yet");
  const chessConfirm = app.controller.render("confirm:chess").html;
  for (const action of ["lobby", "quick", "create"]) {
    assert.ok(
      chessConfirm.includes(`data-experience-action="launch:chess:${action}"`),
      action,
    );
  }
  assert.ok(!chessConfirm.includes('data-experience-action="launch:chess:solo"'));
  assert.match(chessConfirm, /INDEX only leaves this guide after you choose/);

  assert.equal(app.controller.onAction("launch:chess:quick"), true);
  assert.deepEqual(opened, [{ id: "chess", options: { intent: "quick" } }]);
  assert.equal(app.controller.onAction("launch:chess:create"), true);
  assert.deepEqual(opened[1], { id: "chess", options: { intent: "create" } });
  assert.equal(app.controller.onAction("launch:chess:lobby"), true);
  assert.deepEqual(opened[2], { id: "chess", options: {} });

  const soloConfirm = app.controller.render("confirm:solitaire").html;
  assert.ok(soloConfirm.includes('data-experience-action="launch:solitaire:lobby"'));
  assert.ok(soloConfirm.includes('data-experience-action="launch:solitaire:solo"'));
  assert.ok(!soloConfirm.includes('launch:solitaire:quick'));
  assert.ok(!soloConfirm.includes('launch:solitaire:create'));

  const gemConfirm = app.controller.render("confirm:gem-miner").html;
  assert.ok(gemConfirm.includes('data-experience-action="launch:gem-miner:solo"'));
  assert.ok(gemConfirm.includes('data-experience-action="launch:gem-miner:quick"'));

  assert.equal(app.controller.onAction("launch:chess:bogus"), false);
  assert.equal(app.controller.onAction("launch:nope:quick"), false);
  assert.equal(app.controller.render("confirm:nope"), null);
  app.controller.render("confirm:gem-miner");
  assert.equal(app.controller.onAction("back"), true);
  assert.equal(app.lastNavigation().view.panel, "game:gem-miner");
});

test("docked INDEX suppresses the automatic welcome intro", () => {
  const env = createEnv({ pathname: "/", host: "lodalite.net" });
  installStorage(env);
  const app = makeContext(createExperience, SITE, env);
  app.ctx.isDocked = () => true;
  app.controller.mount();
  assert.equal(env.timers.size, 0);
  assert.equal(app.navigations.length, 0);
  app.controller.open();
  assert.equal(app.lastNavigation().view.panel, "welcome");
});
