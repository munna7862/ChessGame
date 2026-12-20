#!/usr/bin/env node
/**
 * Vendors the Stockfish 19 "lite, single-threaded" engine into
 * public/vendor/stockfish/ from a downloaded npm tarball (P13-S37).
 *
 * Usage: node scripts/vendor_stockfish.mjs <path/to/stockfish-19.0.2.tgz>
 *
 * Get the tarball with `npm pack stockfish@19.0.2`. This script makes no
 * network request: it checks the tarball against the npm integrity value
 * recorded in docs/engine/stockfish_vendor.md, then copies the two engine
 * files and the licence. The vendored files' SHA-256 values are checked by
 * src/test/stockfishVendor.test.ts.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const STOCKFISH_PACKAGE = "stockfish";
export const STOCKFISH_VERSION = "19.0.2";
export const STOCKFISH_INTEGRITY =
  "sha512-07S8KS41u7LbhlI3cgdl//zeJtBk9/ul3Q2FId9gWXNRXCoNn3D+iURp8DxYDEZtXhrx8lk6MeZR/jg46/eKIA==";

const FILES = [
  ["package/bin/stockfish-19-lite-single.js", "stockfish-19-lite-single.js"],
  [
    "package/bin/stockfish-19-lite-single.wasm",
    "stockfish-19-lite-single.wasm",
  ],
  ["package/Copying.txt", "Copying.txt"],
];

function main() {
  const tarball = process.argv[2];
  if (!tarball || !existsSync(tarball)) {
    console.error(
      "Usage: node scripts/vendor_stockfish.mjs <stockfish-19.0.2.tgz>"
    );
    process.exit(1);
  }

  const integrity =
    "sha512-" +
    createHash("sha512").update(readFileSync(tarball)).digest("base64");
  if (integrity !== STOCKFISH_INTEGRITY) {
    console.error(
      `Integrity mismatch.\n  expected ${STOCKFISH_INTEGRITY}\n  got      ${integrity}`
    );
    process.exit(1);
  }

  const outDir = resolve("public/vendor/stockfish");
  const work = mkdtempSync(join(tmpdir(), "stockfish-vendor-"));
  try {
    execFileSync("tar", [
      "-xzf",
      resolve(tarball),
      "-C",
      work,
      ...FILES.map(([from]) => from),
    ]);
    for (const [from, to] of FILES) {
      copyFileSync(join(work, from), join(outDir, to));
      const sha = createHash("sha256")
        .update(readFileSync(join(outDir, to)))
        .digest("hex");
      console.log(`${sha}  ${to}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
