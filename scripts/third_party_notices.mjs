/**
 * Writes public/licences/third-party.txt: the notices of the npm packages the
 * app ships, copied from the installed packages. Their licences ask for that.
 * Run `node scripts/third_party_notices.mjs` after a runtime dependency is
 * added or removed. TC-P14S06-08 fails while one is missing.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lock = JSON.parse(
  fs.readFileSync(path.join(root, "package-lock.json"), "utf-8")
);

const parts = [
  `ChessForge contains the programs below, each under its own licence.

The Windows app also contains Tauri and other Rust crates (MIT or Apache-2.0),
and the Android app contains AndroidX and the Kotlin library (Apache-2.0).
The Apache License is at https://www.apache.org/licenses/LICENSE-2.0
The puzzles are from the Lichess puzzle database, released under CC0.`,
];
for (const [place, entry] of Object.entries(lock.packages)) {
  if (!place || entry.dev || entry.devOptional) continue;
  const folder = path.join(root, place);
  const file = fs
    .readdirSync(folder)
    .filter((name) => /^licen[cs]e/i.test(name))
    // Of two licences to choose from, the one GPL-3.0 code uses most simply.
    .sort((a, b) => Number(/mit/i.test(b)) - Number(/mit/i.test(a)))[0];
  if (!file) throw new Error(`${place} has no licence file`);
  const name = place.slice(place.lastIndexOf("node_modules/") + 13);
  const text = fs.readFileSync(path.join(folder, file), "utf-8").trim();
  parts.push(`${name} (${entry.license})\n\n${text.replace(/\r\n/g, "\n")}`);
}
const target = path.join(root, "public/licences/third-party.txt");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, parts.join(`\n\n${"=".repeat(72)}\n\n`) + "\n");
console.log(`${parts.length - 1} packages in ${path.relative(root, target)}`);
