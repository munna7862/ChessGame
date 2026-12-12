import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";

const play = (from: string, to: string) => {
  fireEvent.click(screen.getByTestId(`board-square-${from}`));
  fireEvent.click(screen.getByTestId(`board-square-${to}`));
};

describe("Opening label in the app (TC-P13S01-15)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S01-15: playing 1.e4 c5 names the Sicilian, and review follows the ply", async () => {
    render(<App />);
    expect(screen.queryByTestId("opening-label")).toBeNull();

    play("e2", "e4");
    expect(await screen.findByTestId("opening-label")).toHaveAttribute(
      "data-eco",
      "B00"
    );

    play("c7", "c5");
    expect(await screen.findByTestId("opening-eco")).toHaveTextContent("B20");
    expect(screen.getByTestId("opening-name")).toHaveTextContent(
      "Sicilian Defense"
    );

    fireEvent.click(screen.getByTestId("history-btn-prev"));
    expect(screen.getByTestId("opening-label")).toHaveAttribute(
      "data-eco",
      "B00"
    );

    fireEvent.click(screen.getByTestId("history-btn-start"));
    expect(screen.queryByTestId("opening-label")).toBeNull();
  });
});
