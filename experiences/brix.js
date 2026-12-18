// Brix INDEX experience + optional in-tab theater overlay.
//
// The experience is a guarded observer of the Brix page bridge
// (`window.BrixHost`) and the `brix:event` window channel. It never imports,
// awaits, or mutates core Brix state; every entry point and observer callback
// is wrapped so a failure here can never break core mission execution.

const EVENT_VERSION = 1;
const PILOT_SCENARIO = "checkers-2p-entangled-convergence";
const AGENT_SIZE = 52;
const MAX_MOVE_ROWS = 6;
const MAX_MATCH_ROWS = 2;
const MAX_SEEN_EVENTS = 640;
const MAX_TIMERS = 32;
const FAILURE_LIMIT = 4;
const AUTO_OPEN_DELAY = 1000;
// Closing curtain is disabled by default per product decision. Completion ends
// at theater state "complete"/"failed" after the celebration/bow reactions settle.
// To opt in for demos/dev, use `?curtain=1` (or set this constant to true).
const CURTAIN_FEATURE_ENABLED = false;

const SCENARIO_LABELS = {
  [PILOT_SCENARIO]: "Checkers 2P Entangled Convergence",
  "multi-display-cockpit": "Mission 9: Multi-Display Cockpit",
  "mines-gold-path": "Minesweeper Known-Seed Victory & Detonation",
};

const AGENT_SVG = `
  <svg class="brix-agent-svg" viewBox="0 0 52 52" aria-hidden="true" focusable="false">
    <g class="brix-cube">
      <rect class="brix-cube-body" x="8" y="4" width="36" height="35" rx="9"></rect>
      <path class="brix-cube-top" d="M14 4h24a9 9 0 0 1 9 9v2H5v-2a9 9 0 0 1 9-9z"></path>
      <path class="brix-cube-shade" d="M8 31h36v0a9 9 0 0 1-9 8H17a9 9 0 0 1-9-8z"></path>
      <rect class="brix-cube-outline" x="8" y="4" width="36" height="35" rx="9" fill="none"></rect>
    </g>
    <g class="brix-eyes brix-eyes--neutral">
      <circle cx="19" cy="20" r="4" fill="#fff"></circle>
      <circle cx="33" cy="20" r="4" fill="#fff"></circle>
      <circle cx="19" cy="20" r="1.9" fill="#0f172a"></circle>
      <circle cx="33" cy="20" r="1.9" fill="#0f172a"></circle>
    </g>
    <g class="brix-eyes brix-eyes--happy">
      <path d="M14.5 21.5q4.5-5.5 9-0" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"></path>
      <path d="M28.5 21.5q4.5-5.5 9-0" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"></path>
    </g>
    <g class="brix-eyes brix-eyes--sad">
      <circle cx="19" cy="21" r="4" fill="#fff"></circle>
      <circle cx="33" cy="21" r="4" fill="#fff"></circle>
      <circle cx="19" cy="21" r="1.8" fill="#0f172a"></circle>
      <circle cx="33" cy="21" r="1.8" fill="#0f172a"></circle>
      <path d="M13.5 16.5l8.5 2.2M38.5 16.5L30 18.7" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"></path>
    </g>
    <g class="brix-eyes brix-eyes--think">
      <circle cx="19" cy="20" r="4" fill="#fff"></circle>
      <circle cx="33" cy="20" r="4" fill="#fff"></circle>
      <circle cx="20.2" cy="18.2" r="1.9" fill="#0f172a"></circle>
      <circle cx="34.2" cy="18.2" r="1.9" fill="#0f172a"></circle>
    </g>
    <g class="brix-eyes brix-eyes--roll">
      <circle cx="19" cy="20" r="4" fill="#fff"></circle>
      <circle cx="33" cy="20" r="4" fill="#fff"></circle>
      <circle cx="19.4" cy="17.6" r="1.7" fill="#0f172a"></circle>
      <circle cx="33.4" cy="17.6" r="1.7" fill="#0f172a"></circle>
      <path d="M13.5 13.8h9M29.5 13.8h9" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"></path>
    </g>
    <g class="brix-eyes brix-eyes--squeeze">
      <path d="M14.5 16.8l7 6.4M21.5 16.8l-7 6.4M30.5 16.8l7 6.4M37.5 16.8l-7 6.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--neutral">
      <path d="M22 28.3q4 1.5 8 0" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--smile">
      <path d="M20.5 26.5q5.5 5.5 11 0" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--frown">
      <path d="M21 30q5-4.8 10 0" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--think">
      <circle cx="26" cy="28.5" r="1.5" fill="#fff"></circle>
      <path d="M29.5 28.5h2" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--smirk">
      <path d="M21.5 28.2q4.5 1.6 9.5-1.1" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--concerned">
      <path d="M21.5 29q2.2-2 4.5 0t4.5 0" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"></path>
    </g>
    <g class="brix-mouth brix-mouth--tantrum">
      <ellipse cx="26" cy="28.5" rx="3.4" ry="2.8" fill="#fff" opacity=".92"></ellipse>
    </g>
    <g class="brix-gamepad" transform="translate(15 36)">
      <rect class="brix-gamepad-body" x="0" y="0" width="22" height="11" rx="5.5" fill="#0f172a" stroke="#e2e8f0" stroke-width="1"></rect>
      <rect x="4.2" y="4.3" width="2.2" height="5.4" rx=".7" fill="#e2e8f0"></rect>
      <rect x="2.6" y="5.9" width="5.4" height="2.2" rx=".7" fill="#e2e8f0"></rect>
      <circle cx="16.4" cy="4.6" r="1.5" fill="#fca5a5"></circle>
      <circle cx="18.9" cy="7.4" r="1.5" fill="#93c5fd"></circle>
    </g>
    <path class="brix-agent-tear" d="M38 22c2.2 3 3 4.4 3 5.6a3 3 0 0 1-6 0c0-1.2.8-2.6 3-5.6z" fill="#7dd3fc"></path>
  </svg>
`;

function safe(fn, fallback) {
  try {
    return fn();
  } catch (_) {
    return fallback;
  }
}

function getWindow() {
  return typeof window !== "undefined" && window ? window : null;
}

function getDocument() {
  const win = getWindow();
  return (win && win.document) || (typeof document !== "undefined" ? document : null);
}

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function asText(value, max = 200) {
  if (value == null) return "";
  try {
    const text = String(value).trim();
    return text.length > max ? `${text.slice(0, Math.max(0, max - 1))}…` : text;
  } catch (_) {
    return "";
  }
}

