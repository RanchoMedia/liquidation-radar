import { describe, expect, it } from "vitest";

import {
  distanceToLiquidation,
  liquidationPrice,
  pnlPercent,
  pnlUsd,
  riskLevel,
  simulatedPrice,
} from "@/lib/risk";

describe("risk model", () => {
  it("long liquidation = entry * (1 - 1/leverage + 0.005)", () => {
    expect(liquidationPrice("long", 100, 10)).toBeCloseTo(90.5);
  });

  it("short liquidation = entry * (1 + 1/leverage - 0.005)", () => {
    expect(liquidationPrice("short", 100, 10)).toBeCloseTo(109.5);
  });

  it("PnL follows the price for longs and against it for shorts", () => {
    expect(pnlUsd("long", 100, 1000, 110)).toBeCloseTo(100);
    expect(pnlUsd("short", 100, 1000, 110)).toBeCloseTo(-100);
    expect(pnlPercent("long", 100, 10, 110)).toBeCloseTo(100);
    expect(pnlPercent("short", 100, 10, 110)).toBeCloseTo(-100);
  });

  it("distance to liquidation is a % of the current price and never negative", () => {
    expect(distanceToLiquidation("long", 100, 90.5)).toBeCloseTo(9.5);
    expect(distanceToLiquidation("short", 100, 109.5)).toBeCloseTo(9.5);
    expect(distanceToLiquidation("long", 80, 90.5)).toBe(0);
  });

  it("meter is green above 20%, yellow from 8 to 20%, red below 8%", () => {
    expect(riskLevel(20.1)).toBe("safe");
    expect(riskLevel(20)).toBe("warn");
    expect(riskLevel(8)).toBe("warn");
    expect(riskLevel(7.9)).toBe("danger");
  });

  it("what-if price = live price * (1 + move / 100)", () => {
    expect(simulatedPrice(59.4, 10)).toBeCloseTo(65.34);
    expect(simulatedPrice(100, -30)).toBeCloseTo(70);
    expect(simulatedPrice(100, 0)).toBe(100);
  });
});
