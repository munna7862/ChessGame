import React, { useState, useRef } from "react";
import { useOnPhone } from "../../hooks/useOnPhone";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { validatePositionFen } from "../../domain/chess/adapters/variantAdapter";
import {
  CHESS960_POSITION_COUNT,
  chess960BackRank,
  randomChess960Id,
} from "../../domain/chess/chess960";
import { parseChess960IdInput } from "./chess960Options";
import type { TimeControl } from "../../domain/clock/types";
import { TIME_CONTROL_PRESETS } from "../../domain/clock/timeControl";
import { TimeControlSelector } from "../clock/TimeControlSelector";
import {
  DIFFICULTY_PRESETS,
  DEFAULT_ENGINE_ELO,
  ENGINE_ELO_MAX,
  ENGINE_ELO_MIN,
  clampUiElo,
  getEngineDifficultyConfig,
  randomMovesNote,
  useEngineStrength,
  type EngineDifficultyLevel,
} from "../engine";
import { EngineStrengthControls } from "./EngineStrengthControls";
import type {
  GameMode,
  GameVariant,
  NewGameConfigOptions,
  PlayerColorChoice,
  ResolvedNewGameSession,
} from "./types";
import {
  DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY,
  resolveNewGameSession,
} from "./types";
import "./NewGameModal.css";

const WHITE_PIECE_SYMBOLS: Readonly<Record<string, string>> = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
};

const PIECE_NAMES: Readonly<Record<string, string>> = {
  K: "king",
  Q: "queen",
  R: "rook",
  B: "bishop",
  N: "knight",
};

export interface NewGameModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onStartGame: (session: ResolvedNewGameSession) => void;
  readonly initialValues?: Partial<NewGameConfigOptions> | undefined;
}

const ENGINE_WHITE_NAME = "Stockfish (White)";
const ENGINE_BLACK_NAME = "Stockfish (Black)";

function toDifficultyLevel(value: number | undefined): EngineDifficultyLevel {
  return DIFFICULTY_PRESETS.some((p) => p.level === value)
    ? (value as EngineDifficultyLevel)
    : (DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY as EngineDifficultyLevel);
}

/** One side's strength in Computer vs Computer: a level or an Elo. */
interface SideStrength {
  readonly kind: "level" | "elo";
  readonly level: EngineDifficultyLevel;
  readonly elo: number;
}

function initialSideStrength(
  difficulty: number | undefined,
  elo: number | undefined
): SideStrength {
  const validElo =
    elo !== undefined &&
    Number.isInteger(elo) &&
    elo >= ENGINE_ELO_MIN &&
    elo <= ENGINE_ELO_MAX;
  return {
    kind: validElo ? "elo" : "level",
    level: toDifficultyLevel(difficulty),
    elo: validElo ? clampUiElo(elo) : DEFAULT_ENGINE_ELO,
  };
}

interface SideDifficultySelectProps {
  readonly side: "white" | "black";
  readonly strength: SideStrength;
  readonly onChange: (strength: SideStrength) => void;
}

const SideDifficultySelect: React.FC<SideDifficultySelectProps> = ({
  side,
  strength,
  onChange,
}) => {
  const id = `${side}-engine-difficulty-select`;
  const value = strength.level;
  const preset = DIFFICULTY_PRESETS.find((p) => p.level === value);
  return (
    <div className="side-difficulty">
      <label
        htmlFor={strength.kind === "elo" ? `${side}-elo-number` : id}
        className="form-label"
      >
        {side === "white" ? "White Computer" : "Black Computer"}
      </label>
      <EngineStrengthControls
        idPrefix={side}
        kind={strength.kind}
        elo={strength.elo}
        compact
        onKindChange={(kind) => onChange({ ...strength, kind })}
        onEloChange={(elo) => onChange({ ...strength, kind: "elo", elo })}
      >
        <select
          id={id}
          className="form-input form-select"
          data-testid={`select-${side}-difficulty`}
          value={value}
          onChange={(e) =>
            onChange({
              ...strength,
              level: Number(e.target.value) as EngineDifficultyLevel,
            })
          }
        >
          {DIFFICULTY_PRESETS.map((p) => (
            <option key={p.level} value={p.level}>
              Level {p.level} – {p.label}
            </option>
          ))}
        </select>
        {preset && (
          <span
            className="difficulty-stats"
            data-testid={`${side}-difficulty-stats`}
          >
            Skill {preset.skillLevel}/20 · Depth {preset.depth} · Max{" "}
            {preset.movetimeMs}ms{randomMovesNote(preset.randomMoveRate)}
          </span>
        )}
      </EngineStrengthControls>
    </div>
  );
};

