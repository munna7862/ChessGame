import type { Color } from "../../domain/chess/types";

const COLOR_NAMES: Readonly<Record<Color, string>> = {
  w: "White",
  b: "Black",
};

/**
 * True when a player's name already ends with its colour, as the default
 * Computer vs Computer names do ("Stockfish (White)"), so a label that adds
 * the colour would repeat it (P13-S35).
 */
export function nameEndsWithColor(name: string, color: Color): boolean {
  return name
    .trim()
    .toLowerCase()
    .endsWith(`(${COLOR_NAMES[color].toLowerCase()})`);
}

/** "Ana (White)", or the name alone when it already says its colour. */
export function formatNameWithColor(name: string, color: Color): string {
  return nameEndsWithColor(name, color)
    ? name
    : `${name} (${COLOR_NAMES[color]})`;
}

/** "21 plies (11 moves)", "1 ply (1 move)", "0 plies (0 moves)". */
export function formatPlyCount(plies: number): string {
  const moves = Math.ceil(plies / 2);
  return `${plies} ${plies === 1 ? "ply" : "plies"} (${moves} ${
    moves === 1 ? "move" : "moves"
  })`;
}

/**
 * ", Elo 1800" for an engine player at an Elo, so dialogs can show the
 * strength after the name without changing the name (P13-S37); "" otherwise.
 */
export function eloSuffix(player: {
  readonly type: "human" | "engine";
  readonly elo?: number | undefined;
}): string {
  return player.type === "engine" && player.elo !== undefined
    ? `, Elo ${player.elo}`
    : "";
}

/**
 * "Hints used: 2" against the computer (the user's own count), "Hints used:
 * White 2, Black 0" between two people; null when none were used.
 */
export function formatHintsUsed(
  hintsUsed: { readonly w: number; readonly b: number } | undefined,
  players: {
    readonly w: { readonly type: string };
    readonly b: { readonly type: string };
  }
): string | null {
  if (!hintsUsed || hintsUsed.w + hintsUsed.b === 0) return null;
  const humans = (["w", "b"] as const).filter(
    (c) => players[c].type === "human"
  );
  if (humans.length === 1) {
    return `Hints used: ${hintsUsed[humans[0]!]}`;
  }
  return `Hints used: White ${hintsUsed.w}, Black ${hintsUsed.b}`;
}
