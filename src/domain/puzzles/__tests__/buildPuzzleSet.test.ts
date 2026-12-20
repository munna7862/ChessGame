// @vitest-environment node
import { describe, it, expect } from "vitest";
import { Readable } from "node:stream";
import { createZstdDecompress, zstdCompressSync } from "node:zlib";
import {
  SELECTION,
  buildPuzzleFile,
  parsePuzzleRow,
  selectPuzzles,
  decompressPzstd,
  type PuzzleSelectionSettings,
} from "../../../../scripts/build_puzzle_set.mjs";
import { FIXTURE_A, FIXTURE_B, FIXTURE_C } from "./puzzleFixtures";

/**
 * Phase 13 · Sprint 34, TC-P13S34-05: the build script's selection and its
 * pzstd decompression, run on small fixtures.
 * Reference: docs/testing/test_cases_catalog_P13_S34.md
 */

const HEADER =
  "PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate";

function row(
  id: string,
  fen: string,
  moves: readonly string[],
  rating: number,
  themes: string,
  overrides: { deviation?: number; popularity?: number; plays?: number } = {}
): string {
  return [
    id,
    fen,
    moves.join(" "),
    rating,
    overrides.deviation ?? 75,
    overrides.popularity ?? 95,
    overrides.plays ?? 5000,
    themes,
    `https://lichess.org/xyz#${id}`,
    "",
    "",
  ].join(",");
}

const SMALL: PuzzleSelectionSettings = {
  ...SELECTION,
  perBand: 1,
  minPerTheme: 1,
  themes: ["fork", "pin"],
};

const ROWS = [
  HEADER,
  row("a001", FIXTURE_B.fen, FIXTURE_B.moves, 1500, "mateIn2 fork"),
  row("a002", FIXTURE_A.fen, FIXTURE_A.moves, 900, "pin", { popularity: 40 }),
  row("a003", FIXTURE_A.fen, ["a6a5", "e1e9"], 900, "pin"),
  row("a004", FIXTURE_A.fen, FIXTURE_A.moves, 900, "pin mateIn1"),
  row("a005", FIXTURE_B.fen, FIXTURE_B.moves, 1550, "fork"),
  row("a006", FIXTURE_C.fen, FIXTURE_C.moves, 2000, "endgame", { plays: 50 }),
  row("a007", FIXTURE_C.fen, FIXTURE_C.moves, 2050, "endgame", {
    deviation: 120,
  }),
  row("a008", FIXTURE_C.fen, FIXTURE_C.moves, 2100, "endgame promotion"),
  row("a009", FIXTURE_C.fen, FIXTURE_C.moves, 2200, "endgame"),
];

/** Runs a stream to its end and reports the text and any error. */
function readAll(
  stream: NodeJS.ReadableStream
): Promise<{ text: string; error: string | null }> {
  return new Promise((resolve) => {
    let text = "";
    stream.on("data", (chunk: Buffer) => {
      text += chunk.toString();
    });
    stream.on("error", (error: Error) =>
      resolve({ text, error: error.message })
    );
    stream.on("end", () => resolve({ text, error: null }));
  });
}

/** A pzstd block: a skippable frame holding the size of the frame after it. */
function pzstdBlock(text: string): Buffer {
  const frame = zstdCompressSync(Buffer.from(text));
  const skippable = Buffer.alloc(12);
  skippable.writeUInt32LE(0x184d2a50, 0);
  skippable.writeUInt32LE(4, 4);
  skippable.writeUInt32LE(frame.length, 8);
  return Buffer.concat([skippable, frame]);
}

/** Feeds a buffer to a stream a few bytes at a time. */
function trickle(buffer: Buffer, size: number): Readable {
  const parts: Buffer[] = [];
  for (let i = 0; i < buffer.length; i += size) {
    parts.push(buffer.subarray(i, i + size));
  }
  return Readable.from(parts);
}

describe("build_puzzle_set.mjs (TC-P13S34-05)", () => {
  it("parses a database row and skips the header", () => {
    expect(parsePuzzleRow(HEADER)).toBeNull();
    expect(parsePuzzleRow(ROWS[1]!)).toEqual({
      id: "a001",
      fen: FIXTURE_B.fen,
      moves: FIXTURE_B.moves,
      rating: 1500,
      ratingDeviation: 75,
      popularity: 95,
      plays: 5000,
      themes: ["mateIn2", "fork"],
    });
  });

  it("applies the quality filters, leaves out an illegal line, and fills the quotas in id order", () => {
    const picked = selectPuzzles(ROWS, SMALL);
    // a002 (popularity), a003 (illegal), a006 (plays) and a007 (deviation)
    // are left out; a005 and a009 come after their bands are full.
    expect(picked?.map((p) => p.id)).toEqual(["a001", "a004", "a008"]);
  });

  it("keeps only id, fen, moves, rating and themes", () => {
    const [first] = selectPuzzles(ROWS, SMALL) ?? [];
    expect(first).toEqual({
      id: "a001",
      fen: FIXTURE_B.fen,
      moves: FIXTURE_B.moves,
      rating: 1500,
      themes: ["mateIn2", "fork"],
    });
  });

  it("stops reading once the quotas are met", () => {
    const read: string[] = [];
    function* lines() {
      for (const line of ROWS) {
        read.push(line);
        yield line;
      }
    }
    selectPuzzles(lines(), SMALL);
    expect(read.at(-1)).toBe(ROWS[8]);
  });

  it("returns none when the quotas cannot be met", () => {
    expect(selectPuzzles(ROWS.slice(0, 6), SMALL)).toBeNull();
  });

  it("gives the same set on a second run, and records its provenance", () => {
    const first = selectPuzzles(ROWS, SMALL);
    const second = selectPuzzles(ROWS, SMALL);
    expect(second).toEqual(first);
    const file = buildPuzzleFile(first ?? [], "2026-12-01", SMALL);
    expect(file.source).toContain("database.lichess.org");
    expect(file.license).toContain("CC0");
    expect(file.databaseDate).toBe("2026-12-01");
    expect(file.selection).toEqual(SMALL);
    expect(file.puzzles).toEqual(first);
  });

  it("decompresses pzstd output frame by frame, where Node's streaming zstd fails or stops after one frame", async () => {
    const expected = "PuzzleId,FEN\na001,8/8 w\na002,8/8 b\n";
    const input = Buffer.concat([
      pzstdBlock("PuzzleId,FEN\n"),
      pzstdBlock("a001,8/8 w\n"),
      pzstdBlock("a002,8/8 b\n"),
    ]);
    const raw = await readAll(trickle(input, 64).pipe(createZstdDecompress()));
    expect(raw.error !== null || raw.text !== expected).toBe(true);
    for (const size of [3, 64, input.length]) {
      const decoded = await readAll(
        trickle(input, size).pipe(decompressPzstd())
      );
      expect(decoded).toEqual({ text: expected, error: null });
    }
  });

  it("decompresses a single zstd frame with no skippable frames at the end", async () => {
    const plain = zstdCompressSync(Buffer.from("plain text\n"));
    const decoded = await readAll(trickle(plain, 5).pipe(decompressPzstd()));
    expect(decoded).toEqual({ text: "plain text\n", error: null });
  });

  it("reports input that ends inside a frame", async () => {
    const block = pzstdBlock("a001,8/8 w\n");
    const decoded = await readAll(
      trickle(block.subarray(0, block.length - 2), 4).pipe(decompressPzstd())
    );
    expect(decoded.error).toBe("The compressed input ended inside a frame.");
  });
});
