import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ToastProvider } from "../Toast";
import {
  DEFAULT_TOAST_DURATION_MS,
  MAX_VISIBLE_TOASTS,
  useToast,
} from "../toastContext";

const Trigger: React.FC<{ message: string; durationMs?: number }> = ({
  message,
  durationMs,
}) => {
  const { showToast } = useToast();
  return (
    <button type="button" onClick={() => showToast(message, { durationMs })}>
      trigger
    </button>
  );
};

describe("Phase 12 · Sprint 04: Toast notifications (TC-P12S04-11 to TC-P12S04-15)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("TC-P12S04-11: renders a polite live region that is mounted before any toast", () => {
    render(
      <ToastProvider>
        <Trigger message="FEN copied to clipboard" />
      </ToastProvider>
    );
    const region = screen.getByTestId("toast-container");
    expect(region).toHaveAttribute("role", "status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toBeEmptyDOMElement();
  });

  it("TC-P12S04-12: shows the message and auto-dismisses after the default duration", () => {
    render(
      <ToastProvider>
        <Trigger message="FEN copied to clipboard" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByText("trigger"));
    expect(screen.getByTestId("toast")).toHaveTextContent(
      "FEN copied to clipboard"
    );

    act(() => {
      vi.advanceTimersByTime(DEFAULT_TOAST_DURATION_MS - 1);
    });
    expect(screen.getByTestId("toast")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByTestId("toast")).not.toBeInTheDocument();
  });

  it("TC-P12S04-13: manual close button dismisses immediately", () => {
    render(
      <ToastProvider>
        <Trigger message="PGN exported" />
      </ToastProvider>
    );
    fireEvent.click(screen.getByText("trigger"));
    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss notification" })
    );
    expect(screen.queryByTestId("toast")).not.toBeInTheDocument();
  });

  it("TC-P12S04-14: honours a custom duration and caps the visible stack", () => {
    render(
      <ToastProvider>
        <Trigger message="Board flipped" durationMs={500} />
      </ToastProvider>
    );
    for (let i = 0; i < MAX_VISIBLE_TOASTS + 2; i++) {
      fireEvent.click(screen.getByText("trigger"));
    }
    expect(screen.getAllByTestId("toast")).toHaveLength(MAX_VISIBLE_TOASTS);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.queryAllByTestId("toast")).toHaveLength(0);
  });

  it("TC-P12S04-15: reduced motion flag disables entry animation; useToast is a no-op outside a provider", () => {
    const { unmount } = render(
      <ToastProvider reducedMotion>
        <Trigger message="Position loaded" />
      </ToastProvider>
    );
    expect(screen.getByTestId("toast-container")).toHaveClass(
      "toast-container--reduced-motion"
    );
    unmount();

    render(<Trigger message="ignored" />);
    expect(() => fireEvent.click(screen.getByText("trigger"))).not.toThrow();
    expect(screen.queryByTestId("toast")).not.toBeInTheDocument();
  });
});