interface NewGameModalContentProps {
  readonly onClose: () => void;
  readonly onStartGame: (session: ResolvedNewGameSession) => void;
  readonly initialValues?: Partial<NewGameConfigOptions> | undefined;
}

const NewGameModalContent: React.FC<NewGameModalContentProps> = ({
  onClose,
  onStartGame,
  initialValues,
}) => {
  const isOnPhone = useOnPhone();
  const [mode, setMode] = useState<GameMode>(
    initialValues?.mode ?? "human_vs_human"
  );
  // The one stored default strength, shared with Settings › Engine (P13-S37).
  const {
    value: storedDefault,
    setKind: setDefaultKind,
    setLevel: setDefaultLevel,
    setElo: setDefaultElo,
  } = useEngineStrength();
  // A game started from the current position keeps the computer it had,
  // whatever the stored default says; changes here then stay with this
  // game (Kira's review of #114). Otherwise the dialog shows and changes
  // the stored default.
  const [ownStrength, setOwnStrength] = useState<SideStrength | null>(() =>
    initialValues?.mode === "human_vs_engine" &&
    (initialValues.elo !== undefined || initialValues.difficulty !== undefined)
      ? initialSideStrength(initialValues.difficulty, initialValues.elo)
      : null
  );
  const defaultStrength: SideStrength = ownStrength ?? storedDefault;
  const setStrengthKind = (kind: "level" | "elo") =>
    ownStrength
      ? setOwnStrength({ ...ownStrength, kind })
      : setDefaultKind(kind);
  const setDifficulty = (level: EngineDifficultyLevel) =>
    ownStrength
      ? setOwnStrength({ ...ownStrength, kind: "level", level })
      : setDefaultLevel(level);
  const setEngineElo = (elo: number) =>
    ownStrength
      ? setOwnStrength({ ...ownStrength, kind: "elo", elo })
      : setDefaultElo(elo);
  const difficulty = defaultStrength.level;
  const preset = getEngineDifficultyConfig(difficulty);
  const [whiteStrength, setWhiteStrength] = useState<SideStrength>(() =>
    initialSideStrength(initialValues?.whiteDifficulty, initialValues?.whiteElo)
  );
  const [blackStrength, setBlackStrength] = useState<SideStrength>(() =>
    initialSideStrength(initialValues?.blackDifficulty, initialValues?.blackElo)
  );
  const [timeControl, setTimeControl] = useState<TimeControl>(
    initialValues?.timeControl ??
      TIME_CONTROL_PRESETS.find((p) => p.type === "none") ?? {
        type: "none",
        initialMs: 0,
        incrementMs: 0,
        label: "Unlimited (Untimed)",
      }
  );
  const [player1Name, setPlayer1Name] = useState<string>(
    initialValues?.player1Name ?? "White"
  );
  const [player2Name, setPlayer2Name] = useState<string>(
    initialValues?.player2Name ?? "Black"
  );
  const [player1Color, setPlayer1Color] = useState<PlayerColorChoice>(
    initialValues?.player1Color ?? "w"
  );
  const [showCustomFen, setShowCustomFen] = useState<boolean>(
    Boolean(initialValues?.initialFen)
  );
  const [customFen, setCustomFen] = useState<string>(
    initialValues?.initialFen ?? ""
  );
  const [fenError, setFenError] = useState<string | null>(null);
  const [variant, setVariant] = useState<GameVariant>(
    initialValues?.variant ?? "standard"
  );
  const [chess960IdInput, setChess960IdInput] = useState<string>(
    initialValues?.chess960Id !== undefined
      ? String(initialValues.chess960Id)
      : ""
  );
  const parsedChess960Id = parseChess960IdInput(chess960IdInput);
  const chess960IdError =
    variant === "chess960" && parsedChess960Id === "invalid"
      ? `Enter a position number from 0 to ${CHESS960_POSITION_COUNT - 1}, or leave it empty for a random position.`
      : null;

  const dialogRef = useRef<HTMLDivElement>(null);
  // The dialog opens with focus on the selected game mode, at its top, so it
  // is not scrolled down to a lower field when it opens (P13-S35).
  const activeModeRef = useRef<HTMLButtonElement>(null);

  const isEngineVsEngine = mode === "engine_vs_engine";

  // Sync mode changes to the default player names, keeping names the user typed
  const handleModeChange = (newMode: GameMode) => {
    setMode(newMode);
    const p1IsDefault =
      player1Name === "White" ||
      player1Name === "Player 1" ||
      player1Name === ENGINE_WHITE_NAME;
    const p2IsDefault =
      player2Name === "Black" ||
      player2Name === "Player 2" ||
      player2Name === "Stockfish" ||
      player2Name === ENGINE_BLACK_NAME;
    if (newMode === "engine_vs_engine") {
      if (p1IsDefault) setPlayer1Name(ENGINE_WHITE_NAME);
      if (p2IsDefault) setPlayer2Name(ENGINE_BLACK_NAME);
      return;
    }
    if (player1Name === ENGINE_WHITE_NAME) setPlayer1Name("White");
    if (p2IsDefault) {
      setPlayer2Name(newMode === "human_vs_engine" ? "Stockfish" : "Black");
    }
  };

  // Keyboard navigation & focus trap
  useFocusTrap({
    isOpen: true,
    containerRef: dialogRef,
    initialFocusRef: activeModeRef,
    onEscape: onClose,
  });

  const handleFenChange = (value: string) => {
    setCustomFen(value);
    if (!value.trim()) {
      setFenError(null);
      return;
    }
    const validation = validatePositionFen(value);
    if (!validation.isValid) {
      setFenError(validation.error ?? "Invalid FEN position string.");
    } else {
      setFenError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (variant === "chess960" && parsedChess960Id === "invalid") {
      return;
    }

    if (variant === "standard" && showCustomFen && customFen.trim()) {
      const validation = validatePositionFen(customFen);
      if (!validation.isValid) {
        setFenError(validation.error ?? "Invalid FEN position string.");
        return;
      }
    }

    const options: NewGameConfigOptions = {
      mode,
      player1Name: player1Name.slice(0, 32),
      player2Name: player2Name.slice(0, 32),
      player1Color: isEngineVsEngine ? "w" : player1Color,
      difficulty:
        mode === "human_vs_engine" && defaultStrength.kind === "level"
          ? difficulty
          : undefined,
      elo:
        mode === "human_vs_engine" && defaultStrength.kind === "elo"
          ? defaultStrength.elo
          : undefined,
      whiteDifficulty: isEngineVsEngine ? whiteStrength.level : undefined,
      blackDifficulty: isEngineVsEngine ? blackStrength.level : undefined,
      whiteElo:
        isEngineVsEngine && whiteStrength.kind === "elo"
          ? whiteStrength.elo
          : undefined,
      blackElo:
        isEngineVsEngine && blackStrength.kind === "elo"
          ? blackStrength.elo
          : undefined,
      initialFen:
        variant === "standard" && showCustomFen && customFen.trim()
          ? customFen.trim()
          : undefined,
      timeControl,
      variant,
      chess960Id:
        variant === "chess960" && typeof parsedChess960Id === "number"
          ? parsedChess960Id
          : undefined,
    };

    const resolved = resolveNewGameSession(options);
    onStartGame(resolved);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      data-testid="new-game-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-dialog modal-dialog--new-game"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-game-title"
        ref={dialogRef}
        data-testid="new-game-modal"
      >
        <header className="modal-header">
          <h2 id="new-game-title" className="modal-title">
            New Game Setup
          </h2>
          <button
            type="button"
            className="btn-close"
            data-testid="btn-close-modal"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        <form className="new-game-form" onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Game Mode</label>
              <div
                className="mode-selector mode-selector--three"
                role="radiogroup"
                aria-label="Game Mode"
              >
                <button
                  type="button"
                  className={`mode-card ${
                    mode === "human_vs_human" ? "mode-card--active" : ""
                  }`}
                  data-testid="mode-human-vs-human"
                  ref={mode === "human_vs_human" ? activeModeRef : undefined}
                  role="radio"
                  aria-checked={mode === "human_vs_human"}
                  onClick={() => handleModeChange("human_vs_human")}
                >
                  <span>👥 Human vs Human</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${
                    mode === "human_vs_engine" ? "mode-card--active" : ""
                  }`}
                  data-testid="mode-human-vs-engine"
                  ref={mode === "human_vs_engine" ? activeModeRef : undefined}
                  role="radio"
                  aria-checked={mode === "human_vs_engine"}
                  onClick={() => handleModeChange("human_vs_engine")}
                >
                  <span>🤖 vs Computer</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${
                    mode === "engine_vs_engine" ? "mode-card--active" : ""
                  }`}
                  data-testid="mode-engine-vs-engine"
                  ref={mode === "engine_vs_engine" ? activeModeRef : undefined}
                  role="radio"
                  aria-checked={mode === "engine_vs_engine"}
                  onClick={() => handleModeChange("engine_vs_engine")}
                >
                  <span>🖥️ Computer vs Computer</span>
                </button>
              </div>
            </div>

            <div className="form-group" data-testid="time-control-form-group">
              <TimeControlSelector
                value={timeControl}
                onChange={setTimeControl}
              />
            </div>

            <div className="form-group" data-testid="variant-form-group">
              <label className="form-label">Rules</label>
              <div
                className="mode-selector"
                role="radiogroup"
                aria-label="Rules"
              >
                <button
                  type="button"
                  className={`mode-card ${
                    variant === "standard" ? "mode-card--active" : ""
                  }`}
                  data-testid="variant-standard"
                  role="radio"
                  aria-checked={variant === "standard"}
                  onClick={() => setVariant("standard")}
                >
                  <span>Standard</span>
                </button>
                <button
                  type="button"
                  className={`mode-card ${
                    variant === "chess960" ? "mode-card--active" : ""
                  }`}
                  data-testid="variant-chess960"
                  role="radio"
                  aria-checked={variant === "chess960"}
                  onClick={() => setVariant("chess960")}
                >
                  <span>Chess960</span>
                </button>
              </div>

              {variant === "chess960" && (
                <div
                  className="chess960-options"
                  data-testid="chess960-options"
                >
                  <label
                    htmlFor="chess960-id-input"
                    className="form-label chess960-options__label"
                  >
                    Start position (0–{CHESS960_POSITION_COUNT - 1})
                  </label>
                  <div className="chess960-options__row">
                    <input
                      id="chess960-id-input"
                      type="text"
                      inputMode="numeric"
                      className={`form-input chess960-options__input ${
                        chess960IdError ? "form-input--error" : ""
                      }`}
                      data-testid="input-chess960-id"
                      value={chess960IdInput}
                      maxLength={3}
                      placeholder="Random"
                      aria-describedby="chess960-id-help"
                      aria-invalid={chess960IdError ? true : undefined}
                      onChange={(e) => setChess960IdInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-secondary chess960-options__random"
                      data-testid="btn-chess960-random"
                      onClick={() =>
                        setChess960IdInput(String(randomChess960Id()))
                      }
                    >
                      Pick random
                    </button>
                  </div>
                  {chess960IdError ? (
                    <span
                      id="chess960-id-help"
                      className="form-error"
                      data-testid="chess960-id-error"
                    >
                      {chess960IdError}
                    </span>
                  ) : typeof parsedChess960Id === "number" ? (
                    <span
                      id="chess960-id-help"
                      className="chess960-options__preview"
                      data-testid="chess960-preview"
                      aria-label={`White's back rank from a to h: ${chess960BackRank(
                        parsedChess960Id
                      )
                        .split("")
                        .map((letter) => PIECE_NAMES[letter] ?? letter)
                        .join(", ")}`}
                    >
                      {chess960BackRank(parsedChess960Id)
                        .split("")
                        .map((letter) => WHITE_PIECE_SYMBOLS[letter] ?? letter)
                        .join(" ")}
                    </span>
                  ) : (
                    <span
                      id="chess960-id-help"
                      className="chess960-options__hint"
                      data-testid="chess960-hint"
                    >
                      Leave empty for a random position each game. Position 518
                      is the standard set-up.
                    </span>
                  )}
                </div>
              )}
            </div>

            {mode === "human_vs_engine" && (
              <div
                className="form-group"
                data-testid="difficulty-selection-group"
              >
                <label
                  htmlFor={
                    defaultStrength.kind === "elo"
                      ? "engine-elo-number"
                      : "engine-difficulty-select"
                  }
                  className="form-label"
                >
                  Computer Difficulty
                </label>
                <EngineStrengthControls
                  idPrefix="engine"
                  kind={defaultStrength.kind}
                  elo={defaultStrength.elo}
                  onKindChange={setStrengthKind}
                  onEloChange={setEngineElo}
                >
                  <select
                    id="engine-difficulty-select"
                    className="form-input form-select"
                    data-testid="select-engine-difficulty"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(
                        Number(e.target.value) as EngineDifficultyLevel
                      )
                    }
                  >
                    {DIFFICULTY_PRESETS.map((p) => (
                      <option key={p.level} value={p.level}>
                        Level {p.level} – {p.label} (Depth {p.depth}, Max{" "}
                        {p.movetimeMs}ms)
                      </option>
                    ))}
                  </select>

                  <div
                    className="difficulty-info-card"
                    data-testid="difficulty-info-card"
                  >
                    <div className="difficulty-info-header">
                      <span
                        className="difficulty-badge"
                        data-testid="difficulty-badge"
                      >
                        Level {preset.level}: {preset.label}
                      </span>
                      <span
                        className="difficulty-stats"
                        data-testid="difficulty-stats"
                      >
                        Skill {preset.skillLevel}/20 · Depth {preset.depth} ·
                        Max {preset.movetimeMs}ms
                        {randomMovesNote(preset.randomMoveRate)}
                      </span>
                    </div>
                    <p
                      className="difficulty-desc"
                      data-testid="difficulty-description"
                    >
                      {preset.description}
                    </p>
                    <p className="difficulty-disclaimer">
                      Calculation depth and search time are strictly bounded for
                      responsive {isOnPhone ? "" : "desktop "}play.
                    </p>
                  </div>
                </EngineStrengthControls>
              </div>
            )}

            {isEngineVsEngine && (
              <div
                className="form-group side-difficulty-group"
                data-testid="engine-vs-engine-difficulty-group"
              >
                <SideDifficultySelect
                  side="white"
                  strength={whiteStrength}
                  onChange={setWhiteStrength}
                />
                <SideDifficultySelect
                  side="black"
                  strength={blackStrength}
                  onChange={setBlackStrength}
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="player1-name-input" className="form-label">
                {mode === "human_vs_engine"
                  ? "Your Name"
                  : isEngineVsEngine
                    ? "White Computer Name"
                    : "Player 1 Name"}
              </label>
              <input
                id="player1-name-input"
                type="text"
                className="form-input"
                data-testid="input-player1-name"
                value={player1Name}
                maxLength={32}
                onChange={(e) => setPlayer1Name(e.target.value)}
                placeholder={isEngineVsEngine ? ENGINE_WHITE_NAME : "White"}
              />
            </div>

            <div className="form-group">
              <label htmlFor="player2-name-input" className="form-label">
                {mode === "human_vs_engine"
                  ? "Computer Name"
                  : isEngineVsEngine
                    ? "Black Computer Name"
                    : "Player 2 Name"}
              </label>
              <input
                id="player2-name-input"
                type="text"
                className="form-input"
                data-testid="input-player2-name"
                value={player2Name}
                maxLength={32}
                onChange={(e) => setPlayer2Name(e.target.value)}
                placeholder={
                  mode === "human_vs_engine"
                    ? "Stockfish"
                    : isEngineVsEngine
                      ? ENGINE_BLACK_NAME
                      : "Black"
                }
              />
            </div>

            {!isEngineVsEngine && (
              <div className="form-group">
                <label className="form-label">Play As (Color)</label>
                <div
                  className="color-options"
                  role="radiogroup"
                  aria-label="Color Choice"
                >
                  <button
                    type="button"
                    className={`color-card ${
                      player1Color === "w" ? "color-card--active" : ""
                    }`}
                    data-testid="color-choice-white"
                    role="radio"
                    aria-checked={player1Color === "w"}
                    onClick={() => setPlayer1Color("w")}
                  >
                    <span>⚪ White</span>
                  </button>
                  <button
                    type="button"
                    className={`color-card ${
                      player1Color === "b" ? "color-card--active" : ""
                    }`}
                    data-testid="color-choice-black"
                    role="radio"
                    aria-checked={player1Color === "b"}
                    onClick={() => setPlayer1Color("b")}
                  >
                    <span>⚫ Black</span>
                  </button>
                  <button
                    type="button"
                    className={`color-card ${
                      player1Color === "random" ? "color-card--active" : ""
                    }`}
                    data-testid="color-choice-random"
                    role="radio"
                    aria-checked={player1Color === "random"}
                    onClick={() => setPlayer1Color("random")}
                  >
                    <span>🎲 Random</span>
                  </button>
                </div>
              </div>
            )}

            {variant === "standard" && (
              <div className="form-group">
                <button
                  type="button"
                  className="custom-fen-toggle"
                  data-testid="toggle-custom-fen"
                  onClick={() => setShowCustomFen((prev) => !prev)}
                  aria-expanded={showCustomFen}
                >
                  {showCustomFen
                    ? "− Hide Custom Position (FEN)"
                    : "+ Custom Starting Position (FEN)"}
                </button>

                {showCustomFen && (
                  <div className="form-group" style={{ marginTop: "0.5rem" }}>
                    <input
                      type="text"
                      className={`form-input ${
                        fenError ? "form-input--error" : ""
                      }`}
                      data-testid="input-custom-fen"
                      value={customFen}
                      onChange={(e) => handleFenChange(e.target.value)}
                      placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
                    />
                    {fenError && (
                      <span
                        className="form-error"
                        data-testid="fen-validation-error"
                      >
                        {fenError}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <footer className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              data-testid="btn-cancel-new-game"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              data-testid="btn-submit-new-game"
              disabled={
                variant === "chess960"
                  ? Boolean(chess960IdError)
                  : Boolean(fenError)
              }
            >
              Start Game
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
};

export const NewGameModal: React.FC<NewGameModalProps> = ({
  isOpen,
  onClose,
  onStartGame,
  initialValues,
}) => {
  if (!isOpen) return null;

  return (
    <NewGameModalContent
      key={`${initialValues?.mode ?? "default"}_${initialValues?.initialFen ?? "none"}_${initialValues?.player1Color ?? "w"}_${initialValues?.variant ?? "standard"}`}
      onClose={onClose}
      onStartGame={onStartGame}
      initialValues={initialValues}
    />
  );
};
