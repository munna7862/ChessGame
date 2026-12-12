import { describe, it, expect } from "vitest";
import { SettingsService } from "../settings/SettingsService";
import { PersistenceService } from "../PersistenceService";
import { InMemoryPersistenceAdapter } from "../adapters/InMemoryPersistenceAdapter";
import {
  sanitizeSettings,
  validatePartialSettings,
  validateSettings,
} from "../settings/settingsValidation";
import { DEFAULT_PERSISTED_SETTINGS, PersistedSettingsSchema } from "../schema";
import { isErr, isOk } from "../errors";

describe("Phase 12 · Sprint 05B: showEvalBar setting (TC-P12S05B-20 to -22)", () => {
  it("TC-P12S05B-20: defaults to off and keeps older saved settings valid", () => {
    expect(DEFAULT_PERSISTED_SETTINGS.showEvalBar).toBe(false);

    const { showEvalBar: _omitted, ...legacy } = DEFAULT_PERSISTED_SETTINGS;
    expect(_omitted).toBe(false);
    expect(PersistedSettingsSchema.parse(legacy).showEvalBar).toBe(false);

    const result = validateSettings(legacy);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.data.showEvalBar).toBe(false);
    }
  });

  it("TC-P12S05B-21: sanitizes a corrupt value to the default and rejects invalid patches", () => {
    expect(
      sanitizeSettings({ ...DEFAULT_PERSISTED_SETTINGS, showEvalBar: "yes" })
        .showEvalBar
    ).toBe(false);
    expect(
      sanitizeSettings({ ...DEFAULT_PERSISTED_SETTINGS, showEvalBar: true })
        .showEvalBar
    ).toBe(true);
    expect(isErr(validatePartialSettings({ showEvalBar: 1 }))).toBe(true);
    expect(isOk(validatePartialSettings({ showEvalBar: true }))).toBe(true);
  });

  it("TC-P12S05B-22: persists the toggle across service restarts without touching other settings", () => {
    const persistenceService = new PersistenceService({
      adapter: new InMemoryPersistenceAdapter(),
    });
    const service = new SettingsService({ persistenceService });
    const updated = service.updateSettings({ showEvalBar: true });
    expect(isOk(updated)).toBe(true);

    const reloaded = new SettingsService({ persistenceService }).getSettings();
    expect(reloaded).toEqual({
      ...DEFAULT_PERSISTED_SETTINGS,
      showEvalBar: true,
    });
  });
});
