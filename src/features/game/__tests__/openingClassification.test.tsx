import { describe, it, expect } from "vitest";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { createChessAdapter } from "../../../domain/chess";
import type { Move, Square } from "../../../domain/chess/types";
import type { EcoTable, OpeningInfo } from "../../../domain/openings";
import { useOpeningClassification } from "../useOpeningClassification";
import { MoveHistoryPanel } from "../MoveHistoryPanel";

function historyOf(moves: readonly string[]): Move[] {
  const adapter = createChessAdapter();
  for (const uci of moves) {
    const result = adapter.makeMove({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
    });
    if (!result.success) throw new Error(`Illegal test move ${uci}`);
  }
  return adapter.getHistory();
}

const RUY = ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "a2a3"];
const HISTORY = historyOf(RUY);
const key = (fen: string) => fen.split(" ").slice(0, 3).join(" ");

const TABLE: EcoTable = {
  [key(HISTORY[0]?.afterFen ?? "")]: "B00|King's Pawn Game",
  [key(HISTORY[3]?.afterFen ?? "")]:
    "C44|King's Knight Opening: Normal Variation",
  [key(HISTORY[4]?.afterFen ?? "")]: "C60|Ruy Lopez",
  [key(HISTORY[5]?.afterFen ?? "")]: "C70|Ruy Lopez: Morphy Defense",
};

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("Opening classification hook and label (TC-P13S01-10 to -14)", () => {
  it("TC-P13S01-10: reports loading, then the opening of the live position", async () => {
    const pending = deferred<EcoTable>();
    const loadTable = () => pending.promise;
    const { result } = renderHook(() =>
      useOpeningClassification({ moveHistory: HISTORY, loadTable })
    );
    expect(result.current).toEqual({ status: "loading", opening: null });

    await act(async () => {
      pending.resolve(TABLE);
      await pending.promise;
    });
    // 7th ply (a3) is out of the table: the last named opening stays.
    expect(result.current.status).toBe("ready");
    expect(result.current.opening?.eco).toBe("C70");
    expect(result.current.opening?.variation).toBe("Morphy Defense");
  });

  it("TC-P13S01-11: follows the reviewed ply, and the start position has none", async () => {
    const loadTable = () => Promise.resolve(TABLE);
    const { result, rerender } = renderHook(
      ({ ply }: { ply: number | undefined }) =>
        useOpeningClassification({
          moveHistory: HISTORY,
          activePlyIndex: ply,
          loadTable,
        }),
      { initialProps: { ply: 4 as number | undefined } }
    );
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.opening?.name).toBe("Ruy Lopez");

    rerender({ ply: 2 });
    expect(result.current.opening?.eco).toBe("B00");

    rerender({ ply: -1 });
    expect(result.current.opening).toBeNull();

    rerender({ ply: undefined });
    expect(result.current.opening?.eco).toBe("C70");
  });

  it("TC-P13S01-12: an empty game names no opening", async () => {
    const loadTable = () => Promise.resolve(TABLE);
    const { result } = renderHook(() =>
      useOpeningClassification({ moveHistory: [], loadTable })
    );
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.opening).toBeNull();
  });

  it("TC-P13S01-13: a table that fails to load leaves the panel without a label", async () => {
    const loadTable = () => Promise.reject(new Error("chunk failed"));
    const { result } = renderHook(() =>
      useOpeningClassification({ moveHistory: HISTORY, loadTable })
    );
    await waitFor(() => expect(result.current.status).toBe("unavailable"));
    expect(result.current.opening).toBeNull();
  });

  it("TC-P13S01-14: the history panel shows the code and full name only when known", () => {
    const opening: OpeningInfo = {
      eco: "C70",
      name: "Ruy Lopez: Morphy Defense",
      family: "Ruy Lopez",
      variation: "Morphy Defense",
    };
    const { rerender } = render(
      <MoveHistoryPanel moveHistory={HISTORY} opening={opening} />
    );
    const label = screen.getByTestId("opening-label");
    expect(label).toHaveAttribute("data-eco", "C70");
    expect(label).toHaveAttribute("title", "C70 Ruy Lopez: Morphy Defense");
    expect(screen.getByTestId("opening-eco")).toHaveTextContent("C70");
    expect(screen.getByTestId("opening-name")).toHaveTextContent(
      "Opening: Ruy Lopez: Morphy Defense"
    );

    rerender(<MoveHistoryPanel moveHistory={HISTORY} opening={null} />);
    expect(screen.queryByTestId("opening-label")).toBeNull();
    rerender(<MoveHistoryPanel moveHistory={HISTORY} />);
    expect(screen.queryByTestId("opening-label")).toBeNull();
  });
});
