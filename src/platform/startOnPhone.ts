import { LIBRARY_STORAGE_KEY } from "../domain/library/schema";
import { setDeviceFiles } from "../domain/persistence/deviceFiles";
import { DEFAULT_STORAGE_KEY } from "../domain/persistence/PersistenceService";
import { setPhone, type Phone } from "./index";
import { createSafeStorage, restoreNewerCopies } from "./safeStorage";

/** The game being played with the settings, and the library. */
const SAFE_KEYS = [DEFAULT_STORAGE_KEY, LIBRARY_STORAGE_KEY];

/**
 * Prepares the app for the phone (P14-S04), before it is drawn: exports go to
 * the share sheet, and saves go to files as well. Returns the storage to use.
 */
export async function startOnPhone(
  phone: Phone,
  storage: Storage = window.localStorage
): Promise<Storage> {
  setPhone(phone);
  setDeviceFiles(phone.files);
  await restoreNewerCopies(storage, phone, SAFE_KEYS);
  return createSafeStorage(storage, phone, SAFE_KEYS);
}
