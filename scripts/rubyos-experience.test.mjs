import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createExperience } from "../experiences/rubyos.js";
import {
  createEnv,
  makeContext,
} from "./experience-test-support.mjs";

const SITE = JSON.parse(
  readFileSync(
    new URL("../sites/rubyos.lodolite.studio.json", import.meta.url),
    "utf8",
  ),
);

const DEVICE_ACTIONS = [
  "devices:mobile",
  "devices:tablet",
  "devices:desktop",
  "devices:desktop,mobile",
  "devices:desktop,tablet",
  "devices:mobile,tablet",
  "devices:desktop,tablet,mobile",
];

function makeSnapshot(overrides = {}) {
  return {
    version: 1,
    ready: true,
    phase: "driving",
    scenarioId: "gamer",
    scenarioName: "Gamer",
    views: ["desktop", "tablet", "mobile"],
    focusedView: "mobile",
    devices: [
      {
        view: "mobile",
        name: "Mobile",
        width: 390,
        height: 844,
        state: "ready",
        app: "Checkers",
        canvasSelector: "#screen-mobile",
      },
      {
        view: "desktop",
        name: "Desktop",
        width: 1280,
        height: 800,
        state: "booting",
        app: null,
        canvasSelector: "#screen-desktop",
      },
    ],
    scenarios: [
      {
        id: "gamer",
        name: "Gamer",
        description: "Checkers on Mobile · Byte-Y-Mice on Desktop · Chess on Tablet",
        views: ["desktop", "tablet", "mobile"],
        apps: ["Checkers", "Byte-Y-Mice", "Chess"],
        canDrive: true,
      },
      {
        id: "qa",
        name: "QA & Debug",
        description: "checkers.rb in Code · X-ray map on Tablet · Checkers on Mobile",
        views: ["desktop", "tablet", "mobile"],
        apps: ["Code", "X-ray", "Checkers"],
        canDrive: false,
      },
      {
        id: "math",
        name: "Math Homework",
        description: "Notes on Desktop · Calculator on Mobile",
        views: ["desktop", "mobile"],
        apps: ["Notes", "Calculator"],
        canDrive: false,
      },
    ],
    stepIndex: 2,
    stepCount: 5,
    stepLabel: "Open Checkers on Mobile",
    paused: false,
    ...overrides,
  };
}

function makeBridge(overrides = {}) {
  const calls = [];
  let subscriber = null;
  let unsubscribeCalls = 0;
  const control = {
    launchDevices(views) {
      calls.push(["launchDevices", views]);
    },
    openScenario(id) {
      calls.push(["openScenario", id]);
    },
    startScenario(id, options) {
      calls.push(["startScenario", id, options]);
    },
    takeTheWheel(id) {
      calls.push(["takeTheWheel", id]);
    },
    pause() {
      calls.push(["pause"]);
    },
    resume() {
      calls.push(["resume"]);
    },
    stop() {
      calls.push(["stop"]);
    },
    reset() {
      calls.push(["reset"]);
    },
    step() {
      calls.push(["step"]);
    },
    ...(overrides.control || {}),
  };
  const bridge = {
    version: 1,
    subscribe(fn) {
      subscriber = fn;
      return () => {
        unsubscribeCalls += 1;
        subscriber = null;
      };
    },
    getEvents() {
      return [];
    },
    getSnapshot() {
      return overrides.snapshot === null
        ? null
        : makeSnapshot(overrides.snapshot || {});
    },
    control,
    emits: (envelope) => {
      if (subscriber) subscriber(envelope);
    },
  };
  return { bridge, calls, unsubscribeCalls: () => unsubscribeCalls };
}

