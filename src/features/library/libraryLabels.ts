import { userOutcome, type LibraryEntry } from "../../domain/library";

/** "Won", "Lost", "Drawn" against the computer; the score otherwise. */
export function resultLabel(entry: LibraryEntry): string {
  const outcome = userOutcome(entry);
  const score = entry.result === "1/2-1/2" ? "½-½" : entry.result;
  if (outcome === null) return score;
  return `${outcome[0]!.toUpperCase()}${outcome.slice(1)} ${score}`;
}
