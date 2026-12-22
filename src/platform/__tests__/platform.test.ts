import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { Capacitor } from "@capacitor/core";
import { isPhoneApp } from "../index";

/**
 * Phase 14 · Sprint 01: one door to the phone.
 * Reference: docs/testing/test_cases_catalog_P14_S01.md (TC-P14S01-02, -03)
 */

const srcDir = path.resolve(__dirname, "../..");

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const IMPORT = /(?:from\s+|import\s*\(?\s*|vi\.mock\(\s*)["']([^"']+)["']/g;
const importsOf = (file: string) =>
  [...fs.readFileSync(file, "utf-8").matchAll(IMPORT)].map((m) => m[1] ?? "");

const topFolder = (file: string) =>
  path.relative(srcDir, file).split(path.sep)[0];

describe("Phone platform boundary (TC-P14S01-02)", () => {
  const files = sourceFiles(srcDir);

  it("only src/platform imports Capacitor", () => {
    const offenders = files
      .filter((f) => topFolder(f) !== "platform")
      .filter((f) => importsOf(f).some((i) => i.startsWith("@capacitor")))
      .map((f) => path.relative(srcDir, f));
    expect(offenders).toEqual([]);
    // The check itself sees imports: this folder has them.
    expect(importsOf(path.join(srcDir, "platform/index.ts"))).toContain(
      "@capacitor/core"
    );
  });

  it("the chess domain does not know the platform", () => {
    const offenders = files
      .filter((f) => topFolder(f) === "domain")
      .filter((f) => importsOf(f).some((i) => /(^|\/)platform(\/|$)/.test(i)))
      .map((f) => path.relative(srcDir, f));
    expect(offenders).toEqual([]);
  });
});

describe("isPhoneApp (TC-P14S01-03)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is false in a browser and in the Windows app", () => {
    expect(isPhoneApp()).toBe(false);
  });

  it("is true when Capacitor reports a native platform", () => {
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
    expect(isPhoneApp()).toBe(true);
  });
});
