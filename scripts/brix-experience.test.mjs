import test from "node:test";
import assert from "node:assert/strict";

import { createExperience } from "../experiences/brix.js";

const SITE = {
  id: "brix",
  host: "brix.lodolite.studio",
  defaultAvatar: "web-apps",
  module: "experiences/brix.js",
  config: {
    id: "brix",
    title: "Brix",
    api: "BrixHost",
    eventName: "brix:event",
  },
};

class FakeClassList {
  constructor(el) {
    this.el = el;
    this.set = new Set();
  }
  add(...names) {
    names.forEach((name) => name && this.set.add(String(name)));
  }
  remove(...names) {
    names.forEach((name) => this.set.delete(String(name)));
  }
  contains(name) {
    return this.set.has(String(name));
  }
  toggle(name, force) {
    const key = String(name);
    const next = force === undefined ? !this.set.has(key) : Boolean(force);
    if (next) this.set.add(key);
    else this.set.delete(key);
    return next;
  }
  toString() {
    return Array.from(this.set).join(" ");
  }
}

class FakeElement {
  constructor(tag, doc) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parentNode = null;
    this.attributes = Object.create(null);
    this.style = Object.create(null);
    this.classList = new FakeClassList(this);
    this.listeners = new Map();
    this.shadowRoot = null;
    this._textContent = "";
    this._innerHTML = "";
    this.scrollTop = 0;
    this.scrollHeight = 0;
    this.offsetWidth = 0;
    this.value = "";
  }
  get className() {
    return this.classList.toString();
  }
  set className(value) {
    this.classList.set = new Set(String(value || "").split(/\s+/).filter(Boolean));
  }
  get firstChild() {
    return this.children[0] || null;
  }
  get textContent() {
    return this._textContent;
  }
  set textContent(value) {
    this._textContent = String(value == null ? "" : value);
  }
  get innerHTML() {
    return this._innerHTML;
  }
  set innerHTML(value) {
    this._innerHTML = String(value == null ? "" : value);
  }
  setAttribute(name, value) {
    const key = String(name);
    this.attributes[key] = String(value);
    if (key === "id") this.id = String(value);
  }
  getAttribute(name) {
    const key = String(name);
    return Object.prototype.hasOwnProperty.call(this.attributes, key)
      ? this.attributes[key]
      : null;
  }
  removeAttribute(name) {
    delete this.attributes[String(name)];
  }
  appendChild(child) {
    if (!child) return child;
    if (child.parentNode && typeof child.parentNode.removeChild === "function") {
      child.parentNode.removeChild(child);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) this.children.splice(idx, 1);
    if (child) child.parentNode = null;
    return child;
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  addEventListener(type, fn) {
    if (typeof fn !== "function") return;
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) {
    const set = this.listeners.get(type);
    if (set) set.delete(fn);
  }
  dispatchEvent(event) {
    const evt = event || { type: "event" };
    if (!evt.target) evt.target = this;
    if (!evt.preventDefault) evt.preventDefault = () => {};
    if (!evt.stopPropagation) evt.stopPropagation = () => {};
    const set = this.listeners.get(evt.type);
    if (set) {
      for (const fn of Array.from(set)) fn(evt);
    }
    if (evt.bubbles && this.parentNode) this.parentNode.dispatchEvent(evt);
    return true;
  }
  focus() {
    this.focused = true;
  }
  click() {
    this.clicked = (this.clicked || 0) + 1;
    this.dispatchEvent({ type: "click", bubbles: true });
  }
  getBoundingClientRect() {
    if (typeof this._rect === "function") return this._rect();
    if (this._rect) return this._rect;
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }
  attachShadow() {
    const shadow = new FakeElement("#shadow-root", this.ownerDocument);
    shadow.host = this;
    shadow.mode = "open";
    this.shadowRoot = shadow;
    return shadow;
  }
  allDescendants() {
    const out = [];
    const visit = (node) => {
      for (const child of node.children) {
        out.push(child);
        visit(child);
      }
    };
    visit(this);
    if (this.shadowRoot) visit(this.shadowRoot);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
  querySelectorAll(selector) {
    const list = this.allDescendants();
    const sel = String(selector || "").trim();
    if (sel.startsWith("#")) {
      const id = sel.slice(1);
      return list.filter((el) => el.id === id || el.getAttribute("id") === id);
    }
    if (sel === ".wrap") return list.filter((el) => el.classList.contains("wrap"));
    if (sel === ".mascot") return list.filter((el) => el.classList.contains("mascot"));
    if (sel === "option") return list.filter((el) => el.tagName === "OPTION");
    if (sel.startsWith("canvas")) return list.filter((el) => el.tagName === "CANVAS");
    if (sel.startsWith(".")) {
      const cls = sel.slice(1);
      return list.filter((el) => el.classList.contains(cls));
    }
    const attrMatch = sel.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/);
    if (attrMatch) {
      const [, name, expected] = attrMatch;
      return list.filter((el) => {
        const value = el.getAttribute(name);
        return expected === undefined ? value != null : value === expected;
      });
    }
    return [];
  }
}

function makeElement(tag, doc) {
  return new FakeElement(tag, doc);
}

