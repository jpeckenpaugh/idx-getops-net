# Lodalite INDEX QA report

Date: 2026-12-24
Auditor: independent QA/content-audit subagent
Repos inspected read-only (except this report and `scripts/lodalite-content-audit.test.mjs`):
- `/Users/jarad/git/idx-getops-net`
- `/Users/jarad/git/lodalite-net`

## Verdict

**PASS on coverage, schema, integration, hidden-state safety, and runtime behavior.**
**PASS WITH MINOR COPY FIXES on content fact-checking** — no blocking rule or control errors,
but several guide/experience wording inaccuracies were found against the actual Lodalite
implementations. See defects below.

## Checks performed

| Area | Result | Notes |
| --- | --- | --- |
| Exact 38 game IDs vs `lodalite-net/shared/protocol.js` | PASS | Sets match exactly; 0 missing, 0 extra, 0 duplicates. |
| Guide schema / families / required modes / counts / limits | PASS | All 38 entries valid; `gem-miner.alsoSolo` set; no HTML, markdown, `NaN`/`undefined`. |
| Alias coverage and collisions | PASS | No cross-game alias/id/name collisions after normalization; all aliases non-empty. |
| Hidden-info / secret safety | PASS | Guides contain no state/API/secret tokens; INDEX context strips all non-public fields; no private game/table state read by the experience. |
| Site config and `idx.js` `NETWORK_HOSTS` | PASS | `sites/lodalite.net.json` matches contract; `lodalite.net` added once to `NETWORK_HOSTS`. |
| `lodalite-net` shells + bridge | PASS | All three shells load deferred `idx.js?v=20261224-lodalite` with `data-idx-site="lodalite.net"`; router updates public context on start, navigate and popstate. |
| Browser simulation of INDEX experience | PASS | 24/24 checks passed, 0 console errors, 0 page errors, 0 failed requests. Details below. |
| `idx-getops-net`: `node --test scripts/*.test.mjs` | PASS | 91/91 tests pass (includes new 9-test content audit). |
| `lodalite-net`: `node --test tests/index-bridge.test.js` | PASS | 2/2 tests pass. |
| `lodalite-net`: `node --test tests/games/*.test.js` | PASS | 619/619 tests pass. |
| `lodalite-net`: `node --test tests/ai/*.test.js` | PASS | 314/314 tests pass. |
| `node --check` on changed/new JS files | PASS | All syntax checks pass. |
| Fact-check of all 38 guides vs engines/renderers/views | PASS WITH MINOR DEFECTS | Concrete copy defects listed below. |

## Concrete defects

All are copy/content issues; no broken behavior was found in the experience or bridge.
Suggested fixes are exact replacement wording (product files were not edited by QA).

