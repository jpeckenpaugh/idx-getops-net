# Lodalite INDEX experience sprint contract

This sprint adds an INDEX experience for **lodalite.net** (the Lodalite game
library) in `idx-getops-net`, and the minimal page hooks in `lodalite-net`.

## Repositories / ownership

### `idx-getops-net`

**Core experience agent owns:**
- `sites/lodalite.net.json`
- `experiences/lodalite.js`
- `experiences/lodalite-guides/index.js` (aggregator/validator)
- `scripts/lodalite-experience.test.mjs`
- one-line addition of `lodalite.net` to `NETWORK_HOSTS` in `idx.js`

**Content agents own one guide data file each (plus its test):**
- `experiences/lodalite-guides/classic.js` + `scripts/lodalite-guides-classic.test.mjs`
  - tic-tac-toe, checkers, chess, gem-miner, xiangqi, siziqi, reversi,
    nine-mens-morris, dots-and-boxes, gomoku
- `experiences/lodalite-guides/strategy.js` + `scripts/lodalite-guides-strategy.test.mjs`
  - backgammon, go, pentago, quoridor, quarto, set, mancala,
    chinese-checkers, hive, ludo
- `experiences/lodalite-guides/cards.js` + `scripts/lodalite-guides-cards.test.mjs`
  - solitaire, euchre, hearts, gin-rummy, crazy-eights, spades, cribbage,
    dominoes, yacht
- `experiences/lodalite-guides/word-solo.js` + `scripts/lodalite-guides-word-solo.test.mjs`
  - battleship, liars-dice, word-hunt, mastermind, mahjong-solitaire,
    peg-solitaire, sudoku, word-duel, coup

**Nobody edits another agent's files.** Do not edit `idx.js` except the core
agent's NETWORK_HOSTS line. Do not edit existing experiences/sites/tests.
Do not edit `lodalite-net` from `idx-getops-net` tasks.

### `lodalite-net`

**Integration agent owns:**
- `index.html`, `lobby.html`, `table.html`
- `js/router.js` and/or a new small bridge module if needed
- tests/docs touched only to cover the bridge/include

No game engine/renderer/shared-protocol changes. Do not edit `idx-getops-net`.

## Guide data schema

Each group file is an ES module:

```js
export default {
  "tic-tac-toe": {
    name: "Tic-Tac-Toe",
    family: "Classic",
    mode: "two-seat",
    aliases: ["tic tac toe", "noughts and crosses"],
    summary: "One sentence overview (<= 180 chars).",
    rules: ["4 to 7 concise bullets (<= 190 chars each)."],
    controls: ["3 to 7 game-specific UI bullets (<= 180 chars each)."],
    advice: ["3 to 5 friendly beginner tips (<= 190 chars each)."]
  }
  // ...exactly the assigned ids
};
```

Allowed `family`: `"Classic"`, `"Strategy"`, `"Cards & Dice"`,
`"Word & Hidden"`, `"Solo"`.
Allowed `mode`: `"two-seat"`, `"euchre"`, `"local-four"`, `"solo"`.
Required mode map:
- `two-seat`: tic-tac-toe, checkers, chess, gem-miner, xiangqi, siziqi,
  gin-rummy, backgammon, reversi, nine-mens-morris, dots-and-boxes, battleship,
  word-hunt, cribbage, dominoes, yacht, gomoku, quarto, mancala,
  chinese-checkers, go, pentago, quoridor, set, hive, word-duel.
  For `gem-miner`, also set `alsoSolo: true`.
- `euchre`: euchre.
- `local-four`: hearts, crazy-eights, liars-dice, spades, ludo, coup.
- `solo`: solitaire, mastermind, mahjong-solitaire, peg-solitaire, sudoku.

`controls` should describe **game-specific board/hand/panel interactions**
(taps, selection, buttons inside the game). Do NOT repeat shared lobby/table
chrome (Quick Play, Create Table, Share, Leave, spectators, New game); the core
experience renders a shared "Playing on Lodalite" block from `mode`.

Content requirements:
- Plain, friendly, second-person voice; concise and scannable.
- Describe the **actual Lodalite implementation**, not generic textbook rules.
  Inspect `lodalite-net` read-only before writing:
  `shared/protocol.js`, `js/views/lobby.js`, `js/views/table.js`,
  `js/games/<id>.js`, `js/renderers/<id>.js` (or `js/table-render.js` for the
  original games), and `tests/games/<id>.test.js` / `tests/ai/<id>.test.js`.
- Mention hidden-information/private-screen behavior where relevant, but never
  reveal secret/private state.
- Aliases should cover common alternate names/keywords (e.g. connect four,
  othello, chinese chess, yahtzee, scrabble, tic tac toe, boggle, etc.).
- All strings must be pure text (no HTML), no `NaN`/`undefined`, no markdown.
- Each test must validate: exact assigned ID set, required fields, types,
  allowed family/mode, non-empty lengths, char limits, no HTML tags, aliases
  non-empty for non-obvious names, and mode matches the map above.

`experiences/lodalite-guides/index.js` imports the four group files and `lodalite.js`
uses it. Placeholder group files exist at sprint start and are replaced by the
content agents.

## Lodalite experience behavior (`experiences/lodalite.js`)

`createExperience(ctx, siteConfig)` returns a controller matching existing
INDEX conventions (`id`, `defaultAvatar`, `homeLabel`, `open`, `render`,
`onAction`, `onSubmit`, `mount`, optional `onHide`/`onWake`).

