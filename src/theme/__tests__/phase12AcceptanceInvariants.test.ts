import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

/**
 * Phase 12 · Sprint 06: style invariants for the Phase 12 UI surfaces.
 * Reference: docs/testing/test_cases_catalog_P12_S06.md (TC-P12S06-01 to -04)
 */

const SRC = path.resolve(__dirname, "../..");
const read = (relative: string): string =>
  fs.readFileSync(path.join(SRC, relative), "utf-8");

const PHASE_12_COMPONENT_STYLES = [
  "components/Toast.css",
  "features/board/Board.css",
  "features/board/BoardAnnotationOverlay.css",
  "features/engine/EvaluationBar.css",
] as const;

/** Styles that animate and also honour the in-app Reduced Motion setting. */
const IN_APP_REDUCED_MOTION_CLASSES: Record<string, string> = {
  "components/Toast.css": ".toast-container--reduced-motion",
  "features/engine/EvaluationBar.css": ".evaluation-bar--reduced-motion",
};

const forcedColorsBlocks = (css: string): string[] => {
  const blocks: string[] = [];
  const marker = /@media\s*\(forced-colors:\s*active\)/g;
  let match: RegExpExecArray | null;
  while ((match = marker.exec(css)) !== null) {
    const open = css.indexOf("{", match.index);
    let depth = 0;
    let end = open;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") depth++;
      if (css[i] === "}") depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
    blocks.push(css.slice(open, end + 1));
  }
  return blocks;
};

const SYSTEM_COLOR =
  /\b(Canvas|CanvasText|Highlight|HighlightText|ButtonText|ButtonFace|LinkText|GrayText)\b/;

describe("Phase 12 · Sprint 06: UI surface style invariants", () => {
  it("TC-P12S06-01: every Phase 12 component stylesheet has a forced-colors block that uses system colors", () => {
    for (const file of PHASE_12_COMPONENT_STYLES) {
      const blocks = forcedColorsBlocks(read(file));
      expect(
        blocks.length,
        `${file} has no forced-colors block`
      ).toBeGreaterThan(0);
      expect(
        blocks.some((block) => SYSTEM_COLOR.test(block)),
        `${file} forced-colors block uses no system color`
      ).toBe(true);
    }
  });

  it("TC-P12S06-02: animated Phase 12 surfaces switch off motion for both the OS and the in-app setting", () => {
    for (const [file, className] of Object.entries(
      IN_APP_REDUCED_MOTION_CLASSES
    )) {
      const css = read(file);
      expect(css, `${file} lacks ${className}`).toContain(className);
      expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    }
  });

  it("TC-P12S06-03: the global reduced-motion rule still neutralises transitions and animations", () => {
    const tokens = read("theme/tokens.css");
    const start = tokens.search(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)/
    );
    expect(start).toBeGreaterThanOrEqual(0);
    const block = tokens.slice(start, start + 400);
    expect(block).toContain("transition-duration: 0.001ms !important");
    expect(block).toContain("animation-duration: 0.001ms !important");
  });

  it("TC-P12S06-04: overlays never intercept board input and the eval wrapper adds no box while off", () => {
    expect(read("features/board/BoardAnnotationOverlay.css")).toMatch(
      /pointer-events:\s*none/
    );
    expect(read("features/engine/EvaluationBar.css")).toMatch(
      /\.evaluation-bar__label\s*\{[^}]*pointer-events:\s*none/
    );
    expect(read("App.css")).toMatch(
      /\.board-with-eval\s*\{\s*display:\s*contents;\s*\}/
    );
  });
});
