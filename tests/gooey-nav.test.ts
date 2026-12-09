import { describe, expect, it } from "vitest";
import { glyphOrbit } from "../src/scripts/gooey-nav.js";

describe("navigation glyph orbit", () => {
  it("surrounds the globe with a wider tilted ring and rotates through front and back", () => {
    const ring = glyphOrbit(0, 0);
    const opposite = glyphOrbit(0, Math.PI);
    const globe = Array.from({ length: 48 }, (_, i) => i)
      .filter(i => i % 3 !== 0)
      .map(i => glyphOrbit(i, 0));
    expect(ring.x).toBeGreaterThan(1.5 * Math.max(...globe.map(p => p.x)));
    expect(ring.y).toBeLessThan(0);
    expect(opposite.x).toBeCloseTo(-ring.x);
    expect(opposite.y).toBeCloseTo(-ring.y);
    expect(glyphOrbit(0, Math.PI / 2).depth).toBeCloseTo(1);
    expect(glyphOrbit(0, -Math.PI / 2).depth).toBeCloseTo(-1);
  });
});
