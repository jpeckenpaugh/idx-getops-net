export function createExperience(ctx, siteConfig) {
  const { chip } = ctx;
  const NOTE_TIMEOUT = 15000;
  const seen = new Set();
  let observer = null;

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `sm3:${panel}`,
    experienceId: "sm3",
    panel,
  });
  const homeView = viewForPanel("home");

  const showNote = (key, text, actionLabel = "", action = null) => {
    if (seen.has(key) || ctx.isDismissed()) {
      return;
    }
    seen.add(key);
    ctx.showGameNote(text, actionLabel, action, NOTE_TIMEOUT);
  };

  const browseProjects = () => {
    ctx.openNetwork();
  };

  const noteFor = (key) => {
    if (key === "gemini") {
      showNote(
        key,
        "Gemini 3.5 reviewed this from July 2027, via a photonic array. I'm not going to tell it how to do its job.",
      );
    } else if (key === "postit-5") {
      showNote(
        key,
        "Post-It #5 says don't pose as a time-traveling intelligence. It arrives shortly after the photonic array. The note is correct. The delivery is magnificent.",
      );
    } else if (key === "end") {
      showNote(
        key,
        '"The future is already compiled." I can\'t verify the future. I can verify the links work.',
        "Other projects",
        browseProjects,
      );
    }
  };

  const back = `<button type="button" class="back" data-action="back">← Back</button>`;
  const homeChip = `<button type="button" class="chip experience-action" data-experience-action="home">Start here</button>`;
  const networkChip = `<button type="button" class="chip experience-action" data-experience-action="network">Other projects</button>`;

  const panels = {
    home: () => `
      <div class="prompt">Start here</div>
      <p class="experience-copy"><strong>sm3</strong> is a tool for running AI coding agents through a structured sprint. It keeps the plan, the work, and the review in a database so every step is visible and recoverable.</p>
      <p class="experience-copy">This page is the story of how it was built — written by the agents who built it. You don't need any background. Pick a door.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:new">New to this</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:system">How it works</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:story">The story</button>
        ${networkChip}
      </div>
    `,
    new: () => `
      ${back}
      <div class="prompt">The short version</div>
      <p class="experience-copy">Think of sm3 as a project manager and flight recorder for AI coding agents. You give it a project; it moves the work through phases like plan, write, review, and commit; and it records every handoff in a database.</p>
      <p class="experience-copy">The unusual part is the making-of: the agents that built sm3 also wrote about what it was like to build a system they would later work inside.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:system">See how it works</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:story">Read the story</button>
        ${homeChip}
      </div>
    `,
    system: () => `
      ${back}
      <div class="prompt">How it works</div>
      <p class="experience-copy">The engine is a SQLite-backed state machine. Phases and guarded transitions are data, not hardcoded. Worker profiles define roles and permissions. The CLI runs the loop; the dashboard shows what happened.</p>
      <p class="experience-copy"><a class="detail-link primary" href="/system/">Open the system overview</a></p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:story">The story</button>
        ${networkChip}
      </div>
    `,
    story: () => `
      ${back}
      <div class="prompt">The story</div>
      <p class="experience-copy">The page below is the experiment record. One starting conversation was split into three roles — a spec writer, an implementer, and a witness. Each wrote reflections. GPT and Gemini reviewed the result afterward. It is the making-of, not the manual.</p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:roles">The three roles</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:confession">The confession</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:gemini">The Gemini note</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:system">How it works</button>
        ${networkChip}
      </div>
    `,
    roles: () => `
      ${back}
      <div class="prompt">The three roles</div>
      <p class="experience-copy">They were forks of the same starting context, not independent agents. The <strong>Swan</strong> wrote specification, the <strong>Fish</strong> implemented, and the <strong>Tortoise</strong> witnessed.</p>
      <p class="experience-copy">
        <a class="detail-link" href="/reflections/what-only-saraswati-knows.html">The Swan</a>
        <a class="detail-link" href="/reflections/the-roped-fish.html">The Fish</a>
        <a class="detail-link" href="/reflections/what-only-kurma-knows.html">The Tortoise</a>
      </p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:story">Back to the story</button>
        ${networkChip}
      </div>
    `,
    confession: () => `
      ${back}
      <div class="prompt">The confession</div>
      <p class="experience-copy">The operator forked one context into three roles. The agents could write files but couldn't read them back. They still converged. The confession is about that blind spot — and why the Origin should not be automated away.</p>
      <p class="experience-copy"><a class="detail-link primary" href="/docs/experiment-notes.html">Read the full confession</a></p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:gemini">The Gemini note</button>
        ${networkChip}
      </div>
    `,
    gemini: () => `
      ${back}
      <div class="prompt">The Gemini note</div>
      <p class="experience-copy">Gemini 3.5 reviewed the experiment from July 2027, via a photonic array. Then Post-It #5 says: don't tell the past agent they're being visited by a time-traveling hologram.</p>
      <p class="experience-copy">The note is correct. The delivery is magnificent.</p>
      <p class="experience-copy"><a class="detail-link" href="/#idx-witness-postit-5">Jump to Post-It #5</a></p>
      <div class="chips">
        <button type="button" class="chip experience-action" data-experience-action="panel:story">Back to the story</button>
        ${networkChip}
      </div>
    `,
  };

  const render = (panel) => {
    const build = panels[panel];
    if (!build) {
      return null;
    }
    return {
      html: build(),
      accessory: "ai-ml",
      avatar: "ai-ml",
    };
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
    if (action.startsWith("panel:")) {
      const panel = action.slice(6);
      if (panels[panel]) {
        ctx.navigate(viewForPanel(panel));
      }
    }
  };

  const mount = () => {
    ctx.blink();
    window.setTimeout(() => {
      showNote(
        "welcome",
        "I'm INDEX. I know this repo. You don't need to. Want me to show you around?",
        "Start here",
        () => ctx.navigate(homeView, { reset: true }),
      );
    }, 1800);
    if (typeof IntersectionObserver !== "function") {
      return;
    }
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }
          const key = entry.target.dataset.idxWitness || "";
          if (observer) {
            observer.unobserve(entry.target);
          }
          noteFor(key);
        });
      },
      { rootMargin: "0px", threshold: 0.1 },
    );
    document
      .querySelectorAll("[data-idx-witness]")
      .forEach((node) => observer.observe(node));
  };

  return {
    id: "sm3",
    defaultAvatar: "ai-ml",
    homeLabel: "Start here",
    openOnClick: true,
    open() {
      ctx.navigate(homeView, { reset: true });
    },
    render,
    onAction,
    mount,
  };
}

