/**
 * The emulator test (TC-P14S01-AND-01 to -04, TC-P14S04-AND-01 to -04,
 * TC-P14S05-AND-01 to -05).
 *
 *   node scripts/android/smoke.mjs <apk> <test|release> [report folder] [--old-webview | --webview=<version>]
 *
 * With the network off: the app opens to the board, a move against the
 * computer is answered, and the unfinished game is offered again after the app
 * is closed and after it is installed over itself. Then the ways of a phone:
 * ended right after a move, the Back button, the share sheet, ended by Android
 * in the background, turned, folded, half of a split screen and larger text;
 * and a game to its end. With --old-webview, only that the app says what to
 * update. With --webview, fails when the phone has another WebView version, so
 * that the oldest one is really the one that was tested.
 */
import { setTimeout as pause } from "node:timers/promises";
import { density, Phone, shell, shellOnceReady } from "./phone.mjs";

const options = process.argv.slice(2);
const isWebViewOld = options.includes("--old-webview");
const webView = options.find((o) => o.startsWith("--webview="))?.split("=")[1];
const [apk, kind, reportDir = "android-report"] = options.filter(
  (option) => !option.startsWith("--")
);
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

/** The app's version in the More menu. */
const VERSION = /^v?\d+\.\d+\.\d+$/;

/** What a player needs in sight in every window: the board and the buttons. */
const IN_SIGHT = [/^Square a1, /, /^Square h8, /, /^New Game$/, /^More$/];

/** A window of so many dp, as on a folding phone or in a split screen. */
function resize(width, height) {
  const px = (dp) => Math.round((dp * density()) / 160);
  shell(`wm size ${px(width)}x${px(height)}`);
}

/** How high the version's line in the menu is: text alone, with no padding
 * of its own that would hide a larger font. */
async function textHeight() {
  await phone.tap(/^More$/);
  const { top, bottom } = await phone.see(VERSION);
  phone.back();
  await phone.see(VERSION, { gone: true });
  return bottom - top;
}

/** On a WebView older than the app supports, it says what to update. */
async function oldWebViewIsExplained() {
  phone.install(apk);
  phone.launch();
  await phone.see(/needs a newer Android System WebView/, { seconds: 120 });
  phone.screenshot("old-webview");
}

async function play(from, piece, to) {
  await phone.tap(new RegExp(`^Square ${from}, .*${piece}`, "i"));
  await phone.tap(new RegExp(`^Square ${to}, .*legal (move|capture) target`, "i"));
}

async function offerIsShown(step, moves = SAVED_MOVES) {
  phone.launch();
  await phone.see(/^Continue Game$/, { seconds: 90 });
  // The game with every move in it, not only some game.
  await phone.see(moves);
  phone.screenshot(step);
}

async function wholeFlow() {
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

  // TC-P14S05-AND-01: turned on its side and back, the game goes on and every
  // touch lands on its square.
  await phone.tap(/^Continue Game$/);
  const isUpright = ({ width, height }) => width < 450 && height > 700;
  shell("wm user-rotation lock 1");
  await phone.fits("on-its-side", IN_SIGHT, {
    least: 38,
    isWindow: ({ width, height }) => width > 700 && height < 450,
  });
  await play("g1", "White Knight", "f3");
  await phone.see(/^Square f3, .*White Knight/i);
  shell("wm user-rotation lock 0");
  await phone.fits("upright-again", IN_SIGHT, {
    least: 40,
    isWindow: isUpright,
  });
  await play("b8", "Black Knight", "c6");

  // TC-P14S05-AND-02: a folding phone opened, and half of a split screen.
  resize(673, 841);
  await phone.fits("unfolded", IN_SIGHT, {
    least: 48,
    isWindow: ({ width, height }) => width > 650 && width < 700 && height > 700,
  });
  await play("f1", "White Bishop", "b5");
  resize(411, 457);
  await phone.fits("half-screen", IN_SIGHT, {
    least: 28,
    isWindow: ({ width, height }) => width < 450 && height < 460,
  });
  await play("a7", "Black Pawn", "a6");
  shell("wm size reset");
  await phone.fits("whole-again", IN_SIGHT, { least: 40, isWindow: isUpright });
  await phone.see(/^Square a6, .*Black Pawn/i);

  // TC-P14S05-AND-03: larger text while a game is on, and after a new start.
  const normalText = await textHeight();
  shell("settings put system font_scale 1.3");
  await phone.see(/^Square a6, .*Black Pawn/i);
  phone.forceStop();
  await offerIsShown("larger-text-offer", /^6 plies/);
  await phone.tap(/^Continue Game$/);
  await phone.fits("larger-text", IN_SIGHT, { least: 40, isWindow: isUpright });
  const largeText = await textHeight();
  console.info(`Text: ${normalText} px, then ${largeText} px`);
  // Not 1.3 times: the padding around the text, over half of it, stays.
  if (largeText < 1.1 * normalText) throw new Error("The text did not grow.");
  shell("settings put system font_scale 1.0");

  // TC-P14S05-AND-04: a game to its end; the result is read out by name.
  await phone.tap(/^New Game$/);
  await phone.tap(/^\W*Human vs Human$/);
  await phone.tap(/^Start Game$/);
  await play("f2", "White Pawn", "f3");
  await play("e7", "Black Pawn", "e5");
  await play("g2", "White Pawn", "g4");
  await play("d8", "Black Queen", "h4");
  await phone.see(/Wins!$/);
  phone.screenshot("result");
  await phone.tap(/^Review Board$/);
  await phone.see(/^Square e1, .*White King, in checkmate/i);

  // TC-P14S05-AND-06: the test app's long test reads the phone's battery.
  if (kind === "test") {
    await phone.tap(/^More$/);
    const version = await phone.see(VERSION);
    const x = Math.round((version.left + version.right) / 2);
    const y = Math.round((version.top + version.bottom) / 2);
    shell(`for i in 1 2 3 4 5; do input tap ${x} ${y}; done`);
    await phone.tap(/^Run the long test$/);
    await phone.see(/Running: 0 of 30 minutes.*Battery: \d+% to \d+%.*Free memory: \d+ MB/);
    phone.screenshot("long-test");
    phone.back();
  }
}

try {
  const installed =
    /Current WebView package.*?(\d+)\.[\d.]+\)/.exec(
      shell("dumpsys webviewupdate")
    )?.[1] ?? "unknown";
  console.info(
    `Android ${shell("getprop ro.build.version.release").trim()}, WebView ${installed}`
  );
  if (webView !== undefined && webView !== installed) {
    throw new Error(`Expected WebView ${webView}.`);
  }
  // TC-P14S05-AND-05 is the short way.
  await (isWebViewOld ? oldWebViewIsExplained() : wholeFlow());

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