test("rubyos site config and controller contract", () => {
  assert.deepEqual(SITE, {
    id: "rubyos",
    host: "rubyos.lodolite.studio",
    paths: ["/", "/index.html"],
    defaultAvatar: "web-apps",
    module: "experiences/rubyos.js?v=rubyos-host-1",
    config: {
      id: "rubyos",
      title: "RubyOS",
      api: "RubyOSHost",
      eventName: "rubyos:event",
    },
  });
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.id, "rubyos");
  assert.equal(app.controller.defaultAvatar, "web-apps");
  assert.equal(app.controller.homeLabel, "Start here");
  assert.equal(app.controller.openOnClick, true);
  for (const method of ["open", "render", "onAction", "mount", "unmount"]) {
    assert.equal(typeof app.controller[method], "function");
  }
  assert.doesNotThrow(() => app.controller.mount());
  assert.equal(app.blinkCalls(), 1);
  assert.equal(app.navigations.length, 0);
  assert.equal(app.notes.length, 0);
  app.controller.open();
  assert.equal(app.navigations.length, 1);
  assert.deepEqual(app.lastNavigation(), {
    view: {
      type: "experience",
      key: "rubyos:home",
      experienceId: "rubyos",
      panel: "home",
    },
    options: { reset: true },
  });
  assert.doesNotThrow(() => app.controller.unmount());
});

test("home lists all devices, fallback scenarios, and legacy guide links", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);

  const home = app.controller.render("home");
  assert.equal(home.avatar, "web-apps");
  assert.equal(home.accessory, "web-apps");
  assert.match(home.html, /RubyOS/);
  assert.match(home.html, /Largo/);
  assert.match(home.html, /hypervisor/i);
  assert.match(home.html, /github\.com\/Largo\/rubyos/);
  assert.match(home.html, /rel="noopener noreferrer"/);
  for (const action of DEVICE_ACTIONS) {
    assert.match(
      home.html,
      new RegExp(`data-experience-action="${action.replace(",", ",")}"`),
    );
  }
  assert.match(home.html, />Mobile</);
  assert.match(home.html, />Tablet</);
  assert.match(home.html, />Desktop</);
  assert.match(home.html, />Desktop \+ Mobile</);
  assert.match(home.html, />Desktop \+ Tablet</);
  assert.match(home.html, />Mobile \+ Tablet</);
  assert.match(home.html, />Desktop \+ Tablet \+ Mobile</);

  for (const scenario of ["gamer", "qa", "math"]) {
    assert.match(home.html, new RegExp(`data-experience-action="open:${scenario}"`));
    assert.match(home.html, new RegExp(`data-rubyos-scenario="${scenario}"`));
  }
  assert.match(home.html, /data-experience-action="drive:gamer"/);
  assert.match(home.html, /Take the wheel: Gamer/);
  assert.match(home.html, /Checkers on Mobile · Byte-Y-Mice on Desktop · Chess on Tablet/);
  assert.match(home.html, /QA &amp; Debug/);
  assert.match(home.html, /checkers\.rb in Code/);
  assert.match(home.html, /Math Homework/);
  assert.match(home.html, /Notes on Desktop · Calculator on Mobile/);
  assert.doesNotMatch(home.html, /drive:qa/);
  assert.doesNotMatch(home.html, /drive:math/);

  for (const action of [
    "focus-screen",
    "fullscreen",
    "panel:scenarios",
    "panel:run",
    "panel:inside",
    "panel:controls",
    "panel:limits",
    "panel:share",
    "network",
  ]) {
    assert.match(
      home.html,
      new RegExp(`data-experience-action="${action}"`),
    );
  }
  assert.equal(app.frames(), 0);
  assert.doesNotMatch(home.html, /openGameFrame/);

  const scenarios = app.controller.render("scenarios");
  assert.match(scenarios.html, /data-action="back"/);
  assert.match(scenarios.html, /data-experience-action="open:gamer"/);
  assert.match(scenarios.html, /data-experience-action="drive:gamer"/);
  assert.match(scenarios.html, /data-experience-action="open:qa"/);
  assert.match(scenarios.html, /data-experience-action="open:math"/);

  const inside = app.controller.render("inside");
  assert.match(inside.html, /data-action="back"/);
  assert.match(inside.html, /hypervisor/i);
  assert.match(inside.html, /WebAssembly/);
  assert.match(inside.html, /Spinel/);
  assert.match(inside.html, /Desktop, Tablet, and Mobile/);
  assert.match(inside.html, /worker/i);
  assert.match(inside.html, /per-instance disk/i);
  assert.match(inside.html, /scenarios/i);
  assert.match(inside.html, /X-ray map/i);
  assert.match(inside.html, /github\.com\/Largo\/rubyos/);

  const controls = app.controller.render("controls");
  assert.match(controls.html, /Click an instance frame to focus/i);
  assert.match(controls.html, /Double-click desktop icons/i);
  assert.match(controls.html, /Paste from my clipboard/);
  assert.match(controls.html, /Full screen/);
  assert.match(controls.html, /Take the wheel/);
  assert.match(controls.html, /F5/);
  assert.match(controls.html, /F8/);
  assert.match(controls.html, /data-experience-action="focus-screen"/);

  const limits = app.controller.render("limits");
  assert.match(limits.html, /JSPI/);
  assert.match(limits.html, /WebAssembly\.Suspending/);
  assert.match(limits.html, /64-bit WebAssembly memory/);
  assert.match(limits.html, /cross-origin isolation/);
  assert.match(limits.html, /\?disk=new/);
  assert.match(limits.html, /disk namespace/i);
  assert.match(limits.html, /resets the selected instances/i);

  const share = app.controller.render("share");
  assert.match(share.html, /#code=/);
  assert.match(share.html, /not run/i);
  assert.match(share.html, /not saved/i);
  assert.match(share.html, /F5/);
  assert.match(share.html, /96 KB/);
  assert.doesNotMatch(share.html, /48 KB/);
  assert.match(share.html, /put[^<]*Hello from RubyOS/);
  assert.match(share.html, /data-experience-action="open-sample"/);

  assert.equal(app.controller.render("unknown"), null);
  assert.equal(app.controller.render("panel:unknown"), null);

  assert.equal(app.controller.onAction("panel:inside"), true);
  assert.equal(app.lastNavigation().view.panel, "inside");
  assert.equal(app.lastNavigation().view.experienceId, "rubyos");
  assert.equal(app.controller.onAction("panel:run"), true);
  assert.equal(app.lastNavigation().view.panel, "run");
  assert.equal(app.controller.onAction("panel:scenarios"), true);
  assert.equal(app.lastNavigation().view.panel, "scenarios");
  assert.equal(app.controller.onAction("panel:missing"), false);
  assert.equal(app.controller.onAction("home"), true);
  assert.equal(app.lastNavigation().view.panel, "home");
  assert.equal(app.navigations.length, 4);

  assert.equal(app.controller.onAction("network"), true);
  assert.equal(app.networks(), 1);
  assert.equal(app.frames(), 0);

  assert.equal(app.controller.onAction("dismiss"), true);
  assert.equal(app.hideCalls(), 1);
});

