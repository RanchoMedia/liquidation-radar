import { describe, expect, it } from "vitest";

import { buildExamplePositions } from "@/lib/examples";
import { distanceToLiquidation, liquidationPrice, pnlUsd, riskLevel } from "@/lib/risk";

const prices = { SOL: 150, BTC: 100_000, ETH: 3_000 };

describe("example positions", () => {
  const examples = buildExamplePositions(prices);
  const level = (index: number) => {
    const p = examples[index];
    if (!p) throw new Error("missing example");
    const liq = liquidationPrice(p.side, p.entry, p.leverage);
    return riskLevel(distanceToLiquidation(p.side, prices[p.asset], liq));
  };

  it("builds a SOL long 3x, an ETH short 8x and a BTC long 25x from the live prices", () => {
    expect(examples).toEqual([
      { asset: "SOL", side: "long", leverage: 3, size: 1000, entry: 145.5, example: true },
      { asset: "ETH", side: "short", leverage: 8, size: 2000, entry: 2940, example: true },
      { asset: "BTC", side: "long", leverage: 25, size: 5000, entry: 101_000, example: true },
    ]);
  });

  it("shows one safe, one caution and one danger position", () => {
    expect([level(0), level(1), level(2)]).toEqual(["safe", "warn", "danger"]);
  });

  it("puts the SOL long in profit and the other two at a loss", () => {
    const pnl = examples.map((p) => pnlUsd(p.side, p.entry, p.size, prices[p.asset]));
    expect(pnl[0]).toBeGreaterThan(0);
    expect(pnl[1]).toBeLessThan(0);
    expect(pnl[2]).toBeLessThan(0);
  });

  it("rounds entries to 2 decimals", () => {
    const [sol] = buildExamplePositions({ SOL: 151.237, BTC: 1, ETH: 1 });
    expect(sol?.entry).toBe(146.7);
  });
});
