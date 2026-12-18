export function createExperience(ctx, siteConfig) {
  const { escapeHtml, IS_INDEX_EMBED, EMBED_AUTOSTART } = ctx;
  const embedded = Boolean(IS_INDEX_EMBED);
  const autostart = Boolean(EMBED_AUTOSTART);
  let embedAutostartTimer = 0;
  let embedAutostarted = false;
  const SITE_ID = "ldlt-arm";
  const SITE_AVATAR =
    (siteConfig && siteConfig.defaultAvatar) || "web-apps";
  const FALLBACK_KERNELS = [
    { value: "2.6", label: "2.6.39.4" },
    { value: "3.19", label: "3.19.8" },
    { value: "4.19", label: "4.19.325" },
    { value: "5.15", label: "5.15.227" },
    { value: "6.19", label: "6.19.14" },
  ];

  const pathname =
    (window.location && window.location.pathname) || "/";
  const isConsole = /^\/linux(?:\/|$)/i.test(pathname);

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${SITE_ID}:${panel}`,
    experienceId: SITE_ID,
    panel,
  });
  const homeView = viewForPanel("home");

  const validPanel = (panel) =>
    panel === "home" ||
    panel === "about" ||
    (isConsole && (panel === "controls" || panel === "kernels"));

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

  const selectOptions = (select) => {
    if (!select) {
      return [];
    }
    if (select.options && typeof select.options.length === "number") {
      return Array.from(select.options);
    }
    if (typeof select.querySelectorAll === "function") {
      return Array.from(select.querySelectorAll("option"));
    }
    return [];
  };

  const kernelOptions = () => {
    const select = document.getElementById("kernel");
    const options = selectOptions(select)
      .map((option) => {
        const value = String(
          option.value == null ? "" : option.value,
        ).trim();
        const label =
          String(option.textContent == null ? "" : option.textContent).trim() ||
          value;
        return value ? { value, label } : null;
      })
      .filter(Boolean);
    return options.length ? options : FALLBACK_KERNELS;
  };

  const panelChips = (items) => {
    const visible = embedded
      ? items.filter((item) => item.action !== "network")
      : items;
    return `
    <div class="chips">
      ${visible
        .map(
          (item) =>
            `<button type="button" class="chip experience-action" data-experience-action="${escapeHtml(item.action)}">${escapeHtml(item.label)}</button>`,
        )
        .join("\n      ")}
    </div>
  `;
  };

  const back = `<button type="button" class="back" data-action="back">← Back</button>`;

  const guestRootHomePanel = () => `
    <div class="prompt">Linux on Lodolite Brix</div>
    <p class="experience-copy"><strong>ldlt-arm</strong> is a deterministic ARMv7-A (A32) machine with a Versatile Express board model and a Linux boot layer — compiled to WebAssembly and running locally in your browser.</p>
    <p class="experience-copy">Open the console to pick a Linux kernel and boot to a BusyBox shell.</p>
    ${panelChips([
      { action: "open-console", label: "Open the Linux console →" },
      { action: "panel:about", label: "What is this?" },
    ])}
  `;

  const guestConsoleHomePanel = () => `
    <div class="prompt">Linux on Lodolite Brix</div>
    <p class="experience-copy">This is a real Linux kernel running on <strong>ldlt-arm</strong> in your browser. Everything runs locally in this tab, and snapshots stay in this browser.</p>
    <p class="experience-copy">Pick a kernel in the header, click the terminal, and type at the BusyBox prompt.</p>
    ${panelChips([
      { action: "start-typing", label: "Start typing" },
      { action: "panel:controls", label: "Controls" },
      { action: "panel:kernels", label: "Try a kernel" },
      { action: "panel:about", label: "What is this?" },
    ])}
  `;

  const rootHomePanel = () =>
    embedded
      ? guestRootHomePanel()
      : `
    <div class="prompt">ldlt-arm · Linux on Lodolite Brix</div>
    <p class="experience-copy"><strong>ldlt-arm</strong> is a deterministic ARMv7-A (A32) CPU core, a Versatile Express board model, a 9P file share, and a Linux boot layer — compiled to WebAssembly.</p>
    <p class="experience-copy">Five Linux kernels, from 2.6.39.4 to 6.19.14, boot in your browser to a BusyBox shell. Open the console to pick one and try it.</p>
    ${panelChips([
      { action: "open-console", label: "Open the Linux console →" },
      { action: "panel:about", label: "What is this?" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const consoleHomePanel = () =>
    embedded
      ? guestConsoleHomePanel()
      : `
    <div class="prompt">Linux on Lodolite Brix</div>
    <p class="experience-copy">This is a real Linux kernel running on <strong>ldlt-arm</strong>, an emulated ARM Versatile Express machine compiled to wasm32. Everything runs locally in this tab, and snapshots stay in this browser.</p>
    <p class="experience-copy">Pick a kernel in the header, click the terminal, and type at the BusyBox prompt.</p>
    ${panelChips([
      { action: "start-typing", label: "Start typing" },
      { action: "panel:controls", label: "Controls" },
      { action: "panel:kernels", label: "Try a kernel" },
      { action: "panel:about", label: "What is this?" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const aboutPanel = () => `
    ${back}
    <div class="prompt">What is this?</div>
    <p class="experience-copy">ldlt-arm is a deterministic A32 stack: a <code>no_std</code> ARMv7-A CPU core, a Versatile Express board model, a 9P2000.u file share, and a reusable Linux boot layer. The workspace compiles the machine to wasm32.</p>
    <p class="experience-copy">The browser console boots five bundled Linux kernels — 2.6.39.4, 3.19.8, 4.19.325, 5.15.227, and 6.19.14 — to a BusyBox 1.38.0 shell. There is no host CPU emulator hidden behind it: the A32 core runs in WebAssembly.</p>
    ${
      embedded
        ? ""
        : `<p class="experience-copy"><a class="detail-link primary" href="https://github.com/jpeckenpaugh/ldlt-arm" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a></p>`
    }
    ${panelChips([
      isConsole
        ? { action: "start-typing", label: "Start typing" }
        : { action: "open-console", label: "Open the Linux console →" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const controlsPanel = () => `
    ${back}
    <div class="prompt">Console controls</div>
    <p class="experience-copy">The header owns the machine controls. <strong>Kernel</strong>, <strong>RAM</strong>, and <strong>Clock</strong> reload the console with the new setting. <strong>Size</strong>, <strong>Speed</strong>, <strong>Turbo boot</strong>, and <strong>Fit</strong> update the current page.</p>
    <p class="experience-copy">Click the terminal to focus it and type at the prompt. <strong>Keys</strong> toggles the on-screen keybar, <strong>Sleep</strong> pauses the CPU while keeping the machine in RAM, <strong>Snapshot</strong> saves the guest state in this browser when supported, <strong>Clear snapshot</strong> deletes it, and <strong>Reboot</strong> cold-boots.</p>
    ${panelChips([
      { action: "start-typing", label: "Click the terminal" },
      { action: "toggle-keys", label: "Show touch keys" },
      { action: "panel:kernels", label: "Try a kernel" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const kernelsPanel = () => {
    const select = document.getElementById("kernel");
    const current = select ? String(select.value || "") : "";
    const chips = kernelOptions().map((kernel) => ({
      action: `kernel:${kernel.value}`,
      label:
        kernel.value === current
          ? `${kernel.label} (current)`
          : kernel.label,
    }));
    return `
      ${back}
      <div class="prompt">Try a kernel</div>
      <p class="experience-copy">Pick a Linux kernel. Switching reloads the console with that kernel and starts a fresh boot.</p>
      ${panelChips([
        ...chips,
        { action: "panel:controls", label: "Controls" },
        { action: "network", label: "Other projects" },
      ])}
    `;
  };

  const render = (panel) => {
    let html = null;
    if (panel === "home") {
      html = isConsole ? consoleHomePanel() : rootHomePanel();
    } else if (panel === "about") {
      html = aboutPanel();
    } else if (isConsole && panel === "controls") {
      html = controlsPanel();
    } else if (isConsole && panel === "kernels") {
      html = kernelsPanel();
    }
    if (!html) {
      return null;
    }
    return { html, accessory: SITE_AVATAR, avatar: SITE_AVATAR };
  };

  const consoleTargetUrl = () => {
    let target = "/linux/";
    try {
      const url = new URL("./linux/", window.location.href);
      if (
        window.location &&
        typeof window.location.search === "string"
      ) {
        url.search = window.location.search;
      }
      target = url.href;
    } catch (error) {}
    return target;
  };

  const openConsole = () => {
    const target = consoleTargetUrl();
    const link = document.querySelector("a.entry");
    if (embedded) {
      if (
        window.location &&
        typeof window.location.assign === "function"
      ) {
        ctx.hideAssistant();
        window.location.assign(target);
        return true;
      }
      if (link && typeof link.click === "function") {
        try {
          if (typeof link.setAttribute === "function") {
            link.setAttribute("href", target);
          } else {
            link.href = target;
          }
        } catch (error) {}
        ctx.hideAssistant();
        link.click();
        return true;
      }
      return false;
    }
    if (link && typeof link.click === "function") {
      try {
        if (typeof link.setAttribute === "function") {
          link.setAttribute("href", target);
        } else {
          link.href = target;
        }
      } catch (error) {}
      ctx.hideAssistant();
      link.click();
      return true;
    }
    if (
      window.location &&
      typeof window.location.assign === "function"
    ) {
      ctx.hideAssistant();
      window.location.assign(target);
      return true;
    }
    return false;
  };

  const startTyping = () => {
    const canvas = document.getElementById("screen");
    const stage = document.getElementById("stage") || canvas;
    if (!canvas && !stage) {
      return false;
    }
    ctx.hideAssistant();
    scrollIntoView(stage, "center");
    if (canvas && typeof canvas.click === "function") {
      canvas.click();
    } else {
      focusNode(canvas || stage);
    }
    return true;
  };

  const toggleKeys = () => {
    const button = document.getElementById("keys");
    if (
      !button ||
      button.getAttribute("aria-pressed") === "true"
    ) {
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

  const changeKernel = (value) => {
    if (!value) {
      return false;
    }
    const select = document.getElementById("kernel");
    if (!select) {
      return false;
    }
    const exists = selectOptions(select).some(
      (option) => String(option.value) === value,
    );
    if (!exists || String(select.value) === value) {
      return false;
    }
    ctx.hideAssistant();
    select.value = value;
    fireEvent(select, "change");
    return true;
  };

  const onAction = (action) => {
    if (!action) {
      return false;
    }
    if (embedded) {
      embedAutostarted = true;
      cancelEmbedAutostart();
    }
    if (action === "home") {
      ctx.navigate(homeView, { reset: true });
      return true;
    }
    if (action === "network") {
      if (embedded) {
        return true;
      }
      ctx.openNetwork();
      return true;
    }
    if (action === "dismiss") {
      ctx.hideAssistant();
      return true;
    }
    if (action.startsWith("panel:")) {
      const panel = action.slice(6);
      if (!validPanel(panel)) {
        return false;
      }
      ctx.navigate(viewForPanel(panel));
      return true;
    }
    if (!isConsole && action === "open-console") {
      return openConsole();
    }
    if (isConsole && action === "start-typing") {
      return startTyping();
    }
    if (isConsole && action === "toggle-keys") {
      return toggleKeys();
    }
    if (isConsole && action.startsWith("kernel:")) {
      return changeKernel(action.slice(7));
    }
    return false;
  };

  const cancelEmbedAutostart = () => {
    if (embedAutostartTimer) {
      window.clearTimeout(embedAutostartTimer);
      embedAutostartTimer = 0;
    }
  };

  const mount = () => {
    ctx.blink();
    if (embedded && autostart && !embedAutostarted && !embedAutostartTimer) {
      embedAutostartTimer = window.setTimeout(() => {
        embedAutostartTimer = 0;
        if (embedAutostarted) {
          return;
        }
        if (typeof ctx.isDismissed === "function" && ctx.isDismissed()) {
          return;
        }
        embedAutostarted = true;
        ctx.navigate(homeView, { reset: true });
        ctx.blink();
      }, 450);
    }
  };

  return {
    id: SITE_ID,
    defaultAvatar: SITE_AVATAR,
    homeLabel: "Start here",
    openOnClick: true,
    open() {
      embedAutostarted = true;
      cancelEmbedAutostart();
      ctx.navigate(homeView, { reset: true });
    },
    render,
    onAction,
    mount,
  };
}
