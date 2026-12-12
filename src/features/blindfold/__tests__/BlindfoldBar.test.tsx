import { describe, it, expect, vi } from "vitest";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";

/** jsdom has no PointerEvent, so set the button on the generic event. */
function pointerDown(element: HTMLElement, button: number): void {
  const event = createEvent.pointerDown(element);
  Object.defineProperty(event, "button", { value: button });
  fireEvent(element, event);
}
import { BlindfoldBar } from "../BlindfoldBar";

describe("BlindfoldBar (P13-S05)", () => {
  it("TC-P13S05-04: says the pieces are hidden, or that the player is peeking", () => {
    const { rerender } = render(
      <BlindfoldBar
        peeking={false}
        onPeekChange={() => {}}
        onTurnOff={() => {}}
      />
    );
    expect(
      screen.getByRole("region", { name: "Blindfold mode" })
    ).toBeVisible();
    expect(screen.getByTestId("blindfold-status")).toHaveTextContent(
      "Blindfold: pieces hidden"
    );
    expect(screen.getByTestId("btn-blindfold-peek")).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    rerender(
      <BlindfoldBar peeking onPeekChange={() => {}} onTurnOff={() => {}} />
    );
    expect(screen.getByTestId("blindfold-status")).toHaveTextContent("Peeking");
    expect(screen.getByTestId("btn-blindfold-peek")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("TC-P13S05-05: holding the pointer peeks; release, leave and cancel stop", () => {
    const onPeekChange = vi.fn();
    render(
      <BlindfoldBar
        peeking={false}
        onPeekChange={onPeekChange}
        onTurnOff={() => {}}
      />
    );
    const peek = screen.getByTestId("btn-blindfold-peek");

    pointerDown(peek, 2);
    expect(onPeekChange).not.toHaveBeenCalled();

    pointerDown(peek, 0);
    expect(onPeekChange).toHaveBeenLastCalledWith(true);
    fireEvent.pointerUp(peek);
    expect(onPeekChange).toHaveBeenLastCalledWith(false);

    pointerDown(peek, 0);
    fireEvent.pointerLeave(peek);
    expect(onPeekChange).toHaveBeenLastCalledWith(false);

    pointerDown(peek, 0);
    fireEvent.pointerCancel(peek);
    expect(onPeekChange).toHaveBeenLastCalledWith(false);
  });

  it("TC-P13S05-06: Space or Enter held on the button peeks, ignoring key repeat", () => {
    const onPeekChange = vi.fn();
    render(
      <BlindfoldBar
        peeking={false}
        onPeekChange={onPeekChange}
        onTurnOff={() => {}}
      />
    );
    const peek = screen.getByTestId("btn-blindfold-peek");

    fireEvent.keyDown(peek, { key: " " });
    expect(onPeekChange).toHaveBeenLastCalledWith(true);
    fireEvent.keyDown(peek, { key: " ", repeat: true });
    expect(onPeekChange).toHaveBeenCalledTimes(1);
    fireEvent.keyUp(peek, { key: " " });
    expect(onPeekChange).toHaveBeenLastCalledWith(false);

    fireEvent.keyDown(peek, { key: "Enter" });
    expect(onPeekChange).toHaveBeenLastCalledWith(true);
    fireEvent.blur(peek);
    expect(onPeekChange).toHaveBeenLastCalledWith(false);

    fireEvent.keyDown(peek, { key: "a" });
    expect(onPeekChange).toHaveBeenCalledTimes(4);
  });

  it("TC-P13S05-07: Show pieces turns the mode off", () => {
    const onTurnOff = vi.fn();
    render(
      <BlindfoldBar
        peeking={false}
        onPeekChange={() => {}}
        onTurnOff={onTurnOff}
      />
    );
    fireEvent.click(screen.getByTestId("btn-blindfold-off"));
    expect(onTurnOff).toHaveBeenCalledTimes(1);
  });
});
