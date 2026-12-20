import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseReleaseNotes } from "../../scripts/extract_release_notes.mjs";

/**
 * Phase 13 · Sprint 40: Release v1.4.0
 * Reference: docs/testing/test_cases_catalog_P13_S40.md
 */
describe("Phase 13 · Sprint 40: Release v1.4.0 notes", () => {
  const rootDir = path.resolve(__dirname, "../..");
  const read = (file: string) =>
    fs.readFileSync(path.join(rootDir, file), "utf-8");

  it("TC-P13S40-01: CHANGELOG.md lists 1.4.0 above 1.3.0", () => {
    const content = read("CHANGELOG.md");
    const v140 = content.indexOf("## [1.4.0] - 2026-12-20");
    const v130 = content.indexOf("## [1.3.0] - 2026-12-20");
    expect(v140).toBeGreaterThan(-1);
    expect(v130).toBeGreaterThan(v140);
    const section = content.slice(v140, v130);
    for (const heading of ["### Added", "### Changed", "### Fixed"]) {
      expect(section).toContain(heading);
    }
    expect(section).toContain("**Elo opponents:**");
    expect(section).toContain("**Move hints:**");
    expect(section).toContain("**Game library:**");
    expect(section).toContain("**Stockfish 19:**");
    expect(section).toContain("Levels 1 to 3 were retuned");
  });

  it("TC-P13S40-02: the release body for v1.4.0 is only the 1.4.0 notes", () => {
    const body = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.4.0");
    expect(body.startsWith("# ChessForge v1.4.0 Release Notes")).toBe(true);
    expect(body).toContain("Product Version:** `1.4.0`");
    for (const part of [
      "### Stockfish 19 and Elo Opponents",
      "### Move Hints",
      "### Game Library",
      "### Fixes",
      "## Installing",
      "GNU GPL v3",
      "## Known Limitations",
      "116 to 141 MB",
      "no separate backup",
      "not a FIDE or online rating",
    ]) {
      expect(body).toContain(part);
    }
    expect(body).not.toContain("< 150");
    for (const older of ["1.3.0", "1.2.0", "1.1.0", "1.0.0"]) {
      expect(body).not.toContain(`ChessForge v${older} Release Notes`);
    }
  });

  it("TC-P13S40-03: the older release bodies are unchanged by the new section", () => {
    const notes = read("RELEASE_NOTES.md");
    for (const version of ["1.3.0", "1.2.0", "1.1.0", "1.0.0"]) {
      const body = parseReleaseNotes(notes, `v${version}`);
      expect(body.startsWith(`# ChessForge v${version} Release Notes`)).toBe(
        true
      );
      expect(body).not.toContain("ChessForge v1.4.0 Release Notes");
    }
    expect(parseReleaseNotes(notes, "v1.3.0")).toContain(
      "Product Version:** `1.3.0`"
    );
  });
});