| # | Severity | File / id | Issue | Suggested fix |
| --- | --- | --- | --- | --- |
| 1 | Medium | `experiences/lodalite-guides/cards.js`, `euchre.rules[5]` (line 44) | Says “the maker's team needs 3 of 5 tricks; 4 tricks score 1, a march of 5 scores 2…”, omitting that taking exactly 3 tricks also scores 1. Engine `scoreHand` gives 1 point for 3 or 4 maker tricks. | Replace with: “You must follow the led suit if you can. The maker's team needs 3 of 5 tricks; taking 3 or 4 tricks scores 1, a march of 5 scores 2, and a euchre gives defenders 2.” |
| 2 | Medium | `experiences/lodalite.js`, `MODE_PAGES.ai.paragraphs[0]` (line 74) | Claims “Every game has named AI opponents in Easy, Regular, and Pro difficulty.” False: `shared/opponents.js` has `[]` for all solo games (Solitaire, Mastermind, Mahjong Solitaire, Peg Solitaire, Sudoku). The same page later says solo games have no AI seats. | Replace first sentence with: “Every two-seat, Euchre, and local four-seat game has named AI opponents in Easy, Regular, and Pro difficulty.” |
| 3 | Medium-Low | `experiences/lodalite.js`, `MODE_PAGES.solo.paragraphs[0]` (line 90), `MODE_PLAYING.solo.items[0]` (line 62), and `guidePanel` extra note (line 554) | Says solo games start as “private local tables, so they are not listed in the public lobby”. In `lodalite-net`, solo tables are real `START_SOLO_TABLE` tables with `singlePlayer: true`; `LobbyDO.computeView` includes them and the lobby renders them (not joinable/inviteable, but visible and watchable). | Replace with wording such as: “Solo games start from the lobby's Play or Deal button as one-seat tables; they are not joinable or inviteable, but spectators can watch them from the lobby.” Change “private local round” in the Gem Miner note to “one-seat round”. |
| 4 | Low | `experiences/lodalite.js`, `MODE_PLAYING.solo.items[3]` (line 65) and `MODE_PLAYING['local-four'].items[3]` (line 56) | Says solo results use “Play again” and local-four results offer “Play again or New game”. Actual labels: Gem Miner solo = “Play again”; Solitaire = “New deal”; Mastermind/Mahjong/Peg/Sudoku = “New game”; local-four games = “New game”. | Solo line: “After the results screen, use Play again (Gem Miner), New deal (Solitaire), or New game (other solo puzzles) to start fresh.” Local-four line: “After the results screen, New game restarts the local table.” |
| 5 | Low | `experiences/lodalite-guides/cards.js`, `hearts.controls[3]` (line 83) | Refers to “the last-hand recap and hand log”. Hearts has only the last-trick banner and last-hand banner; there is no hand log/history UI. | Replace with: “Check the last-trick and last-hand banners to see who took points or shot the moon.” |
| 6 | Low | `experiences/lodalite-guides/strategy.js`, `set.controls[1]` (line 157) | Says “Use Play set when a legal set is selected…”. In normal play the renderer auto-submits as soon as the third card forms a legal set, so the “Play set” button never appears via clicks. | Replace with: “A legal third card submits the set automatically; Clear deselects all selected cards.” |
| 7 | Low | `experiences/lodalite-guides/cards.js`, `gin-rummy.controls[2]` (line 112) | Says melded groups are marked when you can knock. Renderer only marks melds when `hand.length <= 10` (draw step); during the discard/knock step the hand has 11 cards and melds are not marked. | Either change copy to “At the draw step, melded groups are marked; in the discard step, knockable discards are highlighted.” or (product fix) remove the `&& hand.length <= 10` condition in `js/renderers/gin-rummy.js` so melds are marked during knock decisions too. |
| 8 | Low | `experiences/lodalite-guides/cards.js`, `cribbage.controls[4]` (line 207) | Says opponent hands stay hidden “until their show”. Renderer sets `showStarted = phase === 'show' || showResults.length > 0` and reveals both hands at the start of the show phase, before either seat's show step. | Replace ending with: “…opponent hands stay hidden until the show phase begins.” |
| 9 | Very low | `experiences/lodalite-guides/word-solo.js`, `word-hunt.controls[1]` (line 72) | Says the Found words list shows “who found it”. Renderer shows word + points, with the finder indicated only by color class (`wh-seat-0/1`), not by name/text. | Change to “The found words list shows each word and its points, color-coded by who found it; the two scores sit beside the board.” (or add the finder name to the list/aria-label). |
| 10 | Very low | `experiences/lodalite-guides/classic.js`, `gomoku.rules[4]` (line 263); `experiences/lodalite-guides/strategy.js`, `chinese-checkers.controls[3]` (line 213) | Both say the HUD shows a move count. Renderers only render `move-count` in the finished state; during play the count is not shown. | Either say “shows the final move count when the game ends”, or render the count throughout play in `js/renderers/gomoku.js` and `js/renderers/chinese-checkers.js`. |
| 11 | Very low | `experiences/lodalite-guides/cards.js`, `euchre.rules[4]` (line 43) | States “If everyone passes, Stick the dealer forces the dealer to name trump” as unconditional, but `stickDealer` is a configurable option (can be turned off in Configure Table; then all-pass passes out). | Phrase as: “If everyone passes and Stick the dealer is enabled, the dealer must name trump; otherwise the hand passes out.” |

