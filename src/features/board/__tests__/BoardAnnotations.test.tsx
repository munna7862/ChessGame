import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import { Board } from "../Board";

// jsdom has no PointerEvent; without it fireEvent drops `button` and modifier keys.
class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? "mouse";
  }
}

const hadPointerEvent = "PointerEvent" in window;

beforeAll(() => {
  if (!hadPointerEvent) {
    Object.defineProperty(window, "PointerEvent", {
      configurable: true,
      writable: true,
      value: TestPointerEvent,
    });
  }
});

afterAll(() => {
  if (!hadPointerEvent) {
    Reflect.deleteProperty(window, "PointerEvent");
  }
});

const startPosition = () => createChessAdapter().getPosition();

const square = (sq: string) => screen.getByTestId(`board-square-${sq}`);

const rightClick = (sq: string, init: Record<string, unknown> = {}) => {
  fireEvent.pointerDown(square(sq), { button: 2, ...init });
  fireEvent.pointerUp(square(sq), { button: 2, ...init });
};

const rightDrag = (
  from: string,
  to: string,
  init: Record<string, unknown> = {}
) => {
  fireEvent.pointerDown(square(from), { button: 2, ...init });
  fireEvent.pointerUp(square(to), { button: 2, ...init });
};

describe("Phase 12 · Sprint 05A: Board annotations (TC-P12S05A-06 to TC-P12S05A-12)", () => {
  it("TC-P12S05A-06: right-click toggles a green highlight; modifiers pick the colour", () => {
    render(<Board position={startPosition()} />);
    expect(
      screen.queryByTestId("board-annotation-overlay")
    ).not.toBeInTheDocument();

    rightClick("e4");
    expect(screen.getByTestId("annotation-highlight-e4")).toHaveAttribute(
      "data-color",
      "green"
    );

    rightClick("d5", { shiftKey: true });
    rightClick("c6", { altKey: true });
    rightClick("b7", { ctrlKey: true });
    expect(screen.getByTestId("annotation-highlight-d5")).toHaveAttribute(
      "data-color",
      "red"
    );
    expect(screen.getByTestId("annotation-highlight-c6")).toHaveAttribute(
      "data-color",
      "amber"
    );
    expect(screen.getByTestId("annotation-highlight-b7")).toHaveAttribute(
      "data-color",
      "cyan"
    );

    rightClick("e4");
    expect(
      screen.queryByTestId("annotation-highlight-e4")
    ).not.toBeInTheDocument();
  });

  it("TC-P12S05A-07: right-drag between squares toggles an arrow", () => {
    render(<Board position={startPosition()} />);
    rightDrag("g1", "f3");
    const arrow = screen.getByTestId("annotation-arrow-g1-f3");
    expect(arrow).toHaveAttribute("data-color", "green");
    expect(arrow.getAttribute("points")?.split(" ")).toHaveLength(7);

    rightDrag("g1", "f3");
    expect(
      screen.queryByTestId("annotation-arrow-g1-f3")
    ).not.toBeInTheDocument();
  });

  it("TC-P12S05A-08: left-click on the board clears all annotations and still clicks", () => {
    const onSquareClick = vi.fn();
    render(<Board position={startPosition()} onSquareClick={onSquareClick} />);
    rightClick("e4");
    rightDrag("d2", "d4");
    fireEvent.pointerDown(square("a3"), { button: 0 });
    fireEvent.click(square("a3"));
    expect(
      screen.queryByTestId("board-annotation-overlay")
    ).not.toBeInTheDocument();
    expect(onSquareClick).toHaveBeenCalledWith("a3");
  });

  it("TC-P12S05A-09: Escape clears annotations from anywhere", () => {
    render(<Board position={startPosition()} />);
    rightClick("e4");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByTestId("board-annotation-overlay")
    ).not.toBeInTheDocument();
  });

  it("TC-P12S05A-10: flipping orientation keeps annotations on the same squares", () => {
    const position = startPosition();
    const { rerender } = render(<Board position={position} orientation="w" />);
    rightClick("a1");
    const before = screen.getByTestId("annotation-highlight-a1");
    expect(before.getAttribute("x")).toBe("0");
    expect(before.getAttribute("y")).toBe("7");

    rerender(<Board position={position} orientation="b" />);
    const after = screen.getByTestId("annotation-highlight-a1");
    expect(after.getAttribute("x")).toBe("7");
    expect(after.getAttribute("y")).toBe("0");
  });

  it("TC-P12S05A-11: annotations reset when the position changes, and the context menu is suppressed", () => {
    const game = createChessAdapter();
    const { rerender } = render(<Board position={game.getPosition()} />);
    rightClick("e4");

    const evt = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
    });
    square("e4").dispatchEvent(evt);
    expect(evt.defaultPrevented).toBe(true);

    game.makeMove({ from: "e2", to: "e4" });
    rerender(<Board position={game.getPosition()} />);
    expect(
      screen.queryByTestId("board-annotation-overlay")
    ).not.toBeInTheDocument();
  });

  it("TC-P12S05A-12: annotations work on a disabled (read-only) board and do not trigger moves", () => {
    const onSquareClick = vi.fn();
    const onPieceDrop = vi.fn();
    render(
      <Board
        position={startPosition()}
        disabled
        onSquareClick={onSquareClick}
        onPieceDrop={onPieceDrop}
      />
    );
    rightDrag("e2", "e4");
    expect(screen.getByTestId("annotation-arrow-e2-e4")).toBeInTheDocument();
    expect(onSquareClick).not.toHaveBeenCalled();
    expect(onPieceDrop).not.toHaveBeenCalled();
    expect(
      screen.getByTestId("annotation-arrow-e2-e4").closest("svg")
    ).toHaveAttribute("aria-hidden", "true");
  });
});
