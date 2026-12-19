import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseReleaseNotes } from "../../scripts/extract_release_notes.mjs";

/**
 * Phase 13 · Sprint 33: Release v1.2.0
 * Reference: docs/testing/test_cases_catalog_P13_S33.md
 */
describe("Phase 13 · Sprint 33: Release v1.2.0 notes", () => {
  const rootDir = path.resolve(__dirname, "../..");
  const read = (file: string) =>
    fs.readFileSync(path.join(rootDir, file), "utf-8");

  it("TC-P13S33-01: CHANGELOG.md lists 1.2.0 above 1.1.0", () => {
    const content = read("CHANGELOG.md");
    const v120 = content.indexOf("## [1.2.0] - 2026-12-19");
    const v110 = content.indexOf("## [1.1.0] - 2026-12-12");
    expect(v120).toBeGreaterThan(-1);
    expect(v110).toBeGreaterThan(v120);
    const section = content.slice(v120, v110);
    expect(section).toContain("### Added");
    expect(section).toContain("### Fixed");
    expect(section).toContain("Computer vs Computer");
    expect(section).toContain("Endgame Trainer");
  });

  it("TC-P13S33-02: the release body for v1.2.0 is only the 1.2.0 notes", () => {
    const body = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.2.0");
    expect(body.startsWith("# ChessForge v1.2.0 Release Notes")).toBe(true);
    expect(body).toContain("Product Version:** `1.2.0`");
    expect(body).toContain("## What's New");
    expect(body).toContain("### Computer vs Computer");
    expect(body).toContain("### Endgame Trainer");
    expect(body).toContain("## Known Limitations");
    expect(body).not.toContain("ChessForge v1.1.0 Release Notes");
    expect(body).not.toContain("ChessForge v1.0.0 Release Notes");
  });

  it("TC-P13S33-03: the v1.1.0 and v1.0.0 release bodies are unchanged by the new section", () => {
    const notes = read("RELEASE_NOTES.md");
    const v110 = parseReleaseNotes(notes, "v1.1.0");
    expect(v110.startsWith("# ChessForge v1.1.0 Release Notes")).toBe(true);
    expect(v110).toContain("Product Version:** `1.1.0`");
    expect(v110).not.toContain("ChessForge v1.2.0 Release Notes");
    expect(v110).not.toContain("ChessForge v1.0.0 Release Notes");

    const v100 = parseReleaseNotes(notes, "v1.0.0");
    expect(v100.startsWith("# ChessForge v1.0.0 Release Notes")).toBe(true);
    expect(v100).not.toContain("ChessForge v1.2.0 Release Notes");
  });
});
