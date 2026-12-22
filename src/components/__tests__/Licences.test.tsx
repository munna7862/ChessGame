import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AboutModal } from "../AboutModal";

/** Reference: docs/testing/test_cases_catalog_P14_S06.md (TC-P14S06-01) */
describe("Licences in About (TC-P14S06-01)", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function open(id: string, fetchFile: () => Promise<unknown>) {
    const fetchSpy = vi.fn(fetchFile);
    vi.stubGlobal("fetch", fetchSpy);
    render(<AboutModal isOpen onClose={vi.fn()} />);
    const details = screen.getByTestId(`btn-${id}`).closest("details")!;
    details.open = true;
    fireEvent(details, new Event("toggle"));
    return { fetchSpy, details };
  }

  it("names the licence, both sources and that there is no warranty", () => {
    render(<AboutModal isOpen onClose={vi.fn()} />);
    for (const part of [
      "ChessForge is free software under the GNU General Public License version 3",
      "github.com/munna7862/ChessGame",
      "github.com/nmrugg/stockfish.js",
      "no warranty",
    ]) {
      expect(screen.getByTestId("licences")).toHaveTextContent(part);
    }
  });

  it.each([
    ["gpl", "/vendor/stockfish/Copying.txt"],
    ["third-party", "/licences/third-party.txt"],
  ])("shows the app's own copy of %s, read once", async (id, file) => {
    const { fetchSpy, details } = open(id, async () => ({
      ok: true,
      text: async () => "THE WHOLE TEXT",
    }));
    expect(await screen.findByTestId(`${id}-text`)).toHaveTextContent(
      "THE WHOLE TEXT"
    );
    expect(fetchSpy).toHaveBeenCalledWith(file);
    fireEvent(details, new Event("toggle"));
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("says when a text cannot be opened", async () => {
    open("gpl", async () => ({ ok: false, status: 404 }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "could not be opened"
    );
  });
});
