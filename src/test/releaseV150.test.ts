import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseReleaseNotes } from "../../scripts/extract_release_notes.mjs";
import { scanReleaseFiles } from "../../scripts/release_checksums.mjs";

/**
 * Phase 14 · Sprint 06: Release v1.5.0
 * Reference: docs/testing/test_cases_catalog_P14_S06.md
 */
const rootDir = path.resolve(__dirname, "../..");
const read = (file: string) =>
  fs.readFileSync(path.join(rootDir, file), "utf-8");

/** One job of a workflow, from its name to the next job's. */
function job(workflow: string, name: string): string {
  const after = workflow.split(`\n  ${name}:\n`)[1] ?? "";
  return after.split(/\n {2}[a-z][a-z-]*:\n/)[0] ?? "";
}

describe("Phase 14 · Sprint 06: Release v1.5.0", () => {
  it("TC-P14S06-02: CHANGELOG.md lists 1.5.0 above 1.4.0", () => {
    const content = read("CHANGELOG.md");
    const v150 = content.indexOf("## [1.5.0] - ");
    const v140 = content.indexOf("## [1.4.0] - 2026-12-20");
    expect(v150).toBeGreaterThan(-1);
    expect(v140).toBeGreaterThan(v150);
    const section = content.slice(v150, v140);
    for (const heading of ["### Added", "### Changed", "### Fixed"]) {
      expect(section).toContain(heading);
    }
    expect(section).toContain("**Android app:**");
  });

  it("TC-P14S06-03: the release body for v1.5.0 is only the 1.5.0 notes, with how to install on both", () => {
    const body = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.5.0");
    expect(body.startsWith("# ChessForge v1.5.0 Release Notes")).toBe(true);
    for (const part of [
      "Product Version:** `1.5.0`",
      "ChessForge_1.5.0_android.apk",
      "checksums.txt",
      "Android 8",
      "GNU GPL v3",
      "github.com/nmrugg/stockfish.js",
      "## Known Limitations",
    ]) {
      expect(body).toContain(part);
    }
    expect(body).not.toContain("ChessForge v1.4.0 Release Notes");
    const older = parseReleaseNotes(read("RELEASE_NOTES.md"), "v1.4.0");
    expect(older.startsWith("# ChessForge v1.4.0 Release Notes")).toBe(true);
    expect(older).not.toContain("1.5.0");
  });

  it("TC-P14S06-04: nothing is published without the Android app, signed with the owner's key", () => {
    const workflow = read(".github/workflows/release.yml");
    const publish = job(workflow, "publish-github-release");
    expect(publish).toMatch(/needs:\s*\[[^\]]*build-android-release/);
    expect(publish).toContain("release-bundle/android/*.apk");
    const android = job(workflow, "build-android-release");
    expect(android).not.toMatch(/^ {4}needs:/m);
    // The key is on disk for one step, and only the steps that need it see it.
    expect(android).toContain(`trap 'rm -f "$ANDROID_KEYSTORE_FILE"' EXIT`);
    expect(android.match(/secrets\.ANDROID_KEYSTORE_BASE64/g)).toHaveLength(2);
    expect(android).toMatch(
      /IS_DRY_RUN" = "true"[\s\S]*SIGNED_BY=test[\s\S]*else[\s\S]*exit 1/
    );
    expect(android).toContain("android/release-certificate.sha256");
    for (const [, action] of android.matchAll(/uses:\s*(\S+)/g)) {
      expect(action).toMatch(/@[0-9a-f]{40}$/);
    }
  });

  it("TC-P14S06-05: checksums.txt lists the APK too", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "chessforge-apk-"));
    try {
      fs.writeFileSync(path.join(dir, "ChessForge_1.5.0_android.apk"), "x");
      expect(scanReleaseFiles(dir).map((f) => path.basename(f))).toEqual([
        "ChessForge_1.5.0_android.apk",
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true });
    }
  });

  it("TC-P14S06-07: the repository and the packages say GPL-3.0", () => {
    const licence = read("LICENSE");
    expect(licence).toBe(read("public/vendor/stockfish/Copying.txt"));
    expect(licence).toContain("GNU GENERAL PUBLIC LICENSE");
    expect(JSON.parse(read("package.json")).license).toBe("GPL-3.0-only");
    expect(read("src-tauri/Cargo.toml")).toContain('license = "GPL-3.0-only"');
    expect(read("src-tauri/tauri.conf.json")).not.toMatch(
      /all rights reserved/i
    );
  });

  it("TC-P14S06-08: the notices name every npm package that ships", () => {
    const notices = read("public/licences/third-party.txt");
    const { packages } = JSON.parse(read("package-lock.json")) as {
      packages: Record<string, { dev?: boolean; license?: string }>;
    };
    const shipped = Object.entries(packages).filter(
      ([place, entry]) => place && !entry.dev
    );
    expect(shipped.length).toBeGreaterThan(10);
    for (const [place, entry] of shipped) {
      const name = place.split("node_modules/").pop();
      expect(notices).toContain(`\n${name} (${entry.license})\n`);
    }
  });

  it("TC-P14S06-06: a certificate in the repository is a fingerprint and not the test key's", () => {
    const file = path.join(rootDir, "android/release-certificate.sha256");
    // The owner's step; the release workflow stops without it.
    if (!fs.existsSync(file)) return;
    const fingerprint = fs.readFileSync(file, "utf-8").trim();
    expect(fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(read("scripts/android/check_apk.sh")).not.toContain(fingerprint);
  });
});
