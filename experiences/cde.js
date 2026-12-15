export function createExperience(ctx, siteConfig) {
  const { escapeHtml, chip, IS_INDEX_EMBED, EMBED_AUTOSTART, PAGE_PARAMS } = ctx;
  const DATA_URL = "https://cde.seekdepth.org/api/idx-qa.json?v=1";
  const LEVEL_KEY = "idx-cde-level";
  const LEVELS = ["simple", "normal", "deep"];
  const LEVEL_LABELS = {
    simple: "Simple",
    normal: "Normal",
    deep: "Deep",
  };
  const HOME_PANEL = "home";
  const NESTED =
    IS_INDEX_EMBED &&
    (PAGE_PARAMS.get("index_embed") === "lodolite" ||
      PAGE_PARAMS.get("index_nested") === "lodolite");
  const WALKTHROUGH =
    NESTED && PAGE_PARAMS.get("index_walkthrough") !== "0";
  const NESTED_PANEL = "nested";
  const WALKTHROUGH_END = "walkthrough-end";
  let nestedTimer = 0;

  const asText = (value) =>
    typeof value === "string" ? value.trim() : "";
  const safeHref = (value) => {
    const href = asText(value);
    if (!href) {
      return "";
    }
    return /^(?:https?:\/\/|\/(?!\/)|#)/i.test(href) ? href : "";
  };

  const normalizeNodes = (raw) => {
    if (
      !raw ||
      typeof raw !== "object" ||
      !raw.nodes ||
      typeof raw.nodes !== "object"
    ) {
      return null;
    }
    const source = raw.nodes;
    const ids = Object.keys(source);
    const allowed = new Set();
    ids.forEach((id) => {
      if (asText(id)) {
        allowed.add(id);
      }
    });
    const nodes = Object.create(null);
    ids.forEach((id) => {
      if (!allowed.has(id)) {
        return;
      }
      const entry = source[id];
      if (!entry || typeof entry !== "object") {
        return;
      }
      const answers =
        entry.answers && typeof entry.answers === "object"
          ? entry.answers
          : {};
      const answerFor = (levelName) => asText(answers[levelName]);
      const children = (
        Array.isArray(entry.children) ? entry.children : []
      )
        .map((child) => asText(child))
        .filter(
          (child) => child && child !== id && allowed.has(child),
        );
      const sources = (
        Array.isArray(entry.sources) ? entry.sources : []
      )
        .map((item) => {
          if (!item || typeof item !== "object") {
            return null;
          }
          const url = safeHref(item.url);
          if (!url) {
            return null;
          }
          return { label: asText(item.label) || url, url };
        })
        .filter(Boolean);
      const label = asText(entry.label) || asText(entry.title) || id;
      nodes[id] = {
        id,
        label,
        title: asText(entry.title) || label,
        answers: {
          simple: answerFor("simple"),
          normal: answerFor("normal"),
          deep: answerFor("deep"),
        },
        children,
        sources,
        kind: asText(entry.kind),
      };
    });
    return Object.keys(nodes).length ? nodes : null;
  };

  const readLevel = () => {
    try {
      const stored = window.localStorage.getItem(LEVEL_KEY);
      if (LEVELS.includes(stored)) {
        return stored;
      }
    } catch (error) {}
    return "normal";
  };
  const saveLevel = (value) => {
    try {
      window.localStorage.setItem(LEVEL_KEY, value);
    } catch (error) {}
  };

  let level = readLevel();
  let nodes = null;
  let dataState = "idle";
  let dataPromise = null;
  let currentPanel = HOME_PANEL;
  let pendingPanel = "";

  const ensureData = () => {
    if (dataState === "ready") {
      return Promise.resolve(nodes);
    }
    if (dataState === "error") {
      return Promise.resolve(null);
    }
    if (dataPromise) {
      return dataPromise;
    }
    dataState = "loading";
    dataPromise = fetch(DATA_URL, { credentials: "omit" })
      .then((response) => {
        if (!response.ok) {
          throw new Error("CDE data request failed");
        }
        return response.json();
      })
      .then((raw) => {
        const normalized = normalizeNodes(raw);
        if (!normalized) {
          throw new Error("CDE data is empty");
        }
        nodes = normalized;
        dataState = "ready";
        return nodes;
      })
      .catch(() => {
        nodes = null;
        dataState = "error";
        return null;
      });
    return dataPromise;
  };

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `cde:${panel}`,
    experienceId: "cde",
    panel,
  });
  const homeView = viewForPanel(HOME_PANEL);
  const nodePanel = (id) => `node:${encodeURIComponent(id)}`;
  const decodeNodeId = (panel) => {
    try {
      return decodeURIComponent(panel.slice(5));
    } catch (error) {
      return "";
    }
  };

  const openSite = (path) => {
    try {
      const link = document.createElement("a");
      link.href = path;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.style.display = "none";
      const parent = document.body || document.documentElement;
      parent.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {}
  };

  const openWithData = (panel) => {
    if (dataState === "ready") {
      ctx.navigate(viewForPanel(panel));
      return;
    }
    if (dataState === "error") {
      ctx.navigate(viewForPanel("unavailable"));
      return;
    }
    pendingPanel = panel;
    ensureData().then(() => {
      if (currentPanel !== "loading" || pendingPanel !== panel) {
        return;
      }
      const next =
        dataState === "ready" ? pendingPanel : "unavailable";
      ctx.navigate(viewForPanel(next), { replace: true });
    });
    ctx.navigate(viewForPanel("loading"));
  };

  const clearNestedTimer = () => {
    if (nestedTimer) {
      window.clearTimeout(nestedTimer);
      nestedTimer = 0;
    }
  };

  const openNested = () => {
    ensureData();
    ctx.navigate(viewForPanel(NESTED_PANEL), { reset: true });
    clearNestedTimer();
    nestedTimer = window.setTimeout(() => {
      nestedTimer = 0;
      if (!ctx.isDismissed() && currentPanel === NESTED_PANEL) {
        openWithData(nodePanel("start"));
      }
    }, 3000);
  };

  const walkthroughOrder = () => {
    if (!nodes || !nodes.start) {
      return [];
    }
    return ["start", ...(nodes.start.children || [])].filter(
      (id, index, list) => nodes[id] && list.indexOf(id) === index,
    );
  };

  const walkthroughHtml = (node) => {
    if (!WALKTHROUGH) {
      return "";
    }
    const order = walkthroughOrder();
    const index = order.indexOf(node.id);
    if (index < 0) {
      return "";
    }
    const total = order.length;
    const nextId = order[index + 1];
    const next = nextId ? nodes[nextId] : null;
    const action = next ? "walkthrough-next" : "walkthrough-finish";
    const label = next
      ? `Next: ${escapeHtml(next.label)} →`
      : "Finish walkthrough";
    return `
      <div class="section-label">Walkthrough · ${index + 1} of ${total}</div>
      <div class="chips">
        <button type="button" class="chip chip-primary experience-action" data-experience-action="${action}">${label}</button>
      </div>
    `;
  };

  const avatar = "ai-ml";
  const accessory = "ai-ml";
  const levelChips = () => `
    <div class="chips" role="group" aria-label="Answer depth">
      ${LEVELS.map(
        (value) => `
          <button type="button" class="chip experience-action" data-experience-action="level:${value}" aria-pressed="${value === level}">${LEVEL_LABELS[value]}</button>
        `,
      ).join("")}
    </div>
  `;
  const answerHtml = (value) => {
    const text = asText(value);
    if (!text) {
      return `<p class="experience-copy">No answer is available at this level yet.</p>`;
    }
    return text
      .split(/\n{2,}/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map(
        (part) =>
          `<p class="experience-copy">${escapeHtml(part).replace(/\n/g, "<br>")}</p>`,
      )
      .join("");
  };
  const relatedHtml = (node) => {
    if (!nodes || !node.children.length) {
      return "";
    }
    const chips = node.children
      .map((childId) => {
        const child = nodes[childId];
        if (!child) {
          return "";
        }
        return `<button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(childId))}">${escapeHtml(child.label)}</button>`;
      })
      .filter(Boolean)
      .join("");
    return chips
      ? `<div class="section-label">Related questions</div><div class="chips">${chips}</div>`
      : "";
  };
  const sourcesHtml = (node) => {
    if (!node.sources.length) {
      return "";
    }
    const links = node.sources
      .map(
        (source) =>
          `<a class="detail-link" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)}</a>`,
      )
      .join("");
    return `<div class="section-label">Sources</div><div class="detail-links">${links}</div>`;
  };

  const renderNestedGreeting = () => ({
    html: `
      <div class="prompt">CDE, opened from Lodolite</div>
      <p class="experience-copy">I'm INDEX, the CDE guide. You came here from Lodolite Studio, so I'll start with the book's main idea and then walk through the chapters in order. You can take over at any time.</p>
      <div class="chips">
        <button type="button" class="chip chip-primary experience-action" data-experience-action="nested-start">Start the introduction</button>
        <button type="button" class="chip experience-action" data-experience-action="browse">Browse questions</button>
      </div>
    `,
    accessory,
    avatar,
  });

  const renderWalkthroughEnd = () => ({
    html: `
      <div class="prompt">Walkthrough complete</div>
      <p class="experience-copy">You've followed the book's main thread. From here you can browse the full question set, check the glossary, or open a chapter.</p>
      <div class="chips">
        <button type="button" class="chip chip-primary experience-action" data-experience-action="browse">Browse questions</button>
        <button type="button" class="chip experience-action" data-experience-action="glossary">Glossary</button>
        <button type="button" class="chip experience-action" data-experience-action="chapters">Chapter map</button>
        <button type="button" class="chip experience-action" data-experience-action="nested-start">Replay introduction</button>
      </div>
    `,
    accessory,
    avatar,
  });

  const renderHome = () => ({
    html: `
      <div class="prompt">This is CDE</div>
      <p class="experience-copy">Compiled Domain Expertise is a book about deterministic AI and compiled domain expertise: how expert judgment can become an inspectable, executable system instead of a runtime model call.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="start">Start with the Big Idea</button>
        <button type="button" class="chip experience-action" data-experience-action="browse">Browse Questions</button>
        <button type="button" class="chip experience-action" data-experience-action="glossary">Glossary</button>
        <button type="button" class="chip experience-action" data-experience-action="chapters">Chapter Map</button>
        <button type="button" class="chip experience-action" data-experience-action="network">Other Projects</button>
      </div>
    `,
    accessory,
    avatar,
  });

  const renderLoading = () => ({
    html: `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">Loading CDE questions</div>
      <p class="experience-copy">Fetching the reading guide…</p>
    `,
    accessory,
    avatar,
  });

  const renderUnavailable = () => ({
    html: `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">CDE guide is offline</div>
      <p class="experience-copy">I couldn't load the question guide just now. The book itself is still available; try the glossary or chapter map, or check back in a moment.</p>
      <div class="detail-links">
        <a class="detail-link primary" href="/glossary/">Glossary</a>
        <a class="detail-link" href="/#contents">Chapter map</a>
      </div>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="retry">Try again</button>
      </div>
    `,
    accessory,
    avatar,
  });

  const renderBrowse = () => {
    if (dataState === "error") {
      return renderUnavailable();
    }
    if (dataState !== "ready" || !nodes) {
      return renderLoading();
    }
    const start = nodes.start;
    const children = start ? start.children : [];
    const chips = children
      .map((childId) => {
        const child = nodes[childId];
        if (!child) {
          return "";
        }
        return `<button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(childId))}">${escapeHtml(child.label)}</button>`;
      })
      .filter(Boolean)
      .join("");
    return {
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">Browse Questions</div>
        ${
          chips
            ? `<div class="chips">${chips}</div>`
            : `<p class="experience-copy">No questions are available yet.</p>`
        }
      `,
      accessory,
      avatar,
    };
  };

  const renderNode = (panel) => {
    if (dataState === "error") {
      return renderUnavailable();
    }
    if (dataState !== "ready" || !nodes) {
      return renderLoading();
    }
    const id = decodeNodeId(panel);
    const node = id && nodes[id];
    if (!node) {
      return {
        html: `
          <button type="button" class="back" data-action="back">← Back</button>
          <div class="prompt">Question not found</div>
          <p class="experience-copy">That question is not in this edition of the CDE guide.</p>
          <div class="chips">
            <button type="button" class="chip experience-action" data-experience-action="browse">Browse Questions</button>
          </div>
        `,
        accessory,
        avatar,
      };
    }
    const answer =
      node.answers[level] ||
      node.answers.normal ||
      node.answers.simple ||
      node.answers.deep;
    return {
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">${escapeHtml(node.title)}</div>
        ${levelChips()}
        ${answerHtml(answer)}
        ${walkthroughHtml(node)}
        ${relatedHtml(node)}
        ${sourcesHtml(node)}
      `,
      accessory,
      avatar,
    };
  };

  const render = (panel) => {
    currentPanel = panel;
    if (
      panel === HOME_PANEL ||
      panel === NESTED_PANEL ||
      panel === WALKTHROUGH_END ||
      panel === "browse" ||
      panel.startsWith("node:")
    ) {
      ctx.talkHands();
    }
    if (panel === HOME_PANEL) {
      return renderHome();
    }
    if (panel === NESTED_PANEL) {
      return renderNestedGreeting();
    }
    if (panel === WALKTHROUGH_END) {
      return renderWalkthroughEnd();
    }
    if (panel === "browse") {
      return renderBrowse();
    }
    if (panel === "loading") {
      return renderLoading();
    }
    if (panel === "unavailable") {
      return renderUnavailable();
    }
    if (panel.startsWith("node:")) {
      return renderNode(panel);
    }
    return renderHome();
  };

  const onAction = (action) => {
    clearNestedTimer();
    if (action === "home") {
      ctx.navigate(homeView, { reset: true });
      return;
    }
    if (action === "nested-start") {
      openWithData(nodePanel("start"));
      return;
    }
    if (action === "walkthrough-next") {
      const order = walkthroughOrder();
      const currentId = currentPanel.startsWith("node:")
        ? decodeNodeId(currentPanel)
        : "start";
      const index = order.indexOf(currentId);
      const nextId =
        index >= 0
          ? order[index + 1]
          : order[0];
      if (nextId) {
        openWithData(nodePanel(nextId));
      }
      return;
    }
    if (action === "walkthrough-finish") {
      ctx.navigate(viewForPanel(WALKTHROUGH_END), { reset: true });
      return;
    }
    if (action === "start") {
      openWithData(nodePanel("start"));
      return;
    }
    if (action === "browse") {
      openWithData("browse");
      return;
    }
    if (action === "glossary") {
      openSite("/glossary/");
      return;
    }
    if (action === "chapters") {
      openSite("/#contents");
      return;
    }
    if (action === "network") {
      ctx.openNetwork();
      return;
    }
    if (action === "retry") {
      dataPromise = null;
      dataState = "idle";
      nodes = null;
      openWithData("browse");
      return;
    }
    if (action.startsWith("level:")) {
      const next = action.slice(6);
      if (!LEVELS.includes(next) || next === level) {
        return;
      }
      level = next;
      saveLevel(level);
      if (currentPanel.startsWith("node:")) {
        ctx.navigate(viewForPanel(currentPanel), {
          replace: true,
        });
      }
      return;
    }
    if (action.startsWith("node:")) {
      let id = "";
      try {
        id = decodeURIComponent(action.slice(5));
      } catch (error) {
        return;
      }
      if (!id) {
        return;
      }
      ctx.navigate(viewForPanel(nodePanel(id)));
    }
  };

  return {
    id: "cde",
    eyesOnly: !IS_INDEX_EMBED,
    homeLabel: "Book intro",
    homeView,
    open() {
      if (NESTED) {
        openNested();
        return;
      }
      ensureData();
      ctx.navigate(homeView, { reset: true });
    },
    render,
    onAction,
    onHide() {
      clearNestedTimer();
    },
    mount() {
      ensureData();
      ctx.blink();
      if (NESTED && EMBED_AUTOSTART) {
        clearNestedTimer();
        nestedTimer = window.setTimeout(() => {
          nestedTimer = 0;
          if (!ctx.isDismissed()) {
            openNested();
          }
        }, 450);
      }
    },
  };
}
