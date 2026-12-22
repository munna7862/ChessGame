import React from "react";
import "./ClockWaitNotice.css";

/**
 * Covers the board (a tablet's whole screen) after the app was left while a clock ran (P14-S04): the
 * clock starts again when the player is ready, not when the app is.
 */
export const ClockWaitNotice: React.FC<{ readonly onContinue: () => void }> = ({
  onContinue,
}) => (
  <button
    type="button"
    className="clock-wait-notice"
    data-testid="clock-wait-notice"
    autoFocus
    onClick={onContinue}
  >
    <span className="clock-wait-notice__title">Clock stopped</span>
    <span>You left the app. Tap to go on.</span>
  </button>
);
