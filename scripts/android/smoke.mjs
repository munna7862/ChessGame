/**
 * The emulator smoke test (TC-P14S01-AND-01 to -04, TC-P14S04-AND-01 to -04).
 *
 *   node scripts/android/smoke.mjs <apk> <test|release> [report folder]
 *
 * With the network off: the app opens to the board, a move against the
 * computer is answered, and the unfinished game is offered again after the app
 * is closed and after it is installed over itself. Then the ways of a phone:
 * ended right after a move, the Back button, the share sheet, and ended by
 * Android in the background.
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

async function offerIsShown(step, moves = SAVED_MOVES) {
  phone.launch();
  await phone.see(/^Continue Game$/, { seconds: 90 });
  // The game with every move in it, not only some game.
  await phone.see(moves);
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

  // TC-P14S04-AND-01: a move is safe a second after it was made. Chromium
  // alone would need several.
  await phone.tap(/^Discard/);
  await phone.tap(/^New Game$/);
  await phone.tap(/^\W*Human vs Human$/);
  await phone.tap(/^Start Game$/);
  await phone.tap(/^Square e2, .*White Pawn/i);
  await phone.tap(/^Square e4, .*legal move target/i);
  await pause(1_000);
  phone.forceStop();
  await offerIsShown("after-force-stop", /^1 pl(y|ies)/);
  await phone.tap(/^Continue Game$/);

  // TC-P14S04-AND-02: Back closes the dialog, and at the board leaves the app
  // without ending it.
  await phone.tap(/^More$/);
  await phone.tap(/^Settings$/);
  await phone.see(/^Preferences & Settings$/);
  phone.back();
  await phone.see(/^Preferences & Settings$/, { gone: true });
  await phone.see(/^Square e4, .*White Pawn/i);
  phone.back({ leaves: true });
  await phone.waitForFront(new RegExp(`^(?!${phone.appId.replaceAll(".", "\\.")}/)\\S`));
  if (!phone.isRunning()) throw new Error("Back ended the app.");

  // TC-P14S04-AND-03: an export opens Android's share sheet.
  phone.launch();
  await phone.tap(/^More$/);
  await phone.tap(/^Export PGN$/);
  await phone.tap(/^Share \.pgn File$/);
  console.info(
    `Sharing opened ${await phone.waitForFront(/chooser|resolver/i)}`
  );
  phone.screenshot("share-sheet");
  if (kind === "test") {
    // Android opens the sheet even when it was given no file.
    const files = shell(`run-as ${phone.appId} ls -l cache/share`);
    console.info(files.trim());
    if (!/\s[1-9]\d* .*\.pgn/.test(files)) throw new Error("No file to share.");
    if (/Sharing failed/.test(shell("logcat -d"))) {
      throw new Error("The share sheet has no file.");
    }
  }
  phone.back();
  await phone.waitForFront(new RegExp(phone.appId.replaceAll(".", "\\.")));
  phone.back();

  // TC-P14S04-AND-04: ended by Android while another app is in front.
  await phone.tap(/^Square e7, .*Black Pawn/i);
  await phone.tap(/^Square e5, .*legal move target/i);
  phone.home();
  await pause(1_000);
  await phone.killInBackground();
  await offerIsShown("after-kill");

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
