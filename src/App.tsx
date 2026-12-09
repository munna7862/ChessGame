import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import type { Color, Move, Square } from "./domain/chess/types";
import type { TimeProvider } from "./domain/clock/types";
import { PersistenceService } from "./domain/persistence/PersistenceService";
import { Header } from "./components/Header";
import { AboutModal } from "./components/AboutModal";
import { ConfirmationModal } from "./components/ConfirmationModal";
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
  type LegalDestination,
} from "./features/board";
import { useEngineOpponent, EngineErrorBanner } from "./features/engine";
import { useClock } from "./features/clock";
import {
  useGameSession,
  useGameRecovery,
  PlayerPanel,
  NewGameModal,
  MoveHistoryPanel,
  GameActionDock,
  GameResultModal,
  GameRecoveryModal,
  PgnImportModal,
  PgnExportModal,
  FenModal,
  calculateMaterialAdvantage,
  derivePositionAtPly,
  type ResolvedNewGameSession,
  type NewGameConfigOptions,
} from "./features/game";
import {
  SettingsProvider,
  useSettings,
  SettingsModal,
} from "./features/settings";
import { soundService } from "./services/sound";
import type { SettingsService } from "./domain/persistence/settings";
import "./App.css";

export interface AppProps {
  readonly timeProvider?: TimeProvider | undefined;
  readonly persistenceService?: PersistenceService | undefined;
  readonly settingsService?: SettingsService | undefined;
}

interface AppContentProps {
  readonly timeProvider?: TimeProvider | undefined;
  readonly activePersistenceService: PersistenceService;
}

const EMPTY_LEGAL_DESTS: ReadonlyMap<Square, LegalDestination> = new Map();

