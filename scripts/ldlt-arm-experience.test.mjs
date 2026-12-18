import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createExperience } from "../experiences/ldlt-arm.js";
import {
  createEnv,
  makeContext,
} from "./experience-test-support.mjs";

const SITE = JSON.parse(
  readFileSync(
    new URL("../sites/arm.lodolite.studio.json", import.meta.url),
    "utf8",
  ),
);

test("arm site config and controller contract", () => {
  assert.deepEqual(SITE, {
    id: "ldlt-arm",
    host: "arm.lodolite.studio",
    defaultAvatar: "web-apps",
    module: "experiences/ldlt-arm.js?v=embed-1",
  });
  const env = createEnv({
    pathname: "/",
    host: "arm.lodolite.studio",
  });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.id, "ldlt-arm");
  assert.equal(app.controller.defaultAvatar, "web-apps");
  assert.equal(app.controller.homeLabel, "Start here");
  assert.equal(app.controller.openOnClick, true);
  for (const method of ["open", "render", "onAction", "mount"]) {
    assert.equal(typeof app.controller[method], "function");
  }
  app.controller.mount();
  assert.equal(app.blinkCalls(), 1);
  assert.equal(app.navigations.length, 0);
  assert.equal(app.notes.length, 0);
  app.controller.open();
  assert.equal(app.navigations.length, 1);
  assert.deepEqual(app.lastNavigation(), {
    view: {
      type: "experience",
      key: "ldlt-arm:home",
      experienceId: "ldlt-arm",
      panel: "home",
    },
    options: { reset: true },
  });
});

test("root page explains ldlt-arm and opens the real console link", () => {
  const env = createEnv({
    pathname: "/",
    host: "arm.lodolite.studio",
  });
  const link = env.addToDoc(
    "a",
    { class: "entry", href: "./linux/" },
    "Open the Linux console",
  );
  const app = makeContext(createExperience, SITE, env);

  const home = app.controller.render("home");
  assert.equal(home.avatar, "web-apps");
  assert.equal(home.accessory, "web-apps");
  assert.match(home.html, /ldlt-arm/);
  assert.match(home.html, /ARMv7-A \(A32\)/);
  assert.match(home.html, /Versatile Express/);
  assert.match(home.html, /2\.6\.39\.4/);
  assert.match(home.html, /6\.19\.14/);
  assert.match(home.html, /data-experience-action="open-console"/);
  assert.match(home.html, /data-experience-action="panel:about"/);
  assert.match(home.html, /data-experience-action="network"/);

  assert.equal(app.controller.render("controls"), null);
  assert.equal(app.controller.render("kernels"), null);
  assert.equal(app.controller.render("unknown"), null);

  const about = app.controller.render("about");
  assert.match(about.html, /github\.com\/jpeckenpaugh\/ldlt-arm/);
  assert.match(about.html, /target="_blank"/);
  assert.match(about.html, /rel="noopener noreferrer"/);
  assert.match(about.html, /BusyBox/);
  assert.match(about.html, /data-experience-action="open-console"/);

  assert.equal(app.controller.onAction("panel:about"), true);
  assert.equal(app.lastNavigation().view.panel, "about");
  assert.equal(app.lastNavigation().view.experienceId, "ldlt-arm");
  assert.equal(app.navigations.length, 1);

  assert.equal(app.controller.onAction("panel:controls"), false);
  assert.equal(app.controller.onAction("unknown"), false);
  assert.equal(app.navigations.length, 1);

  assert.equal(app.controller.onAction("network"), true);
  assert.equal(app.networks(), 1);

  assert.equal(app.controller.onAction("open-console"), true);
  assert.equal(link.clicked, 1);
  assert.equal(app.hideCalls(), 1);

  assert.equal(app.controller.onAction("dismiss"), true);
  assert.equal(app.hideCalls(), 2);
});

test("root open-console falls back to assign when the entry link is missing", () => {
  const env = createEnv({
    pathname: "/",
    host: "arm.lodolite.studio",
    href: "https://arm.lodolite.studio/",
  });
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("open-console"), true);
  assert.deepEqual(env.location.assigned, [
    "https://arm.lodolite.studio/linux/",
  ]);
  assert.equal(app.hideCalls(), 1);
});

