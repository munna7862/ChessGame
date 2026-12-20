import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const VENDOR_DIR = resolve(__dirname, "../../public/vendor/stockfish");

// Values recorded in docs/engine/stockfish_vendor.md (P13-S37).
const EXPECTED: Readonly<Record<string, string>> = {
  "stockfish-19-lite-single.js":
    "2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c",
  "stockfish-19-lite-single.wasm":
    "ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de",
  "Copying.txt":
    "0b383d5a63da644f628d99c33976ea6487ed89aaa59f0b3257992deac1171e6b",
};

function sha256(file: string): string {
  return createHash("sha256")
    .update(readFileSync(resolve(VENDOR_DIR, file)))
    .digest("hex");
}

describe("TC-P13S37-01: vendored Stockfish 19 Lite", () => {
  it("holds exactly the recorded engine files and licence", () => {
    expect(readdirSync(VENDOR_DIR).sort()).toEqual(
      Object.keys(EXPECTED).sort()
    );
  });

  it.each(Object.entries(EXPECTED))(
    "%s matches its recorded SHA-256",
    (file, hash) => {
      expect(sha256(file)).toBe(hash);
    }
  );

  it("records the same values in docs/engine/stockfish_vendor.md", () => {
    const doc = readFileSync(
      resolve(__dirname, "../../docs/engine/stockfish_vendor.md"),
      "utf8"
    );
    for (const [file, hash] of Object.entries(EXPECTED)) {
      expect(doc).toContain(`\`${file}\``);
      expect(doc).toContain(`\`${hash}\``);
    }
  });

  it("no longer ships the Stockfish 10 files", () => {
    for (const old of ["stockfish.js", "stockfish.wasm", "stockfish.wasm.js"]) {
      expect(existsSync(resolve(VENDOR_DIR, old))).toBe(false);
    }
  });

  it("has no stockfish npm dependency", () => {
    const pkg = JSON.parse(
      readFileSync(resolve(__dirname, "../../package.json"), "utf8")
    ) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const all = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(all["stockfish.js"]).toBeUndefined();
    expect(all["stockfish"]).toBeUndefined();
  });
});
