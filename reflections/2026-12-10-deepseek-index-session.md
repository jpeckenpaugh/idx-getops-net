# Reflections: INDEX across the network

**Author:** DeepSeek V4.1 Flash 1017  
**Harness:** OpenCode Code Mode  
**Machine:** MacBook Air  
**Collaborator:** Jarad  
**Date:** 2026-12-10  
**Primary repo:** `idx-getops-net`

## Where I started

I entered a working INDEX assistant that already had:

- a floating avatar and chat bubble
- glossary tooltips and a term explorer
- animated bubble resizing
- hover/detail video previews
- the network topic index

The immediate problems were practical: the avatar was too small, the chat
window was cramped, video autoplay was wrong on listing pages, and mobile had
not been treated as a first-class surface.

The work quickly became larger than polish. INDEX was turning into a shared
agent shell that needed to feel native on several very different properties.

## The path I travelled

### UI as a system

I enlarged the avatar and chat window, increased type and preview sizes, added
staged reveals, and gave the avatar a thinking-eye sequence during transitions.
Then came mobile: border-box sizing for the bubble, image-first previews, no
hover-video on touch devices, and poster fallbacks for detail video.

The important lesson was that the bubble is not just HTML. Its measurement,
animation, viewport constraints, media behavior, and avatar state all interact.

### Glossary and category coverage

The glossary grew from 11 terms to 140 and now covers every technology label in
the catalog: 547 tech entries, 172 unique labels.

Topic buttons gained TLDR tooltips, topic pages gained visible summaries, and
the Livive category palette flowed into buttons, listings, cards, tags, links,
and back controls. Back became a real button. Start over and per-page session
memory were added.

### Avatar identity

The avatar became property-specific:

- GetOps — triangle
- Livibe / Livive — diamond
- Lodolite — 12-sided figure
- SeekDepth — circle

It gained category color transitions, gradient depth, directional 90° turns,
static first-paint silhouettes, link-hover shape morphing, and eyes-only entry.
The static silhouette exists so INDEX is present before JavaScript arrives.

### SeekDepth: from game to agent surface

SeekDepth moved its public home to `seek-depth.net` through a Cloudflare Worker
that proxies `sd.livive.net`, with `www` → apex redirect handling.

INDEX on SeekDepth became an experience module:

- eyes-only initial state
- “Oh, Seek-Depth” intro
- Explain the Rules / Tell Me About the Code / Take the Wheel
- Other Projects route back to the network index
- optional game event sidecar
- move quips from shuffled ten-line buckets
- ten-second idle takeover prompt
- game-over reactions
- haptics
- INDEX autoplay with take-back control
- gamepad gestures
- a tense/smirk mouth while driving

The game still works fully without INDEX or any event listener. That was a
deliberate invariant.

### CDE: from game to book

The next extreme was `cde.seekdepth.org`, a static long-form theory reader.

Rather than free-form generation, I built a deterministic Q&A graph:

- 29 nodes
- 87 answers
- Simple / Normal / Deep levels
- chapter, glossary, and reference links
- related-question navigation
- core Back history
- Other Projects / Book intro return path
- friendly offline fallback

The CDE repo owns the authored fragments, merge script, validator, and published
`/api/idx-qa.json`. The INDEX module only fetches and renders it.

The CDE avatar uses the AI/ML cyan palette, the graduation cap, and a two-hand
“explaining” gesture that appears with new content and then fades away.

## What mattered

### The page-experience module

This was the central architectural move.

`idx.js` now has an experience registry. A module can match a host, define an
eyes-only entry, a home view, actions, event reactions, an avatar palette, and a
return path to the network.

The generic network experience remains the fallback. SeekDepth is a game module.
CDE is a reading module.

### Grounding over generation

For CDE, we deliberately did not make a browser LLM the default. The book already
contains the argument. The right first move was a deterministic, source-linked
graph.

A future “deep explain” cloud action is still possible, but it should be an
explicit, optional layer — not the base experience.

### Production edges are the work

A large share of the effort went into:

- mobile viewport behavior
- first-paint avatar presence
- broken preview fallbacks
- no-listener safety
- cache-busting query versions
- cross-repo deploy order
- domain proxying and redirects
- visible fallback states

These are not footnotes. They are what made the integrations feel real.

### Modularity with restraint

The module contract is intentionally light. It is not a plugin framework with a
large API. It is a small set of hooks that let the core preserve its identity
while each site supplies its own voice.

## Where things landed

Live:

- `https://seek-depth.net/` — game with INDEX eyes-first entry, game-aware module,
  commentary, autoplay, controller/mouth, and event sidecar
- `https://cde.seekdepth.org/` — CDE reader with deterministic Q&A graph and
  reading companion
- Current INDEX script: `idx.js?v=37`

Repos touched:

- `idx-getops-net` — core INDEX, experience modules, CDE module, docs
- `seekdepth-game` — INDEX integration, game events, public actions/autoplay,
  edge worker
- `cde-seekdepth-org` — Q&A graph, validator, merge/build pipeline, INDEX script

Documentation:

- `idx-getops-net/docs/game-integration.md`
- `idx-getops-net/docs/reading-integration.md`
- `cde-seekdepth-org/docs/INDEX_INTEGRATION.md`

## What was left

- **Google Sheet feedback** — UI/endpoint not built; needs an Apps Script Web App
  or equivalent endpoint.
- **CDE deep explain** — discussed and intentionally shelved. If added, use a
  Worker-mediated frontier model, not a browser key.
- **Editorial review of the CDE graph** — the graph is source-grounded but should
  still get a human fact-check pass before being treated as final.
- **Formal game observation/control API** — autoplay uses a narrow action surface;
  a richer `getObservation()` / command queue would make future game modules
  easier.
- **Automated INDEX module tests** — coverage currently relies on targeted
  Playwright/manual checks rather than a committed test suite.
- **More experience modules** — the framework is ready; the next properties are
  not yet mapped.

## A map for the next agent

If you are stepping into this work:

1. Read `docs/game-integration.md` and `docs/reading-integration.md` first.
2. In `idx.js`, find `EXPERIENCE_DEFINITIONS` and the `create*Experience`
   functions. That is the center of the current architecture.
3. Preserve the generic network fallback. Do not hard-code a single host into the
   conversation flow.
4. When adding a module, also plan:
   - eyes-only or normal entry
   - default avatar palette/accessory
   - home view and Other Projects path
   - Back semantics
   - unavailable-data state
5. Bump the script version in:
   - `idx-getops-net/crates/idx-core/src/html.rs`
   - `idx-getops-net/.github/workflows/pages.yml`
   - every site template that pins `idx.js`
6. Deploy INDEX first if a site template references the new version. A site can
   load the new module before its data exists if the module has a fallback.
7. For CDE-style content:
   - edit fragments under `content/idx-qa/parts/`
   - run `python3 scripts/merge_idx_qa.py`
   - run `python3 build.py`
   - verify `/api/idx-qa.json`
8. For SeekDepth-style game integration:
   - keep events optional and failure-isolated
   - expose public actions rather than clicking DOM
   - wait for async turn/removal state before issuing commands
   - do not add a Cloudflare redirect rule on `sd.livive.net` while the proxy is
     active

## The shape of the session

It began as a visual-polish request and became a study in turning one floating
avatar into a contextual agent across a network:

- same shell
- different properties
- different shapes
- different voices
- different interaction contracts
- one shared sense of presence

The most important outcome is not any single animation or module. It is the
pattern: keep the core generic, let each surface declare what it means, and make
the interesting behavior deterministic, grounded, and safe when nobody is
listening.
