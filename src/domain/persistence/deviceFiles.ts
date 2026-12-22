/**
 * Files and clipboard of the device (P14-S04). In a browser and in the
 * Windows app a file is downloaded and the browser's clipboard is used. On a
 * phone neither works, so the phone's own way is set here at start-up; the
 * domain does not know which one it is.
 */

/** What became of an exported file, as far as the app can know. */
export type ExportOutcome =
  /** The browser took the download; whether it was saved is not reported. */
  | "started"
  /** Handed to the app that was chosen in the share sheet. */
  | "shared"
  | "cancelled"
  | "failed";

export interface DeviceFiles {
  shareText(filename: string, content: string): Promise<ExportOutcome>;
  copyText(text: string): Promise<boolean>;
  /** Null when the clipboard is empty, holds no text or was refused. */
  pasteText(): Promise<string | null>;
}

let deviceFiles: DeviceFiles | null = null;

export function setDeviceFiles(files: DeviceFiles | null): void {
  deviceFiles = files;
}

export function getDeviceFiles(): DeviceFiles | null {
  return deviceFiles;
}