function asFiniteNumber(value) {
  if (value == null || value === "" || typeof value === "boolean") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function pad2(value) {
  const text = asText(value, 16).replace(/^vm-/i, "");
  const number = asFiniteNumber(text);
  if (number != null) return String(Math.max(0, Math.floor(number))).padStart(2, "0");
  return text.replace(/^0+/, "") || "00";
}

function vmLabelFromId(vmId) {
  const raw = asText(vmId, 24);
  if (!raw) return "vm-??";
  if (/^vm-/i.test(raw)) return raw.toLowerCase();
  const number = asFiniteNumber(raw);
  if (number != null) return `vm-${String(Math.max(0, Math.floor(number))).padStart(2, "0")}`;
  return raw;
}

function formatHash(hashHex, hash) {
  const hex = asText(hashHex, 30);
  if (/^0x[0-9a-f]+$/i.test(hex)) return hex.toLowerCase();
  if (/^[0-9a-f]+$/i.test(hex) && hex) return `0x${hex.toLowerCase()}`;
  const number = asFiniteNumber(hash);
  if (number == null) return "";
  return `0x${(number >>> 0).toString(16).padStart(8, "0")}`;
}

function normalizeSeat(value) {
  const number = asFiniteNumber(value);
  if (number === 1 || number === 2) return number;
  const text = asText(value, 16).toLowerCase();
  if (!text) return null;
  if (text === "p1" || text === "seat1" || text === "seat-1" || text === "red" || text === "vm-01" || text === "vm1") return 1;
  if (text === "p2" || text === "seat2" || text === "seat-2" || text === "black" || text === "vm-02" || text === "vm2") return 2;
  return null;
}

function seatFromColor(value) {
  const color = asText(value, 16).toLowerCase();
  if (color === "red") return 1;
  if (color === "black") return 2;
  return null;
}

function colorForSeat(seat) {
  return seat === 2 ? "black" : "red";
}

function removeNode(node) {
  try {
    if (!node) return;
    if (typeof node.remove === "function") {
      node.remove();
    } else if (node.parentNode && typeof node.parentNode.removeChild === "function") {
      node.parentNode.removeChild(node);
    }
  } catch (_) {}
}

function readEventEnvelope(raw) {
  if (!raw || typeof raw !== "object") return null;
  let version;
  let type;
  let payload;
  let seq;
  let tick;
  let frames;
  let stepIndex;
  try {
    version = raw.v;
    if (version !== EVENT_VERSION) return null;
    type = raw.type;
    if (typeof type !== "string" || !type) return null;
    payload = raw.payload;
    seq = asFiniteNumber(raw.seq);
    tick = asFiniteNumber(raw.tick);
    frames = asFiniteNumber(raw.frames);
    stepIndex = asFiniteNumber(raw.stepIndex);
  } catch (_) {
    return null;
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) payload = {};
  return { v: EVENT_VERSION, type, seq, tick, frames, stepIndex, payload };
}

function eventKey(envelope) {
  if (!envelope) return "";
  if (envelope.seq != null) return `s:${envelope.seq}:${envelope.type}`;
  if (envelope.tick != null && envelope.stepIndex != null) {
    return `t:${envelope.type}:${envelope.tick}:${envelope.stepIndex}`;
  }
  return "";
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
  const experienceId = asText(config.id || site.id || "brix", 64) || "brix";
  const embedded = Boolean(context.IS_INDEX_EMBED);
  const autostart = Boolean(context.EMBED_AUTOSTART);
  const title = asText(config.title || "Brix", 64) || "Brix";
  const apiName = asText(config.api || "BrixHost", 64) || "BrixHost";
  const eventName = asText(config.eventName || "brix:event", 64) || "brix:event";
  const escape =
    typeof context.escapeHtml === "function"
      ? (value) => context.escapeHtml(String(value == null ? "" : value))
      : escapeFallback;

  const homeView = {
    type: "experience",
    key: `${experienceId}:home`,
    experienceId,
    panel: "home",
  };
  const viewForPanel = (panel) => ({
    type: "experience",
    key: `${experienceId}:${panel}`,
    experienceId,
    panel,
  });

  let currentPanel = "home";
  let runState = null;
  let mounted = false;
  let unmounted = false;
  let launchToken = 0;
  let homeNote = "";
  let autoOpenTimer = 0;
  let autoOpenInteractHandler = null;
  let autoOpenCancelled = false;
  let hasRenderedPanel = false;
  const bubbleSeen = new Set();

  const getBridge = () => {
    const win = getWindow();
    if (!win) return null;
    try {
      const bridge = win[apiName];
      return bridge && typeof bridge === "object" ? bridge : null;
    } catch (_) {
      return null;
    }
  };

  const getControl = () => {
    const bridge = getBridge();
    if (!bridge) return null;
    try {
      return bridge.control && typeof bridge.control === "object" ? bridge.control : null;
    } catch (_) {
      return null;
    }
  };

  const clearAutoOpenTimer = () => {
    try {
      if (autoOpenTimer) {
        const win = getWindow();
        if (win && typeof win.clearTimeout === "function") {
          win.clearTimeout(autoOpenTimer);
        }
      }
    } catch (_) {}
    autoOpenTimer = 0;
  };

  const cancelAutoOpen = () => {
    clearAutoOpenTimer();
    try {
      const win = getWindow();
      if (win && typeof win.removeEventListener === "function" && autoOpenInteractHandler) {
        win.removeEventListener("pointerdown", autoOpenInteractHandler, true);
        win.removeEventListener("keydown", autoOpenInteractHandler, true);
      }
    } catch (_) {}
    autoOpenInteractHandler = null;
  };

  const stopAutoOpen = () => {
    autoOpenCancelled = true;
    cancelAutoOpen();
  };

  const scheduleAutoOpen = () => {
    try {
      if (!mounted || unmounted || autoOpenCancelled || hasRenderedPanel || runState) {
        return;
      }
      if (typeof context.isDismissed === "function" && context.isDismissed()) {
        return;
      }
      const win = getWindow();
      if (!win || typeof win.setTimeout !== "function") return;
      cancelAutoOpen();
      autoOpenInteractHandler = () => {
        autoOpenCancelled = true;
        cancelAutoOpen();
      };
      if (typeof win.addEventListener === "function") {
        win.addEventListener("pointerdown", autoOpenInteractHandler, {
          capture: true,
          once: true,
        });
        win.addEventListener("keydown", autoOpenInteractHandler, {
          capture: true,
          once: true,
        });
      }
      autoOpenTimer = win.setTimeout(() => {
        try {
          autoOpenTimer = 0;
          cancelAutoOpen();
          if (
            autoOpenCancelled ||
            unmounted ||
            !mounted ||
            hasRenderedPanel ||
            runState ||
            launchToken
          ) {
            return;
          }
          if (currentPanel !== "home") return;
          if (typeof context.isDismissed === "function" && context.isDismissed()) {
            return;
          }
          const doc = getDocument();
          if (doc && (doc.hidden === true || doc.visibilityState === "hidden")) {
            return;
          }
          autoOpenCancelled = true;
          navigatePanel("home", { reset: true });
          try {
            if (typeof context.blink === "function") context.blink();
          } catch (_) {}
        } catch (_) {}
      }, embedded && autostart ? 450 : AUTO_OPEN_DELAY);
    } catch (_) {}
  };

  const navigatePanel = (panel, options) => {
    try {
      if (typeof context.navigate === "function") {
        context.navigate(viewForPanel(panel), options);
      }
    } catch (_) {}
  };

  const showNote = (message, timeout = 6000) => {
    try {
      if (typeof context.showGameNote === "function") {
        context.showGameNote(message, "", null, timeout);
      }
    } catch (_) {}
  };

  const readScenarioSelect = () => {
    const doc = getDocument();
    if (!doc) return null;
    try {
      return (
        (typeof doc.getElementById === "function" && doc.getElementById("scenario")) ||
        (typeof doc.querySelector === "function" && doc.querySelector("#scenario")) ||
        null
      );
    } catch (_) {
      return null;
    }
  };

  const readScenarioOptions = () => {
    const select = readScenarioSelect();
    if (!select) return [];
    const result = [];
    try {
      let options = null;
      if (select.options && typeof select.options.length === "number") {
        options = Array.from(select.options);
      } else if (typeof select.querySelectorAll === "function") {
        options = Array.from(select.querySelectorAll("option"));
      }
      (options || []).forEach((option) => {
        if (!option) return;
        const value = asText(option.value, 120);
        if (!value) return;
        const label = asText(option.textContent || option.label || value, 160) || value;
        result.push({ value, label });
      });
    } catch (_) {}
    return result;
  };

  const scenarioLabel = (id) => {
    const key = asText(id, 120);
    if (!key) return "Brix scenario";
    if (SCENARIO_LABELS[key]) return SCENARIO_LABELS[key];
    const match = readScenarioOptions().find((option) => option.value === key);
    return match ? match.label : key;
  };

  const statusLabel = (state) => {
    if (!state) return "Starting…";
    if (state.status === "playing") return "Playing — INDEX is driving. Pause to take back the controls.";
    if (state.status === "paused") return "Paused — the canvas is yours.";
    if (state.status === "ready") return "Scenario loaded. Press Play or Resume to run it.";
    if (state.status === "complete") {
      const counts = `${state.assertPassed || 0} passed, ${state.assertFailed || 0} failed`;
      return `Complete — ${state.completeStatus || "passed"} (${counts}).`;
    }
    if (state.status === "reset") return "Reset — the scenario is ready to run again.";
    if (state.status === "error") return "Couldn't start the scenario.";
    return "Starting scenario…";
  };

  const homeHtml = () => {
    const activeRun =
      runState &&
      runState.scenarioId &&
      ["starting", "playing", "paused", "ready", "complete"].includes(runState.status);
    const note = homeNote || (runState && runState.note) || "";
    const prompt = embedded ? `${title} in the browser` : title;
    const copy = embedded
      ? "Brix is a deterministic machine in your browser. I can drive a scenario for you, or you can take the controls."
      : "Brix is a deterministic in-browser machine: real Wasm guest VMs draw apps onto the canvas, and a simulated FastAPI + SQLite broker relays match moves between them. I can drive a scenario for you, or you can take the controls.";
    const primaryLabel = embedded
      ? "Take the wheel"
      : "Run Checkers 2P Entangled Convergence";
    return `
      <div class="prompt">${escape(prompt)}</div>
      <p class="experience-copy">${escape(copy)}</p>
      ${note ? `<p class="experience-copy" data-brix-bubble-note role="status">${escape(note)}</p>` : ""}
      <div class="chips">
        <button type="button" class="chip chip-primary experience-action" data-experience-action="run:${escape(
          PILOT_SCENARIO,
        )}">${escape(primaryLabel)}</button>
        <button type="button" class="chip experience-action" data-experience-action="run:multi-display-cockpit">Show me the wow</button>
        <button type="button" class="chip experience-action" data-experience-action="run:mines-gold-path">Quick proof</button>
        <button type="button" class="chip experience-action" data-experience-action="let-me-play">Let me play</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:about">What am I looking at?</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:scenarios">More scenarios</button>
        ${
          embedded
            ? ""
            : `<button type="button" class="chip experience-action" data-experience-action="start-over">Start over</button>`
        }
        ${
          activeRun
            ? `<button type="button" class="chip experience-action" data-experience-action="panel:running">View current run</button>`
            : ""
        }
      </div>
    `;
  };

  const aboutHtml = () => `
    <button type="button" class="back" data-experience-action="panel:home">← Back</button>
    <div class="prompt">What am I looking at?</div>
    <p class="experience-copy">${escape(
      "The canvas is the Brix machine: each Wasm VM renders its own app into a canvas (split view shows two or more side by side). Boot / Reset boots a VM, Step advances one scenario step at a time, and Play runs at 250 ms per tick.",
    )}</p>
    <p class="experience-copy">${escape(
      "Ticks counts executed steps, Frames counts rendered frames, State Digest hashes machine state, and Asserts verifies deterministic expectations. Everything runs locally in this tab; the FastAPI + SQLite broker log is simulated in-tab from real match events.",
    )}</p>
    <div class="chips">
      <button type="button" class="chip chip-primary experience-action" data-experience-action="run:${escape(
        PILOT_SCENARIO,
      )}">Run Checkers 2P Entangled Convergence</button>
      <button type="button" class="chip experience-action" data-experience-action="let-me-play">Let me play</button>
      <button type="button" class="chip experience-action" data-experience-action="panel:home">Back to Brix</button>
    </div>
  `;

  const scenariosHtml = () => {
    const options = readScenarioOptions().filter(
      (option) => option.value.toLowerCase() !== "desktop",
    );
    const list = options.length
      ? `<div class="chips">${options
          .map(
            (option) =>
              `<button type="button" class="chip experience-action" data-experience-action="run:${escape(
                encodeURIComponent(option.value),
              )}">${escape(option.label)}</button>`,
          )
          .join("")}</div>`
      : `<p class="experience-copy">${escape(
          "The scenario list isn't available yet. Wait for the Brix page to finish loading, then try again.",
        )}</p>`;
    return `
      <button type="button" class="back" data-experience-action="panel:home">← Back</button>
      <div class="prompt">More scenarios</div>
      <p class="experience-copy">${escape(
        "These come from the Brix page's scenario menu. Pick one and I'll drive it while the theater and broker log observe.",
      )}</p>
      ${list}
      <div class="chips">
        <button type="button" class="chip chip-primary experience-action" data-experience-action="run:${escape(
          PILOT_SCENARIO,
        )}">Run Checkers 2P Entangled Convergence</button>
      </div>
    `;
  };

  const runningHtml = () => {
    const state = runState || { status: "starting" };
    const label = state.label || scenarioLabel(state.scenarioId) || "Brix scenario";
    const paused = state.status === "paused";
    const ended = state.status === "complete" || state.status === "reset";
    const errored = state.status === "error";
    const counts =
      state.assertPassed != null || state.assertFailed != null
        ? `<p class="experience-copy" data-brix-running-asserts>${escape(
            `Asserts: ${state.assertPassed || 0} passed, ${state.assertFailed || 0} failed.`,
          )}</p>`
        : "";
    return `
      <div class="prompt">${escape(label)}</div>
      <p class="experience-copy" data-brix-running-status role="status">${escape(statusLabel(state))}</p>
      ${state.note ? `<p class="experience-copy" data-brix-bubble-note role="status">${escape(state.note)}</p>` : ""}
      ${counts}
      <div class="chips">
        ${
          errored
            ? `<button type="button" class="chip chip-primary experience-action" data-experience-action="retry">Try again</button>`
            : ""
        }
        ${
          ended
            ? `<button type="button" class="chip chip-primary experience-action" data-experience-action="rerun">Run again</button>`
            : ""
        }
        ${
          paused
            ? `<button type="button" class="chip chip-primary experience-action" data-experience-action="resume">Resume</button>`
            : ended || errored
              ? ""
              : `<button type="button" class="chip chip-primary experience-action" data-experience-action="pause">Pause / Take back</button>`
        }
        <button type="button" class="chip experience-action" data-experience-action="reset">Reset</button>
        <button type="button" class="chip experience-action" data-experience-action="panel:about">What am I looking at?</button>
        <button type="button" class="chip experience-action" data-experience-action="close">Close</button>
      </div>
    `;
  };

  const render = (panel) => {
    try {
      const name = typeof panel === "string" && panel ? panel : "home";
      currentPanel = name;
      if (!hasRenderedPanel) {
        hasRenderedPanel = true;
        stopAutoOpen();
      }
      let html;
      if (name === "about") html = aboutHtml();
      else if (name === "scenarios") html = scenariosHtml();
      else if (name === "running") html = runningHtml();
      else html = homeHtml();
      return { html, accessory: "web-apps", avatar: "web-apps" };
    } catch (_) {
      try {
        return {
          html: `<div class="prompt">${escape(title)}</div><p class="experience-copy">${escape(
            "Brix had a small interface hiccup. Try again in a moment.",
          )}</p>`,
          accessory: "web-apps",
          avatar: "web-apps",
        };
      } catch (__) {
        return { html: "", accessory: "web-apps", avatar: "web-apps" };
      }
    }
  };

  const refreshRunningBubble = () => {
    try {
      if (currentPanel !== "running") return;
      if (typeof context.isDismissed === "function" && context.isDismissed()) return;
      navigatePanel("running", { replace: true });
    } catch (_) {}
  };

  const failLaunch = (message) => {
    if (runState) {
      runState.status = "error";
      runState.playing = false;
      runState.note = message;
    }
    showNote(message, 6500);
    refreshRunningBubble();
  };

  const launchScenario = (rawId) => {
    const id = asText(rawId, 120);
    if (!id) {
      homeNote = "That scenario id doesn't look right.";
      showNote(homeNote, 5000);
      return false;
    }
    homeNote = "";
    stopAutoOpen();
    const label = scenarioLabel(id);
    const token = (launchToken += 1);
    runState = {
      scenarioId: id,
      label,
      status: "starting",
      playing: false,
      note: "",
      assertPassed: 0,
      assertFailed: 0,
    };
    navigatePanel("running", { reset: true });
    const control = getControl();
    if (!control || typeof control.startScenario !== "function") {
      failLaunch(
        "Brix isn't ready to start a scenario yet. Wait for the page to finish loading, then try again.",
      );
      return false;
    }
    let result;
    try {
      result = control.startScenario(id);
    } catch (_) {
      failLaunch(`Couldn't start “${label}”. The Brix machine may still be booting — try again.`);
      return false;
    }
    const finish = (res) => {
      try {
        if (token !== launchToken || !runState) return;
        const data = asObject(res);
        if (data.error) {
          failLaunch(`Couldn't start “${label}”: ${asText(data.error, 120)}`);
          return;
        }
        const scenarioId = asText(data.scenarioId || id, 120) || id;
        runState.scenarioId = scenarioId;
        runState.label = scenarioLabel(scenarioId) || label;
        runState.playing = Boolean(data.playing);
        runState.status = data.playing ? "playing" : "ready";
        runState.note = data.playing
          ? ""
          : "Scenario loaded. Press Play or Resume to run it.";
        let hid = false;
        if (data.playing) {
          try {
            if (typeof context.hideAssistant === "function") {
              context.hideAssistant();
              hid = true;
            }
          } catch (_) {}
        }
        if (!hid) refreshRunningBubble();
      } catch (_) {}
    };
    const reject = () => {
      try {
        if (token !== launchToken) return;
        failLaunch(
          `Couldn't start “${label}”. Try again, or use Let me play to take the controls.`,
        );
      } catch (_) {}
    };
    if (result && typeof result.then === "function") {
      try {
        result.then(finish, reject).catch(reject);
      } catch (_) {
        reject();
      }
    } else {
      finish(result);
    }
    return true;
  };

  const callControl = (method, successNote, onResult) => {
    const control = getControl();
    if (!control || typeof control[method] !== "function") {
      showNote("The Brix bridge isn't ready for that control yet.", 4500);
      return false;
    }
    try {
      const result = control[method]();
      if (successNote && runState) {
        runState.note = successNote;
      }
      const handleResult = (res) => {
        try {
          const data = asObject(res);
          if (data.error) {
            showNote(`That control reported: ${asText(data.error, 120)}`, 5000);
            return;
          }
          if (typeof onResult === "function") onResult(data);
        } catch (_) {}
      };
      const reject = () => {
        try {
          showNote("That control could not reach the Brix machine.", 4500);
        } catch (_) {}
      };
      if (result && typeof result.then === "function") {
        try {
          result.then(handleResult, reject).catch(reject);
        } catch (_) {
          reject();
        }
      } else if (result !== undefined) {
        handleResult(result);
      }
      return true;
    } catch (_) {
      showNote("That control could not reach the Brix machine.", 4500);
      return false;
    }
  };

  const focusCanvas = () => {
    const doc = getDocument();
    if (!doc) return;
    try {
      let canvas = null;
      if (typeof doc.querySelector === "function") {
        canvas =
          doc.querySelector('canvas[data-brix-vm="1"]') ||
          doc.querySelector('canvas[data-brix-vm="vm-01"]') ||
          doc.querySelector("#screen") ||
          doc.querySelector("canvas");
      }
      if (!canvas && typeof doc.getElementById === "function") {
        canvas = doc.getElementById("screen");
      }
      if (canvas && typeof canvas.focus === "function") {
        try {
          canvas.focus({ preventScroll: true });
        } catch (_) {
          canvas.focus();
        }
      }
    } catch (_) {}
  };

  const resetToDesktop = () => {
    const doc = getDocument();
    const select = readScenarioSelect();
    let triggered = false;
    if (select) {
      try {
        const options = readScenarioOptions();
        const hasDesktop = options.length
          ? options.some((option) => option.value === "desktop")
          : true;
        if (hasDesktop) {
          select.value = "desktop";
          if (typeof select.dispatchEvent === "function") {
            const win = getWindow();
            const EventCtor =
              (win && (win.Event || win.CustomEvent)) ||
              (typeof Event !== "undefined" ? Event : null);
            if (EventCtor) {
              select.dispatchEvent(new EventCtor("change", { bubbles: true }));
              triggered = true;
            }
          }
        }
      } catch (_) {}
    }
    if (!triggered && doc && typeof doc.getElementById === "function") {
      try {
        const bootButton = doc.getElementById("btn-boot");
        if (bootButton && typeof bootButton.click === "function") {
          bootButton.click();
          triggered = true;
        }
      } catch (_) {}
    }
    if (!triggered) {
      const control = getControl();
      if (control && typeof control.reset === "function") {
        try {
          control.reset();
        } catch (_) {}
      }
    }
  };

  const letMePlay = () => {
    try {
      theater.hideForManualPlay();
    } catch (_) {}
    launchToken += 1;
    runState = null;
    resetToDesktop();
    focusCanvas();
    const message =
      "Your turn. Reset to Desktop — click the canvas or use Step / Play on the page. Boot / Reset restarts the VM; the theater is hidden until a scenario starts again.";
    homeNote = message;
    showNote(
      "Your turn: click the canvas or use Step / Play. Boot / Reset restarts the VM.",
      7000,
    );
    navigatePanel("home", { reset: true });
    return true;
  };

  const startOver = () => {
    launchToken += 1;
    const control = getControl();
    if (control && typeof control.reset === "function") {
      try {
        const result = control.reset();
        if (result && typeof result.then === "function") {
          result.catch(() => {});
        }
      } catch (_) {}
    }
    runState = null;
    homeNote = "Started over.";
    navigatePanel("home", { reset: true });
    return true;
  };

  const onAction = (rawAction) => {
    try {
      const action = asText(rawAction, 400);
      if (!action) return false;
      stopAutoOpen();
      homeNote = "";
      if (action.startsWith("run:")) {
        let id = action.slice(4);
        try {
          id = decodeURIComponent(id);
        } catch (_) {}
        return launchScenario(id);
      }
      if (action === "let-me-play") return letMePlay();
      if (action === "start-over") return startOver();
      if (action === "panel:home" || action === "home") {
        navigatePanel("home", { reset: true });
        return true;
      }
      if (action === "panel:about") {
        navigatePanel("about");
        return true;
      }
      if (action === "panel:scenarios") {
        navigatePanel("scenarios");
        return true;
      }
      if (action === "panel:running") {
        navigatePanel("running", { reset: true });
        return true;
      }
      if (action === "pause") {
        if (
          runState &&
          (runState.status === "complete" ||
            runState.status === "reset" ||
            runState.status === "error")
        ) {
          return true;
        }
        const ok = callControl("pause");
        if (ok && runState) {
          runState.status = "paused";
          runState.playing = false;
          runState.note = "Paused — the canvas is yours.";
        }
        refreshRunningBubble();
        return true;
      }
      if (action === "resume") {
        const ok = callControl("resume");
        if (ok && runState) {
          runState.status = "playing";
          runState.playing = true;
          runState.note = "";
        }
        refreshRunningBubble();
        return true;
      }
      if (action === "reset") {
        const ok = callControl("reset", "", (data) => {
          if (!runState) return;
          runState.playing = Boolean(data.playing);
          runState.status = data.playing ? "playing" : "reset";
          runState.note = "Scenario reset.";
          refreshRunningBubble();
        });
        if (ok && runState) {
          runState.status = "reset";
          runState.playing = false;
          runState.note = "Scenario reset.";
        }
        refreshRunningBubble();
        return true;
      }
      if (action === "retry" || action === "rerun") {
        const id = runState && runState.scenarioId ? runState.scenarioId : "";
        if (id) {
          launchScenario(id);
        } else {
          navigatePanel("home", { reset: true });
        }
        return true;
      }
      if (action === "close" || action === "dismiss") {
        try {
          if (typeof context.hideAssistant === "function") context.hideAssistant();
        } catch (_) {}
        return true;
      }
      return false;
    } catch (_) {
      return false;
    }
  };

  const handleBubbleEvent = (raw) => {
    try {
      const envelope = readEventEnvelope(raw);
      if (!envelope) return;
      const key = eventKey(envelope);
      if (key) {
        if (bubbleSeen.has(key)) return;
        bubbleSeen.add(key);
        if (bubbleSeen.size > MAX_SEEN_EVENTS) {
          const first = bubbleSeen.values().next().value;
          if (first) bubbleSeen.delete(first);
        }
      }
      const payload = envelope.payload;
      if (envelope.type === "scenario:start") {
        const scenarioId = asText(payload.scenarioId, 120);
        if (!scenarioId || scenarioId.toLowerCase() === "desktop") return;
        const bridge = getBridge();
        let playing = true;
        try {
          const snapshot =
            bridge && typeof bridge.getSnapshot === "function"
              ? bridge.getSnapshot()
              : null;
          if (snapshot && typeof snapshot === "object") {
            if (snapshot.scenarioId === scenarioId) playing = Boolean(snapshot.playing);
          } else if (runState && runState.status === "reset") {
            playing = false;
          }
        } catch (_) {}
        runState = {
          scenarioId,
          label: asText(payload.name, 160) || scenarioLabel(scenarioId),
          status: playing ? "playing" : "ready",
          playing,
          note: playing ? "" : "Scenario loaded. Press Play or Resume to run it.",
          assertPassed: 0,
          assertFailed: 0,
        };
        refreshRunningBubble();
        return;
      }
      if (!runState) return;
      if (envelope.type === "scenario:reset") {
        if (runState.status !== "starting") {
          runState.status = "reset";
          runState.playing = false;
          runState.assertPassed = 0;
          runState.assertFailed = 0;
          runState.note = "Scenario reset.";
          refreshRunningBubble();
        }
        return;
      }
      if (envelope.type === "play:pause") {
        runState.status = "paused";
        runState.playing = false;
        runState.note = "Paused — the canvas is yours.";
        refreshRunningBubble();
        return;
      }
      if (envelope.type === "scenario:complete") {
        runState.status = "complete";
        runState.playing = false;
        runState.completeStatus = payload.status === "failed" ? "failed" : "passed";
        const passed = asFiniteNumber(payload.assertPassed);
        const failed = asFiniteNumber(payload.assertFailed);
        if (passed != null) runState.assertPassed = passed;
        if (failed != null) runState.assertFailed = failed;
        runState.note = `Run complete: ${runState.completeStatus}.`;
        refreshRunningBubble();
        return;
      }
      if (envelope.type === "assert:pass" || envelope.type === "assert:fail") {
        const passed = asFiniteNumber(payload.assertPassed);
        const failed = asFiniteNumber(payload.assertFailed);
        if (passed != null) runState.assertPassed = passed;
        if (failed != null) runState.assertFailed = failed;
        if (passed == null && envelope.type === "assert:pass") runState.assertPassed = (runState.assertPassed || 0) + 1;
        if (failed == null && envelope.type === "assert:fail") runState.assertFailed = (runState.assertFailed || 0) + 1;
        return;
      }
      if (envelope.type === "step:complete") {
        const passed = asFiniteNumber(payload.assertPassed);
        const failed = asFiniteNumber(payload.assertFailed);
        if (passed != null) runState.assertPassed = passed;
        if (failed != null) runState.assertFailed = failed;
      }
    } catch (_) {}
  };

  const onWindowEvent = (event) => {
    try {
      const detail = event && event.detail;
      if (detail && typeof detail === "object") handleBubbleEvent(detail);
    } catch (_) {}
  };

  const onHostEvent = (event) => {
    try {
      if (event && typeof event === "object") handleBubbleEvent(event);
    } catch (_) {}
  };

  let bubbleUnsubscribe = null;
  let bubblePageHide = null;
  let theater = null;

  const mount = () => {
    try {
      if (mounted || unmounted) return;
      mounted = true;
      const win = getWindow();
      if (win && typeof win.addEventListener === "function") {
        win.addEventListener(eventName, onWindowEvent);
      }
      const bridge = getBridge();
      if (bridge && typeof bridge.subscribe === "function") {
        try {
          const unsubscribe = bridge.subscribe(onHostEvent);
          if (typeof unsubscribe === "function") bubbleUnsubscribe = unsubscribe;
        } catch (_) {}
      }
      if (win && typeof win.addEventListener === "function") {
        bubblePageHide = () => {
          try {
            cleanupBubbleListeners();
          } catch (_) {}
        };
        win.addEventListener("pagehide", bubblePageHide);
      }
      theater = createTheater(context, { apiName, eventName });
      theater.mount();
      if (typeof context.blink === "function") {
        try {
          context.blink();
        } catch (_) {}
      }
      scheduleAutoOpen();
    } catch (_) {}
  };

  const cleanupBubbleListeners = () => {
    const win = getWindow();
    try {
      if (win && typeof win.removeEventListener === "function") {
        win.removeEventListener(eventName, onWindowEvent);
        if (bubblePageHide) win.removeEventListener("pagehide", bubblePageHide);
      }
    } catch (_) {}
    bubblePageHide = null;
    try {
      if (bubbleUnsubscribe) bubbleUnsubscribe();
    } catch (_) {}
    bubbleUnsubscribe = null;
    cancelAutoOpen();
    mounted = false;
  };

  const open = () => {
    try {
      stopAutoOpen();
      homeNote = "";
      navigatePanel("home", { reset: true });
    } catch (_) {}
  };

  const onHide = () => {
    // Bubble-only cleanup. Never touch an in-progress theater overlay.
    try {
      stopAutoOpen();
    } catch (_) {}
  };

  const unmount = () => {
    try {
      if (unmounted) return;
      unmounted = true;
      stopAutoOpen();
      cleanupBubbleListeners();
      if (theater && typeof theater.destroy === "function") {
        try {
          theater.destroy();
        } catch (_) {}
      }
    } catch (_) {}
  };

  return {
    id: experienceId,
    defaultAvatar: "web-apps",
    homeLabel: title,
    openOnClick: true,
    open,
    render,
    onAction,
    mount,
    onHide,
    unmount,
  };
}