### Confirmed accurate highlights (not defects)

Spot-checks matching implementations included: all required mode/family mappings; Solitaire draw/redeal
options and setup UI; Hearts pass rotation/moon/scoring/tiebreak; Spades bidding/bags/target tiebreak;
Euchre table config options and bowers/loner defaults; Cribbage cut/pegging/show/flush/nobs/121;
Dominoes draw/pass/blocked/100; Yacht categories/bonus (verified 63→35 bonus and scoring table);
Battleship fleet/shot/no-bonus-shot/17 cells; Liars Dice non-wild ones/bid order/challenge; Word Hunt
dictionary/scoring/24-move cap; Mastermind colors/10 guesses/duplicate feedback/hidden secret;
Mahjong 144-tile turtle/free rule/solvable generation; Peg Solitaire 33-hole cross/center start;
Sudoku clue targets 42/32/27 and peer conflict rules; Word Duel 98 tiles/no blanks/center start/premiums/
50 bingo/end conditions; Coup 15 cards/action costs/blocks/challenges/mandatory Coup at 10;
Checkers mandatory captures/chain jumps/crowning/no draw; Chess promotion/castling/en passant/draw rules;
Gem Miner 8x8/10 mines/safe first reveal/flood/flag mode/right-click/restart; Xiangqi flying general/
stalemate loss; Nine Men's Morris mills/flying/removal preference/100-action draw; Dots and Boxes
40 edges/extra turn; Gomoku 15x15 freestyle overline; Backgammon bar/bearing off/no cube; Go 9x9/5.5 komi/
superko; Pentago place+rotate/both-five precedence; Quoridor walls/jumps/path preservation; Quarto
attributes/turn flow; Set 12-card start/auto-add threes; Mancala sowing/skip opponent store/captures/sweep;
Chinese Checkers 121 holes/chain jumps; Hive 11 tiles/queen deadline/movement/queen surround/200-ply cap;
Ludo safe squares/exact home/three-6 forfeit/6000-move cap.

## Browser simulation (headless Chromium via Playwright)

Setup:
- Temporary Node static server in `/tmp/lodalite-qa` served `idx-getops-net` files plus a temporary QA HTML page (outside both repos).
- Page defined a mock `window.lodaliteIndex.getContext()` and `lodalite:route` dispatcher before loading
  local `/idx.js?v=20261224-lodalite` with `data-idx-site="lodalite.net"`.
- Playwright Chromium headless, fresh context/storage, 1200×900 viewport.

Observed results (24/24 pass):
- `#idx-agent` mounted; avatar mascot loaded with `data-topic="games"`.
- Welcome auto-opened on fresh home visit; contained 38-game overview, Quick Play/Create Table/QR/spectators copy, and `form[data-experience-form]` ask input.
- Welcome marked `idx-lodalite-welcome-v1=1` in localStorage.
- Library opened with all five family chips; Classic family listed its games; all 38 game actions were present in the library.
- Checkers guide rendered name, summary, shared “Playing on Lodalite — two-seat” block, Rules, Controls, Advice, all four guide tabs, and Open game action.
- Controls tab rendered correctly.
- Ask form resolved `chess controls` to Chess · Controls; alias query `yahtzee tips` resolved to Yacht · Advice; unknown `quantum foosball` showed the “couldn't match” fallback and suggestions.
- AI page explained Easy/Regular/Pro; Friends page explained tables/invites/QR; Solo page listed solo games and Gem Miner solo.
- `lodalite:route` event with lobby/chess updated the open Chess guide and showed “already in Chess's lobby” with Open game hidden; route to table/sudoku switched to Sudoku table context; route back home returned to home hub.
- 0 browser console errors, 0 uncaught page errors, 0 failed requests.

