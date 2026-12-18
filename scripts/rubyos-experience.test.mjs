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

test("rubyos site config and controller contract", () => {
  assert.deepEqual(SITE, {
    id: "rubyos",
    host: "rubyos.lodolite.studio",
    paths: ["/", "/index.html"],
    defaultAvatar: "web-apps",
    module: "experiences/rubyos.js",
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
      key: "rubyos:home",
      experienceId: "rubyos",
      panel: "home",
    },
    options: { reset: true },
  });
});

test("home and guide panels attribute RubyOS and explain safe actions", () => {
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
  assert.match(home.html, /github\.com\/Largo\/rubyos/);
  assert.match(home.html, /rel="noopener noreferrer"/);
  for (const action of [
    "focus-screen",
    "fullscreen",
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

  const inside = app.controller.render("inside");
  assert.match(inside.html, /data-action="back"/);
  assert.match(inside.html, /WebAssembly/);
  assert.match(inside.html, /Spinel/);
  assert.match(inside.html, /desktop/i);
  assert.match(inside.html, /github\.com\/Largo\/rubyos/);

  const controls = app.controller.render("controls");
  assert.match(controls.html, /Click the screen/i);
  assert.match(controls.html, /F5/);
  assert.match(controls.html, /F8/);
  assert.match(controls.html, /Paste from my clipboard/);
  assert.match(controls.html, /Full screen/);
  assert.match(controls.html, /data-experience-action="focus-screen"/);

  const limits = app.controller.render("limits");
  assert.match(limits.html, /JSPI/);
  assert.match(limits.html, /WebAssembly\.Suspending/);
  assert.match(limits.html, /64-bit WebAssembly memory/);
  assert.match(limits.html, /\?disk=new/);
  assert.match(limits.html, /cross-origin/);

  const share = app.controller.render("share");
  assert.match(share.html, /#code=/);
  assert.match(share.html, /not run/i);
  assert.match(share.html, /not saved/i);
  assert.match(share.html, /F5/);
  assert.match(share.html, /48 KB/);
  assert.match(share.html, /put[^<]*Hello from RubyOS/);
  assert.match(share.html, /data-experience-action="open-sample"/);

  assert.equal(app.controller.render("unknown"), null);
  assert.equal(app.controller.render("panel:unknown"), null);

  assert.equal(app.controller.onAction("panel:inside"), true);
  assert.equal(app.lastNavigation().view.panel, "inside");
  assert.equal(app.lastNavigation().view.experienceId, "rubyos");
  assert.equal(app.controller.onAction("panel:limits"), true);
  assert.equal(app.lastNavigation().view.panel, "limits");
  assert.equal(app.controller.onAction("panel:missing"), false);
  assert.equal(app.navigations.length, 2);

  assert.equal(app.controller.onAction("network"), true);
  assert.equal(app.networks(), 1);
  assert.equal(app.frames(), 0);

  assert.equal(app.controller.onAction("dismiss"), true);
  assert.equal(app.hideCalls(), 1);
});

test("focus-screen scrolls to the stage and focuses the canvas", () => {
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
});

test("fullscreen clicks the page button and falls back to the stage", () => {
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
  const stage = fallbackEnv.addToDoc("div", { id: "stage" });
  let fullscreenCalls = 0;
  stage.requestFullscreen = () => {
    fullscreenCalls += 1;
    return Promise.resolve();
  };
  const fallbackApp = makeContext(createExperience, SITE, fallbackEnv);
  assert.equal(fallbackApp.controller.onAction("fullscreen"), true);
  assert.equal(fullscreenCalls, 1);
  assert.equal(fallbackApp.hideCalls(), 1);

  const throwingEnv = createEnv({
    pathname: "/",
    host: "rubyos.lodolite.studio",
  });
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
