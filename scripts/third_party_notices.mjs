/**
 * Writes public/licences/third-party.txt: the notices of everything in the app
 * that others made, copied from the installed packages. Their licences ask for
 * that. Run it after a runtime dependency is added or removed; it needs
 * `npm ci` and Rust's cargo:
 *
 *   node scripts/third_party_notices.mjs
 *
 * TC-P14S06-08 fails while an npm package or a Rust crate is missing.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "public/licences/third-party.txt");
const LINE = `\n\n${"=".repeat(72)}\n\n`;

const HEADER = `ChessForge contains the work of others, each under its own licence. This file
lists it, with the notices those licences ask to pass on.

Artwork: the "Standard" chess pieces are by Colin M.L. Burnett (Cburnett on
Wikimedia Commons), under the GNU GPL version 2 or later.

Data: the puzzles are from the Lichess puzzle database and the names of the
openings from the Lichess chess-openings list, both released under CC0.

Engine: Stockfish 19 Lite, by the Stockfish developers, in Nathan Rugg's
stockfish.js 19.0.2, under the GNU GPL version 3. Its source is at
https://github.com/nmrugg/stockfish.js

Both apps contain the npm packages below. The Windows app also contains the
Rust crates below, Tauri among them. The Android app also contains AndroidX and
the Kotlin standard library, under the Apache License 2.0, which is at the end
of this file.`;

/** The text to pass on; of several licences, the one that asks for the least. */
function licenceOf(folder) {
  const files = fs
    .readdirSync(folder)
    .filter((name) => /^(un)?licen[cs]e|^copying/i.test(name))
    .filter((name) => fs.statSync(path.join(folder, name)).isFile());
  const rank = (name) => (/mit/i.test(name) ? 0 : /apache/i.test(name) ? 2 : 1);
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  if (files.length === 0) return null;
  return fs
    .readFileSync(path.join(folder, files[0]), "utf-8")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .trim();
}

function npmPackages() {
  const { packages } = JSON.parse(
    fs.readFileSync(path.join(root, "package-lock.json"), "utf-8")
  );
  return Object.entries(packages)
    .filter(([place, entry]) => place && !entry.dev && !entry.devOptional)
    .map(([place, entry]) => {
      const text = licenceOf(path.join(root, place));
      if (!text) throw new Error(`${place} has no licence file`);
      const name = place.slice(place.lastIndexOf("node_modules/") + 13);
      return `${name} (${entry.license})\n\n${text}`;
    });
}

/** What the Windows app is built from, without tools and tests. */
function rustCrates() {
  const metadata = JSON.parse(
    execFileSync(
      "cargo",
      [
        "metadata",
        "--format-version=1",
        "--filter-platform=x86_64-pc-windows-msvc",
        `--manifest-path=${path.join(root, "src-tauri/Cargo.toml")}`,
      ],
      { encoding: "utf-8", maxBuffer: 1 << 28 }
    )
  );
  const nodes = new Map(metadata.resolve.nodes.map((node) => [node.id, node]));
  const found = new Set();
  const visit = (id) => {
    if (found.has(id)) return;
    found.add(id);
    for (const { pkg, dep_kinds } of nodes.get(id).deps) {
      if (dep_kinds.some(({ kind }) => kind === null)) visit(pkg);
    }
  };
  visit(metadata.resolve.root);
  return metadata.packages
    .filter(({ id }) => found.has(id) && id !== metadata.resolve.root)
    .sort((a, b) => a.name.localeCompare(b.name));
}

const crates = rustCrates();
let apache = "";
/** Licence text to the crates it came with: many are word for word the same. */
const texts = new Map();
const withoutText = [];
for (const crate of crates) {
  const folder = path.dirname(crate.manifest_path);
  const text = licenceOf(folder);
  const label = `${crate.name} ${crate.version} (${crate.license})`;
  if (!text) withoutText.push(label);
  else if (/Apache License\s+Version 2\.0/.test(text)) {
    apache ||= text;
    texts.set("apache", [...(texts.get("apache") ?? []), label]);
  } else texts.set(text, [...(texts.get(text) ?? []), label]);
}
const underApache = texts.get("apache") ?? [];
texts.delete("apache");
if (!apache) throw new Error("No crate brought the text of the Apache License");

const parts = [
  HEADER,
  ...npmPackages(),
  `Rust crates in the Windows app

The source of each is at https://crates.io/crates/ followed by its name. This
includes the crates under the Mozilla Public License 2.0 (MPL-2.0).

${crates.map(({ name, version, license }) => `${name} ${version} (${license})`).join("\n")}`,
  ...[...texts].map(([text, names]) => `${names.join("\n")}\n\n${text}`),
  `These crates name their licence but bring no text of it:

${withoutText.join("\n")}`,
  `AndroidX, the Kotlin standard library and these crates are under the Apache
License 2.0:

${underApache.join("\n")}

${apache}`,
];
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, parts.join(LINE) + "\n");
console.log(
  `${crates.length} crates, ${texts.size} texts, ${withoutText.length} without; ` +
    `${Math.round(fs.statSync(target).size / 1024)} KB`
);
