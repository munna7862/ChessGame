import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseReleaseNotes } from "../../scripts/extract_release_notes.mjs";

/**
 * Phase 13 · Sprint 30: Release v1.1.0
 * Reference: docs/testing/test_cases_catalog_P13_S30.md
 */
describe("Phase 13 · Sprint 30: Release v1.1.0 notes", () => {
  const rootDir = path.resolve(__dirname, "../..");
  const read = (file: string) =>
    fs.readFileSync(path.join(rootDir, file), "utf-8");

  it("TC-P13S30-01: CHANGELOG.md lists 1.1.0 above 1.0.0", () => {
    const content = read("CHANGELOG.md");
    const v110 = content.indexOf("## [1.1.0] - 2026-12-12");
    const v100 = content.indexOf("## [1.0.0] - 2026-08-20");
    expect(v110).toBeGreaterThan(-1);
    expect(v100).toBeGreaterThan(v110);
    const section = content.slice(v110, v100);
    expect(section).toContain("### Added");
    expect(section).toContain("### Fixed");
    expect(section).toContain("Chess960");
    expect(section).toContain("PGN Export Options");
  });

  it("TC-P13S30-02: the release body for v1.1.0 is only the 1.1.0 notes", () => {
    const body = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.1.0");
    expect(body.startsWith("# ChessForge v1.1.0 Release Notes")).toBe(true);
    expect(body).toContain("Product Version:** `1.1.0`");
    expect(body).toContain("## What's New");
    expect(body).toContain("## Known Limitations");
    expect(body).not.toContain("ChessForge v1.0.0 Release Notes");
  });

  it("TC-P13S30-03: the v1.0.0 release body is unchanged by the new section", () => {
    const body = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.0.0");
    expect(body.startsWith("# ChessForge v1.0.0 Release Notes")).toBe(true);
    expect(body).not.toContain("ChessForge v1.1.0 Release Notes");
  });
});