## Requires PM / owner action

1. Content/core owners should apply the copy corrections in defects #1–#11 (no product logic changes are required unless the owner prefers fixing the renderer side for #7 or #10).
2. PM decision on solo table visibility wording (#3): either align INDEX copy with current lobby behavior (single-seat tables are visible/watchable but not joinable) or change `lodalite-net` lobby filtering if true privacy from the lobby listing is intended. QA did not edit `lodalite-net`.
3. No commit/push or deploy performed. PM still owns deploy order (`idx-getops-net` first, then `lodalite-net`) and production smoke on `https://lodalite.net`.

## New audit test

`scripts/lodalite-content-audit.test.mjs` added. It deterministically checks:
- exact contract ID coverage (38), schema fields, allowed families/modes and required mode map;
- limits/plain-text rules and duplicate list items;
- normalized alias/key collision across all games;
- hidden-state/API/secret tokens in guide copy;
- optional sibling checks (skipped gracefully if `../lodalite-net` is absent): protocol ID/name/seat-mode alignment, INDEX script tags in all three shells, public-only bridge context, router wiring to `updateRouteContext`.

Run result: `node --test scripts/lodalite-content-audit.test.mjs` → 9/9 passed.

## Resolution re-verification (final)

Re-checked all 11 copy defects in the current working tree. **All 11 are fixed and verified. No remaining defects.**

| # | Status | Verified fix in current tree |
| --- | --- | --- |
| 1 | Fixed / verified | `euchre.rules[5]` now says “taking 3 or 4 tricks scores 1, a march of 5 scores 2…”. |
| 2 | Fixed / verified | AI mode page now says “Every two-seat, Euchre, and local four-seat game has named AI opponents…”. |
| 3 | Fixed / verified | Solo pages/notes now describe one-seat tables that cannot be joined or invited to, while spectators can watch from the lobby or share link. |
| 4 | Fixed / verified | Results copy now lists New game for local-four, and Play again (Gem Miner) / New deal (Solitaire) / New game (other solo games). |
| 5 | Fixed / verified | Hearts controls now reference the last-trick banner and last-hand recap; no non-existent hand log. |
| 6 | Fixed / verified | Set controls now explain automatic third-card submission and Clear deselection. |
| 7 | Fixed / verified | Gin Rummy controls now accurately say knockable discards highlight in the discard step and melds are marked only when the hand has 10 cards. |
| 8 | Fixed / verified | Cribbage controls now say opponent hands stay hidden until the show phase begins. |
| 9 | Fixed / verified | Word Hunt controls now say found words/points are color-coded by which player found them. |
| 10 | Fixed / verified | Gomoku and Chinese Checkers copy now says the move count is shown when the game ends. |
| 11 | Fixed / verified | Euchre copy now says Stick the dealer applies when enabled; otherwise the hand passes out. |

### Final test and simulation counts (after fixes)

- `idx-getops-net`: `node --test scripts/lodalite-content-audit.test.mjs` → **9/9 pass**.
- `idx-getops-net`: `node --test scripts/*.test.mjs` → **91/91 pass**.
- `idx-getops-net`: `node --check` on experience/guides/audit test → **pass**.
- `lodalite-net`: `node --test tests/index-bridge.test.js` → **2/2 pass**.
- `lodalite-net`: `node --test tests/games/*.test.js` → **619/619 pass**.
- Browser simulation (headless Chromium, temp harness outside repos): **24/24 pass**, **0 console errors**, **0 page errors**, **0 failed requests**; solo-page assertion updated to the corrected one-seat/lobby wording and passed.

**Final status: PASS — all 11 copy defects resolved and verified; no remaining defects.**
