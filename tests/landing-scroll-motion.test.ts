// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { initLandingScrollMotion } from "../src/scripts/landing-scroll-motion.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.classList.remove("has-scroll-motion");
  document.body.replaceChildren();
});

describe("landing scroll motion", () => {
  it("reveals scrolled-in groups once and collapses cleanly under reduced motion", () => {
    document.body.innerHTML = `
      <dl class="landing-stats" data-scroll-group>
        <div><dt>miembros</dt><dd>+200</dd></div>
        <div><dt>proyectos</dt><dd>+80</dd></div>
        <div><dt>sectores</dt><dd>22</dd></div>
      </dl>
      <section class="landing-projects" data-scroll-group><h2>Proyectos</h2></section>
    `;

    const listeners = new Set<(event: { matches: boolean }) => void>();
    vi.stubGlobal("matchMedia", vi.fn(() => ({
      matches: false,
      addEventListener: (_type: string, cb: (event: { matches: boolean }) => void) => listeners.add(cb),
      removeEventListener: (_type: string, cb: (event: { matches: boolean }) => void) => listeners.delete(cb),
    })));

    let observedCallback: ((entries: Array<{ isIntersecting: boolean; target: Element }>) => void) | null = null;
    const observed: Element[] = [];
    const unobserved: Element[] = [];
    vi.stubGlobal("IntersectionObserver", class {
      constructor(cb: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {
        observedCallback = cb;
      }
      observe(el: Element) { observed.push(el); }
      unobserve(el: Element) { unobserved.push(el); }
      disconnect() {}
    });

    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 1200, 800, 300));
    vi.stubGlobal("innerHeight", 800);

    const stop = initLandingScrollMotion();
    try {
      expect(document.documentElement.classList.contains("has-scroll-motion")).toBe(true);
      expect(observed).toHaveLength(2);

      const stats = document.querySelector(".landing-stats")!;
      expect(stats.hasAttribute("data-revealed")).toBe(false);

      observedCallback!([{ isIntersecting: true, target: stats }]);
      expect(stats.hasAttribute("data-revealed")).toBe(true);
      expect(unobserved).toContain(stats);

      // Switching to reduced motion collapses all remaining groups immediately and restores exact numerals.
      for (const cb of listeners) cb({ matches: true });
      expect(document.documentElement.classList.contains("has-scroll-motion")).toBe(false);
      expect(document.querySelector(".landing-projects")!.hasAttribute("data-revealed")).toBe(true);
      expect(Array.from(document.querySelectorAll(".landing-stats dd"), (el) => el.textContent)).toEqual([
        "+200",
        "+80",
        "22",
      ]);
    } finally {
      stop();
    }
  });
});
