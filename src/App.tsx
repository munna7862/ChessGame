import React, {
  lazy,
  Suspense,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import type { Color, Move } from "./domain/chess/types";
import { createAdapterForFen } from "./domain/chess/adapters/variantAdapter";
import { explainMove, uciToMoveInput } from "./domain/chess/moveExplanation";
import type { CheckedPgnMoveNode } from "./domain/chess/pgnTree";
import {
  pgnCommentDrawings,
  pgnCommentText,
  replacePgnCommentText,
} from "./domain/chess/pgnCommentCommands";
import type { TimeProvider } from "./domain/clock/types";
import { LocalStoragePersistenceAdapter } from "./domain/persistence/adapters/LocalStoragePersistenceAdapter";
import type { ExportOutcome } from "./domain/persistence/deviceFiles";
import { PersistenceService } from "./domain/persistence/PersistenceService";
import { Header } from "./components/Header";
import { AboutModal } from "./components/AboutModal";
import { ConfirmationModal } from "./components/ConfirmationModal";
import {
  LibraryModal,
  buildLibraryEntry,
  useGameLibrary,
  type SaveGameReport,
} from "./features/library";
import type { LibraryEntry } from "./domain/library";
import { localDay } from "./domain/library";
import { PgnFileService } from "./domain/persistence/PgnFileService";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ToastProvider } from "./components/Toast";
import { useToast } from "./components/toastContext";
import {
  Board,
  useBoardInteraction,
  useReducedMotion,
  useGlobalShortcuts,
  ShortcutsModal,
  type BoardOrientation,
} from "./features/board";
import {
  useEngineOpponent,
  useMoveHint,
  usePositionEvaluation,
  EngineErrorBanner,
  EvaluationBar,
  EngineLinesPanel,
} from "./features/engine";
import {
  useGameAnalysis,
  GameAnalysisPanel,
  moveQualityMarks,
  pgnEvalReport,
  reportPgnEvals,
  reportPgnMarks,
} from "./features/analysis";
import { useClock } from "./features/clock";
import { ClockWaitNotice } from "./features/clock/ClockWaitNotice";
import {
  closeFrontDialog,
  usePhoneEvents,
  useScreenOn,
} from "./features/phone/usePhoneEvents";
import { describeMove } from "./features/board/moveAnnouncement";
import { getPhone } from "./platform";
import { getSharedEngineService } from "./features/engine/useEngineOpponent";
import {
  useGameSession,
  useGameRecovery,
  STARTING_FEN,
  PlayerPanel,
  NewGameModal,
  MoveHistoryPanel,
  GameActionDock,
  type GameActionDockProps,
  MoveStrip,
  PhoneActionBar,
  PhoneMenu,
  HintCard,
  EnginePlaybackBar,
  DEFAULT_ENGINE_PLAYBACK_SPEED,
  ENGINE_PLAYBACK_DELAY_MS,
  type EnginePlaybackSpeed,
  GameResultModal,
  GameRecoveryModal,
  PgnImportModal,
  PgnExportModal,
  FenModal,
  calculateMaterialAdvantage,
  derivePositionAtPly,
  annotationsByPly,
  sideLineSnapshot,
  sideLinePathNodes,
  sideLineMoveLabel,
  nodeFromMove,
  moveMarkNagOf,
  sideLineStep,
  pgnClocksAt,
  MoveCommentModal,
  type MoveMarkNag,
  useOpeningClassification,
  useBookMoves,
  type GameSessionController,
  type ResolvedNewGameSession,
  resolveNewGameSession,
  type NewGameConfigOptions,
  type SideLineAnchor,
} from "./features/game";
import {
  SettingsProvider,
  useSettings,
  SettingsModal,
} from "./features/settings";
import { BlindfoldBar, useBlindfold } from "./features/blindfold";
import {
  CoordinateTrainerModal,
  DRILL_ENGINE_LEVEL,
  DRILL_TIME_CONTROL,
  DrillGoalBar,
  ENDGAME_DRILLS,
  EndgameTrainerModal,
  countUserMoves,
  drillOutcome,
  isDrillLineup,
  loadSolvedDrills,
  markDrillSolved,
  nextDrill,
  PuzzleBar,
  PuzzlesModal,
  usePuzzleRunner,
  type EndgameDrill,
} from "./features/training";
import {
  ANY_PRACTICE_FILTER,
  isPuzzleLineLegal,
  loadPuzzles,
  pickPracticePuzzle,
  solverColor,
  type PracticeFilter,
  type Puzzle,
} from "./domain/puzzles";
import type { PgnDrawings } from "./domain/chess/pgnCommentCommands";
import { soundService } from "./services/sound";
import type { SettingsService } from "./domain/persistence/settings";
import { version as appVersion } from "../package.json";
import { useOnPhone } from "./hooks/useOnPhone";
import { usePhoneLayout } from "./hooks/usePhoneLayout";
import "./App.css";
import "./App.phone.css";
import "./App.phone-dialogs.css";

/**
 * The phone test app's measuring page (P14-S01). Vite replaces the mode at
 * build time, so the normal build has neither the page nor the import.
 */
const PhoneTestPage =
  import.meta.env.MODE === "phone-test"
    ? lazy(() => import("./features/phoneTest/PhoneTestPage"))
    : null;
const PHONE_TEST_TAPS = 5;

/** How long the app stays away before the engine's memory is freed. */
const ENGINE_RELEASE_MS = 60_000;

export interface AppProps {
  readonly timeProvider?: TimeProvider | undefined;
  readonly persistenceService?: PersistenceService | undefined;
  readonly settingsService?: SettingsService | undefined;
  /** The endgame drills offered; tests pass short ones. */
  readonly endgameDrills?: readonly EndgameDrill[] | undefined;
  /**
   * The puzzles offered; tests pass short ones. Without them the bundled set
   * is loaded when the Puzzles dialog first opens.
   */
  readonly puzzles?: readonly Puzzle[] | undefined;
  /** Picks among practice puzzles; tests pass a fixed source. */
  readonly puzzleRandom?: (() => number) | undefined;
  /** The game session; tests pass one to act on the game directly. */
  readonly sessionController?: GameSessionController | undefined;
  /** Where games are kept, when it is not the browser's own storage. */
  readonly storage?: Storage | undefined;
}

interface AppContentProps {
  readonly storage?: Storage | undefined;
  readonly timeProvider?: TimeProvider | undefined;
  readonly activePersistenceService: PersistenceService;
  readonly endgameDrills: readonly EndgameDrill[];
  readonly puzzles?: readonly Puzzle[] | undefined;
  readonly puzzleRandom: () => number;
  readonly sessionController?: GameSessionController | undefined;
}

/** The game a drill was started in; the drill lasts as long as that game. */
interface DrillRun {
  readonly drill: EndgameDrill;
  readonly sessionId: string;
}

/**
 * What to tell the user after a finished game was offered to the library
 * (P13-S39); null when it was simply saved.
 */
function librarySaveMessage(report: SaveGameReport): {
  readonly text: string;
  readonly variant: "info" | "warning";
} | null {
  const keep = "Export PGN still saves this game while it is on the board.";
  switch (report.kind) {
    case "added":
    case "replaced":
      return report.removed > 0
        ? {
            text:
              report.removed === 1
                ? "Game saved to your library. To make room, the oldest unstarred game was removed."
                : `Game saved to your library. To make room, the ${report.removed} oldest unstarred games were removed.`,
            variant: "info",
          }
        : null;
    case "too_large":
      return {
        text: `This game is too long to keep in the library. ${keep}`,
        variant: "warning",
      };
    case "no_room":
      return {
        text: `The library is full of starred games, so this game was not saved and nothing was removed. ${keep}`,
        variant: "warning",
      };
    case "write_failed":
      return {
        text: `The game could not be saved to the library (${report.reason === "quota" ? "storage is full" : "storage error"}). ${keep}`,
        variant: "warning",
      };
    case "damaged":
      return {
        text: `The library could not be read, so this game was not saved. Open the Library to see your options. ${keep}`,
        variant: "warning",
      };
    case "unavailable":
      return {
        text: `The library is not available on this computer. ${keep}`,
        variant: "warning",
      };
  }
}

