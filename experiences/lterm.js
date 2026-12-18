export function createExperience(ctx, siteConfig) {
  const { escapeHtml } = ctx;
  const SITE_ID = "lterm";
  const SITE_AVATAR =
    (siteConfig && siteConfig.defaultAvatar) || "dev-tools";
  const SAFE_COMMANDS = new Set(["colors", "utf8", "top", "dmesg", "clear"]);
  const READY_WIDTH = 300;

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${SITE_ID}:${panel}`,
    experienceId: SITE_ID,
    panel,
  });
  const homeView = viewForPanel("home");
  const panels = new Set(["home", "inside", "display"]);

  const fireEvent = (node, type) => {
    if (!node || typeof node.dispatchEvent !== "function") {
      return;
    }
    let event = null;
    try {
      event = new Event(type, { bubbles: true });
    } catch (error) {
      try {
        event = document.createEvent("HTMLEvents");
        if (typeof event.initEvent === "function") {
          event.initEvent(type, true, false);
        }
      } catch (fallbackError) {
        event = null;
      }
    }
    if (event) {
      node.dispatchEvent(event);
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
    <div class="prompt">Lodolite Terminal (lterm)</div>
    <p class="experience-copy"><strong>lterm</strong> is a tiny terminal emulator written in <code>#![no_std]</code> Rust and compiled to WebAssembly. It parses VT100/ANSI into a cell grid and paints glyphs and colors through the ldlt-fiveseven 5×7 rasterizer into an rgba8888 framebuffer.</p>
    <p class="experience-copy">The prompt below is a small JavaScript demo script — not a Linux shell. The real engine is the terminal state machine and renderer. Click the terminal to type, or try the page's real toolbar buttons and look inside.</p>
    ${panelChips([
      { action: "cmd:colors", label: "Show colors" },
      { action: "cmd:utf8", label: "UTF-8 box drawing" },
      { action: "cmd:dmesg", label: "Boot log" },
      { action: "cmd:top", label: "Sample top" },
      { action: "panel:inside", label: "What's inside?" },
      { action: "panel:display", label: "Fit / size" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const insidePanel = () => `
    ${back}
    <div class="prompt">What's inside?</div>
    <p class="experience-copy"><strong>lterm</strong> is an allocator-free <code>#![no_std]</code> Rust VT100/ANSI state machine: fixed cell grid, alternate screen, scrollback, resize/reflow, 256-color and 24-bit SGR, UTF-8, mouse selection and clipboard, bracketed paste, SGR mouse input, and optional speech through an ARIA live region. <strong>ldlt-fiveseven</strong> renders 5×7 glyphs into an rgba8888 software framebuffer that the page copies to a canvas.</p>
    <p class="experience-copy">This page is a demo harness around the engine. The toolbar commands (<code>colors</code>, <code>utf8</code>, <code>top</code>, <code>dmesg</code>, <code>clear</code>, <code>resize</code>) are small JavaScript handlers, not a shell; <code>top</code> paints synthetic CPU and memory rows. lterm itself is built to attach to real byte streams from UARTs, kernels, or hypervisors.</p>
    <p class="experience-copy">
      <a class="detail-link" href="https://github.com/jpeckenpaugh/lterm" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a>
      <a class="detail-link" href="https://crates.io/crates/lterm" target="_blank" rel="noopener noreferrer">crate ↗</a>
      <a class="detail-link" href="https://docs.rs/lterm" target="_blank" rel="noopener noreferrer">docs ↗</a>
      <a class="detail-link" href="https://lodolite.net/" target="_blank" rel="noopener noreferrer">Lodolite crate index ↗</a>
    </p>
    ${panelChips([
      { action: "panel:display", label: "Fit / size" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const displayPanel = () => `
    ${back}
    <div class="prompt">Fit and size</div>
    <p class="experience-copy">Use the toolbar to run the demo commands. <strong>Fit</strong> scales the canvas to the viewport, and the size selector resizes the terminal grid — <strong>40×12</strong> is a good compact size for a phone. <strong>Speak</strong> uses browser speech synthesis only if you turn it on.</p>
    <p class="experience-copy">Typing needs a hardware keyboard; toolbar buttons and selects work by touch. Pressing <code>q</code> or clicking another toolbar button exits the sample <code>top</code> screen.</p>
    ${panelChips([
      { action: "fit", label: "Fit to screen" },
      { action: "compact", label: "Compact 40×12" },
      { action: "panel:inside", label: "What's inside?" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const render = (panel) => {
    let html = null;
    if (panel === "home") {
      html = homePanel();
    } else if (panel === "inside") {
      html = insidePanel();
    } else if (panel === "display") {
      html = displayPanel();
    }
    if (!html) {
      return null;
    }
    return { html, accessory: SITE_AVATAR, avatar: SITE_AVATAR };
  };

  const loadingNote = () => {
    if (typeof ctx.showGameNote === "function") {
      ctx.showGameNote(
        "The terminal is still loading. Give it a second and try again.",
        "",
        null,
        4000,
      );
    }
  };

  const terminalReady = () => {
    const canvas = document.getElementById("screen");
    return Boolean(canvas && Number(canvas.width) > READY_WIDTH);
  };

  const findCommandButton = (cmd) => {
    const buttons = document.querySelectorAll("button[data-cmd]");
    for (const button of Array.from(buttons || [])) {
      const value =
        typeof button.getAttribute === "function"
          ? button.getAttribute("data-cmd")
          : button.dataset && button.dataset.cmd;
      if (value === cmd) {
        return button;
      }
    }
    return null;
  };

  const runCommand = (cmd) => {
    if (!SAFE_COMMANDS.has(cmd)) {
      return false;
    }
    if (!terminalReady()) {
      loadingNote();
      return false;
    }
    const button = findCommandButton(cmd);
    if (!button) {
      return false;
    }
    ctx.hideAssistant();
    if (typeof button.click === "function") {
      button.click();
    } else {
      fireEvent(button, "click");
    }
    return true;
  };

  const fitToScreen = () => {
    if (!terminalReady()) {
      loadingNote();
      return false;
    }
    const toggle = document.getElementById("fit-toggle");
    if (!toggle) {
      return false;
    }
    ctx.hideAssistant();
    toggle.checked = true;
    fireEvent(toggle, "change");
    return true;
  };

  const compactSize = () => {
    if (!terminalReady()) {
      loadingNote();
      return false;
    }
    const select = document.getElementById("size-select");
    if (!select) {
      return false;
    }
    const options = select.options ? Array.from(select.options) : [];
    const hasCompact = options.some(
      (option) => String(option.value) === "40x12",
    );
    if (!hasCompact) {
      return false;
    }
    ctx.hideAssistant();
    select.value = "40x12";
    fireEvent(select, "change");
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
    if (action.startsWith("cmd:")) {
      return runCommand(action.slice(4));
    }
    if (action === "fit") {
      return fitToScreen();
    }
    if (action === "compact") {
      return compactSize();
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
