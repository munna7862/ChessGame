import { describe, it, expect, vi } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import { PgnExportModal } from "../PgnExportModal";
import { createGameSession } from "../GameSessionController";
import {
  formatPgnEval,
  pgnCommentEval,
  withPgnEval,
  type PgnEval,
} from "../../../domain/chess/pgnCommentCommands";
import { parsePgnGameTree } from "../../../domain/chess/pgnTree";
import { buildGameAnalysis } from "../../analysis/moveClassification";
import { reportPgnEvals } from "../../analysis/pgnEvalReport";

/**
 * Phase 13 · Sprint 25: export engine evaluations into the PGN
 * Reference: docs/testing/test_cases_catalog_P13_S25.md
 */

const PLAYERS = {
  w: { id: "p1", name: "Ana", color: "w" as const, type: "human" as const },
  b: { id: "p2", name: "Ben", color: "b" as const, type: "human" as const },
};

function mainLineEvals(pgn: string): (PgnEval | undefined)[] {
  const parsed = parsePgnGameTree(pgn);
  if (!parsed.success) throw new Error("unparsable export");
  return parsed.data.moves.map((node) => pgnCommentEval(node.comment));
}

const evalArb: fc.Arbitrary<PgnEval> = fc.oneof(
  fc
    .integer({ min: -5000, max: 5000 })
    .map((centipawns): PgnEval => ({ kind: "cp", centipawns })),
  fc
    .integer({ min: -30, max: 30 })
    .filter((moves) => moves !== 0)
    .map((moves): PgnEval => ({ kind: "mate", moves }))
);

describe("export engine evaluations into the PGN (P13-S25)", () => {
  it("TC-P13S25-01: an evaluation is written as lichess writes it and replaces an older one", () => {
    expect(formatPgnEval({ kind: "cp", centipawns: 35 })).toBe("[%eval 0.35]");
    expect(formatPgnEval({ kind: "cp", centipawns: -120 })).toBe(
      "[%eval -1.20]"
    );
    expect(formatPgnEval({ kind: "cp", centipawns: 0 })).toBe("[%eval 0.00]");
    expect(formatPgnEval({ kind: "mate", moves: 3 })).toBe("[%eval #3]");
    expect(formatPgnEval({ kind: "mate", moves: -2 })).toBe("[%eval #-2]");
    expect(
      withPgnEval("Nice [%eval 0.1] [%clk 0:05:00]", {
        kind: "cp",
        centipawns: 50,
      })
    ).toBe("Nice [%clk 0:05:00] [%eval 0.50]");
    expect(withPgnEval(undefined, { kind: "mate", moves: -1 })).toBe(
      "[%eval #-1]"
    );
  });

  it("TC-P13S25-02: property: a written evaluation reads back the same, and the comment keeps its words", () => {
    fc.assert(
      fc.property(
        fc.option(fc.stringMatching(/^[A-Za-z][A-Za-z ,.!]{0,30}$/), {
          nil: undefined,
        }),
        evalArb,
        evalArb,
        (words, older, value) => {
          const before =
            words === undefined
              ? formatPgnEval(older)
              : `${words} ${formatPgnEval(older)}`;
          const comment = withPgnEval(before, value);
          expect(pgnCommentEval(comment)).toEqual(value);
          expect(comment.match(/\[%eval/g)).toHaveLength(1);
          if (words !== undefined) {
            expect(comment.startsWith(words.trim())).toBe(true);
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  it("TC-P13S25-03: a review's scores become evaluations from White's side; a mate already given has none", () => {
    const report = buildGameAnalysis(
      [
        {
          san: "f3",
          lan: "f2f3",
          beforeFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        },
        {
          san: "e5",
          lan: "e7e5",
          beforeFen:
            "rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1",
        },
        {
          san: "g4",
          lan: "g2g4",
          beforeFen:
            "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2",
        },
        {
          san: "Qh4#",
          lan: "d8h4",
          beforeFen:
            "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
        },
      ],
      [
        { score: { kind: "cp", value: 30 } },
        { score: { kind: "cp", value: -60 } },
        { score: { kind: "cp", value: -90 } },
        { score: { kind: "mate", winner: "b", moves: 1 } },
        { score: { kind: "mate", winner: "b", moves: 0 } },
      ]
    )!;
    expect(reportPgnEvals(report)).toEqual([
      { kind: "cp", centipawns: -60 },
      { kind: "cp", centipawns: -90 },
      { kind: "mate", moves: -1 },
      undefined,
    ]);
  });

  it("TC-P13S25-04: the session writes one evaluation per move and keeps comments; a stale list changes nothing", () => {
    const session = createGameSession();
    session.importPgnGame("1. e4 {Best by test} e5 2. Nf3 *");
    const plain = session.exportPgn();
    const evaluations: (PgnEval | undefined)[] = [
      { kind: "cp", centipawns: 30 },
      undefined,
      { kind: "mate", moves: 4 },
    ];

    const withEvals = session.exportPgn(undefined, { evaluations });
    expect(mainLineEvals(withEvals)).toEqual(evaluations);
    expect(withEvals).toContain("{Best by test [%eval 0.30]}");

    expect(session.exportPgn(undefined, { evaluations: [] })).toBe(plain);
    expect(
      session.exportPgn(undefined, {
        evaluations: evaluations.slice(0, 2),
      })
    ).toBe(plain);
    expect(
      session.exportPgn(undefined, {
        evaluations: [undefined, undefined, undefined],
      })
    ).toBe(plain);
  });

  it("TC-P13S25-05: the export dialog offers the evaluations only after a review, off by default", () => {
    const onExportPgn = vi.fn().mockReturnValue("1. e4 *");
    const evaluations: PgnEval[] = [{ kind: "cp", centipawns: 30 }];
    const { rerender } = render(
      <PgnExportModal
        isOpen
        onClose={() => undefined}
        onExportPgn={onExportPgn}
        players={PLAYERS}
        moveCount={1}
        isGameOver={false}
      />
    );
    expect(screen.queryByTestId("checkbox-export-evals")).toBeNull();

    rerender(
      <PgnExportModal
        isOpen
        onClose={() => undefined}
        onExportPgn={onExportPgn}
        players={PLAYERS}
        moveCount={1}
        isGameOver={false}
        evaluations={evaluations}
      />
    );
    const box = screen.getByTestId("checkbox-export-evals");
    expect(box).not.toBeChecked();
    expect(onExportPgn).toHaveBeenLastCalledWith(expect.any(Object));

    fireEvent.click(box);
    expect(onExportPgn).toHaveBeenLastCalledWith(expect.any(Object), {
      evaluations,
    });

    fireEvent.click(box);
    expect(onExportPgn.mock.lastCall).toHaveLength(1);
  });

  it("TC-P13S25-06: an exported game with evaluations imports back with the same evaluations", () => {
    const session = createGameSession();
    for (const [from, to] of [
      ["e2", "e4"],
      ["e7", "e5"],
      ["g1", "f3"],
      ["b8", "c6"],
    ] as const) {
      session.makeMove({ from, to });
    }
    const evaluations: PgnEval[] = [
      { kind: "cp", centipawns: 31 },
      { kind: "cp", centipawns: 28 },
      { kind: "cp", centipawns: 22 },
      { kind: "cp", centipawns: -5 },
    ];
    const exported = session.exportPgn(undefined, { evaluations });

    const again = createGameSession();
    expect(again.importPgnGame(exported).success).toBe(true);
    expect(mainLineEvals(again.exportPgn())).toEqual(evaluations);
  });
});
