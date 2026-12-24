// Independent content/bridge audit for the Lodalite INDEX sprint.
//
// Cross-checks the 50 guide entries against the contract schema and, when the
// sibling lodalite-net checkout is present, against shared/protocol.js and the
// page/route integration bridge. Keeps all assertions deterministic and skips
// sibling-repository checks gracefully when that checkout is unavailable.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

import {
  EXPECTED_GAME_IDS,
  FAMILIES,
  GUIDE_ERRORS,
  GUIDE_LIST,
  GUIDES,
  IS_COMPLETE,
  MISSING_GAME_IDS,
  MODES,
} from "../experiences/lodalite-guides/index.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IDX_ROOT = path.resolve(HERE, "..");
const SIBLING_ROOT = path.resolve(IDX_ROOT, "..", "lodalite-net");
const CONTRACT_PATH = path.join(IDX_ROOT, "docs", "lodalite-index-contract.md");

const CONTRACT_IDS = [
  "tic-tac-toe", "checkers", "chess", "gem-miner", "xiangqi", "siziqi",
  "reversi", "nine-mens-morris", "dots-and-boxes", "gomoku",
  "backgammon", "go", "pentago", "quoridor", "quarto", "set", "mancala",
  "chinese-checkers", "hive", "ludo",
  "solitaire", "euchre", "hearts", "gin-rummy", "crazy-eights", "spades",
  "cribbage", "dominoes", "yacht",
  "battleship", "liars-dice", "word-hunt", "mastermind",
  "mahjong-solitaire", "peg-solitaire", "sudoku", "word-duel", "coup",
  "hex", "onitama", "abalone", "blokus", "tsuro", "love-letter",
  "skull", "farkle", "freecell", "2048", "kenken", "spelling-bee",
];

const TWO_SEAT = [
  "tic-tac-toe", "checkers", "chess", "gem-miner", "xiangqi", "siziqi",
  "gin-rummy", "backgammon", "reversi", "nine-mens-morris", "dots-and-boxes",
  "battleship", "word-hunt", "cribbage", "dominoes", "yacht", "gomoku",
  "quarto", "mancala", "chinese-checkers", "go", "pentago", "quoridor",
  "set", "hive", "word-duel",
  "hex", "onitama", "abalone", "blokus", "tsuro", "farkle",
];
const EUCHRE = ["euchre"];
const LOCAL_FOUR = ["hearts", "crazy-eights", "liars-dice", "spades", "ludo", "coup", "love-letter", "skull"];
const SOLO = ["solitaire", "mastermind", "mahjong-solitaire", "peg-solitaire", "sudoku", "freecell", "2048", "kenken", "spelling-bee"];
const EXPECTED_MODE = Object.fromEntries([
  ...TWO_SEAT.map((id) => [id, "two-seat"]),
  ...EUCHRE.map((id) => [id, "euchre"]),
  ...LOCAL_FOUR.map((id) => [id, "local-four"]),
  ...SOLO.map((id) => [id, "solo"]),
]);

