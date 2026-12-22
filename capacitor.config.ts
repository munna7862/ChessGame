import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The Android app (Phase 14): the same Vite build as the Windows app, inside
 * Capacitor. The page reaches the phone only through `src/platform/`.
 * Reference: docs/adr/ADR-006-capacitor-for-android.md
 */
const config: CapacitorConfig = {
  appId: "io.github.munna7862.chessforge",
  appName: "ChessForge",
  // The test app is built from its own folder, so its measuring page never
  // reaches the normal build.
  webDir: process.env["CHESSFORGE_WEB_DIR"] ?? "dist",
  // The dark theme's page colour, so the WebView never flashes white.
  backgroundColor: "#0f172a",
  server: {
    // Shown when Android System WebView is older than minWebViewVersion.
    errorPath: "webview-update.html",
  },
  plugins: {
    // Light icons in the status and navigation bars, on the dark page.
    SystemBars: { style: "DARK" },
  },
  android: {
    // The oldest WebView that the emulator tests play on (P14-S05). The engine
    // itself, with WebAssembly SIMD, would need 91.
    minWebViewVersion: 109,
  },
};

export default config;
