import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "../App";
import { MockEngineWorkerBridge } from "../features/engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../features/engine/EngineServiceImpl";
import { setSharedEngineService } from "../features/engine/useEngineOpponent";
import v130Storage from "../../tests/e2e/fixtures/v1.3.0-storage.json";

/**
 * Phase 13 · Sprint 40, CHK-40-01: upgrade from v1.3.0.
 * The fixture is the local storage that v1.3.0's own code (`549d358`) wrote
 * for a game against Level 5 after 1. e4 e5 2. Nf3 Nc6, with Level 5 chosen
 * in New Game and Settings › Engine left at Level 3.
 */
describe("Upgrade from v1.3.0 (TC-P13S40-04, CHK-40-01)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    for (const [key, value] of Object.entries(v130Storage)) {
      window.localStorage.setItem(key, value);
    }
    setSharedEngineService(
      new EngineServiceImpl(
        new MockEngineWorkerBridge({
          autoRespondReady: true,
          autoRespondBestMove: "e7e5",
        })
      )
    );
  });

  afterEach(() => {
    setSharedEngineService(null);
    window.localStorage.clear();
  });

  it("offers the unfinished game, resumes it as it was, and keeps the level", () => {
    render(<App />);
    const recovery = screen.getByTestId("game-recovery-modal");
    expect(
      within(recovery).getByTestId("recovery-move-count")
    ).toHaveTextContent("4");
    fireEvent.click(screen.getByTestId("btn-continue-game"));

    const history = screen.getByTestId("move-history-panel");
    for (const san of ["e4", "e5", "Nf3", "Nc6"]) {
      expect(within(history).getByText(san)).toBeInTheDocument();
    }

    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-engine"));
    expect(
      screen.getByTestId("engine-difficulty-level-label")
    ).toHaveTextContent("Level 5");
  });

  it("shows the level set in v1.3.0's Settings › Engine when New Game kept none", () => {
    window.localStorage.removeItem("chessforge:engine_difficulty_v1");
    const state = JSON.parse(
      window.localStorage.getItem("chessforge_state_v1") ?? "{}"
    ) as { settings: Record<string, unknown> };
    state.settings.engineDifficulty = 5;
    window.localStorage.setItem("chessforge_state_v1", JSON.stringify(state));

    render(<App />);
    fireEvent.click(screen.getByTestId("btn-continue-game"));
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-engine"));
    expect(
      screen.getByTestId("engine-difficulty-level-label")
    ).toHaveTextContent("Level 5");
  });
});
