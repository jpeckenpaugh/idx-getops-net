import test from 'node:test';
import assert from 'node:assert/strict';

import guides from '../experiences/lodalite-guides/word-solo.js';

const EXPECTED_IDS = [
  'battleship',
  'liars-dice',
  'word-hunt',
  'mastermind',
  'mahjong-solitaire',
  'peg-solitaire',
  'sudoku',
  'word-duel',
  'coup'
];

const MODE_BY_ID = {
  battleship: 'two-seat',
  'liars-dice': 'local-four',
  'word-hunt': 'two-seat',
  mastermind: 'solo',
  'mahjong-solitaire': 'solo',
  'peg-solitaire': 'solo',
  sudoku: 'solo',
  'word-duel': 'two-seat',
  coup: 'local-four'
};

const FAMILY_BY_ID = {
  battleship: 'Classic',
  'liars-dice': 'Cards & Dice',
  'word-hunt': 'Word & Hidden',
  mastermind: 'Solo',
  'mahjong-solitaire': 'Solo',
  'peg-solitaire': 'Solo',
  sudoku: 'Solo',
  'word-duel': 'Word & Hidden',
  coup: 'Cards & Dice'
};

const ALLOWED_FAMILIES = new Set(['Classic', 'Strategy', 'Cards & Dice', 'Word & Hidden', 'Solo']);
const ALLOWED_MODES = new Set(['two-seat', 'euchre', 'local-four', 'solo']);
const REQUIRED_FIELDS = ['name', 'family', 'mode', 'aliases', 'summary', 'rules', 'controls', 'advice'];

const LIMITS = {
  summary: 180,
  rule: 190,
  control: 180,
  advice: 190
};