function createEnv(options = {}) {
  const env = {
    now: 1000,
    nextTimerId: 1,
    nextRafId: 1,
    timers: new Map(),
    rafs: new Map(),
    listeners: new Map(),
    docListeners: new Map(),
    reducedMotion: Boolean(options.reducedMotion),
    showSearch: options.search || "",
  };

  const doc = {
    documentElement: { clientWidth: 1024, clientHeight: 768 },
    _byId: new Map(),
    _listeners: env.docListeners,
    createElement(tag) {
      return makeElement(tag, doc);
    },
    getElementById(id) {
      return doc._byId.get(id) || null;
    },
    querySelector(selector) {
      return doc.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      const sel = String(selector || "");
      if (sel.includes("canvas")) {
        return [env.canvas1, env.canvas2].filter(Boolean);
      }
      if (sel === "#scenario") return env.select || null;
      return [];
    },
    addEventListener(type, fn) {
      if (!env.docListeners.has(type)) env.docListeners.set(type, new Set());
      env.docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      const set = env.docListeners.get(type);
      if (set) set.delete(fn);
    },
  };
  env.doc = doc;

  const coreHost = makeElement("div", doc);
  coreHost.id = "idx-agent";
  doc._byId.set("idx-agent", coreHost);
  const coreShadow = coreHost.attachShadow({ mode: "open" });
  const wrap = makeElement("div", doc);
  wrap.className = "wrap";
  wrap._rect = { left: 760, top: 620, right: 1008, bottom: 752, width: 248, height: 132 };
  const mascot = makeElement("div", doc);
  mascot.className = "mascot";
  mascot._rect = { left: 900, top: 660, right: 980, bottom: 740, width: 80, height: 80 };
  wrap.appendChild(mascot);
  coreShadow.appendChild(wrap);
  env.coreHost = coreHost;
  env.coreShadow = coreShadow;
  env.wrap = wrap;
  env.mascot = mascot;

  const scenario = makeElement("select", doc);
  scenario.id = "scenario";
  scenario.value = "desktop";
  const desktopOpt = makeElement("option", doc);
  desktopOpt.value = "desktop";
  desktopOpt.textContent = "Desktop";
  const pilotOpt = makeElement("option", doc);
  pilotOpt.value = "checkers-2p-entangled-convergence";
  pilotOpt.textContent = "Checkers 2P Entangled Convergence";
  const minesOpt = makeElement("option", doc);
  minesOpt.value = "mines-gold-path";
  minesOpt.textContent = "Minesweeper Known-Seed Victory & Detonation";
  scenario.appendChild(desktopOpt);
  scenario.appendChild(pilotOpt);
  scenario.appendChild(minesOpt);
  scenario.options = scenario.children;
  doc._byId.set("scenario", scenario);
  env.select = scenario;

  const canvas1 = makeElement("canvas", doc);
  canvas1.id = "screen";
  canvas1.setAttribute("data-brix-vm", "1");
  canvas1.setAttribute("data-vm-id", "1");
  canvas1._rect = { left: 12, top: 120, right: 412, bottom: 520, width: 400, height: 400 };
  const canvas2 = makeElement("canvas", doc);
  canvas2.id = "screen-vm-02";
  canvas2.setAttribute("data-brix-vm", "2");
  canvas2.setAttribute("data-vm-id", "2");
  canvas2._rect = { left: 422, top: 120, right: 822, bottom: 520, width: 400, height: 400 };
  doc._byId.set("screen", canvas1);
  doc._byId.set("screen-vm-02", canvas2);
  env.canvas1 = canvas1;
  env.canvas2 = canvas2;

  const win = {
    document: doc,
    innerWidth: 1024,
    innerHeight: 768,
    location: { search: env.showSearch || "" },
    performance: { now: () => env.now },
    setTimeout(fn, ms) {
      const id = env.nextTimerId++;
      env.timers.set(id, { id, fn, at: env.now + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) {
      env.timers.delete(id);
    },
    requestAnimationFrame(fn) {
      const id = env.nextRafId++;
      env.rafs.set(id, fn);
      return id;
    },
    cancelAnimationFrame(id) {
      env.rafs.delete(id);
    },
    addEventListener(type, fn) {
      if (!env.listeners.has(type)) env.listeners.set(type, new Set());
      env.listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      const set = env.listeners.get(type);
      if (set) set.delete(fn);
    },
    dispatchEvent(event) {
      const set = env.listeners.get(event && event.type);
      if (set) {
        for (const fn of Array.from(set)) fn(event);
      }
      return true;
    },
    matchMedia() {
      return { matches: env.reducedMotion };
    },
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    Event: class {
      constructor(type, init = {}) {
        this.type = type;
        this.bubbles = Boolean(init.bubbles);
      }
      preventDefault() {}
      stopPropagation() {}
    },
  };
  env.window = win;
  env.dispatchWindow = (type, detail) => {
    win.dispatchEvent({ type, detail });
  };
  env.advance = (ms) => {
    const target = env.now + Math.max(0, Number(ms) || 0);
    let guard = 0;
    while (guard < 1000) {
      guard += 1;
      let next = null;
      for (const timer of env.timers.values()) {
        if (timer.at <= target && (!next || timer.at < next.at)) next = timer;
      }
      if (!next) break;
      env.timers.delete(next.id);
      env.now = Math.max(env.now, next.at);
      next.fn();
    }
    env.now = target;
  };
  env.flushRaf = () => {
    let guard = 0;
    while (env.rafs.size && guard < 200) {
      guard += 1;
      const entries = Array.from(env.rafs.entries()).sort((a, b) => a[0] - b[0]);
      const [id, fn] = entries[0];
      env.rafs.delete(id);
      fn(env.now);
    }
  };
  env.install = () => {
    globalThis.window = win;
    globalThis.document = doc;
    if (globalThis.CustomEvent === undefined) {
      globalThis.CustomEvent = class {
        constructor(type, init = {}) {
          this.type = type;
          this.detail = init.detail;
        }
      };
    }
  };
  env.install();
  return env;
}

function makeContext(env, extra = {}) {
  const navigations = [];
  const notes = [];
  let dismissed = false;
  let hideCalls = 0;
  const ctx = {
    navigate(view, options) {
      navigations.push({ view, options });
      if (view && view.type === "experience" && controller) {
        controller.render(view.panel);
      }
    },
    showGameNote(text, actionLabel, action, timeout) {
      notes.push({ text, actionLabel, action, timeout });
    },
    hideGameNote() {},
    blink() {},
    wink() {},
    hideAssistant() {
      hideCalls += 1;
      dismissed = true;
    },
    showAssistant() {
      dismissed = false;
    },
    isDismissed: () => dismissed,
    haptic() {},
    openNetwork() {},
    openGameFrame() {},
    setDriving() {},
    controllerMove() {},
    controllerPress() {},
    talkHands() {},
    escapeHtml(value) {
      return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    },
    chip(attributes, label, className = "chip") {
      return `<button type="button" class="${className}" ${attributes}>${label}</button>`;
    },
    PAGE_PARAMS: new URLSearchParams(env.showSearch || ""),
    EMBED_PROJECTS: {},
  };
  let controller = null;
  controller = createExperience(Object.assign(ctx, extra), SITE);
  return {
    controller,
    navigations,
    notes,
    ctx,
    hideCalls: () => hideCalls,
    isDismissed: () => dismissed,
    dismiss: () => {
      dismissed = true;
    },
  };
}

function event(type, seq, payload) {
  return { v: 1, type, seq, tick: seq, frames: seq, stepIndex: seq, payload };
}

function findTheater(env) {
  return env.coreShadow.querySelector("#idx-brix-theater");
}

function nudgeRaf(env) {
  env.flushRaf();
}

test("named export builds the guarded Brix controller contract", () => {
  assert.equal(typeof createExperience, "function");
  const { controller } = makeContext(createEnv());
  assert.equal(controller.id, "brix");
  assert.equal(controller.openOnClick, true);
  for (const method of ["open", "render", "onAction", "mount", "onHide", "unmount"]) {
    assert.equal(typeof controller[method], "function", `${method} is a function`);
  }
  assert.doesNotThrow(() => controller.onHide());
  assert.doesNotThrow(() => controller.open());
  assert.doesNotThrow(() => controller.unmount());
});

test("mount auto-opens the home bubble once after a short delay unless dismissed or interrupted", () => {
  const env = createEnv();
  const first = makeContext(env);
  first.controller.mount();
  nudgeRaf(env);
  assert.equal(first.navigations.length, 0);
  env.advance(999);
  assert.equal(first.navigations.length, 0);
  env.advance(1);
  assert.equal(first.navigations.length, 1);
  assert.equal(first.navigations[0].view.panel, "home");
  assert.equal(first.navigations[0].view.experienceId, "brix");
  assert.equal(first.navigations[0].options.reset, true);
  env.advance(3000);
  assert.equal(first.navigations.length, 1);
  first.controller.unmount();

  const interrupting = (interrupt) => {
    const local = createEnv();
    const setup = makeContext(local);
    setup.controller.mount();
    nudgeRaf(local);
    interrupt(local, setup);
    local.advance(2000);
    setup.controller.unmount();
    return setup;
  };

  const pointer = interrupting((local) => {
    local.window.dispatchEvent({ type: "pointerdown" });
  });
  assert.equal(pointer.navigations.length, 0);

  const key = interrupting((local) => {
    local.window.dispatchEvent({ type: "keydown" });
  });
  assert.equal(key.navigations.length, 0);

  const alreadyRendered = interrupting((local, setup) => {
    setup.controller.render("home");
  });
  assert.equal(alreadyRendered.navigations.length, 0);

  const dismissed = interrupting((local, setup) => {
    setup.dismiss();
  });
  assert.equal(dismissed.navigations.length, 0);

  const unmounted = interrupting((local, setup) => {
    setup.controller.unmount();
  });
  assert.equal(unmounted.navigations.length, 0);

  const hiddenEnv = createEnv();
  hiddenEnv.doc.hidden = true;
  const hidden = makeContext(hiddenEnv);
  hidden.controller.mount();
  nudgeRaf(hiddenEnv);
  hiddenEnv.advance(2000);
  assert.equal(hidden.navigations.length, 0);
  hidden.controller.unmount();
});

test("home panel offers pilot, wow, proof, manual play, explanation, scenarios, reset", () => {
  const env = createEnv();
  const { controller, navigations, notes } = makeContext(env);
  const rendered = controller.render("home");
  assert.equal(rendered.avatar, "web-apps");
  assert.match(rendered.html, /data-experience-action="run:checkers-2p-entangled-convergence"/);
  assert.match(rendered.html, /Checkers 2P Entangled Convergence/);
  assert.match(rendered.html, /data-experience-action="run:multi-display-cockpit"/);
  assert.match(rendered.html, /Show me the wow/);
  assert.match(rendered.html, /data-experience-action="run:mines-gold-path"/);
  assert.match(rendered.html, /Quick proof/);
  assert.match(rendered.html, /data-experience-action="let-me-play"/);
  assert.match(rendered.html, /Let me play/);
  assert.match(rendered.html, /data-experience-action="panel:about"/);
  assert.match(rendered.html, /What am I looking at\?/);
  assert.match(rendered.html, /data-experience-action="panel:scenarios"/);
  assert.match(rendered.html, /More scenarios/);
  assert.match(rendered.html, /data-experience-action="start-over"/);
  assert.match(rendered.html, /Start over/);

  const about = controller.render("about");
  assert.match(about.html, /runs locally/i);
  assert.match(about.html, /Ticks/);
  assert.match(about.html, /Asserts/);
  const scenarios = controller.render("scenarios");
  assert.match(scenarios.html, /checkers-2p-entangled-convergence/);
  assert.match(scenarios.html, /mines-gold-path/);

  assert.doesNotThrow(() => controller.onAction("run:checkers-2p-entangled-convergence"));
  const running = navigations[navigations.length - 1];
  assert.equal(running.view.panel, "running");
  assert.equal(notes.length, 1);
  assert.match(notes[0].text, /isn't ready/i);
  assert.match(controller.render("running").html, /Try again/);
});

test("launching uses BrixHost.control.startScenario and running controls", async () => {
  const env = createEnv();
  const calls = [];
  let resolveStart;
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {
      startScenario(id) {
        calls.push(["startScenario", id]);
        return new Promise((resolve) => {
          resolveStart = resolve;
        });
      },
      pause() {
        calls.push(["pause"]);
      },
      resume() {
        calls.push(["resume"]);
      },
      reset() {
        calls.push(["reset"]);
        return Promise.resolve({ scenarioId: "checkers-2p-entangled-convergence", playing: false });
      },
    },
  };
  const { controller, notes, hideCalls, isDismissed } = makeContext(env);
  assert.equal(controller.onAction("run:checkers-2p-entangled-convergence"), true);
  assert.deepEqual(calls[0], ["startScenario", "checkers-2p-entangled-convergence"]);
  assert.match(controller.render("running").html, /Starting/);
  resolveStart({ scenarioId: "checkers-2p-entangled-convergence", playing: true });
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(hideCalls(), 1);
  assert.equal(isDismissed(), true);
  assert.match(controller.render("running").html, /Playing/);
  controller.onAction("pause");
  assert.deepEqual(calls[1], ["pause"]);
  assert.match(controller.render("running").html, /Paused/);
  controller.onAction("resume");
  assert.deepEqual(calls[2], ["resume"]);
  controller.onAction("reset");
  assert.deepEqual(calls[3], ["reset"]);
  await Promise.resolve();
  await Promise.resolve();
  const resetHtml = controller.render("running").html;
  assert.match(resetHtml, /Scenario reset/);
  assert.match(resetHtml, /Run again/);
  assert.match(resetHtml, /data-experience-action="rerun"/);
  assert.doesNotMatch(resetHtml, /data-experience-action="pause"/);
  assert.doesNotMatch(resetHtml, /Pause \/ Take back/);

  controller.onAction("rerun");
  assert.deepEqual(calls[4], ["startScenario", "checkers-2p-entangled-convergence"]);
  assert.match(controller.render("running").html, /Starting/);
  resolveStart({ scenarioId: "checkers-2p-entangled-convergence", playing: false });
  await Promise.resolve();
  await Promise.resolve();
  assert.match(controller.render("running").html, /Scenario loaded/);
  assert.equal(hideCalls(), 1);
  assert.equal(notes.length, 0);
});

test("rejected startScenario is handled gracefully", async () => {
  const env = createEnv();
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {
      startScenario() {
        return Promise.reject(new Error("boom"));
      },
    },
  };
  const { controller, notes, hideCalls } = makeContext(env);
  assert.doesNotThrow(() => controller.onAction("run:multi-display-cockpit"));
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(notes.length, 1);
  assert.match(notes[0].text, /Couldn't start/i);
  assert.equal(hideCalls(), 0);
  const failedHtml = controller.render("running").html;
  assert.match(failedHtml, /Try again/);
  assert.doesNotMatch(failedHtml, /data-experience-action="pause"/);
});

test("resolved error responses keep the bubble open without hiding it", async () => {
  const env = createEnv();
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {
      startScenario() {
        return Promise.resolve({ scenarioId: "mines-gold-path", playing: false, error: "boot failed" });
      },
    },
  };
  const { controller, notes, hideCalls, isDismissed } = makeContext(env);
  assert.equal(controller.onAction("run:mines-gold-path"), true);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(hideCalls(), 0);
  assert.equal(isDismissed(), false);
  assert.equal(notes.length, 1);
  assert.match(notes[0].text, /boot failed/);
  assert.match(controller.render("running").html, /Try again/);
});

test("completed running panel hides pause and offers Run again", async () => {
  const env = createEnv();
  const starts = [];
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {
      startScenario(id) {
        starts.push(id);
        return Promise.resolve({ scenarioId: id, playing: true });
      },
    },
  };
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 1, {
      scenarioId: "checkers-2p-entangled-convergence",
      name: "Checkers 2P Entangled Convergence",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  env.dispatchWindow(
    "brix:event",
    event("scenario:complete", 2, {
      scenarioId: "checkers-2p-entangled-convergence",
      status: "passed",
      assertPassed: 11,
      assertFailed: 0,
      vms: [],
      matches: [],
    }),
  );
  const html = controller.render("running").html;
  assert.match(html, /Complete — passed/);
  assert.match(html, /data-experience-action="rerun"/);
  assert.match(html, /Run again/);
  assert.doesNotMatch(html, /data-experience-action="pause"/);
  assert.doesNotMatch(html, /data-experience-action="resume"/);
  assert.doesNotMatch(html, /Pause \/ Take back/);
  assert.equal(controller.onAction("rerun"), true);
  assert.deepEqual(starts, ["checkers-2p-entangled-convergence"]);
  await Promise.resolve();
  await Promise.resolve();
  controller.unmount();
});

test("let me play hides theater, resets Desktop, focuses canvas, and resumes on next scenario", () => {
  const env = createEnv();
  const emitted = [];
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {
      startScenario() {
        return Promise.resolve({ scenarioId: "checkers-2p-entangled-convergence", playing: true });
      },
      reset() {
        return Promise.resolve({ scenarioId: "desktop", playing: false });
      },
    },
  };
  env.select.addEventListener("change", () => {
    emitted.push(env.select.value);
    env.dispatchWindow("brix:event", event("scenario:start", 10, { scenarioId: env.select.value, vms: [] }));
  });
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 1, {
      scenarioId: "checkers-2p-entangled-convergence",
      name: "Checkers 2P Entangled Convergence",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  nudgeRaf(env);
  const root0 = findTheater(env);
  assert.ok(root0);
  assert.equal(root0.getAttribute("data-brix-theater-state"), "running");
  controller.onAction("let-me-play");
  assert.equal(env.select.value, "desktop");
  assert.deepEqual(emitted, ["desktop"]);
  assert.equal(env.canvas1.focused, true);
  const innerRoot = root0.shadowRoot.children.find((child) => child.classList.contains("brix-root"));
  assert.equal(innerRoot.style.display, "none");
  assert.equal(root0.getAttribute("data-brix-theater-state"), "hidden");
  assert.equal(root0.shadowRoot.querySelectorAll('[data-theater="agent"]').length, 0);
  assert.equal(
    root0.shadowRoot.querySelector('[data-theater="broker"]').getAttribute("data-visible"),
    "false",
  );
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 11, {
      scenarioId: "mines-gold-path",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  nudgeRaf(env);
  assert.equal(innerRoot.style.display, "");
  assert.equal(root0.getAttribute("data-brix-theater-state"), "running");
  assert.equal(root0.shadowRoot.querySelectorAll('[data-theater="agent"]').length, 2);
});

test("theater mounts in a nested shadow root and ignores malformed events", () => {
  const env = createEnv();
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {},
  };
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  const root = findTheater(env);
  assert.ok(root);
  assert.equal(root.parentNode, env.coreShadow);
  assert.equal(env.wrap.children.includes(root), false);
  assert.equal(root.getAttribute("aria-hidden"), "true");
  assert.equal(root.style.position, "fixed");
  assert.equal(root.style.inset, "0");
  assert.equal(root.style.pointerEvents, "none");
  assert.equal(root.style.zIndex, "1");
  assert.equal(root.getAttribute("data-brix-theater-state"), "idle");
  assert.ok(root.shadowRoot);
  const style = root.shadowRoot.children.find((el) => el.tagName === "STYLE");
  assert.ok(style && /\.brix-/.test(style.textContent));
  assert.equal(/\.(wrap|bubble|mascot)\b/.test(style.textContent), false);
  assert.match(style.textContent, /max-width: 310px/);
  assert.match(style.textContent, /max-height: 142px/);
  const initialBroker = root.shadowRoot.querySelector('[data-theater="broker"]');
  assert.equal(initialBroker.getAttribute("data-visible"), "false");
  assert.equal(initialBroker.style.display, "none");

  for (const bad of [
    null,
    undefined,
    "not-an-event",
    { v: 2, type: "scenario:start", payload: {} },
    { v: 1, type: 42, payload: {} },
    { v: 1, type: "move", payload: null },
    { v: 1, type: "move", payload: { move: null, seq: "nope" } },
  ]) {
    assert.doesNotThrow(() => env.dispatchWindow("brix:event", bad));
  }
  env.dispatchWindow("brix:event", event("scenario:start", 1, { scenarioId: "desktop", vms: [] }));
  nudgeRaf(env);
  assert.equal(root.shadowRoot.querySelectorAll('[data-theater="agent"]').length, 0);
  assert.equal(root.shadowRoot.querySelectorAll('[data-theater="broker-row"]').length, 0);
  assert.equal(root.getAttribute("data-brix-theater-state"), "idle");
  controller.unmount();
  assert.equal(findTheater(env), null);
});

test("agents travel to canvases, react honestly to captures, and broker rows use real move events", () => {
  const env = createEnv();
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {},
  };
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  const root = findTheater(env);
  const shadow = root.shadowRoot;
  const broker = shadow.querySelector('[data-theater="broker"]');
  assert.equal(broker.getAttribute("data-visible"), "false");
  assert.equal(broker.style.display, "none");
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 1, {
      scenarioId: "checkers-2p-entangled-convergence",
      name: "Checkers 2P Entangled Convergence",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  nudgeRaf(env);
  assert.equal(broker.getAttribute("data-visible"), "true");
  assert.equal(broker.style.display, "");
  let agents = shadow.querySelectorAll('[data-theater="agent"]');
  assert.equal(agents.length, 2);
  const red = agents.find((el) => el.getAttribute("data-seat") === "1");
  const black = agents.find((el) => el.getAttribute("data-seat") === "2");
  assert.equal(red.getAttribute("data-color"), "red");
  assert.equal(black.getAttribute("data-color"), "black");
  assert.match(red.children[0].innerHTML, /brix-gamepad/);
  assert.match(black.children[0].innerHTML, /brix-eyes/);
  env.advance(500);
  nudgeRaf(env);
  assert.equal(red.style.transform, "translate3d(352px, 460px, 0)");
  assert.equal(black.style.transform, "translate3d(762px, 460px, 0)");

  env.dispatchWindow(
    "brix:event",
    event("match:configure", 2, {
      vmId: 1,
      game: "checkers",
      matchId: 201,
      seat: 1,
      color: "red",
      canvasSelector: "#screen",
    }),
  );
  env.dispatchWindow(
    "brix:event",
    event("match:configure", 3, {
      vmId: 2,
      game: "checkers",
      matchId: 201,
      seat: 2,
      color: "black",
      canvasSelector: "#screen-vm-02",
    }),
  );
  assert.equal(broker.getAttribute("data-visible"), "true");
  assert.equal(broker.style.display, "");
  let rows = shadow.querySelectorAll('[data-theater="broker-row"]');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].getAttribute("data-kind"), "match");
  assert.match(rows[0].children[1].textContent, /#201 checkers vm-01 vs vm-02/);

  env.dispatchWindow(
    "brix:event",
    event("move", 4, {
      game: "checkers",
      matchId: 201,
      seq: 4,
      seat: 2,
      vmId: 2,
      move: "12x19",
      isJump: true,
      captures: 1,
      hashHex: "0x1731bf66",
      turn: 1,
      appliedAll: true,
      converged: true,
      redPieces: 12,
      blackPieces: 11,
      redCaptures: 0,
      blackCaptures: 1,
    }),
  );
  rows = shadow.querySelectorAll('[data-theater="broker-row"]');
  assert.equal(rows.length, 2);
  assert.equal(
    rows[1].children[1].textContent,
    "SQL INSERT POST /api/matches/201/moves · seq=4 seat=P2 MOVE 12x19 hash=0x1731bf66 → 200 OK",
  );
  assert.equal(rows[1].getAttribute("data-ok"), "true");
  assert.equal(black.getAttribute("data-face"), "smile");
  assert.equal(black.classList.contains("is-bounce"), true);
  assert.equal(black.children[2].textContent, "+1");
  assert.equal(red.getAttribute("data-face"), "frown");
  assert.equal(red.classList.contains("is-tearing"), true);
  env.advance(500);
  assert.equal(red.getAttribute("data-face"), "think");
  assert.equal(red.children[3].textContent, "hmmm...");

  env.dispatchWindow(
    "brix:event",
    event("move", 5, {
      game: "checkers",
      matchId: 201,
      seq: 5,
      seat: 1,
      vmId: 1,
      move: "19-16",
      isJump: false,
      captures: 0,
      hashHex: "0xabc12345",
      turn: 2,
      appliedAll: true,
      converged: true,
      redPieces: 12,
      blackPieces: 11,
      redCaptures: 0,
      blackCaptures: 1,
    }),
  );
  assert.equal(red.getAttribute("data-face"), "eye-roll");
  assert.equal(red.children[3].textContent, "rookie move...");

  env.dispatchWindow(
    "brix:event",
    event("assert:pass", 6, {
      pass: true,
      desc: "hash convergence",
      vmId: 1,
      assertPassed: 1,
      assertFailed: 0,
    }),
  );
  rows = shadow.querySelectorAll('[data-theater="broker-row"]');
  assert.equal(rows.length, 3);
  const verify = shadow.querySelector('[data-theater="verify-text"]');
  assert.match(verify.textContent, /PASS · 1 passed · 0 failed · latest: hash convergence/);
  assert.equal(shadow.querySelectorAll('[data-theater="verify"]').length, 1);

  env.dispatchWindow(
    "brix:event",
    event("move", 7, {
      game: "checkers",
      matchId: 201,
      seq: 7,
      seat: 1,
      vmId: 1,
      move: "7-11",
      hashHex: "0x11111111",
      appliedAll: false,
      converged: false,
      turn: 2,
    }),
  );
  rows = shadow.querySelectorAll('[data-theater="broker-row"]');
  assert.match(rows[rows.length - 1].children[1].textContent, /→ 409 Conflict$/);
  assert.equal(rows[rows.length - 1].getAttribute("data-ok"), "false");

  env.dispatchWindow(
    "brix:event",
    event("move", 8, {
      game: "checkers",
      matchId: 201,
      seq: 8,
      seat: 2,
      vmId: 2,
      move: "11-15",
      hashHex: "0x22222222",
      appliedAll: true,
      converged: false,
      turn: 1,
    }),
  );
  rows = shadow.querySelectorAll('[data-theater="broker-row"]');
  assert.match(rows[rows.length - 1].children[1].textContent, /→ 500 Internal Error$/);

  env.dispatchWindow(
    "brix:event",
    event("scenario:complete", 9, {
      scenarioId: "checkers-2p-entangled-convergence",
      name: "Checkers 2P Entangled Convergence",
      status: "passed",
      finalStepDesc: "split snapshot",
      assertPassed: 11,
      assertFailed: 0,
      vms: [
        { vmId: 1, seat: 1, color: "red", hashHex: "0x49bcc80e" },
        { vmId: 2, seat: 2, color: "black", hashHex: "0x49bcc80e" },
      ],
      matches: [
        {
          matchId: 201,
          game: "checkers",
          hashes: ["0x49bcc80e", "0x49bcc80e"],
          converged: true,
        },
      ],
    }),
  );
  // The closing curtain is gated off by default: no curtain DOM or timers.
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  env.advance(340);
  assert.equal(root.getAttribute("data-brix-theater-state"), "complete");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  assert.equal(red.children[1].textContent, "0x49bcc80e");
  assert.equal(black.children[1].textContent, "0x49bcc80e");
  assert.equal(red.classList.contains("is-sync"), true);
  assert.equal(black.classList.contains("is-sync"), true);
  assert.equal(red.getAttribute("data-face"), "bow");
  assert.equal(black.getAttribute("data-face"), "bow");
  assert.equal(broker.getAttribute("data-visible"), "true");
  env.advance(3000);
  assert.equal(root.getAttribute("data-brix-theater-state"), "complete");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  assert.equal(red.getAttribute("data-face"), "bow");
  assert.equal(black.getAttribute("data-face"), "bow");
  assert.equal(broker.getAttribute("data-visible"), "true");
  assert.equal(broker.style.display, "");

  env.dispatchWindow("brix:event", event("scenario:reset", 10, { reason: "reset" }));
  assert.equal(root.getAttribute("data-brix-theater-state"), "idle");
  assert.equal(shadow.querySelectorAll('[data-theater="agent"]').length, 0);
  assert.equal(shadow.querySelectorAll('[data-theater="broker-row"]').length, 0);
  assert.equal(shadow.querySelector('[data-theater="verify-text"]').textContent, "—");
  assert.equal(broker.getAttribute("data-visible"), "false");
  assert.equal(broker.style.display, "none");
  controller.unmount();
});

