import { useEffect, useRef } from "react";
import { getPhone } from "../../platform";

export interface PhoneEvents {
  readonly onBack: () => void;
  /** Another app, the share sheet or the file picker came to the front. */
  readonly onLeave: () => void;
  readonly onReturn: () => void;
}

/** The phone's events for the app; none in a browser or in the Windows app. */
export function usePhoneEvents(events: PhoneEvents): void {
  const latest = useRef(events);
  useEffect(() => {
    latest.current = events;
  });
  useEffect(() => {
    const phone = getPhone();
    if (!phone) return;
    const ends = [
      phone.onBack(() => latest.current.onBack()),
      phone.onLeave(() => latest.current.onLeave()),
      phone.onReturn(() => latest.current.onReturn()),
    ];
    return () => ends.forEach((end) => end());
  }, []);
}

/** How many parts of the app want the screen on: a clock, a long test. */
let screenHolders = 0;

/** The screen stays on while this is true anywhere, as when a clock runs. */
export function useScreenOn(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    const phone = getPhone();
    screenHolders += 1;
    if (screenHolders === 1) phone?.keepScreenOn(true);
    return () => {
      screenHolders -= 1;
      if (screenHolders === 0) phone?.keepScreenOn(false);
    };
  }, [on]);
}

/**
 * Back closes the dialog in front the way Escape does. False when no dialog
 * is open, or when the open one does not close on Escape.
 */
export function closeFrontDialog(): boolean {
  if (!document.querySelector('[aria-modal="true"]')) return false;
  const escape = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  });
  (document.activeElement ?? document.body).dispatchEvent(escape);
  return escape.defaultPrevented;
}
