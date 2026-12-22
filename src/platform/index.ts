import { Capacitor } from "@capacitor/core";
import type { DeviceFiles } from "../domain/persistence/deviceFiles";

/**
 * The one door between the app and the phone (Phase 14, ADR-006). Nothing
 * outside this folder imports `@capacitor/*`, and nothing in the chess domain
 * imports this folder, so the shell can change without touching the rest.
 */

/** Ends a subscription. */
export type Unsubscribe = () => void;

/** What the phone does for the app (P14-S04). */
export interface Phone {
  readonly files: DeviceFiles;
  /** The Back button or gesture; with a listener, Android does nothing itself. */
  onBack(listener: () => void): Unsubscribe;
  /** Another app, the share sheet or the file picker came to the front. */
  onLeave(listener: () => void): Unsubscribe;
  onReturn(listener: () => void): Unsubscribe;
  /** Goes to the home screen and keeps the app running. */
  minimize(): void;
  keepScreenOn(on: boolean): void;
  /** Writes text to a file that survives Android ending the app. */
  save(name: string, text: string): Promise<void>;
  read(name: string): Promise<string | null>;
}

/** True inside the Android app; false in a browser and in the Windows app. */
export function isPhoneApp(): boolean {
  return Capacitor.isNativePlatform();
}

let phone: Phone | null = null;

/** Set once, before the app is drawn (`startOnPhone`), and in tests. */
export function setPhone(next: Phone | null): void {
  phone = next;
}

/** The phone the app runs on; null in a browser and in the Windows app. */
export function getPhone(): Phone | null {
  return phone;
}