test("real winners and failed completions get distinct reactions without curtain", () => {
  const env = createEnv();
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {},
  };
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 1, {
      scenarioId: "chess-checkmate-4-moves",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  env.dispatchWindow(
    "brix:event",
    event("scenario:complete", 2, {
      scenarioId: "chess-checkmate-4-moves",
      status: "passed",
      assertPassed: 4,
      assertFailed: 0,
      vms: [
        { vmId: 1, seat: 1, color: "red", hashHex: "0xaaaa0001", winner: 1 },
        { vmId: 2, seat: 2, color: "black", hashHex: "0xbbbb0002", winner: 1 },
      ],
      matches: [],
    }),
  );
  const shadow = findTheater(env).shadowRoot;
  let agents = shadow.querySelectorAll('[data-theater="agent"]');
  const red = agents.find((el) => el.getAttribute("data-seat") === "1");
  const black = agents.find((el) => el.getAttribute("data-seat") === "2");
  assert.equal(red.getAttribute("data-face"), "smile");
  assert.equal(red.classList.contains("is-bowing"), true);
  assert.equal(black.getAttribute("data-face"), "frown");
  assert.equal(black.classList.contains("is-tearing"), true);
  assert.equal(black.classList.contains("is-tantrum"), true);
  assert.equal(red.children[1].textContent, "0xaaaa0001");
  assert.equal(black.children[1].textContent, "0xbbbb0002");
  env.advance(340);
  assert.equal(findTheater(env).getAttribute("data-brix-theater-state"), "complete");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  assert.equal(red.getAttribute("data-face"), "smile");
  assert.equal(red.classList.contains("is-bowing"), true);
  assert.equal(black.getAttribute("data-face"), "frown");
  env.advance(2000);
  assert.equal(findTheater(env).getAttribute("data-brix-theater-state"), "complete");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  env.dispatchWindow("brix:event", event("scenario:reset", 3, { reason: "reset" }));
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  assert.equal(findTheater(env).getAttribute("data-brix-theater-state"), "idle");

  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 4, {
      scenarioId: "mines-gold-path",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  env.dispatchWindow(
    "brix:event",
    event("scenario:complete", 5, {
      scenarioId: "mines-gold-path",
      status: "failed",
      assertPassed: 1,
      assertFailed: 1,
      vms: [
        { vmId: 1, seat: 1, color: "red", hashHex: "0x1", winner: 0 },
        { vmId: 2, seat: 2, color: "black", hashHex: "0x2", winner: 0 },
      ],
      matches: [],
    }),
  );
  agents = shadow.querySelectorAll('[data-theater="agent"]');
  assert.equal(agents.length, 2);
  for (const agent of agents) {
    assert.equal(agent.getAttribute("data-face"), "concerned");
    assert.equal(agent.classList.contains("is-tearing"), true);
  }
  env.advance(340);
  assert.equal(findTheater(env).getAttribute("data-brix-theater-state"), "failed");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  env.advance(1500);
  assert.equal(findTheater(env).getAttribute("data-brix-theater-state"), "failed");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  controller.unmount();
});

test("?curtain=1 opts into the gated curtain animation", () => {
  const env = createEnv({ search: "?curtain=1" });
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {},
  };
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 1, {
      scenarioId: "checkers-2p-entangled-convergence",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
  );
  env.dispatchWindow(
    "brix:event",
    event("scenario:complete", 2, {
      scenarioId: "checkers-2p-entangled-convergence",
      status: "passed",
      assertPassed: 11,
      assertFailed: 0,
      vms: [
        { vmId: 1, seat: 1, color: "red", hashHex: "0x49bcc80e" },
        { vmId: 2, seat: 2, color: "black", hashHex: "0x49bcc80e" },
      ],
      matches: [
        {
          matchId: 201,
          game: "checkers",
          hashes: ["0x49bcc80e", "0x49bcc80e"],
          converged: true,
        },
      ],
    }),
  );
  const root = findTheater(env);
  const shadow = root.shadowRoot;
  env.advance(340);
  assert.equal(root.getAttribute("data-brix-theater-state"), "running");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  const agents = shadow.querySelectorAll('[data-theater="agent"]');
  assert.equal(agents.every((el) => el.getAttribute("data-face") === "bow"), true);
  env.advance(640);
  assert.equal(root.getAttribute("data-brix-theater-state"), "curtain");
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 2);
  env.advance(700);
  const curtains = shadow.querySelectorAll('[data-theater="curtain"]');
  assert.equal(curtains.every((el) => el.classList.contains("is-fading")), true);
  env.advance(800);
  assert.equal(shadow.querySelectorAll('[data-theater="curtain"]').length, 0);
  assert.equal(root.getAttribute("data-brix-theater-state"), "complete");
  controller.unmount();
});

