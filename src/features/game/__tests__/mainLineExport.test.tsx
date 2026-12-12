import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import { PgnExportModal } from "../PgnExportModal";
import { createGameSession } from "../GameSessionController";
import { mainLinePgnLine, pgnTreeHasSideLines } from "../pgnAnnotations";
import {
  pgnCommentEval,
  type PgnEval,
} from "../../../domain/chess/pgnCommentCommands";
import { parsePgnGameTree, type PgnLine } from "../../../domain/chess/pgnTree";
import type { PgnExportOptions } from "../types";

/**
 * Phase 13 · Sprint 28: export only the main line
 * Reference: docs/testing/test_cases_catalog_P13_S28.md
 */

const PLAYERS = {
  w: { id: "p1", name: "Ana", color: "w" as const, type: "human" as const },
  b: { id: "p2", name: "Ben", color: "b" as const, type: "human" as const },
};

const WITH_LINES = `[Event "Casual game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { Main idea [%clk 0:05:00] } $1 ( 1. d4 { Queen's pawn } 1... d5 ( 1... Nf6 ) ) 1... e5 ( 1... c5 { Sicilian } ) 2. Nf3 { Develops } *`;

function importedSession() {
  const session = createGameSession();
  if (!session.importPgnGame(WITH_LINES).success) {
    throw new Error("import failed");
  }
  return session;
}

describe("export only the main line (P13-S28)", () => {
  it("TC-P13S28-01: side lines leave the line; each move keeps its comments and marks", () => {
    const line: PgnLine = [
      {
        san: "e4",
        nags: [1],
        commentBefore: "Before",
        comment: "After",
        variations: [
          [{ san: "d4", nags: [], comment: "Other", variations: [] }],
        ],
      },
      { san: "e5", nags: [], variations: [] },
    ];
    expect(mainLinePgnLine(line)).toEqual([
      {
        san: "e4",
        nags: [1],
        commentBefore: "Before",
        comment: "After",
        variations: [],
      },
      { san: "e5", nags: [], variations: [] },
    ]);
    const tree = { tags: {}, result: "*" as const, moves: line };
    expect(pgnTreeHasSideLines(tree)).toBe(true);
    expect(pgnTreeHasSideLines({ ...tree, moves: mainLinePgnLine(line) })).toBe(
      false
    );
  });

  it("TC-P13S28-02: the session leaves out side lines only when asked; a game without any exports as before", () => {
    const session = importedSession();
    const full = session.exportPgn();
    expect(full).toContain("(1. d4");
    expect(session.exportPgn(undefined, {})).toBe(full);

    const main = session.exportPgn(undefined, { mainLineOnly: true });
    expect(main).not.toContain("(");
    expect(main).toContain(
      "1. e4 $1 {Main idea [%clk 0:05:00]} 1... e5 2. Nf3 {Develops} *"
    );
    expect(main).toContain('[White "Ana"]');

    const bare = createGameSession();
    bare.makeMove({ from: "e2", to: "e4" });
    expect(bare.exportPgn(undefined, { mainLineOnly: true })).toBe(
      bare.exportPgn()
    );
  });

  it("TC-P13S28-03: it works with leaving out commands and with engine evaluations", () => {
    const session = importedSession();
    const evaluations: PgnEval[] = [
      { kind: "cp", centipawns: 25 },
      { kind: "cp", centipawns: 20 },
      { kind: "cp", centipawns: 15 },
    ];
    const pgn = session.exportPgn(undefined, {
      mainLineOnly: true,
      plainComments: true,
      evaluations,
    });
    expect(pgn).not.toContain("(");
    expect(pgn).not.toContain("[%clk");
    const parsed = parsePgnGameTree(pgn);
    if (!parsed.success) throw new Error("unparsable export");
    expect(parsed.data.moves.map((n) => n.san)).toEqual(["e4", "e5", "Nf3"]);
    expect(parsed.data.moves.map((n) => pgnCommentEval(n.comment))).toEqual(
      evaluations
    );
    expect(parsed.data.moves[0]!.nags).toEqual([1]);
  });

  it("TC-P13S28-04: property: the main-line export imports back with the same main line and no side lines", () => {
    const sans = ["e4", "e5", "Nf3", "Nc6"];
    const alternatives = ["d4", "c5", "Bc4", "Nf6"];
    fc.assert(
      fc.property(
        fc.array(fc.boolean(), { minLength: 4, maxLength: 4 }),
        fc.array(
          fc.option(fc.constantFrom("note", "idea"), { nil: undefined }),
          {
            minLength: 4,
            maxLength: 4,
          }
        ),
        (withLine, words) => {
          const text = sans
            .map((san, i) => {
              const num = i % 2 === 0 ? `${i / 2 + 1}. ` : `${(i + 1) / 2}... `;
              const word = words[i] ? ` {${words[i]}}` : "";
              const side = withLine[i] ? ` (${num}${alternatives[i]})` : "";
              return `${num}${san}${word}${side}`;
            })
            .join(" ");
          const session = createGameSession();
          expect(
            session.importPgnGame(`[Result "*"]\n\n${text} *`).success
          ).toBe(true);
          const main = session.exportPgn(undefined, { mainLineOnly: true });
          const parsed = parsePgnGameTree(main);
          if (!parsed.success) throw new Error("unparsable export");
          expect(parsed.data.moves.map((n) => n.san)).toEqual(sans);
          expect(parsed.data.moves.map((n) => n.comment)).toEqual(words);
          expect(pgnTreeHasSideLines(parsed.data)).toBe(false);
          if (!withLine.some(Boolean)) {
            expect(main).toBe(session.exportPgn());
          }
        }
      ),
      { numRuns: 60 }
    );
  });

  it("TC-P13S28-05: the dialog offers the option only for a game with side lines, off by default and off again after closing", () => {
    const calls: (PgnExportOptions | undefined)[] = [];
    const exportGame = (
      _tags?: unknown,
      options?: PgnExportOptions
    ): string => {
      calls.push(options);
      return options?.mainLineOnly ? "1. e4 e5 *" : "1. e4 (1. d4) 1... e5 *";
    };
    const props = {
      onClose: () => {},
      onExportPgn: exportGame,
      players: PLAYERS,
      moveCount: 2,
      isGameOver: false,
    };
    const { rerender, unmount } = render(<PgnExportModal isOpen {...props} />);
    const box = screen.getByTestId("checkbox-export-main-line");
    expect(box).not.toBeChecked();
    const output = screen.getByTestId("pgn-export-textarea");
    expect(output).toHaveValue("1. e4 (1. d4) 1... e5 *");
    fireEvent.click(box);
    expect(output).toHaveValue("1. e4 e5 *");
    expect(calls.at(-1)).toEqual({ mainLineOnly: true });

    rerender(<PgnExportModal isOpen={false} {...props} />);
    rerender(<PgnExportModal isOpen {...props} />);
    expect(screen.getByTestId("checkbox-export-main-line")).not.toBeChecked();
    expect(screen.getByTestId("pgn-export-textarea")).toHaveValue(
      "1. e4 (1. d4) 1... e5 *"
    );
    unmount();

    render(
      <PgnExportModal {...props} isOpen onExportPgn={() => "1. e4 e5 *"} />
    );
    expect(
      screen.queryByTestId("checkbox-export-main-line")
    ).not.toBeInTheDocument();
  });
});
