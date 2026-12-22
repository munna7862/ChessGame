import { test, expect, type Page } from "@playwright/test";
import {
  savedEngineGameState,
  seedSavedGame,
  pageMetrics,
  importPgn,
  P1_PGN,
} from "./helpers/layoutFixtures";

/**
 * Measurement only, for the mobile phase plan. Not part of the suite: this
 * file is removed again before the plan's PR is opened. It prints numbers and
 * small screenshots to the log and asserts almost nothing.
 */
const SIZES = [
  { name: "360x640", width: 360, height: 640 },
  { name: "360x800", width: 360, height: 800 },
  { name: "412x915", width: 412, height: 915 },
  { name: "844x390", width: 844, height: 390 },
] as const;

const DIALOGS = [
  ["btn-reset-game", "new-game-modal"],
  ["btn-open-settings", "settings-modal"],
  ["btn-open-shortcuts", "shortcuts-modal"],
  ["btn-open-about", "about-modal"],
  ["btn-open-library", "library-modal"],
  ["btn-open-puzzles", "puzzles-modal"],
  ["btn-open-training", "coordinate-trainer-modal"],
  ["btn-open-endgame-training", "endgame-trainer-modal"],
  ["btn-export-pgn", "pgn-export-modal"],
  ["btn-import-pgn", "pgn-import-modal"],
  ["btn-fen-workflow", "fen-modal"],
] as const;

function report(name: string, value: unknown): void {
  console.info(`PROBE ${name} ${JSON.stringify(value)}`);
}

/** The one-line fix the first run points to: let the header wrap. */
async function openWithHeaderFix(page: Page): Promise<void> {
  await page.goto("/");
  await page.addStyleTag({
    content: ".app-header,.app-header__actions{flex-wrap:wrap;row-gap:.4rem}",
  });
  await expect(page.getByTestId("chess-board")).toBeVisible();
}

async function shot(page: Page, name: string): Promise<void> {
  const image = await page.screenshot({
    type: "jpeg",
    quality: 45,
    scale: "css",
  });
  const text = image.toString("base64");
  for (let i = 0; i * 4000 < text.length; i += 1) {
    console.info(`SHOT ${name} ${i} ${text.slice(i * 4000, (i + 1) * 4000)}`);
  }
}

/** Sizes of everything that can be tapped, and what runs past the side. */
function tapTargets(page: Page, root: string) {
  return page.evaluate((selector) => {
    const within = document.querySelector(selector) ?? document.body;
    const small: string[] = [];
    const wide: string[] = [];
    let count = 0;
    const nodes = within.querySelectorAll<HTMLElement>(
      "button, a[href], select, input, [role=tab], [role=switch]"
    );
    for (const el of Array.from(nodes)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      count += 1;
      const id =
        el.dataset["testid"] ??
        el.getAttribute("aria-label") ??
        el.textContent?.trim().slice(0, 30) ??
        el.tagName;
      const size = `${id} ${Math.round(r.width)}x${Math.round(r.height)}`;
      if (r.height < 44 || r.width < 44) small.push(size);
      if (r.right > window.innerWidth + 1 || r.left < -1) wide.push(size);
    }
    return { count, small: small.length, smallest: small.slice(0, 14), wide };
  }, root);
}

function boxes(page: Page, ids: readonly string[]) {
  return page.evaluate((list) => {
    const out: Record<string, string> = {};
    for (const id of list) {
      const el = document.querySelector(`[data-testid="${id}"]`);
      const r = el?.getBoundingClientRect();
      out[id] = r
        ? `x${Math.round(r.left)} y${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`
        : "none";
    }
    return out;
  }, ids);
}