const ALLOWED_FAMILIES = new Set([
  "Classic", "Strategy", "Cards & Dice", "Word & Hidden", "Solo",
]);
const ALLOWED_MODES = new Set(["two-seat", "euchre", "local-four", "solo"]);
const LIMITS = {
  name: 80,
  summary: 180,
  rule: 190,
  control: 180,
  advice: 190,
  alias: 120,
};
const HTML_RE = /<[^>]*>/;
const MARKDOWN_RE = /```|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\[[^\]]+\]\([^)]+\)/;

function isPlainString(value) {
  return (
    typeof value === "string" &&
    value.trim() === value &&
    value.length > 0 &&
    !HTML_RE.test(value) &&
    !MARKDOWN_RE.test(value) &&
    !/[\r\n\t]/.test(value) &&
    !/\bNaN\b|\bundefined\b|\[object Object\]/.test(value)
  );
}

function normalizedKey(value) {
  return String(value)
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function guideStrings(guide) {
  return [
    ["name", guide.name],
    ["summary", guide.summary],
    ...guide.rules.map((v, i) => [`rules[${i}]`, v]),
    ...guide.controls.map((v, i) => [`controls[${i}]`, v]),
    ...guide.advice.map((v, i) => [`advice[${i}]`, v]),
    ...guide.aliases.map((v, i) => [`aliases[${i}]`, v]),
  ];
}

const HAS_SIBLING = existsSync(SIBLING_ROOT);
const PROTOCOL_PATH = path.join(SIBLING_ROOT, "shared", "protocol.js");
const HAS_PROTOCOL = existsSync(PROTOCOL_PATH);
const SHELLS = ["index.html", "lobby.html", "table.html"];
const BRIDGE_PATH = path.join(SIBLING_ROOT, "js", "index-bridge.js");
const ROUTER_PATH = path.join(SIBLING_ROOT, "js", "router.js");
const HAS_BRIDGE = existsSync(BRIDGE_PATH) && existsSync(ROUTER_PATH);
const SHELLS_PRESENT = HAS_SIBLING && SHELLS.every((name) => existsSync(path.join(SIBLING_ROOT, name)));
const hasProtocolSkip = !HAS_PROTOCOL ? "sibling lodalite-net/shared/protocol.js unavailable" : false;
const hasBridgeSkip = !SHELLS_PRESENT || !HAS_BRIDGE ? "sibling lodalite-net shell/bridge files unavailable" : false;

test("guide coverage matches the contract's exact 50 game ids", () => {
  assert.equal(EXPECTED_GAME_IDS.length, 50);
  assert.deepEqual([...EXPECTED_GAME_IDS].sort(), [...CONTRACT_IDS].sort());
  assert.deepEqual([...GUIDE_LIST.map((guide) => guide.id)].sort(), [...CONTRACT_IDS].sort());
  assert.equal(new Set(GUIDE_LIST.map((guide) => guide.id)).size, 50);
  assert.equal(GUIDE_ERRORS.length, 0, JSON.stringify(GUIDE_ERRORS));
  assert.deepEqual(MISSING_GAME_IDS, []);
  assert.equal(IS_COMPLETE, true);
  assert.equal(GUIDE_LIST.length, 50);
  assert.deepEqual(Object.keys(GUIDES).sort(), [...CONTRACT_IDS].sort());
});

test("site config and contract file are present and consistent", () => {
  const site = JSON.parse(
    readFileSync(path.join(IDX_ROOT, "sites", "lodalite.net.json"), "utf8"),
  );
  assert.deepEqual(site, {
    id: "lodalite",
    host: "lodalite.net",
    defaultAvatar: "games",
    module: "experiences/lodalite.js?v=1",
  });
  assert.ok(existsSync(CONTRACT_PATH), "contract doc should be in the repo");
  const contract = readFileSync(CONTRACT_PATH, "utf8");
  for (const id of CONTRACT_IDS) {
    assert.ok(contract.includes(id), `contract should mention ${id}`);
  }
  const idxSource = readFileSync(path.join(IDX_ROOT, "idx.js"), "utf8");
  const networkStart = idxSource.indexOf("const NETWORK_HOSTS = new Set([");
  assert.ok(networkStart >= 0, "NETWORK_HOSTS should exist in idx.js");
  const networkEnd = idxSource.indexOf("]);", networkStart);
  const networkBlock = idxSource.slice(networkStart, networkEnd);
  assert.match(networkBlock, /"lodalite\.net"/);
});

test("every guide has the exact schema fields, allowed values and required mode", () => {
  for (const id of CONTRACT_IDS) {
    const guide = GUIDES[id];
    assert.ok(guide, `missing guide ${id}`);
    const expectedKeys = [
      "id", "name", "family", "mode", "aliases", "summary", "rules", "controls", "advice",
    ];
    if (id === "gem-miner") expectedKeys.push("alsoSolo");
    assert.deepEqual(Object.keys(guide).sort(), expectedKeys.sort(), `field set for ${id}`);
    assert.equal(guide.id, id);
    assert.equal(guide.mode, EXPECTED_MODE[id], `mode for ${id}`);
    assert.ok(ALLOWED_MODES.has(guide.mode), `allowed mode for ${id}`);
    assert.ok(ALLOWED_FAMILIES.has(guide.family), `allowed family for ${id}`);
    assert.ok(FAMILIES.includes(guide.family));
    assert.ok(MODES.includes(guide.mode));
    if (id === "gem-miner") assert.equal(guide.alsoSolo, true);
    else assert.equal(Object.hasOwn(guide, "alsoSolo"), false, `only gem-miner has alsoSolo (${id})`);
  }
});

test("guide strings are plain text and obey contract length/count limits", () => {
  for (const id of CONTRACT_IDS) {
    const guide = GUIDES[id];
    assert.ok(isPlainString(guide.name), `${id}.name`);
    assert.ok(guide.name.length <= LIMITS.name, `${id}.name length`);
    assert.ok(isPlainString(guide.summary), `${id}.summary`);
    assert.ok(guide.summary.length <= LIMITS.summary, `${id}.summary length`);
    assert.ok(/[.!?]$/.test(guide.summary), `${id}.summary should end as a sentence`);

    assert.ok(Array.isArray(guide.rules));
    assert.ok(guide.rules.length >= 4 && guide.rules.length <= 7, `${id}.rules count`);
    assert.ok(Array.isArray(guide.controls));
    assert.ok(guide.controls.length >= 3 && guide.controls.length <= 7, `${id}.controls count`);
    assert.ok(Array.isArray(guide.advice));
    assert.ok(guide.advice.length >= 3 && guide.advice.length <= 5, `${id}.advice count`);

    for (const [label, value] of guideStrings(guide)) {
      assert.ok(isPlainString(value), `${id}.${label} must be plain one-line text`);
      const limit = label.startsWith("rules")
        ? LIMITS.rule
        : label.startsWith("controls")
          ? LIMITS.control
          : label.startsWith("advice")
            ? LIMITS.advice
            : label.startsWith("aliases")
              ? LIMITS.alias
              : label === "summary"
                ? LIMITS.summary
                : LIMITS.name;
      assert.ok(value.length <= limit, `${id}.${label} is ${value.length} chars (max ${limit})`);
    }
    assert.equal(new Set(guide.rules).size, guide.rules.length, `${id}.rules unique`);
    assert.equal(new Set(guide.controls).size, guide.controls.length, `${id}.controls unique`);
    assert.equal(new Set(guide.advice).size, guide.advice.length, `${id}.advice unique`);
  }
});

test("aliases are non-empty, unique and cannot collide with another game's keys", () => {
  const owners = new Map();
  for (const id of CONTRACT_IDS) {
    const guide = GUIDES[id];
    assert.ok(Array.isArray(guide.aliases) && guide.aliases.length >= 1, `${id} aliases`);
    const perGuide = new Set();
    const keys = [
      id,
      id.replace(/-/g, " "),
      guide.name,
      ...guide.aliases,
    ];
    for (const raw of keys) {
      const key = normalizedKey(raw);
      assert.ok(key.length >= 2, `${id} key "${raw}" normalizes to "${key}"`);
      if (perGuide.has(key)) continue;
      perGuide.add(key);
      if (owners.has(key) && owners.get(key) !== id) {
        assert.fail(`key "${key}" collides between ${owners.get(key)} and ${id}`);
      }
      owners.set(key, id);
    }
    assert.equal(
      new Set(guide.aliases).size,
      guide.aliases.length,
      `${id} has duplicate aliases`,
    );
    assert.ok(
      guide.aliases.every((alias) => /^[a-z0-9][a-z0-9 &'._-]*$/i.test(alias)),
      `${id} aliases should be simple words/phrases`,
    );
  }
});

test("guide copy contains no hidden-state/API tokens or placeholder leaks", () => {
  const forbidden = [
    /window\./,
    /document\./,
    /localStorage/,
    /sessionStorage/,
    /gameState/,
    /tableSnapshot/,
    /rngState/,
    /handsToPlace/,
    /SECRET_HAND|SECRET_CODE|hidden-token/i,
    /https?:\/\//,
    /data-experience-action/,
    /\bundefined\b|\bNaN\b|\[object Object\]/,
  ];
  for (const id of CONTRACT_IDS) {
    const guide = GUIDES[id];
    for (const [label, value] of guideStrings(guide)) {
      for (const re of forbidden) {
        assert.doesNotMatch(value, re, `${id}.${label} must not contain hidden-state/API tokens`);
      }
    }
  }
});

test(
  "guides match the sibling protocol game set, names and seat/mode families",
  { skip: hasProtocolSkip },
  async () => {
    const protocol = await import(pathToFileURL(PROTOCOL_PATH).href);
    const games = protocol.GAMES;
    assert.ok(games && typeof games === "object", "protocol GAMES export");
    const protocolIds = Object.keys(games);
    assert.equal(protocolIds.length, 50);
    assert.deepEqual([...protocolIds].sort(), [...CONTRACT_IDS].sort());
    assert.deepEqual([...GUIDE_LIST.map((g) => g.id)].sort(), [...protocolIds].sort());

    for (const id of CONTRACT_IDS) {
      const game = games[id];
      const guide = GUIDES[id];
      assert.equal(
        normalizedKey(guide.name),
        normalizedKey(game.name),
        `${id} guide name vs protocol name`,
      );
      if (guide.mode === "solo") {
        assert.equal(game.seats, 1, `${id} solo protocol seats`);
        assert.equal(game.singlePlayer, true, `${id} solo protocol singlePlayer`);
      } else if (guide.mode === "local-four") {
        assert.equal(game.seats, 4, `${id} local-four seats`);
        assert.equal(game.singlePlayer, true, `${id} local-four singlePlayer`);
        assert.equal(game.localAi, true, `${id} local-four localAi`);
      } else if (guide.mode === "euchre") {
        assert.equal(id, "euchre");
        assert.equal(game.seats, 4, "euchre seats");
      } else {
        assert.equal(game.seats, 2, `${id} two-seat seats`);
        assert.notEqual(game.singlePlayer, true, `${id} two-seat singlePlayer`);
        if (id === "gem-miner") assert.equal(game.solo, true, "gem-miner solo flag");
        else assert.notEqual(game.solo, true, `${id} should not be solo`);
      }
    }
  },
);

test(
  "sibling shells include the INDEX script with defer and site override",
  { skip: hasBridgeSkip },
  () => {
    for (const shell of SHELLS) {
      const html = readFileSync(path.join(SIBLING_ROOT, shell), "utf8");
      const match = html.match(
        /<script\b[^>]*\bsrc="https:\/\/idx\.getops\.net\/idx\.js\?v=[^"]+"[^>]*><\/script>/,
      );
      assert.ok(match, `${shell} should load idx.getops.net/idx.js with a cache-busting query`);
      const tag = match[0];
      assert.match(tag, /\bdefer\b/, `${shell} INDEX script should be deferred`);
      assert.match(tag, /\bdata-idx-site="lodalite\.net"/, `${shell} should set data-idx-site`);
      assert.match(html, /<script\s+type="module"\s+src="js\/app\.js(?:\?[^"]*)?"><\/script>/, `${shell} app module`);
    }
  },
);

test(
  "sibling route bridge only exposes public route context and is wired into the router",
  { skip: hasBridgeSkip },
  async () => {
    const bridgeSource = readFileSync(BRIDGE_PATH, "utf8");
    assert.match(bridgeSource, /window\.lodaliteIndex\s*=/);
    assert.match(bridgeSource, /getContext/);
    assert.match(bridgeSource, /lodalite:route/);
    assert.match(bridgeSource, /VIEWS\s*=\s*new Set\(\["home", "lobby", "table"\]\)|VIEWS\s*=\s*new Set\(\['home', 'lobby', 'table'\]\)/);

    const bridge = await import(pathToFileURL(BRIDGE_PATH).href);
    assert.equal(typeof bridge.toPublicContext, "function");
    assert.equal(typeof bridge.updateRouteContext, "function");
    const context = bridge.toPublicContext({
      view: "table",
      game: "chess",
      tableId: "t-1",
      mode: "visitor",
      hand: ["SECRET"],
      gameState: { hidden: true },
      tableSnapshot: { secret: true },
    });
    assert.deepEqual(context, {
      view: "table",
      game: "chess",
      tableId: "t-1",
      mode: null,
    });
    assert.deepEqual(Object.keys(context).sort(), ["game", "mode", "tableId", "view"]);
    assert.deepEqual(bridge.toPublicContext({ view: "home" }), {
      view: "home",
      game: null,
      tableId: null,
      mode: null,
    });
    assert.equal(bridge.toPublicContext({ view: "lobby", mode: "visitor" }).mode, null);
    assert.equal(bridge.toPublicContext({ view: "lobby", mode: "watch" }).mode, "watch");
    assert.equal(bridge.toPublicContext({ view: "table", mode: "solo", tableId: "t-1" }).tableId, "t-1");

    const routerSource = readFileSync(ROUTER_PATH, "utf8");
    assert.match(routerSource, /from ['"]\.\/index-bridge\.js['"]/);
    assert.match(routerSource, /updateRouteContext\(/);
    assert.ok(
      (routerSource.match(/updateRouteContext\(/g) || []).length >= 3,
      "router should update public context on initial route, navigation and popstate",
    );
    const appSource = readFileSync(path.join(SIBLING_ROOT, "js", "app.js"), "utf8");
    assert.match(appSource, /router\.start\(\)/);
  },
);