test("console page guides controls without duplicating the terminal", () => {
  const env = createEnv({
    pathname: "/linux/",
    host: "arm.lodolite.studio",
  });
  const stage = env.addToDoc("div", { id: "stage" });
  const canvas = env.add(stage, "canvas", { id: "screen" });
  const kernel = env.addSelect(
    env.doc,
    "kernel",
    [
      ["2.6", "2.6.39.4"],
      ["3.19", "3.19.8"],
      ["4.19", "4.19.325"],
      ["5.15", "5.15.227"],
      ["6.19", "6.19.14"],
    ],
    "3.19",
  );
  const changeEvents = [];
  kernel.addEventListener("change", () => changeEvents.push(kernel.value));
  const keys = env.addToDoc("button", {
    id: "keys",
    "aria-pressed": "false",
  });
  const app = makeContext(createExperience, SITE, env);

  const home = app.controller.render("home");
  assert.match(home.html, /Linux on Lodolite Brix/);
  assert.match(home.html, /data-experience-action="start-typing"/);
  assert.match(home.html, /data-experience-action="panel:controls"/);
  assert.match(home.html, /data-experience-action="panel:kernels"/);
  assert.match(home.html, /data-experience-action="panel:about"/);
  assert.doesNotMatch(home.html, /data-experience-action="open-console"/);

  const controls = app.controller.render("controls");
  assert.match(controls.html, /Kernel/);
  assert.match(controls.html, /RAM/);
  assert.match(controls.html, /Clock/);
  assert.match(controls.html, /reload/i);
  assert.match(controls.html, /data-experience-action="start-typing"/);
  assert.match(controls.html, /data-experience-action="toggle-keys"/);

  const about = app.controller.render("about");
  assert.match(about.html, /data-experience-action="start-typing"/);

  const kernels = app.controller.render("kernels");
  assert.match(kernels.html, /2\.6\.39\.4/);
  assert.match(kernels.html, /3\.19\.8 \(current\)/);
  assert.match(kernels.html, /6\.19\.14/);
  assert.match(kernels.html, /data-experience-action="kernel:6\.19"/);

  assert.equal(app.controller.onAction("start-typing"), true);
  assert.equal(stage.scrollCalls.length, 1);
  assert.equal(stage.scrollCalls[0].block, "center");
  assert.equal(canvas.clicked, 1);
  assert.equal(app.hideCalls(), 1);

  assert.equal(app.controller.onAction("toggle-keys"), true);
  assert.equal(keys.clicked, 1);
  assert.equal(app.hideCalls(), 2);
  keys.setAttribute("aria-pressed", "true");
  assert.equal(app.controller.onAction("toggle-keys"), false);
  assert.equal(keys.clicked, 1);

  assert.equal(app.controller.onAction("kernel:6.19"), true);
  assert.equal(kernel.value, "6.19");
  assert.deepEqual(changeEvents, ["6.19"]);
  assert.equal(app.hideCalls(), 3);

  assert.equal(app.controller.onAction("kernel:6.19"), false);
  assert.deepEqual(changeEvents, ["6.19"]);

  assert.equal(app.controller.onAction("kernel:9.99"), false);
  assert.equal(kernel.value, "6.19");

  assert.equal(app.controller.onAction("kernel:2.6"), true);
  assert.equal(kernel.value, "2.6");
  assert.deepEqual(changeEvents, ["6.19", "2.6"]);
});

test("console start-typing tolerates a missing stage and click method", () => {
  const env = createEnv({
    pathname: "/linux/index.html",
    host: "arm.lodolite.studio",
  });
  const canvas = env.addToDoc("canvas", { id: "screen" });
  canvas.click = undefined;
  const app = makeContext(createExperience, SITE, env);
  assert.equal(app.controller.onAction("start-typing"), true);
  assert.equal(canvas.focused, true);
  assert.equal(app.hideCalls(), 1);

  const empty = createEnv({
    pathname: "/linux/",
    host: "arm.lodolite.studio",
  });
  const emptyApp = makeContext(createExperience, SITE, empty);
  assert.equal(emptyApp.controller.onAction("start-typing"), false);
  assert.equal(emptyApp.hideCalls(), 0);
});

test("kernels panel reads live options, escapes labels, and has a fallback", () => {
  const env = createEnv({
    pathname: "/linux/",
    host: "arm.lodolite.studio",
  });
  env.addSelect(
    env.doc,
    "kernel",
    [
      ["2.6", "2.6.39.4"],
      ["odd", "<odd> label"],
    ],
    "2.6",
  );
  const app = makeContext(createExperience, SITE, env);
  const html = app.controller.render("kernels").html;
  assert.match(html, /2\.6\.39\.4 \(current\)/);
  assert.match(html, /&lt;odd&gt; label/);
  assert.doesNotMatch(html, /<odd> label/);
  assert.match(html, /data-experience-action="kernel:odd"/);

  const fallbackEnv = createEnv({
    pathname: "/linux/",
    host: "arm.lodolite.studio",
  });
  const fallbackApp = makeContext(createExperience, SITE, fallbackEnv);
  const fallbackHtml = fallbackApp.controller.render("kernels").html;
  for (const label of [
    "2.6.39.4",
    "3.19.8",
    "4.19.325",
    "5.15.227",
    "6.19.14",
  ]) {
    assert.match(fallbackHtml, new RegExp(label.replace(/\./g, "\\.")));
  }
  assert.equal(
    fallbackApp.controller.onAction("kernel:6.19"),
    false,
  );
});
