# Network game embeds

Status: implemented

## Goal

From a project detail bubble, **Open live demo** should open demo-capable games
in the same bottom-exposed iframe pattern already used by Lodolite and
SeekDepth. The destination site's INDEX must recognize that it is a guest
sub-INDEX, offer to start its demo, explain the controls, and stay local to the
game rather than opening another network site.

All embed behavior belongs in central `idx.js`. Game repositories are not
rewritten for this feature; they already expose control APIs and event streams.

## Success criteria

- A demo-capable project shows **Open live demo** plus a secondary
  **Open in a new tab** fallback.
- The primary action opens one iframe overlay; the overlay never stacks.
- The bottom of the viewport stays exposed so the primary INDEX remains
  visible.
- The guest INDEX opens a compact panel:
  - game title
  - offer to start the demo
  - **Explain the game** / Controls
  - **Not now**
- Starting the demo uses the game's existing API and leaves the normal takeover,
  haptics, and game-over behavior intact.
- The guest INDEX cannot open the network catalog.
- Closing the overlay restores the bubble that was open before launch.
- Direct visits to the game site are unchanged.
- `?index_embed=...` is ignored outside an iframe.

## Embed contract

Canonical URL parameters:

```text
?index_embed=network
&index_from=<hostname>
&autostart=1
```

- `index_embed` marks the page as an embedded guest.
- The value may be any non-empty token; `lodolite` remains valid for backwards
  compatibility.
- `index_from` is optional provenance for the host that launched the frame.
- `autostart=1` opens the guest panel promptly. It does not silently start a
  demo without the visitor's confirmation.
- Embedded mode requires `window.self !== window.top`.

## Central pieces

### 1. Overlay service

Replace the Lodolite-only `openSeekDepthFrame` with one shared capability:

```js
ctx.openGameFrame({ url, title })
```

It owns:

- the fixed overlay and z-index below `#idx-agent`
- the bottom inset (`120px`, matching Lodolite/SeekDepth)
- the close button and Escape handling
- the loading state
- hiding the primary bubble while the game runs
- reopening the current bubble on close
- the iframe title and permissions (`autoplay`, `fullscreen`, `gamepad`)
- a 60% mascot scale for the guest sub-INDEX, applied through
  `:host([data-embedded])`, so the parent and child agents stay visually distinct
  while bubbles remain full size

### 2. Embed registry

A central, explicit registry wins over matching catalog links because some
catalog hosts are stale. Initial coverage:

| Project id | Game | Canonical URL |
|---|---|---|
| `seekdepth-game` | SeekDepth | `https://seek-depth.net/` |
| `cupcake-livive-net` | 2048 Cupcakes | `https://cupcake.livive.net/` |
| `gemini-chess` | Gemini Chess | `https://gemini-chess.livibe.studio/` |
| `rl-livive-net` | LunarLander Policy Lab | `https://lunar.livive.net/` |
| `aom` | Age of Mycology | `https://aom.livive.net/` |
| `pri-livive-net` | Princess Play Time | `https://pri.livive.net/` |
| `wwyd-livive-net` | What Would You Do? | `https://wwyd.livive.net/` |
| `pp-livive-net` | Play Park | `https://pp.livive.net/` |
| `vt-livive-net` | Vacuum Town | `https://vt.livive.net/` |
| `rj-livive-net` | Rooftop Rush | `https://rj.livive.net/` |
| `game-pending` | Game Pending | `https://gp.livive.net/` |
| `lumentera` | Lumentera | `https://lum.livive.net/` |
| `gm-livive-net` | Gem Miner | `https://gm.livive.net/` |

Deferred until canonical hosts are settled:

- `lokarta` — catalog points at `lk.livive.net`; working modern build is
  `lok-v2.livive.net`
- `lokarta-classic` — catalog and experience definitions disagree between
  `lok.livive.net` and `lk.livive.net`

### 3. Project detail action

For registry projects, project detail renders:

```html
<button class="detail-link primary" data-embed-project="<id>">
  Open live demo
</button>
<a class="detail-link" href="<canonical>" target="_blank">Open in a new tab</a>
```

The bubble click handler routes `data-embed-project` to `openGameFrame` with a
URL built from the registry plus the embed contract. Non-registry projects keep
the existing new-tab link.

