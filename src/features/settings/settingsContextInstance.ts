import { createContext } from "react";
import type {
  BoardTheme,
  CoordinateStyle,
  UiTheme,
  PieceSet,
  PersistedSettings,
  PartialPersistedSettings,
  PersistenceError,
  Result,
} from "../../domain/persistence";
import type { SettingsService } from "../../domain/persistence/settings/SettingsService";

export interface SettingsContextValue {
  readonly settings: PersistedSettings;
  readonly settingsService: SettingsService;
  readonly updateSettings: (
    patch: PartialPersistedSettings
  ) => Result<PersistedSettings, PersistenceError>;
  readonly resetSettings: () => Result<PersistedSettings, PersistenceError>;
  readonly setBoardTheme: (theme: BoardTheme) => void;
  readonly setUiTheme: (theme: UiTheme) => void;
  readonly setPieceSet: (pieceSet: PieceSet) => void;
  readonly setShowCoordinates: (show: boolean) => void;
  readonly setCoordinateStyle: (style: CoordinateStyle) => void;
  readonly setShowLegalMoves: (show: boolean) => void;
  readonly setShowLastMove: (show: boolean) => void;
  readonly setShowEvalBar: (show: boolean) => void;
  readonly setEngineLines: (lines: number) => void;
  readonly setHints: (enabled: boolean) => void;
  readonly setExplainHints: (enabled: boolean) => void;
  readonly setSaveToLibrary: (enabled: boolean) => void;
  readonly setLibraryIncludeCvC: (enabled: boolean) => void;
  readonly setSoundEnabled: (enabled: boolean) => void;
  readonly setAutoQueen: (enabled: boolean) => void;
  readonly setEngineDifficulty: (difficulty: number) => void;
  readonly setReducedMotion: (enabled: boolean) => void;
  readonly setVolume: (volume: number) => void;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
