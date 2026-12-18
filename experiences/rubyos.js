export function createExperience(ctx, siteConfig) {
  const { escapeHtml } = ctx;
  const SITE_ID = "rubyos";
  const SITE_AVATAR =
    (siteConfig && siteConfig.defaultAvatar) || "web-apps";
  const SOURCE_URL = "https://github.com/Largo/rubyos";
  const SAMPLE_NAME = "hello.rb";
  const SAMPLE_PROGRAM = 'puts "Hello from RubyOS"';
  const SAMPLE_CODE = "cHV0cyAiSGVsbG8gZnJvbSBSdWJ5T1Mi";

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${SITE_ID}:${panel}`,
    experienceId: SITE_ID,
    panel,
  });
  const homeView = viewForPanel("home");

  const panels = new Set(["home", "inside", "controls", "limits", "share"]);

  const reduceMotion = () => {
    try {
      return (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch (error) {
      return false;
    }
  };

  const scrollIntoView = (node, block = "center") => {
    if (!node || typeof node.scrollIntoView !== "function") {
      return;
    }
    try {
      node.scrollIntoView({
        block,
        behavior: reduceMotion() ? "auto" : "smooth",
      });
    } catch (error) {
      try {
        node.scrollIntoView();
      } catch (fallbackError) {}
    }
  };

  const focusNode = (node) => {
    if (!node || typeof node.focus !== "function") {
      return;
    }
    try {
      node.focus({ preventScroll: true });
    } catch (error) {
      try {
        node.focus();
      } catch (fallbackError) {}
    }
  };

  const panelChips = (items) => `
    <div class="chips">
      ${items
        .map(
          (item) =>
            `<button type="button" class="chip experience-action" data-experience-action="${escapeHtml(item.action)}">${escapeHtml(item.label)}</button>`,
        )
        .join("\n      ")}
    </div>
  `;

  const back = `<button type="button" class="back" data-action="back">← Back</button>`;

  const homePanel = () => `
    <div class="prompt">RubyOS in the browser</div>
    <p class="experience-copy"><strong>RubyOS</strong> is an operating system written in Ruby. Here the same Ruby kernel and desktop are compiled to WebAssembly by Spinel, so a desktop, Ruby editor, live prompt, music player, and more run directly in this tab — with no emulator in between.</p>
    <p class="experience-copy">RubyOS is an independent project by Largo. This page is its browser build; INDEX is only a guide. <a class="detail-link" href="${SOURCE_URL}" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a></p>
    ${panelChips([
      { action: "focus-screen", label: "Focus screen" },
      { action: "fullscreen", label: "Full screen" },
      { action: "panel:inside", label: "What's inside?" },
      { action: "panel:controls", label: "Controls" },
      { action: "panel:limits", label: "Requirements & limits" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const insidePanel = () => `
    ${back}
    <div class="prompt">What's inside?</div>
    <p class="experience-copy">On a PC, RubyOS's kernel boots on x86-64. Here the same Ruby kernel is compiled to WebAssembly by Spinel and runs directly in your browser. It includes a desktop window manager, Code editor, live Ruby prompt, Files, Music, Paint, Notes, Clock, Calculator, System Monitor, Weather, Wire, and games.</p>
    <p class="experience-copy">The OS also has drivers for screen, keyboard, mouse, clock, sound, disk, and network. The page supplies the screen framebuffer and input events, keeps the disk in browser storage, and bridges network packets to web requests. Everything inside the desktop is drawn to one canvas.</p>
    <p class="experience-copy"><a class="detail-link primary" href="${SOURCE_URL}" target="_blank" rel="noopener noreferrer">github.com/Largo/rubyos ↗</a></p>
    ${panelChips([
      { action: "panel:controls", label: "Controls" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const controlsPanel = () => `
    ${back}
    <div class="prompt">Controls</div>
    <p class="experience-copy">Click the screen first, then use the mouse and keyboard. Double-click desktop icons to open apps. The page's <strong>Paste from my clipboard</strong> and <strong>Full screen</strong> buttons sit just below the screen.</p>
    <p class="experience-copy">In Code, <strong>F5</strong> runs the program and <strong>F8</strong> copies a share link. Copying inside RubyOS writes to your clipboard too. The first-run Welcome tour takes about a minute, and there are in-OS hints if you get stuck.</p>
    ${panelChips([
      { action: "focus-screen", label: "Focus screen" },
      { action: "fullscreen", label: "Full screen" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const limitsPanel = () => `
    ${back}
    <div class="prompt">Requirements & limits</div>
    <p class="experience-copy">RubyOS needs a recent browser with JSPI (<code>WebAssembly.Suspending</code>) and 64-bit WebAssembly memory. Chrome, Edge, and Firefox are the tested targets; if the browser can't run it, the page shows a message instead of the desktop.</p>
    <p class="experience-copy">Its disk lives in this browser's storage: files persist when you come back, but not across browsers, and two open tabs share and overwrite the same disk. Adding <code>?disk=new</code> to the address starts with a fresh disk and erases the stored one.</p>
    <p class="experience-copy">The network card is bridged by the page: RubyOS sends real packets and the page makes web requests for them, so only servers that allow cross-origin reads answer (the Weather app's does). Shared programs are shown in Code, never run automatically.</p>
    ${panelChips([
      { action: "panel:controls", label: "Controls" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const sharePanel = () => `
    ${back}
    <div class="prompt">Share a program</div>
    <p class="experience-copy">In Code, <strong>Share</strong> or <strong>F8</strong> builds a link that carries the program in the address after <code>#code=</code>. Opening the link shows the program in a new Code window under its name. It is <strong>not run</strong> and <strong>not saved</strong> — press <strong>F5</strong> to run it.</p>
    <p class="experience-copy">A sample is <code>${escapeHtml(SAMPLE_PROGRAM)}</code>. Opening it puts it in Code unsaved and unrun; press F5 to execute it. Share links are size-limited: about 16 KB when created, and the page refuses addresses over 48 KB.</p>
    ${panelChips([
      { action: "open-sample", label: "Open a sample in Code" },
      { action: "focus-screen", label: "Focus screen" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const render = (panel) => {
    let html = null;
    if (panel === "home") {
      html = homePanel();
    } else if (panel === "inside") {
      html = insidePanel();
    } else if (panel === "controls") {
      html = controlsPanel();
    } else if (panel === "limits") {
      html = limitsPanel();
    } else if (panel === "share") {
      html = sharePanel();
    }
    if (!html) {
      return null;
    }
    return { html, accessory: SITE_AVATAR, avatar: SITE_AVATAR };
  };

  const focusScreen = () => {
    const canvas = document.getElementById("screen");
    const stage = document.getElementById("stage") || canvas;
    if (!canvas && !stage) {
      return false;
    }
    ctx.hideAssistant();
    scrollIntoView(stage, "center");
    focusNode(canvas || stage);
    return true;
  };

  const openFullscreen = () => {
    const button = document.getElementById("fullscreen");
    if (button && typeof button.click === "function") {
      ctx.hideAssistant();
      button.click();
      return true;
    }
    const stage =
      document.getElementById("stage") || document.getElementById("screen");
    if (stage && typeof stage.requestFullscreen === "function") {
      ctx.hideAssistant();
      try {
        const request = stage.requestFullscreen();
        if (request && typeof request.catch === "function") {
          request.catch(() => {});
        }
      } catch (error) {}
      return true;
    }
    return false;
  };

  const openSample = () => {
    if (!window.location) {
      return false;
    }
    const fragment = `#code=${SAMPLE_CODE}&name=${encodeURIComponent(SAMPLE_NAME)}`;
    try {
      window.location.hash = fragment;
    } catch (error) {
      return false;
    }
    ctx.hideAssistant();
    return true;
  };

  const onAction = (action) => {
    if (!action) {
      return false;
    }
    if (action === "home") {
      ctx.navigate(homeView, { reset: true });
      return true;
    }
    if (action === "network") {
      ctx.openNetwork();
      return true;
    }
    if (action === "dismiss") {
      ctx.hideAssistant();
      return true;
    }
    if (action.startsWith("panel:")) {
      const panel = action.slice(6);
      if (!panels.has(panel)) {
        return false;
      }
      ctx.navigate(viewForPanel(panel));
      return true;
    }
    if (action === "focus-screen") {
      return focusScreen();
    }
    if (action === "fullscreen") {
      return openFullscreen();
    }
    if (action === "open-sample") {
      return openSample();
    }
    return false;
  };

  const mount = () => {
    ctx.blink();
  };

  return {
    id: SITE_ID,
    defaultAvatar: SITE_AVATAR,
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
