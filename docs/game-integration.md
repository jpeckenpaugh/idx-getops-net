# HTML5 Game + INDEX Integration Notes

Working notes for agents integrating INDEX into the next web game. This is a
snapshot of the current SeekDepth integration, not a frozen specification.

## Goal

INDEX should feel like part of the app, not a generic network chatbot dropped on
top of it. The core avatar/chat shell stays shared; game-specific behavior lives
in a page experience module.

## Two layers

### 1. INDEX core

Lives in `idx.js` in `idx-getops-net`.

Responsible for:

- avatar SVG, eyes, eyes-only state, accessories, shape/color
- chat bubble, views, transitions, Back/Start over
- glossary/tooltips and the generic network experience
- selecting an experience module by page context
- shared helpers such as game notes, eye reactions, and controller/mouth state

### 2. Game experience module

A small controller created for a matching page. It provides:

- an intro/home view
- action buttons and action handling
- app-event reactions
- optional eyes-only entry behavior
- optional event/haptic behavior
- a way back to the full network index

Current registry and SeekDepth module live in `idx.js`. The registry is intended
to grow; prefer adding a module over adding more host-specific `if` branches to
the core conversation flow.

## Module shape (current pattern)

```js
{
  id: "seekdepth-game",
  eyesOnly: true,
  defaultAvatar: "game",
  match({ host, path }) { ... },
  create(ctx) {
    return {
      id,
      eyesOnly,
      homeLabel,
      homeView,
      open(),
      onWake(),
      render(panel),
      onAction(actionId),
      onEvent(detail),
      mount(),
    };
  },
}
```

`ctx` currently exposes core helpers such as:

- `navigate(view, options)`
- `showGameNote(text, actionLabel, action, timeoutMs)`
- `hideGameNote()`
- `blink()` / `wink()`
- `hideAssistant()`
- `openNetwork()`
- `setDriving(active)`
- `controllerMove(direction)`
- `controllerPress()`

Treat these as internal integration tools; adjust the core interface when a new
game needs a better generic primitive.

## Game-side contract

The game should work perfectly with no INDEX script and no event listeners.

### Events

The game emits optional versioned events on `window`:

```js
window.dispatchEvent(new CustomEvent("seekdepth:event", {
  detail: { v: 1, type, at, data },
}));
```

Current SeekDepth types:

- `session.start`
- `turn.start`
- `move.complete`
- `multiplier.trigger`
- `board.crumble`
- `game.over`
- `autoplay.start`
- `autoplay.stop`
- `autoplay.input`

Emit at semantic boundaries, not every frame or render tick. Wrap emission so an
observer failure can never break gameplay.

### Actions and control

SeekDepth exposes:

```js
window.seekdepth.actions.openRules();
window.seekdepth.actions.startQuickGame();
window.seekdepth.actions.startTutorial();
window.seekdepth.actions.takeWheel(60);
window.seekdepth.actions.getScreen();

window.seekdepth.control.startAutoplay(60);
window.seekdepth.control.stopAutoplay("user");
window.seekdepth.control.isAutoplaying();
```

Prefer a public game API over synthetic DOM clicks. A future game should expose
its own equivalent stable surface.

## SeekDepth behavior that is worth reusing

### Entry

- Static first-paint silhouette exists in generated HTML.
- On SeekDepth, initial state is eyes-only.
- Hover/tap reveals the body and opens the game intro, not the network topic menu.

### Intro

The module shows a game-specific intro with actions such as:

- Explain the Rules
- Tell Me About the Code
- Take the Wheel
- Other Projects

### Network return path

"Other Projects" opens the normal network topic index. The topic menu shows a
Game intro return button while a game experience is active. This keeps the full
network reachable without trapping the user inside the game module.

### Commentary

- Move quips use shuffled ten-line buckets, with no immediate repeats.
- Idle prompts appear after ten seconds on a human turn.
- Game-over messages vary by result and score margin.
- Notes are lightweight; do not force the full chat open for every event.

### Autoplay

- Opt-in only.
- Starts a round if needed, waits for the human turn and animations, then plays.
- Stops on user input, timeout, screen change, or game over.
- Shows a Take back action.
- Controller gestures come from `autoplay.input` events.
- Controller and mouth animations appear only while driving.

### Haptics

Tie haptics to semantic game events, not chat lines:

- light tap for moves
- stronger pulse for multipliers/large clears
- double pulse for crumble
- closing pattern for game over

Guard with capability and user-activation checks; no-op silently.

## Integration checklist for the next game

1. Pick a host/path matcher and add an experience definition.
2. Expose a minimal game action/control API.
3. Emit optional semantic events; verify the game works with no listeners.
4. Create the module intro and game-specific panels.
5. Add an Other Projects / network path.
6. Decide entry state: normal, eyes-only, or something app-specific.
7. Decide whether autoplay or guided play makes sense.
8. Add event-driven reactions and notes only where they add value.
9. Add haptics if the game is touch-friendly.
10. Test both contexts:
    - INDEX absent / no event listeners
    - INDEX present: entry, actions, gameplay, autoplay, return path

## Pitfalls

- Do not make the game depend on INDEX being loaded.
- Do not use DOM clicks as the integration API.
- Respect async turn/removal animations; autoplay must wait for stable state.
- Avoid nonstop chat narration; use small notes and reserve the bubble for intent.
- Do not lose the network path when a property-specific module is active.
- Keep repeated lines in shuffle buckets rather than random one-liners.
- Haptics may be blocked until the user interacts with the page.
- Respect reduced motion; controller/mouth/decorative motion should degrade cleanly.
- Keep module selection extensible by host/path rather than hard-coding one site
  into the generic conversation flow.

## Current reference files

- `idx-getops-net/idx.js` — core, experience registry, SeekDepth module
- `seekdepth-game/web/index.html` — game page, INDEX script, static eyes placeholder
- `seekdepth-game/web/src/game/events.ts` — optional event emitter
- `seekdepth-game/web/src/game/session.ts` — game events emitted from session boundaries
- `seekdepth-game/web/src/main.ts` — public game actions/autoplay controller/input events
- `seekdepth-game/cloudflare/worker.js` — edge bridge for seek-depth.net

## Status

This describes the SeekDepth integration as of `idx.js?v=34`. Future modules may
need new core helpers or a richer module contract; prefer generalizing the
framework over copying SeekDepth-specific code.
