import type { Asset, Position } from "./risk";

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Three demo positions priced off the live market so one of each risk level shows at once:
 * a safe SOL long, a cautious ETH short and a dangerous BTC long.
 */
export function buildExamplePositions(prices: Record<Asset, number>): Omit<Position, "id">[] {
  return [
    {
      asset: "SOL",
      side: "long",
      leverage: 3,
      size: 1000,
      entry: round2(prices.SOL * 0.97),
      example: true,
    },
    {
      asset: "ETH",
      side: "short",
      leverage: 8,
      size: 2000,
      entry: round2(prices.ETH * 0.98),
      example: true,
    },
    {
      asset: "BTC",
      side: "long",
      leverage: 25,
      size: 5000,
      entry: round2(prices.BTC * 1.01),
      example: true,
    },
  ];
}
