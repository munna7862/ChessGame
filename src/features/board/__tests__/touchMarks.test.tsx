import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import { Board } from "../Board";
import { LONG_PRESS_MS } from "../useTouchMarks";

/**
 * Phase 14 · Sprint 03: arrows and marks by touch.
 * Reference: docs/testing/test_cases_catalog_P14_S03.md (TC-P14S03-01 to -04)
 */

// jsdom has no PointerEvent; without it fireEvent drops the pointer's type.
class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? "touch";
  }
}

const hadPointerEvent = "PointerEvent" in window;
const SQUARE = 45;

beforeAll(() => {
  Object.defineProperty(window, "PointerEvent", {
    configurable: true,
    writable: true,
    value: TestPointerEvent,
  });
});

afterAll(() => {
  if (!hadPointerEvent) Reflect.deleteProperty(window, "PointerEvent");
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 8 * SQUARE, 8 * SQUARE)
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const square = (sq: string) => screen.getByTestId(`board-square-${sq}`);

/** The middle of a square, seen from White's side. */
function at(sq: string) {
  const file = sq.charCodeAt(0) - "a".charCodeAt(0);
  const rank = Number(sq[1]);
  return {
    clientX: (file + 0.5) * SQUARE,
    clientY: (8 - rank + 0.5) * SQUARE,
  };
}

// A finger's events keep going to the square it landed on.
const down = (sq: string, pointerId = 1) =>
  fireEvent.pointerDown(square(sq), { pointerId, button: 0, ...at(sq) });
const move = (start: string, to: { clientX: number; clientY: number }) =>
  fireEvent.pointerMove(square(start), { pointerId: 1, button: -1, ...to });
const up = (start: string, to: { clientX: number; clientY: number }) => {
  fireEvent.pointerUp(square(start), { pointerId: 1, button: 0, ...to });
};
const hold = (ms = LONG_PRESS_MS) => act(() => vi.advanceTimersByTime(ms));

const highlight = (sq: string) =>
  screen.queryByTestId(`annotation-highlight-${sq}`);
const arrow = (from: string, to: string) =>
  screen.queryByTestId(`annotation-arrow-${from}-${to}`);

function setup() {
  const onSquareClick = vi.fn();
  const onPieceDrop = vi.fn();
  render(
    <Board
      position={createChessAdapter().getPosition()}
      onSquareClick={onSquareClick}
      onPieceDrop={onPieceDrop}
    />
  );
  return { onSquareClick, onPieceDrop };
}

function longPress(from: string, to = from) {
  down(from);
  hold();
  if (to !== from) move(from, at(to));
  up(from, at(to));
}

describe("Arrows and marks by touch (P14-S03)", () => {
  it("TC-P14S03-01: a long press marks a square, and again removes the mark", () => {
    const { onSquareClick } = setup();
    down("e4");
    hold(LONG_PRESS_MS - 1);
    expect(highlight("e4")).toBeNull();
    hold(1);
    // Shown while the finger still rests, so the player knows it draws.
    expect(highlight("e4")).toHaveAttribute("data-color", "green");
    up("e4", at("e4"));
    fireEvent.click(square("e4"));
    expect(highlight("e4")).not.toBeNull();
    expect(onSquareClick).not.toHaveBeenCalled();

    longPress("e4");
    expect(highlight("e4")).toBeNull();
  });

  it("TC-P14S03-02: moving on after a long press draws an arrow and leaves the piece", () => {
    const { onSquareClick, onPieceDrop } = setup();
    down("g1");
    hold();
    move("g1", at("f3"));
    expect(arrow("g1", "f3")).not.toBeNull();
    move("g1", at("h3"));
    expect(arrow("g1", "f3")).toBeNull();
    up("g1", at("h3"));
    expect(arrow("g1", "h3")).not.toBeNull();
    expect(screen.queryByTestId("board-drag-ghost")).toBeNull();
    expect(onSquareClick).not.toHaveBeenCalled();
    expect(onPieceDrop).not.toHaveBeenCalled();

    // A second one joins it: landing the finger clears nothing.
    longPress("b1", "c3");
    expect(arrow("g1", "h3")).not.toBeNull();
    expect(arrow("b1", "c3")).not.toBeNull();
  });

  it("TC-P14S03-03: a completed tap clears the marks and still selects", () => {
    const { onSquareClick } = setup();
    longPress("e4");
    down("e2");
    expect(highlight("e4")).not.toBeNull();
    up("e2", at("e2"));
    fireEvent.click(square("e2"));
    expect(highlight("e4")).toBeNull();
    expect(onSquareClick).toHaveBeenCalledWith("e2");
  });

  it("TC-P14S03-04: a drag, a second finger, a cancel or lifting beside the board draws nothing", () => {
    setup();
    // Moving off before the time is up is a drag.
    down("e2");
    move("e2", { clientX: at("e2").clientX, clientY: at("e2").clientY - 20 });
    hold(LONG_PRESS_MS * 2);
    up("e2", at("e4"));
    expect(screen.queryByTestId("board-annotation-overlay")).toBeNull();

    down("d4", 1);
    down("e5", 2);
    hold(LONG_PRESS_MS * 2);
    expect(screen.queryByTestId("board-annotation-overlay")).toBeNull();

    down("d4");
    hold();
    expect(highlight("d4")).not.toBeNull();
    fireEvent.pointerCancel(square("d4"), { pointerId: 1 });
    expect(screen.queryByTestId("board-annotation-overlay")).toBeNull();

    down("d4");
    hold();
    up("d4", { clientX: -30, clientY: 100 });
    expect(screen.queryByTestId("board-annotation-overlay")).toBeNull();
  });
});
