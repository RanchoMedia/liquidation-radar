import type { Prices } from "./prices";
import { ASSETS } from "./risk";

/** Phoenix's public market-data socket (no API key). */
export const PHOENIX_WS_URL = "wss://perp-api.phoenix.trade/v1/ws";

const SUBSCRIBE = JSON.stringify({
  type: "subscribe",
  subscription: { channel: "marketStatsV2", symbols: [...ASSETS] },
});

/** Give up on a connection that has sent no complete, valid prices for this long. */
export const SILENCE_MS = 10_000;
export const MAX_BACKOFF_MS = 60_000;
/** Prices are handed to the app at most this often. */
export const EMIT_MS = 1_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Numbers may arrive as strings; only finite prices above 0 count. */
function toPrice(value: unknown): number | undefined {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : undefined;
}

/**
 * Reads mark prices out of one `marketStatsV2` message. Anything else (subscription
 * confirmations, errors, other channels, broken JSON) gives an empty result.
 */
export function parsePhoenixMessage(raw: unknown): Partial<Prices> {
  let message = raw;
  if (typeof raw === "string") {
    try {
      message = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!isRecord(message) || message["channel"] !== "marketStatsV2") return {};
  const stats = message["stats"];
  if (!Array.isArray(stats)) return {};

  const prices: Partial<Prices> = {};
  for (const entry of stats as unknown[]) {
    if (!isRecord(entry)) continue;
    const asset = ASSETS.find((a) => a === entry["symbol"]);
    const price = toPrice(entry["markPrice"]);
    if (asset && price !== undefined) prices[asset] = price;
  }
  return prices;
}

/** The parts of a browser WebSocket this module uses. */
export interface PhoenixSocket {
  readyState: number;
  send: (data: string) => void;
  close: () => void;
  onopen: ((event: never) => unknown) | null;
  onmessage: ((event: { data: unknown }) => unknown) | null;
  onerror: ((event: never) => unknown) | null;
  onclose: ((event: never) => unknown) | null;
}

interface Options {
  /** Called with a full set of prices, at most once per EMIT_MS. */
  onPrices: (prices: Prices) => void;
  /** Called whenever the feed fails: could not connect, errored, closed or went silent. */
  onDown: () => void;
  createSocket?: () => PhoenixSocket;
}

type Timer = ReturnType<typeof setTimeout> | undefined;

/**
 * Keeps a Phoenix price feed alive: after a failure it retries in the background with
 * exponential backoff (1s, 2s, 4s … capped at 60s). Browser only. Returns a stop function.
 */
export function connectPhoenix({
  onPrices,
  onDown,
  // The browser socket has a wider event type than the few fields read here.
  createSocket = () => new WebSocket(PHOENIX_WS_URL) as unknown as PhoenixSocket,
}: Options): () => void {
  let socket: PhoenixSocket | undefined;
  let stopped = false;
  let failures = 0;
  let latest: Partial<Prices> = {};
  let pending: Prices | undefined;
  let lastEmit = 0;
  let silenceTimer: Timer;
  let retryTimer: Timer;
  let emitTimer: Timer;

  function drop() {
    clearTimeout(silenceTimer);
    clearTimeout(emitTimer);
    emitTimer = undefined;
    pending = undefined;
    const s = socket;
    socket = undefined;
    if (!s) return;
    s.onmessage = s.onerror = s.onclose = null;
    const close = () => {
      try {
        s.close();
      } catch {
        // Already closed.
      }
    };
    // Closing a socket that is still connecting logs a browser error; wait for it to open.
    if (s.readyState === 0) s.onopen = close;
    else {
      s.onopen = null;
      close();
    }
  }

  function fail() {
    if (stopped) return;
    drop();
    onDown();
    retryTimer = setTimeout(open, Math.min(MAX_BACKOFF_MS, 1000 * 2 ** failures));
    failures++;
  }

  function emit() {
    emitTimer = undefined;
    if (!pending) return;
    const prices = pending;
    pending = undefined;
    lastEmit = Date.now();
    onPrices(prices);
  }

  function receive(data: unknown) {
    const update = parsePhoenixMessage(data);
    if (Object.keys(update).length === 0) return;
    latest = { ...latest, ...update };
    const { SOL, BTC, ETH } = latest;
    if (!SOL || !BTC || !ETH) return;

    failures = 0;
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(fail, SILENCE_MS);

    pending = { SOL, BTC, ETH };
    const wait = EMIT_MS - (Date.now() - lastEmit);
    if (wait <= 0) emit();
    else emitTimer ??= setTimeout(emit, wait);
  }

  function open() {
    if (stopped) return;
    latest = {};
    silenceTimer = setTimeout(fail, SILENCE_MS);
    try {
      const s = createSocket();
      socket = s;
      s.onopen = () => {
        try {
          s.send(SUBSCRIBE);
        } catch {
          fail();
        }
      };
      s.onmessage = (event) => receive(event.data);
      s.onerror = fail;
      s.onclose = fail;
    } catch {
      fail();
    }
  }

  open();

  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    drop();
  };
}
