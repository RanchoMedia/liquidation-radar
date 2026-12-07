import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { PositionCard } from "@/components/PositionCard";
import type { Position } from "@/lib/risk";

// 10x SOL long from $100 with the live price at $105: liquidation at $90.50.
const position: Position = {
  id: "p1",
  asset: "SOL",
  side: "long",
  entry: 100,
  size: 1000,
  leverage: 10,
};

beforeAll(() => {
  // The slider measures itself with ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

function renderCard() {
  render(<PositionCard position={position} price={105} onDelete={() => {}} />);
  const slider = screen.getByRole("slider", { name: "What-if price move" });
  // Each arrow key press moves the slider by one 0.5% step.
  const move = (key: "ArrowLeft" | "ArrowRight", steps: number) => {
    for (let i = 0; i < steps; i++) fireEvent.keyDown(slider, { key });
  };
  return { move };
}

describe("PositionCard what-if", () => {
  it("keeps the real PnL, price and distance unchanged after moving the slider", () => {
    const { move } = renderCard();
    const realPnl = screen.getByTestId("pnl").textContent;
    expect(realPnl).toBe("+$50.00+50.00% on margin");
    expect(screen.queryByTestId("what-if")).toBeNull();

    move("ArrowRight", 20); // +10%

    expect(screen.getByTestId("pnl").textContent).toBe(realPnl);
    expect(screen.getByText("Current").nextSibling?.textContent).toBe("$105.00");
    expect(screen.getByTestId("distance").textContent).toContain("Now 13.8%");
  });

  it("shows the simulated price, PnL and difference in a separate block", () => {
    const { move } = renderCard();
    move("ArrowRight", 20); // +10% → $115.50

    expect(screen.getByTestId("what-if").textContent).toContain("SOL moves +10.0% to $115.50");
    expect(screen.getByTestId("what-if-pnl").textContent).toBe("+$155.00+155.00% on margin");
    expect(screen.getByTestId("what-if-diff").textContent).toBe("vs now: +$105.00");
  });

  it("shows the simulated distance next to the real one, and hides it again on reset", () => {
    const { move } = renderCard();
    move("ArrowLeft", 20); // −10% → $94.50, 4.2% from liquidation

    expect(screen.getByTestId("distance").textContent).toBe("Now 13.8% · What if 4.2% (Danger)");
    expect(screen.getByTestId("what-if-marker")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.queryByTestId("what-if")).toBeNull();
    expect(screen.queryByTestId("what-if-marker")).toBeNull();
    expect(screen.getByTestId("distance").textContent).toBe("13.8% · Caution");
  });

  it("says the position is liquidated in the scenario once the price passes liquidation", () => {
    const { move } = renderCard();
    move("ArrowLeft", 40); // −20% → $84.00, below $90.50

    expect(screen.getByTestId("what-if-distance").textContent).toBe("Liquidated in this scenario");
    expect(screen.getByTestId("pnl").textContent).toBe("+$50.00+50.00% on margin");
  });
});
