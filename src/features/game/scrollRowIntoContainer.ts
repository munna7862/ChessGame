/**
 * Scrolls `container` just enough to bring `row` fully into view, like
 * `scrollIntoView({ block: "nearest" })`, but without scrolling any other
 * element: `scrollIntoView` also scrolls the page itself, which moved the
 * whole app on every move once the page was taller than the window
 * (P13-S35).
 *
 * A row below the visible part is aligned to the bottom, a row above it to
 * the top, and a row already in view changes nothing.
 */
export function scrollRowIntoContainer(
  container: HTMLElement,
  row: HTMLElement,
  behavior: ScrollBehavior,
): void {
  const containerRect = container.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();

  let delta = 0;
  if (rowRect.top < containerRect.top) {
    delta = rowRect.top - containerRect.top;
  } else if (rowRect.bottom > containerRect.bottom) {
    delta = rowRect.bottom - containerRect.bottom;
  }
  if (delta === 0) return;

  const top = container.scrollTop + delta;
  if (typeof container.scrollTo === "function") {
    container.scrollTo({ top, behavior });
  } else {
    container.scrollTop = top;
  }
}
