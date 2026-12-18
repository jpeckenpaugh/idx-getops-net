export function createExperience(ctx, siteConfig) {
  const { escapeHtml, chip, EMBED_PROJECTS } = ctx;
  const DATA_URL = "lodolite-tour.json?v=7";
  const PROJECTS_URL = "lodolite-projects.json?v=1";
  const LEVEL_KEY = "idx-lodolite-level";
  const LEVELS = ["simple", "normal", "deep"];
  const LEVEL_LABELS = {
    simple: "Simple",
    normal: "Normal",
    deep: "Deep",
  };
  const MODEL_NAMES = new Set(["gem", "human", "chip", "buddha"]);
  const homeView = {
    type: "experience",
    key: "lodolite:home",
    experienceId: "lodolite-studio",
    panel: "home",
  };
  const inviteView = {
    type: "experience",
    key: "lodolite:invite",
    experienceId: "lodolite-studio",
    panel: "home",
  };
  const viewForPanel = (panel) => ({
    type: "experience",
    key: `lodolite:${panel}`,
    experienceId: "lodolite-studio",
    panel,
  });
  const nodePanel = (id) => `node:${encodeURIComponent(id)}`;
  const decodeNodeId = (panel) => {
    try {
      return decodeURIComponent(panel.slice(5));
    } catch (error) {
      return "";
    }
  };

  const asText = (value) =>
    typeof value === "string" ? value.trim() : "";
  const safeUrl = (value) => {
    const href = asText(value);
    return href && /^(?:https?:\/\/|\/(?!\/)|#)/i.test(href) ? href : "";
  };
  const inline = (value) =>
    escapeHtml(value)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");

  const normalizeBlocks = (raw) => {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw
      .map((block) => {
        if (!block || typeof block !== "object") {
          return null;
        }
        const type = asText(block.type);
        if (type === "p" || type === "h3" || type === "h4") {
          const text = asText(block.text);
          return text ? { type, text } : null;
        }
        if (type === "ul") {
          const items = (Array.isArray(block.items) ? block.items : [])
            .map((item) => asText(item))
            .filter(Boolean);
          return items.length ? { type, items } : null;
        }
        return null;
      })
      .filter(Boolean);
  };

  const normalizeOnboarding = (raw) => {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    const stop = (entry, fallbackPosition = "") => {
      if (!entry || typeof entry !== "object") {
        return null;
      }
      const figure = asText(entry.figure);
      if (!MODEL_NAMES.has(figure)) {
        return null;
      }
      const text = asText(entry.text);
      if (!text) {
        return null;
      }
      const duration = Number(entry.duration);
      return {
        figure,
        node: asText(entry.node),
        title: asText(entry.title),
        position: asText(entry.position) || fallbackPosition,
        duration:
          Number.isFinite(duration) && duration >= 800 ? duration : 6000,
        text,
      };
    };
    const welcomeEntry = stop(
      { ...((raw.welcome && typeof raw.welcome === "object") ? raw.welcome : {}), figure: "gem" },
      "Welcome",
    );
    if (!welcomeEntry) {
      return null;
    }
    const stops = (Array.isArray(raw.stops) ? raw.stops : [])
      .map((entry, index) => stop(entry, `${index + 1} of ${raw.stops.length}`))
      .filter(Boolean);
    if (!stops.length) {
      return null;
    }
    const overviewRaw =
      raw.overview && typeof raw.overview === "object" ? raw.overview : {};
    return {
      welcome: {
        ...welcomeEntry,
        duration:
          welcomeEntry.duration === 6000 ? 3000 : welcomeEntry.duration,
        title:
          asText((raw.welcome && raw.welcome.title) || "") || "Lodolite Studio",
        position: asText((raw.welcome && raw.welcome.position) || "") || "Welcome",
      },
      stops,
      overview: {
        title: asText(overviewRaw.title) || "All four figures",
        text:
          asText(overviewRaw.text) ||
          "That's Lodolite. What would you like to explore?",
        returning:
          asText(overviewRaw.returning) ||
          "Welcome back. What would you like to explore today?",
      },
    };
  };

  const normalizeTour = (raw) => {
    if (!raw || typeof raw !== "object" || !raw.nodes || typeof raw.nodes !== "object") {
      return null;
    }
    const source = raw.nodes;
    const ids = Object.keys(source).filter((id) => asText(id));
    const allowed = new Set(ids);
    const nodes = Object.create(null);
    ids.forEach((id) => {
      const entry = source[id];
      if (!entry || typeof entry !== "object") {
        return;
      }
      const answers = {};
      LEVELS.forEach((levelName) => {
        answers[levelName] = normalizeBlocks(entry.answers?.[levelName]);
      });
      const children = (Array.isArray(entry.children) ? entry.children : [])
        .map((child) => asText(child))
        .filter((child) => child && child !== id && allowed.has(child));
      const actions = (Array.isArray(entry.actions) ? entry.actions : [])
        .map((item) => {
          if (!item || typeof item !== "object") {
            return null;
          }
          const label = asText(item.label);
          if (!label) {
            return null;
          }
          const url = safeUrl(item.url);
          if (url) {
            return { label, url };
          }
          const action = asText(item.action);
          return action ? { label, action } : null;
        })
        .filter(Boolean);
      const links = (Array.isArray(entry.links) ? entry.links : [])
        .map((item) => {
          if (!item || typeof item !== "object") {
            return null;
          }
          const label = asText(item.label);
          const url = safeUrl(item.url);
          return label && url ? { label, url } : null;
        })
        .filter(Boolean);
      const label = asText(entry.label) || asText(entry.title) || id;
      nodes[id] = {
        id,
        label,
        title: asText(entry.title) || label,
        kind: asText(entry.kind),
        model: MODEL_NAMES.has(asText(entry.model)) ? asText(entry.model) : "",
        next: asText(entry.next),
        answers,
        children,
        actions,
        links,
      };
    });
    if (!Object.keys(nodes).length) {
      return null;
    }
    const start =
      asText(raw.start) && nodes[raw.start]
        ? asText(raw.start)
        : Object.keys(nodes)[0];
    return {
      start,
      defaultLevel: LEVELS.includes(raw.defaultLevel) ? raw.defaultLevel : "normal",
      nodes,
      onboarding: normalizeOnboarding(raw.onboarding),
    };
  };

  const normalizeTextList = (raw) =>
    (Array.isArray(raw) ? raw : []).map((value) => asText(value)).filter(Boolean);

  const normalizeProjects = (raw) => {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.projects)) {
      return null;
    }
    const projects = [];
    raw.projects.forEach((entry) => {
      if (!entry || typeof entry !== "object") {
        return;
      }
      const id = asText(entry.id);
      const slot = asText(entry.slot);
      const title = asText(entry.title);
      const url = safeUrl(entry.url);
      if (!id || !title || !url || !MODEL_NAMES.has(slot)) {
        return;
      }
      if (projects.some((project) => project.id === id)) {
        return;
      }
      const answers = {};
      LEVELS.forEach((levelName) => {
        answers[levelName] = normalizeBlocks(
          entry.answers && entry.answers[levelName],
        );
      });
      const links = (Array.isArray(entry.links) ? entry.links : [])
        .map((item) => {
          if (!item || typeof item !== "object") {
            return null;
          }
          const label = asText(item.label);
          const href = safeUrl(item.url);
          return label && href ? { label, url: href } : null;
        })
        .filter(Boolean);
      const rawEmbed =
        entry.embed && typeof entry.embed === "object" ? entry.embed : {};
      const embedUrl = safeUrl(rawEmbed.url) || url;
      const embedTitle = asText(rawEmbed.title) || title;
      const rawEmbedAllow = asText(rawEmbed.allow);
      const embedAllow = /^[a-z0-9; -]+$/i.test(rawEmbedAllow)
        ? rawEmbedAllow
        : "";
      const embedAutostart = rawEmbed.autostart !== false;
      const stats = (Array.isArray(entry.stats) ? entry.stats : [])
        .map((item) => {
          if (!item || typeof item !== "object") {
            return null;
          }
          const label = asText(item.label);
          const value =
            typeof item.value === "number" && Number.isFinite(item.value)
              ? String(item.value)
              : asText(item.value);
          return label && value ? { label, value } : null;
        })
        .filter(Boolean);
      projects.push({
        id,
        slot,
        kind: asText(entry.kind),
        title,
        summary: asText(entry.summary),
        seam: asText(entry.seam),
        url,
        cta: asText(entry.cta),
        embed: {
          url: embedUrl,
          title: embedTitle,
          allow: embedAllow,
          autostart: embedAutostart,
        },
        links,
        stats,
        tags: normalizeTextList(entry.tags),
        ideas: normalizeTextList(entry.ideas),
        glyph: asText(entry.glyph),
        status: asText(entry.status),
        note: asText(entry.note),
        answers,
      });
    });
    if (!projects.length) {
      return null;
    }
    return {
      title: asText(raw.title) || "Lodolite projects",
      lede:
        asText(raw.lede) ||
        "Four working seams where the ideas meet the machine.",
      projects,
    };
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

  let stage = "greeting";
  let level = readLevel();
  let nodes = null;
  let onboarding = null;
  let startNode = "studio";
  let dataState = "idle";
  let dataPromise = null;
  let projectsDataState = "idle";
  let projectsPromise = null;
  let projectsById = Object.create(null);
  let projectsOrder = [];
  let projectsBySlot = Object.create(null);
  let projectsMeta = { title: "", lede: "" };
  let projectToken = 0;
  let pendingProjectId = "";
  let pageMode = "figures";
  let currentPanel = "home";
  let pendingPanel = "";
  let syncedModel = "";
  let syncedScene = "";
  let sceneFigure = "";
  let tourStarted = false;
  let sessionSeen = false;
  let overviewReturning = false;
  let launchingEmbed = false;
  const TOUR_KEY = "idx-lodolite-tour-v1";
  const FIGURE_NODES = {
    gem: "crystal",
    human: "human",
    chip: "chip",
    buddha: "agent",
  };
  const reducedMotion = () =>
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tour = {
    active: false,
    index: -1,
    paused: false,
    autoplay: false,
    remaining: 0,
    deadline: 0,
    timer: 0,
    interrupted: -1,
  };

  const readPageMode = () =>
    document.body &&
    document.body.dataset &&
    document.body.dataset.mode === "projects"
      ? "projects"
      : "figures";

  const readPageProjectId = () =>
    asText(
      document.body && document.body.dataset
        ? document.body.dataset.project
        : "",
    );

  const readSeen = () => {
    try {
      return window.localStorage.getItem(TOUR_KEY) === "done";
    } catch (error) {
      return sessionSeen;
    }
  };
  const markSeen = () => {
    sessionSeen = true;
    try {
      window.localStorage.setItem(TOUR_KEY, "done");
    } catch (error) {}
  };
  const clearTourTimer = () => {
    if (tour.timer) {
      window.clearTimeout(tour.timer);
      tour.timer = 0;
    }
  };
  const stopTour = () => {
    clearTourTimer();
    if (!tour.active) {
      return;
    }
    const now = Date.now();
    if (tour.deadline) {
      tour.remaining = Math.max(0, tour.deadline - now);
    }
    tour.active = false;
    tour.interrupted = tour.index;
    tour.paused = false;
    tour.autoplay = false;
    tour.deadline = 0;
  };

  const dispatchScene = (scene) => {
    if (!scene || !scene.mode) {
      return;
    }
    const key = `${scene.mode}:${scene.figure || ""}`;
    if (key === syncedScene) {
      return;
    }
    syncedScene = key;
    if (scene.figure) {
      sceneFigure = scene.figure;
    }
    try {
      window.dispatchEvent(
        new CustomEvent("lodolite:scene", { detail: scene }),
      );
    } catch (error) {}
    if (scene.mode === "focus" && scene.figure && pageMode !== "projects") {
      dispatchModel(scene.figure);
    }
  };

  const dispatchModel = (model) => {
    if (!model || model === syncedModel) {
      return;
    }
    syncedModel = model;
    try {
      window.dispatchEvent(
        new CustomEvent("lodolite:model", { detail: { model } }),
      );
    } catch (error) {}
  };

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
          throw new Error("Lodolite tour request failed");
        }
        return response.json();
      })
      .then((raw) => {
        const tour = normalizeTour(raw);
        if (!tour) {
          throw new Error("Lodolite tour data is empty");
        }
        nodes = tour.nodes;
        onboarding = tour.onboarding;
        startNode = tour.start;
        level = LEVELS.includes(level) ? level : tour.defaultLevel;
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

  const ensureProjects = () => {
    if (projectsDataState === "ready") {
      return Promise.resolve(projectsOrder);
    }
    if (projectsDataState === "error") {
      return Promise.resolve(null);
    }
    if (projectsPromise) {
      return projectsPromise;
    }
    projectsDataState = "loading";
    projectsPromise = fetch(PROJECTS_URL, { credentials: "omit" })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Lodolite projects request failed");
        }
        return response.json();
      })
      .then((raw) => {
        const data = normalizeProjects(raw);
        if (!data) {
          throw new Error("Lodolite projects data is empty");
        }
        projectsById = Object.create(null);
        projectsBySlot = Object.create(null);
        projectsOrder = [];
        projectsMeta = { title: data.title, lede: data.lede };
        data.projects.forEach((project) => {
          projectsById[project.id] = project;
          projectsOrder.push(project);
          if (!projectsBySlot[project.slot]) {
            projectsBySlot[project.slot] = [];
          }
          projectsBySlot[project.slot].push(project);
        });
        projectsDataState = "ready";
        return projectsOrder;
      })
      .catch(() => {
        projectsById = Object.create(null);
        projectsBySlot = Object.create(null);
        projectsOrder = [];
        projectsMeta = { title: "", lede: "" };
        projectsDataState = "error";
        return null;
      });
    return projectsPromise;
  };

  const projectPanel = (id) => `project:${encodeURIComponent(id)}`;
  const decodeProjectId = (panel) => {
    try {
      return decodeURIComponent(panel.slice(8));
    } catch (error) {
      return "";
    }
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
      const next = dataState === "ready" ? panel : "unavailable";
      ctx.navigate(viewForPanel(next), { replace: true });
    });
    ctx.navigate(viewForPanel("loading"));
  };

  const availableLevels = (node) =>
    LEVELS.filter(
      (value) => Array.isArray(node.answers[value]) && node.answers[value].length,
    );

  const effectiveLevel = (node) => {
    const available = availableLevels(node);
    return available.includes(level) ? level : available[0] || "deep";
  };

  const levelChips = (node) => {
    const available = availableLevels(node);
    const selected = effectiveLevel(node);
    if (!available.length) {
      return "";
    }
    return `
      <div class="chips" role="group" aria-label="Answer depth">
        ${available.map(
          (value) => `
            <button type="button" class="chip experience-action" data-experience-action="level:${value}" aria-pressed="${value === selected}">${LEVEL_LABELS[value]}</button>
          `,
        ).join("")}
      </div>
    `;
  };

  const blockHtml = (block) => {
    if (block.type === "ul") {
      return `<ul class="experience-list">${block.items
        .map((item) => `<li>${inline(item)}</li>`)
        .join("")}</ul>`;
    }
    if (block.type === "h3" || block.type === "h4") {
      return `<div class="section-label">${inline(block.text)}</div>`;
    }
    return `<p class="experience-copy">${inline(block.text)}</p>`;
  };

  const answerHtml = (node) => {
    const answer =
      node.answers[effectiveLevel(node)] || node.answers.deep || [];
    if (!answer.length) {
      return `<p class="experience-copy">No answer is available at this level yet.</p>`;
    }
    return answer.map(blockHtml).join("");
  };

  const relatedHtml = (node) => {
    const current = effectiveLevel(node);
    const children = node.children
      .map((childId) => nodes[childId])
      .filter(
        (child) =>
          child &&
          Array.isArray(child.answers[current]) &&
          child.answers[current].length,
      );
    if (!children.length) {
      return "";
    }
    const label = node.id === "studio" ? "The four figures" : "Related ideas";
    return `
      <div class="section-label">${label}</div>
      <div class="chips">
        ${children
          .map(
            (child) => `
              <button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(child.id))}">${escapeHtml(child.label)}</button>
            `,
          )
          .join("")}
      </div>
    `;
  };

  const linksHtml = (node) => {
    if (!node.links.length) {
      return "";
    }
    return `
      <div class="section-label">Continue</div>
      <div class="detail-links">
        ${node.links
          .map(
            (link) => `
              <a class="detail-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>
            `,
          )
          .join("")}
      </div>
    `;
  };

  const actionsHtml = (node) => {
    if (!node.actions.length) {
      return "";
    }
    const buttons = node.actions.filter(
      (item) =>
        item.action &&
        !(node.next === "overview" && item.action === "overview"),
    );
    const links = node.actions.filter((item) => item.url);
    return `
      ${
        buttons.length
          ? `<div class="chips">
              ${buttons
                .map(
                  (item) => `
                    <button type="button" class="chip experience-action" data-experience-action="${escapeHtml(item.action)}">${escapeHtml(item.label)}</button>
                  `,
                )
                .join("")}
            </div>`
          : ""
      }
      ${
        links.length
          ? `<div class="detail-links">
              ${links
                .map(
                  (item) => `
                    <a class="detail-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a>
                  `,
                )
                .join("")}
            </div>`
          : ""
      }
    `;
  };

  const nextHtml = (node) => {
    const chips = [];
    if (node.next === "overview") {
      chips.push(
        `<button type="button" class="chip chip-primary experience-action" data-experience-action="overview">Back to overview →</button>`,
      );
    } else if (node.next && nodes && nodes[node.next]) {
      const target = nodes[node.next];
      chips.push(
        `<button type="button" class="chip chip-primary experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(target.id))}">Next: ${escapeHtml(target.title)} →</button>`,
      );
    }
    if (node.id !== "studio" && node.next !== "overview") {
      chips.push(
        `<button type="button" class="chip experience-action" data-experience-action="overview">All four figures</button>`,
      );
    }
    if (tour.interrupted >= 0 && !tour.active) {
      chips.push(
        `<button type="button" class="chip experience-action" data-experience-action="tour:resume">Resume tour</button>`,
      );
    }
    if (!chips.length) {
      return "";
    }
    return `<div class="chips tour-next">${chips.join("")}</div>`;
  };

  const renderLoading = () => ({
    html: `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">Loading Lodolite tour</div>
      <p class="experience-copy">Fetching the guide…</p>
    `,
    accessory: "web-apps",
    avatar: "web-apps",
  });

  const renderUnavailable = () => ({
    html: `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">Lodolite tour is offline</div>
      <p class="experience-copy">I couldn't load the tour just now. You can still play SeekDepth.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="retry">Try again</button>
        <button type="button" class="chip experience-action" data-experience-action="play-seekdepth">Play SeekDepth</button>
        <button type="button" class="chip experience-action" data-experience-action="topics">Network catalogue</button>
      </div>
    `,
    accessory: "web-apps",
    avatar: "web-apps",
  });

  const renderTourNode = (panel) => {
    if (dataState === "error") {
      return renderUnavailable();
    }
    if (dataState !== "ready" || !nodes) {
      return renderLoading();
    }
    const id =
      panel === "studio" || panel === "closing"
        ? panel
        : decodeNodeId(panel);
    const node = nodes[id] || nodes[startNode];
    if (!node) {
      return renderUnavailable();
    }
    if (id === "studio") {
      dispatchScene({ mode: "overview" });
    } else if (node.model) {
      dispatchScene({ mode: "focus", figure: node.model });
    } else if (sceneFigure) {
      dispatchScene({ mode: "focus", figure: sceneFigure });
    } else {
      dispatchScene({ mode: "overview" });
    }
    return {
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">${escapeHtml(node.title)}</div>
        ${levelChips(node)}
        ${answerHtml(node)}
        ${nextHtml(node)}
        ${relatedHtml(node)}
        ${linksHtml(node)}
        ${actionsHtml(node)}
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    };
  };

  const tourPanelFor = (index) =>
    index < 0 ? "tour:welcome" : `tour:stop:${index}`;
  const tourStopAt = (index) => {
    if (!onboarding) {
      return null;
    }
    if (index < 0) {
      return onboarding.welcome;
    }
    return onboarding.stops[index] || null;
  };
  const tourIndexFromPanel = (panel) => {
    if (panel === "tour:welcome") {
      return -1;
    }
    const match = /^tour:stop:(\d+)$/.exec(panel);
    return match ? Number(match[1]) : null;
  };

  const scheduleTour = () => {
    clearTourTimer();
    if (
      !tour.active ||
      tour.paused ||
      !tour.autoplay ||
      currentPanel !== tourPanelFor(tour.index)
    ) {
      return;
    }
    const wait = Math.max(400, Math.round(tour.remaining));
    tour.deadline = Date.now() + wait;
    tour.timer = window.setTimeout(() => {
      tour.timer = 0;
      advanceTour(false);
    }, wait);
  };

  const advanceTour = (manual) => {
    if (!tour.active) {
      return;
    }
    const wasPaused = tour.paused;
    clearTourTimer();
    const next = tour.index + 1;
    if (!onboarding || next >= onboarding.stops.length) {
      finishTour();
      return;
    }
    const entry = onboarding.stops[next];
    tour.index = next;
    tour.remaining = entry.duration;
    tour.paused = wasPaused;
    tour.deadline = 0;
    dispatchScene({ mode: "focus", figure: entry.figure });
    ctx.navigate(viewForPanel(tourPanelFor(next)));
    if (!tour.paused) {
      scheduleTour();
    }
  };

  const startTour = () => {
    if (!onboarding) {
      return false;
    }
    tourStarted = true;
    clearTourTimer();
    tour.active = true;
    tour.index = -1;
    tour.paused = false;
    tour.autoplay = !reducedMotion();
    tour.remaining = onboarding.welcome.duration;
    tour.deadline = 0;
    tour.interrupted = -1;
    overviewReturning = false;
    dispatchScene({ mode: "emblem" });
    ctx.navigate(viewForPanel("tour:welcome"), { reset: true });
    scheduleTour();
    return true;
  };

  const startTourAt = (index) => {
    if (!onboarding) {
      return;
    }
    const entry = tourStopAt(index);
    if (!entry) {
      startTour();
      return;
    }
    const wasPaused = tour.paused;
    clearTourTimer();
    tour.active = true;
    tour.index = index;
    tour.paused = wasPaused;
    tour.autoplay = true;
    tour.remaining = entry.duration;
    tour.deadline = 0;
    tour.interrupted = -1;
    dispatchScene(
      index < 0
        ? { mode: "emblem" }
        : { mode: "focus", figure: entry.figure },
    );
    ctx.navigate(viewForPanel(tourPanelFor(index)));
    if (!tour.paused) {
      scheduleTour();
    }
  };

  const finishTour = () => {
    clearTourTimer();
    tour.active = false;
    tour.paused = false;
    tour.autoplay = false;
    tour.deadline = 0;
    tour.interrupted = -1;
    tourStarted = true;
    overviewReturning = false;
    markSeen();
    dispatchScene({ mode: "overview" });
    ctx.navigate(viewForPanel("tour:overview"), { reset: true });
  };

  const showOverview = (seen) => {
    clearTourTimer();
    tour.active = false;
    tour.paused = false;
    tour.autoplay = false;
    tour.deadline = 0;
    tour.interrupted = -1;
    tourStarted = true;
    if (seen) {
      markSeen();
    }
    dispatchScene({ mode: "overview" });
    ctx.navigate(viewForPanel("tour:overview"), { reset: true });
  };

  const rerenderTour = () => {
    if (!tour.active) {
      return;
    }
    ctx.navigate(viewForPanel(currentPanel), { replace: true });
    if (!tour.paused && tour.autoplay) {
      scheduleTour();
    }
  };

  const pauseTour = () => {
    if (!tour.active || tour.paused) {
      return;
    }
    const now = Date.now();
    tour.remaining = tour.deadline
      ? Math.max(400, tour.deadline - now)
      : tour.remaining;
    tour.paused = true;
    tour.deadline = 0;
    clearTourTimer();
    rerenderTour();
  };

  const playTour = () => {
    if (!tour.active) {
      startTour();
      return;
    }
    tour.paused = false;
    tour.autoplay = true;
    tour.deadline = 0;
    rerenderTour();
  };

  const openFigure = (figure) => {
    const id = FIGURE_NODES[figure];
    if (!id) {
      return;
    }
    const stopIndex = onboarding
      ? onboarding.stops.findIndex((entry) => entry.figure === figure)
      : -1;
    const wasActive = tour.active;
    if (wasActive) {
      stopTour();
      if (stopIndex >= 0) {
        tour.interrupted = stopIndex;
      }
    }
    if (ctx.isDismissed && ctx.isDismissed()) {
      if (typeof ctx.showAssistant === "function") {
        ctx.showAssistant();
      }
    }
    openWithData(nodePanel(id));
  };

  const isDismissed = () => !!(ctx.isDismissed && ctx.isDismissed());

  const openProjectEmbed = (project) => {
    if (!project) {
      return false;
    }
    launchingEmbed = true;
    try {
      ctx.openGameFrame({
        url: project.embed.url,
        title: project.embed.title,
        embed: "lodolite",
        autostart: project.embed.autostart !== false,
        allow: project.embed.allow || "",
      });
    } catch (error) {
      console.warn("Lodolite project embed failed", error);
    } finally {
      launchingEmbed = false;
    }
    return true;
  };

  const cancelTourForProjects = () => {
    clearTourTimer();
    tour.active = false;
    tour.paused = false;
    tour.autoplay = false;
    tour.deadline = 0;
    tour.interrupted = -1;
    tourStarted = true;
    overviewReturning = false;
    markSeen();
  };

  const requestMode = (detail) => {
    try {
      window.dispatchEvent(
        new CustomEvent("lodolite:show-mode", { detail }),
      );
    } catch (error) {}
  };

  const navigateToProject = (id) => {
    if (!id) {
      return;
    }
    const token = ++projectToken;
    const navigate = (list) => {
      if (token !== projectToken || pageMode !== "projects") {
        return;
      }
      if (pendingProjectId === id) {
        pendingProjectId = "";
      }
      if (list && projectsById[id]) {
        ctx.navigate(viewForPanel(projectPanel(id)));
      } else {
        ctx.navigate(viewForPanel("projects"));
      }
    };
    if (projectsDataState === "ready") {
      if (projectsById[id]) {
        ctx.navigate(viewForPanel(projectPanel(id)));
      } else {
        ctx.navigate(viewForPanel("projects"));
      }
      return;
    }
    if (projectsDataState === "error") {
      ctx.navigate(viewForPanel("projects"));
      return;
    }
    pendingProjectId = id;
    ensureProjects().then(navigate);
    ctx.navigate(viewForPanel("projects"), { replace: true });
  };

  const onModeEvent = (event) => {
    const detail = event && event.detail ? event.detail : {};
    const mode = detail.mode === "projects" ? "projects" : "figures";
    const changed = pageMode !== mode;
    pageMode = mode;
    if (changed) {
      syncedModel = "";
      syncedScene = "";
    }
    if (mode === "projects") {
      cancelTourForProjects();
      projectToken += 1;
      pendingProjectId = "";
      if (!isDismissed() && currentPanel !== "projects") {
        ensureProjects();
        ctx.navigate(viewForPanel("projects"), { replace: true });
      }
      return;
    }
    pendingProjectId = "";
    if (
      !isDismissed() &&
      (currentPanel === "projects" || currentPanel.startsWith("project:"))
    ) {
      if (onboarding) {
        showOverview(false);
      } else {
        ctx.navigate(homeView, { reset: true });
      }
    }
  };

  const onProjectEvent = (event) => {
    const detail = event && event.detail ? event.detail : {};
    const id = asText(detail.id);
    if (!id) {
      return;
    }
    if (pageMode !== "projects") {
      pageMode = "projects";
      syncedModel = "";
      syncedScene = "";
      cancelTourForProjects();
    }
    if (isDismissed()) {
      if (typeof ctx.showAssistant === "function") {
        ctx.showAssistant();
      }
    }
    navigateToProject(id);
  };

  let sceneListening = false;
  const onSceneSelect = (event) => {
    const figure = event && event.detail && event.detail.figure;
    if (typeof figure === "string" && FIGURE_NODES[figure]) {
      openFigure(figure);
    }
  };
  const onEmbedProjectEvent = (event) => {
    const detail = event && event.detail ? event.detail : {};
    const id = asText(detail.id);
    if (!id || pageMode !== "projects") {
      return;
    }
    const launch = () => {
      if (pageMode !== "projects") {
        return;
      }
      const project = projectsById[id];
      if (project) {
        openProjectEmbed(project);
      }
    };
    if (projectsDataState === "ready") {
      launch();
      return;
    }
    ensureProjects().then(launch);
  };
  const listenForScene = () => {
    if (sceneListening) {
      return;
    }
    sceneListening = true;
    window.addEventListener("lodolite:select", onSceneSelect);
    window.addEventListener("lodolite:mode", onModeEvent);
    window.addEventListener("lodolite:project", onProjectEvent);
    window.addEventListener("lodolite:embed-project", onEmbedProjectEvent);
    window.addEventListener("lodolite:catalogue", () => {
      if (tour.active) {
        pauseTour();
      }
      if (ctx.isDismissed && ctx.isDismissed()) {
        if (typeof ctx.showAssistant === "function") {
          ctx.showAssistant();
        }
      }
      ctx.openNetwork();
    });
    document.addEventListener("visibilitychange", () => {
      if (!tour.active) {
        return;
      }
      if (document.hidden) {
        if (tour.timer) {
          tour.remaining = Math.max(
            400,
            tour.deadline - Date.now(),
          );
          clearTourTimer();
          tour.deadline = 0;
        }
      } else if (!tour.paused && tour.autoplay) {
        rerenderTour();
      }
    });
  };

  const tourFillStyle = () => {
    const entry = tourStopAt(tour.index);
    const total = entry && entry.duration ? entry.duration : 6000;
    const remaining = Math.max(
      0,
      Math.min(total, Number.isFinite(tour.remaining) ? tour.remaining : total),
    );
    const elapsed = Math.max(0, total - remaining);
    const running = tour.active && tour.autoplay && !tour.paused;
    return `style="--tour-duration:${total}ms;--tour-delay:-${elapsed}ms;--tour-state:${running ? "running" : "paused"}"`;
  };

  const tourControls = () => {
    if (!tour.active) {
      return "";
    }
    const paused = tour.paused;
    const playing = tour.autoplay && !tour.paused;
    const nextLabel =
      tour.index + 1 >= (onboarding ? onboarding.stops.length : 0)
        ? "See all four"
        : "Next";
    return `
      <div class="chips tour-controls">
        ${
          playing
            ? `<button type="button" class="chip experience-action" data-experience-action="tour:pause">Pause</button>`
            : `<button type="button" class="chip experience-action" data-experience-action="tour:play">${paused ? "Resume" : "Play tour"}</button>`
        }
        <button type="button" class="chip chip-timer experience-action" data-experience-action="tour:next" ${tourFillStyle()}><span class="chip-label">${nextLabel}</span></button>
        <button type="button" class="chip experience-action" data-experience-action="tour:skip">Skip tour</button>
      </div>
    `;
  };

  const renderTourCard = (index) => {
    if (!onboarding) {
      return null;
    }
    const entry = tourStopAt(index);
    if (!entry) {
      return renderOverview();
    }
    if (index < 0) {
      dispatchScene({ mode: "emblem" });
    } else {
      dispatchScene({ mode: "focus", figure: entry.figure });
    }
    return {
      html: `
        <div class="prompt">${escapeHtml(entry.title || "Lodolite Studio")}</div>
        <div class="section-label">${escapeHtml(entry.position || "")}</div>
        <p class="experience-copy">${inline(entry.text)}</p>
        ${tourControls()}
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    };
  };

  const renderOverview = () => {
    if (!onboarding) {
      return render("home");
    }
    const seen = overviewReturning;
    const figures = [
      ["gem", "The Crystal"],
      ["human", "The Human"],
      ["chip", "The Chip"],
      ["buddha", "The Agent"],
    ]
      .filter(([figure]) => nodes && nodes[FIGURE_NODES[figure]])
      .map(([figure]) => {
        const node = nodes[FIGURE_NODES[figure]];
        return `<button type="button" class="chip experience-action" data-experience-action="node:${escapeHtml(encodeURIComponent(node.id))}">${escapeHtml(node.title)}</button>`;
      })
      .join("");
    return {
      html: `
        <div class="prompt">${escapeHtml(onboarding.overview.title)}</div>
        <p class="experience-copy">${escapeHtml(seen ? onboarding.overview.returning : onboarding.overview.text)}</p>
        <div class="chips">
          <button type="button" class="chip chip-primary experience-action" data-experience-action="story">Explore the ideas</button>
          <button type="button" class="chip experience-action" data-experience-action="projects">Explore Lodolite projects</button>
          <button type="button" class="chip experience-action" data-experience-action="topics">Network catalogue</button>
          <button type="button" class="chip experience-action" data-experience-action="play-seekdepth">Play a game</button>
          <button type="button" class="chip experience-action" data-experience-action="dismiss">Explore on my own</button>
        </div>
        <div class="section-label">Or choose a figure</div>
        <div class="chips">${figures}</div>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="tour:replay">Replay introduction</button>
        </div>
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    };
  };

  const renderProjectsLoading = () => ({
    html: `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">Loading projects</div>
      <p class="experience-copy">Fetching the project cards…</p>
    `,
    accessory: "web-apps",
    avatar: "web-apps",
  });

  const renderProjectsUnavailable = () => ({
    html: `
      <button type="button" class="back" data-action="back">← Back</button>
      <div class="prompt">Projects are offline</div>
      <p class="experience-copy">I couldn't load the Lodolite projects just now. You can still browse the network catalogue or return to the four figures.</p>
      <div class="chips">
        <button type="button" class="chip chip-primary experience-action" data-experience-action="projects-retry">Try again</button>
        <button type="button" class="chip experience-action" data-experience-action="projects">All four projects</button>
        <button type="button" class="chip experience-action" data-experience-action="topics">Network catalogue</button>
        <button type="button" class="chip experience-action" data-experience-action="show-figures">The four figures</button>
      </div>
    `,
    accessory: "web-apps",
    avatar: "web-apps",
  });

  const renderProjectsOverview = () => {
    if (
      projectsDataState === "error" ||
      (projectsDataState === "ready" && !projectsOrder.length)
    ) {
      return renderProjectsUnavailable();
    }
    if (projectsDataState !== "ready") {
      ensureProjects().then(() => {
        if (currentPanel === "projects") {
          ctx.navigate(viewForPanel("projects"), { replace: true });
        }
      });
      return renderProjectsLoading();
    }
    dispatchScene({ mode: "overview" });
    const title = projectsMeta.title || "Lodolite projects";
    const lede =
      projectsMeta.lede ||
      "Four working seams where the ideas meet the machine.";
    const chips = projectsOrder
      .map(
        (project) => `
          <button type="button" class="chip experience-action" data-experience-action="project:${escapeHtml(encodeURIComponent(project.id))}">${escapeHtml(project.title)}</button>
        `,
      )
      .join("");
    return {
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">${escapeHtml(title)}</div>
        <p class="experience-copy">${escapeHtml(lede)}</p>
        <p class="experience-copy">Choose a project. INDEX will narrate; the card moves to the stage.</p>
        <div class="chips">${chips}</div>
        <div class="chips">
          <button type="button" class="chip experience-action" data-experience-action="show-figures">The four figures</button>
        </div>
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    };
  };

  const nextProject = (project) => {
    if (projectsOrder.length < 2) {
      return null;
    }
    const index = projectsOrder.findIndex((item) => item.id === project.id);
    if (index < 0) {
      return null;
    }
    return projectsOrder[(index + 1) % projectsOrder.length];
  };

  const renderProjectPanel = (panel) => {
    const id = decodeProjectId(panel);
    if (projectsDataState === "error") {
      return renderProjectsUnavailable();
    }
    if (projectsDataState !== "ready") {
      ensureProjects().then(() => {
        if (currentPanel === panel) {
          ctx.navigate(viewForPanel(panel), { replace: true });
        }
      });
      return renderProjectsLoading();
    }
    const project = id ? projectsById[id] : null;
    if (!project) {
      return renderProjectsOverview();
    }
    dispatchScene({ mode: "focus", figure: project.slot });
    const node = { id: `project:${project.id}`, answers: project.answers };
    const kindSeam = [project.kind, project.seam]
      .filter(Boolean)
      .map((value) => escapeHtml(value))
      .join(" · ");
    const stats = project.stats.length
      ? `<p class="detail-tldr">${project.stats
          .map(
            (stat) =>
              `${escapeHtml(stat.label)}: ${escapeHtml(stat.value)}`,
          )
          .join(" · ")}</p>`
      : "";
    const tags = project.tags.length
      ? `<div class="tech">${project.tags
          .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
          .join("")}</div>`
      : "";
    const secondaryLinks = project.links
      .map(
        (link) => `
          <a class="detail-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>
        `,
      )
      .join("");
    const links = `
      <div class="detail-links">
        <button type="button" class="detail-link primary experience-action" data-experience-action="embed:${escapeHtml(encodeURIComponent(project.id))}">In Browser</button>
        <a class="detail-link" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a>
        ${secondaryLinks}
      </div>
    `;
    const next = nextProject(project);
    const nextChips = [
      next
        ? `<button type="button" class="chip chip-primary experience-action" data-experience-action="project:${escapeHtml(encodeURIComponent(next.id))}">Next: ${escapeHtml(next.title)} →</button>`
        : "",
      `<button type="button" class="chip experience-action" data-experience-action="projects">All four projects</button>`,
      `<button type="button" class="chip experience-action" data-experience-action="show-figures">The four figures</button>`,
    ]
      .filter(Boolean)
      .join("");
    return {
      html: `
        <button type="button" class="back" data-action="back">← Back</button>
        <div class="prompt">${escapeHtml(project.title)}</div>
        ${kindSeam ? `<p class="topic-summary">${kindSeam}</p>` : ""}
        ${project.summary ? `<p class="experience-copy">${escapeHtml(project.summary)}</p>` : ""}
        ${levelChips(node)}
        ${answerHtml(node)}
        ${stats}
        ${tags}
        ${links}
        ${project.note ? `<p class="detail-tldr">${escapeHtml(project.note)}</p>` : ""}
        <div class="chips tour-next">${nextChips}</div>
      `,
      accessory: "web-apps",
      avatar: "web-apps",
    };
  };

  const render = (panel) => {
    currentPanel = panel;
    if (panel === "projects") {
      return renderProjectsOverview();
    }
    if (panel.startsWith("project:")) {
      return renderProjectPanel(panel);
    }
    if (panel === "tour:overview") {
      return renderOverview();
    }
    const tourIndex = tourIndexFromPanel(panel);
    if (tourIndex !== null) {
      return renderTourCard(tourIndex) || renderOverview();
    }
    if (panel === "home") {
      if (stage === "greeting") {
        return {
          html: `
            <div class="prompt">Hi, I'm <strong>INDEX</strong>.<br>I'll be your <strong>Agentic Guide</strong> today.</div>
            <div class="chips" style="margin-top: 10px">
              <button type="button" class="chip experience-action" data-experience-action="invite">Next</button>
            </div>
          `,
          accessory: "web-apps",
          avatar: "web-apps",
        };
      }
      return {
        html: `
          <div class="prompt">What would you like to explore?</div>
          <div class="chips" style="margin-top: 10px">
            <button type="button" class="chip experience-action" data-experience-action="story">Explore the ideas</button>
            <button type="button" class="chip experience-action" data-experience-action="projects">Explore Lodolite projects</button>
            <button type="button" class="chip experience-action" data-experience-action="play-seekdepth">Play a game</button>
            <button type="button" class="chip experience-action" data-experience-action="topics">Network catalogue</button>
          </div>
        `,
        accessory: "web-apps",
        avatar: "web-apps",
      };
    }
    if (panel === "loading") {
      return renderLoading();
    }
    if (panel === "unavailable") {
      return renderUnavailable();
    }
    if (
      panel === "studio" ||
      panel === "closing" ||
      panel.startsWith("node:")
    ) {
      return renderTourNode(panel);
    }
    return render("home");
  };

  const onAction = (action) => {
    if (action === "tour:pause") {
      pauseTour();
      return true;
    }
    if (action === "tour:play") {
      playTour();
      return true;
    }
    if (action === "tour:next") {
      if (tour.active) {
        advanceTour(true);
      } else {
        startTourAt(tour.interrupted >= 0 ? tour.interrupted : 0);
      }
      return true;
    }
    if (action === "tour:skip") {
      finishTour();
      return true;
    }
    if (action === "tour:replay") {
      tour.interrupted = -1;
      startTour();
      return true;
    }
    if (action === "tour:resume") {
      const index = tour.interrupted >= 0 ? tour.interrupted : 0;
      startTourAt(index);
      return true;
    }
    if (action === "overview") {
      showOverview(true);
      return true;
    }
    if (action === "dismiss") {
      markSeen();
      tourStarted = true;
      clearTourTimer();
      tour.active = false;
      tour.paused = false;
      tour.autoplay = false;
      tour.deadline = 0;
      tour.interrupted = -1;
      dispatchScene({ mode: "overview" });
      if (onboarding) {
        ctx.navigate(viewForPanel("tour:overview"), { reset: true });
      }
      ctx.hideAssistant();
      return true;
    }
    if (action === "invite") {
      stage = "invite";
      ctx.navigate(inviteView);
      return true;
    }
    if (action === "story") {
      syncedModel = "";
      stopTour();
      openWithData("studio");
      return true;
    }
    if (action === "play-seekdepth") {
      ctx.openGameFrame(EMBED_PROJECTS["seekdepth-game"]);
      return true;
    }
    if (action === "open-cde") {
      ctx.openGameFrame({
        url: "https://cde.seekdepth.org/",
        title: "Compiled Domain Expertise",
        embed: "lodolite",
        params: {
          index_nested: "lodolite",
          index_walkthrough: "1",
        },
      });
      return true;
    }
    if (action === "topics") {
      ctx.openNetwork();
      return true;
    }
    if (action === "projects" || action === "sections") {
      if (pageMode !== "projects") {
        requestMode({ mode: "projects" });
        return true;
      }
      ensureProjects();
      ctx.navigate(viewForPanel("projects"));
      return true;
    }
    if (action === "show-figures") {
      if (pageMode !== "figures") {
        requestMode({ mode: "figures" });
        return true;
      }
      if (onboarding) {
        showOverview(false);
      } else {
        syncedModel = "";
        ctx.navigate(homeView, { reset: true });
      }
      return true;
    }
    if (action.startsWith("project:")) {
      let id = "";
      try {
        id = decodeURIComponent(action.slice(8));
      } catch (error) {
        return true;
      }
      if (!id) {
        return true;
      }
      if (projectsDataState === "ready" && !projectsById[id]) {
        return true;
      }
      if (pageMode !== "projects") {
        requestMode({ mode: "projects", id });
        return true;
      }
      navigateToProject(id);
      return true;
    }
    if (action.startsWith("embed:")) {
      let id = "";
      try {
        id = decodeURIComponent(action.slice(6));
      } catch (error) {
        return true;
      }
      if (!id) {
        return true;
      }
      const launch = () => {
        const project = projectsById[id];
        if (project) {
          openProjectEmbed(project);
        }
      };
      if (projectsDataState === "ready") {
        launch();
        return true;
      }
      ensureProjects().then(launch);
      return true;
    }
    if (action === "projects-retry") {
      projectsPromise = null;
      projectsDataState = "idle";
      projectsById = Object.create(null);
      projectsBySlot = Object.create(null);
      projectsOrder = [];
      projectsMeta = { title: "", lede: "" };
      pendingProjectId = "";
      projectToken += 1;
      const target = currentPanel.startsWith("project:")
        ? currentPanel
        : "projects";
      ensureProjects();
      ctx.navigate(viewForPanel(target), { replace: true });
      return true;
    }
    if (action === "retry") {
      dataPromise = null;
      dataState = "idle";
      nodes = null;
      onboarding = null;
      openWithData("studio");
      return true;
    }
    if (action === "home") {
      if (pageMode === "projects") {
        ensureProjects();
        ctx.navigate(viewForPanel("projects"), { reset: true });
        return true;
      }
      stage = "greeting";
      syncedModel = "";
      if (onboarding) {
        showOverview(false);
      } else {
        ctx.navigate(homeView, { reset: true });
      }
      return true;
    }
    if (action.startsWith("level:")) {
      const next = action.slice(6);
      if (!LEVELS.includes(next) || next === level) {
        return true;
      }
      level = next;
      saveLevel(level);
      if (
        currentPanel === "studio" ||
        currentPanel === "closing" ||
        currentPanel.startsWith("node:") ||
        currentPanel === "projects" ||
        currentPanel.startsWith("project:")
      ) {
        ctx.navigate(viewForPanel(currentPanel), { replace: true });
      }
      return true;
    }
    if (action.startsWith("node:")) {
      let id = "";
      try {
        id = decodeURIComponent(action.slice(5));
      } catch (error) {
        return true;
      }
      if (id) {
        stopTour();
        openWithData(nodePanel(id));
      }
      return true;
    }
    if (action === "studio") {
      openWithData("studio");
      return true;
    }
    if (action === "closing") {
      openWithData("closing");
      return true;
    }
    return false;
  };

  return {
    id: "lodolite-studio",
    defaultAvatar: "web-apps",
    openOnClick: true,
    open() {
      syncedModel = "";
      syncedScene = "";
      listenForScene();
      ensureProjects();
      pageMode = readPageMode();
      if (pageMode === "projects") {
        if (tour.active) {
          cancelTourForProjects();
        }
        const activeId = readPageProjectId();
        const token = ++projectToken;
        ensureProjects().then((list) => {
          if (token !== projectToken || pageMode !== "projects") {
            return;
          }
          if (list && activeId && projectsById[activeId]) {
            ctx.navigate(viewForPanel(projectPanel(activeId)), {
              reset: true,
            });
          } else {
            ctx.navigate(viewForPanel("projects"), { reset: true });
          }
        });
        return;
      }
      ensureData().then(() => {
        if (pageMode !== "figures") {
          return;
        }
        if (!onboarding) {
          if (dataState === "error") {
            ctx.navigate(viewForPanel("unavailable"), { reset: true });
            return;
          }
          stage = "greeting";
          ctx.navigate(homeView, { reset: true });
          return;
        }
        if (tour.active) {
          if (tourIndexFromPanel(currentPanel) !== null) {
            ctx.navigate(viewForPanel(currentPanel), { replace: true });
            if (!tour.paused && tour.autoplay) {
              scheduleTour();
            }
          } else {
            showOverview(false);
          }
          return;
        }
        if (readSeen() || tourStarted) {
          tourStarted = true;
          overviewReturning = readSeen() && !tour.active;
          showOverview(false);
          return;
        }
        startTour();
      });
    },
    render,
    onAction,
    onHide() {
      if (tour.active) {
        if (tour.deadline) {
          tour.remaining = Math.max(400, tour.deadline - Date.now());
        }
        tour.paused = true;
        tour.deadline = 0;
        clearTourTimer();
      }
      if (!launchingEmbed) {
        dispatchScene({ mode: "overview" });
      }
    },
    hideHome() {
      return true;
    },
    mount() {
      listenForScene();
      pageMode = readPageMode();
      ensureData();
      ensureProjects();
      ctx.blink();
    },
  };
}

