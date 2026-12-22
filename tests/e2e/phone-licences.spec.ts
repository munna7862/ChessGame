import { expect, test } from "@playwright/test";
import { openFromMenu } from "./helpers/phoneDialogs";

/** Reference: docs/testing/test_cases_catalog_P14_S06.md */
for (const [width, height] of [
  [360, 640],
  [412, 400],
] as const) {
  test(`TC-P14S06-E2E-01: the licences can be read at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await openFromMenu(page, "btn-open-about");
    for (const [id, words] of [
      ["gpl", "END OF TERMS AND CONDITIONS"],
      ["third-party", "react (MIT)"],
    ] as const) {
      const button = page.getByTestId(`btn-${id}`);
      // The dialog grows into its size while it opens.
      await expect
        .poll(async () => (await button.boundingBox())!.height)
        .toBeGreaterThanOrEqual(48);
      await button.tap();
      await expect(page.getByTestId(`${id}-text`)).toContainText(words);
    }
    const isTooWide = await page
      .getByTestId("about-modal")
      .evaluate((dialog) =>
        [dialog, ...Array.from(dialog.querySelectorAll("*"))].some(
          (part) => part.scrollWidth > part.clientWidth + 1 && part.clientWidth
        )
      );
    expect(isTooWide).toBe(false);
    await expect(page.getByTestId("btn-done-about")).toBeInViewport();
  });
}
