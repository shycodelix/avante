/**
 * Behavioral DOM contract for reveal primitives (#612).
 * Replaces the old source-regex assertions: these tests render the built
 * package and assert the resulting DOM instead of reading source text.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost/" });
globalThis.window = win;
globalThis.document = win.document;
Object.defineProperty(globalThis, "navigator", {
  value: win.navigator,
  configurable: true,
});
globalThis.HTMLElement = win.HTMLElement;
globalThis.Element = win.Element;
globalThis.Node = win.Node;
globalThis.getComputedStyle = win.getComputedStyle.bind(win);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
win.matchMedia = () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
});
globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { ImageReveal, Reveal } = await import("../dist/index.js");

function render(element) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  React.act(() => root.render(element));
  return { host, root };
}

test("ImageReveal keeps clip-path off the observed outer shell", () => {
  const { host } = render(
    React.createElement(ImageReveal, { direction: "up" }, React.createElement("span", null, "art")),
  );
  const outer = host.querySelector(".hf-image");
  const clip = host.querySelector(".hf-image__clip");
  assert.ok(outer);
  assert.ok(clip);
  assert.equal(outer.style.clipPath, "", "outer shell must not own the clip");
  assert.equal(clip.style.clipPath, "", "inView mode must not write an inline clip");
});

test("ImageReveal scroll mode clips the inner shell only", () => {
  const { host } = render(
    React.createElement(
      ImageReveal,
      { mode: "scroll", direction: "up" },
      React.createElement("span", null, "art"),
    ),
  );
  const outer = host.querySelector(".hf-image");
  const clip = host.querySelector(".hf-image__clip");
  assert.equal(outer.style.clipPath, "");
  assert.match(clip.style.clipPath, /^inset\(/);
  assert.equal(outer.getAttribute("data-scroll"), "true");
});

test("Reveal clip variant uses a clip shell on the inner element", () => {
  const { host } = render(
    React.createElement(Reveal, { variant: "clip", threshold: 0.5 }, "copy"),
  );
  const outer = host.querySelector(".hf-reveal");
  const clip = host.querySelector(".hf-reveal__clip");
  assert.ok(outer?.classList.contains("hf-reveal--clip"));
  assert.ok(clip);
  assert.equal(clip.tagName, "DIV");
  assert.equal(outer.style.clipPath, "");
});
