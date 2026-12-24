import test from "node:test";
import assert from "node:assert/strict";

import guides from "../experiences/lodalite-guides/classic.js";

const ASSIGNED_IDS = [
  "tic-tac-toe",
  "checkers",
  "chess",
  "gem-miner",
  "xiangqi",
  "siziqi",
  "reversi",
  "nine-mens-morris",
  "dots-and-boxes",
  "gomoku",
];

const ALLOWED_FAMILIES = new Set([
  "Classic",
  "Strategy",
  "Cards & Dice",
  "Word & Hidden",
  "Solo",
]);

const ALLOWED_MODES = new Set(["two-seat", "euchre", "local-four", "solo"]);

const EXPECTED_MODES = Object.fromEntries(
  ASSIGNED_IDS.map((id) => [id, "two-seat"]),
);

const EXPECTED_FAMILY = Object.fromEntries(
  ASSIGNED_IDS.map((id) => [id, "Classic"]),
);

const EXPECTED_ALIASES = {
  "tic-tac-toe": "noughts and crosses",
  checkers: "draughts",
  chess: "western chess",
  "gem-miner": "minesweeper",
  xiangqi: "chinese chess",
  siziqi: "connect four",
  reversi: "othello",
  "nine-mens-morris": "mills",
  "dots-and-boxes": "boxes",
  gomoku: "five in a row",
};

const REQUIRED_FIELDS = [
  "name",
  "family",
  "mode",
  "aliases",
  "summary",
  "rules",
  "controls",
  "advice",
];

const OPTIONAL_FIELDS = ["alsoSolo"];

const SHARED_CHROME = /\b(quick play|create table|share|leave|spectator|spectators|new game|rematch)\b/i;