Required behavior:
- Site config `sites/lodalite.net.json`:
  `{ id: "lodalite", host: "lodalite.net", defaultAvatar: "games", module: "experiences/lodalite.js?v=1" }`
  (use an existing avatar category available in `idx.js`; `games` if present).
- Views/panels:
  - `welcome` / home hub: **Welcome to Lodalite** one-time new-user intro
    explaining 38 games, modes (2-seat vs AI/friend, Euchre configurable table,
    local 4-seat AI games, solo puzzles), Quick Play, Create Table/invite/share
    links/QR, spectators, AI difficulty. Actions to explore.
  - Mode pages (`ai`, `friends`, `solo`, `spectate`): concise explanations.
  - Library (`library`): family chips / list of families, then game choices.
  - Game guide (`game:<id>` plus `game:<id>:rules|controls|advice` or equivalent
    robust panel scheme) showing summary, shared mode-specific playing block,
    Rules, Controls, Advice tabs/buttons, and Open game action when not already
    in that game's lobby/table.
  - Ask form (`data-experience-form` with `input.experience-input`): match
    game names/aliases and intents (rules, how to play, controls, tips, advice,
    multiplayer, vs ai, spectate, what should I do). Unknown input shows
    helpful suggestions and never invents an answer. No network/LLM calls.
  - Other Projects / network exit using `ctx.openNetwork()`; Start over /
    Lodalite home action; Back actions.
- Page context:
  - Read `window.lodaliteIndex?.getContext?.()` first, fallback to parsing
    `location.pathname` / `location.search` (`game`, view based on
    `/lobby.html`, `/table.html`, else home).
  - Listen for the `lodalite:route` window event (`event.detail` has public
    context `{view, game, tableId, mode}`) and refresh context. When INDEX is
    open on a game guide and route changes, update to the new game guide or
    home hub appropriately. `mount` should also attach listeners with cleanup
    if `onHide`/unmount pattern is available; no errors if window/bridge absent.
  - Never inspect game state/hands/secrets. Context is only view/game/mode.
- Welcome auto-open:
  - On `home` view only, first visit (localStorage key e.g.
    `idx-lodalite-welcome-v1`), not embedded, not when `ctx.isDismissed()` or
    already seen; show the welcome script once after a short delay (mirror
    `lodolite-index.js` pattern), cancel on user interaction, mark seen when
    shown. Do not auto-open on lobby/table pages. Do not pop over an active game.
- Styling uses existing INDEX experience classes/helpers (`prompt`,
  `experience-copy`, `chips`, `chip experience-action`, `experience-input`,
  `data-experience-form`, etc.). No new global styles unless added safely and
  scoped; do not edit `idx.js` CSS except if truly required (coordinate via PM).
- Actions use `data-experience-action`; buttons must work in bubble click
  delegation. Return `null` for unknown panels. Include avatar/accessory keys
  valid for INDEX (`games` or existing `web-apps`).
- Tests: config test, welcome/one-time behavior, every guide renders rules /
  controls / advice, library family navigation, ask parsing/aliases/unknown
  fallback, action handling, context from URL and from `lodalite:route`,
  network action, unknown panel resilience, hidden-info safety (rendered HTML
  contains no secret data), no errors when bridge/window APIs missing.

## `lodalite-net` integration contract

- Include INDEX script on all three shells (`index.html`, `lobby.html`,
  `table.html`), deferred, with local-preview host override:
  `<script src="https://idx.getops.net/idx.js?v=20261224-lodalite" defer data-idx-site="lodalite.net"></script>`
  (use a fresh cache-busting query; `data-idx-site` makes localhost previews
  resolve the Lodalite experience).
- Expose public route context without secrets:
  - `window.lodaliteIndex = { getContext() }` returning
    `{ view: 'home'|'lobby'|'table', game: string|null, tableId: string|null, mode: string|null }`.
  - Dispatch `window` CustomEvent `lodalite:route` with `detail` = that object
    on initial route resolution and every navigation/popstate (or whenever the
    active route changes, including lobby/table updates if relevant).
  - Keep this in `js/router.js` and/or a tiny new `js/index-bridge.js` loaded by
    `js/app.js`; do not expose game state or table state in the public context.
- Ensure the script is non-blocking and Lodalite works identically if
  `idx.getops.net` is blocked/offline.
- Run existing e2e shell tests and a browser smoke verifying `window.lodaliteIndex`,
  the `lodalite:route` event on home → game tile → lobby → table, and INDEX
  loading on the page if the external script is reachable.

## Verification / deploy (PM handles final integration)

- `idx-getops-net`: `node --test scripts/*.test.mjs`, `node --check` on all new
  JS, JSON parse of all `sites/*.json`, `cargo test --workspace` (existing).
- `lodalite-net`: existing unit/e2e smoke + script blocking fallback check.
- PM will deploy `idx-getops-net` first (so `sites/lodalite.net.json` and
  `experiences/lodalite.js` are live on `idx.getops.net`), then update/deploy
  `lodalite-net`, then production-smoke INDEX on `https://lodalite.net`.


## Expansion to 50 games (Sprint 4)

Added guide ids: `hex`, `onitama`, `abalone`, `blokus`, `tsuro`, `love-letter`, `skull`, `farkle`, `freecell`, `2048`, `kenken`, `spelling-bee`.