test("home uses scenario metadata from the bridge snapshot when available", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const { bridge } = makeBridge({
    snapshot: {
      scenarios: [
        {
          id: "custom",
          name: "Custom <Demo>",
          description: "Only on Desktop",
          views: ["desktop"],
          canDrive: true,
        },
      ],
    },
  });
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);
  const home = app.controller.render("home");
  assert.match(home.html, /data-experience-action="open:custom"/);
  assert.match(home.html, /data-experience-action="drive:custom"/);
  assert.match(home.html, /Custom &lt;Demo&gt;/);
  assert.match(home.html, /Only on Desktop/);
  assert.doesNotMatch(home.html, /Math Homework/);
});

test("device launch actions call launchDevices for each choice", () => {
  for (const action of DEVICE_ACTIONS) {
    const env = createEnv({
      pathname: "/",
      host: "rubyos.lodolite.studio",
    });
    const { bridge, calls } = makeBridge({
      snapshot: { phase: "idle", scenarioId: null, scenarioName: null, devices: [] },
    });
    env.window.RubyOSHost = bridge;
    const app = makeContext(createExperience, SITE, env);
    assert.equal(app.controller.onAction(action), true, action);
    assert.equal(calls.length, 1, action);
    assert.equal(calls[0][0], "launchDevices");
    assert.deepEqual(calls[0][1], action.slice(8).split(","));
    assert.equal(app.hideCalls(), 0);
    assert.equal(app.lastNavigation().view.panel, "run");
    assert.equal(app.notes.length, 1);
  }

  const env = createEnv();
  const { bridge, calls } = makeBridge();
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("devices:"), false);
  assert.equal(app.controller.onAction("devices:tv"), false);
  assert.equal(calls.length, 0);
});

