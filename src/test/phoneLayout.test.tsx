import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { App } from "../App";
import { PHONE_LAYOUT_QUERY } from "../hooks/usePhoneLayout";

/**
 * Phase 14 · Sprint 02: the phone layout in the app. Sizes are measured in
 * tests/e2e/phone-layout.spec.ts; jsdom has no layout.
 * Reference: docs/testing/test_cases_catalog_P14_S02.md (TC-P14S02-01 to -06)
 */

let isPhoneSized = true;
const listeners = new Set<() => void>();

function setPhoneSized(value: boolean) {
  isPhoneSized = value;
  act(() => listeners.forEach((l) => l()));
}

beforeEach(() => {
  isPhoneSized = true;
  listeners.clear();
  localStorage.clear();
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    get matches() {
      return query === PHONE_LAYOUT_QUERY && isPhoneSized;
    },
    addEventListener: (_: string, l: () => void) => {
      if (query === PHONE_LAYOUT_QUERY) listeners.add(l);
    },
    removeEventListener: (_: string, l: () => void) => {
      listeners.delete(l);
    },
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const click = (testId: string) => fireEvent.click(screen.getByTestId(testId));

function playMove(from: string, to: string) {
  click(`board-square-${from}`);
  click(`board-square-${to}`);
}

describe("Phone layout (P14-S02)", () => {
  it("TC-P14S02-01: replaces the header and the dock, and follows the window", () => {
    render(<App />);
    expect(screen.queryByTestId("app-header")).not.toBeInTheDocument();
    expect(screen.queryByTestId("game-action-dock")).not.toBeInTheDocument();
    const bar = within(screen.getByTestId("phone-action-bar"));
    expect(bar.getByTestId("btn-reset-game")).toHaveTextContent("New Game");
    expect(bar.getByTestId("btn-undo-move")).toBeDisabled();
    expect(bar.getByTestId("btn-hint")).toBeInTheDocument();
    // Messages stay clear of the buttons at the bottom.
    expect(screen.getByTestId("toast-container")).toHaveClass(
      "toast-container--top"
    );

    playMove("e2", "e4");
    setPhoneSized(false);
    expect(screen.getByTestId("app-header")).toBeInTheDocument();
    expect(screen.getByTestId("game-action-dock")).toBeInTheDocument();
    expect(screen.queryByTestId("move-strip")).not.toBeInTheDocument();
    expect(screen.getByTestId("toast-container")).not.toHaveClass(
      "toast-container--top"
    );
    // The game is the same one.
    expect(screen.getByTestId("move-cell-0")).toHaveTextContent("e4");
  });

  it("TC-P14S02-02: the strip shows the moves, steps through them and returns", () => {
    render(<App />);
    expect(screen.getByTestId("move-strip")).toHaveTextContent("No moves yet");
    expect(screen.getByTestId("strip-btn-prev")).toBeDisabled();
    playMove("e2", "e4");
    playMove("e7", "e5");
    playMove("g1", "f3");
    expect(screen.getByTestId("strip-move-2")).toHaveAttribute(
      "aria-current",
      "step"
    );
    expect(
      within(screen.getByTestId("move-strip")).getByRole("button", {
        name: "Move 1, Black, e5",
      })
    ).toBe(screen.getByTestId("strip-move-1"));

    click("strip-btn-prev");
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 2 of 3"
    );
    expect(screen.getByTestId("strip-move-1")).toHaveAttribute(
      "aria-current",
      "step"
    );
    click("strip-move-0");
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 1 of 3"
    );
    click("strip-btn-next");
    click("strip-btn-next");
    expect(
      screen.queryByTestId("history-review-banner")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("strip-btn-next")).toBeDisabled();
  });

  it("TC-P14S02-03: More holds everything else, once, and gives the focus back", async () => {
    render(<App />);
    playMove("e2", "e4");
    click("btn-open-phone-menu");
    const menu = within(screen.getByTestId("phone-menu"));
    for (const id of [
      "btn-offer-draw",
      "btn-resign-game",
      "btn-flip-board",
      "btn-restart-game",
      "btn-export-pgn",
      "btn-import-pgn",
      "btn-fen-workflow",
      "btn-toggle-motion",
      "btn-toggle-blindfold",
      "btn-open-puzzles",
      "btn-open-library",
      "btn-open-training",
      "btn-open-endgame-training",
      "btn-open-settings",
      "btn-open-about",
    ]) {
      expect(menu.getByTestId(id), id).toBeInTheDocument();
    }
    // The bottom bar's buttons are not repeated.
    for (const id of ["btn-reset-game", "btn-undo-move", "btn-hint"]) {
      expect(screen.getAllByTestId(id), id).toHaveLength(1);
    }

    fireEvent.click(menu.getByTestId("btn-open-settings"));
    expect(screen.queryByTestId("phone-menu")).not.toBeInTheDocument();
    expect(screen.getByTestId("settings-modal")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("settings-modal")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("btn-open-phone-menu")).toHaveFocus()
    );
  });

  it("TC-P14S02-03: the menu closes with Escape, its button and a tap beside it", () => {
    render(<App />);
    for (const close of [
      () => fireEvent.keyDown(window, { key: "Escape" }),
      () => click("btn-close-phone-menu"),
      () => click("phone-menu-overlay"),
    ]) {
      click("btn-open-phone-menu");
      expect(screen.getByTestId("phone-menu")).toBeInTheDocument();
      close();
      expect(screen.queryByTestId("phone-menu")).not.toBeInTheDocument();
    }
  });

  it("TC-P14S02-03: Flip is in one place, also when there is no Hint", async () => {
    render(<App />);
    click("btn-open-phone-menu");
    click("btn-open-puzzles");
    fireEvent.click(await screen.findByTestId("btn-start-daily-puzzle"));
    expect(screen.getByTestId("btn-phone-flip-board")).toBeInTheDocument();
    click("btn-open-phone-menu");
    expect(screen.queryByTestId("btn-flip-board")).not.toBeInTheDocument();
  });

  it("TC-P14S02-07: the game's shortcuts wait while the menu is open", () => {
    render(<App />);
    playMove("e2", "e4");
    click("board-square-e7");
    click("btn-open-phone-menu");
    fireEvent.keyDown(document.body, { key: "u" });
    fireEvent.keyDown(document.body, { key: "?" });
    expect(screen.getByTestId("strip-move-0")).toBeInTheDocument();
    expect(screen.queryByTestId("shortcuts-modal")).not.toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByTestId("phone-menu")).not.toBeInTheDocument();
    // Escape closed the menu and nothing else.
    expect(screen.getByTestId("board-square-e7")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    fireEvent.keyDown(document.body, { key: "u" });
    expect(screen.queryByTestId("strip-move-0")).not.toBeInTheDocument();
  });

  it("TC-P14S02-07: the menu gives way to the result and does not come back", () => {
    render(<App />);
    playMove("f2", "f3");
    playMove("e7", "e5");
    playMove("g2", "g4");
    click("btn-open-phone-menu");
    playMove("d8", "h4");
    expect(screen.getByTestId("game-result-modal")).toBeInTheDocument();
    expect(screen.queryByTestId("phone-menu")).not.toBeInTheDocument();
    click("btn-close-result");
    expect(screen.queryByTestId("phone-menu")).not.toBeInTheDocument();

    click("btn-open-phone-menu");
    expect(screen.getByTestId("phone-menu")).toBeInTheDocument();
    setPhoneSized(false);
    setPhoneSized(true);
    expect(screen.queryByTestId("phone-menu")).not.toBeInTheDocument();
  });

  it("TC-P14S02-02: a side line leaves the move that it replaces marked", () => {
    render(<App />);
    click("btn-open-phone-menu");
    click("btn-import-pgn");
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: "1. e4 e5 2. Nf3 (2. f4 exf4 3. Nf3) 2... Nc6 *" },
    });
    click("btn-confirm-import-pgn");
    click("sideline-move-p2v0.1");
    expect(window.scrollTo).toHaveBeenCalled();
    const branch = screen.getByTestId("strip-move-2");
    expect(branch).toHaveClass("move-strip__move--branch");
    expect(branch).not.toHaveAttribute("aria-current");
    click("btn-exit-sideline");
    expect(branch).not.toHaveClass("move-strip__move--branch");
  });

  it("TC-P14S02-04: a move chosen in the full list brings the board back", () => {
    render(<App />);
    playMove("e2", "e4");
    playMove("e7", "e5");
    click("strip-btn-all");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("sidebar-section")).toHaveFocus();
    // The list's own steps stay in the list.
    click("history-btn-prev");
    click("history-btn-next");
    expect(window.scrollTo).not.toHaveBeenCalled();
    click("move-cell-0");
    expect(screen.getByTestId("strip-btn-all")).toHaveFocus();
    expect(window.scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ top: 0 })
    );
    vi.mocked(window.scrollTo).mockClear();
    setPhoneSized(false);
    click("move-cell-1");
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("TC-P14S02-05: the status bar is quiet until it has more to say than the turn", () => {
    render(<App />);
    const bar = () => screen.getByTestId("board-status-bar");
    expect(bar()).toHaveClass("board-status-bar--quiet");
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent(
      "White to move"
    );
    playMove("e2", "e4");
    playMove("f7", "f6");
    playMove("d1", "h5");
    // A check must not move the board; the player's panel shows it.
    expect(bar()).toHaveClass("board-status-bar--quiet");
    expect(screen.getByTestId("check-indicator")).toBeInTheDocument();
    expect(screen.getByTestId("player-check-b")).toBeInTheDocument();
    playMove("g7", "g6");
    expect(bar()).toHaveClass("board-status-bar--quiet");
    click("strip-btn-prev");
    expect(bar()).not.toHaveClass("board-status-bar--quiet");
  });

  it("TC-P14S02-06: the Windows app never gets the phone layout", () => {
    vi.stubGlobal("__TAURI_INTERNALS__", {});
    render(<App />);
    expect(screen.getByTestId("app-header")).toBeInTheDocument();
    expect(screen.queryByTestId("move-strip")).not.toBeInTheDocument();
  });

  it("TC-P14S02-06: phone styles cannot reach the Windows app", () => {
    const css = ["App.phone.css", "App.phone-dialogs.css"]
      .map((f) => fs.readFileSync(path.resolve(__dirname, "..", f), "utf-8"))
      .join("\n")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    // Selectors, with what is inside :is(...) and :not(...) taken out, so a
    // comma there does not split them.
    const flat = (text: string): string => {
      const next = text.replace(/\([^()]*\)/g, "");
      return next === text ? text : flat(next);
    };
    const selectors = [...css.matchAll(/([^{};]+)\{/g)]
      .map((m) => (m[1] ?? "").trim())
      .filter((s) => !s.startsWith("@"))
      .flatMap((s) => flat(s).split(","))
      .map((s) => s.trim());
    expect(selectors.length).toBeGreaterThan(30);
    for (const selector of selectors) {
      expect(selector).toMatch(/^\.app-container--phone\b/);
    }
    // The Windows app's smallest window, in src-tauri/tauri.conf.json.
    const [width, height] = [...PHONE_LAYOUT_QUERY.matchAll(/(\d+)px/g)].map(
      (m) => Number(m[1])
    );
    const tauri = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, "../../src-tauri/tauri.conf.json"),
        "utf-8"
      )
    ).app.windows[0];
    expect(tauri.minWidth).toBeGreaterThan(width ?? Infinity);
    expect(tauri.minHeight).toBeGreaterThan(height ?? Infinity);
  });
});
