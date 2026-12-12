import { describe, it, expect } from "vitest";
import {
  EMPTY_ANNOTATIONS,
  annotationColorFromModifiers,
  getArrowGeometry,
  getSquareCenter,
  hasAnnotations,
  toggleArrow,
  toggleHighlight,
} from "../annotations";

describe("Phase 12 · Sprint 05A: board annotation helpers (TC-P12S05A-01 to TC-P12S05A-05)", () => {
  it("TC-P12S05A-01: modifier keys map to colours with Shift > Alt > Ctrl/Cmd priority", () => {
    expect(annotationColorFromModifiers({})).toBe("green");
    expect(annotationColorFromModifiers({ shiftKey: true })).toBe("red");
    expect(annotationColorFromModifiers({ altKey: true })).toBe("amber");
    expect(annotationColorFromModifiers({ ctrlKey: true })).toBe("cyan");
    expect(annotationColorFromModifiers({ metaKey: true })).toBe("cyan");
    expect(annotationColorFromModifiers({ shiftKey: true, altKey: true })).toBe(
      "red"
    );
    expect(annotationColorFromModifiers({ altKey: true, ctrlKey: true })).toBe(
      "amber"
    );
  });

  it("TC-P12S05A-02: highlight toggle adds, recolours and removes", () => {
    let a = toggleHighlight(EMPTY_ANNOTATIONS, "e4", "green");
    expect(a.highlights).toEqual([{ square: "e4", color: "green" }]);
    a = toggleHighlight(a, "e4", "red");
    expect(a.highlights).toEqual([{ square: "e4", color: "red" }]);
    a = toggleHighlight(a, "d5", "green");
    expect(a.highlights).toHaveLength(2);
    a = toggleHighlight(a, "e4", "red");
    expect(a.highlights).toEqual([{ square: "d5", color: "green" }]);
    expect(EMPTY_ANNOTATIONS.highlights).toHaveLength(0);
  });

  it("TC-P12S05A-03: arrow toggle adds, recolours, removes and ignores same-square arrows", () => {
    let a = toggleArrow(EMPTY_ANNOTATIONS, "g1", "f3", "green");
    expect(a.arrows).toEqual([{ from: "g1", to: "f3", color: "green" }]);
    a = toggleArrow(a, "f3", "g1", "green");
    expect(a.arrows).toHaveLength(2); // direction matters
    a = toggleArrow(a, "g1", "f3", "cyan");
    expect(a.arrows.find((x) => x.from === "g1")?.color).toBe("cyan");
    a = toggleArrow(a, "g1", "f3", "cyan");
    expect(a.arrows).toEqual([{ from: "f3", to: "g1", color: "green" }]);
    expect(toggleArrow(a, "e4", "e4", "green")).toBe(a);
    expect(hasAnnotations(a)).toBe(true);
    expect(hasAnnotations(EMPTY_ANNOTATIONS)).toBe(false);
  });

  it("TC-P12S05A-04: square centres follow board orientation", () => {
    expect(getSquareCenter("a1", "w")).toEqual({ x: 0.5, y: 7.5 });
    expect(getSquareCenter("h8", "w")).toEqual({ x: 7.5, y: 0.5 });
    expect(getSquareCenter("a1", "b")).toEqual({ x: 7.5, y: 0.5 });
    expect(getSquareCenter("e4", "b")).toEqual({ x: 3.5, y: 3.5 });
  });

  it("TC-P12S05A-05: arrow geometry is a 7-point tapered polygon pointing at the target", () => {
    const g = getArrowGeometry("e2", "e4", "w");
    const pts = g.points
      .split(" ")
      .map((p) => p.split(",").map(Number) as [number, number]);
    expect(pts).toHaveLength(7);
    // Tip sits just short of e4's centre (4.5, 4.5) on the same file line
    expect(pts[3]?.[0]).toBeCloseTo(4.5, 3);
    expect(pts[3]?.[1]).toBeCloseTo(4.62, 3);
    // Tail starts just past e2's centre (4.5, 6.5)
    expect(g.length).toBeCloseTo(2 - 0.2 - 0.12, 3);
    // Flipped orientation mirrors the arrow
    const flipped = getArrowGeometry("e2", "e4", "b");
    expect(flipped.points).not.toBe(g.points);
    expect(getArrowGeometry("e4", "e4", "w")).toEqual({
      points: "",
      length: 0,
    });
  });
});
