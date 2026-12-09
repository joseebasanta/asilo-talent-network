// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from "vitest";
import { initGooeyNav } from "../src/scripts/gooey-nav.js";

vi.mock("../src/scripts/venezuelan-glyphs.js", () => ({ VENEZUELAN_GLYPHS: [] }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
  document.body.replaceChildren();
});

it("reserves the orbit for pointer activation and lets native hash navigation proceed", () => {
  document.body.innerHTML = `<nav data-initial-index="0"><div class="gooey-nav__stage">
    <canvas></canvas><div data-gooey-index="0"><a href="#first">Uno</a></div>
    <div data-gooey-index="1"><a href="#next">Dos</a></div></div></nav>`;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 32));
  const noop = () => {};
  const context = {
    beginPath: noop, scale: noop, roundRect: noop, fill: noop, fillRect: noop,
    setTransform: noop, translate: noop, save: noop, resetTransform: noop,
    clearRect: noop, restore: noop, createRadialGradient: () => ({ addColorStop: noop }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  const root = document.querySelector("nav")!;
  const link = root.querySelectorAll("a")[1];
  const nav = initGooeyNav(root)!;
  try {
    link.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(root.hasAttribute("data-flying")).toBe(false);
    const click = new MouseEvent("click", { detail: 1, bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(link.parentElement!.hasAttribute("data-active")).toBe(true);
    expect(root.hasAttribute("data-flying")).toBe(true);

    history.replaceState(null, "", "#next");
    window.dispatchEvent(new Event("hashchange"));
    root.querySelector(".gooey-nav__stage")!.dispatchEvent(new Event("pointerleave"));
    expect(root.hasAttribute("data-flying")).toBe(true);
    link.dispatchEvent(new MouseEvent("click", { detail: 0, bubbles: true }));
    expect(root.hasAttribute("data-flying")).toBe(false);
  } finally {
    nav.destroy();
  }
});
