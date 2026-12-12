import { describe, it, expect, beforeEach } from "vitest";
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { sideLinePathNodes } from "../pgnAnnotations";
import { useOpeningClassification } from "../useOpeningClassification";
import type { EcoTable } from "../../../domain/openings";
import ecoPositions from "../../../domain/openings/ecoPositions.json";

/**
 * Phase 13 · Sprint 13: opening name follows the side line
 * Reference: docs/testing/test_cases_catalog_P13_S13.md
 */

const TABLE = ecoPositions as EcoTable;
const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

function annotatedTree() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session.getState().pgnAnnotations!;
}

describe("opening name in the side-line view (P13-S13)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S13-01: a side-line id gives the moves from the start to that move", () => {
    const tree = annotatedTree();
    const sans = (path: string) =>
      sideLinePathNodes(tree, path)?.map((node) => node.san);
    expect(sans("p2v0.0")).toEqual(["e4", "e5", "f4"]);
    expect(sans("p2v0.1")).toEqual(["e4", "e5", "f4", "exf4"]);
    expect(sans("p2v0.2")).toEqual(["e4", "e5", "f4", "exf4", "Nf3"]);
    expect(sans("p2v0.1v0.0")).toEqual(["e4", "e5", "f4", "d5"]);
  });

  it("TC-P13S13-02: ids that name no move give null", () => {
    const tree = annotatedTree();
    for (const path of [
      "",
      "p2",
      "x2v0.0",
      "p2v0",
      "p9v0.0",
      "p2v1.0",
      "p2v0.3",
      "p2v0.1v1.0",
      "p2v0.0v0.0",
    ]) {
      expect(sideLinePathNodes(tree, path)).toBeNull();
    }
  });

  it("TC-P13S13-03: the opening hook names the given positions in place of the game's", async () => {
    const tree = annotatedTree();
    const fens = sideLinePathNodes(tree, "p2v0.1v0.0")!.map(
      (node) => node.fenAfter
    );
    const { result } = renderHook(() =>
      useOpeningClassification({
        moveHistory: [],
        positionFens: fens,
        loadTable: () => Promise.resolve(TABLE),
      })
    );
    await waitFor(() =>
      expect(result.current.opening).toMatchObject({
        eco: "C31",
        name: "King's Gambit Declined: Falkbeer Countergambit",
      })
    );
  });

  it("TC-P13S13-04: the app names the side line's opening and goes back to the game's", async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: ANNOTATED },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
    const label = await screen.findByTestId("opening-label");
    await waitFor(() => expect(label).toHaveAttribute("data-eco", "C70"));

    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));
    expect(screen.getByTestId("opening-label")).toHaveAttribute(
      "data-eco",
      "C33"
    );
    expect(screen.getByTestId("opening-name")).toHaveTextContent(
      "King's Gambit Accepted"
    );

    fireEvent.click(screen.getByTestId("btn-exit-sideline"));
    expect(screen.getByTestId("opening-label")).toHaveAttribute(
      "data-eco",
      "C70"
    );
  });
});
