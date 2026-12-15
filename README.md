# idx-getops-net

Domain index and deterministic static-site tooling for the **SeekDepth** network.
The manifest tracks the 11 live domains in the network; all serve the generated
index except the mature `livive.net`, which keeps its own UI.

## Workspace

| Crate | Purpose |
| --- | --- |
| `idx-core` | `#![no_std]` + `alloc` schema types, deterministic JSON, SHA-256, and HTML/favicon/CNAME generation. No external dependencies. |
| `idx-cli` | `std` binary (`idx`) for inspecting, editing, exporting, building, and verifying the manifest. |

`idx-core` models:

- `Property` — a brand that owns one or more sites, with a two-letter favicon mark (e.g. `GetOps` → `GO`)
- `Site` — one domain belonging to a property
- `TldRole` — `.net` = enterprise, `.org` = education, `.studio` = studio
- `SiteStatus` — `live`, `coming-soon`, `offline`, `tls-error`, or `parked`

The manifest lives in [`sites.json`](sites.json) and is organized under the
parent network **SeekDepth** across five properties: `GetOps`, `Livibe`,
`Livive`, `Lodolite`, and `SeekDepth`. `SiteStatus` is diagnostic metadata used
by `list` and `verify`; it is not rendered on the generated pages.

[`landing.json`](landing.json) is an optional presentation overlay for the
landing-page accordion. It can group domains into apps, reserved sections, and
nested subdomains without changing the canonical site manifest. Properties
without a landing entry keep the flat domain list. Curated groups may include a
demo video and explicit app links; links stay in the same window by default and
only use a new tab when `new_tab` is set. SeekDepth is currently the curated
pilot.

## Cloudflare Worker

[`worker.js`](worker.js) is the edge router that serves the published domains
from `https://idx.getops.net/<domain>/`. It allows `/`, `/index.html`, and
`/favicon.ico`, redirects `www` to the apex host, and returns the icon MIME type
for favicons.

## Network agent

[`idx.js`](idx.js) is served at `https://idx.getops.net/idx.js` and included on
generated pages. It adds an INDEX mascot in the bottom-right corner and
shows a one-time session greeting unless the visitor arrived from another
network site. The mascot wears a small SVG accessory for the selected topic and
uses subtle eye expressions for blinking, looking around, thinking during view
changes, and idle gestures. Its body shape follows the property: a triangle for
GetOps, the diamond for Livibe/Livive, a 12-sided figure for Lodolite, and a
circle for SeekDepth. The body shifts from neutral grey to the active category
color, using the Livive category palette, with radial and linear depth
gradients. Navigating into a path turns the body 90° clockwise; going back turns
it 90° counter-clockwise, while the eyes and accessory stay fixed. A plain
static silhouette is written into each generated page so INDEX is visible on
first paint; `idx.js` replaces it with the interactive avatar once loaded, and
still injects the avatar normally if the staged element is absent. On
`seek-depth.net` the avatar starts as eyes only; hovering or tapping its area
reveals the body and opens a game-specific experience module instead of the
network topic menu. That module supplies the intro (“Oh, Seek-Depth…”), rules
and code panels, game-event reactions, haptics, move quips, the ten-second
takeover prompt, and autoplay handoff. Its **Other Projects** action opens the
full network topic index, with a **Game intro** return path back to the game
module. Modules are selected by host and provide their own home view, actions,
event handlers, and cleanup; pages without a matching module keep the generic
network experience. On `lodolite.net` the module is a librarian: it shows a
one-time, dismissible orientation, then a compact index menu with a filter
action, family chips read from the rendered page, a link to Lodolite Studio,
and **Other projects** for the network catalogue. It reads crate families from
the page DOM rather than hardcoding counts or family lists, so publishing a new
crate or family does not require an `idx.js` change. The CDE reading module fetches a deterministic, source-linked
question graph from `cde.seekdepth.org/api/idx-qa.json` and provides a
Simple/Normal/Deep answer browser instead of free-form generation. The sm3
witness module keeps INDEX outside the experiment’s roles and treats the root
page as an entrypoint to both the project and its making-of. Its Start here
panel offers plain-language orientation, a system tour, and the story; the
Gemini and Post-It #5 notes are secondary asides, and the normal network topic
catalog remains available as an exit. Situational game lines use shuffled ten-phrase buckets so
quips do not repeat back-to-back.
While INDEX is driving, a gamepad and animated mouth appear over the avatar, with
controller gestures driven by the game's `autoplay.input` events. Hovering or focusing a link to another property morphs the
silhouette to that property's shape and moving away morphs it back, so the
outgoing shape matches the destination's initial shape. Topic
buttons carry plain-language tooltips, and each topic page repeats its summary
above the project list. Category colors also theme topic buttons, subtopic
chips, back buttons, project-card hover states, tags, and primary links. The
chat keeps its current view in memory during the page session, so closing and
reopening resumes where the visitor left off; a Start over button in the chat
header returns to the topic menu.
Project listings use Livive thumbnails and hover-play demo previews; opening a
project autoplays its demo video. Touch devices keep the still thumbnail instead
of preloading listing video, and detail views show the poster image until video
playback actually starts. TLDR views use Live, GitHub, Livive, and GRAIL links. Technology chips in the TLDR view use `idx-glossary.json` for hover/focus
definitions and official documentation links; the glossary covers every
technology label in the catalog. Clicking a chip opens a term view with related
projects ranked by similarity to the current project. View changes fade the
bubble content, tween the window size, then reveal the new content in staggered
sections. The script tag carries a cache-busting version query; bump it when
`idx.js` changes.

