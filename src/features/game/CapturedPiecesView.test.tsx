import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CapturedPiecesView } from "./CapturedPiecesView";

describe("CapturedPiecesView SVG Silhouettes (TC-P12S02-06)", () => {
  it("renders null when no pieces are captured and no advantage exists", () => {
    const { container } = render(
      <CapturedPiecesView capturedPieces={[]} capturingColor="w" />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders inline SVG piece silhouettes matching active pieceSet instead of Unicode glyphs", () => {
    render(
      <CapturedPiecesView
        capturedPieces={["p", "q", "n"]}
        capturingColor="w"
        pieceSet="modern"
        materialAdvantage={13}
      />
    );

    const tray = screen.getByTestId("captured-tray-w");
    expect(tray).toBeInTheDocument();

    const queenGlyph = screen.getByTestId("captured-piece-q");
    expect(queenGlyph).toHaveAttribute("data-piece-set", "modern");
    expect(queenGlyph.querySelector("svg")).not.toBeNull();
    expect(queenGlyph.textContent).toBe("");

    expect(
      screen.getByTestId("captured-piece-n").querySelector("svg")
    ).not.toBeNull();
    expect(
      screen.getByTestId("captured-piece-p").querySelector("svg")
    ).not.toBeNull();
    expect(screen.getByTestId("material-advantage-w")).toHaveTextContent("+13");
  });
});
