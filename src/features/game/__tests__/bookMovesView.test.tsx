import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import App from "../../../App";
import { MoveHistoryPanel } from "../MoveHistoryPanel";
import { useBookMoves } from "../useBookMoves";
import type { BookMove, EcoTable } from "../../../domain/openings";
import type { Move } from "../../../domain/chess/types";
import type { PlayerConfig } from "../types";
import ecoPositions from "../../../domain/openings/ecoPositions.json";

const TABLE = ecoPositions as EcoTable;
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const SICILIAN: BookMove = {
  san: "c5",
  from: "c7",
  to: "c5",
  opening: {
    eco: "B20",
    name: "Sicilian Defense",
    family: "Sicilian Defense",
    variation: null,
  },
};
const FRENCH: BookMove = {
  san: "e6",
  from: "e7",
  to: "e6",
  opening: {
    eco: "C00",
    name: "French Defense",
    family: "French Defense",
    variation: null,
  },
};

const PANEL_PROPS: {
  moveHistory: readonly Move[];
  players: { w: PlayerConfig; b: PlayerConfig };
} = {
  moveHistory: [],
  players: {
    w: { id: "p1", name: "White", color: "w", type: "human" },
    b: { id: "p2", name: "Black", color: "b", type: "human" },
  },
};

const play = (from: string, to: string) => {
  fireEvent.click(screen.getByTestId(`board-square-${from}`));
  fireEvent.click(screen.getByTestId(`board-square-${to}`));
};

describe("Book moves in the move list (P13-S11)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S11-08: the panel lists each book move with its ECO code and name", () => {
    render(
      <MoveHistoryPanel {...PANEL_PROPS} bookMoves={[SICILIAN, FRENCH]} />
    );
    const book = screen.getByTestId("book-moves");
    expect(book.tagName).toBe("DETAILS");
    expect(book).not.toHaveAttribute("open");
    expect(screen.getByTestId("book-moves-summary")).toHaveTextContent(
      "Book moves (2)"
    );
    const sicilian = screen.getByTestId("book-move-c5");
    expect(sicilian).toHaveTextContent("c5B20Sicilian Defense");
    expect(sicilian).toHaveAttribute("title", "c5: B20 Sicilian Defense");
    const items = within(book).getAllByRole("listitem");
    expect(items.map((item) => item.dataset.testid)).toEqual([
      "book-move-c5",
      "book-move-e6",
    ]);
  });

  it("TC-P13S11-09: with no book moves the panel shows no book section", () => {
    const { rerender } = render(<MoveHistoryPanel {...PANEL_PROPS} />);
    expect(screen.queryByTestId("book-moves")).toBeNull();
    rerender(<MoveHistoryPanel {...PANEL_PROPS} bookMoves={[]} />);
    expect(screen.queryByTestId("book-moves")).toBeNull();
  });

  it("TC-P13S11-10: the hook lists moves once the table loads, and none if it fails or is disabled", async () => {
    const loaded = renderHook(() =>
      useBookMoves({ fen: START, loadTable: () => Promise.resolve(TABLE) })
    );
    expect(loaded.result.current).toEqual([]);
    await waitFor(() => expect(loaded.result.current).toHaveLength(20));

    const failed = renderHook(() =>
      useBookMoves({
        fen: START,
        loadTable: () => Promise.reject(new Error("chunk failed")),
      })
    );
    await Promise.resolve();
    expect(failed.result.current).toEqual([]);

    const loadTable = vi.fn(() => Promise.resolve(TABLE));
    const disabled = renderHook(() =>
      useBookMoves({ fen: START, enabled: false, loadTable })
    );
    expect(disabled.result.current).toEqual([]);
    expect(loadTable).not.toHaveBeenCalled();
  });

  it("TC-P13S11-11: the app lists book moves for the live and the reviewed position", async () => {
    render(<App />);
    expect(await screen.findByTestId("book-moves-summary")).toHaveTextContent(
      "Book moves (20)"
    );

    play("e2", "e4");
    await waitFor(() =>
      expect(screen.getByTestId("book-move-c5")).toHaveTextContent(
        "Sicilian Defense"
      )
    );
    play("c7", "c5");
    await waitFor(() =>
      expect(screen.queryByTestId("book-move-c5")).toBeNull()
    );
    expect(screen.getByTestId("book-move-Nf3")).toBeInTheDocument();

    // Reviewing the position after 1.e4 shows Black's replies again.
    fireEvent.click(screen.getByTestId("history-btn-prev"));
    expect(screen.getByTestId("book-move-c5")).toBeInTheDocument();
  });
});
