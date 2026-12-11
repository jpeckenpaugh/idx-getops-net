# INDEX Reading / Reference Integration Notes

Working notes for adding INDEX to a book, paper, documentation site, or other
long-form reading surface. The CDE reader at `cde.seekdepth.org` is the current
reference implementation; this is guidance, not a frozen specification.

## The class of integration

A reading experience is the opposite of a game module:

- The reader controls the pace.
- The assistant should not interrupt with commentary after every section.
- There is no autoplay, controller, mouth, or haptic feedback.
- Answers should be grounded in the document, not improvised.
- The primary interaction is “help me understand this part,” not “act for me.”

The first version should be a **deterministic, source-linked Q&A graph**. A cloud
LLM can be layered on later as an optional “deep explain” action; it should not
be required for the base experience.

## Two layers

### INDEX core

The shared avatar/chat shell in `idx-getops-net/idx.js` provides:

- avatar, eyes, accessories, shape/color, chat bubble, transitions
- page-experience registry
- notes and view history
- Other Projects / network index access

### Reading module

A module matched by host/path provides:

- a book-specific intro
- action buttons
- Q&A graph fetch and render
- Simple / Normal / Deep answer selection
- chapter, glossary, and reference links
- a fallback state when the graph is unavailable

## Graph contract

Publish one JSON artifact, for example:

```text
https://cde.seekdepth.org/api/idx-qa.json?v=1
```

Shape:

```json
{
  "version": 1,
  "source": {
    "title": "Compiled Domain Expertise",
    "edition": "v1.2a (references)",
    "url": "https://cde.seekdepth.org/"
  },
  "levels": ["simple", "normal", "deep"],
  "levelLabels": {
    "simple": "Simple",
    "normal": "Normal",
    "deep": "Deep"
  },
  "defaultNode": "start",
  "nodes": {
    "start": {
      "label": "Start here",
      "title": "What is this book about?",
      "kind": "intro",
      "answers": {
        "simple": "One or two plain sentences.",
        "normal": "A short grounded explanation.",
        "deep": "A longer explanation with distinctions and caveats."
      },
      "children": ["problem", "architecture"],
      "sources": [
        { "label": "Chapter 1", "url": "/read/ch01/" },
        { "label": "Glossary: Example", "url": "/glossary/#example" }
      ]
    }
  }
}
```

Authoring rules:

- Every node has all three levels.
- `children` may form a graph, not necessarily a strict tree.
- Every child ID must resolve.
- Every node should carry chapter/glossary/reference links.
- Prefer the source text’s claims over generic summaries.
- Distinguish implemented work from proposed or design-target work.
- Keep the graph to roughly 30–70 strong nodes. More starts to feel like a
  second book.
- No HTML or markdown inside answer strings.

## Content pipeline

The CDE implementation separates source fragments from the published graph:

```text
content/idx-qa/
  CONTRACT.md
  nodes.json
  parts/ch01-03.json
  parts/ch04-06.json
  parts/ch07-09.json
  idx-qa.json
```

Workflow:

1. Extract the book’s chapter structure, glossary, and reference index.
2. Draft a top-level question map and a node ID list.
3. Split answer authoring across chapter ranges.
4. Merge fragments.
5. Validate node IDs, children, levels, source links, and source metadata.
6. Publish the merged graph during the site build.
7. Add the INDEX script and static first-paint avatar to the site template.
8. Test with the published JSON and with the JSON unavailable.

The CDE repo uses:

- `scripts/merge_idx_qa.py` — merge and validate fragments
- `idx_qa.py` — graph validation
- `build.py` — publish `/api/idx-qa.json`

## Module behavior

The current CDE module:

- matches `cde.seekdepth.org`
- starts eyes-only
- opens a “This is CDE” intro on wake
- fetches and caches the graph
- uses Simple / Normal / Deep with the level saved in localStorage
- renders related-question chips from `children`
- renders source links from `sources`
- uses the core Back stack for question history
- uses `Other Projects` to reach the network topic index
- shows a Book intro return path from the network topic menu
- degrades to a friendly offline panel if the JSON fails

It deliberately does **not** use autoplay, haptics, controller, or game events.

## Avatar choices

The reading module still uses the property avatar shape. CDE uses the AI/ML
teal/cyan palette and the graduation-cap accessory because the underlying project
is an AI/ML theory work.

For a new reading repo:

- keep the property shape
- choose the category/default palette that matches the work
- use an accessory only when it adds identity without clutter
- keep the entry quiet; eyes-only is a good default for long-form reading

## Other Projects

Every reading module should offer a route back to the full network index. The
current core also injects a `Book intro` / `Game intro` return action into the
topic menu while an experience module is active.

## QA checklist

- Site works normally without INDEX.
- Static first-paint avatar matches the module entry state.
- Graph fetch succeeds; JSON is cached appropriately.
- Missing JSON shows a useful fallback and does not crash.
- All nodes have Simple / Normal / Deep answers.
- No dangling child, glossary, chapter, or reference links.
- Level toggle works and persists.
- Related-question navigation and Back work.
- Other Projects opens the network index; Book intro returns.
- Mobile layout and keyboard navigation work.
- Reduced-motion behavior is acceptable.
- No runtime model or API key is required for the base path.

## Sub-agent playbook

For a new reading repo, split the work:

1. **Parent** — schema, module contract, review, merge, deployment.
2. **Cartographer** — chapter/glossary/reference map and node outline.
3. **Authors A/B/C** — disjoint chapter ranges; write only fragment files.
4. **Schema/build agent** — validator, merge script, site publish step.
5. **Module agent** — implement the INDEX reading module.
6. **QA/editorial agent** — source checks, broken links, fallback, mobile.

Keep agents out of each other’s files. The parent owns the final `idx-qa.json`
and the module integration.

## Deployment order

1. Publish the graph and site template with the INDEX script.
2. Deploy the INDEX module that knows the new host.
3. Smoke-test the live site.
4. Verify the graph URL with the cache-busting version.

If the module is deployed first, it should tolerate a missing graph. If the site
is deployed first, the module should be present before the script tag starts
working.

## Pitfalls

- Do not synthesize answers that are not supported by the chapter text.
- Do not turn the Q&A graph into 200 near-duplicate nodes.
- Do not make the reader open the full chat for every chapter transition.
- Do not make a browser LLM the default path for a public reference site.
- Do not lose the network return path when introducing a site-specific module.
- Do not let answer levels become three different facts; they should be three
  depths of the same explanation.
