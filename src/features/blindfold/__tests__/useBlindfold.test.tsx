import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useBlindfold } from "../useBlindfold";

describe("useBlindfold (P13-S05)", () => {
  it("TC-P13S05-01: starts off and toggles on and off", () => {
    const { result } = renderHook(() => useBlindfold());
    expect(result.current.enabled).toBe(false);
    expect(result.current.hidden).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.enabled).toBe(true);
    expect(result.current.hidden).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.enabled).toBe(false);
    expect(result.current.hidden).toBe(false);
  });

  it("TC-P13S05-02: peeking shows pieces only while held and only when on", () => {
    const { result } = renderHook(() => useBlindfold());
    act(() => result.current.setPeeking(true));
    expect(result.current.peeking).toBe(false);

    act(() => result.current.toggle());
    act(() => result.current.setPeeking(true));
    expect(result.current.peeking).toBe(true);
    expect(result.current.hidden).toBe(false);

    act(() => result.current.setPeeking(false));
    expect(result.current.hidden).toBe(true);
  });

  it("TC-P13S05-03: turning the mode off clears a peek, and turning it back on hides again", () => {
    const { result } = renderHook(() => useBlindfold(true));
    act(() => result.current.setPeeking(true));
    act(() => result.current.disable());
    expect(result.current.enabled).toBe(false);
    expect(result.current.peeking).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.hidden).toBe(true);
    expect(result.current.peeking).toBe(false);
  });
});
