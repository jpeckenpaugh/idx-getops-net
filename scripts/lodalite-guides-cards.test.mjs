import test from 'node:test';
import assert from 'node:assert/strict';
import cards from '../experiences/lodalite-guides/cards.js';

const EXPECTED = {
  solitaire: { family: 'Cards & Dice', mode: 'solo' },
  euchre: { family: 'Cards & Dice', mode: 'euchre' },
  hearts: { family: 'Cards & Dice', mode: 'local-four' },
  'gin-rummy': { family: 'Cards & Dice', mode: 'two-seat' },
  'crazy-eights': { family: 'Cards & Dice', mode: 'local-four' },
  spades: { family: 'Cards & Dice', mode: 'local-four' },
  cribbage: { family: 'Cards & Dice', mode: 'two-seat' },
  dominoes: { family: 'Cards & Dice', mode: 'two-seat' },
  yacht: { family: 'Cards & Dice', mode: 'two-seat' }
};

const ALLOWED_FAMILIES = new Set([
  'Classic',
  'Strategy',
  'Cards & Dice',
  'Word & Hidden',
  'Solo'
]);
const ALLOWED_MODES = new Set(['two-seat', 'euchre', 'local-four', 'solo']);
const REQUIRED_FIELDS = [
  'name',
  'family',
  'mode',
  'aliases',
  'summary',
  'rules',
  'controls',
  'advice'
];
const LIMITS = {
  name: 60,
  summary: 180,
  rules: 190,
  controls: 180,
  advice: 190
};
const HTML_TAG = /<[^>]*>/;
const ANGLE_BRACKET = /[<>]/;
const BAD_TOKEN = /\b(?:NaN|undefined)\b/;
const CONTROL_CHARS = /[\x00-\x1f\x7f]/;
const DOUBLE_SPACE = /\s{2,}/;
const MARKDOWN_PATTERNS = [
  /`/,
  /\*\*/,
  /__/,
  /^\s*#{1,6}\s/,
  /\[[^\]]+\]\([^)]+\)/,
  /^\s*[-*+]\s/
];
const SHARED_CHROME = /\b(?:quick play|create table|share|leave|spectators?|new game)\b/i;

function assertPlainText(value, label, maxLength) {
  assert.equal(typeof value, 'string', `${label} must be a string`);
  assert.ok(value.length > 0, `${label} must not be empty`);
  assert.equal(value, value.trim(), `${label} must not have leading or trailing whitespace`);
  assert.ok(value.length <= maxLength, `${label} exceeds ${maxLength} chars (${value.length})`);
  assert.ok(!HTML_TAG.test(value), `${label} must not contain HTML tags`);
  assert.ok(!ANGLE_BRACKET.test(value), `${label} must not contain angle brackets`);
  assert.ok(!BAD_TOKEN.test(value), `${label} must not contain NaN or undefined`);
  assert.ok(!CONTROL_CHARS.test(value), `${label} must not contain control characters or newlines`);
  assert.ok(!DOUBLE_SPACE.test(value), `${label} must not contain repeated whitespace`);
  for (const pattern of MARKDOWN_PATTERNS) {
    assert.ok(!pattern.test(value), `${label} must not contain markdown (${pattern})`);
  }
}

function assertStringList(value, label, { min, max, maxLength }) {
  assert.ok(Array.isArray(value), `${label} must be an array`);
  assert.ok(value.length >= min, `${label} must have at least ${min} items`);
  assert.ok(value.length <= max, `${label} must have at most ${max} items`);
  const seen = new Set();
  value.forEach((item, index) => {
    const itemLabel = `${label}[${index}]`;
    assertPlainText(item, itemLabel, maxLength);
    assert.ok(!seen.has(item), `${label} must not repeat "${item}"`);
    seen.add(item);
  });
}

test('cards guide exports exactly the nine assigned game ids', () => {
  assert.equal(cards !== null && typeof cards === 'object' && !Array.isArray(cards), true);
  assert.deepEqual(Object.keys(cards).sort(), Object.keys(EXPECTED).sort());
  assert.equal(Object.keys(cards).length, 9);
});

test('every guide has the exact schema shape, allowed family and required mode', () => {
  for (const [id, expected] of Object.entries(EXPECTED)) {
    const entry = cards[id];
    assert.ok(entry && typeof entry === 'object' && !Array.isArray(entry), `${id} must be an object`);
    assert.deepEqual(Object.keys(entry).sort(), [...REQUIRED_FIELDS].sort(), `${id} fields`);
    assert.ok(ALLOWED_FAMILIES.has(entry.family), `${id} family must be allowed`);
    assert.ok(ALLOWED_MODES.has(entry.mode), `${id} mode must be allowed`);
    assert.equal(entry.family, expected.family, `${id} family must match assigned family`);
    assert.equal(entry.mode, expected.mode, `${id} mode must match mode map`);
  }
});

test('names are plain friendly text within limits', () => {
  for (const [id, entry] of Object.entries(cards)) {
    assertPlainText(entry.name, `${id}.name`, LIMITS.name);
    assert.ok(entry.name.length >= 3, `${id}.name must be descriptive`);
    assert.ok(!/^\s|\s$/.test(entry.name), `${id}.name must be trimmed`);
  }
});

test('aliases are non-empty, unique plain text covering common alternate names', () => {
  const requiredAliases = {
    solitaire: ['klondike'],
    euchre: ['euchre card game'],
    hearts: ['queen of spades', 'shoot the moon'],
    'gin-rummy': ['gin', 'rummy'],
    'crazy-eights': ['crazy 8s', 'eights'],
    spades: ['spades card game'],
    cribbage: ['crib'],
    dominoes: ['domino', 'double six'],
    yacht: ['yahtzee']
  };
  for (const [id, entry] of Object.entries(cards)) {
    assertStringList(entry.aliases, `${id}.aliases`, {
      min: 2,
      max: 8,
      maxLength: 60
    });
    const normalized = new Set();
    const lowerId = id.toLowerCase();
    const lowerName = entry.name.toLowerCase();
    for (const alias of entry.aliases) {
      assert.equal(alias, alias.toLowerCase(), `${id} alias "${alias}" must be lowercase`);
      assert.ok(
        alias !== lowerId && alias !== lowerName,
        `${id} alias "${alias}" must add a distinct search term`
      );
      assert.ok(!normalized.has(alias), `${id} duplicate alias ${alias}`);
      normalized.add(alias);
    }
    for (const alias of requiredAliases[id]) {
      assert.ok(entry.aliases.includes(alias), `${id} aliases must include "${alias}"`);
    }
  }
});

test('summary, rules, controls, and advice have valid counts, lengths and plain text', () => {
  for (const [id, entry] of Object.entries(cards)) {
    assertPlainText(entry.summary, `${id}.summary`, LIMITS.summary);
    assert.ok(entry.summary.length >= 40, `${id}.summary must be informative`);
    assert.ok(/[.!?]$/.test(entry.summary), `${id}.summary must be a complete sentence`);

    assertStringList(entry.rules, `${id}.rules`, {
      min: 4,
      max: 7,
      maxLength: LIMITS.rules
    });
    assertStringList(entry.controls, `${id}.controls`, {
      min: 3,
      max: 7,
      maxLength: LIMITS.controls
    });
    assertStringList(entry.advice, `${id}.advice`, {
      min: 3,
      max: 5,
      maxLength: LIMITS.advice
    });
  }
});

test('content is friendly second-person and controls stay game-specific', () => {
  for (const [id, entry] of Object.entries(cards)) {
    const body = [entry.summary, ...entry.rules, ...entry.controls].join(' ');
    assert.match(body, /\b(?:you|your)\b/i, `${id} body should address the player`);
    for (const advice of entry.advice) {
      assert.match(advice, /\b(?:you|your)\b/i, `${id} advice should be second-person: ${advice}`);
    }
    for (const control of entry.controls) {
      assert.ok(!SHARED_CHROME.test(control), `${id} controls must not repeat shared chrome: ${control}`);
    }
  }
});

test('content specifies the actual Lodalite variants and key numbers', () => {
  const corpus = Object.fromEntries(
    Object.entries(cards).map(([id, entry]) => [
      id,
      [
        entry.summary,
        ...entry.rules,
        ...entry.controls,
        ...entry.advice
      ].join(' ')
    ])
  );

  assert.match(corpus.solitaire, /Draw 1/i);
  assert.match(corpus.solitaire, /Draw 3/i);
  assert.match(corpus.solitaire, /redeals/i);
  assert.match(corpus.solitaire, /Klondike/i);

  assert.match(corpus.euchre, /24 cards/i);
  assert.match(corpus.euchre, /target 5, 7, or 10/i);
  assert.match(corpus.euchre, /Stick the dealer is enabled/i);
  assert.match(corpus.euchre, /otherwise the hand passes out/i);
  assert.match(corpus.euchre, /taking 3 or 4 tricks scores 1/i);
  assert.match(corpus.euchre, /lone/i);
  assert.match(corpus.euchre, /bower/i);

  assert.match(corpus.hearts, /reaches 50/i);
  assert.match(corpus.hearts, /Passing rotates left, right, across, then hold/i);
  assert.match(corpus.hearts, /2 of clubs/i);
  assert.match(corpus.hearts, /queen of spades/i);
  assert.match(corpus.hearts, /26/);
  assert.match(corpus.hearts, /lowest total wins/i);
  assert.match(corpus.hearts, /last-trick banner/i);
  assert.match(corpus.hearts, /last-hand recap/i);
  assert.doesNotMatch(corpus.hearts, /hand log/i);

  assert.match(corpus['gin-rummy'], /10 or less/i);
  assert.match(corpus['gin-rummy'], /undercut/i);
  assert.match(corpus['gin-rummy'], /25/);
  assert.match(corpus['gin-rummy'], /no layoff/i);
  assert.match(corpus['gin-rummy'], /single hand/i);
  assert.match(corpus['gin-rummy'], /melds are marked only when your hand has 10 cards/i);
  assert.doesNotMatch(corpus['gin-rummy'], /melded groups in your hand are also marked/i);

  assert.match(corpus['crazy-eights'], /non-8 card/i);
  assert.match(corpus['crazy-eights'], /choose the suit/i);
  assert.match(corpus['crazy-eights'], /must play one and cannot draw/i);
  assert.match(corpus['crazy-eights'], /reshuffled/i);

  assert.match(corpus.spades, /500/);
  assert.match(corpus.spades, /no nil/i);
  assert.match(corpus.spades, /always trump/i);
  assert.match(corpus.spades, /10 bags/i);
  assert.match(corpus.spades, /loses 100 points/i);

  assert.match(corpus.cribbage, /121/);
  assert.match(corpus.cribbage, /his heels/i);
  assert.match(corpus.cribbage, /31/);
  assert.match(corpus.cribbage, /his nobs/i);
  assert.match(corpus.cribbage, /Show hand/i);
  assert.match(corpus.cribbage, /Show crib/i);
  assert.match(corpus.cribbage, /until the show phase begins/i);
  assert.doesNotMatch(corpus.cribbage, /until their show/i);

  assert.match(corpus.dominoes, /double-six/i);
  assert.match(corpus.dominoes, /28 tiles/i);
  assert.match(corpus.dominoes, /reaches 100/i);
  assert.match(corpus.dominoes, /boneyard/i);
  assert.match(corpus.dominoes, /blocked/i);

  assert.match(corpus.yacht, /13-category/i);
  assert.match(corpus.yacht, /three times/i);
  assert.match(corpus.yacht, /63 upper points/i);
  assert.match(corpus.yacht, /35 point bonus/i);
  assert.match(corpus.yacht, /Full House 25/i);
  assert.match(corpus.yacht, /Yacht 50/i);
});
