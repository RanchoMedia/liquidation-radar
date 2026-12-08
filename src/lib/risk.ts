export const ASSETS = ["SOL", "BTC", "ETH"] as const;
export type Asset = (typeof ASSETS)[number];
export type Side = "long" | "short";
export type RiskLevel = "safe" | "warn" | "danger";

export interface Position {
  id: string;
  asset: Asset;
  side: Side;
  entry: number;
  /** Notional position size in USD. */
  size: number;
  leverage: number;
  /** Set on demo positions added by "Load example positions". */
  example?: true;
}

export const MIN_LEVERAGE = 1;
export const MAX_LEVERAGE = 50;
/** Maintenance buffer used by the simplified isolated-margin model. */
const MAINTENANCE = 0.005;

export function liquidationPrice(side: Side, entry: number, leverage: number): number {
  return side === "long"
    ? entry * (1 - 1 / leverage + MAINTENANCE)
    : entry * (1 + 1 / leverage - MAINTENANCE);
}

export function pnlUsd(side: Side, entry: number, size: number, price: number): number {
  const move = (price - entry) / entry;
  return size * (side === "long" ? move : -move);
}

/** PnL as a percentage of the margin posted (size / leverage). */
export function pnlPercent(side: Side, entry: number, leverage: number, price: number): number {
  const move = (price - entry) / entry;
  return (side === "long" ? move : -move) * leverage * 100;
}

/** How far the price is from liquidation, as a % of the current price. 0 once liquidated. */
export function distanceToLiquidation(side: Side, price: number, liq: number): number {
  const distance = side === "long" ? (price - liq) / price : (liq - price) / price;
  return Math.max(0, distance * 100);
}

export function riskLevel(distancePct: number): RiskLevel {
  if (distancePct > 20) return "safe";
  if (distancePct >= 8) return "warn";
  return "danger";
}

/** The price after a hypothetical move of `movePct` percent from the live price. */
export function simulatedPrice(price: number, movePct: number): number {
  return price * (1 + movePct / 100);
}