test("scenario open and drive actions use the bridge control", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const { bridge, calls } = makeBridge();
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);

  assert.equal(app.controller.onAction("open:qa"), true);
  assert.deepEqual(calls[0], ["openScenario", "qa"]);
  assert.equal(app.lastNavigation().view.panel, "run");
  assert.equal(app.hideCalls(), 0);

  assert.equal(app.controller.onAction("drive:gamer"), true);
  assert.deepEqual(calls[1], ["takeTheWheel", "gamer"]);
  assert.equal(app.hideCalls(), 0);
  assert.equal(app.lastNavigation().view.panel, "run");
  assert.match(app.notes[app.notes.length - 1].text, /Taking the wheel: gamer/);

  const fallbackEnv = createEnv();
  const fallback = makeBridge({
    control: { takeTheWheel: undefined },
  });
  // Remove takeTheWheel entirely so the fallback path is exercised.
  delete fallback.bridge.control.takeTheWheel;
  fallbackEnv.window.RubyOSHost = fallback.bridge;
  const fallbackApp = makeContext(createExperience, SITE, fallbackEnv);
  assert.equal(fallbackApp.controller.onAction("drive:gamer"), true);
  assert.deepEqual(fallback.calls[0], [
    "startScenario",
    "gamer",
    { drive: true },
  ]);
});

test("run panel shows snapshot status, devices, step progress and state-aware controls", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const { bridge, calls } = makeBridge();
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);

  const driving = app.controller.render("run").html;
  assert.match(driving, /Gamer/);
  assert.match(driving, /Driving — INDEX is playing the scenario/);
  assert.match(driving, /data-rubyos-run-phase>Phase: <strong>driving<\/strong>/);
  assert.match(driving, /Scenario: Gamer/);
  assert.match(driving, /data-rubyos-device="mobile" data-state="ready"/);
  assert.match(driving, /Checkers/);
  assert.match(driving, /data-rubyos-device="desktop" data-state="booting"/);
  assert.match(driving, /Step 2 \/ 5 — Open Checkers on Mobile/);
  for (const action of [
    "pause",
    "step",
    "reset",
    "stop",
    "let-me-play",
    "panel:home",
    "panel:scenarios",
  ]) {
    assert.match(driving, new RegExp(`data-experience-action="${action}"`));
  }
  assert.doesNotMatch(driving, /data-experience-action="resume"/);

  assert.equal(app.controller.onAction("pause"), true);
  assert.deepEqual(calls[calls.length - 1], ["pause"]);
  assert.equal(app.controller.onAction("step"), true);
  assert.deepEqual(calls[calls.length - 1], ["step"]);
  assert.equal(app.controller.onAction("reset"), true);
  assert.deepEqual(calls[calls.length - 1], ["reset"]);
  assert.equal(app.controller.onAction("stop"), true);
  assert.deepEqual(calls[calls.length - 1], ["stop"]);
  assert.equal(app.controller.onAction("resume"), true);
  assert.deepEqual(calls[calls.length - 1], ["resume"]);
  assert.equal(app.lastNavigation().view.panel, "run");
  assert.equal(app.lastNavigation().options.replace, true);

  bridge.getSnapshot = () =>
    makeSnapshot({ phase: "paused", paused: true });
  const paused = app.controller.render("run").html;
  assert.match(paused, /Paused — the screen is yours/);
  assert.match(paused, /data-experience-action="resume"/);
  assert.doesNotMatch(paused, /data-experience-action="pause"/);

  bridge.getSnapshot = () =>
    makeSnapshot({ phase: "complete", scenarioName: "Gamer" });
  const complete = app.controller.render("run").html;
  assert.match(complete, /Complete — the scenario finished/);
  assert.match(complete, /data-experience-action="reset"/);
  assert.doesNotMatch(complete, /data-experience-action="pause"/);
  assert.doesNotMatch(complete, /data-experience-action="step"/);
  assert.doesNotMatch(complete, /data-experience-action="stop"/);

  const noSnapshotEnv = createEnv();
  noSnapshotEnv.window.RubyOSHost = makeBridge({ snapshot: null }).bridge;
  const noSnapshotApp = makeContext(createExperience, SITE, noSnapshotEnv);
  const fallback = noSnapshotApp.controller.render("run");
  assert.match(fallback.html, /bridge isn't available yet/i);
  assert.match(fallback.html, /data-experience-action="panel:home"/);
  assert.doesNotThrow(() => noSnapshotApp.controller.onAction("pause"));
});

