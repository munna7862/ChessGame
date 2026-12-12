import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { sideLineStep } from "../sideLineEditing";

/**
 * Phase 13 · Sprint 18: stepping through side lines
 * Reference: docs/testing/test_cases_catalog_P13_S18.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 (2. f4 exf4 (2... d5 3. exd5) 3. Nf3) 2... Nc6 3. Bb5 a6 *`;

function importedTree() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session.getState().pgnAnnotations!;
}

function importInApp() {
  render(<App />);
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: ANNOTATED },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

describe("stepping through side lines (P13-S18)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S18-01: forward stays in the line and stops at its end", () => {
    const tree = importedTree();
    expect(sideLineStep(tree, "p2v0.0", 1)).toMatchObject({
      kind: "side",
      path: "p2v0.1",
      node: { san: "exf4" },
    });
    expect(sideLineStep(tree, "p2v0.1v0.0", 1)).toMatchObject({
      path: "p2v0.1v0.1",
      node: { san: "exd5" },
    });
    expect(sideLineStep(tree, "p2v0.2", 1)).toBeNull();
    expect(sideLineStep(tree, "p2v0.1v0.1", 1)).toBeNull();
  });

  it("TC-P13S18-02: back goes up the line, then to the move before the one it replaces", () => {
    const tree = importedTree();
    expect(sideLineStep(tree, "p2v0.1", -1)).toMatchObject({
      path: "p2v0.0",
    });
    expect(sideLineStep(tree, "p2v0.0", -1)).toEqual({ kind: "main", ply: 1 });
    expect(sideLineStep(tree, "p2v0.1v0.0", -1)).toMatchObject({
      kind: "side",
      path: "p2v0.0",
      node: { san: "f4" },
    });
    expect(sideLineStep(tree, "p2v0.5", -1)).toBeNull();
    expect(sideLineStep(tree, "nope", 1)).toBeNull();
  });

  it("TC-P13S18-03: the Previous and Next buttons step through the shown side line", () => {
    importInApp();
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.0"));
    fireEvent.click(screen.getByTestId("history-btn-next"));
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 2... exf4"
    );
    fireEvent.click(screen.getByTestId("history-btn-next"));
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 3. Nf3"
    );
    expect(screen.getByTestId("history-btn-next")).toBeDisabled();

    fireEvent.click(screen.getByTestId("history-btn-prev"));
    fireEvent.click(screen.getByTestId("history-btn-prev"));
    fireEvent.click(screen.getByTestId("history-btn-prev"));
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 2 of 6"
    );
  });

  it("TC-P13S18-04: the arrow keys step through a nested side line, and End goes live", () => {
    importInApp();
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1v0.0"));
    const panel = screen
      .getByTestId("history-btn-next")
      .closest("[class*='move-history-panel']")!;
    fireEvent.keyDown(panel, { key: "ArrowRight" });
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 3. exd5"
    );
    fireEvent.keyDown(panel, { key: "ArrowLeft" });
    fireEvent.keyDown(panel, { key: "ArrowLeft" });
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 2. f4"
    );
    fireEvent.keyDown(panel, { key: "End" });
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.queryByTestId("history-review-banner")).toBeNull();
  });
});
