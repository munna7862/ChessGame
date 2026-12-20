import type { LibraryEntry, LibraryMode } from "./schema";

/**
 * Library filters (P13-S39). Won, lost and drawn are from the human's side
 * in human vs computer games; the other modes use White and Black
 * (decision 3).
 */
export type LibraryOutcomeFilter =
  "all" | "won" | "lost" | "drawn" | "white" | "black";

export type LibrarySort = "newest" | "oldest" | "longest" | "shortest";

export interface LibraryFilters {
  readonly outcome: LibraryOutcomeFilter;
  readonly mode: "all" | LibraryMode;
  /** A player's name contains this (case ignored). */
  readonly opponent: string;
  /** The ECO code or opening name contains this (case ignored). */
  readonly opening: string;
  /** First day to include, `YYYY-MM-DD` in local time; empty for none. */
  readonly from: string;
  /** Last day to include, `YYYY-MM-DD` in local time; empty for none. */
  readonly to: string;
  readonly sort: LibrarySort;
}

export const DEFAULT_LIBRARY_FILTERS: LibraryFilters = Object.freeze({
  outcome: "all",
  mode: "all",
  opponent: "",
  opening: "",
  from: "",
  to: "",
  sort: "newest",
});

/** The human's colour in a human vs computer game; null otherwise. */
export function humanSide(entry: LibraryEntry): "w" | "b" | null {
  if (entry.mode !== "human_vs_engine") return null;
  if (entry.players.w.type === "human") return "w";
  if (entry.players.b.type === "human") return "b";
  return null;
}

/** "won", "lost" or "drawn" from the human's side, or null outside HvE. */
export function userOutcome(
  entry: LibraryEntry
): "won" | "lost" | "drawn" | null {
  const side = humanSide(entry);
  if (side === null) return null;
  if (entry.result === "1/2-1/2") return "drawn";
  const whiteWon = entry.result === "1-0";
  return (side === "w") === whiteWon ? "won" : "lost";
}

/** Local `YYYY-MM-DD` of a time. */
export function localDay(time: number): string {
  const d = new Date(time);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function matchesOutcome(
  entry: LibraryEntry,
  outcome: LibraryOutcomeFilter
): boolean {
  switch (outcome) {
    case "all":
      return true;
    case "drawn":
      return entry.result === "1/2-1/2";
    case "white":
      return entry.result === "1-0";
    case "black":
      return entry.result === "0-1";
    case "won":
    case "lost":
      return userOutcome(entry) === outcome;
  }
}

/** The entries that match, in the chosen order. */
export function filterLibrary(
  entries: readonly LibraryEntry[],
  filters: LibraryFilters
): LibraryEntry[] {
  const opponent = filters.opponent.trim().toLowerCase();
  const opening = filters.opening.trim().toLowerCase();
  const shown = entries.filter((e) => {
    if (!matchesOutcome(e, filters.outcome)) return false;
    if (filters.mode !== "all" && e.mode !== filters.mode) return false;
    if (
      opponent !== "" &&
      !e.players.w.name.toLowerCase().includes(opponent) &&
      !e.players.b.name.toLowerCase().includes(opponent)
    ) {
      return false;
    }
    if (
      opening !== "" &&
      !(e.eco ?? "").toLowerCase().includes(opening) &&
      !(e.opening ?? "").toLowerCase().includes(opening)
    ) {
      return false;
    }
    const day = localDay(e.endedAt);
    if (filters.from !== "" && day < filters.from) return false;
    if (filters.to !== "" && day > filters.to) return false;
    return true;
  });

  const order = shown.map((entry, index) => ({ entry, index }));
  order.sort((a, b) => {
    const byTime = b.entry.endedAt - a.entry.endedAt;
    switch (filters.sort) {
      case "newest":
        return byTime || a.index - b.index;
      case "oldest":
        return -byTime || a.index - b.index;
      case "longest":
        return b.entry.plies - a.entry.plies || byTime || a.index - b.index;
      case "shortest":
        return a.entry.plies - b.entry.plies || byTime || a.index - b.index;
    }
  });
  return order.map(({ entry }) => entry);
}
