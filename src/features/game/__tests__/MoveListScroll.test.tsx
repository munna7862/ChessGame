import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MoveHistoryPanel } from "../MoveHistoryPanel";
import { scrollRowIntoContainer } from "../scrollRowIntoContainer";
import type { Move } from "../../../domain/chess/types";

// The Philidor drill from Black to move: 1... Ra7 2. Kf5 Ra5. Row 1 holds
// Ra7; row 2 holds Kf5 and Ra5.
const MOVES: Move[] = [
  {
    from: "a6",
    to: "a7",
    piece: { type: "r", color: "b" },
    san: "Ra7",
    lan: "a6a7",
    beforeFen: "3k4/1R6/r7/3PK3/8/8/8/8 b - - 0 1",
    afterFen: "3k4/rR6/8/3PK3/8/8/8/8 w - - 1 2",
  },
  {
    from: "e5",
    to: "f5",
    piece: { type: "k", color: "w" },
    san: "Kf5",
    lan: "e5f5",
    beforeFen: "3k4/rR6/8/3PK3/8/8/8/8 w - - 1 2",
    afterFen: "3k4/rR6/8/3P1K2/8/8/8/8 b - - 2 2",
  },
  {
    from: "a7",
    to: "a5",
    piece: { type: "r", color: "b" },
    san: "Ra5",
    lan: "a7a5",
    beforeFen: "3k4/rR6/8/3P1K2/8/8/8/8 b - - 2 2",
    afterFen: "3k4/1R6/8/r2P1K2/8/8/8/8 w - - 3 3",
  },
];

/** A DOMRect-like box for the layout jsdom does not compute. */
function box(top: number, bottom: number): DOMRect {
  return {
    top,
    bottom,
    left: 0,
    right: 300,
    width: 300,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  };
}

function element(rect: DOMRect): HTMLElement {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => rect;
  return el;
}

describe("P13-S35 move list scroll (TC-P13S35-01, -02)", () => {
  describe("scrollRowIntoContainer", () => {
    it("aligns a row below the visible part to the bottom", () => {
      const container = element(box(100, 300));
      const scrollTo = vi.fn();
      container.scrollTo = scrollTo;
      scrollRowIntoContainer(container, element(box(310, 340)), "smooth");
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollTo).toHaveBeenCalledWith({ top: 40, behavior: "smooth" });
    });

    it("aligns a row above the visible part to the top", () => {
      const container = element(box(100, 300));
      const scrollTo = vi.fn();
      container.scrollTo = scrollTo;
      scrollRowIntoContainer(container, element(box(80, 110)), "auto");
      expect(scrollTo).toHaveBeenCalledWith({ top: -20, behavior: "auto" });
    });

    it("leaves a row that is already in view alone", () => {
      const container = element(box(100, 300));
      const scrollTo = vi.fn();
      container.scrollTo = scrollTo;
      scrollRowIntoContainer(container, element(box(150, 180)), "smooth");
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("sets scrollTop where the element has no scrollTo", () => {
      const container = element(box(100, 300));
      Object.defineProperty(container, "scrollTo", { value: undefined });
      Object.defineProperty(container, "scrollTop", {
        value: 25,
        writable: true,
      });
      scrollRowIntoContainer(container, element(box(290, 330)), "smooth");
      expect(container.scrollTop).toBe(55);
    });
  });

  describe("MoveHistoryPanel", () => {
    const scrollIntoView = vi.fn();
    const scrollTo = vi.fn();
    let windowScrollTo: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      scrollIntoView.mockClear();
      scrollTo.mockClear();
      // jsdom has neither, so the old code's scrollIntoView call is visible
      // here if it comes back.
      Object.defineProperty(Element.prototype, "scrollIntoView", {
        value: scrollIntoView,
        configurable: true,
        writable: true,
      });
      Object.defineProperty(HTMLElement.prototype, "scrollTo", {
        value: scrollTo,
        configurable: true,
        writable: true,
      });
      windowScrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {
        /* the page must not scroll */
      });
      // The scroll area shows 100-300 px; row 1 is above it and row 2 below.
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
        function (this: HTMLElement) {
          const id = this.getAttribute("data-testid");
          if (id === "move-history-scroll-area") return box(100, 300);
          if (id === "move-row-1") return box(80, 110);
          if (id === "move-row-2") return box(310, 340);
          return box(0, 0);
        }
      );
    });

    afterEach(() => {
      vi.restoreAllMocks();
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
      Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
    });

    it("TC-P13S35-01: scrolls only its own list, for a new move and a selected one", () => {
      const { rerender } = render(
        <MoveHistoryPanel moveHistory={MOVES.slice(0, 2)} />
      );
      const area = screen.getByTestId("move-history-scroll-area");
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 40,
        behavior: "smooth",
      });
      expect(scrollTo.mock.contexts.at(-1)).toBe(area);

      // A new move: the latest row (row 2) is brought into view again.
      scrollTo.mockClear();
      rerender(<MoveHistoryPanel moveHistory={MOVES} />);
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: 40,
        behavior: "smooth",
      });

      // Selecting Ra7 (row 1, above the visible part) aligns it to the top.
      rerender(<MoveHistoryPanel moveHistory={MOVES} activePlyIndex={0} />);
      expect(scrollTo).toHaveBeenLastCalledWith({
        top: -20,
        behavior: "smooth",
      });
      expect(scrollTo.mock.contexts.every((ctx) => ctx === area)).toBe(true);

      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(windowScrollTo).not.toHaveBeenCalled();
    });

    it("TC-P13S35-02: scrolls instantly with reduced motion", () => {
      render(<MoveHistoryPanel moveHistory={MOVES} reducedMotion={true} />);
      expect(scrollTo).toHaveBeenLastCalledWith({ top: 40, behavior: "auto" });
      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });
});