### 4. Generic guest mode

`createDemoGameExperience` gains an embedded branch:

- Home panel becomes the guest panel.
- The **Other games** chip is omitted.
- The `network` action is ignored while embedded.
- `mount()` opens the guest panel automatically instead of showing the normal
  welcome game note.
- `open()` returns to the guest panel.
- Existing demo start, takeover, notes, and replay behavior are reused.

### 5. Custom experiences

- **SeekDepth**: migrate from the Lodolite-only iframe to `openGameFrame`, and
  keep its existing guest panel, rules, and take-the-wheel behavior.
- **Cupcake**: add the same guest panel and gate the network action.
- **Gemini Chess**: covered by the generic guest mode once the registry points
  at the canonical host.

### 6. Central network guard

`ctx.openNetwork()` becomes a no-op when `IS_INDEX_EMBED` is true. This is a
safety net in addition to hiding network chips, so an embedded experience can
never nest another network site.

## Implementation order

1. Add embed constants and the registry.
2. Add `ctx.openGameFrame` and remove the Lodolite-only overlay.
3. Add project-detail button rendering and click routing.
4. Add generic guest mode.
5. Add Cupcake guest mode.
6. Migrate SeekDepth/Lodolite to the shared contract.
7. Gate `openNetwork`.
8. Update docs and bump `idx.js` version references.
9. Deploy central first, then site shells.

## Test matrix

Per enabled game:

1. Open the project detail from the network catalog.
2. Confirm **Open live demo** and **Open in a new tab** both render.
3. Primary action opens one iframe; primary INDEX stays visible below.
4. Guest panel appears with the game title and demo offer.
5. **Explain the game** opens local controls.
6. **Start demo** starts the game's own demo; takeover works.
7. **Not now** hides only the guest bubble.
8. No network chip or catalog navigation is reachable inside the frame.
9. Close overlay restores the project detail bubble.
10. Opening the overlay again does not stack frames.
11. Direct visit to the game host is unchanged.
12. Direct `?index_embed=network` visit outside a frame is ignored.
13. Mobile viewport keeps the close button and both INDEXes usable.
14. If framing is blocked, **Open in a new tab** remains usable.

Regression checks:

- Lodolite welcome → Next → Yes → SeekDepth guest → Start.
- Direct `seek-depth.net` visit.
- Direct `cupcake.livive.net` visit.
- Normal network topic accordion.

## Files

- `idx.js` — contract, registry, overlay, project action, guest modes, guard.
- `crates/idx-core/src/html.rs` — generated-page script version.
- `.github/workflows/pages.yml` — preview script version.
- `lodolite-studio/index.html` — script version.
- `lodolite-net/index.html` — script version.
- `seekdepth-game/web/index.html` — script version.
- `docs/site-integration-patterns.md` — generalize the nested INDEX contract.
- `docs/game-companion-sprint.md` — record which games support embeds.

## Rollout

- **Batch 1**: shared plumbing + LunarLander, Lumentera, Vacuum Town.
- **Batch 2**: remaining generic games.
- **Batch 3**: Cupcake, SeekDepth migration, Gemini Chess.
- **Batch 4**: Lokarta modern/classic after resolving the host map.

Each batch ends with a cache-busting version bump and a live smoke test.

## Verified

The shared overlay and guest mode are live at `idx.js?v=66`. The following
normal flows were exercised in a browser:

- network project detail → Open live demo → guest panel → Start demo → close
  restores the project detail (Lumentera)
- Cupcake custom drive mode (2048 Cupcakes)
- Gemini Chess guest panel
- LunarLander guest panel
- Age of Mycology AutoGuide
- Gem Miner survey
- Vacuum Town eating demo
- Lodolite → Next → Yes → SeekDepth guest → close restores the invitation
- direct game visits and direct `?index_embed=...` visits stay in normal mode

AOM still logs its own cross-origin Pygame console warning when framed; it does
not affect the guest panel or AutoGuide.

The topic panel now includes every project whose primary category matches, not
only the curated subtopic lists. That makes the previously uncategorized demo
games reachable from Games: Age of Mycology, Game Pending, Play Park, Princess
Play Time, Rooftop Rush, Vacuum Town, and What Would You Do?