const THEATER_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  .brix-root {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .brix-stage { position: fixed; inset: 0; pointer-events: none; }
  .brix-agent {
    --brix-base: #dc2626;
    --brix-dark: #7f1d1d;
    --brix-light: #fecaca;
    position: fixed;
    left: 0;
    top: 0;
    width: 52px;
    height: 52px;
    pointer-events: none;
    transform: translate3d(0, 0, 0);
    will-change: transform;
    z-index: 2;
  }
  .brix-agent--black {
    --brix-base: #1f2937;
    --brix-dark: #030712;
    --brix-light: #cbd5e1;
  }
  .brix-agent-figure {
    position: absolute;
    inset: 0;
    transform-origin: 50% 88%;
  }
  .brix-agent-svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, .45));
  }
  .brix-cube-body { fill: var(--brix-base); }
  .brix-cube-top { fill: rgba(255, 255, 255, .22); }
  .brix-cube-shade { fill: var(--brix-dark); opacity: .55; }
  .brix-cube-outline { stroke: rgba(255, 255, 255, .72); stroke-width: 1.1; }
  .brix-eyes, .brix-mouth { display: none; }
  .brix-agent:not([data-face]) .brix-eyes--neutral,
  .brix-agent[data-face="neutral"] .brix-eyes--neutral,
  .brix-agent[data-face="smile"] .brix-eyes--happy,
  .brix-agent[data-face="celebrate"] .brix-eyes--happy,
  .brix-agent[data-face="bow"] .brix-eyes--happy,
  .brix-agent[data-face="frown"] .brix-eyes--sad,
  .brix-agent[data-face="concerned"] .brix-eyes--sad,
  .brix-agent[data-face="think"] .brix-eyes--think,
  .brix-agent[data-face="eye-roll"] .brix-eyes--roll,
  .brix-agent[data-face="tantrum"] .brix-eyes--squeeze {
    display: inline;
  }
  .brix-agent:not([data-face]) .brix-mouth--neutral,
  .brix-agent[data-face="neutral"] .brix-mouth--neutral,
  .brix-agent[data-face="smile"] .brix-mouth--smile,
  .brix-agent[data-face="celebrate"] .brix-mouth--smile,
  .brix-agent[data-face="bow"] .brix-mouth--smile,
  .brix-agent[data-face="frown"] .brix-mouth--frown,
  .brix-agent[data-face="concerned"] .brix-mouth--concerned,
  .brix-agent[data-face="think"] .brix-mouth--think,
  .brix-agent[data-face="eye-roll"] .brix-mouth--smirk,
  .brix-agent[data-face="tantrum"] .brix-mouth--tantrum {
    display: inline;
  }
  .brix-gamepad { transform-box: fill-box; transform-origin: center; }
  .brix-agent-tear { opacity: 0; transform-box: fill-box; transform-origin: center; }
  .brix-agent-badge {
    position: absolute;
    left: 50%;
    bottom: -10px;
    transform: translateX(-50%);
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(15, 23, 42, .86);
    border: 1px solid rgba(226, 232, 240, .35);
    color: #f8fafc;
    font: 700 8px/1.25 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    letter-spacing: .03em;
    white-space: nowrap;
  }
  .brix-agent--red .brix-agent-badge { border-color: rgba(248, 113, 113, .75); color: #fecaca; }
  .brix-agent--black .brix-agent-badge { border-color: rgba(148, 163, 184, .75); color: #e2e8f0; }
  .brix-agent-hash {
    position: absolute;
    left: 50%;
    top: -14px;
    transform: translateX(-50%);
    padding: 1px 4px;
    border-radius: 4px;
    background: rgba(15, 23, 42, .9);
    color: #a7f3d0;
    font: 600 8px/1.25 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    white-space: nowrap;
  }
  .brix-agent-hash:empty { display: none; }
  .brix-agent-delta {
    position: absolute;
    right: -8px;
    top: 2px;
    color: #fde68a;
    font: 800 11px/1 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    text-shadow: 0 1px 3px rgba(0, 0, 0, .65);
    opacity: 0;
  }
  .brix-agent-delta.is-visible { animation: brix-delta-pop 900ms ease-out; }
  .brix-agent-quip {
    position: absolute;
    left: 50%;
    top: -30px;
    transform: translateX(-50%);
    max-width: 128px;
    padding: 2px 5px;
    border-radius: 6px;
    border: 1px solid rgba(148, 163, 184, .5);
    background: rgba(15, 23, 42, .94);
    color: #f8fafc;
    font: 600 9px/1.25 ui-sans-serif, system-ui, sans-serif;
    white-space: nowrap;
    opacity: 0;
    visibility: hidden;
  }
  .brix-agent-quip.is-visible { opacity: 1; visibility: visible; }
  .brix-agent.is-pressing .brix-gamepad { animation: brix-press 260ms ease-out; }
  .brix-agent.is-beat .brix-gamepad { animation: brix-beat 300ms ease-out; }
  .brix-agent.is-bounce .brix-agent-figure { animation: brix-bounce 430ms ease-out; }
  .brix-agent.is-celebrate .brix-agent-figure { animation: brix-celebrate 720ms ease-in-out; }
  .brix-agent.is-bowing .brix-agent-figure { animation: brix-bow 760ms ease-in-out forwards; }
  .brix-agent.is-tantrum .brix-agent-figure { animation: brix-tantrum 560ms ease-in-out; }
  .brix-agent.is-eye-roll .brix-agent-figure { animation: brix-tilt 620ms ease-in-out; }
  .brix-agent.is-glow .brix-agent-figure { animation: brix-glow 760ms ease-out; }
  .brix-agent.is-nod .brix-agent-figure { animation: brix-nod 500ms ease-in-out; }
  .brix-agent.is-sync .brix-agent-svg { animation: brix-sync 900ms ease-in-out infinite alternate; }
  .brix-agent.is-tearing .brix-agent-tear { animation: brix-tear-drop 1000ms ease-out; }
  @keyframes brix-press {
    0% { transform: scale(1, 1); }
    45% { transform: scale(1.16, .86) translateY(1px); }
    100% { transform: scale(1, 1); }
  }
  @keyframes brix-beat {
    0% { transform: scale(1); }
    50% { transform: scale(1.08) translateY(-1px); }
    100% { transform: scale(1); }
  }
  @keyframes brix-bounce {
    0% { transform: translateY(0) scale(1); }
    35% { transform: translateY(-9px) scale(1.05); }
    65% { transform: translateY(1px) scale(.98); }
    100% { transform: translateY(0) scale(1); }
  }
  @keyframes brix-celebrate {
    0% { transform: translateY(0) rotate(0deg) scale(1); }
    25% { transform: translateY(-10px) rotate(-5deg) scale(1.06); }
    50% { transform: translateY(0) rotate(4deg) scale(1); }
    75% { transform: translateY(-7px) rotate(-3deg) scale(1.05); }
    100% { transform: translateY(0) rotate(0deg) scale(1); }
  }
  @keyframes brix-bow {
    0% { transform: rotate(0deg) translateY(0); }
    45% { transform: rotate(-16deg) translateY(4px); }
    100% { transform: rotate(-10deg) translateY(3px); }
  }
  @keyframes brix-tantrum {
    0%, 100% { transform: translateX(0) rotate(0deg); }
    20% { transform: translateX(-4px) rotate(-7deg); }
    40% { transform: translateX(4px) rotate(7deg); }
    60% { transform: translateX(-3px) rotate(-5deg); }
    80% { transform: translateX(3px) rotate(5deg); }
  }
  @keyframes brix-tilt {
    0%, 100% { transform: rotate(0deg); }
    40% { transform: rotate(11deg) translateY(1px); }
    70% { transform: rotate(8deg); }
  }
  @keyframes brix-glow {
    0% { filter: drop-shadow(0 0 0 rgba(125, 211, 252, 0)); }
    40% { filter: drop-shadow(0 0 9px rgba(125, 211, 252, .95)); }
    100% { filter: drop-shadow(0 0 0 rgba(125, 211, 252, 0)); }
  }
  @keyframes brix-nod {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    40% { transform: translateY(4px) rotate(-3deg); }
    70% { transform: translateY(1px) rotate(1deg); }
  }
  @keyframes brix-sync {
    from { filter: drop-shadow(0 0 2px rgba(125, 211, 252, .3)); }
    to { filter: drop-shadow(0 0 8px rgba(125, 211, 252, .9)); }
  }
  @keyframes brix-tear-drop {
    0% { opacity: 0; transform: translateY(-2px) scale(.6); }
    18% { opacity: 1; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(12px) scale(.85); }
  }
  @keyframes brix-delta-pop {
    0% { opacity: 0; transform: translateY(4px) scale(.8); }
    20% { opacity: 1; transform: translateY(0) scale(1.08); }
    75% { opacity: 1; transform: translateY(-2px) scale(1); }
    100% { opacity: 0; transform: translateY(-6px) scale(.95); }
  }
  .brix-curtain {
    position: fixed;
    top: 0;
    bottom: 0;
    width: 51vw;
    z-index: 4;
    pointer-events: none;
    background:
      repeating-linear-gradient(90deg, rgba(0, 0, 0, .14) 0 14px, rgba(255, 255, 255, .04) 14px 28px),
      linear-gradient(90deg, #3f0a0a, #7f1d1d 40%, #3f0a0a);
    box-shadow: 0 0 34px rgba(0, 0, 0, .55);
    opacity: 1;
    transition: opacity 500ms ease;
  }
  .brix-curtain--left { left: 0; transform: translateX(-101%); }
  .brix-curtain--right {
    right: 0;
    transform: translateX(101%);
    background:
      repeating-linear-gradient(90deg, rgba(0, 0, 0, .14) 0 14px, rgba(255, 255, 255, .04) 14px 28px),
      linear-gradient(270deg, #3f0a0a, #7f1d1d 40%, #3f0a0a);
  }
  .brix-curtain.is-closing { animation: brix-curtain-left 620ms cubic-bezier(.25, .8, .3, 1) forwards; }
  .brix-curtain--right.is-closing { animation: brix-curtain-right 620ms cubic-bezier(.25, .8, .3, 1) forwards; }
  .brix-curtain.is-fading { opacity: 0; }
  @keyframes brix-curtain-left {
    from { transform: translateX(-101%); }
    to { transform: translateX(0); }
  }
  @keyframes brix-curtain-right {
    from { transform: translateX(101%); }
    to { transform: translateX(0); }
  }
  .brix-broker {
    position: fixed;
    right: 16px;
    bottom: 16px;
    width: min(310px, calc(100vw - 16px));
    max-width: 310px;
    z-index: 3;
    pointer-events: none;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 10px;
    line-height: 1.3;
    color: #e5e7eb;
    text-align: left;
  }
  .brix-broker[data-visible="false"] { display: none; }
  .brix-broker[data-collapsed="true"] {
    width: auto;
    max-width: min(246px, calc(100vw - 16px));
  }
  .brix-broker-toggle {
    display: flex;
    align-items: center;
    gap: .35rem;
    width: 100%;
    padding: 4px 7px;
    border: 1px solid #334155;
    border-radius: 7px;
    background: rgba(15, 23, 42, .93);
    color: #e2e8f0;
    font: inherit;
    font-size: 10px;
    line-height: 1.25;
    text-align: left;
    cursor: pointer;
    pointer-events: auto;
    box-shadow: 0 4px 14px rgba(0, 0, 0, .35);
  }
  .brix-broker[data-collapsed="true"] .brix-broker-toggle { width: auto; }
  .brix-broker-toggle:hover,
  .brix-broker-toggle:focus-visible { border-color: #38bdf8; outline: none; }
  .brix-broker-toggle-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: .02em;
  }
  .brix-broker-chevron { flex: none; color: #94a3b8; }
  .brix-broker-body {
    margin-top: 4px;
    padding: 4px 6px;
    border: 1px solid #334155;
    border-radius: 7px;
    background: rgba(15, 23, 42, .92);
    box-shadow: 0 6px 20px rgba(0, 0, 0, .35);
    max-height: 142px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    pointer-events: none;
    scrollbar-width: thin;
  }
  .brix-broker[data-collapsed="true"] .brix-broker-body { display: none; }
  .brix-broker-match {
    flex: none;
    margin-bottom: 2px;
    color: #93c5fd;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .brix-broker-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    display: block;
    flex: none;
  }
  .brix-broker-table thead { display: table; width: 100%; table-layout: fixed; }
  .brix-broker-table tbody {
    display: block;
    max-height: 62px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  .brix-broker-table tbody tr { display: table; width: 100%; table-layout: fixed; }
  .brix-broker-table th {
    padding: 1px 3px;
    border-bottom: 1px solid #334155;
    color: #94a3b8;
    font-weight: 600;
    text-align: left;
  }
  .brix-broker-table td {
    padding: 1px 3px;
    vertical-align: top;
    word-break: break-word;
  }
  .brix-broker-table th:first-child,
  .brix-broker-table td:first-child { width: 46px; color: #94a3b8; }
  .brix-broker-table tr[data-kind="match"] td:last-child { color: #fcd34d; }
  .brix-broker-table tr[data-kind="move"] td:last-child { color: #e2e8f0; }
  .brix-broker-table tr[data-kind="move"][data-ok="false"] td:last-child { color: #fca5a5; }
  .brix-verify {
    flex: none;
    margin-top: 3px;
    padding-top: 3px;
    border-top: 1px dashed #334155;
    display: flex;
    align-items: baseline;
    gap: 4px;
    color: #cbd5e1;
  }
  .brix-verify-label { flex: none; color: #a7f3d0; font-size: 9px; letter-spacing: .03em; white-space: nowrap; }
  .brix-verify[data-fail="true"] .brix-verify-label { color: #fca5a5; }
  .brix-verify-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (prefers-reduced-motion: reduce) {
    .brix-agent *,
    .brix-curtain,
    .brix-curtain * { animation: none !important; transition: none !important; }
    .brix-curtain { transform: none !important; opacity: .82; }
    .brix-curtain.is-fading { opacity: 0; }
  }
`;


function createTheater(ctx, options) {
  const context = ctx && typeof ctx === "object" ? ctx : {};
  const opts = options && typeof options === "object" ? options : {};
  const apiName = asText(opts.apiName || "BrixHost", 64) || "BrixHost";
  const eventName = asText(opts.eventName || "brix:event", 64) || "brix:event";

  let disabled = false;
  let curtainEnabled = CURTAIN_FEATURE_ENABLED;
  try {
    const params =
      context.PAGE_PARAMS && typeof context.PAGE_PARAMS.get === "function"
        ? context.PAGE_PARAMS
        : null;
    let flag = params ? params.get("theater") : null;
    if (flag == null) {
      const win = getWindow();
      if (win && win.location && typeof win.location.search === "string") {
        flag = new URLSearchParams(win.location.search).get("theater");
      }
    }
    const value = asText(flag, 12).toLowerCase();
    if (value === "0" || value === "false" || value === "off") disabled = true;
    let curtainFlag = params ? params.get("curtain") : null;
    if (curtainFlag == null) {
      const win = getWindow();
      if (win && win.location && typeof win.location.search === "string") {
        curtainFlag = new URLSearchParams(win.location.search).get("curtain");
      }
    }
    const curtainValue = asText(curtainFlag, 12).toLowerCase();
    if (curtainValue === "1" || curtainValue === "true" || curtainValue === "on") {
      curtainEnabled = true;
    }
  } catch (_) {}

  let mounted = false;
  let mounting = false;
  let destroyed = false;
  let suppressed = false;
  let mountAttempts = 0;
  let failureCount = 0;
  let hostEl = null;
  let coreShadow = null;
  let wrapEl = null;
  let root = null;
  let nested = null;
  let rootEl = null;
  let stageEl = null;
  let brokerEl = null;
  let brokerToggle = null;
  let brokerChevron = null;
  let brokerBody = null;
  let brokerMatchEl = null;
  let brokerTbody = null;
  let verifyEl = null;
  let verifyTextEl = null;
  let brokerCollapsed = false;
  let brokerUserToggled = false;
  let brokerVisible = false;

  let rafId = 0;
  let rafIsTimeout = false;
  let resizeObserver = null;
  const observed = new Set();
  const timers = new Set();
  let hostUnsubscribe = null;
  let pageHideHandler = null;
  let windowEventHandler = null;
  let layoutHandler = null;
  let docScrollHandler = null;
  const seenKeys = new Set();

  let runGen = 0;
  let moveToken = 0;
  let scenario = null;
  let agents = new Map();
  let bindings = new Map();
  let vmSelectors = new Map();
  let matches = new Map();
  let moveRows = [];
  let assertState = { passed: 0, failed: 0, latest: "", fail: false };
  let lastCapture = null;
  let lastMoveMeta = null;
  let scores = new Map();
  let curtainEls = [];
  let completedGen = -1;
  let winnerState = null;
  let stateValue = "idle";
  let reuseForNextStart = false;

  const getBridge = () => {
    const win = getWindow();
    if (!win) return null;
    try {
      const bridge = win[apiName];
      return bridge && typeof bridge === "object" ? bridge : null;
    } catch (_) {
      return null;
    }
  };

  const now = () => {
    try {
      const win = getWindow();
      if (win && win.performance && typeof win.performance.now === "function") {
        return win.performance.now();
      }
    } catch (_) {}
    return Date.now();
  };

  const reducedMotion = () => {
    try {
      const win = getWindow();
      if (win && typeof win.matchMedia === "function") {
        const media = win.matchMedia("(prefers-reduced-motion: reduce)");
        return Boolean(media && media.matches);
      }
    } catch (_) {}
    return false;
  };

  const setAttr = (el, name, value) => {
    try {
      if (el && typeof el.setAttribute === "function") {
        el.setAttribute(name, String(value));
      }
    } catch (_) {}
  };

  const createEl = (tag, className) => {
    try {
      const doc = getDocument();
      if (!doc || typeof doc.createElement !== "function") return null;
      const el = doc.createElement(tag);
      if (el && className) el.className = className;
      return el;
    } catch (_) {
      return null;
    }
  };

  const appendChild = (parent, child) => {
    try {
      if (parent && child && typeof parent.appendChild === "function") {
        parent.appendChild(child);
      }
    } catch (_) {}
  };

  const registerFailure = () => {
    failureCount += 1;
    if (failureCount >= FAILURE_LIMIT) {
      disabled = true;
      try {
        destroy();
      } catch (_) {}
    }
  };

  const cancelFrame = () => {
    try {
      if (!rafId) return;
      const win = getWindow();
      if (win) {
        if (rafIsTimeout && typeof win.clearTimeout === "function") {
          win.clearTimeout(rafId);
        } else if (typeof win.cancelAnimationFrame === "function") {
          win.cancelAnimationFrame(rafId);
        }
      }
    } catch (_) {}
    rafId = 0;
    rafIsTimeout = false;
  };

  const requestFrame = () => {
    try {
      if (destroyed || !mounted || suppressed || rafId) return;
      const win = getWindow();
      if (win && typeof win.requestAnimationFrame === "function") {
        rafId = win.requestAnimationFrame((stamp) => {
          rafId = 0;
          rafIsTimeout = false;
          runFrame(typeof stamp === "number" ? stamp : now());
        });
      } else if (win && typeof win.setTimeout === "function") {
        rafId = win.setTimeout(() => {
          rafId = 0;
          rafIsTimeout = false;
          runFrame(now());
        }, 16);
        rafIsTimeout = true;
      } else {
        runFrame(now());
      }
    } catch (err) {
      registerFailure(err);
    }
  };

  const cancelTimer = (entry) => {
    if (!entry) return;
    try {
      if (typeof entry.cancel === "function") entry.cancel();
    } catch (_) {}
  };

  const clearTimers = () => {
    for (const entry of Array.from(timers)) cancelTimer(entry);
    timers.clear();
  };

  const later = (fn, ms) => {
    try {
      const win = getWindow();
      if (!win || typeof win.setTimeout !== "function") return null;
      if (timers.size >= MAX_TIMERS) {
        const oldest = timers.values().next().value;
        if (oldest) cancelTimer(oldest);
      }
      let id = 0;
      let cancelled = false;
      const entry = {
        cancel: () => {
          if (cancelled) return;
          cancelled = true;
          try {
            if (typeof win.clearTimeout === "function") win.clearTimeout(id);
          } catch (_) {}
          timers.delete(entry);
        },
      };
      id = win.setTimeout(
        () => {
          if (cancelled) return;
          entry.cancel();
          if (destroyed) return;
          try {
            fn();
          } catch (err) {
            registerFailure(err);
          }
        },
        Math.max(0, Number(ms) || 0),
      );
      timers.add(entry);
      return entry;
    } catch (err) {
      registerFailure(err);
      return null;
    }
  };

  const setTheaterState = (value) => {
    stateValue = value;
    setAttr(root, "data-brix-theater-state", value);
    setAttr(rootEl, "data-brix-theater-state", value);
  };

  const viewport = () => {
    try {
      const win = getWindow();
      const doc = getDocument();
      const width =
        (win && win.innerWidth) ||
        (doc && doc.documentElement && doc.documentElement.clientWidth) ||
        1024;
      const height =
        (win && win.innerHeight) ||
        (doc && doc.documentElement && doc.documentElement.clientHeight) ||
        768;
      return { width: Number(width) || 1024, height: Number(height) || 768 };
    } catch (_) {
      return { width: 1024, height: 768 };
    }
  };

  const applyBrokerCollapsed = (collapsed) => {
    brokerCollapsed = Boolean(collapsed);
    setAttr(brokerEl, "data-collapsed", brokerCollapsed ? "true" : "false");
    setAttr(brokerToggle, "aria-expanded", brokerCollapsed ? "false" : "true");
    if (brokerChevron) brokerChevron.textContent = brokerCollapsed ? "▸" : "▾";
  };

  const setBrokerVisible = (visible) => {
    const next = Boolean(visible);
    brokerVisible = next;
    setAttr(brokerEl, "data-visible", next ? "true" : "false");
    try {
      if (brokerEl && brokerEl.style) brokerEl.style.display = next ? "" : "none";
    } catch (_) {}
  };

  const observeElement = (el) => {
    try {
      if (!resizeObserver || !el || observed.has(el)) return;
      resizeObserver.observe(el);
      observed.add(el);
    } catch (_) {}
  };

  const forgetElement = (el) => {
    try {
      if (!resizeObserver || !el || !observed.has(el)) return;
      resizeObserver.unobserve(el);
      observed.delete(el);
    } catch (_) {}
  };

  const agentFigure = (seat, vmId) => {
    const color = colorForSeat(seat);
    const el = createEl("div", `brix-agent brix-agent--${color}`);
    if (!el) return null;
    setAttr(el, "data-theater", "agent");
    setAttr(el, "data-seat", String(seat));
    setAttr(el, "data-color", color);
    setAttr(el, "data-face", "neutral");
    if (vmId != null && vmId !== "") setAttr(el, "data-vm-id", String(vmId));
    const figure = createEl("div", "brix-agent-figure");
    if (figure) {
      try {
        figure.innerHTML = AGENT_SVG;
      } catch (_) {}
    }
    const badge = createEl("div", "brix-agent-badge");
    if (badge) badge.textContent = seat === 1 ? "P1 · RED" : "P2 · BLACK";
    const hashEl = createEl("div", "brix-agent-hash");
    setAttr(hashEl, "data-theater", "agent-hash");
    const deltaEl = createEl("div", "brix-agent-delta");
    setAttr(deltaEl, "data-theater", "agent-delta");
    const quipEl = createEl("div", "brix-agent-quip");
    setAttr(quipEl, "data-theater", "agent-quip");
    quipEl.textContent = "";
    appendChild(el, figure);
    appendChild(el, hashEl);
    appendChild(el, deltaEl);
    appendChild(el, quipEl);
    return {
      el,
      figure,
      badge,
      hashEl,
      deltaEl,
      quipEl,
      seat,
      color,
      vmId: null,
      selector: "",
      x: 0,
      y: 0,
      targetX: null,
      targetY: null,
      fromX: 0,
      fromY: 0,
      travelStart: 0,
      travelDuration: 420,
      traveling: false,
      awaitingTravel: false,
      placed: false,
      faceTimer: null,
      beatTimer: null,
      quipTimer: null,
      deltaTimer: null,
      tearTimer: null,
      thinkTimer: null,
      token: 0,
      busyUntil: 0,
    };
  };

  const setBrokerCollapsedInitial = () => {
    const { width } = viewport();
    if (!brokerUserToggled) applyBrokerCollapsed(width < 700);
  };

  const buildChrome = (doc) => {
    root = createEl("div");
    if (!root) return false;
    root.id = "idx-brix-theater";
    setAttr(root, "aria-hidden", "true");
    setAttr(root, "data-brix-theater-state", "idle");
    try {
      root.style.position = "fixed";
      root.style.inset = "0";
      root.style.pointerEvents = "none";
      root.style.zIndex = "1";
    } catch (_) {}

    let stale = null;
    try {
      if (typeof coreShadow.querySelector === "function") {
        stale = coreShadow.querySelector("#idx-brix-theater");
      }
    } catch (_) {}
    if (stale && stale !== root) removeNode(stale);
    appendChild(coreShadow, root);

    if (typeof root.attachShadow !== "function") {
      removeNode(root);
      root = null;
      return false;
    }
    nested = root.attachShadow({ mode: "open" });
    if (!nested) {
      removeNode(root);
      root = null;
      return false;
    }
    const styleEl = createEl("style");
    if (styleEl) {
      styleEl.textContent = THEATER_CSS;
      appendChild(nested, styleEl);
    }
    rootEl = createEl("div", "brix-root");
    setAttr(rootEl, "data-theater", "root");
    setAttr(rootEl, "data-brix-theater-state", "idle");
    appendChild(nested, rootEl);
    stageEl = createEl("div", "brix-stage");
    setAttr(stageEl, "data-theater", "stage");
    appendChild(rootEl, stageEl);

    brokerEl = createEl("div", "brix-broker");
    setAttr(brokerEl, "data-theater", "broker");
    brokerToggle = createEl("button", "brix-broker-toggle");
    setAttr(brokerToggle, "type", "button");
    setAttr(brokerToggle, "data-theater", "broker-toggle");
    setAttr(
      brokerToggle,
      "aria-label",
      "Toggle simulated FastAPI plus SQLite broker log (in-tab)",
    );
    const textSpan = createEl("span", "brix-broker-toggle-text");
    if (textSpan) textSpan.textContent = "SIMULATED FastAPI + SQLite broker (in-tab)";
    brokerChevron = createEl("span", "brix-broker-chevron");
    setAttr(brokerChevron, "aria-hidden", "true");
    if (brokerChevron) brokerChevron.textContent = "▾";
    appendChild(brokerToggle, textSpan);
    appendChild(brokerToggle, brokerChevron);
    appendChild(brokerEl, brokerToggle);

    brokerBody = createEl("div", "brix-broker-body");
    setAttr(brokerBody, "data-theater", "broker-body");
    brokerMatchEl = createEl("div", "brix-broker-match");
    setAttr(brokerMatchEl, "data-theater", "broker-match");
    if (brokerMatchEl) brokerMatchEl.textContent = "No match configured yet";
    appendChild(brokerBody, brokerMatchEl);

    const table = createEl("table", "brix-broker-table");
    setAttr(table, "data-theater", "broker-table");
    const thead = createEl("thead");
    const headRow = createEl("tr");
    const th1 = createEl("th");
    const th2 = createEl("th");
    if (th1) th1.textContent = "#";
    if (th2) th2.textContent = "simulated broker log (in-tab)";
    appendChild(headRow, th1);
    appendChild(headRow, th2);
    appendChild(thead, headRow);
    brokerTbody = createEl("tbody");
    setAttr(brokerTbody, "data-theater", "broker-rows");
    appendChild(table, thead);
    appendChild(table, brokerTbody);
    appendChild(brokerBody, table);

    verifyEl = createEl("div", "brix-verify");
    setAttr(verifyEl, "data-theater", "verify");
    setAttr(verifyEl, "data-fail", "false");
    const verifyLabel = createEl("span", "brix-verify-label");
    if (verifyLabel) verifyLabel.textContent = "VERIFY · asserts (not POSTs)";
    verifyTextEl = createEl("span", "brix-verify-text");
    setAttr(verifyTextEl, "data-theater", "verify-text");
    if (verifyTextEl) verifyTextEl.textContent = "—";
    appendChild(verifyEl, verifyLabel);
    appendChild(verifyEl, verifyTextEl);
    appendChild(brokerBody, verifyEl);
    appendChild(brokerEl, brokerBody);
    appendChild(rootEl, brokerEl);

    const onToggle = (event) => {
      try {
        if (event && typeof event.stopPropagation === "function") event.stopPropagation();
        if (event && typeof event.preventDefault === "function") event.preventDefault();
        brokerUserToggled = true;
        applyBrokerCollapsed(!brokerCollapsed);
      } catch (err) {
        registerFailure(err);
      }
    };
    const onTogglePress = (event) => {
      try {
        if (event && typeof event.stopPropagation === "function") event.stopPropagation();
      } catch (_) {}
    };
    try {
      if (brokerToggle && typeof brokerToggle.addEventListener === "function") {
        brokerToggle.addEventListener("click", onToggle);
        brokerToggle.addEventListener("pointerdown", onTogglePress);
      }
    } catch (_) {}
    setBrokerCollapsedInitial();
    setBrokerVisible(false);
    return true;
  };

  const readSeen = (envelope) => {
    const key = eventKey(envelope);
    if (!key) return false;
    if (seenKeys.has(key)) return true;
    seenKeys.add(key);
    if (seenKeys.size > MAX_SEEN_EVENTS) {
      const first = seenKeys.values().next().value;
      if (first) seenKeys.delete(first);
    }
    return false;
  };

  const ingestEvent = (raw, seed = false) => {
    try {
      if (destroyed || disabled) return;
      const envelope = readEventEnvelope(raw);
      if (!envelope) return;
      if (readSeen(envelope)) return;
      processEvent(envelope, Boolean(seed));
      requestFrame();
    } catch (err) {
      registerFailure(err);
    }
  };

  const seedFromBridge = () => {
    const bridge = getBridge();
    if (!bridge) return;
    try {
      if (typeof bridge.getEvents === "function") {
        const events = bridge.getEvents(150);
        if (Array.isArray(events)) {
          events.forEach((event) => {
            try {
              ingestEvent(event, true);
            } catch (err) {
              registerFailure(err);
            }
          });
        }
      }
    } catch (err) {
      registerFailure(err);
    }
    try {
      if (typeof bridge.getSnapshot === "function") {
        applySnapshot(bridge.getSnapshot());
      }
    } catch (err) {
      registerFailure(err);
    }
  };

  const mount = () => {
    if (destroyed || disabled || mounted || mounting) return;
    mounting = true;
    try {
      const win = getWindow();
      const doc = getDocument();
      if (!win || !doc) return;
      hostEl =
        (typeof doc.getElementById === "function" && doc.getElementById("idx-agent")) ||
        (typeof doc.querySelector === "function" && doc.querySelector("#idx-agent")) ||
        null;
      coreShadow = hostEl && hostEl.shadowRoot ? hostEl.shadowRoot : null;
      if (!coreShadow || typeof coreShadow.appendChild !== "function") {
        mountAttempts += 1;
        if (mountAttempts <= 5) later(mount, 150);
        return;
      }
      wrapEl =
        typeof coreShadow.querySelector === "function"
          ? coreShadow.querySelector(".wrap")
          : null;
      if (!buildChrome(doc)) {
        disabled = true;
        return;
      }
      if (suppressed) {
        if (rootEl && rootEl.style) rootEl.style.display = "none";
        setTheaterState("hidden");
      }

      windowEventHandler = (event) => {
        try {
          const detail = event && event.detail;
          if (detail && typeof detail === "object") ingestEvent(detail, false);
        } catch (err) {
          registerFailure(err);
        }
      };
      layoutHandler = () => {
        try {
          requestFrame();
        } catch (err) {
          registerFailure(err);
        }
      };
      docScrollHandler = layoutHandler;
      pageHideHandler = () => {
        try {
          destroy();
        } catch (_) {}
      };
      try {
        if (typeof win.addEventListener === "function") {
          win.addEventListener(eventName, windowEventHandler);
          win.addEventListener("resize", layoutHandler, { passive: true });
          win.addEventListener("scroll", layoutHandler, { passive: true, capture: true });
          win.addEventListener("orientationchange", layoutHandler, { passive: true });
          win.addEventListener("pagehide", pageHideHandler);
        }
        if (typeof doc.addEventListener === "function") {
          doc.addEventListener("scroll", docScrollHandler, { passive: true, capture: true });
        }
      } catch (_) {}

      try {
        if (typeof win.ResizeObserver === "function") {
          resizeObserver = new win.ResizeObserver(() => {
            try {
              requestFrame();
            } catch (err) {
              registerFailure(err);
            }
          });
          observeElement(hostEl);
          observeElement(wrapEl);
        }
      } catch (_) {}

      const bridge = getBridge();
      if (bridge && typeof bridge.subscribe === "function") {
        try {
          const unsubscribe = bridge.subscribe((event) => {
            try {
              ingestEvent(event, false);
            } catch (err) {
              registerFailure(err);
            }
          });
          if (typeof unsubscribe === "function") hostUnsubscribe = unsubscribe;
        } catch (_) {}
      }

      mounted = true;
      failureCount = 0;
      seedFromBridge();
      requestFrame();
    } catch (err) {
      registerFailure(err);
    } finally {
      mounting = false;
    }
  };

  const applyAgentPosition = (agent) => {
    try {
      if (!agent || !agent.el || !agent.el.style) return;
      agent.el.style.transform = `translate3d(${Math.round(agent.x)}px, ${Math.round(agent.y)}px, 0)`;
    } catch (_) {}
  };

  const cancelAgentTimer = (agent, key) => {
    if (!agent) return;
    const timer = agent[key];
    if (timer) {
      cancelTimer(timer);
      agent[key] = null;
    }
  };

  const cancelAgentTimers = (agent) => {
    if (!agent) return;
    ["faceTimer", "beatTimer", "quipTimer", "deltaTimer", "tearTimer", "thinkTimer"].forEach(
      (key) => cancelAgentTimer(agent, key),
    );
  };

  const removeAgents = () => {
    agents.forEach((agent) => {
      cancelAgentTimers(agent);
      removeNode(agent.el);
    });
    agents.clear();
  };

  const removeCurtain = () => {
    curtainEls.forEach((el) => removeNode(el));
    curtainEls = [];
  };

  const clearScene = () => {
    clearTimers();
    cancelFrame();
    removeAgents();
    removeCurtain();
    bindings.clear();
    vmSelectors.clear();
    matches.clear();
    moveRows = [];
    scores.clear();
    lastCapture = null;
    lastMoveMeta = null;
    winnerState = null;
    completedGen = -1;
    scenario = null;
    assertState = { passed: 0, failed: 0, latest: "", fail: false };
    for (const el of Array.from(observed)) {
      if (el !== hostEl && el !== wrapEl) forgetElement(el);
    }
    renderBroker();
    if (!suppressed) setTheaterState("idle");
  };

  const matchKey = (game, matchId) =>
    `${asText(game, 24) || "match"}:${asText(matchId, 24) || "0"}`;

  const seatLabelFor = (entry, seat) => {
    if (!entry) return "—";
    if (entry.vmId != null && entry.vmId !== "") return vmLabelFromId(entry.vmId);
    if (entry.name) return asText(entry.name, 24);
    return `P${seat}`;
  };

  const seatEntries = (match) => {
    const seats = [];
    for (let seat = 1; seat <= 4; seat += 1) {
      if (match.seats[seat]) seats.push(match.seats[seat]);
    }
    return seats;
  };

  const matchRowText = (match) => {
    const seat1 = seatLabelFor(match.seats[1], 1);
    const seat2 = seatLabelFor(match.seats[2], 2);
    let text = `#${match.matchId} ${match.game} ${seat1} vs ${seat2}`;
    const extra = seatEntries(match).filter((entry) => entry.seat > 2);
    if (extra.length) {
      text += ` + ${extra.map((entry) => seatLabelFor(entry, entry.seat)).join(", ")}`;
    }
    return text;
  };

  const matchInfoText = (match) => {
    if (!match) return "No match configured yet";
    const parts = [];
    for (let seat = 1; seat <= 2; seat += 1) {
      const entry = match.seats[seat];
      if (entry) {
        const color = entry.color ? `/${asText(entry.color, 12)}` : "";
        parts.push(`P${seat} ${seatLabelFor(entry, seat)}${color ? ` (${color.slice(1)})` : ""}`);
      } else {
        parts.push(`P${seat} —`);
      }
    }
    return `match #${match.matchId} ${match.game} · ${parts.join(" vs ")}`;
  };

  const latestMatch = () => {
    let best = null;
    matches.forEach((match) => {
      if (!best || match.order > best.order) best = match;
    });
    return best;
  };

  const renderBroker = () => {
    try {
      setBrokerVisible(Boolean(scenario) && !suppressed);
      const match = latestMatch();
      if (brokerMatchEl) {
        brokerMatchEl.textContent = matchInfoText(match);
      }
      if (brokerTbody) {
        while (brokerTbody.firstChild) removeNode(brokerTbody.firstChild);
        const matchList = Array.from(matches.values())
          .sort((a, b) => a.order - b.order)
          .slice(-MAX_MATCH_ROWS)
          .map((entry) => ({ kind: "match", tag: "MATCH", text: matchRowText(entry), ok: true }));
        const rows = [
          ...matchList,
          ...moveRows.slice(-MAX_MOVE_ROWS).map((entry) => ({
            kind: "move",
            tag: entry.seq != null ? `#${entry.seq}` : "MOVE",
            text: entry.text,
            ok: entry.ok,
          })),
        ].slice(-8);
        rows.forEach((row) => {
          const tr = createEl("tr");
          setAttr(tr, "data-theater", "broker-row");
          setAttr(tr, "data-kind", row.kind);
          if (row.kind === "move") setAttr(tr, "data-ok", row.ok ? "true" : "false");
          const tdTag = createEl("td");
          const tdText = createEl("td");
          if (tdTag) tdTag.textContent = row.tag;
          if (tdText) tdText.textContent = row.text;
          appendChild(tr, tdTag);
          appendChild(tr, tdText);
          appendChild(brokerTbody, tr);
        });
      }
      if (verifyTextEl) {
        const total = assertState.passed + assertState.failed;
        if (!total) {
          verifyTextEl.textContent = "—";
        } else {
          const latest = assertState.latest ? ` · latest: ${assertState.latest}` : "";
          verifyTextEl.textContent = `${assertState.fail ? "FAIL" : "PASS"} · ${assertState.passed} passed · ${assertState.failed} failed${latest}`;
        }
      }
      if (verifyEl) setAttr(verifyEl, "data-fail", assertState.fail ? "true" : "false");
      if (brokerTbody) {
        try {
          brokerTbody.scrollTop = brokerTbody.scrollHeight;
        } catch (_) {}
      }
      if (brokerBody) {
        try {
          brokerBody.scrollTop = brokerBody.scrollHeight;
        } catch (_) {}
      }
    } catch (err) {
      registerFailure(err);
    }
  };

  const addMoveRow = (row) => {
    moveRows.push(row);
    if (moveRows.length > MAX_MOVE_ROWS * 3) {
      moveRows = moveRows.slice(-MAX_MOVE_ROWS * 2);
    }
    renderBroker();
  };

  const seatForVm = (vmIdOrTarget) => {
    const raw = asText(vmIdOrTarget, 64);
    if (!raw) return null;
    const direct = normalizeSeat(raw);
    if (direct) return direct;
    const lower = raw.toLowerCase();
    try {
      for (const agent of agents.values()) {
        if (agent.vmId != null) {
          const agentVm = String(agent.vmId);
          if (agentVm === raw || vmLabelFromId(agent.vmId) === lower) return agent.seat;
        }
      }
      for (const [vmId, seat] of bindings) {
        if (String(vmId) === raw || vmLabelFromId(vmId) === lower) return seat;
      }
    } catch (_) {}
    return null;
  };

  const agentForSeat = (seat) => agents.get(seat) || null;

  const agentForVm = (vmId) => {
    const seat = seatForVm(vmId);
    return seat ? agentForSeat(seat) : null;
  };

  const findCanvasForAgent = (agent) => {
    if (!agent) return null;
    const doc = getDocument();
    if (!doc) return null;
    const vmId = agent.vmId;
    if (vmId == null || vmId === "") return null;
    const aliases = new Set([String(vmId), vmLabelFromId(vmId)]);
    try {
      if (typeof doc.querySelectorAll === "function") {
        const canvases = Array.from(
          doc.querySelectorAll("canvas[data-brix-vm], canvas[data-vm-id], canvas"),
        );
        for (const canvas of canvases) {
          if (!canvas || typeof canvas.getAttribute !== "function") continue;
          const attrVm = canvas.getAttribute("data-brix-vm") || "";
          const attrId = canvas.getAttribute("data-vm-id") || "";
          if (aliases.has(attrVm) || aliases.has(attrId)) return canvas;
        }
      }
    } catch (_) {}
    try {
      const numeric = Number(String(vmId).replace(/^vm-0*/i, "")) || Number(vmId);
      if (numeric === 1 && typeof doc.getElementById === "function") {
        const primary = doc.getElementById("screen");
        if (primary) return primary;
      }
      if (numeric >= 2 && typeof doc.getElementById === "function") {
        const extra = doc.getElementById(`screen-vm-${String(numeric).padStart(2, "0")}`);
        if (extra) return extra;
      }
    } catch (_) {}
    if (agent.selector) {
      try {
        if (typeof doc.querySelector === "function") {
          const found = doc.querySelector(agent.selector);
          if (found) return found;
        }
      } catch (_) {}
    }
    return null;
  };

  const bindAgent = (seat, vmId, selector) => {
    const agent = agentForSeat(seat);
    if (!agent) return;
    if (vmId != null && vmId !== "") {
      if (agent.vmId != null && String(agent.vmId) !== String(vmId)) {
        bindings.delete(String(agent.vmId));
      }
      agent.vmId = vmId;
      bindings.set(String(vmId), seat);
      setAttr(agent.el, "data-vm-id", String(vmId));
    }
    if (selector) {
      agent.selector = asText(selector, 200);
      if (agent.vmId != null) {
        vmSelectors.set(String(agent.vmId), agent.selector);
      }
    } else if (agent.vmId != null && !agent.selector) {
      agent.selector = vmSelectors.get(String(agent.vmId)) || "";
    }
    observeElement(findCanvasForAgent(agent));
  };

  const seatMapFromVms = (vms) => {
    const result = { 1: null, 2: null };
    const list = Array.isArray(vms) ? vms : [];
    list.forEach((vm, index) => {
      if (!vm || typeof vm !== "object") return;
      const vmId = vm.vmId != null ? vm.vmId : vm.id != null ? vm.id : vm.slot;
      if (vmId == null || vmId === "") return;
      const seat =
        normalizeSeat(vm.seat) ||
        seatFromColor(vm.color) ||
        normalizeSeat(vm.slot) ||
        (list.length <= 2 ? (index === 0 ? 1 : 2) : null);
      if (seat === 1 && result[1] == null) result[1] = vmId;
      else if (seat === 2 && result[2] == null) result[2] = vmId;
      else if (seat == null && result[1] == null) result[1] = vmId;
      else if (seat == null && result[2] == null) result[2] = vmId;
      if (vm.canvasSelector) vmSelectors.set(String(vmId), asText(vm.canvasSelector, 200));
    });
    return result;
  };

  const computeTargets = () => {
    const result = new Map();
    const { width: vw, height: vh } = viewport();
    agents.forEach((agent) => {
      const canvas = findCanvasForAgent(agent);
      if (!canvas) return;
      observeElement(canvas);
      let rect = null;
      try {
        if (typeof canvas.getBoundingClientRect === "function") {
          rect = canvas.getBoundingClientRect();
        }
      } catch (_) {}
      if (!rect || (!(rect.width > 0) && !(rect.height > 0))) return;
      const maxX = Math.max(4, vw - AGENT_SIZE - 4);
      const maxY = Math.max(4, vh - AGENT_SIZE - 4);
      const x = clamp(rect.right - AGENT_SIZE - 8, 4, maxX);
      const y = clamp(rect.bottom - AGENT_SIZE - 8, 4, maxY);
      result.set(agent.seat, { x, y });
    });
    return result;
  };

  const agentsMissingAnchors = () => {
    for (const agent of agents.values()) {
      if (agent.vmId != null && agent.vmId !== "" && !findCanvasForAgent(agent)) return true;
    }
    return false;
  };

  const mascotRect = () => {
    try {
      if (!coreShadow || typeof coreShadow.querySelector !== "function") return null;
      const mascot = coreShadow.querySelector(".mascot");
      if (!mascot || typeof mascot.getBoundingClientRect !== "function") return null;
      const rect = mascot.getBoundingClientRect();
      if (rect && (rect.width > 0 || rect.height > 0)) return rect;
    } catch (_) {}
    return null;
  };

  const spawnAgents = (initialBySeat, seed) => {
    const reduced = reducedMotion();
    const rect = mascotRect();
    const { width: vw, height: vh } = viewport();
    const maxX = Math.max(4, vw - AGENT_SIZE - 4);
    const maxY = Math.max(4, vh - AGENT_SIZE - 4);
    const spawnX = rect
      ? clamp(rect.left + rect.width / 2 - AGENT_SIZE / 2, 4, maxX)
      : clamp(vw - AGENT_SIZE - 24, 4, maxX);
    const spawnY = rect
      ? clamp(rect.top + rect.height / 2 - AGENT_SIZE / 2, 4, maxY)
      : clamp(vh - AGENT_SIZE - 24, 4, maxY);
    [1, 2].forEach((seat) => {
      const vmId =
        initialBySeat && initialBySeat[seat] != null && initialBySeat[seat] !== ""
          ? initialBySeat[seat]
          : null;
      const agent = agentFigure(seat, vmId);
      if (!agent) return;
      if (vmId != null) {
        agent.vmId = vmId;
        bindings.set(String(vmId), seat);
        agent.selector = vmSelectors.get(String(vmId)) || "";
      }
      agents.set(seat, agent);
      appendChild(stageEl, agent.el);
    });
    const targets = computeTargets();
    agents.forEach((agent, seat) => {
      const target = targets.get(seat);
      const startX = clamp(spawnX + (seat === 2 ? 12 : 0), 4, maxX);
      const startY = clamp(spawnY, 4, maxY);
      agent.x = startX;
      agent.y = startY;
      agent.fromX = startX;
      agent.fromY = startY;
      agent.placed = true;
      if (seed || reduced) {
        agent.x = target ? target.x : startX;
        agent.y = target ? target.y : startY;
        agent.targetX = agent.x;
        agent.targetY = agent.y;
        agent.traveling = false;
        agent.awaitingTravel = false;
      } else if (target) {
        agent.targetX = target.x;
        agent.targetY = target.y;
        agent.travelStart = now();
        agent.travelDuration = 420;
        agent.traveling = true;
        agent.awaitingTravel = false;
      } else {
        agent.targetX = startX;
        agent.targetY = startY;
        agent.traveling = false;
        agent.awaitingTravel = true;
      }
      applyAgentPosition(agent);
    });
    const gen = runGen;
    let attempts = 0;
    const retry = () => {
      try {
        if (destroyed || gen !== runGen || !agents.size) return;
        if (agentsMissingAnchors()) {
          attempts += 1;
          if (attempts <= 8) later(retry, 250);
        }
        requestFrame();
      } catch (err) {
        registerFailure(err);
      }
    };
    if (agentsMissingAnchors()) later(retry, 250);
  };

  const updateBrokerLayout = () => {
    if (!brokerEl) return;
    const { width: vw, height: vh } = viewport();
    let right = 16;
    let bottom = 16;
    let wrapTop = vh;
    try {
      if (wrapEl && typeof wrapEl.getBoundingClientRect === "function") {
        const rect = wrapEl.getBoundingClientRect();
        if (rect && (rect.width > 0 || rect.height > 0)) {
          right = Math.max(8, vw - rect.right);
          bottom = Math.max(8, vh - rect.top + 8);
          wrapTop = rect.top;
        }
      }
    } catch (_) {}
    try {
      if (brokerEl.style) {
        brokerEl.style.right = `${Math.round(right)}px`;
        brokerEl.style.bottom = `${Math.round(bottom)}px`;
      }
    } catch (_) {}
    if (!brokerUserToggled) {
      const shouldCollapse = vw < 700 || wrapTop < 110;
      if (shouldCollapse !== brokerCollapsed) applyBrokerCollapsed(shouldCollapse);
    }
  };

  const runFrame = (stamp) => {
    if (destroyed || !mounted || suppressed) return;
    try {
      const time = typeof stamp === "number" ? stamp : now();
      const { width: vw, height: vh } = viewport();
      const maxX = Math.max(4, vw - AGENT_SIZE - 4);
      const maxY = Math.max(4, vh - AGENT_SIZE - 4);
      const targets = computeTargets();
      [1, 2].forEach((seat) => {
        const agent = agentForSeat(seat);
        if (!agent) return;
        const target = targets.get(seat);
        if (target) {
          agent.targetX = target.x;
          agent.targetY = target.y;
        } else if (agent.targetX == null) {
          agent.targetX = agent.x;
          agent.targetY = agent.y;
        }
      });
      let anyTraveling = false;
      const reduced = reducedMotion();
      agents.forEach((agent) => {
        const tx = agent.targetX != null ? agent.targetX : agent.x;
        const ty = agent.targetY != null ? agent.targetY : agent.y;
        if (agent.awaitingTravel && targets.has(agent.seat)) {
          agent.awaitingTravel = false;
          if (reduced) {
            agent.x = tx;
            agent.y = ty;
            applyAgentPosition(agent);
          } else {
            agent.fromX = agent.x;
            agent.fromY = agent.y;
            agent.travelStart = time;
            agent.travelDuration = 420;
            agent.traveling = true;
          }
        }
        if (agent.traveling) {
          const progress = reduced
            ? 1
            : clamp((time - agent.travelStart) / Math.max(1, agent.travelDuration), 0, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          agent.x = agent.fromX + (tx - agent.fromX) * eased;
          agent.y = agent.fromY + (ty - agent.fromY) * eased;
          if (progress >= 1) {
            agent.traveling = false;
            agent.x = tx;
            agent.y = ty;
          } else {
            anyTraveling = true;
          }
          applyAgentPosition(agent);
        } else if (!agent.awaitingTravel && (agent.x !== tx || agent.y !== ty)) {
          agent.x = tx;
          agent.y = ty;
          applyAgentPosition(agent);
        }
      });
      updateBrokerLayout();
      failureCount = 0;
      if (anyTraveling) requestFrame();
    } catch (err) {
      registerFailure(err);
    }
  };

  let matchOrderSeq = 0;

  const REACTION_CLASSES = [
    "is-pressing",
    "is-beat",
    "is-bounce",
    "is-celebrate",
    "is-bowing",
    "is-tantrum",
    "is-eye-roll",
    "is-glow",
    "is-nod",
  ];

  const setFace = (agent, face, duration) => {
    if (!agent || !agent.el) return;
    setAttr(agent.el, "data-face", face || "neutral");
    cancelAgentTimer(agent, "faceTimer");
    if (duration) {
      const chosen = face || "neutral";
      agent.faceTimer = later(() => {
        if (!agent.el) return;
        let current = "";
        try {
          current = agent.el.getAttribute ? agent.el.getAttribute("data-face") || "" : "";
        } catch (_) {}
        if (!current || current === chosen) setAttr(agent.el, "data-face", "neutral");
      }, duration);
    }
  };

  const setQuip = (agent, text, duration) => {
    if (!agent || !agent.quipEl) return;
    agent.quipEl.textContent = text || "";
    try {
      agent.quipEl.classList.toggle("is-visible", Boolean(text));
    } catch (_) {}
    cancelAgentTimer(agent, "quipTimer");
    if (text && duration) {
      agent.quipTimer = later(() => {
        if (!agent.quipEl) return;
        agent.quipEl.textContent = "";
        try {
          agent.quipEl.classList.remove("is-visible");
        } catch (_) {}
      }, duration);
    }
  };

  const setDelta = (agent, text, duration = 900) => {
    if (!agent || !agent.deltaEl) return;
    agent.deltaEl.textContent = text || "";
    try {
      agent.deltaEl.classList.remove("is-visible");
      void agent.deltaEl.offsetWidth;
      agent.deltaEl.classList.add("is-visible");
    } catch (_) {}
    cancelAgentTimer(agent, "deltaTimer");
    agent.deltaTimer = later(() => {
      if (!agent.deltaEl) return;
      try {
        agent.deltaEl.classList.remove("is-visible");
      } catch (_) {}
      agent.deltaEl.textContent = "";
    }, duration);
  };

  const setAgentHash = (agent, hash) => {
    if (!agent || !agent.hashEl || !hash) return;
    agent.hashEl.textContent = asText(hash, 32);
  };

  const clearAgentTransient = (agent) => {
    if (!agent || !agent.el) return;
    REACTION_CLASSES.forEach((name) => {
      try {
        agent.el.classList.remove(name);
      } catch (_) {}
    });
    try {
      agent.el.classList.remove("is-tearing");
    } catch (_) {}
    cancelAgentTimer(agent, "beatTimer");
    cancelAgentTimer(agent, "tearTimer");
    cancelAgentTimer(agent, "thinkTimer");
    cancelAgentTimer(agent, "faceTimer");
    cancelAgentTimer(agent, "quipTimer");
    if (agent.quipEl) {
      agent.quipEl.textContent = "";
      try {
        agent.quipEl.classList.remove("is-visible");
      } catch (_) {}
    }
    setAttr(agent.el, "data-face", "neutral");
  };

  const addBeat = (agent, kind, duration) => {
    if (!agent || !agent.el) return;
    REACTION_CLASSES.forEach((name) => {
      try {
        agent.el.classList.remove(name);
      } catch (_) {}
    });
    cancelAgentTimer(agent, "beatTimer");
    const cls = `is-${kind}`;
    try {
      agent.el.classList.add(cls);
    } catch (_) {}
    if (duration) {
      agent.beatTimer = later(() => {
        if (!agent.el) return;
        try {
          agent.el.classList.remove(cls);
        } catch (_) {}
      }, duration);
    }
  };

  const addTearing = (agent, duration = 1100) => {
    if (!agent || !agent.el) return;
    try {
      agent.el.classList.remove("is-tearing");
      void agent.el.offsetWidth;
      agent.el.classList.add("is-tearing");
    } catch (_) {}
    cancelAgentTimer(agent, "tearTimer");
    agent.tearTimer = later(() => {
      if (!agent.el) return;
      try {
        agent.el.classList.remove("is-tearing");
      } catch (_) {}
    }, duration);
  };

  const captureReaction = (actorSeat, victimSeat, count, config) => {
    const actor = actorSeat ? agentForSeat(actorSeat) : null;
    const victim = victimSeat ? agentForSeat(victimSeat) : null;
    const amount = Math.max(1, Math.floor(asFiniteNumber(count) || 1));
    if (actor) {
      actor.token += 1;
      cancelAgentTimer(actor, "thinkTimer");
      setFace(actor, "smile", 950);
      addBeat(actor, "bounce", 460);
      setDelta(actor, `+${amount}`, 900);
      setQuip(actor, "", 0);
      actor.busyUntil = now() + 750;
    }
    if (victim) {
      victim.token += 1;
      cancelAgentTimer(victim, "thinkTimer");
      setFace(victim, "frown", 900);
      addTearing(victim, 1150);
      setQuip(victim, "", 0);
      victim.busyUntil = now() + 850;
      const nextSeat = config && config.nextTurnSeat;
      if (nextSeat === victim.seat) {
        const token = victim.token;
        const gen = runGen;
        victim.thinkTimer = later(() => {
          if (gen !== runGen || victim.token !== token || !victim.el) return;
          setFace(victim, "think", 1300);
          setQuip(victim, "hmmm...", 1300);
        }, 480);
      }
    }
  };

  const convergeCelebrate = (finalHash) => {
    [1, 2].forEach((seat) => {
      const agent = agentForSeat(seat);
      if (!agent || !agent.el) return;
      cancelAgentTimer(agent, "thinkTimer");
      setQuip(agent, "", 0);
      setFace(agent, "smile", 0);
      addBeat(agent, "celebrate", 0);
      try {
        agent.el.classList.add("is-sync");
      } catch (_) {}
      if (finalHash) setAgentHash(agent, finalHash);
      agent.busyUntil = now() + 100000;
    });
  };

  const applyWinner = (code) => {
    const winner = normalizeWinner(code);
    if (!winner || winnerState === winner) return;
    winnerState = winner;
    if (winner === 3) {
      [1, 2].forEach((seat) => {
        const agent = agentForSeat(seat);
        if (!agent) return;
        cancelAgentTimer(agent, "thinkTimer");
        setFace(agent, "neutral", 0);
        setQuip(agent, "draw", 1100);
      });
      return;
    }
    const winnerSeat = winner === 1 ? 1 : winner === 2 ? 2 : null;
    if (!winnerSeat) return;
    const loserSeat = winnerSeat === 1 ? 2 : 1;
    const winnerAgent = agentForSeat(winnerSeat);
    const loserAgent = agentForSeat(loserSeat);
    if (winnerAgent && winnerAgent.el) {
      cancelAgentTimer(winnerAgent, "thinkTimer");
      setQuip(winnerAgent, "", 0);
      setFace(winnerAgent, "smile", 0);
      addBeat(winnerAgent, "bowing", 0);
      winnerAgent.busyUntil = now() + 100000;
    }
    if (loserAgent && loserAgent.el) {
      cancelAgentTimer(loserAgent, "thinkTimer");
      setFace(loserAgent, "frown", 0);
      setQuip(loserAgent, "", 0);
      addTearing(loserAgent, 1400);
      addBeat(loserAgent, "tantrum", 650);
      loserAgent.busyUntil = now() + 100000;
    }
  };

  const normalizeWinner = (value) => {
    const number = asFiniteNumber(value);
    if (number === 1 || number === 2 || number === 3) return number;
    return null;
  };

  const onScenarioStart = (payload, seed) => {
    runGen += 1;
    const scenarioId = asText(payload.scenarioId, 120);
    if (!scenarioId || scenarioId.toLowerCase() === "desktop") {
      clearScene();
      if (suppressed && rootEl && rootEl.style) rootEl.style.display = "none";
      setTheaterState(suppressed ? "hidden" : "idle");
      return;
    }
    suppressed = false;
    if (rootEl && rootEl.style) rootEl.style.display = "";
    clearScene();
    scenario = {
      id: scenarioId,
      name:
        asText(payload.name, 160) ||
        SCENARIO_LABELS[scenarioId] ||
        "Brix scenario",
      description: asText(payload.description, 300),
    };
    completedGen = -1;
    const seatMap = seatMapFromVms(payload.vms);
    spawnAgents(seatMap, Boolean(seed));
    renderBroker();
    setTheaterState("running");
  };

  const onScenarioReset = () => {
    runGen += 1;
    clearScene();
    if (suppressed) {
      setTheaterState("hidden");
    } else {
      setTheaterState("idle");
    }
  };

  const startCurtain = (status, reduced) => {
    if (!curtainEnabled) return;
    try {
      removeCurtain();
      const gen = runGen;
      const left = createEl("div", "brix-curtain brix-curtain--left");
      const right = createEl("div", "brix-curtain brix-curtain--right");
      setAttr(left, "data-theater", "curtain");
      setAttr(left, "data-side", "left");
      setAttr(right, "data-theater", "curtain");
      setAttr(right, "data-side", "right");
      appendChild(rootEl, left);
      appendChild(rootEl, right);
      curtainEls = [left, right];
      try {
        left.classList.add("is-closing");
        right.classList.add("is-closing");
      } catch (_) {}
      setTheaterState("curtain");
      const fadeDelay = reduced ? 120 : 700;
      const cleanupDelay = reduced ? 420 : 1500;
      later(() => {
        if (gen !== runGen) return;
        curtainEls.forEach((el) => {
          try {
            el.classList.add("is-fading");
          } catch (_) {}
        });
      }, fadeDelay);
      later(() => {
        if (gen !== runGen) return;
        removeCurtain();
        setTheaterState(status === "failed" ? "failed" : "complete");
      }, cleanupDelay);
    } catch (err) {
      registerFailure(err);
    }
  };

  const onScenarioComplete = (payload, seed) => {
    if (!scenario || completedGen === runGen) return;
    completedGen = runGen;
    const gen = runGen;
    const status = payload.status === "failed" ? "failed" : "passed";
    const passed = asFiniteNumber(payload.assertPassed);
    const failed = asFiniteNumber(payload.assertFailed);
    if (passed != null) assertState.passed = Math.max(0, passed);
    if (failed != null) assertState.failed = Math.max(0, failed);
    const finalDesc = asText(payload.finalStepDesc, 90);
    if (finalDesc) assertState.latest = finalDesc;
    assertState.fail = assertState.failed > 0;
    renderBroker();

    let winner = normalizeWinner(payload.winner);
    const observedHashes = new Set();
    const vms = Array.isArray(payload.vms) ? payload.vms : [];
    const matchList = Array.isArray(payload.matches) ? payload.matches : [];
    matchList.forEach((match) => {
      if (!match || typeof match !== "object") return;
      if (!winner) winner = normalizeWinner(match.winner);
      const hashes = Array.isArray(match.hashes) ? match.hashes : [];
      hashes.forEach((entry) => {
        const hash =
          entry && typeof entry === "object"
            ? formatHash(entry.hashHex, entry.hash)
            : formatHash(entry, entry);
        if (hash) observedHashes.add(hash);
      });
    });
    vms.forEach((vm) => {
      if (!vm || typeof vm !== "object") return;
      if (!winner) winner = normalizeWinner(vm.winner);
      const seat = normalizeSeat(vm.seat) || seatFromColor(vm.color);
      const vmId = vm.vmId != null ? vm.vmId : vm.id;
      const agent = agentForVm(vmId) || (seat ? agentForSeat(seat) : null);
      if (!agent) return;
      const hash = formatHash(vm.hashHex, vm.hash);
      if (hash) {
        observedHashes.add(hash);
        setAgentHash(agent, hash);
      }
    });
    const finalHash =
      observedHashes.size === 1 ? Array.from(observedHashes)[0] : "";
    if (finalHash) {
      [1, 2].forEach((seat) => {
        const agent = agentForSeat(seat);
        if (agent) setAgentHash(agent, finalHash);
      });
    }

    if (winner === 1 || winner === 2) {
      applyWinner(winner);
    } else if (winner === 3) {
      applyWinner(3);
    } else if (status === "passed") {
      convergeCelebrate(finalHash);
    } else {
      [1, 2].forEach((seat) => {
        const agent = agentForSeat(seat);
        if (!agent) return;
        cancelAgentTimer(agent, "thinkTimer");
        setFace(agent, "concerned", 0);
        addTearing(agent, 1500);
        agent.busyUntil = now() + 100000;
      });
    }

    if (seed) {
      setTheaterState(status === "failed" ? "failed" : "complete");
      return;
    }
    const reduced = reducedMotion();
    const bowDelay = reduced ? 80 : 340;
    const curtainDelay = reduced ? 120 : 640;
    later(() => {
      if (gen !== runGen) return;
      if (status === "passed") {
        [1, 2].forEach((seat) => {
          const agent = agentForSeat(seat);
          if (!agent || !agent.el) return;
          if (winner === 1 || winner === 2) {
            const winnerSeat = winner === 1 ? 1 : 2;
            if (seat === winnerSeat) {
              setFace(agent, "smile", 0);
              addBeat(agent, "bowing", 0);
            }
          } else {
            setFace(agent, "bow", 0);
            addBeat(agent, "bowing", 0);
          }
        });
      }
      if (!curtainEnabled) {
        setTheaterState(status === "failed" ? "failed" : "complete");
        return;
      }
      later(() => {
        if (gen !== runGen) return;
        startCurtain(status, reduced);
      }, curtainDelay);
    }, bowDelay);
  };

  const onMatchConfigure = (payload) => {
    const vmId = payload.vmId != null ? payload.vmId : payload.targetVm;
    let seat = normalizeSeat(payload.seat) || seatFromColor(payload.color) || null;
    if (!seat && vmId != null) seat = seatForVm(vmId);
    const game = asText(payload.game, 24) || "match";
    const matchId =
      payload.matchId != null && payload.matchId !== ""
        ? asText(payload.matchId, 24)
        : "?";
    const key = matchKey(game, matchId);
    let match = matches.get(key);
    if (!match) {
      match = { key, game, matchId, seats: {}, order: 0 };
      matches.set(key, match);
    }
    match.order = (matchOrderSeq += 1);
    if (seat) {
      match.seats[seat] = {
        seat,
        vmId,
        name: asText(payload.name, 40),
        color: asText(payload.color, 12) || colorForSeat(seat),
        orientation: asText(payload.orientation, 24),
        game,
      };
    }
    if ((seat === 1 || seat === 2) && vmId != null && vmId !== "") {
      bindAgent(seat, vmId, payload.canvasSelector);
    } else if (vmId != null) {
      const boundSeat = seatForVm(vmId);
      if (boundSeat === 1 || boundSeat === 2) bindAgent(boundSeat, vmId, payload.canvasSelector);
    }
    if (vmId != null && payload.canvasSelector) {
      vmSelectors.set(String(vmId), asText(payload.canvasSelector, 200));
    }
    renderBroker();
  };

  const onVmLayout = (payload) => {
    const vmId =
      payload.vmId != null
        ? payload.vmId
        : payload.targetVm != null
          ? payload.targetVm
          : null;
    let seat =
      normalizeSeat(payload.seat) ||
      seatFromColor(payload.color) ||
      normalizeSeat(payload.slot) ||
      null;
    if (!seat && vmId != null) seat = seatForVm(vmId);
    if (seat === 1 || seat === 2) {
      if (vmId != null) bindAgent(seat, vmId, payload.canvasSelector);
      else if (payload.canvasSelector) {
        const agent = agentForSeat(seat);
        if (agent) agent.selector = asText(payload.canvasSelector, 200);
      }
    } else if (vmId != null && payload.canvasSelector) {
      vmSelectors.set(String(vmId), asText(payload.canvasSelector, 200));
      const boundSeat = seatForVm(vmId);
      if (boundSeat === 1 || boundSeat === 2) {
        bindAgent(boundSeat, vmId, payload.canvasSelector);
      }
    }
    if (vmId != null && payload.canvasSelector) {
      vmSelectors.set(String(vmId), asText(payload.canvasSelector, 200));
    }
    if (Array.isArray(payload.canvases)) {
      payload.canvases.forEach((entry) => {
        if (!entry || typeof entry !== "object") return;
        const entryVm = entry.vmId;
        if (entryVm == null) return;
        const selector = entry.canvasSelector ? asText(entry.canvasSelector, 200) : "";
        if (selector) vmSelectors.set(String(entryVm), selector);
        const entrySeat =
          normalizeSeat(entry.seat) ||
          seatFromColor(entry.color) ||
          seatForVm(entryVm);
        if (entrySeat === 1 || entrySeat === 2) {
          bindAgent(entrySeat, entryVm, selector);
        }
      });
    }
  };

  const onVmRemoved = (payload) => {
    const vmId = payload.vmId;
    if (vmId == null) return;
    const seat = seatForVm(vmId);
    vmSelectors.delete(String(vmId));
    bindings.delete(String(vmId));
    const agent = seat ? agentForSeat(seat) : null;
    if (agent) {
      const canvas = findCanvasForAgent(agent);
      if (canvas) forgetElement(canvas);
      agent.vmId = null;
      agent.selector = "";
      try {
        if (agent.el && typeof agent.el.removeAttribute === "function") {
          agent.el.removeAttribute("data-vm-id");
        }
      } catch (_) {}
      agent.busyUntil = 0;
    }
  };

  const onMove = (payload) => {
    const move = asText(payload.move, 40);
    if (!move) return;
    const game = asText(payload.game, 24) || "match";
    const matchId =
      payload.matchId != null && payload.matchId !== ""
        ? asText(payload.matchId, 24)
        : "?";
    const key = matchKey(game, matchId);
    const seq = asFiniteNumber(payload.seq);
    const vmId = payload.vmId != null ? payload.vmId : null;
    const seat =
      normalizeSeat(payload.seat) || (vmId != null ? seatForVm(vmId) : null) || null;

    if (seat && vmId != null && vmId !== "") {
      bindAgent(seat, vmId, payload.canvasSelector);
    }

    const hash = formatHash(payload.hashHex, payload.hash);
    const appliedAll = payload.appliedAll !== false;
    const converged = payload.converged !== false;
    let status = "200 OK";
    if (payload.appliedAll === false) status = "409 Conflict";
    else if (payload.converged === false) status = "500 Internal Error";
    const seatText = seat ? `P${seat}` : `P${asText(payload.seat, 8) || "?"}`;
    const seqText = seq != null ? String(seq) : "?";
    const text = `SQL INSERT POST /api/matches/${matchId}/moves · seq=${seqText} seat=${seatText} MOVE ${move} hash=${hash || "0x?"} → ${status}`;
    addMoveRow({
      matchId,
      game,
      seq,
      seat,
      move,
      hash,
      ok: appliedAll && converged,
      text,
    });

    const entry = scores.get(key) || {};
    const fields = [
      ["redPieces", payload.redPieces],
      ["blackPieces", payload.blackPieces],
      ["redCaptures", payload.redCaptures],
      ["blackCaptures", payload.blackCaptures],
    ];
    fields.forEach(([name, value]) => {
      const number = asFiniteNumber(value);
      if (number != null) entry[name] = number;
    });
    scores.set(key, entry);

    if (converged && appliedAll && hash) {
      [1, 2].forEach((playerSeat) => {
        const agent = agentForSeat(playerSeat);
        if (agent) setAgentHash(agent, hash);
      });
    }

    const actorSeat = seat;
    const victimSeat = actorSeat === 1 ? 2 : actorSeat === 2 ? 1 : null;
    const actor = actorSeat ? agentForSeat(actorSeat) : null;
    const victim = victimSeat ? agentForSeat(victimSeat) : null;
    const captures = asFiniteNumber(payload.captures) || 0;
    const isCapture = Boolean(payload.isJump) || captures > 0;
    const nextTurnSeat = normalizeSeat(payload.turn);

    if (actor) {
      clearAgentTransient(actor);
      actor.token += 1;
    }
    if (victim) {
      clearAgentTransient(victim);
      victim.token += 1;
    }

    if (actorSeat) {
      if (isCapture) {
        captureReaction(actorSeat, victimSeat, Math.max(1, captures), {
          nextTurnSeat,
        });
        lastCapture = {
          victimSeat,
          actorSeat,
          key,
          seq,
        };
      } else {
        if (actor) {
          setFace(actor, "neutral", 380);
          addBeat(actor, "beat", 300);
          actor.busyUntil = now() + 400;
        }
        if (victim) {
          addBeat(victim, "beat", 300);
          victim.busyUntil = now() + 400;
        }
        if (
          lastCapture &&
          lastCapture.victimSeat === actorSeat &&
          lastCapture.key === key &&
          (lastCapture.seq == null || seq == null || seq > lastCapture.seq)
        ) {
          const score = scores.get(key) || {};
          const redCaptures =
            asFiniteNumber(payload.redCaptures) != null
              ? asFiniteNumber(payload.redCaptures)
              : asFiniteNumber(score.redCaptures);
          const blackCaptures =
            asFiniteNumber(payload.blackCaptures) != null
              ? asFiniteNumber(payload.blackCaptures)
              : asFiniteNumber(score.blackCaptures);
          if (redCaptures != null && blackCaptures != null) {
            const own = actorSeat === 1 ? redCaptures : blackCaptures;
            const opp = actorSeat === 1 ? blackCaptures : redCaptures;
            if (own < opp && actor) {
              setFace(actor, "eye-roll", 1250);
              addBeat(actor, "eye-roll", 700);
              setQuip(actor, "rookie move...", 1300);
              actor.busyUntil = now() + 850;
            }
          }
          lastCapture = null;
        }
      }
    }

    const winner = normalizeWinner(payload.winner);
    if (winner) applyWinner(winner);
    lastMoveMeta = { key, seq, seat: actorSeat };
    moveToken += 1;
  };

  const onScoreDelta = (payload) => {
    const game = asText(payload.game, 24) || "match";
    const matchId =
      payload.matchId != null && payload.matchId !== ""
        ? asText(payload.matchId, 24)
        : "?";
    const key = matchKey(game, matchId);
    const seq = asFiniteNumber(payload.seq);
    const entry = scores.get(key) || {};
    const fields = [
      ["redPieces", payload.redPieces],
      ["blackPieces", payload.blackPieces],
      ["redCaptures", payload.redCaptures],
      ["blackCaptures", payload.blackCaptures],
    ];
    fields.forEach(([name, value]) => {
      const number = asFiniteNumber(value);
      if (number != null) entry[name] = number;
    });
    const delta = asObject(payload.delta);
    const captureDelta = asFiniteNumber(delta.captures) || 0;
    scores.set(key, entry);

    const handled =
      lastMoveMeta &&
      lastMoveMeta.key === key &&
      (seq == null || lastMoveMeta.seq == null || lastMoveMeta.seq === seq);
    const seat =
      normalizeSeat(payload.seat) ||
      (payload.vmId != null ? seatForVm(payload.vmId) : null) ||
      null;
    const victimSeat = seat === 1 ? 2 : seat === 2 ? 1 : null;
    if (!handled && captureDelta > 0 && seat && victimSeat) {
      const actor = agentForSeat(seat);
      const victim = agentForSeat(victimSeat);
      if (actor) {
        clearAgentTransient(actor);
        actor.token += 1;
      }
      if (victim) {
        clearAgentTransient(victim);
        victim.token += 1;
      }
      captureReaction(seat, victimSeat, captureDelta, { nextTurnSeat: null });
      lastCapture = { victimSeat, actorSeat: seat, key, seq };
      lastMoveMeta = { key, seq, seat };
    }
    const winner = normalizeWinner(payload.winner);
    if (winner) applyWinner(winner);
  };

  const onAssert = (payload, pass) => {
    const passed = asFiniteNumber(payload.assertPassed);
    const failed = asFiniteNumber(payload.assertFailed);
    if (passed != null) assertState.passed = Math.max(0, passed);
    if (failed != null) assertState.failed = Math.max(0, failed);
    if (passed == null && pass) assertState.passed += 1;
    if (failed == null && !pass) assertState.failed += 1;
    const desc = asText(
      payload.desc || payload.kind || payload.assertType || payload.detail,
      96,
    );
    if (desc) assertState.latest = desc;
    assertState.fail = assertState.failed > 0 || !pass;
    renderBroker();

    const target = agentForVm(
      payload.vmId != null ? payload.vmId : payload.targetVm,
    );
    const targets = target
      ? [target]
      : [agentForSeat(1), agentForSeat(2)].filter(Boolean);
    targets.forEach((agent) => {
      if (!agent || !agent.el) return;
      if (pass) {
        setFace(agent, "smile", 620);
        addBeat(agent, "glow", 760);
        agent.busyUntil = Math.max(agent.busyUntil || 0, now() + 280);
      } else {
        cancelAgentTimer(agent, "thinkTimer");
        setFace(agent, "concerned", 1700);
        addTearing(agent, 1300);
        agent.busyUntil = now() + 900;
      }
    });
  };

  const onStepBegin = (payload) => {
    const action = asText(payload.action, 40);
    if (/^assert/i.test(action)) return;
    const seat = seatForVm(
      payload.targetVm != null ? payload.targetVm : payload.vmId,
    );
    const candidates = seat
      ? [agentForSeat(seat)].filter(Boolean)
      : [agentForSeat(1), agentForSeat(2)].filter(Boolean);
    const time = now();
    candidates.forEach((agent) => {
      if (!agent || !agent.el) return;
      if (agent.busyUntil && time < agent.busyUntil) return;
      setFace(agent, "think", 420);
    });
  };

  const applySnapshot = (snap) => {
    try {
      if (!snap || typeof snap !== "object" || Array.isArray(snap)) return;
      const scenarioId = asText(
        snap.scenarioId || (snap.scenario && snap.scenario.id),
        120,
      );
      const vms = Array.isArray(snap.vms) ? snap.vms : [];
      if (!scenarioId || scenarioId.toLowerCase() === "desktop") {
        const hasSceneState =
          agents.size > 0 ||
          Boolean(scenario) ||
          matches.size > 0 ||
          moveRows.length > 0 ||
          assertState.passed > 0 ||
          assertState.failed > 0;
        if (hasSceneState) {
          runGen += 1;
          clearScene();
        }
        setBrokerVisible(false);
        setTheaterState(suppressed ? "hidden" : "idle");
        return;
      }
      if (!agents.size && !suppressed) {
        scenario = {
          id: scenarioId,
          name:
            asText(snap.name || snap.scenarioName, 160) ||
            asText(snap.scenario && snap.scenario.name, 160) ||
            SCENARIO_LABELS[scenarioId] ||
            "Brix scenario",
        };
        const seatMap = seatMapFromVms(vms);
        spawnAgents(seatMap, true);
        setTheaterState("running");
      }
      vms.forEach((vm) => {
        if (!vm || typeof vm !== "object") return;
        const vmId = vm.vmId != null ? vm.vmId : vm.id != null ? vm.id : vm.slot;
        const seat =
          normalizeSeat(vm.seat) ||
          seatFromColor(vm.color) ||
          normalizeSeat(vm.slot);
        if (vmId != null && vm.canvasSelector) {
          vmSelectors.set(String(vmId), asText(vm.canvasSelector, 200));
        }
        if (seat && vmId != null) {
          bindAgent(seat, vmId, vm.canvasSelector);
        } else if (vmId != null) {
          const bound = seatForVm(vmId);
          if (bound === 1 || bound === 2) {
            bindAgent(bound, vmId, vm.canvasSelector);
          }
        }
        const agent =
          (vmId != null ? agentForVm(vmId) : null) ||
          (seat ? agentForSeat(seat) : null);
        if (agent) {
          const hash = formatHash(vm.hashHex, vm.hash);
          if (hash) setAgentHash(agent, hash);
        }
      });
      const passed = asFiniteNumber(snap.assertPassed);
      const failed = asFiniteNumber(snap.assertFailed);
      if (passed != null) assertState.passed = Math.max(0, passed);
      if (failed != null) assertState.failed = Math.max(0, failed);
      assertState.fail = assertState.failed > 0;
      renderBroker();

      const stepIndex = asFiniteNumber(snap.stepIndex);
      const stepCount = asFiniteNumber(snap.stepCount);
      if (
        scenario &&
        completedGen !== runGen &&
        snap.playing === false &&
        stepCount != null &&
        stepCount > 0 &&
        stepIndex != null &&
        stepIndex >= stepCount
      ) {
        onScenarioComplete(
          {
            scenarioId: scenario.id,
            name: scenario.name,
            status: assertState.failed > 0 ? "failed" : "passed",
            assertPassed: assertState.passed,
            assertFailed: assertState.failed,
            vms,
            matches: Array.isArray(snap.matches) ? snap.matches : [],
          },
          true,
        );
      }
    } catch (err) {
      registerFailure(err);
    }
  };

  const processEvent = (envelope, seed) => {
    const payload = envelope.payload;
    switch (envelope.type) {
      case "scenario:start":
        onScenarioStart(payload, seed);
        break;
      case "scenario:reset":
        onScenarioReset(payload);
        break;
      case "scenario:complete":
        onScenarioComplete(payload, seed);
        break;
      case "match:configure":
        onMatchConfigure(payload);
        break;
      case "move":
        onMove(payload);
        break;
      case "score:delta":
        onScoreDelta(payload);
        break;
      case "assert:pass":
        onAssert(payload, true);
        break;
      case "assert:fail":
        onAssert(payload, false);
        break;
      case "vm:boot":
      case "vm:resize":
      case "app:open":
      case "layout:split":
        onVmLayout(payload);
        break;
      case "vm:removed":
        onVmRemoved(payload);
        break;
      case "step:begin":
        onStepBegin(payload);
        break;
      case "play:pause":
      case "step:complete":
      case "tick":
      default:
        break;
    }
  };

  const hideForManualPlay = () => {
    try {
      suppressed = true;
      clearScene();
      if (rootEl && rootEl.style) rootEl.style.display = "none";
      setTheaterState("hidden");
      return true;
    } catch (err) {
      registerFailure(err);
      return false;
    }
  };

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    try {
      clearTimers();
    } catch (_) {}
    try {
      cancelFrame();
    } catch (_) {}
    try {
      removeAgents();
    } catch (_) {}
    try {
      removeCurtain();
    } catch (_) {}
    try {
      const win = getWindow();
      const doc = getDocument();
      if (win && typeof win.removeEventListener === "function") {
        if (windowEventHandler) win.removeEventListener(eventName, windowEventHandler);
        if (layoutHandler) {
          win.removeEventListener("resize", layoutHandler);
          win.removeEventListener("scroll", layoutHandler, true);
          win.removeEventListener("orientationchange", layoutHandler);
        }
        if (pageHideHandler) win.removeEventListener("pagehide", pageHideHandler);
      }
      if (doc && typeof doc.removeEventListener === "function" && docScrollHandler) {
        doc.removeEventListener("scroll", docScrollHandler, true);
      }
    } catch (_) {}
    try {
      if (hostUnsubscribe) hostUnsubscribe();
    } catch (_) {}
    hostUnsubscribe = null;
    try {
      if (resizeObserver && typeof resizeObserver.disconnect === "function") {
        resizeObserver.disconnect();
      }
    } catch (_) {}
    resizeObserver = null;
    observed.clear();
    try {
      removeNode(root);
    } catch (_) {}
    root = null;
    nested = null;
    rootEl = null;
    stageEl = null;
    brokerEl = null;
    brokerToggle = null;
    brokerChevron = null;
    brokerBody = null;
    brokerMatchEl = null;
    brokerTbody = null;
    verifyEl = null;
    verifyTextEl = null;
    agents.clear();
    bindings.clear();
    vmSelectors.clear();
    matches.clear();
    moveRows = [];
    mounted = false;
  };

  return {
    mount,
    destroy,
    handleEvent(raw) {
      try {
        ingestEvent(raw, false);
      } catch (err) {
        registerFailure(err);
      }
    },
    hideForManualPlay,
    clear() {
      try {
        runGen += 1;
        clearScene();
        if (!suppressed) setTheaterState("idle");
      } catch (err) {
        registerFailure(err);
      }
    },
    isDisabled() {
      return disabled;
    },
  };
}
