import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

describe("Header Unified SVG Iconography (TC-P12S02-05)", () => {
  it("renders inline aria-hidden SVG icons for Shortcuts, Settings, and About without Unicode emojis", () => {
    render(
      <Header
        onOpenShortcuts={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenAbout={vi.fn()}
      />
    );

    const header = screen.getByTestId("app-header");
    expect(header).toBeInTheDocument();

    const buttons = [
      screen.getByTestId("btn-open-shortcuts"),
      screen.getByTestId("btn-open-settings"),
      screen.getByTestId("btn-open-about"),
    ];

    for (const btn of buttons) {
      const svg = btn.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute("aria-hidden", "true");
    }

    expect(header.textContent).not.toMatch(/⌨️|⚙️|ℹ️/);
  });
});
