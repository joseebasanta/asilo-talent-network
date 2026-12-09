import { describe, expect, it, vi } from "vitest";
import { advanceIntroBurst } from "../src/scripts/neon-glyphs-hero.js";

describe("hero intro burst", () => {
  it("projects one lower-center tap after the glyphs appear and never replays it", () => {
    const project = vi.fn(() => ({ x: 3, y: -7 }));
    const state = { width: 390, height: 800, clock: 0.5, introBurstPending: true, clicks: [] };
    advanceIntroBurst(state, project);
    expect(project).not.toHaveBeenCalled();

    state.clock = 0.81;
    advanceIntroBurst(state, project);
    expect(project).toHaveBeenCalledWith(195, 656);
    expect(state.clicks).toEqual([{ x: 3, y: -7, start: 0.81 }]);

    state.width = 800;
    state.clock = 5;
    state.clicks.length = 0;
    advanceIntroBurst(state, project);
    expect(project).toHaveBeenCalledTimes(1);
    expect(state.clicks).toEqual([]);
  });
});