test("let-me-play stops automation, hides the assistant, focuses screen and returns home", () => {
  const env = createEnv();
  const stage = env.addToDoc("div", { id: "stage" });
  const canvas = env.add(stage, "canvas", { id: "screen" });
  const { bridge, calls } = makeBridge();
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);
  app.controller.render("run");
  assert.equal(app.controller.onAction("let-me-play"), true);
  assert.deepEqual(calls[0], ["stop"]);
  assert.equal(app.hideCalls(), 1);
  assert.equal(canvas.focused, true);
  assert.equal(stage.scrollCalls.length, 1);
  assert.equal(app.lastNavigation().view.panel, "home");
  assert.match(app.notes[0].text, /automation stopped/);
});

test("mount subscribes to the bridge and refreshes the run panel on events without leaking", () => {
  const env = createEnv();
  const { bridge, unsubscribeCalls } = makeBridge();
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);
  app.controller.render("run");
  app.controller.mount();
  app.controller.mount();
  assert.equal(app.blinkCalls(), 1);

  bridge.emits({ v: 1, type: "step:complete", seq: 3, time: 1, payload: {} });
  assert.equal(app.navigations.length, 1);
  assert.equal(app.lastNavigation().view.panel, "run");
  assert.equal(app.lastNavigation().options.replace, true);

  env.window.dispatchEvent({
    type: "rubyos:event",
    detail: { v: 1, type: "play:pause", seq: 4, time: 2, payload: {} },
  });
  assert.equal(app.navigations.length, 2);

  // Malformed envelopes are ignored.
  bridge.emits({ v: 2, type: "play:resume", seq: 5, payload: {} });
  bridge.emits({ v: 1, type: "", seq: 6, payload: {} });
  bridge.emits(null);
  env.window.dispatchEvent({
    type: "rubyos:event",
    detail: { v: 1, type: 42, payload: {} },
  });
  assert.equal(app.navigations.length, 2);

  // Events while another panel is active don't navigate.
  app.controller.render("home");
  bridge.emits({ v: 1, type: "device:ready", seq: 7, payload: {} });
  assert.equal(app.navigations.length, 2);

  app.controller.unmount();
  assert.equal(unsubscribeCalls(), 1);
  app.controller.render("run");
  bridge.emits({ v: 1, type: "step:complete", seq: 8, payload: {} });
  env.window.dispatchEvent({
    type: "rubyos:event",
    detail: { v: 1, type: "step:complete", seq: 9, payload: {} },
  });
  assert.equal(app.navigations.length, 2);
});

test("bridge actions fail open with a note when the host bridge is missing", () => {
  const env = createEnv();
  const app = makeContext(createExperience, SITE, env);
  for (const action of [
    "devices:desktop",
    "open:gamer",
    "drive:gamer",
    "pause",
    "resume",
    "step",
    "reset",
    "stop",
  ]) {
    assert.equal(app.controller.onAction(action), false, action);
  }
  assert.ok(app.notes.length >= 8);
  for (const note of app.notes) {
    assert.match(note.text, /RubyOS hypervisor bridge/i);
  }
  assert.equal(app.hideCalls(), 0);
  assert.doesNotThrow(() => app.controller.mount());
  assert.doesNotThrow(() =>
    env.window.dispatchEvent({
      type: "rubyos:event",
      detail: { v: 1, type: "step:begin", payload: {} },
    }),
  );
  assert.doesNotThrow(() => app.controller.unmount());
});

