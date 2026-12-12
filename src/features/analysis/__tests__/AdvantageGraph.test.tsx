import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AdvantageGraph } from "../AdvantageGraph";
import {
  buildGameAnalysis,
  type GameAnalysisReport,
} from "../moveClassification";
import type { EvaluationScore } from "../../engine/evaluationScore";

const cp = (value: number): EvaluationScore => ({ kind: "cp", value });

const REPORT = buildGameAnalysis(
  [
    {
      san: "f3",
      lan: "f2f3",
      beforeFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    },
    {
      san: "e5",
      lan: "e7e5",
      beforeFen: "rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1",
    },
    {
      san: "g4",
      lan: "g2g4",
      beforeFen: "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2",
    },
    {
      san: "Qh4#",
      lan: "d8h4",
      beforeFen:
        "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
    },
  ],
  [
    { score: cp(30), bestMoveUci: "e2e4", bestMoveSan: "e4" },
    { score: cp(-60), bestMoveUci: "e7e5", bestMoveSan: "e5" },
    { score: cp(-90), bestMoveUci: "e2e4", bestMoveSan: "e4" },
    { score: { kind: "mate", winner: "b", moves: 1 }, bestMoveUci: "d8h4" },
    { score: { kind: "mate", winner: "b", moves: 0 } },
  ]
) as GameAnalysisReport;

describe("AdvantageGraph (P13-S06)", () => {
  it("TC-P13S06-06: draws one point per position and a labelled button on each marked move", () => {
    const onSelectPly = vi.fn();
    render(<AdvantageGraph report={REPORT} onSelectPly={onSelectPly} />);
    expect(screen.getByTestId("advantage-graph")).toHaveTextContent(
      "White's winning chances"
    );
    expect(screen.getByTestId("advantage-graph-plot")).toHaveAttribute(
      "data-points",
      "5"
    );
    const path =
      screen.getByTestId("advantage-graph-line").getAttribute("d") ?? "";
    expect(path.match(/[ML]/g)).toHaveLength(5);

    const blunder = screen.getByRole("button", {
      name: "Move 2, White, g4, blunder",
    });
    expect(blunder).toHaveAttribute("data-quality", "blunder");
    expect(blunder).toHaveAttribute("title", "g4??");
    expect(
      screen.getByRole("button", { name: "Move 1, White, f3, inaccuracy" })
    ).toBeInTheDocument();
    expect(screen.queryByTestId("advantage-marker-1")).toBeNull();
    expect(screen.queryByTestId("advantage-marker-3")).toBeNull();
    // The blunder drops White to 0%: its marker sits on the bottom edge.
    expect(blunder.style.top).toBe("100%");
    expect(blunder.style.left).toBe("75%");

    fireEvent.click(blunder);
    expect(onSelectPly).toHaveBeenCalledTimes(1);
    expect(onSelectPly).toHaveBeenCalledWith(2);
  });

  it("TC-P13S06-07: the cursor follows the reviewed move, or the last move when live", () => {
    const { rerender } = render(
      <AdvantageGraph report={REPORT} onSelectPly={() => {}} />
    );
    expect(screen.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "3"
    );
    rerender(
      <AdvantageGraph
        report={REPORT}
        activePlyIndex={1}
        onSelectPly={() => {}}
      />
    );
    expect(screen.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "1"
    );
    rerender(
      <AdvantageGraph
        report={REPORT}
        activePlyIndex={-1}
        onSelectPly={() => {}}
      />
    );
    expect(screen.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "-1"
    );
  });

  it("TC-P13S06-08: clicking the graph opens the nearest move", () => {
    const onSelectPly = vi.fn();
    render(<AdvantageGraph report={REPORT} onSelectPly={onSelectPly} />);
    const plot = screen.getByTestId("advantage-graph-plot");
    plot.getBoundingClientRect = () =>
      ({
        left: 100,
        width: 200,
        top: 0,
        height: 64,
        right: 300,
        bottom: 64,
        x: 100,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;

    fireEvent.click(plot, { clientX: 100 });
    expect(onSelectPly).toHaveBeenLastCalledWith(-1);
    fireEvent.click(plot, { clientX: 190 }); // 45% of 4 steps rounds to 2 → ply 1
    expect(onSelectPly).toHaveBeenLastCalledWith(1);
    fireEvent.click(plot, { clientX: 400 }); // clamped to the end
    expect(onSelectPly).toHaveBeenLastCalledWith(3);
  });

  it("TC-P13S06-09: draws nothing for a game with no moves", () => {
    const empty = buildGameAnalysis(
      [],
      [{ score: cp(0) }]
    ) as GameAnalysisReport;
    const { container } = render(
      <AdvantageGraph report={empty} onSelectPly={() => {}} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
