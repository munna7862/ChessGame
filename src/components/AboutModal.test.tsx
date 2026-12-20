import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AboutModal } from "./AboutModal";

describe("AboutModal (P12-S01)", () => {
  it("does not render when closed", () => {
    render(<AboutModal isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByTestId("about-modal")).not.toBeInTheDocument();
  });

  it("renders metrics, architecture badges, and version when open", () => {
    render(<AboutModal isOpen={true} onClose={vi.fn()} version="v1.0.0" />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByTestId("app-title")).toHaveTextContent("ChessForge");
    expect(screen.getByTestId("about-modal-version")).toHaveTextContent(
      "v1.0.0"
    );
    expect(screen.getByTestId("hero-subtitle")).toHaveTextContent("Tauri v2");
    expect(screen.getByTestId("metric-memory")).toHaveTextContent("< 150 MB");
    expect(screen.getByTestId("metric-fps")).toHaveTextContent("60 FPS");
    expect(screen.getByTestId("metric-local")).toHaveTextContent("100% Local");
    expect(screen.getByTestId("feature-tauri")).toBeInTheDocument();
    expect(screen.getByTestId("feature-react")).toBeInTheDocument();
    expect(screen.getByTestId("feature-domain")).toBeInTheDocument();
    expect(screen.getByTestId("feature-stockfish")).toBeInTheDocument();
  });

  it("closes via close button, Done button, overlay click, and Escape key", () => {
    const onClose = vi.fn();
    render(<AboutModal isOpen={true} onClose={onClose} />);

    fireEvent.click(screen.getByTestId("btn-close-about"));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("btn-done-about"));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByTestId("about-modal-overlay"));
    expect(onClose).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(4);
  });

  it("traps keyboard focus within dialog buttons on Tab and Shift+Tab", async () => {
    render(<AboutModal isOpen={true} onClose={vi.fn()} />);

    const closeBtn = screen.getByTestId("btn-close-about");
    const doneBtn = screen.getByTestId("btn-done-about");

    await Promise.resolve();
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first focusable wraps to last
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(doneBtn);

    // Tab from last focusable wraps to first
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("TC-P13S34-15: credits the Lichess puzzle database and its CC0 licence", () => {
    render(<AboutModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId("about-puzzle-credit")).toHaveTextContent(
      "Puzzles come from the Lichess puzzle database (database.lichess.org), released under CC0."
    );
  });
});
