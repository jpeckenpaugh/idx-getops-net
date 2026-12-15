export function createExperience(ctx, siteConfig) {
  const { chip } = ctx;
  let projectsPromise = null;
  let projects = null;

  const homeView = {
    type: "experience",
    key: "livive:home",
    experienceId: "livive",
    panel: "home",
  };
  const viewForPanel = (panel) => ({
    type: "experience",
    key: `livive:${panel}`,
    experienceId: "livive",
    panel,
  });

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ensureProjects = () => {
    if (projects) {
      return Promise.resolve(projects);
    }
    if (!projectsPromise) {
      projectsPromise = fetch("/projects.json", { credentials: "omit" })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          projects =
            data && Array.isArray(data.projects) ? data.projects : [];
          return projects;
        })
        .catch(() => {
          projects = [];
          return projects;
        });
    }
    return projectsPromise;
  };

  const findCard = (key) => {
    const cards = document.querySelectorAll(
      ".card-item[data-project-key]",
    );
    for (const card of cards) {
      if (card.dataset.projectKey === key) {
        return card;
      }
    }
    return null;
  };

  const revealCard = (card, open) => {
    card.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
      inline: "center",
    });
    card.classList.add("idx-page-highlight");
    window.setTimeout(
      () => {
        card.classList.remove("idx-page-highlight");
        if (open) {
          card.click();
        }
      },
      reduceMotion ? 80 : 750,
    );
  };

  const findRail = (title) => {
    const wanted = String(title).toLowerCase();
    const rows = document.querySelectorAll(".category-row");
    for (const row of rows) {
      const heading = row.querySelector(".category-title");
      if (
        heading &&
        heading.textContent.trim().toLowerCase() === wanted
      ) {
        return row;
      }
    }
    return null;
  };

  const revealRail = (title) => {
    const rail = findRail(title);
    if (!rail) {
      return false;
    }
    rail.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    const first = rail.querySelector(".card-item");
    if (first) {
      first.classList.add("idx-page-highlight");
      window.setTimeout(
        () => first.classList.remove("idx-page-highlight"),
        1600,
      );
    }
    return true;
  };

  const resetBrowse = () => {
    const search = document.getElementById("search-input");
    if (search && search.value) {
      search.value = "";
      search.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const home = document.querySelector(
      '.nav-links button[data-filter="all"]',
    );
    if (home) {
      home.click();
    }
  };

  const clickFilter = (filter) => {
    const button =
      document.querySelector(
        `.nav-links button[data-filter="${filter}"]`,
      ) ||
      document.querySelector(
        `.accordion-cat-btn[data-filter="${filter}"]`,
      );
    if (button) {
      button.click();
      return true;
    }
    return false;
  };

  const withPage = (action) => {
    ctx.hideAssistant();
    window.setTimeout(action, 80);
  };

  const openProject = (query) => {
    const needle = String(query || "").trim().toLowerCase();
    if (!needle) {
      return Promise.resolve(false);
    }
    return ensureProjects().then((list) => {
      const project = list.find((item) => {
        const title = String(item.display_title || "").toLowerCase();
        const key = String(item.key || "").toLowerCase();
        const repo = String(item.repo || "").toLowerCase();
        return (
          title === needle ||
          key === needle ||
          repo === needle ||
          title.includes(needle) ||
          repo.includes(needle)
        );
      });
      if (!project) {
        return false;
      }
      resetBrowse();
      const attempt = (tries) => {
        const card = findCard(project.key);
        if (card) {
          withPage(() => revealCard(card, true));
          return;
        }
        if (tries > 0) {
          window.setTimeout(() => attempt(tries - 1), 220);
        }
      };
      window.setTimeout(() => attempt(5), 120);
      return true;
    });
  };

  const openRandom = () =>
    ensureProjects().then((list) => {
      const candidates = list.filter(
        (item) =>
          item &&
          item.key &&
          item.has_live_demo &&
          item.live_ok !== false,
      );
      if (!candidates.length) {
        return false;
      }
      const pick =
        candidates[Math.floor(Math.random() * candidates.length)];
      return openProject(pick.key);
    });

  const homePanel = () => `
    <div class="prompt">Ask INDEX</div>
    <p class="experience-copy">Livive is a catalog of live projects, experiments, and tools. I can take you to a rail, a category, or a specific project — and I'll open the card on the page for you.</p>
    <form class="experience-form" data-experience-form="find">
      <input class="experience-input" name="project" placeholder="Project name, e.g. Lumentera" autocomplete="off" aria-label="Project name" />
      <button class="chip experience-action" type="submit">Open it</button>
    </form>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="play">Something to play</button>
      <button type="button" class="chip experience-action" data-experience-action="rail:new">What's new</button>
      <button type="button" class="chip experience-action" data-experience-action="filter:games">Games</button>
      <button type="button" class="chip experience-action" data-experience-action="filter:ai">AI/ML</button>
      <button type="button" class="chip experience-action" data-experience-action="surprise">Surprise me</button>
      <button type="button" class="chip experience-action" data-experience-action="network">Other sites</button>
    </div>
  `;

  const notFoundPanel = () => `
    <button type="button" class="back" data-action="back">← Back</button>
    <div class="prompt">No match</div>
    <p class="experience-copy">I couldn't find that project. Try a title like <strong>Lumentera</strong>, or use the page search.</p>
    <div class="chips">
      <button type="button" class="chip experience-action" data-experience-action="home">Ask again</button>
      <button type="button" class="chip experience-action" data-experience-action="network">Other sites</button>
    </div>
  `;

  const render = (panel) => {
    if (panel === "home") {
      return { html: homePanel(), accessory: "web-apps", avatar: "web-apps" };
    }
    if (panel === "notfound") {
      return { html: notFoundPanel(), accessory: "web-apps", avatar: "web-apps" };
    }
    return null;
  };

  const onSubmit = (form) => {
    const input = form.querySelector("input");
    const query = input ? input.value.trim() : "";
    if (!query) {
      return;
    }
    openProject(query).then((found) => {
      if (!found) {
        ctx.navigate(viewForPanel("notfound"));
      }
    });
  };

  const onAction = (action) => {
    if (action === "home") {
      ctx.navigate(homeView, { reset: true });
      return;
    }
    if (action === "network") {
      ctx.openNetwork();
      return;
    }
    if (action === "dismiss") {
      ctx.hideAssistant();
      return;
    }
    if (action === "play") {
      withPage(() => {
        openRandom();
      });
      return;
    }
    if (action === "rail:new") {
      withPage(() => revealRail("Recently Updated"));
      return;
    }
    if (action === "filter:games") {
      withPage(() => {
        clickFilter("Games");
        window.setTimeout(() => revealRail("Games"), 450);
      });
      return;
    }
    if (action === "filter:ai") {
      withPage(() => {
        clickFilter("AI/ML Experiments");
        window.setTimeout(() => revealRail("AI/ML Experiments"), 450);
      });
      return;
    }
    if (action === "surprise") {
      withPage(() => {
        openRandom();
      });
    }
  };

  const mount = () => {
    ctx.blink();
    window.setTimeout(() => {
      if (ctx.isDismissed()) {
        return;
      }
      ctx.showGameNote(
        "I'm INDEX. I know this catalog. Want help finding something?",
        "Ask INDEX",
        () => ctx.navigate(homeView, { reset: true }),
        15000,
      );
    }, 2600);
  };

  return {
    id: "livive",
    defaultAvatar: "web-apps",
    homeLabel: "Ask INDEX",
    openOnClick: true,
    open() {
      ctx.navigate(homeView, { reset: true });
    },
    render,
    onSubmit,
    onAction,
    mount,
  };
}

