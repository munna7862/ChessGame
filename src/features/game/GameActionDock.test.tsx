import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GameActionDock, type GameActionDockProps } from "./GameActionDock";

function createProps(
  overrides: Partial<GameActionDockProps> = {}
): GameActionDockProps {
  return {
    orientation: "w",
    isGameOver: false,
    canUndo: true,
    reducedMotion: false,
    activeResigningPlayer: "White",
    targetPlayerName: "Black",
    onNewGame: vi.fn(),
    onUndo: vi.fn(),
    onOfferDraw: vi.fn(),
    onResign: vi.fn(),
    onFlipBoard: vi.fn(),
    onRestart: vi.fn(),
    onExportPgn: vi.fn(),
    onImportPgn: vi.fn(),
    onOpenFen: vi.fn(),
    onToggleMotion: vi.fn(),
    onViewResult: vi.fn(),
    ...overrides,
  };
}

describe("GameActionDock (P12-S01)", () => {
  it("renders primary and secondary rows with preserved test IDs", () => {
    render(<GameActionDock {...createProps()} />);

    expect(screen.getByTestId("game-action-dock")).toBeInTheDocument();
    expect(screen.getByTestId("game-action-dock-primary")).toBeInTheDocument();
    expect(
      screen.getByTestId("game-action-dock-utilities")
    ).toBeInTheDocument();

    expect(screen.getByTestId("btn-reset-game")).toHaveTextContent("New Game");
    expect(screen.getByTestId("btn-undo-move")).toBeEnabled();
    expect(screen.getByTestId("btn-offer-draw")).toBeEnabled();
    expect(screen.getByTestId("btn-resign-game")).toBeEnabled();
    expect(screen.getByTestId("btn-flip-board")).toHaveTextContent(
      "Flip Board (White)"
    );
    expect(screen.getByTestId("btn-toggle-motion")).toHaveTextContent(
      "Motion: Standard"
    );
    expect(screen.getByTestId("btn-toggle-motion")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.queryByTestId("btn-view-result")).not.toBeInTheDocument();
  });

  it("disables Undo when canUndo is false and disables active game controls on game over", () => {
    const { rerender } = render(
      <GameActionDock {...createProps({ canUndo: false, isGameOver: false })} />
    );
    expect(screen.getByTestId("btn-undo-move")).toBeDisabled();
    expect(screen.getByTestId("btn-offer-draw")).toBeEnabled();
    expect(screen.getByTestId("btn-resign-game")).toBeEnabled();

    rerender(
      <GameActionDock
        {...createProps({
          canUndo: true,
          isGameOver: true,
          orientation: "b",
          reducedMotion: true,
        })}
      />
    );
    expect(screen.getByTestId("btn-undo-move")).toBeDisabled();
    expect(screen.getByTestId("btn-offer-draw")).toBeDisabled();
    expect(screen.getByTestId("btn-resign-game")).toBeDisabled();
    expect(screen.getByTestId("btn-view-result")).toBeInTheDocument();
    expect(screen.getByTestId("btn-flip-board")).toHaveTextContent(
      "Flip Board (Black)"
    );
    expect(screen.getByTestId("btn-toggle-motion")).toHaveTextContent(
      "Motion: Reduced"
    );
    expect(screen.getByTestId("btn-toggle-motion")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("invokes corresponding callbacks on button clicks", () => {
    const props = createProps({ isGameOver: false });
    render(<GameActionDock {...props} />);

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("btn-undo-move"));
    fireEvent.click(screen.getByTestId("btn-offer-draw"));
    fireEvent.click(screen.getByTestId("btn-resign-game"));
    fireEvent.click(screen.getByTestId("btn-flip-board"));
    fireEvent.click(screen.getByTestId("btn-restart-game"));
    fireEvent.click(screen.getByTestId("btn-export-pgn"));
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    fireEvent.click(screen.getByTestId("btn-toggle-motion"));

    expect(props.onNewGame).toHaveBeenCalledTimes(1);
    expect(props.onUndo).toHaveBeenCalledTimes(1);
    expect(props.onOfferDraw).toHaveBeenCalledTimes(1);
    expect(props.onResign).toHaveBeenCalledTimes(1);
    expect(props.onFlipBoard).toHaveBeenCalledTimes(1);
    expect(props.onRestart).toHaveBeenCalledTimes(1);
    expect(props.onExportPgn).toHaveBeenCalledTimes(1);
    expect(props.onImportPgn).toHaveBeenCalledTimes(1);
    expect(props.onOpenFen).toHaveBeenCalledTimes(1);
    expect(props.onToggleMotion).toHaveBeenCalledTimes(1);
  });
});
