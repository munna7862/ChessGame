/**
 * Drives the Android app on an emulator or a phone through adb alone, the way
 * a person does: it reads the screen's accessibility tree and taps it. So it
 * works on the release-shaped build too, which cannot be debugged.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";

export const ACTIVITY = "io.github.munna7862.chessforge.MainActivity";

export function adb(args, options = {}) {
  return execFileSync("adb", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 120_000,
    ...options,
  });
}

export const shell = (command) => adb(["shell", command]);

/** For the first commands: Android's services start after the phone does. */
export async function shellOnceReady(command, seconds = 60) {
  const until = Date.now() + seconds * 1000;
  for (;;) {
    try {
      return shell(command);
    } catch (error) {
      if (Date.now() > until) throw error;
      console.info(`Not ready yet: ${command}`);
      await pause(2_000);
    }
  }
}

const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Every labelled element on the screen, with its box in pixels. */
export function parseScreen(xml) {
  const nodes = [];
  for (const [tag] of xml.matchAll(/<node\b[^>]*>/g)) {
    const attribute = (name) =>
      decode(new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "");
    const label = [attribute("text"), attribute("content-desc")]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    const box = attribute("bounds").match(/-?\d+/g)?.map(Number);
    if (label === "" || !box) continue;
    const [left, top, right, bottom] = box;
    nodes.push({
      isPage: attribute("class") === "android.webkit.WebView",
      label,
      left,
      top,
      right,
      bottom,
      enabled: attribute("enabled") !== "false",
      visible: right > left && bottom > top,
    });
  }
  return nodes;
}

export function readScreen() {
  // uiautomator fails while the screen is still moving, without an exit code
  // to say so. The old file goes first, or it would be read as this screen.
  try {
    const out = shell(
      "rm -f /sdcard/window.xml; uiautomator dump /sdcard/window.xml >/dev/null 2>&1 && cat /sdcard/window.xml"
    );
    return parseScreen(out);
  } catch {
    return [];
  }
}

/** Pixels per inch now, an override included. */
export function density() {
  return Number(shell("wm density").match(/\d+/g)?.at(-1));
}

export class Phone {
  constructor({ appId, reportDir }) {
    this.appId = appId;
    /** Whether the test left this app in front. */
    this.isExpected = false;
    this.reportDir = reportDir;
    this.shots = 0;
    mkdirSync(reportDir, { recursive: true });
  }

  install(apk) {
    console.info(`install ${apk}`);
    adb(["install", "-r", apk], { stdio: "inherit" });
  }

  launch() {
    this.isExpected = true;
    console.info(shell(`am start -W -n ${this.appId}/${ACTIVITY}`).trim());
  }

  home() {
    this.isExpected = false;
    shell("input keyevent KEYCODE_HOME");
  }

  /** Closes something in the app, or with `leaves` the app itself. */
  back({ leaves = false } = {}) {
    if (leaves) this.isExpected = false;
    shell("input keyevent KEYCODE_BACK");
  }

  forceStop() {
    shell(`am force-stop ${this.appId}`);
  }

  /**
   * Ends the process the way Android does when it needs the memory. Android
   * refuses for some seconds after the app was in front.
   */
  async killInBackground(seconds = 60) {
    const until = Date.now() + seconds * 1000;
    while (this.isRunning()) {
      if (Date.now() > until) throw new Error("The app was not ended.");
      shell(`am kill ${this.appId}`);
      await pause(1_000);
    }
  }

  /** The app in front, as package/activity. */
  front() {
    return (
      /topResumedActivity=.*? (\S+\/\S+)/.exec(
        shell("dumpsys activity activities")
      )?.[1] ?? ""
    );
  }

  /** Waits until an app whose package and activity match is in front. */
  async waitForFront(pattern, seconds = 30) {
    const until = Date.now() + seconds * 1000;
    let front = "";
    while (Date.now() < until) {
      front = this.front();
      if (pattern.test(front)) return front;
      await pause(500);
    }
    this.screenshot("wrong-app-in-front");
    throw new Error(`In front is ${front}, not ${pattern}.`);
  }

  isRunning() {
    try {
      return shell(`pidof ${this.appId}`).trim() !== "";
    } catch {
      return false;
    }
  }

  /** Waits for an element whose label matches, and returns it. */
  async see(pattern, { seconds = 60, gone = false } = {}) {
    const until = Date.now() + seconds * 1000;
    let labels = [];
    while (Date.now() < until) {
      const nodes = readScreen();
      labels = nodes.map(
        (n) => `${n.label} (${n.left},${n.top} to ${n.right},${n.bottom})`
      );
      if (await this.closeOtherAppsError(nodes)) continue;
      await this.comeBack();
      const found = nodes.find((n) => n.visible && pattern.test(n.label));
      if (gone ? nodes.length > 0 && !found : found) return found;
      await pause(500);
    }
    this.screenshot("not-found");
    throw new Error(
      `${gone ? "Still there" : "Not found"} after ${seconds} s: ${pattern}\nOn the screen:\n  ${labels.join("\n  ")}`
    );
  }