const AppContent: React.FC<AppContentProps> = ({
  timeProvider,
  storage,
  activePersistenceService,
  endgameDrills,
  puzzles: injectedPuzzles,
  puzzleRandom,
  sessionController: externalSessionController,
}) => {
  const { settings, setReducedMotion } = useSettings();
  const { showToast } = useToast();

  const {
    sessionState,
    sessionController,
    chessGame,
    resetGame,
    undoMove,
    resign,
    agreeDraw,
    loadFen,
    exportFen,
    exportPgn,
    validatePgn,
    importPgnGame,
  } = useGameSession({ sessionController: externalSessionController });

  const [orientation, setOrientation] = useState<BoardOrientation>("w");
  const [isNewGameModalOpen, setIsNewGameModalOpen] = useState<boolean>(false);
  const [newGameInitialValues, setNewGameInitialValues] = useState<
    Partial<NewGameConfigOptions> | undefined
  >(undefined);
  const [isRestartModalOpen, setIsRestartModalOpen] = useState<boolean>(false);
  const [isResignModalOpen, setIsResignModalOpen] = useState<boolean>(false);
  const [isDrawOfferModalOpen, setIsDrawOfferModalOpen] =
    useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isFenModalOpen, setIsFenModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] =
    useState<boolean>(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] =
    useState<boolean>(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState<boolean>(false);
  const blindfold = useBlindfold();
  const [isTrainerOpen, setIsTrainerOpen] = useState<boolean>(false);
  const isPhone = usePhoneLayout();
  const isOnPhone = useOnPhone();
  const [isLeaveTrainingOpen, setIsLeaveTrainingOpen] =
    useState<boolean>(false);
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState<boolean>(false);
  const closePhoneMenu = useCallback(() => setIsPhoneMenuOpen(false), []);
  const phoneMenuButtonRef = useRef<HTMLButtonElement>(null);
  const showMovesButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [isPhoneTestOpen, setIsPhoneTestOpen] = useState<boolean>(false);
  const versionTapsRef = useRef(0);
  const handleVersionTap = useCallback(() => {
    versionTapsRef.current += 1;
    if (versionTapsRef.current >= PHONE_TEST_TAPS) {
      versionTapsRef.current = 0;
      setIsPhoneTestOpen(true);
    }
  }, []);
  const [isEndgameTrainerOpen, setIsEndgameTrainerOpen] =
    useState<boolean>(false);
  const [solvedDrillIds, setSolvedDrillIds] = useState<readonly string[]>([]);
  const [drillRun, setDrillRun] = useState<DrillRun | null>(null);
  const [isPuzzlesOpen, setIsPuzzlesOpen] = useState<boolean>(false);
  // Game library (P13-S39).
  const [isLibraryOpen, setIsLibraryOpen] = useState<boolean>(false);
  const [pendingLibraryGame, setPendingLibraryGame] =
    useState<LibraryEntry | null>(null);
  const [libraryView, setLibraryView] = useState<{
    readonly sessionId: string;
    readonly label: string;
  } | null>(null);
  const [pgnFileService] = useState(() => new PgnFileService());
  const [puzzleList, setPuzzleList] = useState<readonly Puzzle[] | null>(
    injectedPuzzles ?? null
  );
  const [puzzleLoadFailed, setPuzzleLoadFailed] = useState<boolean>(false);
  const [puzzleFilter, setPuzzleFilter] =
    useState<PracticeFilter>(ANY_PRACTICE_FILTER);
  const [puzzleToday, setPuzzleToday] = useState<Date>(() => new Date());
  const [hasDismissedResultModal, setHasDismissedResultModal] =
    useState<boolean>(false);
  const { prefersReducedMotion, toggleReducedMotion } = useReducedMotion();

  const cancelThinkingRef = useRef<() => Promise<void>>(() =>
    Promise.resolve()
  );
  const handlePromotionCancelRef = useRef<() => void>(() => {});
  const clearSelectionRef = useRef<(focusBoard?: boolean) => void>(() => {});
  const setAnnouncementRef = useRef<(text: string) => void>(() => {});

  // Handle clock flag fall timeout
  const handleClockTimeout = useCallback(
    (timedOutColor: Color) => {
      if (!sessionState.isGameOver) {
        void cancelThinkingRef.current();
        const res = sessionController.timeout(timedOutColor);
        if (res.success) {
          soundService.play("gameOver");
          handlePromotionCancelRef.current();
          clearSelectionRef.current(false);
          const loserName =
            timedOutColor === "w"
              ? sessionState.players.w.name
              : sessionState.players.b.name;
          const winnerName =
            timedOutColor === "w"
              ? sessionState.players.b.name
              : sessionState.players.w.name;
          setAnnouncementRef.current(
            `${loserName} ran out of time. ${winnerName} wins by timeout.`
          );
        }
      }
    },
    [sessionState.isGameOver, sessionState.players, sessionController]
  );

  const clock = useClock({
    timeControl: sessionState.timeControl,
    timeProvider,
    onTimeout: handleClockTimeout,
  });

  const engineClockRemainingMs =
    sessionState.turn === "w" ? clock.whiteRemainingMs : clock.blackRemainingMs;
  const { pauseClock } = clock;

  // Computer vs Computer: the user watches, and can pause or change the speed.
  const isEngineVsEngine = sessionState.mode === "engine_vs_engine";
  const [isEnginePlaybackPaused, setIsEnginePlaybackPaused] =
    useState<boolean>(false);
  const [enginePlaybackSpeed, setEnginePlaybackSpeed] =
    useState<EnginePlaybackSpeed>(DEFAULT_ENGINE_PLAYBACK_SPEED);
  // While a Computer vs Computer game is paused its clocks stay stopped,
  // whatever brings new moves (a recovered game, an imported PGN): Resume
  // starts them.
  //
  // On a phone the app can be left at any moment (P14-S04). The engine then
  // stops, and a running clock stops until the player taps the board again.
  const [isAway, setIsAway] = useState<boolean>(false);
  const [clockStoppedByLeaving, setClockStoppedByLeaving] =
    useState<boolean>(false);
  const isClockWaiting =
    clockStoppedByLeaving &&
    clock.status === "paused" &&
    !sessionState.isGameOver;
  // Another game, or a clock that runs again, ends the wait.
  if (clockStoppedByLeaving && !isClockWaiting) setClockStoppedByLeaving(false);
  const areClocksHeld =
    (isEngineVsEngine && isEnginePlaybackPaused) || isClockWaiting;

  // Endgame drill: it runs while the game it started is on the board with
  // the user and the engine in their seats. Another game, a loaded FEN or a
  // change of players ends it.
  const activeDrill =
    drillRun !== null &&
    drillRun.sessionId === sessionState.id &&
    isDrillLineup(drillRun.drill, sessionState.players)
      ? drillRun.drill
      : null;
  const drillUserMoves = activeDrill
    ? countUserMoves(sessionState.moveHistory, activeDrill.userSide)
    : 0;
  const drillStatus = activeDrill
    ? drillOutcome({
        drill: activeDrill,
        status: sessionState.status,
        userMoves: drillUserMoves,
        players: sessionState.players,
      })
    : "in_progress";
  // While a drill is being played, engine help (eval bar, engine lines) and
  // draw offers are off.
  const isDrillInProgress = activeDrill !== null && !sessionState.isGameOver;
  // A hold drill held for its number of moves: the engine does not reply,
  // and the trainer agrees the draw (below).
  const isHoldTargetReached =
    activeDrill?.goal === "hold" &&
    !sessionState.isGameOver &&
    drillStatus === "achieved";

  // Puzzle: it runs while the game it started is on the board. The app plays
  // the other side's moves; during it engine help, game review, exploring,
  // Undo, draw offers, Resign and the result dialog are off.
  const announceFromPuzzle = useCallback(
    (text: string) => setAnnouncementRef.current(text),
    []
  );
  const puzzleRunner = usePuzzleRunner({
    sessionController,
    sessionId: sessionState.id,
    persistenceService: activePersistenceService,
    announce: announceFromPuzzle,
  });
  const activePuzzle = puzzleRunner.active;
  const puzzleRun = activePuzzle?.run ?? null;
  const isPuzzleActive = activePuzzle !== null;
  const endPuzzle = puzzleRunner.end;

  // Against the computer the user resigns, whichever side is to move; with
  // two players at the board the side to move resigns.
  const resigningSide: Color =
    sessionState.mode === "human_vs_engine"
      ? sessionState.players.w.type === "human"
        ? "w"
        : "b"
      : sessionState.turn;

  const {
    isEngineThinking,
    isEngineTurn,
    cancelThinking,
    restartTurn,
    engineError,
    restartEngine,
    continueAsTwoPlayers,
    clearError,
  } = useEngineOpponent({
    sessionController,
    sessionState,
    clockRemainingMs: engineClockRemainingMs,
    clockIncrementMs: sessionState.timeControl?.incrementMs,
    paused: areClocksHeld || isHoldTargetReached || isAway,
    moveDelayMs: isEngineVsEngine
      ? ENGINE_PLAYBACK_DELAY_MS[enginePlaybackSpeed]
      : 0,
  });

  useEffect(() => {
    cancelThinkingRef.current = cancelThinking;
  }, [cancelThinking]);

  // A hold drill held for its number of moves: the trainer ends the game as
  // a draw by agreement, so the result and the PGN show it.
  useEffect(() => {
    if (!isHoldTargetReached) return;
    void cancelThinking();
    if (agreeDraw().success) {
      soundService.play("draw");
    }
  }, [isHoldTargetReached, cancelThinking, agreeDraw]);

  // A drill whose goal was met is kept as solved.
  const solvedDrillId =
    activeDrill && sessionState.isGameOver && drillStatus === "achieved"
      ? activeDrill.id
      : null;
  useEffect(() => {
    if (solvedDrillId !== null) {
      markDrillSolved(activePersistenceService, solvedDrillId);
    }
  }, [solvedDrillId, activePersistenceService]);

  // During a puzzle the board takes a move only when the user is to find
  // one: not while the app is about to move or take a move back, nor after
  // the line has ended.
  const isInputDisabled =
    sessionState.isGameOver ||
    isEngineThinking ||
    isEngineTurn ||
    isClockWaiting ||
    (puzzleRun !== null && puzzleRun.phase !== "user");
  const handlePuzzleUserMove = puzzleRunner.handleUserMove;

  const handleMoveExecuted = useCallback(
    (move: Move) => {
      const status = chessGame.getStatus();
      if (move.isCheckmate || status.state === "checkmate") {
        soundService.play("gameOver");
      } else if (status.isOver) {
        soundService.play("draw");
      } else if (move.isCheck || status.isCheck) {
        soundService.play("check");
      } else if (move.promotion) {
        soundService.play("promotion");
      } else if (
        move.san === "O-O" ||
        move.san === "O-O-O" ||
        move.isCastling
      ) {
        soundService.play("castle");
      } else if (move.captured || move.isEnPassant) {
        soundService.play("capture");
      } else {
        soundService.play("move");
      }
      handlePuzzleUserMove(move);
    },
    [chessGame, handlePuzzleUserMove]
  );

  const {
    selectedSquare,
    focusedSquare,
    legalDestinations,
    lastMove,
    checkSquare,
    isCheckmate,
    isGameOver,
    gameStatus,
    pendingPromotion,
    announcement,
    setAnnouncement,
    clearSelection,
    handleSquareClick,
    handlePieceDrop,
    handlePromotionSelect,
    handlePromotionCancel,
    setLastMove,
    resetLastMove,
  } = useBoardInteraction({
    game: chessGame,
    onMoveExecuted: handleMoveExecuted,
    disabled: isInputDisabled,
  });

  useEffect(() => {
    handlePromotionCancelRef.current = handlePromotionCancel;
    clearSelectionRef.current = clearSelection;
    setAnnouncementRef.current = setAnnouncement;
  }, [handlePromotionCancel, clearSelection, setAnnouncement]);

  // Keep clock running and synced with move history, and dispatch sound effects
  const prevMoveCountRef = useRef<number>(sessionState.moveHistory.length);
  useEffect(() => {
    const currentCount = sessionState.moveHistory.length;
    const prevCount = prevMoveCountRef.current;
    prevMoveCountRef.current = currentCount;

    if (sessionState.isGameOver) {
      clock.pauseClock();
      return;
    }

    if (currentCount > prevCount) {
      if (areClocksHeld) {
        // Paused: the clocks keep their times until Resume.
      } else if (!clock.isRunning && clock.timeControl.type !== "none") {
        clock.startClock(sessionState.turn);
      } else if (clock.isRunning) {
        clock.switchTurn();
      }

      // Play audio feedback for new move
      const latestMove = sessionState.moveHistory[currentCount - 1];
      if (latestMove) {
        if (sessionState.isGameOver) {
          if (
            sessionState.status.state === "checkmate" ||
            sessionState.status.winner
          ) {
            soundService.play("gameOver");
          } else {
            soundService.play("draw");
          }
        } else if (
          latestMove.isCheck ||
          latestMove.isCheckmate ||
          sessionState.status.isCheck
        ) {
          soundService.play("check");
        } else if (latestMove.promotion) {
          soundService.play("promotion");
        } else if (
          latestMove.san === "O-O" ||
          latestMove.san === "O-O-O" ||
          latestMove.isCastling
        ) {
          soundService.play("castle");
        } else if (latestMove.captured || latestMove.isEnPassant) {
          soundService.play("capture");
        } else {
          soundService.play("move");
        }
      }
    } else if (currentCount === 0 && prevCount > 0) {
      clock.resetClock(sessionState.timeControl);
    }
  }, [
    sessionState.moveHistory,
    sessionState.isGameOver,
    sessionState.turn,
    sessionState.timeControl,
    sessionState.status,
    clock,
    areClocksHeld,
  ]);

  // Automatically keep lastMove in sync with authoritative session move history
  useEffect(() => {
    const history = sessionState.moveHistory;
    const last = history[history.length - 1];
    if (last) {
      setLastMove({
        from: last.from,
        to: last.to,
        isCapture: Boolean(last.captured || last.isEnPassant),
        san: last.san,
      });
    } else {
      resetLastMove();
    }
  }, [sessionState.moveHistory, setLastMove, resetLastMove]);

  // Screen readers hear the computer's move, as they hear the player's own.
  // Not in a game between computers at full speed, four moves a second.
  const isTooFastToSpeak = isEngineVsEngine && enginePlaybackSpeed === "fast";
  const spokenRef = useRef({
    gameId: sessionState.id,
    moves: sessionState.moveHistory.length,
  });
  useEffect(() => {
    const { id, moveHistory, players } = sessionState;
    const before = spokenRef.current;
    spokenRef.current = { gameId: id, moves: moveHistory.length };
    // A resumed, imported or opened game says so itself.
    if (before.gameId !== id || moveHistory.length !== before.moves + 1) return;
    const last = moveHistory[moveHistory.length - 1];
    if (!last || isTooFastToSpeak) return;
    if (players[last.piece.color].type === "engine") {
      setAnnouncement(describeMove(last));
    }
  }, [sessionState, isTooFastToSpeak, setAnnouncement]);

  const {
    isRecoveryModalOpen,
    recoverableGame,
    continueGame,
    discardGame,
    clearSavedGame,
    dismissModal: dismissRecoveryModal,
    saveNow,
  } = useGameRecovery({
    savesSparingly: getPhone() !== null,
    persistenceService: activePersistenceService,
    sessionController,
    sessionState,
    clock,
    orientation,
    setOrientation,
    onGameRestored: (restoredSnapshot) => {
      const isRecoveredEngineGame =
        restoredSnapshot.mode === "engine_vs_engine";
      // A recovered engine game waits for Resume, so the app never starts
      // using the CPU on its own.
      setIsEnginePlaybackPaused(isRecoveredEngineGame);
      handlePromotionCancel();
      clearSelection(false);
      resetLastMove();
      setIsDrawOfferModalOpen(false);
      setHasDismissedResultModal(false);
      endPuzzle();
      setAnnouncement(
        `Previous game resumed: ${restoredSnapshot.players.w.name} vs ${restoredSnapshot.players.b.name}.`
      );
    },
  });

  // --- Move history review (read-only historical preview) ---
  // The review is keyed to the exact history it was opened on. Any change to the
  // authoritative history (new move, undo, import, reset) invalidates it, so the
  // board deterministically returns to the live position.
  const moveCount = sessionState.moveHistory.length;
  const latestHistoryFen =
    sessionState.moveHistory[moveCount - 1]?.afterFen ?? "";
  const historyKey = `${sessionState.id}|${moveCount}|${latestHistoryFen}`;
  const [historyReview, setHistoryReview] = useState<{
    readonly key: string;
    readonly ply: number;
  } | null>(null);
  const reviewPlyIndex =
    historyReview !== null &&
    historyReview.key === historyKey &&
    historyReview.ply < moveCount - 1
      ? historyReview.ply
      : null;
  // A side line from an imported PGN shown on the read-only board.
  const [sideLineView, setSideLineView] = useState<{
    readonly key: string;
    readonly path: string;
    readonly node: CheckedPgnMoveNode;
    readonly label: string;
  } | null>(null);
  // Set while "Try a move" is on, keyed like the review.
  const [exploreKey, setExploreKey] = useState<string | null>(null);
  const pgnAnnotations = sessionState.pgnAnnotations;
  const activeSideLine =
    sideLineView !== null &&
    sideLineView.key === historyKey &&
    pgnAnnotations !== undefined
      ? sideLineView
      : null;
  const annotationsByMove = useMemo(
    () => (pgnAnnotations ? annotationsByPly(pgnAnnotations) : undefined),
    [pgnAnnotations]
  );
  const isReviewingHistory = reviewPlyIndex !== null || activeSideLine !== null;
  // Stepping back through an imported game shows its recorded clock times.
  const reviewClocks = useMemo(
    () =>
      reviewPlyIndex !== null &&
      activeSideLine === null &&
      pgnAnnotations !== undefined
        ? pgnClocksAt(
            pgnAnnotations.moves,
            sessionState.moveHistory,
            reviewPlyIndex
          )
        : null,
    [reviewPlyIndex, activeSideLine, pgnAnnotations, sessionState.moveHistory]
  );

  const reviewSnapshot = useMemo(
    () =>
      activeSideLine !== null
        ? sideLineSnapshot(activeSideLine.node)
        : reviewPlyIndex !== null
          ? derivePositionAtPly(
              sessionState.moveHistory,
              undefined,
              reviewPlyIndex
            )
          : null,
    [activeSideLine, reviewPlyIndex, sessionState.moveHistory]
  );

  // Whole-game analysis needs the engine to itself: only once the game is
  // over, or in a game with no engine opponent.
  const canAnalyzeGame =
    sessionState.moveHistory.length > 0 &&
    !isEngineTurn &&
    !isEngineThinking &&
    !isPuzzleActive &&
    (sessionState.isGameOver || sessionState.mode === "human_vs_human");
  const gameAnalysis = useGameAnalysis({
    moveHistory: sessionState.moveHistory,
    available: canAnalyzeGame && !isAway,
  });

  // An imported PGN with an evaluation on every move has its review built in.
  const pgnReport = useMemo(
    () =>
      pgnAnnotations
        ? pgnEvalReport(sessionState.moveHistory, pgnAnnotations.moves)
        : null,
    [pgnAnnotations, sessionState.moveHistory]
  );
  const showPgnReport = gameAnalysis.status === "idle" && pgnReport !== null;

  const analysisReport = gameAnalysis.report;
  const analysisEvals = useMemo(
    () => (analysisReport ? reportPgnEvals(analysisReport) : undefined),
    [analysisReport]
  );
  const analysisMarks = useMemo(
    () => (analysisReport ? reportPgnMarks(analysisReport) : undefined),
    [analysisReport]
  );
  const moveMarks = useMemo(
    () => (analysisReport ? moveQualityMarks(analysisReport) : undefined),
    [analysisReport]
  );

  // Move hints (P13-S38): in the user's own games, on the live position, on
  // a human's turn. The reason a hint is not possible is the button's tooltip.
  const isHintGame =
    settings.hints &&
    !isEngineVsEngine &&
    !isPuzzleActive &&
    activeDrill === null;
  const hintDisabledReason: string | null = isClockWaiting
    ? "The clock is stopped: tap the board to go on."
    : !isHintGame
      ? null
      : sessionState.isGameOver
        ? "No hints: the game is over"
        : reviewSnapshot !== null
          ? "Hints are for the live position: go to the last move"
          : pendingPromotion
            ? "Choose the promotion piece first"
            : gameAnalysis.status === "running"
              ? "Wait for the game analysis to finish"
              : isEngineTurn ||
                  isEngineThinking ||
                  sessionState.players[sessionState.turn].type !== "human"
                ? "Wait for the computer's move"
                : null;
  const moveHint = useMoveHint({
    fen: sessionState.position.fen,
    sessionId: sessionState.id,
    available: isHintGame && hintDisabledReason === null,
    onShown: (shown) => {
      const side: Color = shown.fen.split(" ")[1] === "b" ? "b" : "w";
      sessionController.recordHint(side);
      const explained = explainMove({
        fen: shown.fen,
        moveUci: shown.moveUci,
        lines: shown.lines,
      });
      if (explained) {
        setAnnouncement(`Hint: ${explained.spoken}`);
      }
    },
    onFailed: () => {
      showToast("No hint this time: the engine did not answer.", {
        variant: "warning",
      });
    },
  });
  const hintExplanation = useMemo(
    () =>
      moveHint.hint
        ? explainMove({
            fen: moveHint.hint.fen,
            moveUci: moveHint.hint.moveUci,
            lines: moveHint.hint.lines,
          })
        : null,
    [moveHint.hint]
  );
  const hintMove = moveHint.hint ? uciToMoveInput(moveHint.hint.moveUci) : null;
  const hintArrow =
    hintMove && !blindfold.hidden
      ? { from: hintMove.from, to: hintMove.to }
      : null;

  const evaluation = usePositionEvaluation({
    fen: reviewSnapshot
      ? reviewSnapshot.position.fen
      : sessionState.position.fen,
    enabled:
      (settings.showEvalBar || settings.engineLines > 0) &&
      !isDrillInProgress &&
      !isPuzzleActive,
    paused:
      isEngineTurn ||
      isEngineThinking ||
      gameAnalysis.status === "running" ||
      moveHint.searching ||
      isAway,
    multiPv: Math.max(1, settings.engineLines),
  });

  const sideLineFens = useMemo(() => {
    if (activeSideLine === null || pgnAnnotations === undefined) {
      return undefined;
    }
    return sideLinePathNodes(pgnAnnotations, activeSideLine.path)?.map(
      (node) => node.fenAfter
    );
  }, [activeSideLine, pgnAnnotations]);

  const openingClassification = useOpeningClassification({
    moveHistory: sessionState.moveHistory,
    activePlyIndex: reviewPlyIndex ?? undefined,
    positionFens: sideLineFens,
  });

  // Game library (P13-S39): a game played here is saved once when it ends,
  // from the live session. Imported or reopened games, puzzles and drills
  // are not saved; Computer vs Computer only when the setting says so.
  const liveOpening = useOpeningClassification({
    moveHistory: sessionState.moveHistory,
  });
  const gameLibrary = useGameLibrary({ storage });
  const libraryHandledIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!sessionState.isGameOver) return;
    if (libraryHandledIdsRef.current.has(sessionState.id)) return;
    // Decided once, when the game ends: a setting changed afterwards does
    // not save a game that was not saved then.
    libraryHandledIdsRef.current.add(sessionState.id);
    if (
      !settings.saveToLibrary ||
      sessionState.imported ||
      isPuzzleActive ||
      activeDrill !== null ||
      (sessionState.mode === "engine_vs_engine" && !settings.libraryIncludeCvC)
    ) {
      return;
    }
    // A position loaded already finished is not a game played here.
    const ending = sessionState.status.state;
    const played =
      sessionState.moveHistory.length > 0 ||
      ending === "resigned" ||
      ending === "draw_agreement" ||
      ending === "timeout";
    if (!played) return;
    const entry = buildLibraryEntry(sessionState, {
      pgn: exportPgn(isOnPhone ? { Site: "ChessForge" } : {}),
      eco: liveOpening.opening?.eco,
      opening: liveOpening.opening?.name,
      now: Date.now(),
    });
    if (!entry) return;
    const message = librarySaveMessage(gameLibrary.saveFinishedGame(entry));
    if (message !== null) {
      showToast(message.text, { variant: message.variant, durationMs: 6000 });
    }
  }, [
    sessionState,
    settings.saveToLibrary,
    settings.libraryIncludeCvC,
    isPuzzleActive,
    activeDrill,
    exportPgn,
    isOnPhone,
    liveOpening.opening,
    gameLibrary,
    showToast,
  ]);

  const bookMoves = useBookMoves({
    fen: reviewSnapshot
      ? reviewSnapshot.position.fen
      : sessionState.position.fen,
    enabled: sessionState.variant !== "chess960",
  });

  const handleSelectHistoryPly = useCallback(
    (plyIndex: number) => {
      if (moveCount === 0) return;
      handlePromotionCancel();
      clearSelection(false);
      setSideLineView(null);
      if (plyIndex >= moveCount - 1) {
        setHistoryReview(null);
        setExploreKey(null);
        setAnnouncement("Showing the live position.");
        return;
      }
      const ply = Math.max(plyIndex, -1);
      setHistoryReview({ key: historyKey, ply });
      // Looking back during a running Computer vs Computer game pauses it:
      // the next engine move would otherwise return the board to the live
      // position (P13-S35). Resume goes back to the live position.
      const pausesPlayback =
        isEngineVsEngine && !isEnginePlaybackPaused && !sessionState.isGameOver;
      if (pausesPlayback) {
        setIsEnginePlaybackPaused(true);
        pauseClock();
      }
      const move = ply >= 0 ? sessionState.moveHistory[ply] : undefined;
      const review = move
        ? `Reviewing ply ${ply + 1} of ${moveCount}: ${move.san}. Board is read-only.`
        : "Reviewing the starting position. Board is read-only.";
      setAnnouncement(pausesPlayback ? `Game paused. ${review}` : review);
    },
    [
      moveCount,
      historyKey,
      sessionState.moveHistory,
      sessionState.isGameOver,
      isEngineVsEngine,
      isEnginePlaybackPaused,
      pauseClock,
      handlePromotionCancel,
      clearSelection,
      setAnnouncement,
    ]
  );

  const handleJumpToLive = useCallback(() => {
    setHistoryReview(null);
    setSideLineView(null);
    setExploreKey(null);
    setAnnouncement("Showing the live position.");
  }, [setAnnouncement]);

  const handleSelectSideLineMove = useCallback(
    (path: string, node: CheckedPgnMoveNode, label: string) => {
      handlePromotionCancel();
      clearSelection(false);
      setSideLineView({ key: historyKey, path, node, label });
      setAnnouncement(`Showing side line move ${label}. Board is read-only.`);
    },
    [historyKey, handlePromotionCancel, clearSelection, setAnnouncement]
  );

  // "Try a move": moves played on the board while reviewing go into the
  // game's move tree as side lines. The live game is not touched.
  const canExplore =
    reviewSnapshot !== null &&
    !isEngineThinking &&
    !isEngineTurn &&
    !isPuzzleActive;
  const isExploring = canExplore && exploreKey === historyKey;
  const exploreFen = reviewSnapshot?.position.fen ?? sessionState.position.fen;
  const exploreGame = useMemo(
    () => createAdapterForFen(exploreFen),
    [exploreFen]
  );
  const exploreAnchor = useMemo<SideLineAnchor | null>(
    () =>
      activeSideLine !== null
        ? { kind: "side", path: activeSideLine.path }
        : reviewPlyIndex !== null
          ? { kind: "main", ply: reviewPlyIndex }
          : null,
    [activeSideLine, reviewPlyIndex]
  );

  const handleExploreMove = useCallback(
    (move: Move) => {
      if (exploreAnchor === null) return;
      const added = sessionController.addSideLineMove(exploreAnchor, {
        from: move.from,
        to: move.to,
        ...(move.promotion ? { promotion: move.promotion } : {}),
      });
      if (!added.success) {
        setAnnouncement(added.error.message);
        return;
      }
      const target = added.data;
      if (target.kind === "side") {
        const label = sideLineMoveLabel(target.node, true);
        setSideLineView({
          key: historyKey,
          path: target.path,
          node: target.node,
          label,
        });
        setAnnouncement(`Side line move ${label} added.`);
        return;
      }
      setSideLineView(null);
      if (target.ply >= moveCount - 1) {
        setHistoryReview(null);
        setExploreKey(null);
        setAnnouncement("That is the game's move. Showing the live position.");
      } else {
        setHistoryReview({ key: historyKey, ply: target.ply });
        setAnnouncement("That is the game's move.");
      }
    },
    [exploreAnchor, sessionController, historyKey, moveCount, setAnnouncement]
  );

  const explore = useBoardInteraction({
    game: exploreGame,
    onMoveExecuted: handleExploreMove,
    disabled: !isExploring,
  });

  const handleStartExplore = useCallback(() => {
    setExploreKey(historyKey);
    setAnnouncement(
      "Play a move on the board to add it as a side line. The game is not changed."
    );
  }, [historyKey, setAnnouncement]);

  const handleStopExplore = useCallback(() => {
    setExploreKey(null);
    explore.clearSelection(false);
  }, [explore]);

  const [isDeleteSideLineOpen, setIsDeleteSideLineOpen] = useState(false);
  const handleConfirmDeleteSideLine = useCallback(() => {
    setIsDeleteSideLineOpen(false);
    if (activeSideLine === null) return;
    const deleted = sessionController.deleteSideLine(activeSideLine.path);
    if (!deleted.success) {
      setAnnouncement(deleted.error.message);
      return;
    }
    explore.clearSelection(false);
    const target = deleted.data;
    if (target.kind === "side") {
      const label = sideLineMoveLabel(target.node, true);
      setSideLineView({
        key: historyKey,
        path: target.path,
        node: target.node,
        label,
      });
      setAnnouncement(`Side line deleted. Showing ${label}.`);
      return;
    }
    setSideLineView(null);
    if (target.ply >= moveCount - 1) {
      setHistoryReview(null);
      setExploreKey(null);
      setAnnouncement("Side line deleted. Showing the live position.");
    } else {
      setHistoryReview({ key: historyKey, ply: target.ply });
      setAnnouncement("Side line deleted.");
    }
  }, [
    activeSideLine,
    sessionController,
    explore,
    historyKey,
    moveCount,
    setAnnouncement,
  ]);

  // Arrows and highlights that an imported PGN comment draws for the shown move.
  const shownMoveDrawings = useMemo(() => {
    if (isExploring) return null;
    const comment =
      activeSideLine !== null
        ? activeSideLine.node.comment
        : pgnAnnotations?.moves[reviewPlyIndex ?? moveCount - 1]?.comment;
    const drawings = pgnCommentDrawings(comment);
    return drawings.arrows.length > 0 || drawings.highlights.length > 0
      ? drawings
      : null;
  }, [isExploring, activeSideLine, pgnAnnotations, reviewPlyIndex, moveCount]);

  // A puzzle hint highlights the square of the piece to move, on the live
  // position only.
  const hintSquare =
    reviewSnapshot === null ? (puzzleRun?.hintSquare ?? null) : null;
  const puzzleHintDrawings = useMemo<PgnDrawings | null>(
    () =>
      hintSquare !== null
        ? { arrows: [], highlights: [{ square: hintSquare, color: "green" }] }
        : null,
    [hintSquare]
  );

  // The move whose comment is being edited.
  const [commentEdit, setCommentEdit] = useState<{
    readonly at: SideLineAnchor;
    readonly label: string;
    readonly comment: string;
    /** The stored comment, with any PGN commands such as `[%clk]` or `[%cal]`. */
    readonly rawComment: string | undefined;
    readonly mark: MoveMarkNag | null;
  } | null>(null);
  // Why the last save of the open comment dialog was refused, if it was.
  const [commentError, setCommentError] = useState<string | null>(null);
  const commentableMove = useMemo<{
    readonly at: SideLineAnchor;
    readonly label: string;
    readonly comment: string;
    /** The stored comment, with any PGN commands such as `[%clk]` or `[%cal]`. */
    readonly rawComment: string | undefined;
    readonly mark: MoveMarkNag | null;
  } | null>(() => {
    if (activeSideLine !== null) {
      return {
        at: { kind: "side", path: activeSideLine.path },
        label: activeSideLine.label,
        comment: pgnCommentText(activeSideLine.node.comment) ?? "",
        rawComment: activeSideLine.node.comment,
        mark: moveMarkNagOf(activeSideLine.node),
      };
    }
    if (reviewPlyIndex === null || reviewPlyIndex < 0) return null;
    const move = sessionState.moveHistory[reviewPlyIndex];
    if (!move) return null;
    const mainNode = pgnAnnotations?.moves[reviewPlyIndex];
    return {
      at: { kind: "main", ply: reviewPlyIndex },
      label: sideLineMoveLabel(nodeFromMove(move), true),
      comment: pgnCommentText(mainNode?.comment) ?? "",
      rawComment: mainNode?.comment,
      mark: mainNode ? moveMarkNagOf(mainNode) : null,
    };
  }, [
    activeSideLine,
    reviewPlyIndex,
    sessionState.moveHistory,
    pgnAnnotations,
  ]);

  const handleSaveComment = useCallback(
    (comment: string, mark: MoveMarkNag | null) => {
      if (commentEdit === null) return;
      const saved = sessionController.annotateMove(commentEdit.at, {
        comment: replacePgnCommentText(commentEdit.rawComment, comment) ?? "",
        mark,
      });
      if (!saved.success) {
        // Keep the dialog open with the player's draft so nothing they typed is lost.
        setCommentError(saved.error.message);
        setAnnouncement(saved.error.message);
        return;
      }
      setCommentEdit(null);
      setCommentError(null);
      if (commentEdit.at.kind === "side") {
        const path = commentEdit.at.path;
        setSideLineView((view) =>
          view !== null && view.path === path
            ? { ...view, node: saved.data }
            : view
        );
      }
      setAnnouncement(`Annotation saved on ${commentEdit.label}.`);
    },
    [commentEdit, sessionController, setAnnouncement]
  );

  const canStepSideLineForward = useMemo(
    () =>
      activeSideLine !== null &&
      pgnAnnotations !== undefined &&
      sideLineStep(pgnAnnotations, activeSideLine.path, 1) !== null,
    [activeSideLine, pgnAnnotations]
  );

  const handleSideLineStep = useCallback(
    (direction: -1 | 1) => {
      if (activeSideLine === null || pgnAnnotations === undefined) return;
      const target = sideLineStep(
        pgnAnnotations,
        activeSideLine.path,
        direction
      );
      if (target === null) return;
      handlePromotionCancel();
      clearSelection(false);
      explore.clearSelection(false);
      if (target.kind === "side") {
        const label = sideLineMoveLabel(target.node, true);
        setSideLineView({
          key: historyKey,
          path: target.path,
          node: target.node,
          label,
        });
        setAnnouncement(`Showing side line move ${label}.`);
        return;
      }
      setSideLineView(null);
      if (target.ply >= moveCount - 1) {
        setHistoryReview(null);
        setExploreKey(null);
        setAnnouncement("Showing the live position.");
      } else {
        setHistoryReview({ key: historyKey, ply: target.ply });
        setAnnouncement(
          target.ply < 0
            ? "Reviewing the starting position."
            : `Reviewing ply ${target.ply + 1} of ${moveCount}.`
        );
      }
    },
    [
      activeSideLine,
      pgnAnnotations,
      handlePromotionCancel,
      clearSelection,
      explore,
      historyKey,
      moveCount,
      setAnnouncement,
    ]
  );

  const handleExitSideLine = useCallback(() => {
    setSideLineView(null);
    setAnnouncement(
      reviewPlyIndex === null
        ? "Back to the live position."
        : "Back to the game."
    );
  }, [reviewPlyIndex, setAnnouncement]);

  // When a new move lands (e.g. the engine replies) while the user is reviewing,
  // the review is dropped automatically; tell the user why the board changed.
  const activeReviewRef = useRef<{ key: string; ply: number } | null>(null);
  const latestMoveRef = useRef(sessionState.moveHistory[moveCount - 1]);
  useEffect(() => {
    latestMoveRef.current = sessionState.moveHistory[moveCount - 1];
  }, [sessionState.moveHistory, moveCount]);
  const prevHistoryRef = useRef<{ key: string; count: number }>({
    key: historyKey,
    count: moveCount,
  });
  useEffect(() => {
    const prev = prevHistoryRef.current;
    prevHistoryRef.current = { key: historyKey, count: moveCount };
    if (prev.key === historyKey) return;
    const active = activeReviewRef.current;
    if (active && active.key === prev.key && moveCount > prev.count) {
      const played = latestMoveRef.current;
      setAnnouncement(
        `${played ? describeMove(played) : "A new move was played."} Returned to the live position.`
      );
      showToast("New move played. Back to the live position.", {
        variant: "info",
      });
    }
  }, [historyKey, moveCount, setAnnouncement, showToast]);
  useEffect(() => {
    activeReviewRef.current = historyReview;
  }, [historyReview]);

  // Playing the shown side line as the game. Not against the computer, which
  // would answer at once, and not once the game is over.
  const canPromoteSideLine =
    activeSideLine !== null &&
    !isExploring &&
    sessionState.mode === "human_vs_human" &&
    !sessionState.isGameOver;
  const handlePromoteSideLine = useCallback(() => {
    if (activeSideLine === null) return;
    // The game changes on purpose: no "new move played" notice.
    activeReviewRef.current = null;
    const promoted = sessionController.promoteSideLine(activeSideLine.path);
    if (!promoted.success) {
      setAnnouncement(promoted.error.message);
      return;
    }
    const state = sessionController.getState();
    const count = state.moveHistory.length;
    const key = `${state.id}|${count}|${state.moveHistory[count - 1]?.afterFen ?? ""}`;
    setSideLineView(null);
    setHistoryReview(
      promoted.data >= count - 1 ? null : { key, ply: promoted.data }
    );
    setAnnouncement(
      `${activeSideLine.label} is now the game's move. The old moves are a side line.`
    );
  }, [activeSideLine, sessionController, setAnnouncement]);

  const position = sessionState.position;
  // A puzzle gives its result in the puzzle bar.
  const isResultModalOpen =
    sessionState.isGameOver && !hasDismissedResultModal && !isPuzzleActive;
  const showEvalBar =
    settings.showEvalBar && !isDrillInProgress && !isPuzzleActive;
  const showEngineLines =
    settings.engineLines > 0 && !isDrillInProgress && !isPuzzleActive;

  const toggleOrientation = () => {
    const next: BoardOrientation = orientation === "w" ? "b" : "w";
    const perspective = next === "w" ? "White" : "Black";
    setOrientation(next);
    setAnnouncement(`Board flipped to ${perspective} perspective.`);
    showToast(`Board flipped to ${perspective}`, { variant: "info" });
  };

  const handleOpenNewGame = () => {
    setNewGameInitialValues(undefined);
    setIsNewGameModalOpen(true);
  };

  const handleCloseNewGame = () => {
    setIsNewGameModalOpen(false);
  };

  const handlePauseEnginePlayback = () => {
    setIsEnginePlaybackPaused(true);
    // Time that ran out since the last tick still ends the game.
    clock.checkTimeout();
    clock.pauseClock();
    setAnnouncement("Game paused.");
  };

  const handleResumeEnginePlayback = () => {
    setIsEnginePlaybackPaused(false);
    // Resume continues from the live position, also after looking back.
    setHistoryReview(null);
    setSideLineView(null);
    setExploreKey(null);
    if (!sessionState.isGameOver) {
      if (clock.status === "paused") {
        clock.resumeClock();
      } else if (
        clock.status === "idle" &&
        sessionState.moveHistory.length > 0 &&
        clock.timeControl.type !== "none"
      ) {
        // Moves came in while paused and the clock was reset (an imported
        // PGN): the side to move's clock starts, as after a move.
        clock.startClock(sessionState.turn);
      }
    }
    setAnnouncement("Game resumed.");
  };

  const startNewSession = (resolved: ResolvedNewGameSession) => {
    void cancelThinking();
    setIsEnginePlaybackPaused(false);
    clearSavedGame();
    resetGame(resolved.config);
    clock.resetClock(resolved.config.timeControl);
    handlePromotionCancel();
    clearSelection(false);
    resetLastMove();
    setIsDrawOfferModalOpen(false);
    setHasDismissedResultModal(false);
    setOrientation(resolved.userOrientation);
  };

  const handleStartNewGame = (resolved: ResolvedNewGameSession) => {
    setDrillRun(null);
    endPuzzle();
    startNewSession(resolved);
    setAnnouncement(
      `New game started: ${resolved.config.players?.w.name ?? "White"} vs ${
        resolved.config.players?.b.name ?? "Black"
      }.`
    );
  };

  /**
   * Starts a drill as a new game against the computer from its position:
   * the user on the drill's side, the engine at full strength, untimed.
   */
  const startDrill = (drill: EndgameDrill) => {
    endPuzzle();
    startNewSession(
      resolveNewGameSession({
        mode: "human_vs_engine",
        player1Name: "You",
        player2Name: "Stockfish",
        player1Color: drill.userSide,
        initialFen: drill.fen,
        difficulty: DRILL_ENGINE_LEVEL,
        timeControl: DRILL_TIME_CONTROL,
      })
    );
    setDrillRun({ drill, sessionId: sessionController.getState().id });
    setIsEndgameTrainerOpen(false);
    setIsRestartModalOpen(false);
    setIsResignModalOpen(false);
    setAnnouncement(
      `Drill started: ${drill.name}. ${drill.objective}. You play ${
        drill.userSide === "w" ? "White" : "Black"
      }.`
    );
  };

  // An engine error stays: the ordinary game's banner then offers Restart
  // Engine and Continue as Two Players.
  const handleExitDrill = () => {
    setDrillRun(null);
    setAnnouncement("Drill ended. The game carries on as an ordinary game.");
  };

  // Stable, so the dialog's focus trap is set up once per opening.
  const closeEndgameTrainer = useCallback(
    () => setIsEndgameTrainerOpen(false),
    []
  );

  const handleOpenEndgameTrainer = () => {
    setSolvedDrillIds(loadSolvedDrills(activePersistenceService));
    setIsEndgameTrainerOpen(true);
  };

  const drillAfterThis = activeDrill
    ? nextDrill(endgameDrills, activeDrill)
    : undefined;

  /**
   * Starts a puzzle as a new untimed game between two people from its FEN,
   * with the board facing the side that solves. The app then plays the other
   * side's first move.
   */
  const startPuzzle = (puzzle: Puzzle, isDaily: boolean) => {
    // The set is loaded without replaying every line, so this one is checked
    // here; a puzzle that cannot be played is not started.
    if (!isPuzzleLineLegal(puzzle.fen, puzzle.moves)) {
      setAnnouncement(`Puzzle ${puzzle.id} could not be started.`);
      showToast("This puzzle could not be started");
      return;
    }
    const solver = solverColor(puzzle);
    setDrillRun(null);
    startNewSession(
      resolveNewGameSession({
        mode: "human_vs_human",
        player1Name: "You",
        player2Name: "Puzzle",
        player1Color: solver,
        initialFen: puzzle.fen,
        timeControl: DRILL_TIME_CONTROL,
      })
    );
    puzzleRunner.begin(puzzle, sessionController.getState().id, isDaily);
    setIsPuzzlesOpen(false);
    setIsRestartModalOpen(false);
    setIsResignModalOpen(false);
    setAnnouncement(
      `Puzzle ${puzzle.id} started. You play ${
        solver === "w" ? "White" : "Black"
      }: find the best move after the other side's move.`
    );
  };

  const handleOpenPuzzles = () => {
    puzzleRunner.reloadProgress();
    setPuzzleToday(new Date());
    setIsPuzzlesOpen(true);
    if (puzzleList === null) {
      setPuzzleLoadFailed(false);
      loadPuzzles()
        .then((loaded) => setPuzzleList(loaded))
        .catch(() => setPuzzleLoadFailed(true));
    }
  };

  // Stable, so the dialog's focus trap is set up once per opening.
  const closePuzzles = useCallback(() => setIsPuzzlesOpen(false), []);

  const startPracticePuzzle = (avoidId?: string) => {
    const puzzle =
      puzzleList !== null
        ? pickPracticePuzzle(
            puzzleList,
            puzzleFilter,
            puzzleRunner.progress,
            puzzleRandom,
            avoidId
          )
        : null;
    if (puzzle === null) {
      setAnnouncement("No puzzle matches the chosen difficulty and theme.");
      handleOpenPuzzles();
      return;
    }
    startPuzzle(puzzle, false);
  };

  // The app plays the rest of the line, so a promotion the user had begun
  // choosing is dropped: picking it later would play a move out of turn.
  const handleShowSolution = () => {
    handlePromotionCancel();
    puzzleRunner.revealSolution();
  };

  const handleExitPuzzle = () => {
    // A puzzle that ended the game keeps its result in the bar it leaves:
    // the result dialog does not open for it.
    if (sessionState.isGameOver) setHasDismissedResultModal(true);
    endPuzzle();
    setAnnouncement("Puzzle ended. The position stays as an ordinary game.");
  };

  const handleLoadFen = useCallback(
    (fen: string) => {
      void cancelThinking();
      const res = loadFen(fen);
      if (res.success) {
        // A loaded position keeps the session: it ends any drill or puzzle.
        setDrillRun(null);
        endPuzzle();
        // The search was cancelled; a position loaded as it was is still a
        // new turn for an engine to move.
        restartTurn();
        handlePromotionCancel();
        clearSelection(false);
        resetLastMove();
        clock.resetClock(sessionState.timeControl);
        setIsRestartModalOpen(false);
        setIsDrawOfferModalOpen(false);
        setIsResignModalOpen(false);
        setHasDismissedResultModal(false);
        setAnnouncement("Position loaded from FEN.");
        showToast("Position loaded");
      }
    },
    [
      showToast,
      cancelThinking,
      restartTurn,
      loadFen,
      endPuzzle,
      handlePromotionCancel,
      clearSelection,
      resetLastMove,
      clock,
      sessionState.timeControl,
      setAnnouncement,
    ]
  );

  const handleStartGameFromFen = useCallback(
    (fen: string) => {
      setNewGameInitialValues({
        mode: sessionState.mode,
        player1Name: sessionState.players.w.name,
        player2Name: sessionState.players.b.name,
        player1Color: orientation,
        initialFen: fen,
        timeControl: sessionState.timeControl,
        whiteDifficulty: sessionState.players.w.difficulty,
        blackDifficulty: sessionState.players.b.difficulty,
        whiteElo: sessionState.players.w.elo,
        blackElo: sessionState.players.b.elo,
        // Human vs Computer: the computer's own strength, not the default.
        ...(sessionState.mode === "human_vs_engine"
          ? {
              difficulty: (sessionState.players.w.type === "engine"
                ? sessionState.players.w
                : sessionState.players.b
              ).difficulty,
              elo: (sessionState.players.w.type === "engine"
                ? sessionState.players.w
                : sessionState.players.b
              ).elo,
            }
          : {}),
      });
      setIsNewGameModalOpen(true);
    },
    [
      sessionState.mode,
      sessionState.players,
      orientation,
      sessionState.timeControl,
    ]
  );

  const handleUndo = () => {
    // No Undo during a puzzle, from the button or its keyboard shortcut.
    if (
      sessionState.moveHistory.length === 0 ||
      sessionState.isGameOver ||
      isEngineVsEngine ||
      isPuzzleActive
    ) {
      return;
    }

    // While the clock waits the computer does not think, though it is its turn.
    if (isEngineThinking || (isClockWaiting && isEngineTurn)) {
      void cancelThinking();
      const res = undoMove();
      if (res.success) {
        handlePromotionCancel();
        clearSelection(false);
        setAnnouncement("Move undone. Position restored.");
      }
      return;
    }

    if (
      sessionState.mode === "human_vs_engine" &&
      sessionState.moveHistory.length >= 2
    ) {
      // Undo both the computer's response and the human's move
      undoMove();
      const res = undoMove();
      if (res.success) {
        handlePromotionCancel();
        clearSelection(false);
        setAnnouncement("Move undone. Position restored.");
      }
    } else {
      const res = undoMove();
      if (res.success) {
        handlePromotionCancel();
        clearSelection(false);
        setAnnouncement("Move undone. Position restored.");
      }
    }
  };

  const handleConfirmRestart = () => {
    if (activePuzzle) {
      // Restart plays the same puzzle again, as a replay.
      startPuzzle(activePuzzle.run.puzzle, activePuzzle.isDaily);
      return;
    }
    if (activeDrill) {
      // Restart, Try again and Rematch start the drill again from its
      // position, not from the standard start.
      startDrill(activeDrill);
      return;
    }
    void cancelThinking();
    setIsEnginePlaybackPaused(false);
    clearSavedGame();
    resetGame({
      mode: sessionState.mode,
      players: sessionState.players,
      timeControl: sessionState.timeControl,
    });
    clock.resetClock(sessionState.timeControl);
    handlePromotionCancel();
    clearSelection(false);
    resetLastMove();
    setIsRestartModalOpen(false);
    setIsDrawOfferModalOpen(false);
    setHasDismissedResultModal(false);
    setAnnouncement("Game restarted to initial position.");
  };

  const handleConfirmResign = () => {
    if (sessionState.isGameOver || isPuzzleActive) return;
    void cancelThinking();
    const resigningColor = resigningSide;
    const res = resign(resigningColor);
    if (res.success) {
      soundService.play("gameOver");
      handlePromotionCancel();
      clearSelection(false);
      setIsResignModalOpen(false);
      const resigningName =
        resigningColor === "w"
          ? sessionState.players.w.name
          : sessionState.players.b.name;
      const winningName =
        resigningColor === "w"
          ? sessionState.players.b.name
          : sessionState.players.w.name;
      setAnnouncement(
        `${resigningName} resigned. ${winningName} wins the game.`
      );
    }
  };

  const handleOfferDraw = () => {
    if (
      sessionState.isGameOver ||
      isEngineVsEngine ||
      isDrillInProgress ||
      isPuzzleActive
    ) {
      return;
    }
    setIsDrawOfferModalOpen(true);
  };

  const handleAcceptDraw = () => {
    // No draw by agreement with yourself during a drill.
    if (sessionState.isGameOver || isDrillInProgress || isPuzzleActive) return;
    const res = agreeDraw();
    if (res.success) {
      soundService.play("draw");
      handlePromotionCancel();
      clearSelection(false);
      setIsDrawOfferModalOpen(false);
      setHasDismissedResultModal(false);
      setAnnouncement("Draw agreed by mutual consent.");
    }
  };

  const handleDeclineDraw = () => {
    setIsDrawOfferModalOpen(false);
    const opponentName =
      sessionState.turn === "w"
        ? sessionState.players.b.name
        : sessionState.players.w.name;
    setAnnouncement(`${opponentName} declined the draw offer.`);
  };

  const handleImportPgn = useCallback(
    (
      pgn: string,
      options?: { updatePlayerNames?: boolean; fromLibrary?: boolean }
    ): boolean => {
      void cancelThinking();
      const res = importPgnGame(pgn, {
        ...(options?.updatePlayerNames !== undefined
          ? { updatePlayerNames: options.updatePlayerNames }
          : {}),
      });
      if (res.success) {
        setDrillRun(null);
        endPuzzle();
        handlePromotionCancel();
        clearSelection(false);
        resetLastMove();
        clock.resetClock(sessionState.timeControl);
        if (res.data.isGameOver) {
          clock.pauseClock();
        }
        setIsRestartModalOpen(false);
        setIsDrawOfferModalOpen(false);
        setIsResignModalOpen(false);
        setHasDismissedResultModal(false);
        setLibraryView(null);
        if (options?.fromLibrary) {
          setAnnouncement(
            `Game opened from your library: ${res.data.whiteName} vs ${res.data.blackName} (${res.data.moveCount} plies).`
          );
          showToast("Game opened from your library");
        } else {
          setAnnouncement(
            `Game imported: ${res.data.whiteName} vs ${res.data.blackName} (${res.data.moveCount} plies).`
          );
          showToast("PGN game imported");
        }
      }
      return res.success;
    },
    [
      showToast,
      cancelThinking,
      importPgnGame,
      endPuzzle,
      handlePromotionCancel,
      clearSelection,
      resetLastMove,
      clock,
      sessionState.timeControl,
      setAnnouncement,
    ]
  );

  // Game library (P13-S39).
  const openLibrary = useCallback(() => {
    gameLibrary.load();
    setIsLibraryOpen(true);
  }, [gameLibrary]);
  const closeLibrary = useCallback(() => setIsLibraryOpen(false), []);
  // A game, a puzzle or a drill in progress is asked about before a library
  // game replaces it (and its recovery save). Only the untouched board is
  // not: two players at the standard start with no move and no clock. A game
  // against the computer, a clock, a FEN or Chess960 start, or a paused
  // Computer vs Computer game counts even before its first move (Kira's
  // review of #116).
  const isUntouchedBoard =
    sessionState.moveHistory.length === 0 &&
    sessionState.mode === "human_vs_human" &&
    (sessionState.timeControl === undefined ||
      sessionState.timeControl.type === "none") &&
    exportFen() === STARTING_FEN;
  const isGameInProgress =
    (!sessionState.isGameOver && !isUntouchedBoard) ||
    isPuzzleActive ||
    activeDrill !== null;
  const openLibraryGame = (entry: LibraryEntry) => {
    setPendingLibraryGame(null);
    setIsLibraryOpen(false);
    if (handleImportPgn(entry.pgn, { fromLibrary: true })) {
      setLibraryView({
        sessionId: sessionController.getState().id,
        label: `${entry.players.w.name} vs ${entry.players.b.name}, ${new Date(
          entry.endedAt
        ).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })}`,
      });
    } else {
      showToast("This game could not be opened", { variant: "warning" });
    }
  };
  const requestOpenLibraryGame = (entry: LibraryEntry) => {
    if (isGameInProgress) {
      setPendingLibraryGame(entry);
    } else {
      openLibraryGame(entry);
    }
  };
  const handleLibraryStar = (entry: LibraryEntry, starred: boolean) => {
    if (!gameLibrary.star(entry.id, starred)) {
      showToast("The library could not be changed (storage error)", {
        variant: "warning",
      });
    }
  };
  const handleLibraryDelete = (entry: LibraryEntry) => {
    if (gameLibrary.remove(entry.id)) {
      showToast("Game deleted from your library");
    } else {
      showToast("The game could not be deleted (storage error)", {
        variant: "warning",
      });
    }
  };
  const reportExport = (exported: Promise<ExportOutcome>) => {
    void exported.then((outcome) => {
      if (outcome === "failed") {
        showToast("The file could not be exported", { variant: "warning" });
      }
    });
  };
  const handleLibraryExportGame = (entry: LibraryEntry) => {
    const exported = pgnFileService.exportPgnFile(
      pgnFileService.generateDefaultFilename(
        entry.players.w.name,
        entry.players.b.name,
        new Date(entry.endedAt)
      ),
      entry.pgn
    );
    reportExport(exported);
  };
  const handleLibraryExportShown = (entries: readonly LibraryEntry[]) => {
    const exported = pgnFileService.exportPgnFile(
      `chessforge-library-${localDay(Date.now())}.pgn`,
      entries.map((e) => e.pgn.trim()).join("\n\n") + "\n"
    );
    reportExport(exported);
  };
  const handleLibraryExportRaw = (raw: string) => {
    const exported = pgnFileService.exportTextFile(
      `chessforge-library-unreadable-${localDay(Date.now())}.json`,
      raw
    );
    reportExport(exported);
  };
  const handleLibraryStartNew = () => {
    if (!gameLibrary.startNew()) {
      showToast("A new library could not be started (storage error)", {
        variant: "warning",
      });
    }
  };
  // Close on the banner: the reopened game leaves the board for a new game.
  const closeLibraryGame = () => {
    setLibraryView(null);
    handleStartNewGame(
      resolveNewGameSession({
        mode: "human_vs_human",
        player1Name: "White",
        player2Name: "Black",
        player1Color: "w",
      })
    );
  };
  const libraryBanner =
    libraryView !== null && libraryView.sessionId === sessionState.id
      ? libraryView
      : null;

  const sideToMoveLabel =
    position.turn === "w" ? "White to move" : "Black to move";
  const turnLabel = isEngineThinking
    ? `${sessionState.players[position.turn].name} is thinking...`
    : isEngineVsEngine && isEnginePlaybackPaused && !sessionState.isGameOver
      ? `Paused · ${sideToMoveLabel}`
      : sideToMoveLabel;

  const topPlayer =
    orientation === "w" ? sessionState.players.b : sessionState.players.w;
  const bottomPlayer =
    orientation === "w" ? sessionState.players.w : sessionState.players.b;

  const topPlayerCaptures =
    orientation === "w"
      ? sessionState.capturedPieces.black
      : sessionState.capturedPieces.white;
  const bottomPlayerCaptures =
    orientation === "w"
      ? sessionState.capturedPieces.white
      : sessionState.capturedPieces.black;

  const materialBalance = calculateMaterialAdvantage(
    sessionState.capturedPieces
  );
  const topMaterialAdvantage =
    topPlayer.color === materialBalance.leader
      ? materialBalance.diff
      : undefined;
  const bottomMaterialAdvantage =
    bottomPlayer.color === materialBalance.leader
      ? materialBalance.diff
      : undefined;

  const activeResigningPlayer =
    resigningSide === "w"
      ? sessionState.players.w.name
      : sessionState.players.b.name;
  const activeWinningPlayer =
    resigningSide === "w"
      ? sessionState.players.b.name
      : sessionState.players.w.name;
  const resigningColorLabel = resigningSide === "w" ? "White" : "Black";

  const offeringPlayerName =
    sessionState.turn === "w"
      ? sessionState.players.w.name
      : sessionState.players.b.name;
  const targetPlayerName =
    sessionState.turn === "w"
      ? sessionState.players.b.name
      : sessionState.players.w.name;
  const offeringColorLabel = sessionState.turn === "w" ? "White" : "Black";

  const isDialogOpen =
    isNewGameModalOpen ||
    isRestartModalOpen ||
    isResignModalOpen ||
    isDrawOfferModalOpen ||
    isExportModalOpen ||
    isImportModalOpen ||
    isFenModalOpen ||
    isSettingsModalOpen ||
    isResultModalOpen ||
    isRecoveryModalOpen ||
    isShortcutsModalOpen ||
    isAboutModalOpen ||
    isTrainerOpen ||
    isEndgameTrainerOpen ||
    isPuzzlesOpen ||
    isLibraryOpen ||
    pendingLibraryGame !== null;
  // The phone's menu gives way to any dialog that opens by itself, such as
  // the result, and does not come back when a folding phone is opened.
  const isPhoneMenuShown = isPhone && isPhoneMenuOpen && !isDialogOpen;
  if (isPhoneMenuOpen && !isPhoneMenuShown) setIsPhoneMenuOpen(false);
  const isAnyModalOpen = isDialogOpen || isPhoneMenuShown;

  const isInCheck =
    gameStatus.isCheck &&
    gameStatus.state !== "checkmate" &&
    !gameStatus.isOver;
  const hasCriticalStatus =
    isInCheck ||
    gameStatus.state === "checkmate" ||
    gameStatus.state === "resigned" ||
    gameStatus.inDraw;

  // On a phone the full move list is below the first screen.
  const phoneScroll: ScrollBehavior =
    settings.reducedMotion || prefersReducedMotion ? "auto" : "smooth";
  // The focus goes along, for people who do not see the page scroll.
  const showMovesOnPhone = () => {
    sidebarRef.current?.focus({ preventScroll: true });
    sidebarRef.current?.scrollIntoView({ behavior: phoneScroll });
  };
  const showBoardOnPhone = () => {
    if (!isPhone) return;
    showMovesButtonRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: phoneScroll });
  };

  // The same parts for both layouts: beside the board on a desktop, around it
  // on a phone.
  const playbackBar = isEngineVsEngine && (
    <EnginePlaybackBar
      paused={isEnginePlaybackPaused}
      isGameOver={sessionState.isGameOver}
      speed={enginePlaybackSpeed}
      onPause={handlePauseEnginePlayback}
      onResume={handleResumeEnginePlayback}
      onSpeedChange={setEnginePlaybackSpeed}
    />
  );
  const libraryBannerBar = libraryBanner && (
    <div className="library-banner" role="status" data-testid="library-banner">
      <span>From your library: {libraryBanner.label}</span>
      <button
        type="button"
        className="btn-control"
        data-testid="btn-close-library-banner"
        onClick={closeLibraryGame}
        title="Close this game and start a new two-player game"
      >
        Close
      </button>
    </div>
  );
  const hintCard = hintExplanation && (
    <HintCard
      explanation={hintExplanation}
      explain={settings.explainHints}
      onDismiss={moveHint.clearHint}
    />
  );
  const engineLines = showEngineLines && (
    <EngineLinesPanel
      fen={
        reviewSnapshot ? reviewSnapshot.position.fen : sessionState.position.fen
      }
      lines={evaluation.lines}
      status={evaluation.status}
      lineCount={settings.engineLines}
    />
  );
  const dockProps: GameActionDockProps = {
    orientation: orientation,
    isGameOver: sessionState.isGameOver,
    canUndo: sessionState.moveHistory.length > 0,
    reducedMotion: settings.reducedMotion || prefersReducedMotion,
    activeResigningPlayer: activeResigningPlayer,
    targetPlayerName: targetPlayerName,
    onNewGame: handleOpenNewGame,
    onUndo: handleUndo,
    onOfferDraw: handleOfferDraw,
    onResign: () => setIsResignModalOpen(true),
    onFlipBoard: toggleOrientation,
    onRestart: () => setIsRestartModalOpen(true),
    onExportPgn: () => setIsExportModalOpen(true),
    onImportPgn: () => setIsImportModalOpen(true),
    onOpenFen: () => setIsFenModalOpen(true),
    onToggleMotion: () => {
      const nextMotion = !(settings.reducedMotion || prefersReducedMotion);
      toggleReducedMotion();
      setReducedMotion(nextMotion);
    },
    onViewResult: isPuzzleActive
      ? undefined
      : () => setHasDismissedResultModal(false),
    blindfold: blindfold.enabled,
    onToggleBlindfold: blindfold.toggle,
    onOpenTraining: () => setIsTrainerOpen(true),
    onOpenEndgameTraining: handleOpenEndgameTrainer,
    onOpenPuzzles: handleOpenPuzzles,
    onOpenLibrary: openLibrary,
    hidePlayerActions: isEngineVsEngine || isPuzzleActive,
    hideDrawOffer: isDrillInProgress,
    hint: isHintGame
      ? {
          onHint: moveHint.toggleHint,
          disabledReason: hintDisabledReason,
          searching: moveHint.searching,
          shown: moveHint.hint !== null,
          explanation:
            settings.explainHints && hintExplanation
              ? hintExplanation.sentences.join(" ")
              : null,
        }
      : undefined,
  };

  const engineReleaseRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const analysisStoppedRef = useRef<boolean>(false);
  const keepEngine = () => {
    if (engineReleaseRef.current) clearTimeout(engineReleaseRef.current);
    engineReleaseRef.current = null;
  };
  const handleLeaveApp = () => {
    setIsAway(true);
    if (isEngineVsEngine) {
      if (!isEnginePlaybackPaused && !sessionState.isGameOver) {
        handlePauseEnginePlayback();
      }
    } else if (clock.isRunning) {
      clock.checkTimeout();
      clock.pauseClock();
      setClockStoppedByLeaving(true);
    }
    if (moveHint.searching) moveHint.clearHint();
    analysisStoppedRef.current ||= gameAnalysis.status === "running";
    saveNow();
    keepEngine();
    engineReleaseRef.current = setTimeout(
      () => getSharedEngineService().release?.(),
      ENGINE_RELEASE_MS
    );
  };
  const handleReturnToApp = () => {
    keepEngine();
    setIsAway(false);
    if (analysisStoppedRef.current) {
      analysisStoppedRef.current = false;
      showToast("The analysis stopped when you left the app", {
        variant: "info",
      });
    }
  };
  const handleContinueClock = () => {
    setClockStoppedByLeaving(false);
    clock.resumeClock();
  };

  // Back closes the innermost thing first. At the board it leaves the app,
  // which keeps running.
  const handleBack = () => {
    if (isExploring && explore.pendingPromotion) {
      explore.handlePromotionCancel();
    } else if (pendingPromotion) {
      handlePromotionCancel();
    } else if (isRecoveryModalOpen) {
      // Closing the question would let the next game replace the saved one.
      getPhone()?.minimize();
    } else if (closeFrontDialog()) {
      // Closed as Escape does.
    } else if (isPhone && window.scrollY > 0) {
      showBoardOnPhone();
    } else if (moveHint.hint) {
      moveHint.clearHint();
    } else if (isExploring) {
      handleStopExplore();
    } else if (activeSideLine !== null) {
      handleExitSideLine();
    } else if (reviewPlyIndex !== null) {
      handleJumpToLive();
    } else if (isPuzzleActive || isDrillInProgress) {
      setIsLeaveTrainingOpen(true);
    } else {
      getPhone()?.minimize();
    }
  };
  usePhoneEvents({
    onBack: handleBack,
    onLeave: handleLeaveApp,
    onReturn: handleReturnToApp,
  });
  useScreenOn(clock.isRunning);

  useGlobalShortcuts({
    enabled: !isAnyModalOpen,
    onNewGame: handleOpenNewGame,
    onUndo: handleUndo,
    onHint: isHintGame ? moveHint.toggleHint : undefined,
    onFlipBoard: toggleOrientation,
    onOpenSettings: () => setIsSettingsModalOpen(true),
    onExportPgn: () => setIsExportModalOpen(true),
    onImportPgn: () => setIsImportModalOpen(true),
    onOpenFen: () => setIsFenModalOpen(true),
    onOpenLibrary: openLibrary,
    onOpenShortcuts: () => setIsShortcutsModalOpen(true),
    onEscape: () => {
      if (pendingPromotion) {
        handlePromotionCancel();
      } else if (selectedSquare) {
        clearSelection(true);
      } else if (moveHint.hint) {
        moveHint.clearHint();
      }
    },
  });

  return (
    <div
      className={`app-container${isPhone ? " app-container--phone" : ""}`}
      data-testid="chessforge-app"
      data-ui-theme={settings.uiTheme}
    >
      <a
        href="#main-chessboard"
        className="skip-link"
        data-testid="skip-to-board-link"
      >
        Skip to chessboard
      </a>
      {!isPhone && (
        <Header
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          onOpenShortcuts={() => setIsShortcutsModalOpen(true)}
          onOpenAbout={() => setIsAboutModalOpen(true)}
          onVersionTap={PhoneTestPage ? handleVersionTap : undefined}
        />
      )}
      <main className="main-content">
        <div
          className={`board-section${
            activeDrill || activePuzzle ? " board-section--training" : ""
          }${showEvalBar ? " board-section--eval" : ""}${
            showEngineLines && isReviewingHistory
              ? " board-section--studying"
              : ""
          }`}
          data-testid="board-section"
        >
          {isPhone && playbackBar}
          {isPhone && libraryBannerBar}
          {engineError && (
            <EngineErrorBanner
              error={engineError}
              onRestart={restartEngine}
              onFallback2P={continueAsTwoPlayers}
              onDismiss={clearError}
              onExitDrill={activeDrill ? handleExitDrill : undefined}
            />
          )}

          {activeDrill && (
            <DrillGoalBar
              drill={activeDrill}
              outcome={drillStatus}
              userMoves={drillUserMoves}
              onTryAgain={() => startDrill(activeDrill)}
              onExit={handleExitDrill}
            />
          )}

          {activePuzzle && (
            <PuzzleBar
              run={activePuzzle.run}
              title={activePuzzle.isDaily ? "Daily puzzle" : "Puzzle"}
              solverName={
                solverColor(activePuzzle.run.puzzle) === "w" ? "White" : "Black"
              }
              onHint={puzzleRunner.hint}
              onShowSolution={handleShowSolution}
              onNext={() => startPracticePuzzle(activePuzzle.run.puzzle.id)}
              onExit={handleExitPuzzle}
            />
          )}

          <div
            className={`board-status-bar ${
              hasCriticalStatus ? "board-status-bar--alert" : ""
            }${
              // On a phone a check shows on the player's panel and the board,
              // so that the board does not move under the finger.
              (hasCriticalStatus && !isInCheck) || isReviewingHistory
                ? ""
                : " board-status-bar--quiet"
            }`}
            data-testid="board-status-bar"
          >
            <div className="status-group">
              <span
                className="turn-badge"
                data-testid="turn-indicator"
                data-turn={position.turn}
              >
                {turnLabel}
              </span>
              {gameStatus.isCheck &&
                gameStatus.state !== "checkmate" &&
                !gameStatus.isOver && (
                  <span className="check-badge" data-testid="check-indicator">
                    Check!
                  </span>
                )}
              {gameStatus.state === "checkmate" && (
                <span className="check-badge" data-testid="checkmate-indicator">
                  Checkmate! {gameStatus.winner === "w" ? "White" : "Black"}{" "}
                  wins
                </span>
              )}
              {gameStatus.state === "resigned" && (
                <span
                  className="check-badge"
                  data-testid="resignation-indicator"
                >
                  {gameStatus.winner === "w"
                    ? sessionState.players.b.name
                    : sessionState.players.w.name}{" "}
                  Resigned ·{" "}
                  {gameStatus.winner === "w"
                    ? sessionState.players.w.name
                    : sessionState.players.b.name}{" "}
                  Wins
                </span>
              )}
              {gameStatus.inDraw && (
                <span className="check-badge" data-testid="draw-indicator">
                  Draw ({gameStatus.drawReason ?? "draw"})
                </span>
              )}
            </div>

            <div className="status-group">
              {activeSideLine !== null && (
                <span
                  className="history-review-indicator history-review-indicator--wrap"
                  data-testid="sideline-banner"
                >
                  Side line: {activeSideLine.label}
                  {commentableMove !== null && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-edit-comment"
                      onClick={() => setCommentEdit(commentableMove)}
                    >
                      Annotate
                    </button>
                  )}
                  {canExplore && !isExploring && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-explore-side-line"
                      onClick={handleStartExplore}
                    >
                      Try a move
                    </button>
                  )}
                  {isExploring && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-stop-explore"
                      onClick={handleStopExplore}
                    >
                      Stop trying moves
                    </button>
                  )}
                  <button
                    type="button"
                    className="history-review-indicator__live-btn"
                    data-testid="btn-exit-sideline"
                    onClick={handleExitSideLine}
                  >
                    Back to game
                  </button>
                  {canPromoteSideLine && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-promote-side-line"
                      onClick={handlePromoteSideLine}
                    >
                      Make main line
                    </button>
                  )}
                  <button
                    type="button"
                    className="history-review-indicator__live-btn"
                    data-testid="btn-delete-side-line"
                    onClick={() => setIsDeleteSideLineOpen(true)}
                  >
                    Delete from here
                  </button>
                </span>
              )}

              {activeSideLine === null && reviewPlyIndex !== null && (
                <span
                  className="history-review-indicator"
                  data-testid="history-review-banner"
                >
                  {reviewPlyIndex === -1
                    ? "Reviewing start position"
                    : `Reviewing ply ${(reviewPlyIndex ?? 0) + 1} of ${moveCount}`}
                  {commentableMove !== null && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-edit-comment"
                      onClick={() => setCommentEdit(commentableMove)}
                    >
                      Annotate
                    </button>
                  )}
                  {canExplore && !isExploring && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-explore-side-line"
                      onClick={handleStartExplore}
                    >
                      Try a move
                    </button>
                  )}
                  {isExploring && (
                    <button
                      type="button"
                      className="history-review-indicator__live-btn"
                      data-testid="btn-stop-explore"
                      onClick={handleStopExplore}
                    >
                      Stop trying moves
                    </button>
                  )}
                  <button
                    type="button"
                    className="history-review-indicator__live-btn"
                    data-testid="btn-jump-to-live"
                    onClick={handleJumpToLive}
                  >
                    Jump to Live
                  </button>
                </span>
              )}

              {!isReviewingHistory && lastMove && (
                <span
                  className="last-move-indicator"
                  data-testid="last-move-indicator"
                >
                  Last: {lastMove.from} → {lastMove.to}
                  {lastMove.san ? ` (${lastMove.san})` : ""}
                </span>
              )}

              {!isReviewingHistory && selectedSquare && (
                <span
                  className="selected-square-indicator"
                  data-testid="selected-square-indicator"
                >
                  Selected: {selectedSquare} ({legalDestinations.size} moves)
                </span>
              )}
            </div>
          </div>

          <PlayerPanel
            player={topPlayer}
            isTurn={
              sessionState.turn === topPlayer.color && !sessionState.isGameOver
            }
            isThinking={
              isEngineThinking &&
              sessionState.turn === topPlayer.color &&
              !sessionState.isGameOver
            }
            isCheck={
              sessionState.isCheck &&
              sessionState.turn === topPlayer.color &&
              !sessionState.isGameOver
            }
            capturedPieces={topPlayerCaptures}
            pieceSet={settings.pieceSet}
            materialAdvantage={topMaterialAdvantage}
            position="top"
            timeRemainingMs={
              reviewClocks
                ? reviewClocks[topPlayer.color]
                : topPlayer.color === "w"
                  ? clock.whiteRemainingMs
                  : clock.blackRemainingMs
            }
            isClockActive={
              reviewClocks === null &&
              clock.isRunning &&
              sessionState.turn === topPlayer.color &&
              !sessionState.isGameOver
            }
            timeControl={reviewClocks ? undefined : clock.timeControl}
            isGameOver={sessionState.isGameOver}
          />

          {blindfold.enabled && (
            <BlindfoldBar
              peeking={blindfold.peeking}
              onPeekChange={blindfold.setPeeking}
              onTurnOff={blindfold.disable}
            />
          )}

          <div
            className={`board-with-eval${
              showEvalBar ? " board-with-eval--active" : ""
            }`}
            data-testid="board-with-eval"
          >
            {showEvalBar && (
              <EvaluationBar
                score={evaluation.score}
                depth={evaluation.depth}
                status={evaluation.status}
                orientation={orientation}
                reducedMotion={settings.reducedMotion || prefersReducedMotion}
              />
            )}
            <Board
              id="main-chessboard"
              moveDrawings={
                puzzleHintDrawings ??
                (blindfold.hidden ? null : shownMoveDrawings)
              }
              hintArrow={hintArrow}
              className={blindfold.hidden ? "board--blindfold" : undefined}
              orientation={orientation}
              position={reviewSnapshot ? reviewSnapshot.position : position}
              selectedSquare={
                isExploring
                  ? explore.selectedSquare
                  : reviewSnapshot
                    ? null
                    : selectedSquare
              }
              focusedSquare={
                isExploring ? explore.focusedSquare : focusedSquare
              }
              legalDestinations={
                isExploring
                  ? explore.legalDestinations
                  : reviewSnapshot
                    ? null
                    : legalDestinations
              }
              lastMove={reviewSnapshot ? reviewSnapshot.lastMove : lastMove}
              checkSquare={
                reviewSnapshot ? reviewSnapshot.checkSquare : checkSquare
              }
              isCheckmate={reviewSnapshot ? false : isCheckmate}
              pendingPromotion={
                isExploring
                  ? explore.pendingPromotion
                  : reviewSnapshot
                    ? null
                    : pendingPromotion
              }
              onPromotionSelect={
                isExploring
                  ? explore.handlePromotionSelect
                  : handlePromotionSelect
              }
              onPromotionCancel={
                isExploring
                  ? explore.handlePromotionCancel
                  : handlePromotionCancel
              }
              onClearSelection={
                isExploring ? explore.clearSelection : clearSelection
              }
              announcement={announcement}
              theme={settings.boardTheme}
              pieceSet={settings.pieceSet}
              showCoordinates={settings.showCoordinates}
              coordinateStyle={settings.coordinateStyle}
              showLegalMoves={settings.showLegalMoves}
              showLastMove={settings.showLastMove}
              reducedMotion={settings.reducedMotion || prefersReducedMotion}
              disabled={
                isExploring
                  ? false
                  : isGameOver || isInputDisabled || isReviewingHistory
              }
              onSquareClick={
                isExploring ? explore.handleSquareClick : handleSquareClick
              }
              onPieceDrop={
                isExploring ? explore.handlePieceDrop : handlePieceDrop
              }
            />
            {isClockWaiting && (
              <ClockWaitNotice onContinue={handleContinueClock} />
            )}
          </div>

          <PlayerPanel
            player={bottomPlayer}
            isTurn={
              sessionState.turn === bottomPlayer.color &&
              !sessionState.isGameOver
            }
            isThinking={
              isEngineThinking &&
              sessionState.turn === bottomPlayer.color &&
              !sessionState.isGameOver
            }
            isCheck={
              sessionState.isCheck &&
              sessionState.turn === bottomPlayer.color &&
              !sessionState.isGameOver
            }
            capturedPieces={bottomPlayerCaptures}
            pieceSet={settings.pieceSet}
            materialAdvantage={bottomMaterialAdvantage}
            position="bottom"
            timeRemainingMs={
              reviewClocks
                ? reviewClocks[bottomPlayer.color]
                : bottomPlayer.color === "w"
                  ? clock.whiteRemainingMs
                  : clock.blackRemainingMs
            }
            isClockActive={
              reviewClocks === null &&
              clock.isRunning &&
              sessionState.turn === bottomPlayer.color &&
              !sessionState.isGameOver
            }
            timeControl={reviewClocks ? undefined : clock.timeControl}
            isGameOver={sessionState.isGameOver}
          />

          {isPhone && (
            <>
              {engineLines}
              <MoveStrip
                moveHistory={sessionState.moveHistory}
                activePlyIndex={reviewPlyIndex ?? undefined}
                onSelectMove={handleSelectHistoryPly}
                onJumpToLive={handleJumpToLive}
                activeSideLine={activeSideLine?.path}
                onSideLineStep={handleSideLineStep}
                canStepSideLineForward={canStepSideLineForward}
                onShowAll={showMovesOnPhone}
                showAllButtonRef={showMovesButtonRef}
                reducedMotion={settings.reducedMotion || prefersReducedMotion}
              />
              <div className="phone-bottom">
                {hintCard}
                <PhoneActionBar
                  canUndo={dockProps.canUndo}
                  isGameOver={dockProps.isGameOver}
                  hidePlayerActions={dockProps.hidePlayerActions}
                  hint={dockProps.hint}
                  onNewGame={dockProps.onNewGame}
                  onUndo={dockProps.onUndo}
                  onFlipBoard={dockProps.onFlipBoard}
                  onOpenMenu={() => setIsPhoneMenuOpen(true)}
                  menuButtonRef={phoneMenuButtonRef}
                />
              </div>
            </>
          )}
        </div>

        <div
          ref={sidebarRef}
          className="sidebar-section"
          data-testid="sidebar-section"
          tabIndex={isPhone ? -1 : undefined}
          role={isPhone ? "group" : undefined}
          aria-label={isPhone ? "All moves and analysis" : undefined}
        >
          {!isPhone && (
            <>
              {playbackBar}
              {libraryBannerBar}
              <GameActionDock {...dockProps} />
              {hintCard}
              {engineLines}
            </>
          )}

          <MoveHistoryPanel
            moveHistory={sessionState.moveHistory}
            capturedPieces={sessionState.capturedPieces}
            pieceSet={settings.pieceSet}
            players={sessionState.players}
            activePlyIndex={reviewPlyIndex ?? undefined}
            onSelectMove={handleSelectHistoryPly}
            onMoveTapped={showBoardOnPhone}
            onJumpToLive={handleJumpToLive}
            opening={openingClassification.opening}
            bookMoves={bookMoves}
            moveMarks={moveMarks}
            annotations={annotationsByMove}
            activeSideLine={activeSideLine?.path}
            onSelectSideLineMove={(path, node, label) => {
              handleSelectSideLineMove(path, node, label);
              showBoardOnPhone();
            }}
            onSideLineStep={handleSideLineStep}
            canStepSideLineForward={canStepSideLineForward}
            reducedMotion={settings.reducedMotion || prefersReducedMotion}
          />

          {canAnalyzeGame && (
            <GameAnalysisPanel
              status={showPgnReport ? "done" : gameAnalysis.status}
              analysed={gameAnalysis.analysed}
              total={gameAnalysis.total}
              report={showPgnReport ? pgnReport : gameAnalysis.report}
              source={showPgnReport ? "pgn" : "engine"}
              whiteName={sessionState.players.w.name}
              blackName={sessionState.players.b.name}
              activePlyIndex={reviewPlyIndex ?? undefined}
              onStart={gameAnalysis.start}
              onCancel={gameAnalysis.cancel}
              onSelectPly={(ply) => {
                handleSelectHistoryPly(ply);
                showBoardOnPhone();
              }}
            />
          )}
        </div>

        <NewGameModal
          isOpen={isNewGameModalOpen}
          onClose={handleCloseNewGame}
          onStartGame={handleStartNewGame}
          initialValues={
            newGameInitialValues ?? {
              mode: sessionState.mode,
              player1Name: sessionState.players.w.name,
              player2Name: sessionState.players.b.name,
              player1Color: orientation,
            }
          }
        />

        {commentEdit !== null && (
          <MoveCommentModal
            moveLabel={commentEdit.label}
            initialComment={commentEdit.comment}
            initialMark={commentEdit.mark}
            saveError={commentError}
            onSave={handleSaveComment}
            onCancel={() => {
              setCommentEdit(null);
              setCommentError(null);
            }}
          />
        )}

        <LibraryModal
          isOpen={isLibraryOpen}
          state={gameLibrary.state}
          onClose={closeLibrary}
          onOpenGame={requestOpenLibraryGame}
          onStar={handleLibraryStar}
          onDelete={handleLibraryDelete}
          onExportGame={handleLibraryExportGame}
          onExportShown={handleLibraryExportShown}
          onExportRaw={handleLibraryExportRaw}
          onStartNew={handleLibraryStartNew}
        />

        <ConfirmationModal
          isOpen={pendingLibraryGame !== null}
          title="Open this game from your library?"
          message="The game on the board is still in progress. Opening a library game replaces it, and it will no longer be offered when the app restarts."
          confirmLabel="Open game"
          cancelLabel="Keep playing"
          variant="warning"
          dialogTestId="library-open-confirm-modal"
          confirmTestId="btn-confirm-library-open"
          cancelTestId="btn-cancel-library-open"
          onConfirm={() => {
            if (pendingLibraryGame) openLibraryGame(pendingLibraryGame);
          }}
          onCancel={() => setPendingLibraryGame(null)}
        />

        <ConfirmationModal
          isOpen={isDeleteSideLineOpen && activeSideLine !== null}
          title="Delete side line?"
          message={`This removes ${activeSideLine?.label ?? "this move"} and every move after it in this side line, with any lines branching from them. The game's own moves are not changed.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          variant="danger"
          dialogTestId="delete-side-line-modal"
          confirmTestId="btn-confirm-delete-side-line"
          cancelTestId="btn-cancel-delete-side-line"
          onConfirm={handleConfirmDeleteSideLine}
          onCancel={() => setIsDeleteSideLineOpen(false)}
        />

        <ConfirmationModal
          isOpen={isLeaveTrainingOpen && (isPuzzleActive || isDrillInProgress)}
          title={isPuzzleActive ? "Leave the puzzle?" : "End the drill?"}
          message="The position stays on the board as an ordinary game."
          confirmLabel={isPuzzleActive ? "Leave" : "End drill"}
          cancelLabel="Stay"
          variant="warning"
          dialogTestId="leave-training-modal"
          confirmTestId="btn-confirm-leave-training"
          cancelTestId="btn-cancel-leave-training"
          onConfirm={() => {
            setIsLeaveTrainingOpen(false);
            if (isPuzzleActive) handleExitPuzzle();
            else handleExitDrill();
          }}
          onCancel={() => setIsLeaveTrainingOpen(false)}
        />

        <ConfirmationModal
          isOpen={isRestartModalOpen}
          title="Restart Game?"
          message="Are you sure you want to restart the current game? All move history and captured pieces will be reset to the starting position."
          confirmLabel="Restart Game"
          cancelLabel="Cancel"
          variant="warning"
          dialogTestId="restart-confirm-modal"
          confirmTestId="btn-confirm-restart"
          cancelTestId="btn-cancel-restart"
          onConfirm={handleConfirmRestart}
          onCancel={() => setIsRestartModalOpen(false)}
        />

        <ConfirmationModal
          isOpen={isResignModalOpen}
          title="Resign Game?"
          message={`Are you sure ${activeResigningPlayer} (${resigningColorLabel}) wants to resign? This will conclude the game immediately and declare ${activeWinningPlayer} the winner.`}
          confirmLabel="Resign"
          cancelLabel="Cancel"
          variant="danger"
          dialogTestId="resign-confirm-modal"
          confirmTestId="btn-confirm-resign"
          cancelTestId="btn-cancel-resign"
          onConfirm={handleConfirmResign}
          onCancel={() => setIsResignModalOpen(false)}
        />

        <ConfirmationModal
          isOpen={isDrawOfferModalOpen}
          title="Draw Offered?"
          message={`${offeringPlayerName}${
            offeringPlayerName !== offeringColorLabel
              ? ` (${offeringColorLabel})`
              : ""
          } has offered a draw. Does ${targetPlayerName} accept?`}
          confirmLabel="Accept Draw"
          cancelLabel="Decline Draw"
          variant="warning"
          dialogTestId="draw-offer-confirm-modal"
          confirmTestId="btn-accept-draw"
          cancelTestId="btn-decline-draw"
          onConfirm={handleAcceptDraw}
          onCancel={handleDeclineDraw}
        />

        <GameResultModal
          isOpen={isResultModalOpen}
          status={sessionState.status}
          players={sessionState.players}
          moveCount={sessionState.moveHistory.length}
          hintsUsed={sessionState.hintsUsed}
          onRematch={handleConfirmRestart}
          drillResult={
            activeDrill && drillStatus !== "in_progress"
              ? {
                  achieved: drillStatus === "achieved",
                  onNextDrill: drillAfterThis
                    ? () => startDrill(drillAfterThis)
                    : undefined,
                }
              : undefined
          }
          onNewGame={() => {
            setHasDismissedResultModal(true);
            handleOpenNewGame();
          }}
          onClose={() => {
            setHasDismissedResultModal(true);
            setAnnouncement(
              "Game result dismissed. You may review the final board position."
            );
          }}
        />

        <GameRecoveryModal
          isOpen={isRecoveryModalOpen}
          activeGame={recoverableGame}
          onContinue={continueGame}
          onDiscard={discardGame}
          onClose={dismissRecoveryModal}
        />

        <PgnExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          onExportPgn={exportPgn}
          players={sessionState.players}
          moveCount={sessionState.moveHistory.length}
          isGameOver={sessionState.isGameOver}
          evaluations={analysisEvals}
          reviewMarks={analysisMarks}
        />

        <PgnImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onImportPgn={handleImportPgn}
          validatePgn={validatePgn}
        />

        <FenModal
          isOpen={isFenModalOpen}
          onClose={() => setIsFenModalOpen(false)}
          currentFen={exportFen()}
          onLoadFen={handleLoadFen}
          onStartGameFromFen={handleStartGameFromFen}
        />

        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
        />

        <ShortcutsModal
          isOpen={isShortcutsModalOpen}
          onClose={() => setIsShortcutsModalOpen(false)}
        />

        {isPhoneMenuShown && (
          <PhoneMenu
            dock={dockProps}
            version={`v${appVersion}`}
            onOpenSettings={() => setIsSettingsModalOpen(true)}
            onOpenAbout={() => setIsAboutModalOpen(true)}
            onClose={closePhoneMenu}
            onVersionTap={PhoneTestPage ? handleVersionTap : undefined}
            returnFocusRef={phoneMenuButtonRef}
          />
        )}

        {PhoneTestPage && isPhoneTestOpen && (
          <Suspense fallback={null}>
            <PhoneTestPage onClose={() => setIsPhoneTestOpen(false)} />
          </Suspense>
        )}

        <AboutModal
          isOpen={isAboutModalOpen}
          onClose={() => setIsAboutModalOpen(false)}
        />

        <CoordinateTrainerModal
          isOpen={isTrainerOpen}
          onClose={() => setIsTrainerOpen(false)}
          trainerOptions={{ away: isAway }}
        />

        <EndgameTrainerModal
          isOpen={isEndgameTrainerOpen}
          drills={endgameDrills}
          solvedIds={solvedDrillIds}
          onStart={startDrill}
          onClose={closeEndgameTrainer}
        />

        <PuzzlesModal
          isOpen={isPuzzlesOpen}
          puzzles={puzzleList}
          loadFailed={puzzleLoadFailed}
          progress={puzzleRunner.progress}
          today={puzzleToday}
          filter={puzzleFilter}
          onFilterChange={setPuzzleFilter}
          onStartDaily={(puzzle) => startPuzzle(puzzle, true)}
          onStartPractice={() => startPracticePuzzle()}
          onClose={closePuzzles}
        />
      </main>
    </div>
  );
};

const ToastedAppContent: React.FC<AppContentProps> = (props) => {
  const { settings } = useSettings();
  return (
    <ToastProvider reducedMotion={settings.reducedMotion}>
      <AppContent {...props} />
    </ToastProvider>
  );
};

export const App: React.FC<AppProps> = ({
  timeProvider,
  persistenceService,
  settingsService,
  endgameDrills = ENDGAME_DRILLS,
  puzzles,
  puzzleRandom = Math.random,
  sessionController,
  storage,
}) => {
  const [defaultPersistenceService] = useState(
    () =>
      new PersistenceService(
        storage ? { adapter: new LocalStoragePersistenceAdapter(storage) } : {}
      )
  );
  const activePersistenceService =
    persistenceService ?? defaultPersistenceService;

  return (
    <ErrorBoundary>
      <SettingsProvider
        persistenceService={activePersistenceService}
        service={settingsService}
      >
        <ToastedAppContent
          timeProvider={timeProvider}
          activePersistenceService={activePersistenceService}
          endgameDrills={endgameDrills}
          puzzles={puzzles}
          puzzleRandom={puzzleRandom}
          sessionController={sessionController}
          storage={storage}
        />
      </SettingsProvider>
    </ErrorBoundary>
  );
};

export default App;