Integration guidance: [`docs/reading-integration.md`](docs/reading-integration.md),
[`docs/game-integration.md`](docs/game-integration.md),
[`docs/site-integration-patterns.md`](docs/site-integration-patterns.md), and
[`docs/game-companion-sprint.md`](docs/game-companion-sprint.md).

## Topic catalog

The topic catalog at `https://idx.getops.net/idx-assistant.json` is generated
from GRAIL's repository index and Livive's project metadata. Regenerate it with:

```sh
python3 scripts/build_assistant_catalog.py
```
## Usage

```sh
# Show every domain, role, status, and property
cargo run -p idx-cli -- list

# Update a field in the manifest
cargo run -p idx-cli -- set getops.org status live
cargo run -p idx-cli -- set getops.org title "GetOps Education"

# Emit canonical manifest JSON
cargo run -p idx-cli -- export
cargo run -p idx-cli -- export exported.json

# Generate deterministic network pages, favicons, and CNAME files
cargo run -p idx-cli -- build              # every domain except livive.net -> dist/
cargo run -p idx-cli -- build --out public

# Validate the manifest and print its canonical SHA-256
cargo run -p idx-cli -- verify
cargo run -p idx-cli -- verify --sha256 <64-hex-digest>
```

All commands accept `-f, --manifest <path>` (default: `sites.json`).

`build` writes one directory per site:

```text
dist/<domain>/index.html
dist/<domain>/favicon.ico
dist/<domain>/CNAME
```

Each `index.html` is the unified SeekDepth Network landing page. Properties are
rendered as an accordion; the current property starts open, and a small
progressive-enhancement script closes the others when one opens. Curated groups
can include app links, empty reserved domains, and nested subdomains. Properties
without a `landing.json` entry fall back to a flat domain list. The page
highlights the property and domain currently being viewed and intentionally
omits raw per-site diagnostics. INDEX provides a one-time session greeting. Each
`favicon.ico` is generated
deterministically from the property's two-letter `mark` as a silver grey rounded
square. The mature `livive.net` site is never overwritten by the generator, so
`build` produces 10 domains.

Output is byte-for-byte deterministic: no timestamps, randomness, or
environment-specific data are included. The SHA-256 fingerprint is computed
over the compact canonical JSON representation, so formatting changes do not
alter it.

## Tests

```sh
cargo test --workspace
```

## GitHub profile mascot

Build the self-contained SVG from Lodolite Studio's transparent 48-pose sheet.
With the three sibling checkouts and Python 3 plus libwebp's cwebp installed,
run from this repository:

```sh
python3 scripts/build_faux_index.py ../lodolite-studio/index-cube.webp ../jpeckenpaugh/assets/faux-index.svg
```

The profile README supplies the link to https://lodolite.studio/. The SVG uses
SMIL to spin the cube as it grows into view. INDEX blinks after messages two
and four, blinks twice before the invitation and spins again at the end.
The cube and eyes drift together along a smooth loop, with slight independent
changes in tilt and scale. Idle blinking continues after the spin. Reduced
motion shows the greeting and resting pose. To check a new build, view the
README on GitHub in both themes and verify the eyes stay upright during the turn.
