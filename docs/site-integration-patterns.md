# Site Integration Patterns

INDEX is not one experience repeated everywhere. The site type determines the
role, the interaction, and how much UI INDEX should own.

The first question is not "What should the avatar do?" It is:

> **What is the visitor trying to do on this page?**

That answer decides everything else.

## Site types

| Site type | Example | Visitor's job | INDEX's role | Integration shape |
| --- | --- | --- | --- | --- |
| Network directory | `getops.net`, `seekdepth.net` | Find a property | Network guide | Curated property links and fallback |
| Single app or game | `seek-depth.net` | Play | Companion | Game-state API, reactions, optional control |
| Single book or artifact | `cde.seekdepth.org` | Read and understand | Reading guide | Source-linked Q&A graph, depth levels |
| Single project plus story | `sm3.seekdepth.net` | Understand the project and its making-of | Start-here guide / witness | Orientation, panels, links to system and story |
| Multi-project catalog | `www.livive.net` | Choose among many projects | Concierge / page-action controller | Drive the existing cards, rails, filters, and modal |
| Crate index | `lodolite.net` | Find and install a crate | Librarian | One-time orientation, filter action, dynamic family anchors, companion link |

The role should match the visitor's job. A game companion is wrong for a
catalog. A reading guide is wrong for a game. A network directory is wrong for a
single project.

## The meta-index problem

Some sites are already an index.

Livive is the clearest example: it is a Netflix-style catalog with a hero,
rails, search, filters, hover previews, likes, history, a detail modal, and
per-project pages. It is not a page that needs an index. It *is* an index.

When INDEX is added to a site that is already a fancy index:

1. **Do not build a second index.**
2. **Do not render project cards inside the chat.**
3. **Do not link straight out to the destinations.**

Instead:

- Use the site's own cards, rails, filters, search, and modal as the presentation
  layer.
- Use the site's data only to resolve names and keys.
- Turn the visitor's intent into page actions.
- Let the site's own buttons own the final action: **Play**, **Repo**,
  **Read**, **Open**.

The bubble is a command and narration layer. The page is the result.

```
Visitor intent
    ↓
INDEX
    ↓
Page action: reset, filter, search, scroll, highlight, click
    ↓
Existing site UI
    ↓
Existing modal or page
    ↓
Play / Repo / Read
```

Not:

```
Visitor intent
    ↓
INDEX
    ↓
Custom list of cards
    ↓
External link
```

That second shape duplicates the site, looks worse, bypasses analytics and
history, and sends the visitor out before they have explored the portfolio.

## What a page-action controller does

For an index-like site, INDEX needs a small action vocabulary, not a rendering
engine:

- `find` a card by stable key or title
- `reset` filters and search
- `filter` by the site's own category controls
- `search` through the site's search input
- `scroll to` a rail or card
- `highlight` briefly so the action is legible
- `click` the real card
- `open` the site's own modal or page
- `back` or `close` using the site's controls

Example: "I want to see Lumentera."

1. Resolve "Lumentera" to the project key.
2. Clear any filter or search hiding it.
3. Find the real card with `[data-project-key="lumentera"]`.
4. Scroll it into view.
5. Add a transient highlight.
6. Click the card.
7. Let Livive's own modal open.

The visitor sees Livive's real Lumentera page, with the real Play and Repo
buttons. INDEX did not re-create the card, the metadata, or the destination.

## What to reuse

Reuse everything the site already does well:

- Cards and rails
- Thumbnails, hover previews, badges, and status
- Search and category filters
- Detail modal and per-project pages
- Likes, history, and recommendations
- Analytics and conversion events
- Responsive layout and accessibility
- Empty states, missing thumbnails, and repo-only projects

Reusing the existing UI is not just easier. It is the only way to keep the
experience consistent, accessible, and maintainable.

## Anti-patterns

Avoid these:

- Building a second card list inside the chat
- Direct external links from INDEX when the site has its own detail view
- Duplicating project metadata or formatting
- Making the site's catalog the default answer to every click
- Making INDEX the subject of the page instead of the guide
- Hardcoding jokes before orientation
- Assuming the visitor knows the project's vocabulary
- Hand-editing a generated site artifact
- Ignoring the site's modal, filters, search, or history
- Placing the avatar above modals and toasts

## Operational lessons

### Generated sites

Some sites are generated artifacts. Livive is built from a private backend by
`build_site.mjs` and `publish.mjs`; the public repo is not the source of truth.

For generated sites:

- Put the integration in the generator or backend template.
- Never hand-edit the published `index.html`.
- Regenerate the site after changing the template.
- Commit the source template and the generated artifact separately.
- Expect routine data syncs to produce large generated diffs.
- Keep the INDEX script version query in the template, not only in the artifact.

