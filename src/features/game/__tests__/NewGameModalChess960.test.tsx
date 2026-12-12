import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NewGameModal } from "../NewGameModal";
import { parseChess960IdInput } from "../chess960Options";
import type { ResolvedNewGameSession } from "../types";
import { chess960StartFen } from "../../../domain/chess/chess960";

function openModal(onStartGame = vi.fn()) {
  render(
    <NewGameModal isOpen={true} onClose={vi.fn()} onStartGame={onStartGame} />
  );
  return onStartGame;
}

describe("New game Chess960 option (TC-P13S08-18 to -21)", () => {
  it("TC-P13S08-18: reads the position-number field", () => {
    expect(parseChess960IdInput("")).toBeNull();
    expect(parseChess960IdInput("  ")).toBeNull();
    expect(parseChess960IdInput("0")).toBe(0);
    expect(parseChess960IdInput(" 959 ")).toBe(959);
    expect(parseChess960IdInput("960")).toBe("invalid");
    expect(parseChess960IdInput("-1")).toBe("invalid");
    expect(parseChess960IdInput("1.5")).toBe("invalid");
    expect(parseChess960IdInput("abc")).toBe("invalid");
  });

  it("TC-P13S08-19: Standard is the default and Chess960 shows its options", () => {
    openModal();
    expect(screen.getByTestId("variant-standard")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.queryByTestId("chess960-options")).not.toBeInTheDocument();
    expect(screen.getByTestId("toggle-custom-fen")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("variant-chess960"));
    expect(screen.getByTestId("variant-chess960")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("chess960-hint")).toBeInTheDocument();
    // A custom FEN does not apply to Chess960.
    expect(screen.queryByTestId("toggle-custom-fen")).not.toBeInTheDocument();
  });

  it("TC-P13S08-20: a position number previews the back rank and starts that position", () => {
    const onStartGame = openModal();
    fireEvent.click(screen.getByTestId("variant-chess960"));
    fireEvent.change(screen.getByTestId("input-chess960-id"), {
      target: { value: "518" },
    });
    const preview = screen.getByTestId("chess960-preview");
    expect(preview).toHaveTextContent("♖ ♘ ♗ ♕ ♔ ♗ ♘ ♖");
    expect(preview).toHaveAttribute(
      "aria-label",
      "White's back rank from a to h: rook, knight, bishop, queen, king, bishop, knight, rook"
    );

    fireEvent.change(screen.getByTestId("input-chess960-id"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    expect(onStartGame).toHaveBeenCalledTimes(1);
    const resolved = onStartGame.mock.calls[0]![0] as ResolvedNewGameSession;
    expect(resolved.config.variant).toBe("chess960");
    expect(resolved.config.initialFen).toBe(chess960StartFen(0));
  });

  it("TC-P13S08-21: an invalid number blocks the start; Pick random fills a valid one", () => {
    const onStartGame = openModal();
    fireEvent.click(screen.getByTestId("variant-chess960"));
    const input = screen.getByTestId("input-chess960-id") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "999" } });
    expect(screen.getByTestId("chess960-id-error")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("btn-submit-new-game")).toBeDisabled();
    fireEvent.submit(
      screen.getByTestId("btn-submit-new-game").closest("form")!
    );
    expect(onStartGame).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("btn-chess960-random"));
    expect(parseChess960IdInput(input.value)).toEqual(expect.any(Number));
    expect(screen.queryByTestId("chess960-id-error")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-submit-new-game")).not.toBeDisabled();

    // Back to standard: the start is a standard game.
    fireEvent.click(screen.getByTestId("variant-standard"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    const resolved = onStartGame.mock.calls[0]![0] as ResolvedNewGameSession;
    expect(resolved.config.variant).toBe("standard");
    expect(resolved.config.initialFen).toBeUndefined();
  });
});
