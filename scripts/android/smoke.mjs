/**
 * The emulator smoke test (TC-P14S01-AND-01 to -04).
 *
 *   node scripts/android/smoke.mjs <apk> <test|release> [report folder]
 *
 * With the network off: the app opens to the board, a move against the
 * computer is answered, and the unfinished game is offered again after the app
 * is closed and after it is installed over itself.
 */
import { setTimeout as pause } from "node:timers/promises";
import { Phone, shell, shellOnceReady } from "./phone.mjs";

const [apk, kind, reportDir = "android-report"] = process.argv.slice(2);
if (!apk || !["test", "release"].includes(kind)) {
  console.error("Usage: smoke.mjs <apk> <test|release> [report folder]");
  process.exit(2);
}

const MEMORY_LIMIT_MB = 600;
/** Chromium writes local storage to disk with a delay of about 5 s. */
const STORAGE_DELAY_MS = 12_000;

/** The recovery dialog's progress after one move each. */
const SAVED_MOVES = /^2 plies/;

const phone = new Phone({
  appId: `io.github.munna7862.chessforge${kind === "test" ? ".debug" : ""}`,
  reportDir,
});

async function offerIsShown(step) {
  phone.launch();
  await phone.see(/^Continue Game$/, { seconds: 90 });
  // The game with both moves in it, not only some game.
  await phone.see(SAVED_MOVES);
  phone.screenshot(step);
}

try {
  await shellOnceReady("svc wifi disable && svc data disable");
  await shellOnceReady("cmd connectivity airplane-mode enable");
  const airplaneMode = shell("settings get global airplane_mode_on").trim();
  if (airplaneMode !== "1") throw new Error("Airplane mode did not turn on.");
  // Keeps most dialogs about other apps away; see closeOtherAppsError() for
  // the rest. The app's own trouble is also read from the log.
  shell("settings put global hide_error_dialogs 1");
  shell("logcat -c");

  phone.install(apk);
  phone.launch();
  await phone.see(/^Square e2, .*White Pawn/i, { seconds: 120 });
  phone.screenshot("board");

  await phone.tap(/^New Game$/);
  await phone.tap(/^\W*vs Computer$/);
  await phone.tap(/^Start Game$/);
  await phone.tap(/^Square e2, .*White Pawn/i);
  await phone.tap(/^Square e4, .*legal move target/i);
  const reply = await phone.see(/^Square .*Black .*last move destination/i, {
    seconds: 60,
  });
  console.info(`The computer answered: ${reply.label}`);
  phone.screenshot("reply");

  const memory = phone.memory();
  console.info(
    `Memory: ${memory.sum} MB (app ${memory.app}, WebView renderer ${memory.renderer})`
  );
  if (memory.sum > MEMORY_LIMIT_MB) {
    console.info(`::warning::The app used ${memory.sum} MB on the emulator.`);
  }

  phone.home();
  await pause(STORAGE_DELAY_MS);
  phone.forceStop();
  await offerIsShown("after-restart");

  phone.forceStop();
  phone.install(apk);
  await offerIsShown("after-update");

  const trouble = phone.crashes();
  if (trouble.length > 0) {
    throw new Error(`The app crashed or hung:\n${trouble.join("\n")}`);
  }
  console.info("Smoke test passed.");
} catch (error) {
  console.error(`::error::${error.message}`);
  process.exitCode = 1;
} finally {
  phone.saveLog();
}
