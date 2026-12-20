import { useCallback, useSyncExternalStore } from "react";
import { z } from "zod";
import {
  DEFAULT_DIFFICULTY_LEVEL,
  DEFAULT_ENGINE_ELO,
  EngineDifficultyLevelSchema,
  STORAGE_KEY_ENGINE_DIFFICULTY,
  clampUiElo,
  type EngineDifficultyLevel,
  type EngineStrength,
} from "./difficulty";

/**
 * The one stored default computer strength (P13-S37). Both the New Game
 * dialog and Settings › Engine read and change it.
 *
 * It keeps the last level and the last Elo, so switching between Level and
 * Elo brings back the value used before.
 */
export interface DefaultEngineStrength {
  readonly kind: "level" | "elo";
  readonly level: EngineDifficultyLevel;
  readonly elo: number;
}

export const STORAGE_KEY_ENGINE_STRENGTH = "chessforge:engine_strength_v1";

const StoredStrengthSchema = z.object({
  kind: z.enum(["level", "elo"]),
  level: EngineDifficultyLevelSchema,
  elo: z.number().int(),
});

const FALLBACK: DefaultEngineStrength = {
  kind: "level",
  level: DEFAULT_DIFFICULTY_LEVEL,
  elo: DEFAULT_ENGINE_ELO,
};

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" && window.localStorage
      ? window.localStorage
      : null;
  } catch {
    return null;
  }
}

/**
 * Reads the stored default. Before Sprint 37 the New Game dialog kept only
 * a level, under `chessforge:engine_difficulty_v1`; a first read seeds the
 * default from it.
 */
export function loadDefaultEngineStrength(): DefaultEngineStrength {
  const store = storage();
  if (!store) return FALLBACK;
  try {
    const raw = store.getItem(STORAGE_KEY_ENGINE_STRENGTH);
    if (raw) {
      const parsed = StoredStrengthSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return { ...parsed.data, elo: clampUiElo(parsed.data.elo) };
      }
    }
    const legacy = EngineDifficultyLevelSchema.safeParse(
      Number(store.getItem(STORAGE_KEY_ENGINE_DIFFICULTY))
    );
    return legacy.success ? { ...FALLBACK, level: legacy.data } : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

let cached: DefaultEngineStrength | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): DefaultEngineStrength {
  if (cached === null) {
    cached = loadDefaultEngineStrength();
  }
  return cached;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stores a new default and tells every component that shows it. */
export function saveDefaultEngineStrength(next: DefaultEngineStrength): void {
  const value: DefaultEngineStrength = {
    kind: next.kind,
    level: EngineDifficultyLevelSchema.safeParse(next.level).success
      ? next.level
      : DEFAULT_DIFFICULTY_LEVEL,
    elo: clampUiElo(next.elo),
  };
  cached = value;
  const store = storage();
  if (store) {
    try {
      store.setItem(STORAGE_KEY_ENGINE_STRENGTH, JSON.stringify(value));
    } catch {
      // A full or blocked storage keeps the default for this session only.
    }
  }
  for (const listener of listeners) listener();
}

/** Forgets the cached value, so the next read comes from storage (tests). */
export function resetDefaultEngineStrengthCache(): void {
  cached = null;
}

/** The strength a default describes. */
export function strengthOfDefault(
  value: DefaultEngineStrength
): EngineStrength {
  return value.kind === "elo"
    ? { kind: "elo", elo: value.elo }
    : { kind: "level", level: value.level };
}

export interface UseEngineStrengthResult {
  readonly value: DefaultEngineStrength;
  readonly strength: EngineStrength;
  readonly setKind: (kind: "level" | "elo") => void;
  readonly setLevel: (level: EngineDifficultyLevel) => void;
  readonly setElo: (elo: number) => void;
}

/** React hook for the stored default computer strength. */
export function useEngineStrength(): UseEngineStrengthResult {
  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const setKind = useCallback((kind: "level" | "elo") => {
    saveDefaultEngineStrength({ ...getSnapshot(), kind });
  }, []);
  const setLevel = useCallback((level: EngineDifficultyLevel) => {
    saveDefaultEngineStrength({ ...getSnapshot(), kind: "level", level });
  }, []);
  const setElo = useCallback((elo: number) => {
    saveDefaultEngineStrength({ ...getSnapshot(), kind: "elo", elo });
  }, []);

  return {
    value,
    strength: strengthOfDefault(value),
    setKind,
    setLevel,
    setElo,
  };
}
