import React, { act, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useFocusTrap } from "./useFocusTrap";

const Dialog: React.FC<{ onEscape: () => void }> = ({ onEscape }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: firstRef,
    onEscape,
  });
  return (
    <div ref={containerRef}>
      <button ref={firstRef}>Close</button>
      <button>Read the licence</button>
    </div>
  );
};

/** Reference: docs/testing/test_cases_catalog_P14_S06.md (TC-P14S06-09) */
describe("useFocusTrap (TC-P14S06-09)", () => {
  afterEach(cleanup);

  it("leaves the focus where it is when only the callback is new", async () => {
    const { rerender } = render(<Dialog onEscape={vi.fn()} />);
    await act(async () => {});
    expect(screen.getByText("Close")).toHaveFocus();

    screen.getByText("Read the licence").focus();
    const onEscape = vi.fn();
    // As a running clock does, ten times a second.
    rerender(<Dialog onEscape={vi.fn()} />);
    rerender(<Dialog onEscape={onEscape} />);
    await act(async () => {});
    expect(screen.getByText("Read the licence")).toHaveFocus();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });
});
