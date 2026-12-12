import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";

describe("coordinate training in the app (P13-S04)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("TC-P13S04-16: the dock opens coordinate training and closing returns to the game", () => {
    render(<App />);
    expect(
      screen.queryByTestId("coordinate-trainer-modal")
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-open-training"));
    expect(screen.getByTestId("coordinate-trainer-modal")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-trainer-start"));
    expect(screen.getByTestId("trainer-target")).toHaveTextContent(
      /^Find [a-h][1-8]$/
    );

    fireEvent.click(screen.getByTestId("btn-close-trainer"));
    expect(
      screen.queryByTestId("coordinate-trainer-modal")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-open-training")).toBeInTheDocument();
  });
});
