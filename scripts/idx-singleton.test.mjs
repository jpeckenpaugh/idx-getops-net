import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../idx.js", import.meta.url), "utf8");

function page() {
  const location = new URL("https://grail.livive.net/");
  const registrations = [];
  const context = {
    window: { location },
    location, URL, URLSearchParams,
    document: {
      readyState: "loading",
      getElementById: () => null,
      addEventListener: type => registrations.push(type),
    },
  };
  return { load: () => runInNewContext(source, context), registrations, window: context.window };
}

test("duplicate scripts during parsing share one startup and promise per document", () => {
  const first = page();
  first.load();
  const ready = first.window.idxReady;
  assert.equal(typeof ready.then, "function");
  assert.equal(first.window.__IDX_AGENT__, true);
  first.load();
  assert.equal(first.window.idxReady, ready);
  assert.deepEqual(first.registrations, ["DOMContentLoaded"]);
  const frame = page();
  frame.load();
  assert.notEqual(frame.window.idxReady, ready);
});

test("respect an older runtime waiting for DOMContentLoaded", () => {
  const legacy = page();
  const ready = legacy.window.idxReady = Promise.resolve();
  legacy.load();
  assert.equal(legacy.window.idxReady, ready);
  assert.deepEqual(legacy.registrations, []);
});
