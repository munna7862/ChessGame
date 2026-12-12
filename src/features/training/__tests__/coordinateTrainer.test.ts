import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  ALL_SQUARES,
  boardSquares,
  isLightSquare,
  pickTargetSquare,
  trainerAccuracy,
} from "../coordinateTrainer";

describe("coordinate trainer helpers (P13-S04)", () => {
  it("TC-P13S04-01: lists all 64 squares once", () => {
    expect(ALL_SQUARES).toHaveLength(64);
    expect(new Set(ALL_SQUARES).size).toBe(64);
    expect(ALL_SQUARES[0]).toBe("a1");
    expect(ALL_SQUARES[63]).toBe("h8");
  });

  it("TC-P13S04-02: picks a valid square and never repeats the previous one", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
        fc.constantFrom(...ALL_SQUARES),
        (r, previous) => {
          const picked = pickTargetSquare(() => r, previous);
          expect(ALL_SQUARES).toContain(picked);
          expect(picked).not.toBe(previous);
        }
      )
    );
    expect(pickTargetSquare(() => 0)).toBe("a1");
    expect(pickTargetSquare(() => 0.999999)).toBe("h8");
    expect(pickTargetSquare(() => 0, "a1")).toBe("b1");
  });

  it("TC-P13S04-03: orders the board for either side at the bottom", () => {
    const white = boardSquares("w");
    expect(white).toHaveLength(64);
    expect(white[0]).toBe("a8");
    expect(white[7]).toBe("h8");
    expect(white[63]).toBe("h1");
    const black = boardSquares("b");
    expect(black[0]).toBe("h1");
    expect(black[63]).toBe("a8");
    expect(new Set(black)).toEqual(new Set(ALL_SQUARES));
  });

  it("TC-P13S04-04: colours squares like a real board", () => {
    expect(isLightSquare("a1")).toBe(false);
    expect(isLightSquare("h1")).toBe(true);
    expect(isLightSquare("a8")).toBe(true);
    expect(isLightSquare("h8")).toBe(false);
    expect(isLightSquare("e4")).toBe(true);
    expect(isLightSquare("d4")).toBe(false);
  });

  it("TC-P13S04-05: reports accuracy as a whole percentage", () => {
    expect(trainerAccuracy(0, 0)).toBeNull();
    expect(trainerAccuracy(3, 0)).toBe(100);
    expect(trainerAccuracy(2, 1)).toBe(67);
    expect(trainerAccuracy(0, 4)).toBe(0);
  });
});
