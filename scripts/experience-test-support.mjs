export class FakeClassList {
  constructor(element) {
    this.element = element;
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
    const next =
      force === undefined ? !this.set.has(key) : Boolean(force);
    if (next) this.set.add(key);
    else this.set.delete(key);
    return next;
  }
  toString() {
    return Array.from(this.set).join(" ");
  }
}

export class FakeElement {
  constructor(tag, doc) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parentNode = null;
    this.attributes = Object.create(null);
    this.dataset = Object.create(null);
    this.style = Object.create(null);
    this.classList = new FakeClassList(this);
    this.listeners = new Map();
    this.shadowRoot = null;
    this._textContent = "";
    this._innerHTML = "";
    this.value = "";
    this.checked = false;
    this.hidden = false;
    this.width = this.tagName === "CANVAS" ? 300 : undefined;
    this.height = this.tagName === "CANVAS" ? 150 : undefined;
    this.clicked = 0;
    this.focused = false;
    this.scrollCalls = [];
  }
  get id() {
    return this.attributes.id || "";
  }
  set id(value) {
    this.attributes.id = String(value);
  }
  get className() {
    return this.classList.toString();
  }
  set className(value) {
    this.classList.set = new Set(
      String(value || "")
        .split(/\s+/)
        .filter(Boolean),
    );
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
  get options() {
    return this.children.filter((child) => child.tagName === "OPTION");
  }
  setAttribute(name, value) {
    const key = String(name);
    const text = String(value);
    this.attributes[key] = text;
    if (key === "class") {
      this.className = text;
    } else if (key.startsWith("data-")) {
      const camel = key
        .slice(5)
        .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      this.dataset[camel] = text;
    }
  }
  getAttribute(name) {
    const key = String(name);
    return Object.prototype.hasOwnProperty.call(this.attributes, key)
      ? this.attributes[key]
      : null;
  }
  hasAttribute(name) {
    return Object.prototype.hasOwnProperty.call(
      this.attributes,
      String(name),
    );
  }
  removeAttribute(name) {
    const key = String(name);
    delete this.attributes[key];
    if (key.startsWith("data-")) {
      const camel = key
        .slice(5)
        .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      delete this.dataset[camel];
    }
  }
  appendChild(child) {
    if (!child) return child;
    if (
      child.parentNode &&
      typeof child.parentNode.removeChild === "function"
    ) {
      child.parentNode.removeChild(child);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    const index = this.children.indexOf(child);
    if (index >= 0) this.children.splice(index, 1);
    if (child) child.parentNode = null;
    return child;
  }
  remove() {
    if (this.parentNode && this.parentNode.removeChild) {
      this.parentNode.removeChild(this);
    }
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
    if (!event || typeof event !== "object") return true;
    if (!event.target) {
      try {
        Object.defineProperty(event, "target", {
          value: this,
          configurable: true,
        });
      } catch (error) {}
    }
    if (typeof event.preventDefault !== "function") {
      event.preventDefault = () => {
        event.defaultPrevented = true;
      };
    }
    if (typeof event.stopPropagation !== "function") {
      event.stopPropagation = () => {
        event.propagationStopped = true;
      };
    }
    const set = this.listeners.get(event.type);
    if (set) {
      for (const fn of Array.from(set)) {
        fn(event);
      }
    }
    if (
      event.bubbles &&
      !event.propagationStopped &&
      this.parentNode &&
      typeof this.parentNode.dispatchEvent === "function"
    ) {
      this.parentNode.dispatchEvent(event);
    }
    return !event.defaultPrevented;
  }
  click() {
    this.clicked += 1;
    this.dispatchEvent({ type: "click", bubbles: true, detail: 0 });
  }
  focus() {
    this.focused = true;
    if (this.ownerDocument) {
      this.ownerDocument.activeElement = this;
    }
  }
  scrollIntoView(options) {
    this.scrollCalls.push(options);
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
  querySelectorAll(selector) {
    return collectDescendants(this).filter((node) =>
      matchesSelector(node, selector),
    );
  }
}

function collectDescendants(root) {
  const out = [];
  const visit = (node) => {
    for (const child of node.children) {
      out.push(child);
      visit(child);
    }
  };
  visit(root);
  return out;
}

function matchesSimple(element, part) {
  let rest = String(part || "").trim();
  if (!rest) return false;
  const tag = rest.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
  if (tag) {
    if (element.tagName !== tag[0].toUpperCase()) return false;
    rest = rest.slice(tag[0].length);
  }
  while (rest.length) {
    let match = null;
    if (rest[0] === "#") {
      match = rest.match(/^#([a-zA-Z0-9_-]+)/);
      if (!match) return false;
      if (element.id !== match[1]) return false;
    } else if (rest[0] === ".") {
      match = rest.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!match) return false;
      if (!element.classList.contains(match[1])) return false;
    } else if (rest[0] === "[") {
      match = rest.match(
        /^\[([a-zA-Z0-9_-]+)(?:(\*?=)"([^"]*)")?\]/,
      );
      if (!match) return false;
      const [, name, op, expected] = match;
      const value = element.getAttribute(name);
      if (value == null) return false;
      if (op === "=" && value !== expected) return false;
      if (op === "*=" && !value.includes(expected)) return false;
    } else {
      return false;
    }
    rest = rest.slice(match[0].length);
  }
  return true;
}

export function matchesSelector(element, selector) {
  const parts = String(selector || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return false;
  if (!matchesSimple(element, parts[parts.length - 1])) return false;
  if (parts.length === 1) return true;
  let parent = element.parentNode;
  let index = parts.length - 2;
  while (parent && index >= 0) {
    if (matchesSimple(parent, parts[index])) {
      index -= 1;
    }
    parent = parent.parentNode;
  }
  return index < 0;
}

export function createEnv(options = {}) {
  const doc = {
    documentElement: { clientWidth: 1024, clientHeight: 768 },
    children: [],
    listeners: new Map(),
    activeElement: null,
    hidden: Boolean(options.hidden),
    createElement(tag) {
      return new FakeElement(tag, doc);
    },
    createEvent(type) {
      return {
        type,
        initEvent(name, bubbles) {
          this.type = name;
          this.bubbles = Boolean(bubbles);
        },
      };
    },
    appendChild(child) {
      if (!child) return child;
      child.parentNode = doc;
      doc.children.push(child);
      return child;
    },
    removeChild(child) {
      const index = doc.children.indexOf(child);
      if (index >= 0) doc.children.splice(index, 1);
      if (child) child.parentNode = null;
      return child;
    },
    querySelector(selector) {
      return doc.querySelectorAll(selector)[0] || null;
    },
    querySelectorAll(selector) {
      return collectDescendants(doc).filter((node) =>
        matchesSelector(node, selector),
      );
    },
    getElementById(id) {
      const wanted = String(id);
      return (
        collectDescendants(doc).find((node) => node.id === wanted) || null
      );
    },
    addEventListener(type, fn) {
      if (typeof fn !== "function") return;
      if (!doc.listeners.has(type)) doc.listeners.set(type, new Set());
      doc.listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      const set = doc.listeners.get(type);
      if (set) set.delete(fn);
    },
    dispatchEvent(event) {
      const set = doc.listeners.get(event.type);
      if (set) {
        for (const fn of Array.from(set)) fn(event);
      }
      return true;
    },
  };

  const pathname = options.pathname || "/";
  const search = options.search || "";
  const host = options.host || "example.test";
  const location = {
    pathname,
    search,
    hash: options.hash || "",
    href: options.href || `https://${host}${pathname}${search}`,
    assigned: [],
    assign(url) {
      this.assigned.push(url);
      this.href = String(url);
    },
    reload() {
      this.reloaded = (this.reloaded || 0) + 1;
    },
  };

  const timers = new Map();
  let nextTimerId = 1;
  const window = {
    document: doc,
    location,
    innerWidth: options.innerWidth || 1024,
    innerHeight: options.innerHeight || 768,
    listeners: new Map(),
    matchMedia() {
      return { matches: Boolean(options.reducedMotion) };
    },
    setTimeout(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { fn, ms: Number(ms) || 0 });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    addEventListener(type, fn) {
      if (typeof fn !== "function") return;
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      const set = this.listeners.get(type);
      if (set) set.delete(fn);
    },
    dispatchEvent(event) {
      const set = this.listeners.get(event.type);
      if (set) {
        for (const fn of Array.from(set)) fn(event);
      }
      return true;
    },
    localStorage: {
      getItem() {
        return null;
      },
      setItem() {},
      removeItem() {},
    },
  };

  globalThis.window = window;
  globalThis.document = doc;
  if (globalThis.Event === undefined) {
    globalThis.Event = class Event {
      constructor(type, init = {}) {
        this.type = type;
        this.bubbles = Boolean(init.bubbles);
      }
    };
  }

  return {
    doc,
    window,
    location,
    timers,
    add(parent, tag, attributes = {}, text = "") {
      const element = doc.createElement(tag);
      for (const [name, value] of Object.entries(attributes)) {
        if (name === "value") {
          element.value = String(value);
        } else if (name === "checked") {
          element.checked = Boolean(value);
        } else if (name === "width") {
          element.width = Number(value);
        } else if (name === "height") {
          element.height = Number(value);
        } else if (name === "text") {
          element.textContent = String(value);
        } else {
          element.setAttribute(name, value);
        }
      }
      if (text) {
        element.textContent = String(text);
      }
      parent.appendChild(element);
      return element;
    },
    addSelect(parent, id, optionsList, value = "") {
      const select = this.add(parent, "select", { id });
      for (const [optionValue, label] of optionsList) {
        this.add(select, "option", { value: optionValue }, label);
      }
      select.value = value;
      return select;
    },
    addToDoc(tag, attributes = {}, text = "") {
      return this.add(doc, tag, attributes, text);
    },
  };
}

export function makeContext(createExperience, siteConfig, env) {
  const navigations = [];
  const notes = [];
  let hideCalls = 0;
  let blinkCalls = 0;
  let networks = 0;
  let frames = 0;
  let dismissed = false;

  const ctx = {
    navigate(view, options = {}) {
      navigations.push({ view, options });
    },
    showGameNote(text, actionLabel = "", action = null, timeout) {
      notes.push({ text, actionLabel, action, timeout });
    },
    hideGameNote() {},
    blink() {
      blinkCalls += 1;
    },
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
    openNetwork() {
      networks += 1;
    },
    openGameFrame() {
      frames += 1;
    },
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
      const attrs = Object.entries(attributes)
        .map(([name, value]) => `data-${name}="${this.escapeHtml(value)}"`)
        .join(" ");
      return `<button type="button" class="${className}" ${attrs}>${this.escapeHtml(label)}</button>`;
    },
    PAGE_PARAMS: new URLSearchParams(
      (env.window.location && env.window.location.search) ||
        env.location.search ||
        "",
    ),
    EMBED_PROJECTS: {},
    IS_INDEX_EMBED: false,
    EMBED_AUTOSTART: false,
  };

  const controller = createExperience(ctx, siteConfig);
  return {
    controller,
    ctx,
    navigations,
    notes,
    hideCalls: () => hideCalls,
    blinkCalls: () => blinkCalls,
    networks: () => networks,
    frames: () => frames,
    isDismissed: () => dismissed,
    lastNavigation: () => navigations[navigations.length - 1] || null,
  };
}
