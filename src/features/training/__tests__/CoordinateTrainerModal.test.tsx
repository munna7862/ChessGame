import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { CoordinateTrainerModal } from "../CoordinateTrainerModal";

const options = { durationMs: 2000, random: () => 0 };

describe("CoordinateTrainerModal (P13-S04)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("TC-P13S04-11: renders nothing while closed and a ready board while open", async () => {
    const { rerender } = render(
      <CoordinateTrainerModal
        isOpen={false}
        onClose={() => {}}
        trainerOptions={options}
      />
    );
    expect(
      screen.queryByTestId("coordinate-trainer-modal")
    ).not.toBeInTheDocument();

    rerender(
      <CoordinateTrainerModal
        isOpen
        onClose={() => {}}
        trainerOptions={options}
      />
    );
    const modal = screen.getByTestId("coordinate-trainer-modal");
    expect(modal).toHaveAttribute("data-phase", "ready");
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Coordinate Training"
    );
    expect(screen.getByTestId("trainer-clock")).toHaveTextContent("0:02");
    expect(screen.getByTestId("trainer-square-e4")).toBeDisabled();
    // Initial focus is placed in a microtask.
    await act(async () => {});
    expect(screen.getByTestId("btn-close-trainer")).toHaveFocus();
  });

  it("TC-P13S04-12: names a square, scores a correct click and marks a miss", () => {
    render(
      <CoordinateTrainerModal
        isOpen
        onClose={() => {}}
        trainerOptions={options}
      />
    );
    fireEvent.click(screen.getByTestId("btn-trainer-start"));
    expect(screen.getByTestId("trainer-target")).toHaveTextContent("Find a1");
    expect(screen.getByTestId("trainer-square-e4")).toBeEnabled();
    expect(screen.getByTestId("trainer-side-b")).toBeDisabled();

    fireEvent.click(screen.getByTestId("trainer-square-a1"));
    expect(screen.getByTestId("trainer-score")).toHaveTextContent("1 correct");
    expect(screen.getByTestId("trainer-target")).toHaveTextContent("Find b1");
    expect(screen.getByTestId("trainer-square-a1")).toHaveClass(
      "coordinate-trainer__square--hit"
    );

    fireEvent.click(screen.getByTestId("trainer-square-h8"));
    expect(screen.getByTestId("trainer-misses")).toHaveTextContent("1 missed");
    expect(screen.getByTestId("trainer-square-h8")).toHaveClass(
      "coordinate-trainer__square--miss"
    );
  });

  it("TC-P13S04-13: flips the board for Black and shows coordinates on request", () => {
    render(
      <CoordinateTrainerModal
        isOpen
        onClose={() => {}}
        trainerOptions={options}
      />
    );
    const board = screen.getByTestId("trainer-board");
    const first = (): string | null =>
      board.querySelector("button")?.getAttribute("aria-label") ?? null;
    expect(first()).toBe("a8");
    expect(board).not.toHaveTextContent("e");

    fireEvent.click(screen.getByTestId("trainer-side-b"));
    expect(board).toHaveAttribute("data-orientation", "b");
    expect(screen.getByTestId("trainer-side-b")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(first()).toBe("h1");

    fireEvent.click(screen.getByTestId("trainer-show-coordinates"));
    expect(board).toHaveTextContent("hgfedcba");
    expect(board).toHaveTextContent("12345678");
  });

  it("TC-P13S04-14: finishes the round with a result and offers another", () => {
    render(
      <CoordinateTrainerModal
        isOpen
        onClose={() => {}}
        trainerOptions={options}
      />
    );
    fireEvent.click(screen.getByTestId("btn-trainer-start"));
    fireEvent.click(screen.getByTestId("trainer-square-a1"));
    fireEvent.click(screen.getByTestId("trainer-square-a1"));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByTestId("coordinate-trainer-modal")).toHaveAttribute(
      "data-phase",
      "finished"
    );
    expect(screen.getByTestId("trainer-target")).toHaveTextContent("Time!");
    expect(screen.getByTestId("trainer-result")).toHaveTextContent(
      "1 correct, 1 missed (50% right). Best so far: 1."
    );
    expect(screen.getByTestId("trainer-square-b1")).toBeDisabled();
    expect(screen.getByTestId("btn-trainer-start")).toHaveTextContent(
      "Play again"
    );
  });

  it("TC-P13S04-15: Stop, Escape and the close button behave", () => {
    const onClose = vi.fn();
    render(
      <CoordinateTrainerModal
        isOpen
        onClose={onClose}
        trainerOptions={options}
      />
    );
    fireEvent.click(screen.getByTestId("btn-trainer-start"));
    fireEvent.click(screen.getByTestId("btn-trainer-stop"));
    expect(screen.getByTestId("coordinate-trainer-modal")).toHaveAttribute(
      "data-phase",
      "ready"
    );
    expect(screen.queryByTestId("trainer-result")).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("btn-close-trainer"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
