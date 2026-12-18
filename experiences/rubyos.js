// RubyOS INDEX experience controller.
//
// This module is a guarded observer/controller for the RubyOS page bridge
// (`window.RubyOSHost`) and the `rubyos:event` window channel. Every bridge and
// DOM access is wrapped so a missing or broken bridge can never break the
// experience, rendering, or page.

const FALLBACK_SCENARIOS = [
  {
    id: "gamer",
    name: "Gamer",
    description: "Checkers on Mobile · Byte-Y-Mice on Desktop · Chess on Tablet",
    views: ["desktop", "tablet", "mobile"],
    canDrive: true,
  },
  {
    id: "qa",
    name: "QA & Debug",
    description: "checkers.rb in Code · X-ray map on Tablet · Checkers on Mobile",
    views: ["desktop", "tablet", "mobile"],
    canDrive: false,
  },
  {
    id: "math",
    name: "Math Homework",
    description: "Notes on Desktop · Calculator on Mobile",
    views: ["desktop", "mobile"],
    canDrive: false,
  },
];

const DEVICE_CHOICES = [
  { value: "mobile", label: "Mobile" },
  { value: "tablet", label: "Tablet" },
  { value: "desktop", label: "Desktop" },
  { value: "desktop,mobile", label: "Desktop + Mobile" },
  { value: "desktop,tablet", label: "Desktop + Tablet" },
  { value: "mobile,tablet", label: "Mobile + Tablet" },
  { value: "desktop,tablet,mobile", label: "Desktop + Tablet + Mobile" },
];

const PHASE_LABELS = {
  idle: "Idle — launch devices or load a scenario.",
  booting: "Booting RubyOS instances…",
  ready: "Ready — scenario loaded.",
  driving: "Driving — INDEX is playing the scenario.",
  paused: "Paused — the screen is yours.",
  complete: "Complete — the scenario finished.",
  failed: "Failed — the scenario could not finish.",
  stopped: "Stopped — automation stopped.",
};

function text(value, max = 200) {
  if (value == null) return "";
  try {
    const raw = String(value).trim();
    if (raw.length <= max) return raw;
    return `${raw.slice(0, Math.max(0, max - 1))}…`;
  } catch (error) {
    return "";
  }
}

