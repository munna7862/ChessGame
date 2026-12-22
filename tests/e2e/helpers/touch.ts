import type { Page } from "@playwright/test";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The middle of a square of the main board. */
export async function squareCentre(page: Page, square: string): Promise<Point> {
  const box = await page.getByTestId(`board-square-${square}`).boundingBox();
  if (!box) throw new Error(`square ${square} is not rendered`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * One finger, through Chromium's own touch input: Playwright's `tap` can
 * neither rest nor move.
 */
export async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (
    type: "touchStart" | "touchMove" | "touchEnd",
    points: readonly Point[]
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map((p) => ({ x: p.x, y: p.y })),
    });
  return {
    down: (at: Point) => send("touchStart", [at]),
    /** Moves in steps, as a finger does. */
    move: async (from: Point, to: Point) => {
      for (let i = 1; i <= 5; i += 1) {
        await send("touchMove", [
          {
            x: from.x + ((to.x - from.x) * i) / 5,
            y: from.y + ((to.y - from.y) * i) / 5,
          },
        ]);
      }
    },
    up: () => send("touchEnd", []),
  };
}
