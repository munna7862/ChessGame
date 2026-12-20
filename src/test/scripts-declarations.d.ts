declare module "*/release_checksums.mjs" {
  export interface ChecksumEntry {
    filePath: string;
    filename: string;
    hash: string;
    line: string;
  }

  export interface ChecksumResult {
    entries: ChecksumEntry[];
    content: string;
  }

  export interface ChecksumVerifyDetail {
    filename: string;
    expected: string;
    actual?: string;
    status: "OK" | "FAILED" | "MISSING";
  }

  export interface ChecksumVerifyResult {
    total: number;
    passed: number;
    failed: number;
    missing: number;
    details: ChecksumVerifyDetail[];
  }

  export interface GenerateChecksumsOptions {
    extensions?: string[];
    useBasename?: boolean;
  }

  export function calculateFileHash(filePath: string): string;
  export function formatChecksumLine(hash: string, filename: string): string;
  export function scanReleaseFiles(
    dirPath: string,
    extensions?: string[]
  ): string[];
  export function generateChecksums(
    dirPath: string,
    options?: GenerateChecksumsOptions
  ): ChecksumResult;
  export function writeChecksumsFile(outputPath: string, content: string): void;
  export function verifyChecksumsFile(
    checksumFilePath: string,
    baseDir: string
  ): ChecksumVerifyResult;
}

declare module "*/extract_release_notes.mjs" {
  export function normalizeVersion(rawVersion?: string): string;
  export function parseReleaseNotes(
    markdownContent: string,
    targetVersion: string
  ): string;
  export function extractReleaseNotesFromFile(
    filePath: string,
    targetVersion: string
  ): string;
}

declare module "*/build_puzzle_set.mjs" {
  import type { Transform } from "node:stream";

  export interface PuzzleBand {
    readonly id: string;
    readonly minRating: number;
    readonly maxRating: number;
  }

  export interface PuzzleSelectionSettings {
    readonly minPopularity: number;
    readonly minPlays: number;
    readonly maxRatingDeviation: number;
    readonly minMoves: number;
    readonly maxMoves: number;
    readonly perBand: number;
    readonly minPerTheme: number;
    readonly bands: readonly PuzzleBand[];
    readonly themes: readonly string[];
  }

  export interface PuzzleRow {
    readonly id: string;
    readonly fen: string;
    readonly moves: string[];
    readonly rating: number;
    readonly ratingDeviation: number;
    readonly popularity: number;
    readonly plays: number;
    readonly themes: string[];
  }

  export interface BundledPuzzle {
    readonly id: string;
    readonly fen: string;
    readonly moves: string[];
    readonly rating: number;
    readonly themes: string[];
  }

  export const SELECTION: PuzzleSelectionSettings;
  export function parsePuzzleRow(line: string): PuzzleRow | null;
  export function passesQuality(
    row: PuzzleRow,
    settings?: PuzzleSelectionSettings
  ): boolean;
  export function bandOf(
    rating: number,
    settings?: PuzzleSelectionSettings
  ): string | null;
  export function isLineLegal(fen: string, moves: readonly string[]): boolean;
  export function selectPuzzles(
    lines: Iterable<string>,
    settings?: PuzzleSelectionSettings
  ): BundledPuzzle[] | null;
  export function buildPuzzleFile(
    puzzles: readonly BundledPuzzle[],
    databaseDate: string,
    settings?: PuzzleSelectionSettings
  ): {
    source: string;
    license: string;
    databaseDate: string;
    generator: string;
    selection: PuzzleSelectionSettings;
    puzzles: readonly BundledPuzzle[];
  };
  export function decompressPzstd(): Transform;
}
