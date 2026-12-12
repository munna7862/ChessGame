import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { MoveCommentModal } from "../MoveCommentModal";
import {
  pgnCommentDrawings,
  pgnCommentText,
  replacePgnCommentText,
  splitPgnComment,
} from "../../../domain/chess/pgnCommentCommands";

/**
 * Phase 13 · Sprint 20: PGN comment commands and drawings
 * Reference: docs/testing/test_cases_catalog_P13_S20.md
 */

const LICHESS = `[Event "Rated blitz game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { [%clk 0:05:00] } 1... e5 { [%eval 0.3] [%clk 0:05:00] } 2. Nf3 { Develops. [%cal Gg1f3,Rd7d5] [%csl Ye5] } (2. f4 { [%cal Bf4e5] } 2... exf4) 2... Nc6 *`;

function importInApp() {
  render(<App />);
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: LICHESS },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

function exportedPgn(): string {
  fireEvent.click(screen.getByTestId("btn-export-pgn"));
  return (screen.getByTestId("pgn-export-textarea") as HTMLTextAreaElement)
    .value;
}

describe("PGN comment commands and drawings (P13-S20)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S20-01: a comment splits into its words, its commands and the drawings they hold", () => {
    const split = splitPgnComment(
      "Develops. [%clk 0:04:58] [%cal Gg1f3,Rd7d5,Ye2e4,Bb1c3] [%csl Ye5, Gd4]"
    );
    expect(split.text).toBe("Develops.");
    expect(split.commands).toBe(
      "[%clk 0:04:58] [%cal Gg1f3,Rd7d5,Ye2e4,Bb1c3] [%csl Ye5, Gd4]"
    );
    expect(split.drawings.arrows).toEqual([
      { from: "g1", to: "f3", color: "green" },
      { from: "d7", to: "d5", color: "red" },
      { from: "e2", to: "e4", color: "amber" },
      { from: "b1", to: "c3", color: "cyan" },
    ]);
    expect(split.drawings.highlights).toEqual([
      { square: "e5", color: "amber" },
      { square: "d4", color: "green" },
    ]);
    expect(pgnCommentText("[%clk 0:05:00]")).toBeUndefined();
    expect(pgnCommentText("Plain words")).toBe("Plain words");
    expect(pgnCommentText(undefined)).toBeUndefined();
  });

  it("TC-P13S20-02: bad drawing items are ignored and a repeated one keeps its last colour", () => {
    const drawings = pgnCommentDrawings(
      "[%cal Xe2e4,Ge2e2,Gz9a1,Ge2e4,Re2e4] [%csl Gd9,Gd4,Rd4] [%cal]"
    );
    expect(drawings.arrows).toEqual([{ from: "e2", to: "e4", color: "red" }]);
    expect(drawings.highlights).toEqual([{ square: "d4", color: "red" }]);
    expect(pgnCommentDrawings(undefined)).toEqual({
      arrows: [],
      highlights: [],
    });
  });

  it("TC-P13S20-03: replacing a comment's words keeps its commands", () => {
    expect(replacePgnCommentText("Old [%cal Ge2e4]", "New words")).toBe(
      "New words [%cal Ge2e4]"
    );
    expect(replacePgnCommentText("Old [%clk 0:05:00]", "")).toBe(
      "[%clk 0:05:00]"
    );
    expect(replacePgnCommentText(undefined, "  Hello ")).toBe("Hello");
    expect(replacePgnCommentText("Old", "")).toBeUndefined();
    expect(replacePgnCommentText(undefined, undefined)).toBeUndefined();
  });

  it("TC-P13S20-04: property: rewriting a comment's own words never changes its commands or drawings", () => {
    const word = fc.stringMatching(/^[A-Za-z!?.]{1,8}$/);
    const square = fc
      .tuple(
        fc.constantFrom("a", "b", "c", "d", "e", "f", "g", "h"),
        fc.constantFrom("1", "2", "3", "4", "5", "6", "7", "8")
      )
      .map(([f, r]) => `${f}${r}`);
    const color = fc.constantFrom("G", "R", "Y", "B");
    const command = fc.oneof(
      fc
        .array(fc.tuple(color, square, square), { minLength: 1, maxLength: 3 })
        .map(
          (items) =>
            `[%cal ${items.map(([c, a, b]) => `${c}${a}${b}`).join(",")}]`
        ),
      fc
        .array(fc.tuple(color, square), { minLength: 1, maxLength: 3 })
        .map(
          (items) => `[%csl ${items.map(([c, s]) => `${c}${s}`).join(",")}]`
        ),
      fc.constant("[%clk 0:03:00]"),
      fc.constant("[%eval -1.25]")
    );
    const part = fc.oneof(word, command);
    fc.assert(
      fc.property(
        fc.array(part, { maxLength: 8 }),
        fc.array(word, { maxLength: 4 }),
        (parts, newWords) => {
          const comment = parts.join(" ");
          const before = splitPgnComment(comment);
          const rewritten = replacePgnCommentText(comment, newWords.join(" "));
          const after = splitPgnComment(rewritten);
          expect(after.commands).toBe(before.commands);
          expect(after.drawings).toEqual(before.drawings);
          expect(after.text).toBe(
            newWords.length > 0 ? newWords.join(" ") : undefined
          );
        }
      ),
      { numRuns: 200 }
    );
  });

  it("TC-P13S20-05: the move list hides the commands and the board shows the shown move's drawings", () => {
    importInApp();
    expect(screen.queryByTestId("move-comment-0")).toBeNull();
    expect(screen.queryByTestId("move-comment-1")).toBeNull();
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent(
      /^Develops\.$/
    );
    // The live position (after 2... Nc6) has no drawings.
    expect(screen.queryByTestId("board-annotation-overlay")).toBeNull();

    fireEvent.click(screen.getByTestId("move-cell-2"));
    expect(screen.getByTestId("annotation-arrow-g1-f3")).toHaveAttribute(
      "data-color",
      "green"
    );
    expect(screen.getByTestId("annotation-arrow-d7-d5")).toHaveAttribute(
      "data-color",
      "red"
    );
    expect(screen.getByTestId("annotation-highlight-e5")).toHaveAttribute(
      "data-color",
      "amber"
    );

    // A side-line move shows its own drawings.
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.0"));
    expect(screen.getByTestId("annotation-arrow-f4-e5")).toHaveAttribute(
      "data-color",
      "cyan"
    );
    expect(screen.queryByTestId("annotation-arrow-g1-f3")).toBeNull();
    expect(screen.queryByTestId("sideline-comment-p2v0.0")).toBeNull();

    // The commands are kept on export.
    expect(exportedPgn()).toContain(
      "2. Nf3 {Develops. [%cal Gg1f3,Rd7d5] [%csl Ye5]} (2. f4 {[%cal Bf4e5]} 2... exf4)"
    );
  });

  it("TC-P13S20-06: editing a comment shows its words only and keeps its commands", () => {
    importInApp();
    fireEvent.click(screen.getByTestId("move-cell-2"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-comment-input")).toHaveValue("Develops.");
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "Best move" },
    });
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent(
      /^Best move$/
    );
    expect(screen.getByTestId("annotation-arrow-g1-f3")).toBeInTheDocument();

    // A comment holding only a clock time starts empty and keeps the time.
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-comment-input")).toHaveValue("");
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "King's pawn" },
    });
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    const pgn = exportedPgn();
    expect(pgn).toContain("1. e4 {King's pawn [%clk 0:05:00]}");
    expect(pgn).toContain("{Best move [%cal Gg1f3,Rd7d5] [%csl Ye5]}");
  });

  function importPgn(pgn: string) {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: pgn },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
  }

  it("TC-P13S20-07: the comment limit counts only the words the player sees, not the imported commands", () => {
    importPgn("1. e4 {old [%clk 0:05:00]} e5 *");
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    const words = "x".repeat(2000);
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: words },
    });
    expect(screen.getByTestId("btn-save-comment")).toBeEnabled();
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.queryByTestId("move-comment-modal")).not.toBeInTheDocument();
    expect(screen.getByTestId("move-comment-0")).toHaveTextContent(words);
    expect(exportedPgn()).toContain(`1. e4 {${words} [%clk 0:05:00]}`);
  });

  it("TC-P13S20-08: a mark-only edit keeps a long command-only comment", () => {
    const arrows = Array.from(
      { length: 450 },
      (_, i) => `G${"abcdefgh"[i % 8]}${(i % 7) + 1}${"abcdefgh"[(i + 3) % 8]}8`
    ).join(",");
    const commands = `[%cal ${arrows}] [%clk 0:05:00]`;
    expect(commands.length).toBeGreaterThan(2000);
    importPgn(`1. e4 {${commands}} e5 *`);
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-comment-input")).toHaveValue("");
    fireEvent.click(screen.getByTestId("move-mark-option-1"));
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.queryByTestId("move-comment-modal")).not.toBeInTheDocument();
    expect(exportedPgn()).toContain(`1. e4 $1 {${commands}}`);
  });

  it("TC-P13S20-09: a refused save shows why and keeps the dialog open with the draft", () => {
    const saves: string[] = [];
    render(
      <MoveCommentModal
        moveLabel="1. e4"
        initialComment="draft words"
        initialMark={null}
        saveError="A comment can be at most 2000 characters."
        onSave={(comment) => saves.push(comment)}
        onCancel={() => undefined}
      />
    );
    expect(screen.getByTestId("move-comment-error")).toHaveTextContent(
      "A comment can be at most 2000 characters."
    );
    expect(screen.getByTestId("move-comment-input")).toHaveValue("draft words");
    expect(screen.getByTestId("btn-save-comment")).toBeEnabled();
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(saves).toEqual(["draft words"]);
  });
});
