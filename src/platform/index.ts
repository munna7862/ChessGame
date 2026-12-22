import { Capacitor } from "@capacitor/core";

/**
 * The one door between the app and the phone (Phase 14, ADR-006). Nothing
 * outside this folder imports `@capacitor/*`, and nothing in the chess domain
 * imports this folder, so the shell can change without touching the rest.
 */

/** True inside the Android app; false in a browser and in the Windows app. */
export function isPhoneApp(): boolean {
  return Capacitor.isNativePlatform();
}
