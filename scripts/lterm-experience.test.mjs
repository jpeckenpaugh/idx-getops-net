import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createExperience } from "../experiences/lterm.js";
import {
  createEnv,
  makeContext,
} from "./experience-test-support.mjs";

const SITE = JSON.parse(
  readFileSync(
    new URL("../sites/lterm.lodolite.studio.json", import.meta.url),
    "utf8",
  ),
);

test("lterm site config and controller contract", () => {
  assert.deepEqual(SITE, {
    id: "lterm",
    host: "lterm.lodolite.studio",
    paths: ["/", "/index.html"],
    defaultAvatar: "dev-tools",
    module: "experiences/lterm.js",
  });
  const env = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.id, "lterm");
  assert.equal(app.controller.defaultAvatar, "dev-tools");
  assert.equal(app.controller.homeLabel, "Start here");
  assert.equal(app.controller.openOnClick, true);
  for (const method of ["open", "render", "onAction", "mount"]) {
    assert.equal(typeof app.controller[method], "function");
  }
  app.controller.mount();
  assert.equal(app.blinkCalls(), 1);
  assert.equal(app.navigations.length, 0);
  assert.equal(app.notes.length, 0);
  assert.equal(env.timers.size, 0);
  app.controller.open();
  assert.equal(app.navigations.length, 1);
  assert.deepEqual(app.lastNavigation(), {
    view: {
      type: "experience",
      key: "lterm:home",
      experienceId: "lterm",
      panel: "home",
    },
    options: { reset: true },
  });
});

test("lterm panels explain the engine separately from the demo harness", () => {
  const env = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);

  const home = app.controller.render("home");
  assert.equal(home.avatar, "dev-tools");
  assert.equal(home.accessory, "dev-tools");
  assert.match(home.html, /lterm/);
  assert.match(home.html, /#!\[no_std\]/);
  assert.match(home.html, /VT100\/ANSI/);
  assert.match(home.html, /ldlt-fiveseven/);
  assert.match(home.html, /rgba8888/);
  assert.match(home.html, /not a Linux shell/);
  for (const action of [
    "cmd:colors",
    "cmd:utf8",
    "cmd:dmesg",
    "cmd:top",
    "panel:inside",
    "panel:display",
    "network",
  ]) {
    assert.match(
      home.html,
      new RegExp(`data-experience-action="${action}"`),
    );
  }

  const inside = app.controller.render("inside");
  assert.match(inside.html, /data-action="back"/);
  assert.match(inside.html, /allocator-free/);
  assert.match(inside.html, /256-color/);
  assert.match(inside.html, /24-bit SGR/);
  assert.match(inside.html, /demo harness/);
  assert.match(inside.html, /not a shell/);
  assert.match(inside.html, /synthetic CPU/);
  assert.match(inside.html, /github\.com\/jpeckenpaugh\/lterm/);
  assert.match(inside.html, /crates\.io\/crates\/lterm/);
  assert.match(inside.html, /docs\.rs\/lterm/);
  assert.match(inside.html, /rel="noopener noreferrer"/);

  const display = app.controller.render("display");
  assert.match(display.html, /Fit/);
  assert.match(display.html, /40×12/);
  assert.match(display.html, /Speak/);
  assert.match(display.html, /hardware keyboard/);
  assert.match(display.html, /data-experience-action="fit"/);
  assert.match(display.html, /data-experience-action="compact"/);

  assert.equal(app.controller.render("unknown"), null);

  assert.equal(app.controller.onAction("panel:inside"), true);
  assert.equal(app.lastNavigation().view.panel, "inside");
  assert.equal(app.lastNavigation().view.experienceId, "lterm");
  assert.equal(app.controller.onAction("panel:display"), true);
  assert.equal(app.lastNavigation().view.panel, "display");
  assert.equal(app.controller.onAction("panel:missing"), false);
  assert.equal(app.navigations.length, 2);
  assert.equal(app.controller.onAction("network"), true);
  assert.equal(app.networks(), 1);
  assert.equal(app.controller.onAction("dismiss"), true);
  assert.equal(app.hideCalls(), 1);
});

