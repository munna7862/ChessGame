import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import { PgnExportModal } from "../PgnExportModal";
import { createGameSession } from "../GameSessionController";
import { plainPgnLine } from "../pgnAnnotations";
import {
  pgnCommentEval,
  pgnCommentText,
  type PgnEval,
} from "../../../domain/chess/pgnCommentCommands";
import { parsePgnGameTree, type PgnLine } from "../../../domain/chess/pgnTree";
import type { PgnExportOptions } from "../types";

/**
 * Phase 13 · Sprint 27: export a PGN without comment commands
 * Reference: docs/testing/test_cases_catalog_P13_S27.md
 */

const PLAYERS = {
  w: { id: "p1", name: "Ana", color: "w" as const, type: "human" as const },
  b: { id: "p2", name: "Ben", color: "b" as const, type: "human" as const },
};

const ANNOTATED = `[Event "Casual game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { Good start [%clk 0:05:00] [%eval 0.3] } $1 ( 1. d4 { [%cal Ge2e4] } 1... d5 { Solid [%csl Rd5] } ) 1... e5 { [%clk 0:04:58] } 2. Nf3 { [%eval 0.2] Develops } *`;

function importedSession() {
  const session = createGameSession();
  const result = session.importPgnGame(ANNOTATED);
  if (!result.success) throw new Error("import failed");
  return session;
}

