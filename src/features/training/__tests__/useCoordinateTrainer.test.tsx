import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCoordinateTrainer } from "../useCoordinateTrainer";

/** A random source that walks through the given values in order, then repeats the last. */
function sequence(...values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)] ?? 0;
}

describe("useCoordinateTrainer (P13-S04)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("TC-P13S04-06: starts a round with a target and a full clock", () => {
    const { result } = renderHook(() =>
      useCoordinateTrainer({ durationMs: 5000, random: () => 0 })
    );
    expect(result.current.phase).toBe("ready");
    expect(result.current.target).toBeNull();

    act(() => result.current.start());
    expect(result.current.phase).toBe("running");
    expect(result.current.target).toBe("a1");
    expect(result.current.remainingMs).toBe(5000);
    expect(result.current.correct).toBe(0);
  });

  it("TC-P13S04-07: a correct click scores and names a new square", () => {
    const { result } = renderHook(() =>
      useCoordinateTrainer({ durationMs: 5000, random: () => 0 })
    );
    act(() => result.current.start());
    act(() => result.current.answer("a1"));
    expect(result.current.correct).toBe(1);
    expect(result.current.misses).toBe(0);
    expect(result.current.target).toBe("b1");
    expect(result.current.feedback).toMatchObject({
      square: "a1",
      correct: true,
    });
  });

  it("TC-P13S04-08: a wrong click counts a miss and keeps the target", () => {
    const { result } = renderHook(() =>
      useCoordinateTrainer({ durationMs: 5000, random: () => 0 })
    );
    act(() => result.current.start());
    act(() => result.current.answer("e4"));
    act(() => result.current.answer("e4"));
    expect(result.current.misses).toBe(2);
    expect(result.current.correct).toBe(0);
    expect(result.current.target).toBe("a1");
    expect(result.current.feedback).toMatchObject({
      square: "e4",
      correct: false,
      id: 2,
    });
  });

  it("TC-P13S04-09: the clock runs down, ends the round and keeps the best score", () => {
    const { result } = renderHook(() =>
      useCoordinateTrainer({ durationMs: 3000, random: sequence(0, 0, 0) })
    );
    act(() => result.current.start());
    act(() => result.current.answer("a1"));
    act(() => result.current.answer("b1"));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.remainingMs).toBe(2000);
    expect(result.current.phase).toBe("running");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.phase).toBe("finished");
    expect(result.current.remainingMs).toBe(0);
    expect(result.current.target).toBeNull();
    expect(result.current.best).toBe(2);

    // Clicks after time is up are ignored.
    act(() => result.current.answer("a1"));
    expect(result.current.correct).toBe(2);

    // A weaker second round keeps the earlier best.
    act(() => result.current.start());
    expect(result.current.correct).toBe(0);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.phase).toBe("finished");
    expect(result.current.best).toBe(2);
  });

  it("TC-P13S04-10: stop abandons the round without recording a score", () => {
    const { result } = renderHook(() =>
      useCoordinateTrainer({ durationMs: 3000, random: () => 0 })
    );
    act(() => result.current.start());
    act(() => result.current.answer("a1"));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => result.current.stop());
    expect(result.current.phase).toBe("ready");
    expect(result.current.target).toBeNull();
    expect(result.current.remainingMs).toBe(3000);
    expect(result.current.best).toBe(0);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.phase).toBe("ready");
  });
});
