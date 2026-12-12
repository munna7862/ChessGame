import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EvaluationBar } from "../EvaluationBar";

describe("Phase 12 · Sprint 05B: EvaluationBar (TC-P12S05B-06 to -08)", () => {
  it("TC-P12S05B-06: exposes an accessible meter with value text and label", () => {
    render(
      <EvaluationBar
        score={{ kind: "cp", value: 140 }}
        orientation="w"
        depth={12}
      />
    );
    const meter = screen.getByRole("meter", { name: "Position evaluation" });
    const percent = Number(meter.getAttribute("aria-valuenow"));
    expect(percent).toBeGreaterThan(50);
    expect(meter).toHaveAttribute(
      "aria-valuetext",
      "Evaluation: White is better by 1.4 pawns, depth 12"
    );
    expect(screen.getByTestId("evaluation-bar-label")).toHaveTextContent(
      "+1.4"
    );
    expect(screen.getByTestId("evaluation-bar-white")).toHaveStyle({
      height: `${percent}%`,
    });
  });

  it("TC-P12S05B-07: follows board orientation and places the label on the leading side", () => {
    const { rerender } = render(
      <EvaluationBar
        score={{ kind: "mate", winner: "b", moves: 3 }}
        orientation="w"
      />
    );
    const bar = screen.getByTestId("evaluation-bar");
    expect(bar).toHaveClass("evaluation-bar--white-bottom");
    expect(bar).toHaveAttribute("data-white-percent", "0");
    expect(screen.getByTestId("evaluation-bar-label")).toHaveTextContent("-M3");
    expect(screen.getByTestId("evaluation-bar-label")).toHaveClass(
      "evaluation-bar__label--black"
    );

    rerender(
      <EvaluationBar
        score={{ kind: "mate", winner: "b", moves: 3 }}
        orientation="b"
      />
    );
    expect(screen.getByTestId("evaluation-bar")).toHaveClass(
      "evaluation-bar--black-bottom"
    );
    expect(screen.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-orientation",
      "b"
    );
  });

  it("TC-P12S05B-08: shows pending, paused and reduced-motion states", () => {
    const { rerender } = render(
      <EvaluationBar score={null} orientation="w" status="analyzing" />
    );
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuenow", "50");
    expect(meter).toHaveAttribute("aria-valuetext", "Evaluation pending");
    expect(screen.getByTestId("evaluation-bar-label")).toHaveTextContent("…");

    rerender(
      <EvaluationBar
        score={{ kind: "cp", value: -30 }}
        orientation="w"
        status="paused"
        reducedMotion
      />
    );
    const bar = screen.getByTestId("evaluation-bar");
    expect(bar).toHaveClass("evaluation-bar--muted");
    expect(bar).toHaveClass("evaluation-bar--reduced-motion");
    expect(bar).toHaveAttribute("data-status", "paused");
    expect(bar.getAttribute("aria-valuetext")).toContain(
      "paused while the engine plays"
    );
  });
});
