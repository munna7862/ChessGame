import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import App from "../../../App";
import { MoveHistoryPanel } from "../MoveHistoryPanel";
import { createGameSession } from "../GameSessionController";
import { annotationsByPly } from "../pgnAnnotations";

/**
 * Phase 13 · Sprint 10: side lines from imported PGN (BL-1103 part B)
 * Reference: docs/testing/test_cases_catalog_P13_S10.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

function importedSession() {
  const session = createGameSession();
  const res = session.importPgnGame(ANNOTATED);
  if (!res.success) throw new Error(res.error.message);
  const state = session.getState();
  return {
    history: state.moveHistory,
    annotations: annotationsByPly(state.pgnAnnotations!),
  };
}

describe("move list side lines (TC-P13S10-09 to -10)", () => {
  it("TC-P13S10-09: shows comments, NAGs and side lines; a side-line move reports itself", () => {
    const { history, annotations } = importedSession();
    const onSelect = vi.fn();
    render(
      <MoveHistoryPanel
        moveHistory={history}
        annotations={annotations}
        activeSideLine="p2v0.0"
        onSelectSideLineMove={onSelect}
      />
    );

    expect(screen.getByTestId("move-notes-0")).toHaveTextContent(
      "Opening notes"
    );
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent("main");
    expect(screen.getByTestId("side-line-p2v0")).toHaveTextContent(
      "(2. f4exf4(2... d5!)3. Nf3)"
    );
    expect(screen.getByTestId("move-cell-4")).toHaveTextContent("Bb5!");
    expect(screen.getByTestId("move-cell-4")).toHaveAttribute(
      "aria-label",
      "Move 3, White, Bb5 !"
    );
    expect(screen.getByTestId("move-nags-5")).toHaveTextContent("?!");

    expect(screen.getByTestId("sideline-move-p2v0.0")).toHaveAttribute(
      "aria-current",
      "step"
    );
    const nested = screen.getByTestId("sideline-move-p2v0.1v0.0");
    expect(nested).toHaveAttribute("aria-label", "Side line, 2... d5 !");

    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    const [path, node, label] = onSelect.mock.calls[0]!;
    expect(path).toBe("p2v0.1");
    expect(node.san).toBe("exf4");
    expect(label).toBe("2... exf4");
  });

  it("TC-P13S10-10: without annotations the move list has no notes", () => {
    const { history } = importedSession();
    render(<MoveHistoryPanel moveHistory={history} />);
    expect(screen.queryByTestId("move-notes-2")).toBeNull();
    expect(screen.getByTestId("move-cell-4").textContent).toBe("Bb5");
  });
});

describe("side lines in the app (TC-P13S10-11 to -13)", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    localStorage.clear();
  });

  const importAnnotated = () => {
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: ANNOTATED },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
  };

  const pieceOn = (square: string) =>
    screen
      .getByTestId(`board-square-${square}`)
      .querySelector("[data-piece-type]");

  it("TC-P13S10-11: a side-line move shows its position read-only and Back to game returns", () => {
    render(<App />);
    importAnnotated();

    expect(screen.getByTestId("move-comment-2")).toHaveTextContent("main");
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));

    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 2... exf4"
    );
    expect(screen.queryByTestId("history-review-banner")).toBeNull();
    // After 2. f4 exf4 a black pawn stands on f4 and nothing on e5.
    expect(pieceOn("f4")).toHaveAttribute("data-piece-color", "b");
    expect(pieceOn("e5")).toBeNull();
    expect(screen.getByTestId("sideline-move-p2v0.1")).toHaveAttribute(
      "aria-current",
      "step"
    );

    fireEvent.click(screen.getByTestId("btn-exit-sideline"));
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    // Live position: 3. Bb5 a6, the white bishop is on b5.
    expect(pieceOn("b5")).toHaveAttribute("data-piece-type", "b");
    expect(pieceOn("e5")).toHaveAttribute("data-piece-color", "b");
  });

  it("TC-P13S10-12: choosing a main-line move leaves the side line for normal review", () => {
    render(<App />);
    importAnnotated();
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.0"));
    expect(screen.getByTestId("sideline-banner")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("move-cell-1"));
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 2 of 6"
    );
  });

  it("TC-P13S10-13: the exported PGN keeps the side lines", () => {
    render(<App />);
    importAnnotated();
    fireEvent.click(screen.getByTestId("btn-export-pgn"));
    const text = (
      within(screen.getByTestId("pgn-export-modal")).getByTestId(
        "pgn-export-textarea"
      ) as HTMLTextAreaElement
    ).value;
    expect(text).toContain("2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3)");
    expect(text).toContain("3. Bb5 $1 a6 $6");
  });
});
