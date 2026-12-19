/** How fast a Computer vs Computer game is played. */
export type EnginePlaybackSpeed = "fast" | "normal" | "slow";

export const DEFAULT_ENGINE_PLAYBACK_SPEED: EnginePlaybackSpeed = "normal";

/** Shortest gap before each engine move, in ms, for each speed. */
export const ENGINE_PLAYBACK_DELAY_MS: Readonly<
  Record<EnginePlaybackSpeed, number>
> = {
  fast: 250,
  normal: 1000,
  slow: 2000,
};
