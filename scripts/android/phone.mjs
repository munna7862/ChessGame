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

/** What the page shows, as `parseScreen` tells it, but in the page's pixels. */
function readPage() {
  const isDrawn = (el) =>
    el.checkVisibility?.() ?? getComputedStyle(el).visibility !== "hidden";
  const dialogs = document.querySelectorAll('[aria-modal="true"]');
  const scope = dialogs[dialogs.length - 1] ?? document.body;
  return Array.from(scope.querySelectorAll("*"))
    .filter(
      (el) =>
        el.hasAttribute("aria-label") ||
        el.matches("button, h1, h2, h3, h4, p") ||
        (el.childElementCount === 0 && el.textContent.trim() !== "")
    )
    .map((el) => {
      const box = el.getBoundingClientRect();
      return {
        label: (el.getAttribute("aria-label") ?? el.innerText ?? "")
          .replace(/\s+/g, " ")
          .trim(),
        left: Math.max(0, box.left) * devicePixelRatio,
        top: Math.max(0, box.top) * devicePixelRatio,
        right: Math.min(innerWidth, box.right) * devicePixelRatio,
        bottom: Math.min(innerHeight, box.bottom) * devicePixelRatio,
        enabled: !el.disabled,
        isDrawn: isDrawn(el),
      };
    })
    .filter((el) => el.isDrawn && el.label !== "");
}

/** Runs a function in the page of an app that can be debugged. */
async function askPage(appId, question) {
  const pid = shell(`pidof ${appId}`).trim();
  adb(["forward", "tcp:9222", `localabstract:webview_devtools_remote_${pid}`]);
  const pages = await (await fetch("http://127.0.0.1:9222/json")).json();
  const page = pages.find((p) => p.type === "page");
  if (!page) return [];
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  try {
    return await new Promise((resolve, reject) => {
      const timer = globalThis.setTimeout(
        () => reject(new Error("The page did not answer.")),
        10_000
      );
      socket.onerror = () => reject(new Error("No connection to the page."));
      socket.onopen = () =>
        socket.send(
          JSON.stringify({
            id: 1,
            method: "Runtime.evaluate",
            params: { expression: `(${question})()`, returnByValue: true },
          })
        );
      socket.onmessage = ({ data }) => {
        globalThis.clearTimeout(timer);
        const { result } = JSON.parse(data);
        if (result?.exceptionDetails) {
          reject(new Error(JSON.stringify(result.exceptionDetails)));
        } else resolve(result.result.value);
      };
    });
  } finally {
    socket.close();
  }
}

export class Phone {
  constructor({ appId, reportDir, readsPage = false }) {
    this.appId = appId;
    this.readsPage = readsPage;
    this.reportDir = reportDir;
    this.shots = 0;
    mkdirSync(reportDir, { recursive: true });
  }

  install(apk) {
    console.info(`install ${apk}`);
    adb(["install", "-r", apk], { stdio: "inherit" });
  }

  launch() {
    console.info(shell(`am start -W -n ${this.appId}/${ACTIVITY}`).trim());
  }

  home() {
    shell("input keyevent KEYCODE_HOME");
  }

  back() {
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

  /**
   * The labelled elements on the screen. With WebView 91 the accessibility
   * tree that adb gets ends after about 50 elements; `readsPage` then takes
   * the page's own from the page, at the place where the tree has the page.
   */
  async look() {
    const nodes = readScreen();
    const view = nodes.find((n) => n.isPage);
    if (!this.readsPage || !view) return nodes;
    let page = [];
    try {
      page = await askPage(this.appId, readPage);
    } catch (error) {
      console.info(`Page not read: ${error.message}`);
    }
    return page.map((el) => {
      const left = Math.round(view.left + el.left);
      const top = Math.round(view.top + el.top);
      const right = Math.round(view.left + el.right);
      const bottom = Math.round(view.top + el.bottom);
      return {
        ...el,
        left,
        top,
        right,
        bottom,
        visible: right > left && bottom > top,
      };
    });
  }

  /** Waits for an element whose label matches, and returns it. */
  async see(pattern, { seconds = 60, gone = false } = {}) {
    const until = Date.now() + seconds * 1000;
    let labels = [];
    while (Date.now() < until) {
      const nodes = await this.look();
      labels = nodes.map(
        (n) => `${n.label} (${n.left},${n.top} to ${n.right},${n.bottom})`
      );
      if (await this.closeOtherAppsError(nodes)) continue;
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
    // The launcher can then come to the front, over the app under test.
    await pause(2_000);
    if (/launcher/i.test(this.front()) && this.isRunning()) this.launch();
    return true;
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
   * Fails unless every element is on the screen, at least so many dp each way,
   * and none lies over another.
   */
  async fits(name, patterns, leastDp) {
    const density = Number(
      shell("wm density").match(/\d+/g)?.at(-1) ?? Number.NaN
    );
    const boxes = [];
    for (const pattern of patterns) boxes.push(await this.see(pattern));
    this.screenshot(name);
    const least = (leastDp * density) / 160;
    const trouble = boxes.flatMap((a, i) => [
      ...(a.right - a.left < least || a.bottom - a.top < least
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
    if (trouble.length > 0) throw new Error(`${name}: ${trouble.join("; ")}`);
    console.info(`${name}: ${boxes.length} parts fit`);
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
   * page and the engine in a process of its own.
   */
  memory() {
    const total = (process) => {
      const out = shell(`dumpsys meminfo ${process}`);
      const kb = /TOTAL PSS:\s+(\d+)|^\s*TOTAL\s+(\d+)/m.exec(out);
      return kb ? Math.round(Number(kb[1] ?? kb[2]) / 1024) : 0;
    };
    const renderers = shell("ps -A -o PID,NAME")
      .split("\n")
      .filter((line) => /webview.*sandboxed_process|sandboxed_process.*webview/i.test(line))
      .map((line) => line.trim().split(/\s+/)[0]);
    const app = total(this.appId);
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
