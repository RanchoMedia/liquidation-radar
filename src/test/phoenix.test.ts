import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { connectPhoenix, parsePhoenixMessage, type PhoenixSocket } from "@/lib/phoenix";

import { MARKET_STATS, OTHER_CHANNEL, SUBSCRIBED } from "./fixtures/phoenix-messages";

const stats = (entries: unknown[]) => JSON.stringify({ channel: "marketStatsV2", stats: entries });
const FULL = stats([
  { symbol: "SOL", markPrice: 60 },
  { symbol: "BTC", markPrice: 50_000 },
  { symbol: "ETH", markPrice: 1_500 },
]);

describe("parsePhoenixMessage", () => {
  it("reads the mark price of SOL, BTC and ETH from a real message", () => {
    expect(parsePhoenixMessage(MARKET_STATS)).toEqual({ BTC: 47446, ETH: 1443, SOL: 59.08 });
  });

  it("ignores subscription confirmations, other channels and broken JSON", () => {
    expect(parsePhoenixMessage(SUBSCRIBED)).toEqual({});
    expect(parsePhoenixMessage(OTHER_CHANNEL)).toEqual({});
    expect(parsePhoenixMessage("not json")).toEqual({});
    expect(parsePhoenixMessage(null)).toEqual({});
    expect(parsePhoenixMessage(JSON.stringify({ channel: "marketStatsV2" }))).toEqual({});
  });

  it("accepts numbers sent as strings", () => {
    expect(parsePhoenixMessage(stats([{ symbol: "SOL", markPrice: "59.08" }]))).toEqual({
      SOL: 59.08,
    });
  });

  it("drops prices that are not finite and above 0, and unknown symbols", () => {
    const message = stats([
      { symbol: "SOL", markPrice: 0 },
      { symbol: "BTC", markPrice: "abc" },
      { symbol: "ETH", markPrice: -5 },
      { symbol: "DOGE", markPrice: 1 },
      { symbol: "SOL" },
      null,
    ]);
    expect(parsePhoenixMessage(message)).toEqual({});
  });
});

class FakeSocket implements PhoenixSocket {
  readyState = 0;
  sent: string[] = [];
  closed = false;
  onopen: PhoenixSocket["onopen"] = null;
  onmessage: PhoenixSocket["onmessage"] = null;
  onerror: PhoenixSocket["onerror"] = null;
  onclose: PhoenixSocket["onclose"] = null;
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.closed = true;
  }
  open() {
    this.readyState = 1;
    this.onopen?.(undefined as never);
  }
  message(data: string) {
    this.onmessage?.({ data });
  }
}

describe("connectPhoenix", () => {
  let sockets: FakeSocket[];
  const onPrices = vi.fn();
  const onDown = vi.fn();
  const start = () =>
    connectPhoenix({
      onPrices,
      onDown,
      createSocket: () => {
        const socket = new FakeSocket();
        sockets.push(socket);
        return socket;
      },
    });
  const last = () => {
    const socket = sockets.at(-1);
    if (!socket) throw new Error("no socket");
    return socket;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    sockets = [];
    onPrices.mockClear();
    onDown.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("subscribes on open and reports a full set of prices", () => {
    start();
    last().open();
    expect(JSON.parse(last().sent[0] ?? "")).toEqual({
      type: "subscribe",
      subscription: { channel: "marketStatsV2", symbols: ["SOL", "BTC", "ETH"] },
    });

    last().message(SUBSCRIBED);
    expect(onPrices).not.toHaveBeenCalled();
    last().message(MARKET_STATS);
    expect(onPrices).toHaveBeenCalledExactlyOnceWith({ SOL: 59.08, BTC: 47446, ETH: 1443 });
    expect(onDown).not.toHaveBeenCalled();
  });

  it("waits until all three assets have a price", () => {
    start();
    last().open();
    last().message(stats([{ symbol: "SOL", markPrice: 60 }]));
    expect(onPrices).not.toHaveBeenCalled();
    last().message(
      stats([
        { symbol: "BTC", markPrice: 50_000 },
        { symbol: "ETH", markPrice: 1_500 },
      ]),
    );
    expect(onPrices).toHaveBeenCalledExactlyOnceWith({ SOL: 60, BTC: 50_000, ETH: 1_500 });
  });

  it("hands over prices at most once per second, ending on the newest", () => {
    start();
    last().open();
    last().message(FULL);
    for (const price of [61, 62, 63]) {
      vi.advanceTimersByTime(200);
      last().message(stats([{ symbol: "SOL", markPrice: price }]));
    }
    expect(onPrices).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(400);
    expect(onPrices).toHaveBeenCalledTimes(2);
    expect(onPrices).toHaveBeenLastCalledWith({ SOL: 63, BTC: 50_000, ETH: 1_500 });
  });

  it("goes down after 10 seconds without a valid price", () => {
    start();
    last().open();
    last().message(SUBSCRIBED);
    last().message(stats([{ symbol: "SOL", markPrice: 0 }]));
    vi.advanceTimersByTime(9_999);
    expect(onDown).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDown).toHaveBeenCalledTimes(1);
    expect(last().closed).toBe(true);
  });

  it("goes down when a live feed falls silent for 10 seconds", () => {
    start();
    last().open();
    last().message(FULL);
    vi.advanceTimersByTime(9_000);
    last().message(FULL);
    vi.advanceTimersByTime(9_999);
    expect(onDown).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDown).toHaveBeenCalledTimes(1);
  });

  it("retries with exponential backoff capped at 60 seconds, and recovers", () => {
    start();
    const delays: number[] = [];
    for (let i = 0; i < 8; i++) {
      const before = sockets.length;
      last().onerror?.(undefined as never);
      let waited = 0;
      while (sockets.length === before) {
        vi.advanceTimersByTime(1_000);
        waited += 1_000;
      }
      delays.push(waited);
    }
    expect(delays).toEqual([1_000, 2_000, 4_000, 8_000, 16_000, 32_000, 60_000, 60_000]);
    expect(onDown).toHaveBeenCalledTimes(8);

    // The retry works: prices flow again and the backoff starts over.
    last().open();
    last().message(FULL);
    expect(onPrices).toHaveBeenCalledTimes(1);
    const before = sockets.length;
    last().onclose?.(undefined as never);
    vi.advanceTimersByTime(1_000);
    expect(sockets.length).toBe(before + 1);
  });

  it("goes down without throwing when the socket cannot be created", () => {
    const stop = connectPhoenix({
      onPrices,
      onDown,
      createSocket: () => {
        throw new Error("blocked");
      },
    });
    expect(onDown).toHaveBeenCalledTimes(1);
    stop();
  });

  it("closes the socket and stops retrying once stopped", () => {
    const stop = start();
    last().open();
    stop();
    expect(last().closed).toBe(true);
    vi.advanceTimersByTime(120_000);
    expect(sockets.length).toBe(1);
    expect(onDown).not.toHaveBeenCalled();
  });
});
