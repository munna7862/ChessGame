import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { pgnCommentClock } from "../../../domain/chess/pgnCommentCommands";

/**
 * Phase 13 · Sprint 21: clock times from an imported PGN
 * Reference: docs/testing/test_cases_catalog_P13_S21.md
 */

const LICHESS = `[Event "Rated rapid game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { [%clk 0:10:00] } 1... e5 { [%clk 0:09:58.4] } 2. Nf3 { Develops. } 2... Nc6 { [%eval 0.2] [%clk 1:02:03] } *`;

describe("clock times from an imported PGN (P13-S21)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S21-01: a [%clk] command reads as a chess clock shows it", () => {
    expect(pgnCommentClock("[%clk 0:05:00]")).toBe("5:00");
    expect(pgnCommentClock("Fast! [%clk 0:00:09.5] [%cal Ge2e4]")).toBe(
      "0:09.5"
    );
    expect(pgnCommentClock("[%clk 1:02:30]")).toBe("1:02:30");
    expect(pgnCommentClock("[%clk 12:00:00]")).toBe("12:00:00");
    expect(pgnCommentClock("[%clk 0:65:00]")).toBeUndefined();
    expect(pgnCommentClock("[%clk soon]")).toBeUndefined();
    expect(pgnCommentClock("No clock here")).toBeUndefined();
    expect(pgnCommentClock(undefined)).toBeUndefined();
  });

  it("TC-P13S21-02: property: any clock time reads back as the same hours, minutes and seconds", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 99 }),
        fc.integer({ min: 0, max: 59 }),
        fc.integer({ min: 0, max: 59 }),
        (h, m, s) => {
          const ss = String(s).padStart(2, "0");
          const mm = String(m).padStart(2, "0");
          const shown = pgnCommentClock(`[%clk ${h}:${mm}:${ss}]`);
          expect(shown).toBe(h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`);
        }
      ),
      { numRuns: 200 }
    );
  });

  it("TC-P13S21-03: the move list shows each move's time left, also to screen readers", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: LICHESS },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));

    expect(screen.getByTestId("move-clock-0")).toHaveTextContent("10:00");
    expect(screen.getByTestId("move-clock-1")).toHaveTextContent("9:58.4");
    expect(screen.queryByTestId("move-clock-2")).toBeNull();
    expect(screen.getByTestId("move-clock-3")).toHaveTextContent("1:02:03");
    expect(screen.getByTestId("move-cell-0")).toHaveAttribute(
      "aria-label",
      "Move 1, White, e4, 10:00 left"
    );
    expect(screen.getByTestId("move-cell-2")).toHaveAttribute(
      "aria-label",
      "Move 2, White, Nf3"
    );
    // The clock command itself is not shown as a comment.
    expect(screen.queryByTestId("move-comment-0")).toBeNull();
  });
});
