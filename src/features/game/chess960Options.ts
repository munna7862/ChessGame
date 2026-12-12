import { isValidChess960Id } from "../../domain/chess/chess960";

/**
 * Reads the Chess960 position-number field: a number from 0 to 959, null when
 * empty (a random position), or "invalid".
 */
export function parseChess960IdInput(value: string): number | null | "invalid" {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return "invalid";
  const id = Number(trimmed);
  return isValidChess960Id(id) ? id : "invalid";
}
