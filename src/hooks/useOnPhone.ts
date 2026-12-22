import { getPhone } from "../platform";
import { usePhoneLayout } from "./usePhoneLayout";

/**
 * Whether the words should be a phone's (P14-S05): no names of keys, which a
 * screen reader would read out, and nothing about a desktop. Unlike the phone
 * layout, this stays true when a folding phone is opened.
 */
export function useOnPhone(): boolean {
  const isPhoneSized = usePhoneLayout();
  return isPhoneSized || getPhone() !== null;
}
