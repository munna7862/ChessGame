import { test } from "@playwright/test";
test.use({ hasTouch: true, isMobile: true });
for (const [w, h] of [
  [360, 640],
  [360, 740],
  [412, 860],
] as const) {
  test(`scroll ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await page.getByTestId("btn-reset-game").tap();
    await page.getByTestId("mode-human-vs-engine").tap();
    await page.getByTestId("btn-submit-new-game").tap();
    await page.evaluate(() => {
      window.scrollTo(0, 60);
      const log: string[] = [];
      (window as unknown as { log: string[] }).log = log;
      let last = "";
      const look = () => {
        const b = document
          .querySelector("[data-testid=chess-board-wrapper]")
          ?.getBoundingClientRect();
        const hOf = (id: string) =>
          Math.round(
            document
              .querySelector(`[data-testid=${id}]`)
              ?.getBoundingClientRect().height ?? 0
          );
        const now = `y=${Math.round(window.scrollY)} board=${Math.round(b?.top ?? 0)}+${Math.round(b?.height ?? 0)} status=${hOf("board-status-bar")} pb=${hOf("player-panel-b")} pw=${hOf("player-panel-w")} doc=${document.documentElement.scrollHeight} focus=${document.activeElement?.getAttribute("data-testid")}`;
        if (now !== last) log.push(now);
        last = now;
        requestAnimationFrame(look);
      };
      look();
    });
    for (const [a, b] of [
      ["e2", "e4"],
      ["d2", "d4"],
      ["g1", "f3"],
      ["f1", "e2"],
    ] as const) {
      await page.evaluate(
        (m) => (window as unknown as { log: string[] }).log.push(m),
        `-- ${a}${b}`
      );
      for (const s of [a, b]) {
        const box = await page.getByTestId(`board-square-${s}`).boundingBox();
        if (box)
          await page.touchscreen.tap(
            box.x + box.width / 2,
            box.y + box.height / 2
          );
      }
      await page.waitForTimeout(4000);
    }
    console.log(
      `LOG ${w}x${h}\n` +
        (
          await page.evaluate(
            () => (window as unknown as { log: string[] }).log
          )
        ).join("\n")
    );
  });
}
