import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import {
  pgnCommentClock,
  pgnCommentClockMs,
} from "../../../domain/chess/pgnCommentCommands";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { Move } from "../../../domain/chess/types";
import { parseUciMoveToInput } from "../../engine/uciProtocol";
import { pgnClocksAt } from "../reviewClocks";

/**
 * Phase 13 · Sprint 26: clock times while stepping through an imported game
 * Reference: docs/testing/test_cases_catalog_P13_S26.md
 */

function playMoves(ucis: readonly string[]): Move[] {
  const adapter = createChessAdapter();
  return ucis.map((uci) => {
    const input = parseUciMoveToInput(uci);
    const result = input ? adapter.makeMove(input) : null;
    if (!result || !result.success) throw new Error(`illegal ${uci}`);
    return result.data;
  });
}

const LICHESS = `[Event "Rated rapid game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { [%clk 0:10:00] } 1... e5 { [%clk 0:09:58] } 2. Nf3 { [%clk 0:09:55] } 2... Nc6 { [%clk 0:09:50] } 3. Bb5 { [%clk 0:09:40] } *`;

function importPgn(pgn: string): void {
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: pgn },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

describe("clock times while stepping through an imported game (P13-S26)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S26-01: a [%clk] command reads as milliseconds", () => {
    expect(pgnCommentClockMs("[%clk 0:05:00]")).toBe(300_000);
    expect(pgnCommentClockMs("[%clk 1:02:03]")).toBe(3_723_000);
    expect(pgnCommentClockMs("Fast [%clk 0:00:09.5]")).toBe(9_500);
    expect(pgnCommentClockMs("[%clk 0:65:00]")).toBeUndefined();
    expect(pgnCommentClockMs(undefined)).toBeUndefined();
  });

  it("TC-P13S26-02: property: milliseconds and the clock text agree", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 9 }),
        fc.integer({ min: 0, max: 59 }),
        fc.integer({ min: 0, max: 59 }),
        (h, m, s) => {
          const mm = String(m).padStart(2, "0");
          const ss = String(s).padStart(2, "0");
          expect(pgnCommentClockMs(`[%clk ${h}:${mm}:${ss}]`)).toBe(
            ((h * 60 + m) * 60 + s) * 1000
          );
        }
      ),
      { numRuns: 200 }
    );
  });

  it("TC-P13S26-03: each side shows its last time at or before the move, or its first before it moves", () => {
    const history = playMoves(["e2e4", "e7e5", "g1f3"]);
    const line = [
      { san: "e4", comment: "[%clk 0:10:00]" },
      { san: "e5", comment: "[%clk 0:09:58]" },
      { san: "Nf3" },
    ];
    expect(pgnClocksAt(line, history, -1)).toEqual({
      w: 600_000,
      b: 598_000,
    });
    expect(pgnClocksAt(line, history, 0)).toEqual({ w: 600_000, b: 598_000 });
    // Nf3 has no clock time, so White keeps its last one.
    expect(pgnClocksAt(line, history, 2)).toEqual({ w: 600_000, b: 598_000 });
  });

  it("TC-P13S26-04: no clocks when a side has no time or the tree differs", () => {
    const history = playMoves(["e2e4", "e7e5"]);
    expect(
      pgnClocksAt(
        [{ san: "e4", comment: "[%clk 0:10:00]" }, { san: "e5" }],
        history,
        1
      )
    ).toBeNull();
    expect(
      pgnClocksAt(
        [
          { san: "e4", comment: "[%clk 0:10:00]" },
          { san: "c5", comment: "[%clk 0:10:00]" },
        ],
        history,
        1
      )
    ).toBeNull();
  });

  it("TC-P13S26-07: a clock time too large to hold reads as none", () => {
    expect(
      pgnCommentClockMs(`[%clk ${"9".repeat(400)}:00:00]`)
    ).toBeUndefined();
    expect(pgnCommentClockMs(`[%clk ${"9".repeat(16)}:00:00]`)).toBeUndefined();
    // A long but real game clock still reads.
    expect(pgnCommentClockMs("[%clk 100:00:00]")).toBe(360_000_000);
  });

  it("TC-P13S26-08: a side that has moved with no time recorded yet shows no clock, not a later time", () => {
    const history = playMoves(["e2e4", "e7e5", "g1f3", "b8c6"]);
    const line = [
      { san: "e4" },
      { san: "e5", comment: "[%clk 0:09:58]" },
      { san: "Nf3", comment: "[%clk 0:09:55]" },
      { san: "Nc6", comment: "[%clk 0:09:50]" },
    ];
    // Before any move, each side shows its first recorded time.
    expect(pgnClocksAt(line, history, -1)).toEqual({ w: 595_000, b: 598_000 });
    // White has played e4 with no time; 9:55 comes after Nf3.
    expect(pgnClocksAt(line, history, 0)).toBeNull();
    expect(pgnClocksAt(line, history, 1)).toBeNull();
    expect(pgnClocksAt(line, history, 2)).toEqual({ w: 595_000, b: 598_000 });
    expect(pgnClocksAt(line, history, 3)).toEqual({ w: 595_000, b: 590_000 });
  });

  it("TC-P13S26-09: the move-list clock text also treats a time too large to hold as none", () => {
    const bad = `[%clk ${"9".repeat(400)}:00:00]`;
    expect(pgnCommentClock(bad)).toBeUndefined();
    expect(pgnCommentClock(`Fast ${bad} [%cal Ge2e4]`)).toBeUndefined();
    // Valid times keep their exact text, tenths included.
    expect(pgnCommentClock("[%clk 0:00:09.5]")).toBe("0:09.5");
    expect(pgnCommentClock("[%clk 100:00:00]")).toBe("100:00:00");
  });

  it("TC-P13S26-05: stepping back through the game shows the recorded clocks; live play shows the live clocks", () => {
    render(<App />);
    importPgn(LICHESS);
    const liveWhite = screen.getByTestId("clock-display-w").textContent;

    fireEvent.click(screen.getByTestId("move-cell-1"));
    expect(screen.getByTestId("clock-display-w")).toHaveTextContent("10:00");
    expect(screen.getByTestId("clock-display-b")).toHaveTextContent("9:58");

    fireEvent.click(screen.getByTestId("move-cell-2"));
    expect(screen.getByTestId("clock-display-w")).toHaveTextContent("9:55");
    expect(screen.getByTestId("clock-display-b")).toHaveTextContent("9:58");

    fireEvent.click(screen.getByTestId("move-cell-3"));
    expect(screen.getByTestId("clock-display-b")).toHaveTextContent("9:50");
    expect(screen.queryByTestId("clock-active-badge-w")).toBeNull();
    expect(screen.queryByTestId("clock-active-badge-b")).toBeNull();

    fireEvent.click(screen.getByTestId("history-btn-live"));
    expect(screen.getByTestId("clock-display-w").textContent).toBe(liveWhite);
  });

  it("TC-P13S26-06: a game without clock times keeps the live clocks while stepping back", () => {
    render(<App />);
    importPgn(LICHESS.replace(/ \{ \[%clk [^}]*\} /g, " "));
    const liveWhite = screen.getByTestId("clock-display-w").textContent;
    const liveBlack = screen.getByTestId("clock-display-b").textContent;

    fireEvent.click(screen.getByTestId("move-cell-1"));
    expect(screen.getByTestId("clock-display-w").textContent).toBe(liveWhite);
    expect(screen.getByTestId("clock-display-b").textContent).toBe(liveBlack);
  });
});
