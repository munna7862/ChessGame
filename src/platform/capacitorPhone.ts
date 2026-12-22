import { App } from "@capacitor/app";
import { Clipboard } from "@capacitor/clipboard";
import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { Share } from "@capacitor/share";
import type { ExportOutcome } from "../domain/persistence/deviceFiles";
import type { Phone, Unsubscribe } from "./index";

/** `ChessForgePhonePlugin.java`, this app's own plugin. */
interface ChessForgePhonePlugin {
  save(options: { name: string; text: string }): Promise<void>;
  read(options: { name: string }): Promise<{ text: string | null }>;
  prepareShare(options: {
    name: string;
    text: string;
  }): Promise<{ uri: string }>;
  keepScreenOn(options: { on: boolean }): Promise<void>;
}

const Native = registerPlugin<ChessForgePhonePlugin>("ChessForgePhone");

function unsubscribe(handle: Promise<PluginListenerHandle>): Unsubscribe {
  return () => void handle.then((h) => h.remove());
}

const warn = (what: string) => (error: unknown) =>
  console.warn(`[ChessForge] ${what} failed:`, error);

let isSharing = false;

async function shareText(
  filename: string,
  content: string
): Promise<ExportOutcome> {
  // A second tap while the sheet opens: the first one is on its way.
  if (isSharing) return "cancelled";
  isSharing = true;
  try {
    const { uri } = await Native.prepareShare({
      name: filename,
      text: content,
    });
    await Share.share({ files: [uri], title: filename, dialogTitle: filename });
    return "shared";
  } catch (error) {
    // The plugin's only word for a closed share sheet.
    if (error instanceof Error && /cancel/i.test(error.message)) {
      return "cancelled";
    }
    warn("Sharing")(error);
    return "failed";
  } finally {
    isSharing = false;
  }
}

export const capacitorPhone: Phone = {
  files: {
    shareText,
    copyText: (text) =>
      Clipboard.write({ string: text }).then(
        () => true,
        () => false
      ),
    pasteText: () =>
      Clipboard.read().then(
        ({ value }) => value || null,
        () => null
      ),
  },
  onBack: (listener) => unsubscribe(App.addListener("backButton", listener)),
  onLeave: (listener) => unsubscribe(App.addListener("pause", listener)),
  onReturn: (listener) => unsubscribe(App.addListener("resume", listener)),
  minimize: () => void App.minimizeApp().catch(warn("Leaving the app")),
  keepScreenOn: (on) =>
    void Native.keepScreenOn({ on }).catch(warn("Keeping the screen on")),
  save: (name, text) => Native.save({ name, text }),
  read: (name) => Native.read({ name }).then(({ text }) => text),
};