for (const size of SIZES) {
  test.describe(`mobile probe ${size.name}`, () => {
    test.describe.configure({ retries: 0 });
    test.use({
      viewport: { width: size.width, height: size.height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });

    test("page and dialogs", async ({ page }) => {
      test.setTimeout(150_000);
      await openWithHeaderFix(page);
      report(`${size.name} start page`, await pageMetrics(page));
      report(
        `${size.name} start boxes`,
        await boxes(page, [
          "app-header",
          "player-panel-b",
          "chess-board",
          "board-square-e2",
          "player-panel-w",
          "btn-reset-game",
          "game-action-dock-utilities",
          "move-count-badge",
        ])
      );
      report(`${size.name} start taps`, await tapTargets(page, "body"));
      await shot(page, `${size.name}-start`);

      for (const [button, modal] of DIALOGS) {
        try {
          await page
            .getByTestId(button)
            .evaluate((el) => (el as HTMLElement).click());
          const dialog = page.getByTestId(modal);
          await dialog.waitFor({ timeout: 4000 });
          const fit = await dialog.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return {
              box: `x${Math.round(r.left)} y${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`,
              contentWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
              contentHeight: el.scrollHeight,
              clientHeight: el.clientHeight,
              overflowY: getComputedStyle(el).overflowY,
              parentOverflowY: el.parentElement
                ? getComputedStyle(el.parentElement).overflowY
                : "",
            };
          });
          const taps = await tapTargets(page, `[data-testid="${modal}"]`);
          report(`${size.name} dialog ${modal}`, { fit, taps });
          if (size.name === "360x640" || size.name === "360x800") {
            await shot(page, `${size.name}-${modal}`);
          }
        } catch (error) {
          report(
            `${size.name} dialog ${modal} FAILED`,
            String(error).slice(0, 200)
          );
        }
        await openWithHeaderFix(page);
      }
    });

    test("long game", async ({ page }) => {
      await seedSavedGame(page, savedEngineGameState());
      await openWithHeaderFix(page);
      await page.getByTestId("btn-continue-game").click();
      await page.getByTestId("engine-playback-bar").waitFor();
      report(`${size.name} long game page`, await pageMetrics(page));
      report(
        `${size.name} long game boxes`,
        await boxes(page, [
          "engine-playback-bar",
          "chess-board",
          "move-count-badge",
          "btn-reset-game",
        ])
      );
      await shot(page, `${size.name}-long`);
    });

    test("touch", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByTestId("chess-board")).toBeVisible();
      const centre = async (square: string) => {
        const box = await page
          .getByTestId(`board-square-${square}`)
          .boundingBox();
        if (!box) throw new Error(square);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      await page.getByTestId("board-square-e4").scrollIntoViewIfNeeded();
      const moves = async () =>
        (await page.getByTestId("move-count-badge").textContent()) ?? "";
      const e2 = await centre("e2");
      const e4 = await centre("e4");
      await page.touchscreen.tap(e2.x, e2.y);
      await page.touchscreen.tap(e4.x, e4.y);
      await page.waitForTimeout(600);
      report(`${size.name} tap move`, await moves());

      const cdp = await page.context().newCDPSession(page);
      const e7 = await centre("e7");
      const e5 = await centre("e5");
      const before = await page.evaluate(() => window.scrollY);
      const touch = (type: string, points: { x: number; y: number }[]) =>
        cdp.send("Input.dispatchTouchEvent", {
          type: type as "touchStart",
          touchPoints: points,
        });
      await touch("touchStart", [e7]);
      for (let i = 1; i <= 8; i += 1) {
        await touch("touchMove", [
          { x: e7.x, y: e7.y + ((e5.y - e7.y) * i) / 8 },
        ]);
      }
      await touch("touchEnd", []);
      await page.waitForTimeout(600);
      report(`${size.name} touch drag`, {
        moves: await moves(),
        scrolled: (await page.evaluate(() => window.scrollY)) - before,
      });

      // A long press on a phone sends contextmenu with a touch pointer.
      const d2 = await centre("d2");
      await touch("touchStart", [d2]);
      await page.waitForTimeout(900);
      await touch("touchEnd", []);
      report(
        `${size.name} long press marks`,
        await page.evaluate(
          () =>
            document.querySelectorAll('[data-testid*="annotation"] *').length
        )
      );
    });
  });
}

test("mobile probe work on a slow main thread", async ({ page }) => {
  test.setTimeout(120_000);
  const cdp = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 412, height: 915 });
  for (const rate of [1, 4, 6]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const started = Date.now();
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();
    const load = Date.now() - started;
    const importStart = Date.now();
    await importPgn(page, P1_PGN);
    await expect(page.getByTestId("move-count-badge")).toHaveText("31 plies");
    report(`cpu x${rate}`, { load, importPgn: Date.now() - importStart });
    await page.evaluate(() => window.localStorage.clear());
  }
});
