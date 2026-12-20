#!/usr/bin/env node
/**
 * Builds src/domain/puzzles/puzzles.json from the Lichess puzzle database
 * (https://database.lichess.org/#puzzles, released under CC0).
 *
 * The script makes no network request. It reads the compressed database
 * (pzstd output, decompressed frame by frame with Node's built-in zstd) from
 * a file, or from standard input when the path is "-":
 *
 *   curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst \
 *     | node scripts/build_puzzle_set.mjs - --database-date 2026-12-01
 *   node scripts/build_puzzle_set.mjs lichess_db_puzzle.csv.zst [output.json]
 *
 * The database is sorted by PuzzleId. Candidates that pass the quality
 * filters are taken in that order until the band and theme quotas can be
 * met, and reading then stops, so the set is the same on every run against
 * the same file.
 */
import { createReadStream, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { Transform } from "node:stream";
import { pathToFileURL } from "node:url";
import { zstdDecompressSync } from "node:zlib";
import { Chess } from "chess.js";

export const SELECTION = Object.freeze({
  minPopularity: 90,
  minPlays: 1000,
  maxRatingDeviation: 80,
  minMoves: 2,
  maxMoves: 8,
  perBand: 200,
  minPerTheme: 20,
  bands: Object.freeze([
    Object.freeze({ id: "easy", minRating: 0, maxRating: 1299 }),
    Object.freeze({ id: "medium", minRating: 1300, maxRating: 1799 }),
    Object.freeze({ id: "hard", minRating: 1800, maxRating: 9999 }),
  ]),
  themes: Object.freeze([
    "mateIn1",
    "mateIn2",
    "fork",
    "pin",
    "skewer",
    "discoveredAttack",
    "hangingPiece",
    "backRankMate",
    "sacrifice",
    "endgame",
  ]),
});

const UCI_PATTERN = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const ID_PATTERN = /^[A-Za-z0-9]{1,16}$/;

/**
 * Parses one CSV row of the database. Returns null for the header and for
 * a row that does not have the expected shape. No field is quoted in the
 * database, so a plain split is enough.
 */
export function parsePuzzleRow(line) {
  const fields = line.trim().split(",");
  if (fields.length < 8) return null;
  const [id, fen, movesText, rating, deviation, popularity, plays, themes] =
    fields;
  if (!ID_PATTERN.test(id) || id === "PuzzleId") return null;
  const moves = movesText.split(" ").filter((move) => move.length > 0);
  const numbers = [rating, deviation, popularity, plays].map(Number);
  if (numbers.some((value) => !Number.isInteger(value))) return null;
  return {
    id,
    fen,
    moves,
    rating: numbers[0],
    ratingDeviation: numbers[1],
    popularity: numbers[2],
    plays: numbers[3],
    themes: themes.split(" ").filter((theme) => theme.length > 0),
  };
}

export function passesQuality(row, settings = SELECTION) {
  return (
    row.popularity >= settings.minPopularity &&
    row.plays >= settings.minPlays &&
    row.ratingDeviation <= settings.maxRatingDeviation &&
    row.moves.length >= settings.minMoves &&
    row.moves.length <= settings.maxMoves &&
    row.moves.length % 2 === 0
  );
}

export function bandOf(rating, settings = SELECTION) {
  const band = settings.bands.find(
    (entry) => rating >= entry.minRating && rating <= entry.maxRating
  );
  return band ? band.id : null;
}

/** True when the FEN loads and every move of the line is legal from it. */
export function isLineLegal(fen, moves) {
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return false;
  }
  for (const move of moves) {
    if (!UCI_PATTERN.test(move)) return false;
    try {
      game.move({
        from: move.slice(0, 2),
        to: move.slice(2, 4),
        promotion: move.length === 5 ? move[4] : undefined,
      });
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Chooses the set from candidates in the order they were offered: first up
 * to the theme quota for each filter theme in turn, then each band filled
 * up to its quota. Returns null when the candidates cannot meet the quotas.
 */
export function chooseFromCandidates(candidates, settings = SELECTION) {
  const chosen = new Set();
  const bandCounts = new Map(settings.bands.map((band) => [band.id, 0]));
  const take = (candidate) => {
    chosen.add(candidate);
    bandCounts.set(candidate.band, (bandCounts.get(candidate.band) ?? 0) + 1);
  };
  const hasRoom = (candidate) =>
    (bandCounts.get(candidate.band) ?? 0) < settings.perBand;

  for (const theme of settings.themes) {
    let count = 0;
    for (const candidate of chosen) {
      if (candidate.themes.includes(theme)) count += 1;
    }
    for (const candidate of candidates) {
      if (count >= settings.minPerTheme) break;
      if (chosen.has(candidate) || !candidate.themes.includes(theme)) continue;
      if (!hasRoom(candidate)) continue;
      take(candidate);
      count += 1;
    }
    if (count < settings.minPerTheme) return null;
  }
  for (const candidate of candidates) {
    if (!chosen.has(candidate) && hasRoom(candidate)) take(candidate);
  }
  for (const band of settings.bands) {
    if (bandCounts.get(band.id) !== settings.perBand) return null;
  }
  return [...chosen]
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(({ id, fen, moves, rating, themes }) => ({
      id,
      fen,
      moves,
      rating,
      themes,
    }));
}

/**
 * Collects candidates row by row and reports the set as soon as the quotas
 * can be met.
 */
export function createPuzzleSelector(settings = SELECTION) {
  const candidates = [];
  const bandCounts = new Map(settings.bands.map((band) => [band.id, 0]));
  const themeCounts = new Map(settings.themes.map((theme) => [theme, 0]));
  let result = null;

  const enoughToTry = () =>
    [...bandCounts.values()].every((count) => count >= settings.perBand) &&
    [...themeCounts.values()].every((count) => count >= settings.minPerTheme);

  return {
    /** Offers one CSV line; returns true once the set is complete. */
    offer(line) {
      if (result) return true;
      const row = parsePuzzleRow(line);
      if (!row || !passesQuality(row, settings)) return false;
      const band = bandOf(row.rating, settings);
      if (!band || !isLineLegal(row.fen, row.moves)) return false;
      candidates.push({ ...row, band });
      bandCounts.set(band, (bandCounts.get(band) ?? 0) + 1);
      for (const theme of row.themes) {
        if (themeCounts.has(theme)) {
          themeCounts.set(theme, (themeCounts.get(theme) ?? 0) + 1);
        }
      }
      if (enoughToTry()) result = chooseFromCandidates(candidates, settings);
      return result !== null;
    },
    result() {
      return result;
    },
    candidateCount() {
      return candidates.length;
    },
  };
}

/** Runs the selector over a list of CSV lines. */
export function selectPuzzles(lines, settings = SELECTION) {
  const selector = createPuzzleSelector(settings);
  for (const line of lines) {
    if (selector.offer(line)) break;
  }
  return selector.result();
}

/** The file written to src/domain/puzzles/puzzles.json. */
export function buildPuzzleFile(puzzles, databaseDate, settings = SELECTION) {
  return {
    source: "Lichess puzzle database, https://database.lichess.org/#puzzles",
    license: "CC0 1.0 Universal (public domain dedication)",
    databaseDate,
    generator: "scripts/build_puzzle_set.mjs",
    selection: settings,
    puzzles,
  };
}

const SKIPPABLE_MAGIC_LOW = 0x184d2a50;
const SKIPPABLE_MAGIC_HIGH = 0x184d2a5f;

/**
 * Decompresses the database file, which pzstd writes as a series of zstd
 * frames, each after a skippable frame that holds its compressed size. Node's
 * zstd decompressor rejects skippable frames and decodes only the first of
 * several frames, so each frame is collected by its size and decompressed on
 * its own. Input that does not start with a skippable frame is taken as a
 * single zstd frame and decompressed at the end.
 */
export function decompressPzstd() {
  const chunks = [];
  let buffered = 0;
  let frameSize = 0;
  let plain = false;

  const peek = (length) => {
    if (chunks.length > 1) {
      const joined = Buffer.concat(chunks, buffered);
      chunks.length = 0;
      chunks.push(joined);
    }
    return chunks[0].subarray(0, length);
  };
  const take = (length) => {
    const head = peek(length);
    const rest = chunks[0].subarray(length);
    chunks.length = 0;
    if (rest.length > 0) chunks.push(rest);
    buffered -= length;
    return head;
  };

  return new Transform({
    transform(chunk, _encoding, callback) {
      chunks.push(chunk);
      buffered += chunk.length;
      if (plain) {
        callback();
        return;
      }
      try {
        const output = [];
        for (;;) {
          if (frameSize > 0) {
            if (buffered < frameSize) break;
            output.push(zstdDecompressSync(take(frameSize)));
            frameSize = 0;
            continue;
          }
          if (buffered < 4) break;
          const magic = peek(4).readUInt32LE(0);
          if (magic < SKIPPABLE_MAGIC_LOW || magic > SKIPPABLE_MAGIC_HIGH) {
            plain = true;
            break;
          }
          if (buffered < 8) break;
          const size = peek(8).readUInt32LE(4);
          if (buffered < 8 + size) break;
          const skippable = take(8 + size);
          if (size === 4) frameSize = skippable.readUInt32LE(8);
        }
        callback(null, output.length > 0 ? Buffer.concat(output) : undefined);
      } catch (error) {
        callback(error);
      }
    },
    flush(callback) {
      try {
        if (plain) {
          callback(null, zstdDecompressSync(take(buffered)));
        } else if (buffered > 0 || frameSize > 0) {
          callback(new Error("The compressed input ended inside a frame."));
        } else {
          callback();
        }
      } catch (error) {
        callback(error);
      }
    },
  });
}

function parseArguments(argv) {
  const positional = [];
  let databaseDate = "unknown";
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--database-date") {
      databaseDate = argv[index + 1] ?? "unknown";
      index += 1;
    } else {
      positional.push(arg);
    }
  }
  return { input: positional[0], output: positional[1], databaseDate };
}

async function main() {
  const { input, output, databaseDate } = parseArguments(process.argv.slice(2));
  if (!input) {
    console.error(
      "Usage: node scripts/build_puzzle_set.mjs <lichess_db_puzzle.csv.zst|-> [output.json] [--database-date YYYY-MM-DD]"
    );
    process.exit(1);
  }
  const outputPath = resolve(output ?? "src/domain/puzzles/puzzles.json");
  const source = input === "-" ? process.stdin : createReadStream(input);
  const lines = createInterface({
    input: source.pipe(decompressPzstd()),
    crlfDelay: Infinity,
  });

  const selector = createPuzzleSelector();
  let read = 0;
  for await (const line of lines) {
    read += 1;
    if (selector.offer(line)) break;
  }
  lines.close();
  source.destroy();

  const puzzles = selector.result();
  if (!puzzles) {
    console.error(
      `The quotas could not be met from ${read} rows (${selector.candidateCount()} candidates).`
    );
    process.exit(1);
  }
  const file = buildPuzzleFile(puzzles, databaseDate);
  writeFileSync(outputPath, `${JSON.stringify(file, null, 2)}\n`);
  console.log(
    `Read ${read} rows, ${selector.candidateCount()} candidates; wrote ${puzzles.length} puzzles to ${outputPath}.`
  );
  process.exit(0);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  await main();
}
