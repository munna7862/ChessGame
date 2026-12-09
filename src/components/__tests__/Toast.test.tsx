import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ToastProvider } from "../Toast";
import { useToast } from "../toastContext";

const ToastHarness: React.FC = () => {
  const { showToast, clearToasts } = useToast();
  return (
    <div>
      <button
        type="button"
        data-testid="trigger-success"
        onClick={() =>
          showToast("FEN copied to clipboard.", { variant: "success" })
        }
      >
        Trigger Success
      </button>
      <button
        type="button"
        data-testid="trigger-info"
        onClick={() =>
          showToast("Board flipped to Black perspective.", { variant: "info" })
        }
      >
        Trigger Info
      </button>
      <button
        type="button"
        data-testid="trigger-clear"
        onClick={() => clearToasts()}
      >
        Clear
      </button>
    </div>
  );
};

describe("Toast Notification System (TC-P12S04-06)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders accessible status region and auto-dismisses deterministically via fake timers", () => {
    render(
      <ToastProvider defaultDurationMs={3000}>
        <ToastHarness />
      </ToastProvider>
    );

    const container = screen.getByTestId("toast-container");
    expect(container).toHaveAttribute("aria-live", "polite");

    fireEvent.click(screen.getByTestId("trigger-success"));

    const toast = screen.getByTestId("toast-item-success");
    expect(toast).toHaveAttribute("role", "status");
    expect(toast).toHaveTextContent("FEN copied to clipboard.");

    act(() => {
      vi.advanceTimersByTime(2900);
    });
    expect(screen.getByTestId("toast-item-success")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByTestId("toast-item-success")).not.toBeInTheDocument();
  });

  it("supports manual dismiss button, maxToasts cap, and reduced-motion class", () => {
    render(
      <ToastProvider defaultDurationMs={3000} maxToasts={2} reducedMotion>
        <ToastHarness />
      </ToastProvider>
    );

    expect(screen.getByTestId("toast-container")).toHaveClass(
      "toast-container--reduced-motion"
    );

    fireEvent.click(screen.getByTestId("trigger-success"));
    fireEvent.click(screen.getByTestId("trigger-info"));
    fireEvent.click(screen.getByTestId("trigger-info"));

    // Capped at maxToasts = 2
    expect(screen.getAllByRole("status")).toHaveLength(2);

    const closeButtons = screen.getAllByTestId("btn-dismiss-toast");
    fireEvent.click(closeButtons[0]!);
    expect(screen.getAllByRole("status")).toHaveLength(1);

    fireEvent.click(screen.getByTestId("trigger-clear"));
    expect(screen.queryAllByRole("status")).toHaveLength(0);
  });

  it("throws descriptive error when useToast is called outside ToastProvider", () => {
    const BadConsumer = () => {
      useToast();
      return null;
    };

    expect(() => render(<BadConsumer />)).toThrow(
      "useToast must be used within a ToastProvider"
    );
  });
});
