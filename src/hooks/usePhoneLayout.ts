import { useSyncExternalStore } from "react";

/**
 * Phone-sized windows (P14-S02): up to 720 px wide, which takes in an unfolded
 * folding phone, or up to 500 px high, a phone on its side. The Windows app's
 * smallest window is 800×600, so it never gets the phone layout.
 */
export const PHONE_LAYOUT_QUERY = "(max-width: 720px), (max-height: 500px)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => undefined;
  }
  const query = window.matchMedia(PHONE_LAYOUT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function isPhoneSized(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(PHONE_LAYOUT_QUERY).matches;
}

/** Whether the app shows its phone layout; follows rotation and resizing. */
export function usePhoneLayout(): boolean {
  return useSyncExternalStore(subscribe, isPhoneSized, () => false);
}
