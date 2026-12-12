import { createAdapterForFen } from "../../domain/chess/adapters/variantAdapter";
import { parseUciMoveToInput } from "./uciProtocol";

/** Plies of each line shown in the panel. */
export const ENGINE_LINE_MAX_PLIES = 8;

/**
 * Turns a UCI principal variation into numbered SAN starting from `fen`
 * ("12. Nf3 Nc6 13. d4" or "12... Nc6 13. d4"). Stops at the first move that
 * is not legal, so a malformed line never throws.
 */
export function formatPrincipalVariation(
  fen: string,
  pv: readonly string[],
  maxPlies: number = ENGINE_LINE_MAX_PLIES
): string {
  let adapter;
  try {
    adapter = createAdapterForFen(fen);
  } catch {
    return "";
  }
  const fields = fen.trim().split(/\s+/);
  let moveNumber = Number.parseInt(fields[5] ?? "1", 10);
  if (!Number.isFinite(moveNumber) || moveNumber < 1) moveNumber = 1;
  let whiteToMove = fields[1] !== "b";

  const parts: string[] = [];
  for (const uci of pv.slice(0, maxPlies)) {
    const input = parseUciMoveToInput(uci);
    if (!input) break;
    const result = adapter.makeMove(input);
    if (!result.success) break;
    if (whiteToMove) {
      parts.push(`${moveNumber}. ${result.data.san}`);
    } else {
      parts.push(
        parts.length === 0
          ? `${moveNumber}... ${result.data.san}`
          : result.data.san
      );
      moveNumber += 1;
    }
    whiteToMove = !whiteToMove;
  }
  return parts.join(" ");
}
