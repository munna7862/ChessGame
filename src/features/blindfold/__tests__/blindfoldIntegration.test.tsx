import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";

function boardWrapper(): HTMLElement {
  return screen.getByTestId("chess-board-wrapper");
}

describe("blindfold mode in the app (P13-S05)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("TC-P13S05-08: the dock toggle hides the pieces and the bar's peek shows them while held", () => {
    render(<App />);
    const toggle = screen.getByTestId("btn-toggle-blindfold");
    expect(toggle).toHaveTextContent("Blindfold: Off");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(boardWrapper()).not.toHaveClass("board--blindfold");
    expect(screen.queryByTestId("blindfold-bar")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent("Blindfold: On");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(boardWrapper()).toHaveClass("board--blindfold");
    expect(screen.getByTestId("blindfold-bar")).toBeInTheDocument();

    const peek = screen.getByTestId("btn-blindfold-peek");
    fireEvent.pointerDown(peek, { button: 0 });
    expect(boardWrapper()).not.toHaveClass("board--blindfold");
    fireEvent.pointerUp(peek);
    expect(boardWrapper()).toHaveClass("board--blindfold");

    fireEvent.click(screen.getByTestId("btn-blindfold-off"));
    expect(boardWrapper()).not.toHaveClass("board--blindfold");
    expect(screen.queryByTestId("blindfold-bar")).not.toBeInTheDocument();
    expect(toggle).toHaveTextContent("Blindfold: Off");
  });

  it("TC-P13S05-09: moves still work blindfolded and squares keep their piece names for screen readers", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-toggle-blindfold"));

    const e2 = screen.getByTestId("board-square-e2");
    expect(e2.getAttribute("aria-label")).toMatch(/pawn/i);

    fireEvent.click(e2);
    fireEvent.click(screen.getByTestId("board-square-e4"));
    expect(
      screen.getByTestId("board-square-e4").getAttribute("aria-label")
    ).toMatch(/pawn/i);
    expect(boardWrapper()).toHaveClass("board--blindfold");
  });

  it("TC-P13S05-10: blindfold mode is not saved between launches", () => {
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByTestId("btn-toggle-blindfold"));
    expect(boardWrapper()).toHaveClass("board--blindfold");
    unmount();

    render(<App />);
    expect(boardWrapper()).not.toHaveClass("board--blindfold");
    expect(screen.getByTestId("btn-toggle-blindfold")).toHaveTextContent(
      "Blindfold: Off"
    );
  });
});