const HTML_TAG = /<[^>]*>/;
const FORBIDDEN_TEXT = /\b(NaN|undefined)\b/;
const MARKDOWNISH = /[*_`#]|\]\(/;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function assertPlainText(value, label) {
  assert.equal(typeof value, "string", `${label} must be a string`);
  assert.ok(value.length > 0, `${label} must not be empty`);
  assert.equal(value, value.trim(), `${label} must not have leading/trailing whitespace`);
  assert.doesNotMatch(value, /[\r\n\t]/, `${label} must be a single line`);
  assert.doesNotMatch(value, /\s{2,}/, `${label} must not contain repeated spaces`);
  assert.doesNotMatch(value, HTML_TAG, `${label} must not contain HTML tags`);
  assert.doesNotMatch(value, /[<>]/, `${label} must not contain angle brackets`);
  assert.doesNotMatch(value, FORBIDDEN_TEXT, `${label} must not contain NaN or undefined`);
  assert.doesNotMatch(value, MARKDOWNISH, `${label} must not contain markdown`);
}

function collectStrings(entry) {
  const out = [];
  for (const field of REQUIRED_FIELDS) {
    const value = entry[field];
    if (typeof value === "string") out.push([field, value]);
    else if (Array.isArray(value)) {
      value.forEach((item, index) => out.push([`${field}[${index}]`, item]));
    }
  }
  return out;
}

test("exports exactly the 10 assigned classic game ids with no extras", () => {
  assert.ok(isPlainObject(guides), "default export must be a plain object");
  const actualIds = Object.keys(guides).sort();
  assert.deepEqual(actualIds, [...ASSIGNED_IDS].sort());
  assert.equal(actualIds.length, 10);
});

test("every entry has the required schema, allowed family/mode, and gem-miner solo flag", () => {
  for (const id of ASSIGNED_IDS) {
    const entry = guides[id];
    assert.ok(isPlainObject(entry), `${id} must be an object`);

    const keys = Object.keys(entry).sort();
    const allowedKeys = new Set([...REQUIRED_FIELDS, ...OPTIONAL_FIELDS]);
    for (const key of keys) {
      assert.ok(allowedKeys.has(key), `${id} has unexpected field ${key}`);
    }
    for (const field of REQUIRED_FIELDS) {
      assert.ok(Object.hasOwn(entry, field), `${id} is missing ${field}`);
    }

    assert.equal(typeof entry.name, "string", `${id}.name must be a string`);
    assert.ok(entry.name.trim().length > 0, `${id}.name must not be empty`);
    assert.ok(entry.name.length <= 60, `${id}.name must be concise`);

    assert.ok(ALLOWED_FAMILIES.has(entry.family), `${id}.family must be allowed`);
    assert.equal(entry.family, EXPECTED_FAMILY[id], `${id}.family should be Classic`);

    assert.ok(ALLOWED_MODES.has(entry.mode), `${id}.mode must be allowed`);
    assert.equal(entry.mode, EXPECTED_MODES[id], `${id}.mode must match the contract map`);

    if (id === "gem-miner") {
      assert.equal(entry.alsoSolo, true, "gem-miner must set alsoSolo: true");
    } else {
      assert.equal(
        Object.hasOwn(entry, "alsoSolo"),
        false,
        `${id} must not set alsoSolo`,
      );
    }

    assert.ok(isStringArray(entry.aliases), `${id}.aliases must be an array of strings`);
    assert.ok(isStringArray(entry.rules), `${id}.rules must be an array of strings`);
    assert.ok(isStringArray(entry.controls), `${id}.controls must be an array of strings`);
    assert.ok(isStringArray(entry.advice), `${id}.advice must be an array of strings`);
    assert.equal(typeof entry.summary, "string", `${id}.summary must be a string`);

    assert.doesNotThrow(() => JSON.stringify(entry), `${id} must be JSON-serializable`);
    const serialized = JSON.stringify(entry);
    assert.doesNotMatch(serialized, /\bundefined\b/, `${id} must not serialize undefined`);
    assert.doesNotMatch(serialized, /NaN/, `${id} must not serialize NaN`);
  }
});

test("aliases are useful, clean, and cover expected alternate names", () => {
  const seen = new Map();
  for (const id of ASSIGNED_IDS) {
    const aliases = guides[id].aliases;
    assert.ok(aliases.length >= 2, `${id} should have at least two aliases`);
    assert.ok(aliases.length <= 10, `${id} has too many aliases`);
    assert.equal(new Set(aliases).size, aliases.length, `${id} aliases must be unique`);

    for (const alias of aliases) {
      assertPlainText(alias, `${id} alias`);
      assert.ok(alias.length <= 60, `${id} alias "${alias}" is too long`);
      assert.equal(alias, alias.toLowerCase(), `${id} alias "${alias}" must be lowercase`);
      assert.equal(
        seen.has(alias),
        false,
        `alias "${alias}" is duplicated by ${seen.get(alias)} and ${id}`,
      );
      seen.set(alias, id);
    }

    const expected = EXPECTED_ALIASES[id];
    assert.ok(
      aliases.includes(expected),
      `${id} aliases should include "${expected}"`,
    );
  }
});

test("summaries are concise plain text and within the 180-character limit", () => {
  for (const id of ASSIGNED_IDS) {
    const summary = guides[id].summary;
    assertPlainText(summary, `${id}.summary`);
    assert.ok(summary.length <= 180, `${id}.summary is ${summary.length} chars (max 180)`);
    assert.ok(summary.length >= 40, `${id}.summary is too short to be helpful`);
    assert.match(summary, /[.!?]$/, `${id}.summary should end with punctuation`);
  }
});

test("rules have 4 to 7 bullets, each plain text within 190 characters", () => {
  for (const id of ASSIGNED_IDS) {
    const rules = guides[id].rules;
    assert.ok(rules.length >= 4 && rules.length <= 7, `${id}.rules must have 4 to 7 bullets`);
    assert.equal(new Set(rules).size, rules.length, `${id}.rules bullets must be unique`);
    rules.forEach((rule, index) => {
      const label = `${id}.rules[${index}]`;
      assertPlainText(rule, label);
      assert.ok(rule.length <= 190, `${label} is ${rule.length} chars (max 190)`);
      assert.ok(rule.length >= 20, `${label} is too short`);
    });
  }
});

test("controls have 3 to 7 bullets, avoid shared chrome, and fit 180 characters", () => {
  for (const id of ASSIGNED_IDS) {
    const controls = guides[id].controls;
    assert.ok(controls.length >= 3 && controls.length <= 7, `${id}.controls must have 3 to 7 bullets`);
    assert.equal(new Set(controls).size, controls.length, `${id}.controls bullets must be unique`);
    let mentionsYou = false;
    controls.forEach((control, index) => {
      const label = `${id}.controls[${index}]`;
      assertPlainText(control, label);
      assert.ok(control.length <= 180, `${label} is ${control.length} chars (max 180)`);
      assert.doesNotMatch(control, SHARED_CHROME, `${label} should not repeat shared lobby/table chrome`);
      if (/\b(you|your)\b/i.test(control)) mentionsYou = true;
    });
    assert.ok(mentionsYou, `${id}.controls should address the player directly at least once`);
  }
});

test("advice has 3 to 5 friendly second-person tips within 190 characters", () => {
  for (const id of ASSIGNED_IDS) {
    const advice = guides[id].advice;
    assert.ok(advice.length >= 3 && advice.length <= 5, `${id}.advice must have 3 to 5 tips`);
    assert.equal(new Set(advice).size, advice.length, `${id}.advice tips must be unique`);
    advice.forEach((tip, index) => {
      const label = `${id}.advice[${index}]`;
      assertPlainText(tip, label);
      assert.ok(tip.length <= 190, `${label} is ${tip.length} chars (max 190)`);
      assert.ok(tip.length >= 20, `${label} is too short`);
      assert.match(tip, /\b(you|your)\b/i, `${label} should speak directly to the player`);
    });
  }
});

test("all content strings are plain text with no placeholder values", () => {
  for (const id of ASSIGNED_IDS) {
    for (const [label, value] of collectStrings(guides[id])) {
      assertPlainText(value, `${id}.${label}`);
      assert.doesNotMatch(
        value,
        /\b(TODO|TBD|placeholder|lorem ipsum)\b/i,
        `${id}.${label} looks like a placeholder`,
      );
    }
  }
});

test("per-game rules, controls and advice are accurate for Lodalite implementations", () => {
  const sanity = {
    "tic-tac-toe": {
      rules: [/three/i, /draw/i],
      controls: [/empty square/i, /highlighted/i],
      advice: [/corner|center/i, /fork/i],
    },
    checkers: {
      rules: [/mandatory/i, /king/i, /no draw rule/i],
      controls: [/highlighted/i, /chain jump/i, /crown/i],
      advice: [/back row/i, /paired on diagonals/i],
    },
    chess: {
      rules: [/castl/i, /en passant/i, /promot/i, /threefold/i, /100 half-moves/i],
      controls: [/promotion/i, /Queen/i, /in check/i],
      advice: [/castle/i, /center/i, /bishop or knight/i],
    },
    "gem-miner": {
      rules: [/8x8/i, /\b10\b/, /\b54\b/, /solo/i, /duel/i, /flag/i],
      controls: [/Flag button/i, /Right-click/i, /Restart/i],
      advice: [/flag/i, /mine/i, /duel/i],
    },
    xiangqi: {
      rules: [/river/i, /palace/i, /elephant/i, /advisor/i, /horse/i, /cannon/i, /general/i, /no draw/i],
      controls: [/Chinese glyphs/i, /Check alert/i, /no draw offer/i],
      advice: [/palace/i, /cannon/i, /horse/i, /general/i],
    },
    siziqi: {
      rules: [/7 columns|7-column/i, /6 rows|6-row/i, /four/i, /draw/i],
      controls: [/column/i, /disabled/i, /highlighted/i],
      advice: [/center column/i, /diagonal/i, /threat/i],
    },
    reversi: {
      rules: [/center/i, /flip/i, /passed automatically/i, /draw/i],
      controls: [/highlighted/i, /scores/i, /pass/i],
      advice: [/corner/i, /parity/i],
    },
    "nine-mens-morris": {
      rules: [/nine/i, /mill/i, /fly/i, /fewer than three/i, /100 actions/i],
      controls: [/placing/i, /moving/i, /removal/i, /in hand/i],
      advice: [/mill/i, /three stones/i],
    },
    "dots-and-boxes": {
      rules: [/4x4/i, /40 edges/i, /another turn/i, /draw/i],
      controls: [/edge/i, /Claimed boxes/i, /Dots/i],
      advice: [/third side/i, /chain/i],
    },
    gomoku: {
      rules: [/15x15/i, /five/i, /overlines/i, /freestyle/i, /draw/i, /final move count/i],
      controls: [/empty cell/i, /winning run/i, /star points/i],
      advice: [/open ends/i, /winning threats/i, /overlines/i],
    },
  };

  for (const id of ASSIGNED_IDS) {
    const groups = {
      rules: guides[id].rules.join(" "),
      controls: guides[id].controls.join(" "),
      advice: guides[id].advice.join(" "),
    };
    for (const [group, patterns] of Object.entries(sanity[id])) {
      for (const pattern of patterns) {
        assert.match(
          groups[group],
          pattern,
          `${id}.${group} should mention ${pattern}`,
        );
      }
    }
  }
});
