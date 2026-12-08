import type { Asset } from "./risk";

export type Prices = Record<Asset, number>;
/** Sources read by polling; Phoenix streams over a socket instead (see phoenix.ts). */
export type PolledSource = "Pyth" | "CoinGecko";
export type PriceSource = PolledSource | "Phoenix";

export interface PriceSnapshot {
  prices: Prices;
  source: PriceSource;
  updatedAt: number;
}

const PYTH_FEEDS: Record<string, Asset> = {
  ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d: "SOL",
  e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43: "BTC",
  ff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace: "ETH",
};

const PYTH_URL =
  "https://hermes.pyth.network/v2/updates/price/latest?parsed=true&" +
  Object.keys(PYTH_FEEDS)
    .map((id) => `ids[]=${id}`)
    .join("&");

const COINGECKO_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=solana,bitcoin,ethereum&vs_currencies=usd";

/** After Pyth fails (it refuses requests without an API key), stop asking for a while. */
const PYTH_BACKOFF_MS = 5 * 60 * 1000;
let pythBlockedUntil = 0;

function complete(prices: Partial<Prices>): Prices {
  const { SOL, BTC, ETH } = prices;
  if (!SOL || !BTC || !ETH) throw new Error("Incomplete price data");
  return { SOL, BTC, ETH };
}

interface PythResponse {
  parsed?: { id: string; price: { price: string; expo: number } }[];
}

async function fetchPyth(): Promise<Prices> {
  const res = await fetch(PYTH_URL);
  if (!res.ok) throw new Error(`Pyth responded ${res.status}`);
  const body = (await res.json()) as PythResponse;
  const prices: Partial<Prices> = {};
  for (const feed of body.parsed ?? []) {
    const asset = PYTH_FEEDS[feed.id.replace(/^0x/, "")];
    if (asset) prices[asset] = Number(feed.price.price) * 10 ** feed.price.expo;
  }
  return complete(prices);
}

type CoinGeckoResponse = Record<string, { usd?: number } | undefined>;

async function fetchCoinGecko(): Promise<Prices> {
  const res = await fetch(COINGECKO_URL);
  if (!res.ok) throw new Error(`CoinGecko responded ${res.status}`);
  const body = (await res.json()) as CoinGeckoResponse;
  const prices: Partial<Prices> = {};
  const sol = body["solana"]?.usd;
  const btc = body["bitcoin"]?.usd;
  const eth = body["ethereum"]?.usd;
  if (sol) prices.SOL = sol;
  if (btc) prices.BTC = btc;
  if (eth) prices.ETH = eth;
  return complete(prices);
}

/** Pyth Hermes first, CoinGecko when Pyth fails. */
export async function fetchPrices(): Promise<PriceSnapshot & { source: PolledSource }> {
  if (Date.now() >= pythBlockedUntil) {
    try {
      return { prices: await fetchPyth(), source: "Pyth", updatedAt: Date.now() };
    } catch {
      pythBlockedUntil = Date.now() + PYTH_BACKOFF_MS;
    }
  }
  return { prices: await fetchCoinGecko(), source: "CoinGecko", updatedAt: Date.now() };
}

/** Pyth updates constantly; CoinGecko's free tier is slower and rate-limited. */
export const REFRESH_MS: Record<PolledSource, number> = { Pyth: 5_000, CoinGecko: 15_000 };