function escapeFallback(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createExperience(ctx, siteConfig) {
  const context = ctx && typeof ctx === "object" ? ctx : {};
  const site = siteConfig && typeof siteConfig === "object" ? siteConfig : {};
  const config =
    site.config && typeof site.config === "object" ? site.config : {};

  const SITE_ID = text(config.id || site.id || "rubyos", 64) || "rubyos";
  const embedded = Boolean(context.IS_INDEX_EMBED);
  const autostart = Boolean(context.EMBED_AUTOSTART);
  const TITLE = text(config.title || "RubyOS", 64) || "RubyOS";
  const API_NAME = text(config.api || "RubyOSHost", 64) || "RubyOSHost";
  const EVENT_NAME =
    text(config.eventName || "rubyos:event", 64) || "rubyos:event";
  const SITE_AVATAR =
    text(site.defaultAvatar || "web-apps", 64) || "web-apps";
  const SOURCE_URL = "https://github.com/Largo/rubyos";
  const SAMPLE_NAME = "hello.rb";
  const SAMPLE_PROGRAM = 'puts "Hello from RubyOS"';
  const SAMPLE_CODE = "cHV0cyAiSGVsbG8gZnJvbSBSdWJ5T1Mi";

  const escape =
    typeof context.escapeHtml === "function"
      ? (value) => context.escapeHtml(String(value == null ? "" : value))
      : escapeFallback;

  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${SITE_ID}:${panel}`,
    experienceId: SITE_ID,
    panel,
  });
  const homeView = viewForPanel("home");

  const panels = new Set([
    "home",
    "inside",
    "controls",
    "limits",
    "share",
    "run",
    "scenarios",
  ]);

  let currentPanel = "home";
  let mounted = false;
  let unmounted = false;
  let bridgeUnsubscribe = null;
  let pageHideHandler = null;
  let embedAutostartTimer = 0;
  let embedAutostarted = false;

  const cancelEmbedAutostart = () => {
    try {
      if (embedAutostartTimer) {
        const win = getWindow();
        if (win && typeof win.clearTimeout === "function") {
          win.clearTimeout(embedAutostartTimer);
        }
      }
    } catch (error) {}
    embedAutostartTimer = 0;
  };

  const getWindow = () => {
    try {
      return typeof window !== "undefined" && window ? window : null;
    } catch (error) {
      return null;
    }
  };

  const getDocument = () => {
    try {
      const win = getWindow();
      return (win && win.document) || (typeof document !== "undefined" ? document : null);
    } catch (error) {
      return null;
    }
  };

  const getBridge = () => {
    const win = getWindow();
    if (!win) return null;
    try {
      const bridge = win[API_NAME];
      return bridge && typeof bridge === "object" ? bridge : null;
    } catch (error) {
      return null;
    }
  };

  const getControl = () => {
    const bridge = getBridge();
    if (!bridge) return null;
    try {
      return bridge.control && typeof bridge.control === "object"
        ? bridge.control
        : null;
    } catch (error) {
      return null;
    }
  };

  const getSnapshot = () => {
    const bridge = getBridge();
    if (!bridge || typeof bridge.getSnapshot !== "function") return null;
    try {
      const snapshot = bridge.getSnapshot();
      return snapshot && typeof snapshot === "object" ? snapshot : null;
    } catch (error) {
      return null;
    }
  };

  const getScenarios = () => {
    const snapshot = getSnapshot();
    const provided =
      snapshot && Array.isArray(snapshot.scenarios) ? snapshot.scenarios : null;
    const source =
      provided && provided.length ? provided : FALLBACK_SCENARIOS;
    const result = [];
    for (const raw of source) {
      if (!raw || typeof raw !== "object") continue;
      const id = text(raw.id, 80);
      if (!id) continue;
      result.push({
        id,
        name: text(raw.name, 120) || id,
        description: text(raw.description, 240),
        views: Array.isArray(raw.views)
          ? raw.views.map((view) => text(view, 24)).filter(Boolean)
          : [],
        canDrive: Boolean(raw.canDrive),
      });
    }
    return result.length ? result : FALLBACK_SCENARIOS;
  };

  const showNote = (message, timeout = 5200) => {
    try {
      if (typeof context.showGameNote === "function") {
        context.showGameNote(message, "", null, timeout);
      }
    } catch (error) {}
  };

  const hideAssistant = () => {
    try {
      if (typeof context.hideAssistant === "function") {
        context.hideAssistant();
      }
    } catch (error) {}
  };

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

  const panelChips = (items) => {
    const visible = embedded
      ? items.filter((item) => item.action !== "network")
      : items;
    return `
    <div class="chips">
      ${visible
        .map(
          (item) =>
            `<button type="button" class="chip experience-action" data-experience-action="${escape(item.action)}">${escape(item.label)}</button>`,
        )
        .join("\n      ")}
    </div>
  `;
  };

  const back = `<button type="button" class="back" data-action="back">← Back</button>`;

  const guestHomePanel = () => `
    <div class="prompt">${escape(TITLE)} in the browser</div>
    <p class="experience-copy"><strong>${escape(TITLE)}</strong> is an independent project by Largo: an operating system written in Ruby, compiled to WebAssembly by Spinel and running locally in your browser.</p>
    ${panelChips([
      { action: "focus-screen", label: "Focus screen" },
      { action: "fullscreen", label: "Full screen" },
      { action: "panel:inside", label: "What's inside?" },
      { action: "panel:controls", label: "Controls" },
    ])}
  `;

  const homePanel = () => {
    if (embedded) {
      return guestHomePanel();
    }
    const scenarios = getScenarios();
    const scenarioCards = scenarios
      .map((scenario) => {
        const actions = [
          `<button type="button" class="chip experience-action" data-experience-action="open:${escape(scenario.id)}">Open: ${escape(scenario.name)}</button>`,
        ];
        if (scenario.canDrive) {
          actions.push(
            `<button type="button" class="chip chip-primary experience-action" data-experience-action="drive:${escape(scenario.id)}">Take the wheel: ${escape(scenario.name)}</button>`,
          );
        }
        return `
      <div class="rubyos-scenario" data-rubyos-scenario="${escape(scenario.id)}">
        <p class="experience-copy"><strong>${escape(scenario.name)}</strong>${scenario.description ? ` — ${escape(scenario.description)}` : ""}</p>
        <div class="chips">
          ${actions.join("\n          ")}
        </div>
      </div>`;
      })
      .join("\n");

    const deviceChips = DEVICE_CHOICES.map((choice) => ({
      action: `devices:${choice.value}`,
      label: choice.label,
    }));

    return `
    <div class="prompt">${escape(TITLE)} in the browser</div>
    <p class="experience-copy"><strong>${escape(TITLE)}</strong> is an operating system written in Ruby. Here the same Ruby kernel and desktop are compiled to WebAssembly by Spinel, and a browser hypervisor runs independent Desktop, Tablet, and Mobile instances side by side — each with its own worker, screen, input, and disk namespace. Load a scenario to watch multi-device demos, or take the wheel and let INDEX play it for you.</p>
    <p class="experience-copy">RubyOS is an independent project by Largo. This page is its browser build; INDEX is only a guide. <a class="detail-link" href="${SOURCE_URL}" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a></p>
    <div class="prompt">Launch devices</div>
    <p class="experience-copy">Choose which instances to boot. You can also add more views later.</p>
    ${panelChips(deviceChips)}
    <div class="prompt">Scenarios</div>
    <p class="experience-copy">Open a scenario to load its apps and device layout. Gamer can also be driven automatically by INDEX with <strong>Take the wheel</strong>.</p>
    ${scenarioCards}
    ${panelChips([
      { action: "focus-screen", label: "Focus screen" },
      { action: "fullscreen", label: "Full screen" },
      { action: "panel:scenarios", label: "All scenarios" },
      { action: "panel:run", label: "Run / status" },
      { action: "panel:inside", label: "What's inside?" },
      { action: "panel:controls", label: "Controls" },
      { action: "panel:limits", label: "Requirements & limits" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;
  };

  const scenariosPanel = () => {
    const scenarios = getScenarios();
    const cards = scenarios
      .map((scenario) => {
        const actions = [
          `<button type="button" class="chip experience-action" data-experience-action="open:${escape(scenario.id)}">Open: ${escape(scenario.name)}</button>`,
        ];
        if (scenario.canDrive) {
          actions.push(
            `<button type="button" class="chip chip-primary experience-action" data-experience-action="drive:${escape(scenario.id)}">Take the wheel: ${escape(scenario.name)}</button>`,
          );
        }
        return `
      <div class="rubyos-scenario" data-rubyos-scenario="${escape(scenario.id)}">
        <p class="experience-copy"><strong>${escape(scenario.name)}</strong></p>
        <p class="experience-copy">${escape(scenario.description || "Multi-device RubyOS scenario.")}</p>
        <div class="chips">
          ${actions.join("\n          ")}
        </div>
      </div>`;
      })
      .join("\n");
    return `
    ${back}
    <div class="prompt">Scenarios</div>
    <p class="experience-copy">Scenarios come from the RubyOS hypervisor. Loading one opens its apps on the right devices; <strong>Take the wheel</strong> also lets INDEX drive the scripted play-through.</p>
    ${cards}
    ${panelChips([
      { action: "panel:home", label: "Launch devices" },
      { action: "panel:run", label: "Run / status" },
      { action: "panel:controls", label: "Controls" },
      { action: "network", label: "Other projects" },
    ])}
  `;
  };

  const runView = (snapshot) => {
    const phase = text(snapshot.phase, 32) || "idle";
    const paused = Boolean(snapshot.paused) || phase === "paused";
    const ended =
      phase === "complete" || phase === "failed" || phase === "stopped";
    const scenarioId = snapshot.scenarioId ? text(snapshot.scenarioId, 80) : "";
    const scenarioName = snapshot.scenarioName
      ? text(snapshot.scenarioName, 120)
      : "";
    const heading =
      scenarioName || scenarioId || "No scenario loaded";
    const statusCopy = PHASE_LABELS[phase] || `Phase: ${phase}`;
    const devices = Array.isArray(snapshot.devices) ? snapshot.devices : [];
    const views = Array.isArray(snapshot.views) ? snapshot.views : [];
    const stepIndex =
      typeof snapshot.stepIndex === "number" ? snapshot.stepIndex : null;
    const stepCount =
      typeof snapshot.stepCount === "number" ? snapshot.stepCount : null;
    const stepLabel = text(snapshot.stepLabel, 160);

    const deviceRows = devices.length
      ? devices
          .map((device) => {
            if (!device || typeof device !== "object") return "";
            const view = text(device.view, 24);
            const name = text(device.name || device.view, 80) || "Instance";
            const state = text(device.state, 24) || "unknown";
            const app = text(device.app, 80);
            return `<li data-rubyos-device="${escape(view)}" data-state="${escape(state)}"><strong>${escape(name)}</strong> — ${escape(state)}${app ? ` · ${escape(app)}` : ""}</li>`;
          })
          .filter(Boolean)
          .join("\n        ")
      : views.length
        ? `<li>${escape(views.join(", "))} (booting or not ready)</li>`
        : "<li>No instances reported yet.</li>";

    const hasProgress = stepIndex != null || stepCount != null || stepLabel;
    const stepText = hasProgress
      ? `Step ${stepIndex != null ? stepIndex : "?"} / ${
          stepCount != null ? stepCount : "?"
        }${stepLabel ? ` — ${stepLabel}` : ""}`
      : "";

    const actions = [];
    if (paused || phase === "paused") {
      actions.push({ action: "resume", label: "Resume" });
    } else if (phase === "driving" || phase === "booting") {
      actions.push({ action: "pause", label: "Pause" });
    }
    if (!ended) {
      actions.push({ action: "step", label: "Step" });
    }
    actions.push({ action: "reset", label: "Reset" });
    if (!ended) {
      actions.push({ action: "stop", label: "Stop" });
    }
    actions.push({ action: "let-me-play", label: "Let me play" });
    actions.push({ action: "panel:home", label: "Launch / home" });
    actions.push({ action: "panel:scenarios", label: "Scenarios" });

    return {
      phase,
      paused,
      ended,
      heading,
      statusCopy,
      scenarioText: scenarioName || scenarioId || "none",
      deviceRows,
      hasProgress,
      stepText,
      actions,
    };
  };

  const runPanel = () => {
    const snapshot = getSnapshot();
    if (!snapshot) {
      return `
    <div class="prompt">RubyOS run</div>
    <p class="experience-copy" data-rubyos-run-status role="status">The RubyOS hypervisor bridge isn't available yet. Launching devices and driving scenarios needs the page's bridge; you can still focus or full-screen any instance canvas on the page.</p>
    ${panelChips([
      { action: "panel:home", label: "Launch devices" },
      { action: "panel:scenarios", label: "Scenarios" },
      { action: "focus-screen", label: "Focus screen" },
      { action: "fullscreen", label: "Full screen" },
      { action: "network", label: "Other projects" },
    ])}
  `;
    }

    const view = runView(snapshot);
    const progress = `<p class="experience-copy" data-rubyos-step${view.hasProgress ? "" : " hidden"}>${escape(view.stepText)}</p>`;

    return `
    <div class="prompt">${escape(view.heading)}</div>
    <p class="experience-copy" data-rubyos-run-status role="status">${escape(view.statusCopy)}</p>
    <p class="experience-copy" data-rubyos-run-phase>Phase: <strong>${escape(view.phase)}</strong>${view.paused ? " · paused" : ""}</p>
    <p class="experience-copy" data-rubyos-run-scenario>Scenario: ${escape(view.scenarioText)}</p>
    ${progress}
    <div class="prompt">Devices</div>
    <ul class="experience-copy" data-rubyos-devices>
        ${view.deviceRows}
    </ul>
    ${panelChips(view.actions)}
  `;
  };

  const insidePanel = () => `
    ${back}
    <div class="prompt">What's inside?</div>
    <p class="experience-copy">On a PC, RubyOS's kernel boots on x86-64. Here the same Ruby kernel is compiled to WebAssembly by Spinel and runs directly in your browser. A browser hypervisor boots independent Desktop, Tablet, and Mobile instances, each in its own worker with its own screen, input, and per-instance disk namespace. Scenarios wire those instances together, while the X-ray map shows what each instance is doing.</p>
    <p class="experience-copy">The OS also has drivers for screen, keyboard, mouse, clock, sound, disk, and network. The page supplies each instance's screen framebuffer and input events, keeps each disk in browser storage, and bridges network packets to web requests. Everything inside an instance's desktop is drawn to its own canvas.</p>
    ${
      embedded
        ? ""
        : `<p class="experience-copy"><a class="detail-link primary" href="${SOURCE_URL}" target="_blank" rel="noopener noreferrer">github.com/Largo/rubyos ↗</a></p>`
    }
    ${panelChips([
      { action: "panel:controls", label: "Controls" },
      { action: "panel:limits", label: "Requirements & limits" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const controlsPanel = () => `
    ${back}
    <div class="prompt">Controls</div>
    <p class="experience-copy">Click an instance frame to focus it, then use the mouse and keyboard. Double-click desktop icons to open apps. Each view has its own <strong>Paste from my clipboard</strong> and <strong>Full screen</strong> buttons near its frame.</p>
    <p class="experience-copy">Use <strong>Scenarios</strong> on this page to load a device layout, or choose <strong>Take the wheel</strong> to let INDEX drive the Gamer scenario automatically; pause or stop any time from the run panel. In Code, <strong>F5</strong> runs the program and <strong>F8</strong> copies a share link. Copying inside RubyOS writes to your clipboard too. The first-run Welcome tour takes about a minute, and there are in-OS hints if you get stuck.</p>
    ${panelChips([
      { action: "focus-screen", label: "Focus screen" },
      { action: "fullscreen", label: "Full screen" },
      { action: "panel:run", label: "Run / status" },
      { action: "panel:scenarios", label: "Scenarios" },
      { action: "panel:share", label: "Share a program" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const limitsPanel = () => `
    ${back}
    <div class="prompt">Requirements & limits</div>
    <p class="experience-copy">RubyOS needs a recent browser with JSPI (<code>WebAssembly.Suspending</code>), 64-bit WebAssembly memory, and cross-origin isolation for its multi-instance hypervisor. Chrome, Edge, and Firefox are the tested targets; if the browser can't run it, the page shows a message instead of the desktop.</p>
    <p class="experience-copy">Each view keeps its disk in this browser's storage under its own disk namespace: files persist when you come back, but not across browsers, and tabs sharing the same disk namespace can overwrite each other. Adding <code>?disk=new</code> to the address resets the selected instances' disks and starts them fresh.</p>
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
    <p class="experience-copy">A sample is <code>${escape(SAMPLE_PROGRAM)}</code>. Opening it puts it in Code unsaved and unrun; press F5 to execute it. Share links are size-limited: about 16 KB when created, and the page refuses addresses over 96 KB.</p>
    ${panelChips([
      { action: "open-sample", label: "Open a sample in Code" },
      { action: "focus-screen", label: "Focus screen" },
      { action: "network", label: "Other projects" },
    ])}
  `;

  const render = (panel) => {
    try {
      const name = typeof panel === "string" && panel ? panel : "home";
      currentPanel = name;
      let html = null;
      if (name === "home") {
        html = homePanel();
      } else if (name === "inside") {
        html = insidePanel();
      } else if (name === "controls") {
        html = controlsPanel();
      } else if (name === "limits") {
        html = limitsPanel();
      } else if (name === "share") {
        html = sharePanel();
      } else if (name === "run") {
        html = runPanel();
      } else if (name === "scenarios") {
        html = scenariosPanel();
      }
      if (!html) {
        return null;
      }
      return { html, accessory: SITE_AVATAR, avatar: SITE_AVATAR };
    } catch (error) {
      try {
        return {
          html: `<div class="prompt">${escape(TITLE)}</div><p class="experience-copy">RubyOS had a small interface hiccup. Try again in a moment.</p>`,
          accessory: SITE_AVATAR,
          avatar: SITE_AVATAR,
        };
      } catch (fallbackError) {
        return { html: "", accessory: SITE_AVATAR, avatar: SITE_AVATAR };
      }
    }
  };

  const navigatePanel = (panel, options) => {
    currentPanel = panel;
    try {
      if (typeof context.navigate === "function") {
        context.navigate(viewForPanel(panel), options);
      }
    } catch (error) {}
  };

  const refreshRun = () => {
    try {
      if (currentPanel !== "run") return;
      if (typeof context.isDismissed === "function" && context.isDismissed()) {
        return;
      }
      const snapshot = getSnapshot();
      const doc = getDocument();
      const shadow = doc && doc.getElementById ? doc.getElementById("idx-agent")?.shadowRoot : null;
      const statusEl = shadow ? shadow.querySelector("[data-rubyos-run-status]") : null;
      const phaseEl = shadow ? shadow.querySelector("[data-rubyos-run-phase]") : null;
      const scenarioEl = shadow ? shadow.querySelector("[data-rubyos-run-scenario]") : null;
      const stepEl = shadow ? shadow.querySelector("[data-rubyos-step]") : null;
      const devicesEl = shadow ? shadow.querySelector("[data-rubyos-devices]") : null;
      if (!snapshot || !statusEl || !phaseEl || !scenarioEl || !stepEl || !devicesEl) {
        // No live panel DOM (first render or test harness): re-render once.
        if (typeof context.navigate === "function") {
          context.navigate(viewForPanel("run"), { replace: true });
        }
        return;
      }
      const view = runView(snapshot);
      const existingActions = Array.from(
        shadow.querySelectorAll("[data-experience-action]"),
      ).map((node) => text(node.dataset?.experienceAction, 80));
      const wantedActions = view.actions.map((item) => item.action);
      if (existingActions.join("|") !== wantedActions.join("|")) {
        // Phase changes add/remove controls; re-render the panel once.
        if (typeof context.navigate === "function") {
          context.navigate(viewForPanel("run"), { replace: true });
        }
        return;
      }
      // Step/device updates patch the existing DOM in place so the bubble
      // does not fade out and back in for every host event.
      statusEl.textContent = view.statusCopy;
      phaseEl.innerHTML = `Phase: <strong>${escape(view.phase)}</strong>${view.paused ? " · paused" : ""}`;
      scenarioEl.textContent = `Scenario: ${view.scenarioText}`;
      stepEl.textContent = view.stepText;
      stepEl.hidden = !view.hasProgress;
      devicesEl.innerHTML = view.deviceRows;
    } catch (error) {}
  };

  const reportControlResult = (result, label) => {
    try {
      if (!result) return;
      const handle = (value) => {
        try {
          if (value && typeof value === "object" && value.error) {
            showNote(
              `${label}: ${text(value.error, 120) || "the control reported an error."}`,
              5200,
            );
          }
        } catch (error) {}
      };
      const reject = () => {
        try {
          showNote(`${label} could not reach the RubyOS hypervisor.`, 4800);
        } catch (error) {}
      };
      if (typeof result.then === "function") {
        try {
          result.then(handle, reject).catch(reject);
        } catch (error) {
          reject();
        }
      } else if (typeof result === "object") {
        handle(result);
      }
    } catch (error) {}
  };

  const callControl = (method, args = [], label = "That control") => {
    const control = getControl();
    if (!control || typeof control[method] !== "function") {
      showNote(
        "The RubyOS hypervisor bridge isn't ready for that control yet.",
        4800,
      );
      return false;
    }
    try {
      const result = control[method](...args);
      reportControlResult(result, label);
      return true;
    } catch (error) {
      showNote(`${label} could not reach the RubyOS hypervisor.`, 4800);
      return false;
    }
  };

  const focusScreen = () => {
    try {
      const doc = getDocument();
      if (!doc) return false;
      let canvas = null;
      const snapshot = getSnapshot();
      if (snapshot && Array.isArray(snapshot.devices)) {
        const focusedView = snapshot.focusedView;
        const focused = snapshot.devices.find(
          (device) => device && device.view === focusedView,
        );
        const device =
          focused ||
          snapshot.devices.find(
            (device) => device && device.canvasSelector,
          );
        if (
          device &&
          device.canvasSelector &&
          typeof doc.querySelector === "function"
        ) {
          try {
            canvas = doc.querySelector(device.canvasSelector);
          } catch (error) {
            canvas = null;
          }
        }
      }
      if (!canvas && typeof doc.querySelector === "function") {
        try {
          canvas = doc.querySelector(".instance-canvas");
        } catch (error) {
          canvas = null;
        }
      }
      if (!canvas && typeof doc.getElementById === "function") {
        canvas = doc.getElementById("screen");
      }
      const stage =
        (typeof doc.getElementById === "function" &&
          doc.getElementById("stage")) ||
        canvas;
      if (!canvas && !stage) {
        return false;
      }
      hideAssistant();
      scrollIntoView(stage, "center");
      focusNode(canvas || stage);
      return true;
    } catch (error) {
      return false;
    }
  };

  const openFullscreen = () => {
    try {
      const doc = getDocument();
      if (!doc) return false;
      const button =
        typeof doc.getElementById === "function"
          ? doc.getElementById("fullscreen")
          : null;
      if (button && typeof button.click === "function") {
        hideAssistant();
        button.click();
        return true;
      }
      let frame = null;
      if (typeof doc.querySelector === "function") {
        try {
          frame = doc.querySelector(".instance-frame");
        } catch (error) {
          frame = null;
        }
      }
      if (!frame && typeof doc.getElementById === "function") {
        frame = doc.getElementById("stage") || doc.getElementById("screen");
      }
      if (frame && typeof frame.requestFullscreen === "function") {
        hideAssistant();
        try {
          const request = frame.requestFullscreen();
          if (request && typeof request.catch === "function") {
            request.catch(() => {});
          }
        } catch (error) {}
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  };

  const openSample = () => {
    try {
      const win = getWindow();
      if (!win || !win.location) {
        return false;
      }
      const fragment = `#code=${SAMPLE_CODE}&name=${encodeURIComponent(SAMPLE_NAME)}`;
      try {
        win.location.hash = fragment;
      } catch (error) {
        return false;
      }
      hideAssistant();
      return true;
    } catch (error) {
      return false;
    }
  };

  const launchDevices = (rawList) => {
    const views = String(rawList || "")
      .split(",")
      .map((view) => text(view, 24).toLowerCase())
      .filter((view) => view === "desktop" || view === "tablet" || view === "mobile");
    if (!views.length) {
      showNote("Choose one or more RubyOS devices to launch.", 4200);
      return false;
    }
    const ok = callControl("launchDevices", [views], "Launch devices");
    if (ok) {
      navigatePanel("run", { reset: true });
      showNote(
        `Launching ${views.length === 1 ? views[0] : `${views.length} devices`}…`,
        4200,
      );
    }
    return ok;
  };

  const openScenario = (rawId) => {
    const id = text(rawId, 80);
    if (!id) return false;
    const ok = callControl("openScenario", [id], "Open scenario");
    if (ok) {
      navigatePanel("run", { reset: true });
      showNote(`Opening ${id}…`, 4200);
    }
    return ok;
  };

  const driveScenario = (rawId) => {
    const id = text(rawId, 80);
    if (!id) return false;
    const control = getControl();
    if (!control) {
      showNote(
        "The RubyOS hypervisor bridge isn't ready to take the wheel yet.",
        4800,
      );
      return false;
    }
    let ok = false;
    try {
      if (typeof control.takeTheWheel === "function") {
        reportControlResult(control.takeTheWheel(id), "Take the wheel");
        ok = true;
      } else if (typeof control.startScenario === "function") {
        reportControlResult(
          control.startScenario(id, { drive: true }),
          "Take the wheel",
        );
        ok = true;
      } else {
        showNote(
          "The RubyOS hypervisor bridge can't start scenarios yet.",
          4800,
        );
      }
    } catch (error) {
      showNote("Take the wheel could not reach the RubyOS hypervisor.", 4800);
      ok = false;
    }
    if (ok) {
      navigatePanel("run", { reset: true });
      showNote(`Taking the wheel: ${id}`, 4200);
    }
    return ok;
  };

  const runControlAction = (method, label) => {
    const ok = callControl(method, [], label);
    if (ok && currentPanel === "run") {
      navigatePanel("run", { replace: true });
    }
    return ok;
  };

  const letMePlay = () => {
    const control = getControl();
    if (control && typeof control.stop === "function") {
      try {
        reportControlResult(control.stop(), "Stop");
      } catch (error) {}
    }
    showNote(
      "Your turn — automation stopped. Click a frame to use that RubyOS instance.",
      6000,
    );
    navigatePanel("home", { reset: true });
    if (!focusScreen()) {
      hideAssistant();
    }
    return true;
  };

  const onAction = (rawAction) => {
    try {
      const action = text(rawAction, 300);
      if (!action) return false;
      if (embedded) {
        cancelEmbedAutostart();
      }
      if (action.startsWith("devices:")) {
        return launchDevices(action.slice(8));
      }
      if (action.startsWith("open:")) {
        return openScenario(action.slice(5));
      }
      if (action.startsWith("drive:")) {
        return driveScenario(action.slice(6));
      }
      if (action === "pause") return runControlAction("pause", "Pause");
      if (action === "resume") return runControlAction("resume", "Resume");
      if (action === "step") return runControlAction("step", "Step");
      if (action === "reset") return runControlAction("reset", "Reset");
      if (action === "stop") return runControlAction("stop", "Stop");
      if (action === "let-me-play") return letMePlay();
      if (action === "home") {
        navigatePanel("home", { reset: true });
        return true;
      }
      if (action === "network") {
        if (embedded) {
          return true;
        }
        try {
          if (typeof context.openNetwork === "function") {
            context.openNetwork();
            return true;
          }
        } catch (error) {}
        return false;
      }
      if (action === "dismiss") {
        hideAssistant();
        return true;
      }
      if (action.startsWith("panel:")) {
        const panel = action.slice(6);
        if (!panels.has(panel)) {
          return false;
        }
        navigatePanel(panel, panel === "home" ? { reset: true } : undefined);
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
    } catch (error) {
      return false;
    }
  };

  let lastEventSeq = null;

  const onHostEvent = (rawEnvelope) => {
    try {
      if (!rawEnvelope || typeof rawEnvelope !== "object") return;
      if (rawEnvelope.v !== 1) return;
      if (typeof rawEnvelope.type !== "string" || !rawEnvelope.type) return;
      if (rawEnvelope.seq != null && rawEnvelope.seq === lastEventSeq) return;
      if (rawEnvelope.seq != null) lastEventSeq = rawEnvelope.seq;
      refreshRun();
    } catch (error) {}
  };

  const onWindowEvent = (event) => {
    try {
      const detail = event && event.detail;
      if (detail && typeof detail === "object") {
        onHostEvent(detail);
      }
    } catch (error) {}
  };

  const cleanupListeners = () => {
    try {
      const win = getWindow();
      if (win && typeof win.removeEventListener === "function") {
        win.removeEventListener(EVENT_NAME, onWindowEvent);
        if (pageHideHandler) {
          win.removeEventListener("pagehide", pageHideHandler);
        }
      }
    } catch (error) {}
    pageHideHandler = null;
    try {
      if (bridgeUnsubscribe) bridgeUnsubscribe();
    } catch (error) {}
    bridgeUnsubscribe = null;
    cancelEmbedAutostart();
  };

  const mount = () => {
    try {
      if (mounted || unmounted) return;
      mounted = true;
      const win = getWindow();
      if (win && typeof win.addEventListener === "function") {
        win.addEventListener(EVENT_NAME, onWindowEvent);
        pageHideHandler = () => {
          try {
            cleanupListeners();
            mounted = false;
          } catch (error) {}
        };
        win.addEventListener("pagehide", pageHideHandler);
      }
      const bridge = getBridge();
      if (bridge && typeof bridge.subscribe === "function") {
        try {
          const unsubscribe = bridge.subscribe(onHostEvent);
          if (typeof unsubscribe === "function") {
            bridgeUnsubscribe = unsubscribe;
          }
        } catch (error) {}
      }
      try {
        if (typeof context.blink === "function") context.blink();
      } catch (error) {}
      if (embedded && autostart && !embedAutostarted && !embedAutostartTimer) {
        const win = getWindow();
        if (win && typeof win.setTimeout === "function") {
          embedAutostartTimer = win.setTimeout(() => {
            embedAutostartTimer = 0;
            if (embedAutostarted || unmounted || !mounted) return;
            if (typeof context.isDismissed === "function" && context.isDismissed()) {
              return;
            }
            embedAutostarted = true;
            navigatePanel("home", { reset: true });
            try {
              if (typeof context.blink === "function") context.blink();
            } catch (error) {}
          }, 450);
        }
      }
    } catch (error) {}
  };

  const unmount = () => {
    try {
      if (unmounted) return;
      unmounted = true;
      mounted = false;
      cleanupListeners();
    } catch (error) {}
  };

  return {
    id: SITE_ID,
    defaultAvatar: SITE_AVATAR,
    homeLabel: "Start here",
    openOnClick: true,
    open() {
      try {
        embedAutostarted = true;
        cancelEmbedAutostart();
        navigatePanel("home", { reset: true });
      } catch (error) {}
    },
    render,
    onAction,
    mount,
    unmount,
  };
}
