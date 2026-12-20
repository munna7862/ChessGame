import React from "react";
import {
  DIFFICULTY_PRESETS,
  getEngineDifficultyConfig,
  randomMovesNote,
  type EngineDifficultyLevel,
} from "../../engine/difficulty";
import { useEngineStrength } from "../../engine/useEngineStrength";
import { EngineStrengthControls } from "../../game/EngineStrengthControls";

/**
 * Settings › Engine: the default computer strength. It is the same stored
 * default that the New Game dialog shows and changes (P13-S37); before
 * Sprint 37 this slider wrote `engineDifficulty`, which nothing read.
 */
export const EngineSettingsSection: React.FC = () => {
  const { value, setKind, setLevel, setElo } = useEngineStrength();
  const engineDifficulty = value.level;
  const setEngineDifficulty = (level: number) =>
    setLevel(level as EngineDifficultyLevel);
  const currentPreset = getEngineDifficultyConfig(engineDifficulty);

  return (
    <div className="settings-section" data-testid="settings-section-engine">
      <div className="settings-group">
        <div className="settings-group-header">
          <label
            htmlFor={
              value.kind === "elo"
                ? "settings-elo-range"
                : "range-engine-difficulty"
            }
            className="settings-group-title"
          >
            Default Computer Opponent Strength
          </label>
          <span className="settings-group-subtitle">
            The strength New Game starts with: a level, or an Elo on Stockfish
            19&apos;s engine rating scale
          </span>
        </div>

        <EngineStrengthControls
          idPrefix="settings"
          kind={value.kind}
          elo={value.elo}
          onKindChange={setKind}
          onEloChange={setElo}
        >
          <div className="difficulty-slider-container">
            <div className="difficulty-slider-header">
              <span
                className="difficulty-level-indicator"
                data-testid="engine-difficulty-level-label"
              >
                Level {currentPreset.level} – {currentPreset.label}
              </span>
              <span
                className="difficulty-level-badge"
                data-testid="engine-difficulty-stats-badge"
              >
                Skill {currentPreset.skillLevel}/20 · Depth{" "}
                {currentPreset.depth}
                {randomMovesNote(currentPreset.randomMoveRate)}
              </span>
            </div>

            <input
              id="range-engine-difficulty"
              type="range"
              min="1"
              max="8"
              step="1"
              value={engineDifficulty}
              className="range-slider range-slider--engine"
              data-testid="slider-engine-difficulty"
              aria-label="Engine difficulty level"
              aria-valuemin={1}
              aria-valuemax={8}
              aria-valuenow={engineDifficulty}
              aria-valuetext={`Level ${currentPreset.level}, ${currentPreset.label}`}
              onChange={(e) => setEngineDifficulty(Number(e.target.value))}
            />

            <div className="difficulty-ticks" aria-hidden="true">
              {DIFFICULTY_PRESETS.map((p) => (
                <span
                  key={p.level}
                  className={`difficulty-tick ${
                    p.level === engineDifficulty
                      ? "difficulty-tick--active"
                      : ""
                  }`}
                  onClick={() => setEngineDifficulty(p.level)}
                >
                  {p.level}
                </span>
              ))}
            </div>
          </div>

          <div
            className="difficulty-details-card"
            data-testid="engine-difficulty-details-card"
          >
            <p
              className="difficulty-details-desc"
              data-testid="engine-difficulty-description"
            >
              {currentPreset.description}
            </p>
            <div className="difficulty-details-meta">
              <span className="meta-tag">
                Max Think: {currentPreset.movetimeMs}ms
              </span>
              <span className="meta-tag">Stockfish 19 Lite · one thread</span>
            </div>
          </div>
        </EngineStrengthControls>
      </div>
    </div>
  );
};