test("?theater=0 disables theater and repeated callback failures remove it silently", () => {
  const env = createEnv({ search: "?theater=0" });
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  assert.equal(findTheater(env), null);
  env.dispatchWindow(
    "brix:event",
    event("scenario:start", 1, {
      scenarioId: "checkers-2p-entangled-convergence",
      vms: [{ vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" }],
    }),
  );
  assert.equal(findTheater(env), null);
  controller.unmount();

  const env2 = createEnv();
  env2.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return { scenarioId: "desktop", playing: false, vms: [] };
    },
    control: {},
  };
  const second = makeContext(env2);
  second.controller.mount();
  nudgeRaf(env2);
  assert.ok(findTheater(env2));
  for (let i = 0; i < 4; i += 1) {
    const throwingEvent = { type: "brix:event" };
    Object.defineProperty(throwingEvent, "detail", {
      get() {
        throw new Error("observer boom");
      },
    });
    assert.doesNotThrow(() => env2.window.dispatchEvent(throwingEvent));
  }
  assert.equal(findTheater(env2), null);
  assert.doesNotThrow(() =>
    env2.dispatchWindow(
      "brix:event",
      event("scenario:start", 99, {
        scenarioId: "checkers-2p-entangled-convergence",
        vms: [{ vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" }],
      }),
    ),
  );
  assert.equal(findTheater(env2), null);
  second.controller.unmount();
});

test("mount seeds theater state from BrixHost history and snapshot without duplicating live events", () => {
  const env = createEnv();
  const history = [
    event("scenario:start", 1, {
      scenarioId: "checkers-2p-entangled-convergence",
      name: "Checkers 2P Entangled Convergence",
      vms: [
        { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen" },
        { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02" },
      ],
    }),
    event("match:configure", 2, {
      vmId: 1,
      game: "checkers",
      matchId: 201,
      seat: 1,
      color: "red",
      canvasSelector: "#screen",
    }),
    event("match:configure", 3, {
      vmId: 2,
      game: "checkers",
      matchId: 201,
      seat: 2,
      color: "black",
      canvasSelector: "#screen-vm-02",
    }),
    event("move", 4, {
      game: "checkers",
      matchId: 201,
      seq: 4,
      seat: 2,
      vmId: 2,
      move: "12x19",
      isJump: true,
      captures: 1,
      hashHex: "0x1731bf66",
      turn: 1,
      appliedAll: true,
      converged: true,
    }),
    event("assert:pass", 5, {
      pass: true,
      desc: "hashes match",
      vmId: 1,
      assertPassed: 1,
      assertFailed: 0,
    }),
  ];
  env.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return history.map((item) => JSON.parse(JSON.stringify(item)));
    },
    getSnapshot() {
      return {
        scenarioId: "checkers-2p-entangled-convergence",
        name: "Checkers 2P Entangled Convergence",
        playing: true,
        ticks: 4,
        stepIndex: 5,
        stepCount: 31,
        assertPassed: 1,
        assertFailed: 0,
        vms: [
          { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen", hashHex: "0x1731bf66" },
          { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02", hashHex: "0x1731bf66" },
        ],
      };
    },
    control: {},
  };
  const { controller } = makeContext(env);
  controller.mount();
  nudgeRaf(env);
  const root = findTheater(env);
  const shadow = root.shadowRoot;
  assert.equal(root.getAttribute("data-brix-theater-state"), "running");
  assert.equal(shadow.querySelectorAll('[data-theater="agent"]').length, 2);
  assert.equal(shadow.querySelectorAll('[data-theater="broker-row"]').length, 2);
  assert.match(shadow.querySelector('[data-theater="verify-text"]').textContent, /PASS · 1 passed/);
  for (const item of history) env.dispatchWindow("brix:event", item);
  assert.equal(shadow.querySelectorAll('[data-theater="broker-row"]').length, 2);
  controller.unmount();

  const emptyEnv = createEnv();
  emptyEnv.window.BrixHost = {
    version: 1,
    subscribe() {
      return () => {};
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return {
        scenarioId: "checkers-2p-entangled-convergence",
        name: "Checkers 2P Entangled Convergence",
        playing: false,
        stepIndex: 31,
        stepCount: 31,
        assertPassed: 11,
        assertFailed: 0,
        vms: [
          { vmId: 1, seat: 1, color: "red", canvasSelector: "#screen", hashHex: "0x49bcc80e" },
          { vmId: 2, seat: 2, color: "black", canvasSelector: "#screen-vm-02", hashHex: "0x49bcc80e" },
        ],
        matches: [
          {
            matchId: 201,
            game: "checkers",
            hashes: ["0x49bcc80e", "0x49bcc80e"],
            converged: true,
          },
        ],
      };
    },
    control: {},
  };
  const second = makeContext(emptyEnv);
  second.controller.mount();
  nudgeRaf(emptyEnv);
  const root2 = findTheater(emptyEnv);
  const shadow2 = root2.shadowRoot;
  assert.equal(root2.getAttribute("data-brix-theater-state"), "complete");
  assert.equal(shadow2.querySelectorAll('[data-theater="agent"]').length, 2);
  const agents = shadow2.querySelectorAll('[data-theater="agent"]');
  assert.equal(agents.every((el) => el.children[1].textContent === "0x49bcc80e"), true);
  second.controller.unmount();
});
