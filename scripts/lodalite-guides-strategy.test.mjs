import test from 'node:test';
import assert from 'node:assert/strict';

import strategyGuides from '../experiences/lodalite-guides/strategy.js';

const EXPECTED_IDS = [
  'backgammon',
  'go',
  'pentago',
  'quoridor',
  'quarto',
  'set',
  'mancala',
  'chinese-checkers',
  'hive',
  'ludo'
];

const MODE_BY_ID = {
  backgammon: 'two-seat',
  go: 'two-seat',
  pentago: 'two-seat',
  quoridor: 'two-seat',
  quarto: 'two-seat',
  set: 'two-seat',
  mancala: 'two-seat',
  'chinese-checkers': 'two-seat',
  hive: 'two-seat',
  ludo: 'local-four'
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

function assertPlainText(value, label) {
  assert.equal(typeof value, 'string', `${label} must be a string`);
  assert.ok(value.trim().length > 0, `${label} must be non-empty`);
  assert.equal(value, value.trim(), `${label} must not have leading or trailing whitespace`);
  assert.ok(!HTML_TAG_RE.test(value), `${label} must not contain HTML tags: ${value}`);
  assert.ok(!/[<>]/.test(value), `${label} must not contain angle brackets: ${value}`);
  assert.ok(!value.includes('&lt;') && !value.includes('&gt;') && !value.includes('&amp;'), `${label} must not contain HTML entities`);
  assert.ok(!MARKDOWN_LINK_RE.test(value), `${label} must not contain markdown links: ${value}`);
  assert.ok(!MARKDOWN_EMPHASIS_RE.test(value), `${label} must not contain markdown emphasis or code ticks: ${value}`);
  assert.ok(!LIST_PREFIX_RE.test(value), `${label} must not include a markdown list prefix: ${value}`);
  assert.ok(!BAD_TOKEN_RE.test(value), `${label} must not contain NaN, undefined, or null: ${value}`);
  assert.ok(!/\bTODO\b|\bTBD\b|\bplaceholder\b/i.test(value), `${label} must not be placeholder text: ${value}`);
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

test('strategy guides export exactly the assigned ids', () => {
  assert.ok(strategyGuides && typeof strategyGuides === 'object' && !Array.isArray(strategyGuides));
  const ids = Object.keys(strategyGuides);
  assert.deepEqual([...ids].sort(), [...EXPECTED_IDS].sort());
  assert.equal(ids.length, EXPECTED_IDS.length);
});

test('every guide has required fields, valid types, and allowed family/mode', () => {
  for (const id of EXPECTED_IDS) {
    const guide = strategyGuides[id];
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
    assert.ok(ALLOWED_MODES.has(guide.mode), `${id}.mode must be allowed, got ${guide.mode}`);
    assert.equal(guide.mode, MODE_BY_ID[id], `${id}.mode must match the required mode map`);
  }
});

test('guide summaries and bullet lists satisfy length limits and counts', () => {
  for (const id of EXPECTED_IDS) {
    const guide = strategyGuides[id];
    assert.ok(
      guide.summary.length <= LIMITS.summary,
      `${id}.summary must be <= ${LIMITS.summary} chars, got ${guide.summary.length}: ${guide.summary}`
    );
    assertStringList(guide.rules, `${id}.rules`, 4, 7, LIMITS.rule);
    assertStringList(guide.controls, `${id}.controls`, 3, 7, LIMITS.control);
    assertStringList(guide.advice, `${id}.advice`, 3, 5, LIMITS.advice);
  }
});

test('aliases are clean, non-empty, and include useful alternate names', () => {
  for (const id of EXPECTED_IDS) {
    const { aliases } = strategyGuides[id];
    assert.ok(Array.isArray(aliases), `${id}.aliases must be an array`);
    assert.ok(aliases.length >= 2, `${id}.aliases should include at least two names/keywords`);
    assert.ok(aliases.length <= 10, `${id}.aliases should stay concise`);
    aliases.forEach((alias, index) => {
      assertPlainText(alias, `${id}.aliases[${index}]`);
      assert.ok(alias.length <= 40, `${id}.aliases[${index}] must be <= 40 chars: ${alias}`);
      assert.equal(alias, alias.toLowerCase(), `${id}.aliases[${index}] must be lowercase: ${alias}`);
    });
    assert.equal(new Set(aliases).size, aliases.length, `${id}.aliases must not contain duplicates`);
    const normalizedName = strategyGuides[id].name.toLowerCase();
    assert.ok(
      aliases.includes(normalizedName),
      `${id}.aliases should include the plain game name "${normalizedName}"`
    );
  }
});

test('content is plain text, specific, and free of placeholder or broken tokens', () => {
  for (const id of EXPECTED_IDS) {
    const guide = strategyGuides[id];
    const allText = [
      guide.name,
      guide.summary,
      ...guide.rules,
      ...guide.controls,
      ...guide.advice
    ];

    for (const text of allText) {
      assertPlainText(text, `${id} content`);
      assert.ok(!text.includes('  '), `${id} content must not contain double spaces: ${text}`);
    }

    const combinedAdvice = guide.advice.join(' ');
    assert.match(combinedAdvice, /\byou(r)?\b/i, `${id}.advice should speak to the player in second person`);
    assert.ok(guide.rules.every((line) => line.length >= 25), `${id}.rules should be informative sentences`);
    assert.ok(guide.advice.every((line) => line.length >= 25), `${id}.advice should be helpful full sentences`);
    assert.match(guide.controls.join(' '), /\b(click|tap|press|select)\b/i, `${id}.controls should give game-specific interaction instructions`);
  }
});

test('content reflects the Lodalite variants and screens', () => {
  const backgammon = strategyGuides.backgammon;
  assert.match(backgammon.rules.join(' '), /15 checkers/i);
  assert.match(backgammon.rules.join(' '), /doubles/i);
  assert.match(backgammon.rules.join(' '), /no doubling cube/i);
  assert.match(backgammon.controls.join(' '), /bar/i);

  const go = strategyGuides.go;
  assert.match(go.summary, /9x9/);
  assert.match(go.rules.join(' '), /5\.5 komi/i);
  assert.match(go.rules.join(' '), /two consecutive passes/i);
  assert.match(go.rules.join(' '), /simple ko/i);
  assert.match(go.controls.join(' '), /pass/i);

  const pentago = strategyGuides.pentago;
  assert.match(pentago.summary, /6x6/);
  assert.match(pentago.rules.join(' '), /3x3 quadrant/i);
  assert.match(pentago.rules.join(' '), /five/i);
  assert.match(pentago.controls.join(' '), /rotate/i);

  const quoridor = strategyGuides.quoridor;
  assert.match(quoridor.summary, /9x9/);
  assert.match(quoridor.rules.join(' '), /10 walls/i);
  assert.match(quoridor.rules.join(' '), /H walls/i);
  assert.match(quoridor.controls.join(' '), /H wall/i);

  const quarto = strategyGuides.quarto;
  assert.match(quarto.summary, /4x4/);
  assert.match(quarto.rules.join(' '), /16 unique pieces/i);
  assert.match(quarto.rules.join(' '), /four attributes/i);
  assert.match(quarto.controls.join(' '), /tray/i);

  const setGame = strategyGuides.set;
  assert.match(setGame.summary, /three cards/i);
  assert.match(setGame.rules.join(' '), /12 cards/i);
  assert.match(setGame.rules.join(' '), /all the same or all different/i);
  assert.match(setGame.controls.join(' '), /third card submits/i);
  assert.match(setGame.controls.join(' '), /Clear deselects/i);

  const mancala = strategyGuides.mancala;
  assert.match(mancala.summary, /six pits/i);
  assert.match(mancala.rules.join(' '), /extra turn/i);
  assert.match(mancala.rules.join(' '), /capture/i);
  assert.match(mancala.controls.join(' '), /pit/i);

  const chineseCheckers = strategyGuides['chinese-checkers'];
  assert.match(chineseCheckers.summary, /121-hole/i);
  assert.match(chineseCheckers.rules.join(' '), /chain of jumps/i);
  assert.match(chineseCheckers.controls.join(' '), /peg/i);
  assert.match(chineseCheckers.controls.join(' '), /final move count when the game ends/i);
  assert.doesNotMatch(chineseCheckers.controls.join(' '), /shows whose turn it is and the move count/i);

  const hive = strategyGuides.hive;
  assert.match(hive.rules.join(' '), /fourth placement/i);
  assert.match(hive.rules.join(' '), /Queen Bee/i);
  assert.match(hive.rules.join(' '), /Beetle/i);
  assert.match(hive.controls.join(' '), /stacked hexes/i);

  const ludo = strategyGuides.ludo;
  assert.equal(ludo.mode, 'local-four');
  assert.match(ludo.summary, /three AI/i);
  assert.match(ludo.rules.join(' '), /South/i);
  assert.match(ludo.rules.join(' '), /6000-move/i);
  assert.match(ludo.controls.join(' '), /Roll/i);
});