### Stable hooks

Prefer the site's own stable hooks over brittle text matching:

- `data-project-key` for cards
- `data-filter` for category controls
- `#search-input` for search
- existing modal open/close controls

If the site does not expose a hook, add one in the template rather than relying
on layout position.

### Layering and motion

- Place INDEX above cards but below modals, toasts, and consent surfaces.
- Hide the command panel before performing a page action so the page is visible.
- Use a short, transient highlight so the action is understandable.
- Respect `prefers-reduced-motion`.
- Wait for the site to re-render after filter or search changes.

## Tone and presence

The more UI a site already has, the thinner INDEX should be.

- **Game**: companion. Reactive, playful, optional control.
- **Book**: guide. Grounded, source-linked, depth-aware.
- **Project story**: witness and docent. Explains the project and the making-of.
- **Catalog**: concierge. Professional, concise, action-oriented.
- **Crate index**: librarian. Quiet, one-time orientation, then filter and family anchors. Read counts and families from the rendered page; never hardcode them in the module.
- **Network directory**: guide. Helps choose a property and move on.

INDEX should not role-play the site's authors, characters, or subjects. It can
have a voice without claiming an identity.

## First-screen rule

The visitor should not need background knowledge to start.

The page itself should answer:

1. What is this?
2. Why is it interesting?
3. Where do I start?

INDEX is the escalation path, not the only onboarding. On a project page, a
plain-language front porch comes before the essay. On a catalog, the cards and
rails are already the onboarding; INDEX helps with choice, not orientation.

## Integration checklist

Before building an INDEX module, answer:

1. Is this a single thing or an index of many things?
2. What is the visitor's job: play, read, understand, choose, or navigate?
3. Does the site already have the UI INDEX would build?
4. What is the site's data source?
5. What are the stable DOM hooks?
6. What is the final call to action, and can the site own it?
7. Is the site generated? Where is its template?
8. Where does the avatar sit relative to modals, toasts, and consent?
9. What does "no background needed" mean for the first screen?
10. What is INDEX's exit: network catalog, search, or a related site?

## Lessons from current integrations

- **Network landing**: a curated overlay is better than a flat list. Keep a
  fallback for properties without curated data.
- **SeekDepth**: use the game's own state API. Do not invent a generic chat
  layer for a real interactive system.
- **CDE**: a deterministic, source-linked Q&A graph beats free-form generation
  for a book. Offer depth levels.
- **sm3**: the entrypoint is not the artifact. The essay is the making-of; the
  state machine, profiles, CLI, and dashboard are the project. Build a front
  porch and let INDEX move between story and system.
- **Livive**: when the site is already an index, INDEX must navigate it, not
  replace it.

## Nested INDEX (embedded guest)

Some experiences open another network site in an iframe and keep the primary
INDEX visible below it. This is a network-wide capability, not a Lodolite-only
path. The embed protocol belongs to central `idx.js` on **both** sides; the
embedded site only loads the normal script.

- Central `ctx.openGameFrame({ url, title })` owns the overlay. It creates one
  fixed iframe inset above the primary mascot, owns the close button and Escape
  handling, and keeps the primary INDEX exposed at the bottom of the viewport.
  Closing restores the bubble that was open before launch, and a second launch
  does not stack frames.
- The host passes an explicit contract in the iframe URL:

  ```text
  ?index_embed=network
  &index_from=<hostname>
  &autostart=1
  ```

  `index_embed=network` is canonical; legacy `index_embed=lodolite` is still
  accepted. `index_from` records which host launched the frame. `autostart=1`
  opens the guest panel promptly but does not start a demo without the visitor's
  confirmation.
- Embedded detection requires a real iframe: `window.self !== window.top`.
  `?index_embed=...` on a direct visit is ignored.
- When embedded, the sub-INDEX shows a compact guest panel instead of the network
  topic catalog, offering **Start**, **Rules** / controls, and **Not now**. It
  hides all network navigation and never calls `openNetwork()`, so an embedded
  experience cannot nest another network site. Starting the demo uses the game's
  existing control API and leaves takeover, haptics, and game-over behavior
  intact.

Embedded sub-INDEX agents render their mascot at 60% size so the primary and
guest agents remain distinguishable; the guest bubble stays full size.

Do not implement the contract with page-side `MutationObserver`s, bubble
`innerHTML` rewrites, synthetic mascot clicks, or query-string handlers in the
destination repo. A site may skin the avatar; it must not script INDEX state.

## The one-line rule

**The more the site already is an index, the less INDEX should render and the
more it should navigate.**