  /**
   * A slow emulator can report that its own launcher does not respond, and
   * that dialog lies over the app under test. Only another app's is closed.
   */
  async closeOtherAppsError(nodes) {
    const error = nodes.find((n) => /isn't responding$/.test(n.label));
    if (!error) return false;
    if (/chessforge/i.test(error.label)) {
      this.screenshot("not-responding");
      throw new Error(error.label);
    }
    const wait = nodes.find((n) => n.label === "Wait");
    if (!wait) return false;
    console.info(`${error.label}: another app, choosing Wait`);
    const x = Math.round((wait.left + wait.right) / 2);
    const y = Math.round((wait.top + wait.bottom) / 2);
    shell(`input tap ${x} ${y}`);
    return true;
  }

  /**
   * After such an error the launcher can come to the front, over the app under
   * test. The app is then brought back, if it still runs: a crash stays one.
   */
  async comeBack() {
    if (!this.isExpected || !/launcher/i.test(this.front())) return;
    await pause(2_000);
    if (!/launcher/i.test(this.front()) || !this.isRunning()) return;
    console.info("The launcher is in front: bringing the app back");
    this.launch();
  }

  /** Taps the middle of the element, which must be on the screen. */
  async tap(pattern, options = {}) {
    const node = await this.see(pattern, options);
    const x = Math.round((node.left + node.right) / 2);
    const y = Math.round((node.top + node.bottom) / 2);
    console.info(`tap ${node.label.slice(0, 60)} at ${x},${y}`);
    shell(`input tap ${x} ${y}`);
    return node;
  }

  /**
   * Waits until the app's window has the expected shape and every element is
   * in it, at least so many dp each way, none over another. All boxes are from
   * one look at the screen, and two looks in a row must agree.
   */
  async fits(name, patterns, { least, isWindow }) {
    const until = Date.now() + 45_000;
    let trouble = ["nothing read"];
    let last = "";
    while (Date.now() < until) {
      const nodes = readScreen();
      const boxes = patterns.map((pattern) =>
        nodes.find((n) => n.visible && pattern.test(n.label))
      );
      trouble = this.troubleIn(nodes, patterns, boxes, { least, isWindow });
      const now = JSON.stringify(boxes);
      if (trouble.length === 0 && now === last) {
        this.screenshot(name);
        console.info(`${name}: ${boxes.length} parts fit`);
        return;
      }
      last = now;
      await pause(500);
    }
    this.screenshot(name);
    throw new Error(`${name}: ${trouble.join("; ")}`);
  }

  troubleIn(nodes, patterns, boxes, { least, isWindow }) {
    const page = nodes.find((n) => n.isPage);
    if (!page) return ["no page on the screen"];
    const dp = (px) => (px * 160) / density();
    const width = Math.round(dp(page.right - page.left));
    const height = Math.round(dp(page.bottom - page.top));
    if (!isWindow({ width, height })) return [`the page is ${width}x${height}`];
    const missing = patterns.filter((_, i) => !boxes[i]);
    if (missing.length > 0) return missing.map((p) => `${p} is missing`);
    return boxes.flatMap((a, i) => [
      ...(dp(a.right - a.left) < least || dp(a.bottom - a.top) < least
        ? [`${a.label} is small or cut off`]
        : []),
      ...boxes
        .slice(i + 1)
        .filter(
          (b) =>
            a.left < b.right &&
            b.left < a.right &&
            a.top < b.bottom &&
            b.top < a.bottom
        )
        .map((b) => `${a.label} and ${b.label} overlap`),
    ]);
  }

  screenshot(name) {
    this.shots += 1;
    const file = join(
      this.reportDir,
      `${String(this.shots).padStart(2, "0")}-${name}.png`
    );
    writeFileSync(
      file,
      execFileSync("adb", ["exec-out", "screencap", "-p"], {
        maxBuffer: 64 * 1024 * 1024,
      })
    );
    console.info(`screenshot ${file}`);
  }

  /**
   * Memory in MB: the app's process and the WebView renderer, which runs the
   * page and the engine in a process of its own. Read from the kernel, which
   * takes the emulator's root: before Android 15 `dumpsys meminfo` asks the
   * renderer itself, and that crashes it.
   */
  memory() {
    const total = (pid) => {
      const out = shell(`su 0 cat /proc/${pid}/smaps_rollup`);
      return Math.round(Number(/^Pss:\s+(\d+)/m.exec(out)?.[1] ?? 0) / 1024);
    };
    const renderers = shell("ps -A -o PID,NAME")
      .split("\n")
      .filter((line) => /webview.*sandboxed_process/i.test(line))
      .map((line) => line.trim().split(/\s+/)[0]);
    const app = total(shell(`pidof ${this.appId}`).trim());
    const renderer = renderers.reduce((sum, pid) => sum + total(pid), 0);
    if (app === 0 || renderer === 0) {
      throw new Error(
        `No memory figure: app ${app} MB, WebView renderer ${renderer} MB.`
      );
    }
    return { app, renderer, sum: app + renderer };
  }

  /** Lines in the phone's log that say this app crashed or stopped answering. */
  crashes() {
    const own = new RegExp(
      `(ANR in |Process: |Force finishing activity |Process )${this.appId.replaceAll(".", "\\.")}\\b`
    );
    return adb(["logcat", "-d", "-s", "AndroidRuntime:E", "ActivityManager:E"])
      .split("\n")
      .filter((line) => own.test(line));
  }

  saveLog() {
    writeFileSync(join(this.reportDir, "logcat.txt"), adb(["logcat", "-d"]));
  }
}