const HTML_TAG_RE = /<\/?[a-z][^>]*>/i;
const MARKDOWN_LINK_RE = /\[[^\]]+\]\([^)]+\)/;
const MARKDOWN_EMPHASIS_RE = /\*\*|__|`/;
const LIST_PREFIX_RE = /^\s*([-*+]\s+|#+\s+|\d+\.\s+)/;
const BAD_TOKEN_RE = /\b(?:NaN|undefined|null)\b/;
const PLACEHOLDER_RE = /\bTODO\b|\bTBD\b|\bplaceholder\b/i;

function assertPlainText(value, label) {
  assert.equal(typeof value, 'string', `${label} must be a string`);
  assert.ok(value.trim().length > 0, `${label} must be non-empty`);
  assert.equal(value, value.trim(), `${label} must not have leading or trailing whitespace`);
  assert.ok(!HTML_TAG_RE.test(value), `${label} must not contain HTML tags: ${value}`);
  assert.ok(!/[<>]/.test(value), `${label} must not contain angle brackets: ${value}`);
  assert.ok(
    !value.includes('&lt;') && !value.includes('&gt;') && !value.includes('&amp;'),
    `${label} must not contain HTML entities`
  );
  assert.ok(!MARKDOWN_LINK_RE.test(value), `${label} must not contain markdown links: ${value}`);
  assert.ok(
    !MARKDOWN_EMPHASIS_RE.test(value),
    `${label} must not contain markdown emphasis or code ticks: ${value}`
  );
  assert.ok(
    !LIST_PREFIX_RE.test(value),
    `${label} must not include a markdown list prefix: ${value}`
  );
  assert.ok(!BAD_TOKEN_RE.test(value), `${label} must not contain NaN, undefined, or null: ${value}`);
  assert.ok(!PLACEHOLDER_RE.test(value), `${label} must not be placeholder text: ${value}`);
  assert.ok(!value.includes('  '), `${label} must not contain double spaces: ${value}`);
}

function assertStringList(value, label, min, max, limit) {
  assert.ok(Array.isArray(value), `${label} must be an array`);
  assert.ok(
    value.length >= min && value.length <= max,
    `${label} must contain ${min} to ${max} items, got ${value.length}`
  );
  value.forEach((item, index) => {
    const itemLabel = `${label}[${index}]`;
    assertPlainText(item, itemLabel);
    assert.ok(
      item.length <= limit,
      `${itemLabel} must be <= ${limit} chars, got ${item.length}: ${item}`
    );
  });
  assert.equal(new Set(value).size, value.length, `${label} must not contain duplicates`);
}

test('word-solo guides export exactly the assigned ids', () => {
  assert.ok(guides && typeof guides === 'object' && !Array.isArray(guides));
  const ids = Object.keys(guides);
  assert.deepEqual([...ids].sort(), [...EXPECTED_IDS].sort());
  assert.equal(ids.length, EXPECTED_IDS.length);
});

test('every guide has required fields, valid types, allowed family, and required mode', () => {
  for (const id of EXPECTED_IDS) {
    const guide = guides[id];
    assert.ok(guide && typeof guide === 'object' && !Array.isArray(guide), `${id} must be an object`);

    for (const field of REQUIRED_FIELDS) {
      assert.ok(Object.prototype.hasOwnProperty.call(guide, field), `${id}.${field} is required`);
    }
    const extraFields = Object.keys(guide).filter((field) => !REQUIRED_FIELDS.includes(field));
    assert.deepEqual(extraFields, [], `${id} must not contain unexpected fields: ${extraFields.join(', ')}`);

    assertPlainText(guide.name, `${id}.name`);
    assertPlainText(guide.summary, `${id}.summary`);
    assertPlainText(guide.family, `${id}.family`);
    assertPlainText(guide.mode, `${id}.mode`);

    assert.ok(ALLOWED_FAMILIES.has(guide.family), `${id}.family must be allowed, got ${guide.family}`);
    assert.equal(guide.family, FAMILY_BY_ID[id], `${id}.family should match the group assignment`);
    assert.ok(ALLOWED_MODES.has(guide.mode), `${id}.mode must be allowed, got ${guide.mode}`);
    assert.equal(guide.mode, MODE_BY_ID[id], `${id}.mode must match the required mode map`);
  }
});

test('summaries and bullet lists satisfy length limits and counts', () => {
  for (const id of EXPECTED_IDS) {
    const guide = guides[id];
    assert.ok(
      guide.summary.length <= LIMITS.summary,
      `${id}.summary must be <= ${LIMITS.summary} chars, got ${guide.summary.length}: ${guide.summary}`
    );
    assertStringList(guide.rules, `${id}.rules`, 4, 7, LIMITS.rule);
    assertStringList(guide.controls, `${id}.controls`, 3, 7, LIMITS.control);
    assertStringList(guide.advice, `${id}.advice`, 3, 5, LIMITS.advice);
  }
});

test('aliases are clean, lowercase, and include the plain game name', () => {
  for (const id of EXPECTED_IDS) {
    const { aliases, name } = guides[id];
    assert.ok(Array.isArray(aliases), `${id}.aliases must be an array`);
    assert.ok(aliases.length >= 2, `${id}.aliases should include at least two names/keywords`);
    assert.ok(aliases.length <= 10, `${id}.aliases should stay concise`);
    aliases.forEach((alias, index) => {
      assertPlainText(alias, `${id}.aliases[${index}]`);
      assert.ok(alias.length <= 40, `${id}.aliases[${index}] must be <= 40 chars: ${alias}`);
      assert.equal(alias, alias.toLowerCase(), `${id}.aliases[${index}] must be lowercase: ${alias}`);
    });
    assert.equal(new Set(aliases).size, aliases.length, `${id}.aliases must not contain duplicates`);
    const normalizedName = name.toLowerCase();
    assert.ok(
      aliases.includes(normalizedName),
      `${id}.aliases should include the plain game name "${normalizedName}"`
    );
  }
});

test('content is plain text, friendly, second-person, and free of broken tokens', () => {
  for (const id of EXPECTED_IDS) {
    const guide = guides[id];
    const allText = [
      guide.name,
      guide.summary,
      ...guide.rules,
      ...guide.controls,
      ...guide.advice
    ];
    for (const text of allText) {
      assertPlainText(text, `${id} content`);
    }

    assert.match(guide.advice.join(' '), /\byou(r)?\b/i, `${id}.advice should speak to the player in second person`);
    assert.ok(guide.rules.every((line) => line.length >= 25), `${id}.rules should be informative sentences`);
    assert.ok(guide.advice.every((line) => line.length >= 25), `${id}.advice should be helpful full sentences`);
    assert.match(
      guide.controls.join(' '),
      /\b(click|tap|press|select|type)\b/i,
      `${id}.controls should give game-specific interaction instructions`
    );
    assert.ok(
      guide.controls.every((line) => !/quick play|create table|share|spectator|new game/i.test(line)),
      `${id}.controls should not repeat shared lobby/table chrome: ${guide.controls.join(' | ')}`
    );
  }
});

test('content reflects the actual Lodalite variants and features', () => {
  const battleship = guides.battleship;
  assert.equal(battleship.mode, 'two-seat');
  assert.match(battleship.summary, /10x10/);
  assert.match(battleship.rules.join(' '), /Carrier \(5\).*Battleship \(4\).*Cruiser \(3\).*Submarine \(3\).*Destroyer \(2\)/);
  assert.match(battleship.rules.join(' '), /randomly placed/i);
  assert.match(battleship.rules.join(' '), /17 cells/);
  assert.match(battleship.rules.join(' '), /hit does not grant an extra shot/i);
  assert.match(battleship.controls.join(' '), /Enemy waters/i);

  const liarsDice = guides['liars-dice'];
  assert.equal(liarsDice.mode, 'local-four');
  assert.match(liarsDice.summary, /four-seat/i);
  assert.match(liarsDice.rules.join(' '), /five dice/);
  assert.match(liarsDice.rules.join(' '), /ones are not wild/i);
  assert.match(liarsDice.rules.join(' '), /strictly higher/i);
  assert.match(liarsDice.rules.join(' '), /challenge/i);
  assert.match(liarsDice.controls.join(' '), /minus and plus/i);
  assert.match(liarsDice.controls.join(' '), /Challenge/);

  const wordHunt = guides['word-hunt'];
  assert.equal(wordHunt.mode, 'two-seat');
  assert.match(wordHunt.summary, /4x4/);
  assert.match(wordHunt.rules.join(' '), /3(?: to |[–-])8 letters/);
  assert.match(wordHunt.rules.join(' '), /alternate turns/i);
  assert.match(wordHunt.rules.join(' '), /24 words/);
  assert.match(wordHunt.rules.join(' '), /6 is 5.*7 or 8 letters is 7/);
  assert.match(wordHunt.controls.join(' '), /Type a word/i);

  const mastermind = guides.mastermind;
  assert.equal(mastermind.mode, 'solo');
  assert.match(mastermind.summary, /four-peg/i);
  assert.match(mastermind.rules.join(' '), /four pegs/i);
  assert.match(mastermind.rules.join(' '), /six colors/i);
  assert.match(mastermind.rules.join(' '), /10 guesses/);
  assert.match(mastermind.rules.join(' '), /exact pegs.*misplaced pegs/i);
  assert.match(mastermind.controls.join(' '), /Submit guess/);

  const mahjong = guides['mahjong-solitaire'];
  assert.equal(mahjong.mode, 'solo');
  assert.match(mahjong.summary, /144-tile turtle/i);
  assert.match(mahjong.rules.join(' '), /144-tile turtle/);
  assert.match(mahjong.rules.join(' '), /36 tile kinds/);
  assert.match(mahjong.rules.join(' '), /left or right side is open/i);
  assert.match(mahjong.rules.join(' '), /free tiles of the same kind/i);
  assert.match(mahjong.controls.join(' '), /Tap a free tile/i);

  const peg = guides['peg-solitaire'];
  assert.equal(peg.mode, 'solo');
  assert.match(peg.summary, /English 33-hole/);
  assert.match(peg.rules.join(' '), /33 holes/);
  assert.match(peg.rules.join(' '), /32 pegs/);
  assert.match(peg.rules.join(' '), /center hole empty/);
  assert.match(peg.rules.join(' '), /orthogonally/i);
  assert.match(peg.controls.join(' '), /highlighted landing hole/i);

  const sudoku = guides.sudoku;
  assert.equal(sudoku.mode, 'solo');
  assert.match(sudoku.summary, /9x9/);
  assert.match(sudoku.rules.join(' '), /unique solution/i);
  assert.match(sudoku.rules.join(' '), /Regular puzzles start with 32 clues/);
  assert.match(sudoku.rules.join(' '), /Easy uses 42 clues and Pro uses 27/);
  assert.match(sudoku.controls.join(' '), /number pad/i);
  assert.match(sudoku.controls.join(' '), /Erase/);

  const wordDuel = guides['word-duel'];
  assert.equal(wordDuel.mode, 'two-seat');
  assert.match(wordDuel.summary, /15x15/);
  assert.match(wordDuel.rules.join(' '), /15x15 board/);
  assert.match(wordDuel.rules.join(' '), /seven-tile rack/);
  assert.match(wordDuel.rules.join(' '), /98 tiles/);
  assert.match(wordDuel.rules.join(' '), /no blank tiles/);
  assert.match(wordDuel.rules.join(' '), /first play must cover the center/i);
  assert.match(wordDuel.rules.join(' '), /3(?: to |[–-])8 letters?/);
  assert.match(wordDuel.rules.join(' '), /50-point bingo/);
  assert.match(wordDuel.rules.join(' '), /double-word square/);
  assert.match(wordDuel.controls.join(' '), /Undo/);
  assert.match(wordDuel.controls.join(' '), /Pass/);

  const coup = guides.coup;
  assert.equal(coup.mode, 'local-four');
  assert.match(coup.summary, /four-seat/i);
  assert.match(coup.rules.join(' '), /2 coins and 2 hidden influence/);
  assert.match(coup.rules.join(' '), /15 cards/);
  assert.match(coup.rules.join(' '), /Duke.*Assassin.*Captain.*Ambassador.*Contessa/);
  assert.match(coup.rules.join(' '), /Assassinate costs 3/);
  assert.match(coup.rules.join(' '), /Coup costs 7/);
  assert.match(coup.rules.join(' '), /challenged/i);
  assert.match(coup.rules.join(' '), /10 or more coins you must play Coup/);
  assert.match(coup.controls.join(' '), /Challenge or Pass/);
  assert.match(coup.controls.join(' '), /Block with Duke/);
  assert.match(coup.controls.join(' '), /Keep 1 card/);
});
