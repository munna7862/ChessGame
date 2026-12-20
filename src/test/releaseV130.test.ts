import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseReleaseNotes } from "../../scripts/extract_release_notes.mjs";

/**
 * Phase 13 · Sprint 36: Release v1.3.0
 * Reference: docs/testing/test_cases_catalog_P13_S36.md
 */
describe("Phase 13 · Sprint 36: Release v1.3.0 notes", () => {
  const rootDir = path.resolve(__dirname, "../..");
  const read = (file: string) =>
    fs.readFileSync(path.join(rootDir, file), "utf-8");

  it("TC-P13S36-01: CHANGELOG.md lists 1.3.0 above 1.2.0", () => {
    const content = read("CHANGELOG.md");
    const v130 = content.indexOf("## [1.3.0] - 2026-12-20");
    const v120 = content.indexOf("## [1.2.0] - 2026-12-19");
    expect(v130).toBeGreaterThan(-1);
    expect(v120).toBeGreaterThan(v130);
    const section = content.slice(v130, v120);
    expect(section).toContain("### Added");
    expect(section).toContain("### Fixed");
    expect(section).toContain("**Puzzles:**");
    expect(section).toContain("Lichess puzzle database (CC0)");
    expect(section).toContain("The page no longer scrolls as moves are played");
  });

  it("TC-P13S36-02: the release body for v1.3.0 is only the 1.3.0 notes", () => {
    const body = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.3.0");
    expect(body.startsWith("# ChessForge v1.3.0 Release Notes")).toBe(true);
    expect(body).toContain("Product Version:** `1.3.0`");
    expect(body).toContain("## What's New");
    expect(body).toContain("### Puzzles");
    expect(body).toContain("### Fixes");
    expect(body).toContain("## Known Limitations");
    expect(body).not.toContain("ChessForge v1.2.0 Release Notes");
    expect(body).not.toContain("ChessForge v1.1.0 Release Notes");
    expect(body).not.toContain("ChessForge v1.0.0 Release Notes");
  });

  it("TC-P13S36-03: the older release bodies are unchanged by the new section", () => {
    const notes = read("RELEASE_NOTES.md");
    for (const version of ["1.2.0", "1.1.0", "1.0.0"]) {
      const body = parseReleaseNotes(notes, `v${version}`);
      expect(body.startsWith(`# ChessForge v${version} Release Notes`)).toBe(
        true
      );
      expect(body).not.toContain("ChessForge v1.3.0 Release Notes");
    }
    expect(parseReleaseNotes(notes, "v1.2.0")).toContain(
      "Product Version:** `1.2.0`"
    );
  });
});
