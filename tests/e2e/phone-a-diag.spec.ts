import { test } from "@playwright/test";
import { S1_MOVES, savedGameState, seedSavedGame } from "./helpers/layoutFixtures";
test.use({ hasTouch: true, isMobile: true });
test("diag engine error", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.route("**/vendor/stockfish/**", (r) => r.abort());
  await seedSavedGame(page, savedGameState({ id: "d", mode: "human_vs_engine", moves: S1_MOVES.slice(0, 59), white: { name: "Player", type: "human" }, black: { name: "Stockfish", type: "engine" } }));
  await page.goto("/");
  await page.getByTestId("btn-continue-game").tap();
  await page.getByTestId("engine-error-banner").waitFor();
  const look = () => page.evaluate(() => {
    const b = document.querySelector("[data-testid=btn-engine-fallback-2p]");
    const r = b?.getBoundingClientRect();
    const top = r ? document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 4).map((e) => `${e.tagName}.${e.className}`) : [];
    return JSON.stringify({ y: scrollY, h: document.documentElement.scrollHeight, r, top, focus: document.activeElement?.outerHTML.slice(0, 160), toasts: document.querySelector("[data-testid=toast-container]")?.textContent });
  });
  console.log("DIAG before", await look());
  await page.evaluate(() => {
    for (const n of ["scrollTo", "scrollBy"] as const) { const o = window[n].bind(window) as (...a: unknown[]) => void; (window as unknown as Record<string, unknown>)[n] = (...a: unknown[]) => { console.log("DIAG call " + n + new Error().stack); o(...a); }; }
    const s = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { console.log("DIAG siv " + this.className + new Error().stack); s.apply(this, a); };
    const f = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (...a) { console.log("DIAG focus " + this.outerHTML.slice(0, 120) + new Error().stack); f.apply(this, a); };
  });
  page.on("console", (m) => { if (m.text().startsWith("DIAG")) console.log(m.text()); });
  await page.getByTestId("btn-engine-fallback-2p").tap();
  await page.waitForTimeout(800);
  console.log("DIAG after", await look());
});
