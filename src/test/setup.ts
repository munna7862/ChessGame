import "@testing-library/jest-dom";
import { beforeEach } from "vitest";
import { resetDefaultEngineStrengthCache } from "../features/engine/useEngineStrength";

// The default computer strength is cached in memory beside localStorage
// (P13-S37); each test reads it from storage again, as an app start does.
beforeEach(() => {
  resetDefaultEngineStrengthCache();
});
