import { registerPlugin } from "@capacitor/core";
import { isPhoneApp } from "./index";

/** Battery, heat and memory, from the test app's `PhoneConditionPlugin.java`. */
export interface PhoneCondition {
  readonly batteryPercent?: number;
  readonly batteryCelsius?: number;
  readonly charging?: boolean;
  readonly freeMemoryMb?: number;
  readonly lowMemory?: boolean;
}

const Native = registerPlugin<{ read(): Promise<PhoneCondition> }>(
  "PhoneCondition"
);

/** Empty where there is nothing to ask: in a browser and in the released app. */
export async function readPhoneCondition(): Promise<PhoneCondition> {
  if (!isPhoneApp()) return {};
  try {
    return await Native.read();
  } catch {
    return {};
  }
}
