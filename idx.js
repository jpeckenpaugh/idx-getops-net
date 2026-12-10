(() => {
  if (window.__IDX_AGENT__ || document.getElementById("idx-agent")) {
    return;
  }

  const NETWORK_HOSTS = new Set([
    "getops.net",
    "getops.org",
    "livibe.org",
    "livibe.studio",
    "livive.net",
    "livive.org",
    "lodolite.net",
    "lodolite.studio",
    "seek-depth.net",
    "seekdepth.net",
    "seekdepth.org",
  ]);
  const SESSION_KEY = "idx-agent-greeted-v1";
  const PITCH_KEY = "idx-pitch-seen-v1";
  const CATALOG_URL = "https://idx.getops.net/idx-assistant.json?v=1";
  const HINT_COLOR = "#b45309";
  const HINT_RING = "rgba(180, 83, 9, .32)";
  const HINT_BG = "rgba(180, 83, 9, .08)";
  const HINT_SHADOW = "0 0 0 3px rgba(180, 83, 9, .12)";
  const GREETING =
    "Hello! I'm INDEX. Welcome to the SeekDepth Network — five properties across enterprise, education, and studio domains.";
  const PITCH =
    'Most of the Network is still taking shape, but <span class="idx-hint">livive.net</span> is live now with lots of apps, games, and learning experiences.';
  const TOPIC_PROMPT = "Hi there — which topic piques your interest?";

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (character) => {
      switch (character) {
        case "&":
          return "&amp;";
        case "<":
          return "&lt;";
        case ">":
          return "&gt;";
        case '"':
          return "&quot;";
        default:
          return "&#39;";
      }
    });

  const loadCatalog = () =>
    fetch(CATALOG_URL, { credentials: "omit" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);

  const chip = (attributes, label) => {
    const attrs = Object.entries(attributes)
      .map(([name, value]) => `data-${name}="${escapeHtml(value)}"`)
      .join(" ");
    return `<button type="button" class="chip" ${attrs}>${escapeHtml(label)}</button>`;
  };

  const projectHtml = (project) => `
    <a class="project" href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">
      <span class="project-title">${escapeHtml(project.title)}</span>
      ${project.live ? '<span class="live">Live</span>' : ""}
      <span class="project-desc">${escapeHtml(project.tagline)}</span>
    </a>
  `;

  const start = () => {
    if (document.getElementById("idx-agent")) {
      return;
    }
    window.__IDX_AGENT__ = true;

    const reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const transitionMs = reduceMotion ? 0 : 500;

    const host = document.createElement("div");
    host.id = "idx-agent";
    host.style.opacity = "0";
    host.style.transition = reduceMotion
      ? "none"
      : "opacity 500ms steps(10, end)";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          position: fixed;
          right: max(1rem, env(safe-area-inset-right));
          bottom: max(1rem, env(safe-area-inset-bottom));
          z-index: 999999;
          display: block;
          font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }
        .wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: .5rem;
        }
        .bubble {
          max-width: min(22rem, calc(100vw - 2rem));
          max-height: min(70vh, 32rem);
          overflow: auto;
          overscroll-behavior: contain;
          padding: .7rem .9rem;
          border: 1px solid #d1d5db;
          border-radius: .9rem;
          background: #fff;
          color: #111827;
          box-shadow: 0 12px 30px rgba(15, 23, 42, .18);
          font-size: .95rem;
          line-height: 1.4;
          opacity: 0;
          transition: opacity 500ms steps(10, end);
        }
        .bubble.is-visible {
          opacity: 1;
        }
        .bubble[hidden] {
          display: none;
        }
        .idx-hint {
          color: ${HINT_COLOR};
          font-weight: 600;
        }
        .prompt {
          margin: 0 0 .5rem;
          font-weight: 600;
        }
        .chips {
          display: flex;
          flex-wrap: wrap;
          gap: .35rem;
        }
        .chip {
          font: inherit;
          font-size: .82rem;
          line-height: 1.2;
          padding: .3rem .55rem;
          border: 1px solid #d1d5db;
          border-radius: 999px;
          background: #fff;
          color: #111827;
          cursor: pointer;
        }
        .chip:hover,
        .chip:focus-visible {
          border-color: #2563eb;
          color: #2563eb;
          outline: none;
        }
        .back {
          margin: 0 0 .4rem;
          padding: 0;
          border: 0;
          background: none;
          color: #2563eb;
          font: inherit;
          font-size: .8rem;
          cursor: pointer;
        }
        .section-label {
          margin: .6rem 0 .2rem;
          color: #6b7280;
          font-size: .7rem;
          font-weight: 600;
          letter-spacing: .06em;
          text-transform: uppercase;
        }
        .projects {
          display: grid;
          gap: .4rem;
          margin-top: .5rem;
        }
        .project {
          display: block;
          padding: .45rem .55rem;
          border: 1px solid #e5e7eb;
          border-radius: .55rem;
          background: #fff;
          color: inherit;
          text-decoration: none;
        }
        .project:hover,
        .project:focus-visible {
          border-color: #2563eb;
          outline: none;
        }
        .project-title {
          display: block;
          font-size: .9rem;
          font-weight: 600;
        }
        .project-desc {
          display: block;
          margin-top: .1rem;
          color: #6b7280;
          font-size: .78rem;
          line-height: 1.35;
        }
        .live {
          display: inline-block;
          margin-left: .35rem;
          padding: .05rem .35rem;
          border-radius: 999px;
          background: #dcfce7;
          color: #166534;
          font-size: .65rem;
          font-weight: 600;
          vertical-align: middle;
        }
        .mascot {
          width: 52px;
          height: 52px;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          filter: drop-shadow(0 6px 10px rgba(15, 23, 42, .2));
        }
        .mascot:focus-visible {
          outline: 2px solid #2563eb;
          outline-offset: 3px;
          border-radius: 50%;
        }
        svg {
          display: block;
          width: 100%;
          height: 100%;
        }
        @media (prefers-reduced-motion: reduce) {
          .bubble {
            transition: none;
          }
        }
      </style>
      <div class="wrap">
        <div class="bubble" role="status" aria-live="polite" hidden></div>
        <button class="mascot" type="button" aria-label="INDEX, network assistant">
          <svg viewBox="0 0 52 52" aria-hidden="true" focusable="false">
            <polygon points="26,2.5 49.5,26 26,49.5 2.5,26" fill="#c6cfdb"
              stroke="#a4b1c3" stroke-width="2" stroke-linejoin="round"></polygon>
            <circle cx="20" cy="26" r="2.6" fill="#0a0b0e"></circle>
            <circle cx="32" cy="26" r="2.6" fill="#0a0b0e"></circle>
          </svg>
        </button>
      </div>
    `;

    document.body.appendChild(host);
    window.requestAnimationFrame(() => {
      host.style.opacity = "1";
    });

    const bubble = shadow.querySelector(".bubble");
    const mascot = shadow.querySelector(".mascot");

    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (error) {}

    let pitchSeen = false;
    try {
      pitchSeen = localStorage.getItem(PITCH_KEY) === "1";
    } catch (error) {}

    let referrerHost = "";
    try {
      referrerHost = new URL(document.referrer)
        .hostname.toLowerCase()
        .replace(/^www\./, "");
    } catch (error) {}

    const fromNetwork = NETWORK_HOSTS.has(referrerHost);

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch (error) {}

    let pulse = null;
    let target = null;
    let hideTimer = 0;
    let pitchTimer = 0;
    let topicsTimer = 0;
    let hideFadeTimer = 0;
    let messageTimer = 0;
    let swapAnimation = null;
    let dismissed = false;
    let catalogPromise = null;
    let catalogData = null;

    const settlePulse = () => {
      if (pulse) {
        try {
          pulse.cancel();
        } catch (error) {}
        pulse = null;
      }
    };

    const highlightLiveSite = (shouldScroll) => {
      target = document.querySelector(
        'a.site[href="https://www.livive.net/"]',
      );
      if (!target) {
        return;
      }

      if (shouldScroll) {
        const rect = target.getBoundingClientRect();
        const offscreen = rect.bottom < 0 || rect.top > window.innerHeight;
        if (offscreen) {
          target.scrollIntoView({
            block: "nearest",
            behavior: reduceMotion ? "auto" : "smooth",
          });
        }
      }

      target.style.color = HINT_COLOR;
      target.style.borderColor = HINT_COLOR;
      target.style.background = HINT_BG;
      target.style.boxShadow = HINT_SHADOW;

      if (!reduceMotion && typeof target.animate === "function") {
        pulse = target.animate(
          [
            { boxShadow: HINT_SHADOW },
            { boxShadow: `0 0 0 7px ${HINT_RING}` },
            { boxShadow: HINT_SHADOW },
          ],
          { duration: 900, iterations: 3, easing: "ease-in-out" },
        );
      }
    };

    if (pitchSeen) {
      highlightLiveSite(false);
    }

    const ensureCatalog = () => {
      if (!catalogPromise) {
        catalogPromise = loadCatalog().then((catalog) => {
          if (catalog) {
            catalogData = catalog;
          } else {
            catalogPromise = null;
          }
          return catalog;
        });
      }
      return catalogPromise;
    };

    const topicMenuHtml = () => {
      if (!catalogData) {
        return "";
      }
      return `
        <div class="prompt">${TOPIC_PROMPT}</div>
        <div class="chips">
          ${catalogData.topics
            .map((topic) =>
              chip({ topic: topic.id }, topic.label),
            )
            .join("")}
        </div>
      `;
    };

    const topicHtml = (topicId) => {
      if (!catalogData) {
        return "";
      }
      const topic = catalogData.topics.find((item) => item.id === topicId);
      if (!topic) {
        return topicMenuHtml();
      }
      const subtopics = topic.subtopics
        .map((subtopic) =>
          chip(
            { topic: topic.id, subtopic: subtopic.id },
            subtopic.label,
          ),
        )
        .join("");
      const featured = topic.projects
        .map((id) => catalogData.projects[id])
        .filter(Boolean)
        .map(projectHtml)
        .join("");
      return `
        <button type="button" class="back" data-action="topics">← All topics</button>
        <div class="prompt">${escapeHtml(topic.label)}</div>
        <div class="chips">${subtopics}</div>
        ${
          featured
            ? `<div class="section-label">Featured</div><div class="projects">${featured}</div>`
            : ""
        }
      `;
    };

    const subtopicHtml = (topicId, subtopicId) => {
      if (!catalogData) {
        return "";
      }
      const topic = catalogData.topics.find((item) => item.id === topicId);
      const subtopic =
        topic &&
        topic.subtopics.find((item) => item.id === subtopicId);
      if (!topic || !subtopic) {
        return topicMenuHtml();
      }
      const projects = subtopic.projects
        .map((id) => catalogData.projects[id])
        .filter(Boolean)
        .map(projectHtml)
        .join("");
      return `
        <button type="button" class="back" data-action="topic" data-topic="${escapeHtml(topic.id)}">← ${escapeHtml(topic.label)}</button>
        <div class="prompt">${escapeHtml(topic.label)} · ${escapeHtml(subtopic.label)}</div>
        <div class="projects">${projects}</div>
      `;
    };

    const showBubble = (html) => {
      if (hideFadeTimer) {
        window.clearTimeout(hideFadeTimer);
        hideFadeTimer = 0;
      }
      bubble.innerHTML = html;
      bubble.hidden = false;
      void bubble.offsetWidth;
      bubble.classList.add("is-visible");
    };

    const swapBubble = (html, after) => {
      if (dismissed) {
        return;
      }
      const finish = () => {
        if (dismissed) {
          return;
        }
        bubble.innerHTML = html;
        void bubble.offsetWidth;
        bubble.classList.add("is-visible");
        if (after) {
          after();
        }
      };

      if (reduceMotion || typeof bubble.animate !== "function") {
        finish();
        return;
      }

      if (messageTimer) {
        window.clearTimeout(messageTimer);
        messageTimer = 0;
      }
      if (swapAnimation) {
        try {
          swapAnimation.cancel();
        } catch (error) {}
      }
      swapAnimation = bubble.animate(
        [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }],
        { duration: 500, easing: "steps(10, end)" },
      );
      messageTimer = window.setTimeout(finish, 250);
    };

    const hide = () => {
      if (dismissed) {
        return;
      }
      dismissed = true;
      if (pitchTimer) {
        window.clearTimeout(pitchTimer);
        pitchTimer = 0;
      }
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
        topicsTimer = 0;
      }
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      if (messageTimer) {
        window.clearTimeout(messageTimer);
        messageTimer = 0;
      }
      if (swapAnimation) {
        try {
          swapAnimation.cancel();
        } catch (error) {}
        swapAnimation = null;
      }
      settlePulse();
      bubble.classList.remove("is-visible");
      hideFadeTimer = window.setTimeout(() => {
        bubble.hidden = true;
      }, transitionMs);
    };

    const scheduleHide = () => {
      if (hideTimer) {
        window.clearTimeout(hideTimer);
      }
      hideTimer = window.setTimeout(hide, 12000);
    };

    const showTopics = () => {
      if (dismissed) {
        return;
      }
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      ensureCatalog().then((catalog) => {
        if (dismissed || !catalog) {
          return;
        }
        swapBubble(topicMenuHtml());
      });
    };

    const scheduleTopics = (delay) => {
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
      }
      topicsTimer = window.setTimeout(showTopics, delay);
    };

    const openAssistant = () => {
      dismissed = false;
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
      }
      if (pitchTimer) {
        window.clearTimeout(pitchTimer);
        pitchTimer = 0;
      }
      if (topicsTimer) {
        window.clearTimeout(topicsTimer);
        topicsTimer = 0;
      }
      ensureCatalog().then((catalog) => {
        if (dismissed) {
          return;
        }
        if (catalog) {
          showBubble(topicMenuHtml());
        } else {
          showBubble(GREETING);
          scheduleHide();
        }
      });
    };

    const toggleAssistant = () => {
      if (
        bubble.hidden ||
        !bubble.classList.contains("is-visible")
      ) {
        openAssistant();
      } else {
        hide();
      }
    };

    mascot.addEventListener("click", toggleAssistant);

    bubble.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button || !catalogData) {
        return;
      }
      const action = button.dataset.action;
      if (action === "topics") {
        swapBubble(topicMenuHtml());
        return;
      }
      if (action === "topic") {
        swapBubble(topicHtml(button.dataset.topic));
        return;
      }
      if (button.dataset.subtopic) {
        swapBubble(
          subtopicHtml(button.dataset.topic, button.dataset.subtopic),
        );
        return;
      }
      if (button.dataset.topic) {
        swapBubble(topicHtml(button.dataset.topic));
      }
    });

    if (seen || fromNetwork) {
      return;
    }

    showBubble(GREETING);
    scheduleHide();

    if (!pitchSeen) {
      pitchTimer = window.setTimeout(() => {
        if (dismissed) {
          return;
        }
        swapBubble(PITCH, () => {
          try {
            localStorage.setItem(PITCH_KEY, "1");
          } catch (error) {}
          highlightLiveSite(true);
          scheduleHide();
          scheduleTopics(1800);
        });
      }, 2500);
    } else {
      scheduleTopics(1200);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
