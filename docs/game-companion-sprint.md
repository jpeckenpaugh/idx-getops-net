# Game Companion Sprint — December 2026

Status of the 12-game INDEX companion rollout.

## What shipped

A shared game-companion layer in `idx.js` now provides:

- a game-specific home panel
- **Play / Watch demo** start
- **Stop / hand back control**
- stop on real user input
- game event handling for win/lose/turn/score
- shared haptics: turn win, game win, game lose, big score
- **Other games** exit to the network catalog

The game repos expose a small control API and emit `<game>:event` messages.
INDEX does not render the games or replace their normal UI.

Central implementation:

- `idx-getops-net` commit: `ff8ffb8` — Point modern Lokarta integration at lok-v2
- Current central script: `https://idx.getops.net/idx.js?v=58`
- Most game pages load `idx.js?v=53`; modern Lokarta uses `v54`; Gemini Chess uses `v58`.

## Status

| # | Game | Status | Live URL | Game commit | Notes |
|---|---|---|---|---|---|
| 1 | Lumentera | Deployed | https://lum.livive.net/ | `147f67c` | Scripted platforming demo; not a guaranteed stage finisher |
| 2 | Age of Mycology | Deployed | https://aom.livive.net/ | `d3e2a64` | Uses the game's built-in AutoGuide; no win/lose events, so no outcome haptics |
| 3 | Lokarta (Classic) | Deployed | https://lok.livive.net/ | `9bf236f` | Scripted terminal key loop; Pyodide boot can take a moment |
| 4 | Game Pending | Deployed | https://gp.livive.net/ | `77b725b` | Simple arena bot; Pages media 403 fixed in `786f4bc`; module cache-busting added |
| 5 | Gem Miner | Deployed | https://gm.livive.net/ | `fcc4c3d` | Scripted geode survey; can lose; events at roughly 4 Hz |
| 6 | Lokarta (modern) | Partial | https://lok-v2.livive.net/ | `9f65f0a` | Working integration is at `lok-v2`; catalog and `lk.livive.net` still point at the older v4 build without the control API |
| 7 | LunarLander | Deployed | https://lunar.livive.net/ | `dd8dcce` | Runs the existing PPO policy demo; simulator may take a while to become ready |
| 8 | Play Park | Deployed | https://pp.livive.net/ | `22d0d8f` | Guided social/minigame tour; needs at least one neighbour |
| 9 | Princess Play Time | Deployed | https://pri.livive.net/ | `80f3423` | Guided story/customization tour |
| 10 | Rooftop Rush | Deployed | https://rj.livive.net/ | `0932e84` | Simple lane/jump/crouch runner bot |
| 11 | Vacuum Town | Deployed | https://vt.livive.net/ | `1aad896` | Simple movement/eating bot |
| 12 | What Would You Do? | Deployed | https://wwyd.livive.net/ | `0e06ffb` | Guided day-plan tour |

## Embeddable games (network embeds)

The network embed registry is implemented in central `idx.js`; these games
support **Open live demo** from a project detail bubble. The shared overlay and
guest panel were smoke-tested across the generic companion, Cupcake,
LunarLander, AOM, Gem Miner, Vacuum Town, Gemini Chess, and SeekDepth.

- SeekDepth
- 2048 Cupcakes
- Gemini Chess
- LunarLander
- Age of Mycology
- Princess Play Time
- What Would You Do?
- Play Park
- Vacuum Town
- Rooftop Rush
- Game Pending
- Lumentera
- Gem Miner

Lokarta modern and Lokarta classic are deferred until their canonical hosts are
settled. See `docs/network-game-embeds.md` for the registry and contract.

## Game-side API shape

Most games expose:

```js
window.<game> = {
  version: 1,
  control: {
    getState(),
    startDemo(),  // or startTour()
    stopDemo(),   // or stopTour()
    restart?()
  }
};
```

Events:

```js
window.dispatchEvent(
  new CustomEvent("<game>:event", {
    detail: { v: 1, type, label, score, won, result, ... }
  })
);
```

Tour games use `type: "turn"` with `label: "tour-complete"` or
`"tour-blocked"` to mark completion. Arcade games use `win`, `lose`,
`gameover`, and `score`.

## Verification

All game repos passed their own test suites and headless browser smoke checks
during the sprint. Highlights:

- LunarLander: 36 tests, PPO demo smoke
- Age of Mycology: 7 pytest checks, Pygbag bridge smoke
- Lokarta Classic: 8 node checks + Python wrapper smoke
- Game Pending: 9-step headless smoke including INDEX start/stop
- Gem Miner: 490 checks, web export smoke
- Lokarta modern: 51 checks, scripted delve smoke
- Play Park: 735 checks, neighbour/minigame smoke
- Princess: 805 checks, story tour smoke
- WWYD: 7 checks, day tour smoke
- Vacuum Town: 12 checks
- Rooftop Rush: 3 Python + 4 Node checks

## Known limitations

- **Lokarta modern:** the live catalog link `lk.livive.net` is an older build
  without the API. The integrated browser edition is `lok-v2.livive.net`.
  Either update the catalog link or instrument v4.
- **AOM:** no win/lose events are exposed, so only AutoGuide/score narration is
  available; no game-win/lose haptics.
- **Scripted demos:** Lumentera, Gem Miner, Lokarta modern, and the terminal
  classic are honest scripted loops, not strategic solvers. They may lose.
- **Play Park:** a fresh zero-neighbour park cannot run the social portion; the
  tour emits `tour-blocked`.
- **Haptics:** `navigator.vibrate` is a no-op on unsupported browsers, including
  iOS Safari, and requires user activation where supported.

## Testing checklist

For each game:

1. Open the live URL (hard refresh if needed).
2. Wait for the INDEX note or click the avatar.
3. Choose **Play / Watch / Start tour**.
4. Confirm the demo starts and the game remains visible.
5. Press a key or click to take over; confirm the demo stops.
6. On mobile, check haptics on games that emit win/lose/turn events.

Use `?v=53` or a unique query if the page is serving a cached HTML shell.


## Bonus integration — Gemini Chess

- Live: https://gemini-chess.livibe.studio/
- Repo: `/Users/jarad/git/gemini-chess`
- Game commit: `cf559b0` (INDEX API, takeover demo, bundled dialogue manifest)
- Pages: GitHub Actions build of the Vite `dist/`

API:

```js
window.wizardChess.control = {
  getState(),
  startDemo(), // Take the wheel: INDEX plays both sides
  stopDemo(),
  restart()
};
```

Index behavior:

- **Take the wheel** plays valid moves for both colors using the game's existing
  smart-move heuristic.
- Any real user input stops the demo and returns control.
- Win/lose events drive the shared haptics.
- The home panel includes **How this was made** with the AI Studio remix and
  TTS evidence: AI Studio README, `metadata.json` ("Remix Wizard Chess 3D"),
  32 dialogue lines, British/American voices, Gemini 3.8 Flash TTS, Kokoro,
  RASP WASM, and the `test_bow_*` pronunciation experiments.

Caveat: the static Pages build does not provide the Express API, so
multiplayer rooms, screenshot upload, and server-side dialogue baking are not
available on the public site. Pre-baked voice playback is bundled and works.