describe("export a PGN without comment commands (P13-S27)", () => {
  it("TC-P13S27-01: every command leaves the comments, side lines included; words and marks stay", () => {
    const line: PgnLine = [
      {
        san: "e4",
        nags: [1],
        commentBefore: "Opening [%clk 0:10:00]",
        comment: "Good [%eval 0.3] start",
        variations: [
          [
            {
              san: "d4",
              nags: [],
              comment: "[%cal Ge2e4,Rd2d4]",
              variations: [],
            },
            {
              san: "d5",
              nags: [5],
              comment: "Solid [%csl Rd5] [%custom 1]",
              variations: [],
            },
          ],
        ],
      },
      { san: "e5", nags: [], comment: "[%clk 0:04:58]", variations: [] },
    ];
    expect(plainPgnLine(line)).toEqual([
      {
        san: "e4",
        nags: [1],
        commentBefore: "Opening",
        comment: "Good start",
        variations: [
          [
            { san: "d4", nags: [], comment: undefined, variations: [] },
            { san: "d5", nags: [5], comment: "Solid", variations: [] },
          ],
        ],
      },
      { san: "e5", nags: [], comment: undefined, variations: [] },
    ]);
  });

  it("TC-P13S27-02: the session leaves out commands only when asked, and the moves and side lines stay", () => {
    const session = importedSession();
    const full = session.exportPgn();
    expect(full).toContain("[%clk 0:05:00]");
    expect(session.exportPgn(undefined, {})).toBe(full);

    const plain = session.exportPgn(undefined, { plainComments: true });
    expect(plain).not.toContain("[%");
    expect(plain).toContain(
      "1. e4 $1 {Good start} (1. d4 d5 {Solid}) 1... e5 2. Nf3 {Develops} *"
    );
    expect(plain).toContain('[White "Ana"]');
    // A game with no commands exports exactly as before.
    const bare = createGameSession();
    bare.makeMove({ from: "e2", to: "e4" });
    expect(bare.exportPgn(undefined, { plainComments: true })).toBe(
      bare.exportPgn()
    );
  });

  it("TC-P13S27-03: with engine evaluations ticked too, the old commands go and the new evaluations are written", () => {
    const session = importedSession();
    const evaluations: PgnEval[] = [
      { kind: "cp", centipawns: 25 },
      { kind: "cp", centipawns: 20 },
      { kind: "cp", centipawns: 15 },
    ];
    const pgn = session.exportPgn(undefined, {
      plainComments: true,
      evaluations,
    });
    expect(pgn).not.toContain("[%clk");
    expect(pgn).not.toContain("[%cal");
    expect(pgn).not.toContain("[%eval 0.3]");
    const parsed = parsePgnGameTree(pgn);
    if (!parsed.success) throw new Error("unparsable export");
    expect(parsed.data.moves.map((n) => pgnCommentEval(n.comment))).toEqual(
      evaluations
    );
    expect(parsed.data.moves.map((n) => pgnCommentText(n.comment))).toEqual([
      "Good start",
      undefined,
      "Develops",
    ]);
  });

  it("TC-P13S27-04: property: the plain export imports back with the same moves and words, and no commands", () => {
    const word = fc.constantFrom("good", "sharp", "idea", "plan");
    const command = fc.constantFrom(
      "[%clk 0:03:00]",
      "[%eval -0.5]",
      "[%cal Ge2e4]",
      "[%csl Rd4]"
    );
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(fc.option(word, { nil: undefined }), fc.array(command)),
          { minLength: 4, maxLength: 4 }
        ),
        (comments) => {
          const sans = ["e4", "e5", "Nf3", "Nc6"];
          const moves = sans
            .map((san, i) => {
              const [w, cmds] = comments[i]!;
              const body = [w, ...cmds].filter(Boolean).join(" ");
              const num = i % 2 === 0 ? `${i / 2 + 1}. ` : "";
              return body ? `${num}${san} {${body}}` : `${num}${san}`;
            })
            .join(" ");
          const session = createGameSession();
          const imported = session.importPgnGame(`[Result "*"]\n\n${moves} *`);
          expect(imported.success).toBe(true);
          const plain = session.exportPgn(undefined, { plainComments: true });
          expect(plain).not.toContain("[%");
          const parsed = parsePgnGameTree(plain);
          if (!parsed.success) throw new Error("unparsable export");
          expect(parsed.data.moves.map((n) => n.san)).toEqual(sans);
          expect(parsed.data.moves.map((n) => n.comment)).toEqual(
            comments.map(([w]) => w)
          );
        }
      ),
      { numRuns: 60 }
    );
  });

  it("TC-P13S27-05: the export dialog offers the option only when comments hold commands, off by default", () => {
    const calls: (PgnExportOptions | undefined)[] = [];
    const exportWithCommands = (
      _tags?: unknown,
      options?: PgnExportOptions
    ): string => {
      calls.push(options);
      return options?.plainComments
        ? "1. e4 {Good} *"
        : "1. e4 {Good [%clk 0:05:00]} *";
    };
    const { unmount } = render(
      <PgnExportModal
        isOpen
        onClose={() => {}}
        onExportPgn={exportWithCommands}
        players={PLAYERS}
        moveCount={1}
        isGameOver={false}
      />
    );
    const box = screen.getByTestId("checkbox-export-plain-comments");
    expect(box).not.toBeChecked();
    const output = screen.getByTestId("pgn-export-textarea");
    expect(output).toHaveValue("1. e4 {Good [%clk 0:05:00]} *");
    fireEvent.click(box);
    expect(output).toHaveValue("1. e4 {Good} *");
    expect(calls.at(-1)).toEqual({ plainComments: true });
    unmount();

    render(
      <PgnExportModal
        isOpen
        onClose={() => {}}
        onExportPgn={() => "1. e4 {Good} *"}
        players={PLAYERS}
        moveCount={1}
        isGameOver={false}
      />
    );
    expect(
      screen.queryByTestId("checkbox-export-plain-comments")
    ).not.toBeInTheDocument();
  });

  it("TC-P13S27-06: closing the dialog sets the export options back off for the next game", () => {
    const evaluations: PgnEval[] = [{ kind: "cp", centipawns: 20 }];
    const exportGame =
      (move: string) =>
      (_tags?: unknown, options?: PgnExportOptions): string => {
        const words = options?.plainComments
          ? "{Note}"
          : "{Note [%clk 0:05:00]}";
        const evalText = options?.evaluations ? " [%eval 0.20]" : "";
        return `1. ${move} ${words}${evalText} *`;
      };
    const props = {
      onClose: () => {},
      players: PLAYERS,
      moveCount: 1,
      isGameOver: false,
      evaluations,
    };
    const { rerender } = render(
      <PgnExportModal isOpen onExportPgn={exportGame("e4")} {...props} />
    );
    fireEvent.click(screen.getByTestId("checkbox-export-plain-comments"));
    fireEvent.click(screen.getByTestId("checkbox-export-evals"));
    expect(screen.getByTestId("pgn-export-textarea")).toHaveValue(
      "1. e4 {Note} [%eval 0.20] *"
    );

    rerender(
      <PgnExportModal
        isOpen={false}
        onExportPgn={exportGame("e4")}
        {...props}
      />
    );
    rerender(
      <PgnExportModal isOpen onExportPgn={exportGame("d4")} {...props} />
    );
    expect(
      screen.getByTestId("checkbox-export-plain-comments")
    ).not.toBeChecked();
    expect(screen.getByTestId("checkbox-export-evals")).not.toBeChecked();
    expect(screen.getByTestId("pgn-export-textarea")).toHaveValue(
      "1. d4 {Note [%clk 0:05:00]} *"
    );
  });

  it("TC-P13S27-07: text like a command in a tag is not a comment command", () => {
    const pgn = `[Event "Literal [% not a command"]\n[Result "*"]\n\n1. e4 {Plain words} *`;
    const session = createGameSession();
    expect(session.importPgnGame(pgn).success).toBe(true);
    const full = session.exportPgn();
    expect(full).toContain("[%");
    expect(session.exportPgn(undefined, { plainComments: true })).toBe(full);

    render(
      <PgnExportModal
        isOpen
        onClose={() => {}}
        onExportPgn={() => full}
        players={PLAYERS}
        moveCount={1}
        isGameOver={false}
      />
    );
    expect(
      screen.queryByTestId("checkbox-export-plain-comments")
    ).not.toBeInTheDocument();
  });
});