test("command actions wait for wasm readiness and click only real toolbar buttons", () => {
  const env = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  const canvas = env.addToDoc("canvas", { id: "screen" });
  const buttons = {};
  for (const command of ["colors", "utf8", "top", "dmesg", "clear"]) {
    buttons[command] = env.addToDoc(
      "button",
      { "data-cmd": command },
      command,
    );
  }
  const app = makeContext(createExperience, SITE, env);

  assert.equal(canvas.width, 300);
  assert.equal(app.controller.onAction("cmd:colors"), false);
  assert.equal(buttons.colors.clicked, 0);
  assert.equal(app.hideCalls(), 0);
  assert.equal(app.notes.length, 1);
  assert.match(app.notes[0].text, /still loading/i);

  canvas.width = 960;
  for (const command of ["colors", "utf8", "top", "dmesg", "clear"]) {
    assert.equal(app.controller.onAction(`cmd:${command}`), true);
    assert.equal(buttons[command].clicked, 1);
  }
  assert.equal(app.hideCalls(), 5);
  assert.equal(app.notes.length, 1);

  assert.equal(app.controller.onAction("cmd:rm"), false);
  assert.equal(app.hideCalls(), 5);

  assert.equal(app.controller.onAction("cmd:dmesg"), true);
  assert.equal(buttons.dmesg.clicked, 2);
  assert.equal(app.hideCalls(), 6);
});

test("missing canvas or toolbar button fails gracefully", () => {
  const notReady = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  const notReadyApp = makeContext(createExperience, SITE, notReady);
  assert.equal(notReadyApp.controller.onAction("cmd:dmesg"), false);
  assert.equal(notReadyApp.notes.length, 1);
  assert.match(notReadyApp.notes[0].text, /still loading/i);
  assert.equal(notReadyApp.hideCalls(), 0);

  const ready = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  ready.addToDoc("canvas", { id: "screen", width: 960 });
  const readyApp = makeContext(createExperience, SITE, ready);
  assert.equal(readyApp.controller.onAction("cmd:dmesg"), false);
  assert.equal(readyApp.notes.length, 0);
  assert.equal(readyApp.hideCalls(), 0);
});

test("fit and compact drive the page's real controls", () => {
  const env = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  env.addToDoc("canvas", { id: "screen", width: 960 });
  const fitToggle = env.addToDoc("input", {
    id: "fit-toggle",
    checked: false,
  });
  const fitEvents = [];
  fitToggle.addEventListener("change", () => {
    fitEvents.push(fitToggle.checked);
  });
  const sizeSelect = env.addSelect(
    env.doc,
    "size-select",
    [
      ["40x12", "40×12"],
      ["60x20", "60×20"],
      ["80x24", "80×24"],
    ],
    "80x24",
  );
  const sizeEvents = [];
  sizeSelect.addEventListener("change", () => {
    sizeEvents.push(sizeSelect.value);
  });
  const app = makeContext(createExperience, SITE, env);

  assert.equal(app.controller.onAction("fit"), true);
  assert.equal(fitToggle.checked, true);
  assert.deepEqual(fitEvents, [true]);
  assert.equal(app.hideCalls(), 1);

  assert.equal(app.controller.onAction("compact"), true);
  assert.equal(sizeSelect.value, "40x12");
  assert.deepEqual(sizeEvents, ["40x12"]);
  assert.equal(app.hideCalls(), 2);
});

test("fit and compact gate on readiness and missing controls", () => {
  const notReady = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  notReady.addToDoc("canvas", { id: "screen" });
  notReady.addToDoc("input", { id: "fit-toggle" });
  notReady.addSelect(notReady.doc, "size-select", [["40x12", "40×12"]]);
  const notReadyApp = makeContext(createExperience, SITE, notReady);
  assert.equal(notReadyApp.controller.onAction("fit"), false);
  assert.equal(notReadyApp.controller.onAction("compact"), false);
  assert.equal(notReadyApp.notes.length, 2);
  assert.equal(notReadyApp.hideCalls(), 0);

  const missing = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  missing.addToDoc("canvas", { id: "screen", width: 960 });
  const missingApp = makeContext(createExperience, SITE, missing);
  assert.equal(missingApp.controller.onAction("fit"), false);
  assert.equal(missingApp.controller.onAction("compact"), false);
  assert.equal(missingApp.notes.length, 0);
  assert.equal(missingApp.hideCalls(), 0);

  const noCompactOption = createEnv({
    pathname: "/",
    host: "lterm.lodolite.studio",
  });
  noCompactOption.addToDoc("canvas", { id: "screen", width: 960 });
  noCompactOption.addSelect(noCompactOption.doc, "size-select", [
    ["80x24", "80×24"],
  ]);
  const noCompactApp = makeContext(
    createExperience,
    SITE,
    noCompactOption,
  );
  assert.equal(noCompactApp.controller.onAction("compact"), false);
  assert.equal(noCompactApp.notes.length, 0);
  assert.equal(noCompactApp.hideCalls(), 0);
});
