import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { LibraryModal, LIBRARY_ROW_PAGE } from "../LibraryModal";
import { GameLibraryV1Schema } from "../../../domain/library";
import { seededLibrary } from "../../../../tests/e2e/helpers/libraryFixtures";

describe("Library list paging (TC-P13S39-E2E-02, P13-S39 review)", () => {
  function renderLibrary(count: number) {
    const library = GameLibraryV1Schema.parse(JSON.parse(seededLibrary(count)));
    const onExportShown = vi.fn();
    render(
      <LibraryModal
        isOpen
        state={{ status: "ok", library }}
        onClose={() => {}}
        onOpenGame={() => {}}
        onStar={() => {}}
        onDelete={() => {}}
        onExportGame={() => {}}
        onExportShown={onExportShown}
        onExportRaw={() => {}}
        onStartNew={() => {}}
      />
    );
    const table = screen.getByTestId("library-table");
    const rows = () => within(table).queryAllByRole("row").length - 1;
    return { rows, onExportShown };
  }

  it("draws the first page of rows and more on request; export covers every match", () => {
    const { rows, onExportShown } = renderLibrary(120);
    expect(LIBRARY_ROW_PAGE).toBe(50);
    expect(rows()).toBe(50);
    expect(screen.getByTestId("library-count")).toHaveTextContent("120 games");
    const more = screen.getByTestId("btn-library-show-more");
    expect(more).toHaveTextContent("Show more games (70 left)");
    fireEvent.click(more);
    expect(rows()).toBe(100);
    fireEvent.click(screen.getByTestId("btn-library-show-more"));
    expect(rows()).toBe(120);
    expect(screen.queryByTestId("btn-library-show-more")).toBeNull();

    expect(screen.getByTestId("btn-library-export-shown")).toHaveAttribute(
      "title",
      "All 120 games that match the filters, in one PGN file, including any not drawn yet"
    );
    fireEvent.click(screen.getByTestId("btn-library-export-shown"));
    expect(onExportShown.mock.calls[0]![0]).toHaveLength(120);
  });

  it("starts from the first page again when a filter changes", () => {
    const { rows } = renderLibrary(200);
    fireEvent.click(screen.getByTestId("btn-library-show-more"));
    expect(rows()).toBe(100);
    fireEvent.change(screen.getByTestId("library-filter-opening"), {
      target: { value: "sicil" },
    });
    expect(screen.getByTestId("library-count")).toHaveTextContent(
      "200 games, 100 shown"
    );
    expect(rows()).toBe(50);
    expect(screen.getByTestId("btn-library-show-more")).toHaveTextContent(
      "Show more games (50 left)"
    );
  });
});
