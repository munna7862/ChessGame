#!/usr/bin/env node
/**
 * Generates src/domain/openings/ecoPositions.json from the lichess
 * chess-openings dataset (https://github.com/lichess-org/chess-openings,
 * CC0 1.0 Public Domain Dedication).
 *
 * Usage:
 *   node scripts/generate_eco_openings.mjs <dir-with-a..e.tsv> [output.json]
 *
 * Each TSV row (eco, name, pgn) is replayed with chess.js and keyed by the
 * resulting position (piece placement, side to move and castling rights).
 * The en passant field is left out of the key so the lookup does not depend
 * on how a FEN writer reports en passant squares.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Chess } from "chess.js";

const [, , sourceDir, outArg] = process.argv;
if (!sourceDir) {
  console.error(
    "Usage: node scripts/generate_eco_openings.mjs <dir-with-a..e.tsv> [output.json]"
  );
  process.exit(1);
}
const outputPath = resolve(outArg ?? "src/domain/openings/ecoPositions.json");

export function positionKey(fen) {
  const [placement, side, castling] = fen.trim().split(/\s+/);
  return `${placement} ${side} ${castling}`;
}

const table = new Map();
let rows = 0;
let duplicates = 0;

for (const file of ["a", "b", "c", "d", "e"]) {
  const text = readFileSync(join(sourceDir, `${file}.tsv`), "utf8");
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  for (const line of lines.slice(1)) {
    const [eco, name, pgn] = line.split("\t");
    if (!eco || !name || !pgn || !/^[A-E]\d{2}$/.test(eco)) {
      throw new Error(`Malformed row in ${file}.tsv: ${line}`);
    }
    const chess = new Chess();
    chess.loadPgn(pgn);
    const key = positionKey(chess.fen());
    rows += 1;
    if (table.has(key)) {
      duplicates += 1;
      continue;
    }
    table.set(key, `${eco}|${name}`);
  }
}

const sorted = Object.fromEntries(
  [...table.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
);
writeFileSync(outputPath, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(
  `Wrote ${table.size} positions from ${rows} rows (${duplicates} duplicate positions skipped) to ${outputPath}`
);