test("bridge control failures are reported and never throw", async () => {
  const env = createEnv();
  const { bridge } = makeBridge({
    control: {
      launchDevices() {
        throw new Error("boom");
      },
      openScenario() {
        return Promise.resolve({ error: "not booted" });
      },
      takeTheWheel() {
        return Promise.reject(new Error("denied"));
      },
      pause() {
        throw new Error("no");
      },
    },
  });
  env.window.RubyOSHost = bridge;
  const app = makeContext(createExperience, SITE, env);
  assert.doesNotThrow(() => {
    assert.equal(app.controller.onAction("devices:desktop"), false);
  });
  assert.doesNotThrow(() => {
    assert.equal(app.controller.onAction("open:gamer"), true);
  });
  await Promise.resolve();
  await Promise.resolve();
  assert.match(app.notes[app.notes.length - 1].text, /not booted/);
  assert.doesNotThrow(() => {
    assert.equal(app.controller.onAction("drive:gamer"), true);
  });
  await Promise.resolve();
  await Promise.resolve();
  assert.match(app.notes[app.notes.length - 1].text, /could not reach/);
  assert.doesNotThrow(() => {
    assert.equal(app.controller.onAction("pause"), false);
  });
});

test("focus-screen targets the focused instance canvas or legacy stage", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const stage = env.addToDoc("div", { id: "stage" });
  const canvas = env.add(stage, "canvas", { id: "screen" });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("focus-screen"), true);
  assert.equal(app.hideCalls(), 1);
  assert.equal(stage.scrollCalls.length, 1);
  assert.equal(stage.scrollCalls[0].block, "center");
  assert.equal(canvas.focused, true);
  assert.equal(env.doc.activeElement, canvas);

  const bridgeEnv = createEnv();
  const { bridge } = makeBridge();
  bridgeEnv.window.RubyOSHost = bridge;
  const instanceCanvas = bridgeEnv.addToDoc("canvas", {
    class: "instance-canvas",
  });
  const bridgeApp = makeContext(createExperience, SITE, bridgeEnv);
  assert.equal(bridgeApp.controller.onAction("focus-screen"), true);
  assert.equal(instanceCanvas.focused, true);
});

test("fullscreen clicks the page button and falls back to frames", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const button = env.addToDoc("button", { id: "fullscreen" }, "Full screen");
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("fullscreen"), true);
  assert.equal(button.clicked, 1);
  assert.equal(app.hideCalls(), 1);

  const fallbackEnv = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const frame = fallbackEnv.addToDoc("div", { class: "instance-frame" });
  let fullscreenCalls = 0;
  frame.requestFullscreen = () => {
    fullscreenCalls += 1;
    return Promise.resolve();
  };
  const fallbackApp = makeContext(createExperience, SITE, fallbackEnv);
  assert.equal(fallbackApp.controller.onAction("fullscreen"), true);
  assert.equal(fullscreenCalls, 1);
  assert.equal(fallbackApp.hideCalls(), 1);

  const stageEnv = createEnv();
  const stage = stageEnv.addToDoc("div", { id: "stage" });
  let stageCalls = 0;
  stage.requestFullscreen = () => {
    stageCalls += 1;
    return Promise.resolve();
  };
  const stageApp = makeContext(createExperience, SITE, stageEnv);
  assert.equal(stageApp.controller.onAction("fullscreen"), true);
  assert.equal(stageCalls, 1);

  const throwingEnv = createEnv();
  const throwingStage = throwingEnv.addToDoc("div", { id: "stage" });
  throwingStage.requestFullscreen = () => {
    throw new Error("denied");
  };
  const throwingApp = makeContext(createExperience, SITE, throwingEnv);
  assert.doesNotThrow(() =>
    assert.equal(throwingApp.controller.onAction("fullscreen"), true),
  );
});

test("missing screen and fullscreen targets are graceful no-ops", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("focus-screen"), false);
  assert.equal(app.controller.onAction("fullscreen"), false);
  assert.equal(app.hideCalls(), 0);
});

test("open-sample uses the documented share-link fragment without running code", () => {
  const env = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("open-sample"), true);
  assert.equal(
    env.location.hash,
    "#code=cHV0cyAiSGVsbG8gZnJvbSBSdWJ5T1Mi&name=hello.rb",
  );
  const decoded = Buffer.from(
    "cHV0cyAiSGVsbG8gZnJvbSBSdWJ5T1Mi",
    "base64url",
  ).toString("utf8");
  assert.equal(decoded, 'puts "Hello from RubyOS"');
  assert.equal(app.hideCalls(), 1);

  env.window.location = null;
  const noLocationApp = makeContext(createExperience, SITE, env);
  assert.equal(noLocationApp.controller.onAction("open-sample"), false);
  assert.equal(noLocationApp.hideCalls(), 0);
});
