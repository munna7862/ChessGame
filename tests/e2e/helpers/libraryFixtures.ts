import type { Page } from "@playwright/test";

/** Seeded game libraries for the library E2E and screenshot tests (P13-S39). */

export const LIBRARY_KEY = "chessforge_library_v1";
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1, 12, 0);

/** A library of `count` short games with fixed dates; game 0 is the oldest. */
export function seededLibrary(count: number): string {
  const entries = [];
  for (let i = count - 1; i >= 0; i--) {
    const time = T0 + i * DAY;
    entries.push({
      id: `seed-${i}`,
      savedAt: time,
      startedAt: time - 600_000,
      endedAt: time,
      mode: i % 3 === 0 ? "human_vs_human" : "human_vs_engine",
      variant: "standard",
      players:
        i % 3 === 0
          ? {
              w: { name: `Friend ${i}`, type: "human" },
              b: { name: "You", type: "human" },
            }
          : {
              w: { name: "You", type: "human" },
              b: {
                name: "Stockfish",
                type: "engine",
                elo: 1400 + (i % 10) * 100,
              },
            },
      result: i % 4 === 0 ? "1/2-1/2" : i % 2 === 0 ? "1-0" : "0-1",
      termination: i % 4 === 0 ? "draw_agreement" : "resigned",
      plies: 20 + (i % 40),
      eco: i % 2 === 0 ? "C20" : "B20",
      opening: i % 2 === 0 ? "King's Pawn Game" : "Sicilian Defense",
      hintsUsed: { w: 0, b: 0 },
      starred: false,
      pgn: `[Event "Seed ${i}"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 *`,
    });
  }
  return JSON.stringify({ version: 1, entries });
}

export async function seedLibrary(page: Page, library: string): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.sessionStorage.getItem("seeded")) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.setItem("seeded", "1");
      }
    },
    [LIBRARY_KEY, library] as const
  );
}
