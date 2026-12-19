import { z } from "zod";
import type { PersistenceService } from "../../domain/persistence/PersistenceService";

/**
 * Solved endgame drills, kept in the persisted state's metadata record.
 * The stored value is untrusted: it is validated on every read, and an
 * invalid one counts as no progress and is replaced on the next save.
 */

export const ENDGAME_PROGRESS_KEY = "endgameTrainer";

export const EndgameProgressSchema = z.object({
  solved: z.array(z.string()),
});
export type EndgameProgress = z.infer<typeof EndgameProgressSchema>;

/** The ids of the solved drills, or none when nothing valid is saved. */
export function loadSolvedDrills(
  service: PersistenceService | undefined
): readonly string[] {
  if (!service) return [];
  const parsed = EndgameProgressSchema.safeParse(
    service.loadMetadataEntry(ENDGAME_PROGRESS_KEY)
  );
  return parsed.success ? parsed.data.solved : [];
}

/** Records a drill as solved; a drill already solved is left as it is. */
export function markDrillSolved(
  service: PersistenceService | undefined,
  drillId: string
): void {
  if (!service) return;
  const solved = loadSolvedDrills(service);
  if (solved.includes(drillId)) return;
  const progress: EndgameProgress = { solved: [...solved, drillId] };
  service.saveMetadataEntry(ENDGAME_PROGRESS_KEY, progress);
}
