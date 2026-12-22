import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ToastProvider } from "../../../components/Toast";
import { FenModal } from "../FenModal";
import { PgnExportModal } from "../PgnExportModal";
import { FenFileService } from "../../../domain/persistence/FenFileService";
import { PgnFileService } from "../../../domain/persistence/PgnFileService";
import type { PlayerConfig } from "../types";

const players: { w: PlayerConfig; b: PlayerConfig } = {
  w: { id: "p1", name: "White", color: "w", type: "human" },
  b: { id: "p2", name: "Black", color: "b", type: "human" },
};

describe("Phase 12 · Sprint 04: action toasts (TC-P12S04-21 to TC-P12S04-23)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("TC-P12S04-21: Copy current FEN announces 'FEN copied to clipboard'", async () => {
    const fileService = new FenFileService();
    vi.spyOn(fileService, "copyToClipboard").mockResolvedValue(true);
    render(
      <ToastProvider>
        <FenModal
          isOpen
          onClose={vi.fn()}
          currentFen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
          onLoadFen={vi.fn()}
          onStartGameFromFen={vi.fn()}
          fileService={fileService}
        />
      </ToastProvider>
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-copy-current-fen"));
    });
    expect(screen.getByTestId("toast")).toHaveTextContent(
      "FEN copied to clipboard"
    );
  });

  it("TC-P12S04-22: Copy PGN and Download PGN announce their toasts", async () => {
    const fileService = new PgnFileService();
    vi.spyOn(fileService, "copyToClipboard").mockResolvedValue(true);
    vi.spyOn(fileService, "downloadPgnFile").mockReturnValue(true);
    render(
      <ToastProvider>
        <PgnExportModal
          isOpen
          onClose={vi.fn()}
          onExportPgn={() => "1. e4 *"}
          players={players}
          moveCount={1}
          isGameOver={false}
          fileService={fileService}
        />
      </ToastProvider>
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-copy-pgn"));
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-download-pgn"));
    });
    const messages = screen.getAllByTestId("toast").map((t) => t.textContent);
    expect(messages.join(" | ")).toContain("PGN copied to clipboard");
    expect(messages.join(" | ")).toContain("PGN exported");
  });

  it("TC-P12S04-23: a failed copy shows no success toast", async () => {
    const fileService = new PgnFileService();
    vi.spyOn(fileService, "copyToClipboard").mockResolvedValue(false);
    render(
      <ToastProvider>
        <PgnExportModal
          isOpen
          onClose={vi.fn()}
          onExportPgn={() => "1. e4 *"}
          players={players}
          moveCount={1}
          isGameOver={false}
          fileService={fileService}
        />
      </ToastProvider>
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-copy-pgn"));
    });
    expect(screen.queryByTestId("toast")).not.toBeInTheDocument();
  });
});