const AppContent: React.FC<AppContentProps> = ({
  timeProvider,
  activePersistenceService,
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
  } = useGameSession();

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
  const [hasDismissedResultModal, setHasDismissedResultModal] =
    useState<boolean>(false);
  const [reviewPlyIndex, setReviewPlyIndex] = useState<number | null>(null);
  const reviewPlyIndexRef = useRef<number | null>(null);
  const { prefersReducedMotion, toggleReducedMotion } = useReducedMotion();

  useEffect(() => {
    reviewPlyIndexRef.current = reviewPlyIndex;
  }, [reviewPlyIndex]);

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

  const {
    isEngineThinking,
    isEngineTurn,
    cancelThinking,
    engineError,
    restartEngine,
    continueAsTwoPlayers,
    clearError,
  } = useEngineOpponent({
    sessionController,
    sessionState,
    clockRemainingMs: engineClockRemainingMs,
    clockIncrementMs: sessionState.timeControl?.incrementMs,
  });

  useEffect(() => {
    cancelThinkingRef.current = cancelThinking;
  }, [cancelThinking]);

  const isInputDisabled =
    sessionState.isGameOver || isEngineThinking || isEngineTurn;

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
    },
    [chessGame]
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

    if (currentCount !== prevCount && reviewPlyIndexRef.current !== null) {
      setReviewPlyIndex(null);
      if (currentCount > prevCount) {
        showToast("New move played — returned to live position.", {
          variant: "info",
        });
        setAnnouncementRef.current(
          "New move played. Returned to live board position."
        );
      }
    }

    if (sessionState.isGameOver) {
      clock.pauseClock();
      return;
    }

    if (currentCount > prevCount) {
      if (!clock.isRunning && clock.timeControl.type !== "none") {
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
    showToast,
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

  const {
    isRecoveryModalOpen,
    recoverableGame,
    continueGame,
    discardGame,
    dismissModal: dismissRecoveryModal,
  } = useGameRecovery({
    persistenceService: activePersistenceService,
    sessionController,
    sessionState,
    clock,
    orientation,
    setOrientation,
    onGameRestored: (restoredSnapshot) => {
      setReviewPlyIndex(null);
      handlePromotionCancel();
      clearSelection(false);
      resetLastMove();
      setIsDrawOfferModalOpen(false);
      setHasDismissedResultModal(false);
      setAnnouncement(
        `Previous game resumed: ${restoredSnapshot.players.w.name} vs ${restoredSnapshot.players.b.name}.`
      );
    },
  });

  const totalPlies = sessionState.moveHistory.length;
  const isReviewingHistory =
    reviewPlyIndex !== null &&
    totalPlies > 0 &&
    reviewPlyIndex < totalPlies - 1;

  const reviewSnapshot = useMemo(() => {
    if (!isReviewingHistory || reviewPlyIndex === null) {
      return null;
    }
    const initialFen = sessionState.moveHistory[0]?.beforeFen;
    return derivePositionAtPly(
      sessionState.moveHistory,
      initialFen,
      reviewPlyIndex
    );
  }, [isReviewingHistory, reviewPlyIndex, sessionState.moveHistory]);

  const position = reviewSnapshot
    ? reviewSnapshot.position
    : sessionState.position;
  const displayLastMove = reviewSnapshot ? reviewSnapshot.lastMove : lastMove;
  const displayCheckSquare = reviewSnapshot
    ? reviewSnapshot.checkSquare
    : checkSquare;
  const displayIsCheckmate = reviewSnapshot
    ? reviewSnapshot.isCheckmate
    : isCheckmate;
  const isResultModalOpen = sessionState.isGameOver && !hasDismissedResultModal;

  const handleSelectMove = useCallback(
    (plyIndex: number) => {
      if (sessionState.moveHistory.length === 0) {
        setReviewPlyIndex(null);
        return;
      }
      if (plyIndex >= sessionState.moveHistory.length - 1) {
        setReviewPlyIndex(null);
        return;
      }
      clearSelection(false);
      handlePromotionCancel();
      setReviewPlyIndex(Math.max(-1, plyIndex));
    },
    [sessionState.moveHistory.length, clearSelection, handlePromotionCancel]
  );

  const handleJumpToLive = useCallback(() => {
    setReviewPlyIndex(null);
  }, []);

  const toggleOrientation = useCallback(() => {
    const next: BoardOrientation = orientation === "w" ? "b" : "w";
    setOrientation(next);
    const perspectiveLabel = next === "w" ? "White" : "Black";
    setAnnouncement(`Board flipped to ${perspectiveLabel} perspective.`);
    showToast(`Board flipped to ${perspectiveLabel} perspective.`, {
      variant: "info",
    });
  }, [orientation, setAnnouncement, showToast]);

  const handleOpenNewGame = () => {
    setNewGameInitialValues(undefined);
    setIsNewGameModalOpen(true);
  };

  const handleCloseNewGame = () => {
    setIsNewGameModalOpen(false);
  };

  const handleStartNewGame = (resolved: ResolvedNewGameSession) => {
    void cancelThinking();
    setReviewPlyIndex(null);
    resetGame(resolved.config);
    clock.resetClock(resolved.config.timeControl);
    handlePromotionCancel();
    clearSelection(false);
    resetLastMove();
    setIsDrawOfferModalOpen(false);
    setHasDismissedResultModal(false);
    setOrientation(resolved.userOrientation);
    setAnnouncement(
      `New game started: ${resolved.config.players?.w.name ?? "White"} vs ${
        resolved.config.players?.b.name ?? "Black"
      }.`
    );
  };

  const handleLoadFen = useCallback(
    (fen: string) => {
      void cancelThinking();
      const res = loadFen(fen);
      if (res.success) {
        setReviewPlyIndex(null);
        handlePromotionCancel();
        clearSelection(false);
        resetLastMove();
        clock.resetClock(sessionState.timeControl);
        setIsRestartModalOpen(false);
        setIsDrawOfferModalOpen(false);
        setIsResignModalOpen(false);
        setHasDismissedResultModal(false);
        setAnnouncement("Position loaded from FEN.");
        showToast("Position loaded from FEN.", { variant: "success" });
      }
    },
    [
      cancelThinking,
      loadFen,
      handlePromotionCancel,
      clearSelection,
      resetLastMove,
      clock,
      sessionState.timeControl,
      setAnnouncement,
      showToast,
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
    if (sessionState.moveHistory.length === 0 || sessionState.isGameOver) {
      return;
    }

    setReviewPlyIndex(null);

    if (isEngineThinking) {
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
    void cancelThinking();
    setReviewPlyIndex(null);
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
    if (sessionState.isGameOver) return;
    void cancelThinking();
    const resigningColor = sessionState.turn;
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
    if (sessionState.isGameOver) return;
    setIsDrawOfferModalOpen(true);
  };

  const handleAcceptDraw = () => {
    if (sessionState.isGameOver) return;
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
    (pgn: string, options?: { updatePlayerNames?: boolean }) => {
      void cancelThinking();
      const res = importPgnGame(pgn, options);
      if (res.success) {
        setReviewPlyIndex(null);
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
        setAnnouncement(
          `Game imported: ${res.data.whiteName} vs ${res.data.blackName} (${res.data.moveCount} plies).`
        );
        showToast("Position loaded from PGN.", { variant: "success" });
      }
    },
    [
      cancelThinking,
      importPgnGame,
      handlePromotionCancel,
      clearSelection,
      resetLastMove,
      clock,
      sessionState.timeControl,
      setAnnouncement,
      showToast,
    ]
  );

  const turnLabel =
    isEngineThinking && !isReviewingHistory
      ? `${sessionState.players[position.turn].name} is thinking...`
      : position.turn === "w"
        ? "White to move"
        : "Black to move";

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
    sessionState.turn === "w"
      ? sessionState.players.w.name
      : sessionState.players.b.name;
  const activeWinningPlayer =
    sessionState.turn === "w"
      ? sessionState.players.b.name
      : sessionState.players.w.name;
  const resigningColorLabel = sessionState.turn === "w" ? "White" : "Black";

  const offeringPlayerName =
    sessionState.turn === "w"
      ? sessionState.players.w.name
      : sessionState.players.b.name;
  const targetPlayerName =
    sessionState.turn === "w"
      ? sessionState.players.b.name
      : sessionState.players.w.name;
  const offeringColorLabel = sessionState.turn === "w" ? "White" : "Black";

  const isAnyModalOpen =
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
    isAboutModalOpen;

  const hasCriticalStatus = isReviewingHistory
    ? position.isCheck || displayIsCheckmate
    : (gameStatus.isCheck &&
        gameStatus.state !== "checkmate" &&
        !gameStatus.isOver) ||
      gameStatus.state === "checkmate" ||
      gameStatus.state === "resigned" ||
      gameStatus.inDraw;

  useGlobalShortcuts({
    enabled: !isAnyModalOpen,
    onNewGame: handleOpenNewGame,
    onUndo: handleUndo,
    onFlipBoard: toggleOrientation,
    onOpenSettings: () => setIsSettingsModalOpen(true),
    onExportPgn: () => setIsExportModalOpen(true),
    onImportPgn: () => setIsImportModalOpen(true),
    onOpenFen: () => setIsFenModalOpen(true),
    onOpenShortcuts: () => setIsShortcutsModalOpen(true),
    onEscape: () => {
      if (pendingPromotion) {
        handlePromotionCancel();
      } else if (selectedSquare) {
        clearSelection(true);
      }
    },
  });

  return (
    <div
      className="app-container"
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
      <Header
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenShortcuts={() => setIsShortcutsModalOpen(true)}
        onOpenAbout={() => setIsAboutModalOpen(true)}
      />
      <main className="main-content">
        <div className="board-section" data-testid="board-section">
          {engineError && (
            <EngineErrorBanner
              error={engineError}
              onRestart={restartEngine}
              onFallback2P={continueAsTwoPlayers}
              onDismiss={clearError}
            />
          )}

          <div
            className={`board-status-bar ${
              hasCriticalStatus ? "board-status-bar--alert" : ""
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
              {isReviewingHistory ? (
                <>
                  {position.isCheck && !displayIsCheckmate && (
                    <span className="check-badge" data-testid="check-indicator">
                      Check!
                    </span>
                  )}
                  {displayIsCheckmate && (
                    <span
                      className="check-badge"
                      data-testid="checkmate-indicator"
                    >
                      Checkmate! {position.turn === "w" ? "Black" : "White"}{" "}
                      wins
                    </span>
                  )}
                </>
              ) : (
                <>
                  {gameStatus.isCheck &&
                    gameStatus.state !== "checkmate" &&
                    !gameStatus.isOver && (
                      <span
                        className="check-badge"
                        data-testid="check-indicator"
                      >
                        Check!
                      </span>
                    )}
                  {gameStatus.state === "checkmate" && (
                    <span
                      className="check-badge"
                      data-testid="checkmate-indicator"
                    >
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
                </>
              )}
            </div>

            <div className="status-group">
              {displayLastMove && (
                <span
                  className="last-move-indicator"
                  data-testid="last-move-indicator"
                >
                  Last: {displayLastMove.from} → {displayLastMove.to}
                  {displayLastMove.san ? ` (${displayLastMove.san})` : ""}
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
              topPlayer.color === "w"
                ? clock.whiteRemainingMs
                : clock.blackRemainingMs
            }
            isClockActive={
              clock.isRunning &&
              sessionState.turn === topPlayer.color &&
              !sessionState.isGameOver
            }
            timeControl={clock.timeControl}
            isGameOver={sessionState.isGameOver}
          />

          <Board
            id="main-chessboard"
            orientation={orientation}
            position={position}
            selectedSquare={isReviewingHistory ? null : selectedSquare}
            focusedSquare={focusedSquare}
            legalDestinations={
              isReviewingHistory ? EMPTY_LEGAL_DESTS : legalDestinations
            }
            lastMove={displayLastMove}
            checkSquare={displayCheckSquare}
            isCheckmate={displayIsCheckmate}
            pendingPromotion={isReviewingHistory ? null : pendingPromotion}
            onPromotionSelect={handlePromotionSelect}
            onPromotionCancel={handlePromotionCancel}
            onClearSelection={clearSelection}
            announcement={announcement}
            theme={settings.boardTheme}
            pieceSet={settings.pieceSet}
            showCoordinates={settings.showCoordinates}
            coordinateStyle={settings.coordinateStyle}
            showLegalMoves={settings.showLegalMoves}
            showLastMove={settings.showLastMove}
            reducedMotion={settings.reducedMotion || prefersReducedMotion}
            disabled={isGameOver || isInputDisabled || isReviewingHistory}
            onSquareClick={handleSquareClick}
            onPieceDrop={handlePieceDrop}
          />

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
              bottomPlayer.color === "w"
                ? clock.whiteRemainingMs
                : clock.blackRemainingMs
            }
            isClockActive={
              clock.isRunning &&
              sessionState.turn === bottomPlayer.color &&
              !sessionState.isGameOver
            }
            timeControl={clock.timeControl}
            isGameOver={sessionState.isGameOver}
          />
        </div>

        <div className="sidebar-section" data-testid="sidebar-section">
          <GameActionDock
            orientation={orientation}
            isGameOver={sessionState.isGameOver}
            canUndo={sessionState.moveHistory.length > 0}
            reducedMotion={settings.reducedMotion || prefersReducedMotion}
            activeResigningPlayer={activeResigningPlayer}
            targetPlayerName={targetPlayerName}
            onNewGame={handleOpenNewGame}
            onUndo={handleUndo}
            onOfferDraw={handleOfferDraw}
            onResign={() => setIsResignModalOpen(true)}
            onFlipBoard={toggleOrientation}
            onRestart={() => setIsRestartModalOpen(true)}
            onExportPgn={() => setIsExportModalOpen(true)}
            onImportPgn={() => setIsImportModalOpen(true)}
            onOpenFen={() => setIsFenModalOpen(true)}
            onToggleMotion={() => {
              const nextMotion = !(
                settings.reducedMotion || prefersReducedMotion
              );
              toggleReducedMotion();
              setReducedMotion(nextMotion);
            }}
            onViewResult={() => setHasDismissedResultModal(false)}
          />

          <MoveHistoryPanel
            moveHistory={sessionState.moveHistory}
            capturedPieces={sessionState.capturedPieces}
            pieceSet={settings.pieceSet}
            players={sessionState.players}
            activePlyIndex={isReviewingHistory ? reviewPlyIndex : undefined}
            isReviewingHistory={isReviewingHistory}
            onSelectMove={handleSelectMove}
            onJumpToLive={handleJumpToLive}
          />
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
          onRematch={handleConfirmRestart}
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

        <AboutModal
          isOpen={isAboutModalOpen}
          onClose={() => setIsAboutModalOpen(false)}
        />
      </main>
    </div>
  );
};

const AppToastShell: React.FC<{ readonly children: React.ReactNode }> = ({
  children,
}) => {
  const { settings } = useSettings();
  const { prefersReducedMotion } = useReducedMotion();
  return (
    <ToastProvider
      reducedMotion={settings.reducedMotion || prefersReducedMotion}
    >
      {children}
    </ToastProvider>
  );
};

export const App: React.FC<AppProps> = ({
  timeProvider,
  persistenceService,
  settingsService,
}) => {
  const [defaultPersistenceService] = useState(() => new PersistenceService());
  const activePersistenceService =
    persistenceService ?? defaultPersistenceService;

  return (
    <ErrorBoundary>
      <SettingsProvider
        persistenceService={activePersistenceService}
        service={settingsService}
      >
        <AppToastShell>
          <AppContent
            timeProvider={timeProvider}
            activePersistenceService={activePersistenceService}
          />
        </AppToastShell>
      </SettingsProvider>
    </ErrorBoundary>
  );
};

export default App;
