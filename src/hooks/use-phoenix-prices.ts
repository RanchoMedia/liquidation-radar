import { useEffect, useState } from "react";

import { connectPhoenix } from "@/lib/phoenix";
import type { PriceSnapshot } from "@/lib/prices";

export interface PhoenixFeed {
  /** "connecting" only before the first result; "down" while retrying in the background. */
  state: "connecting" | "live" | "down";
  /** The last prices Phoenix sent, kept after the feed drops. */
  snapshot?: PriceSnapshot;
}

/** Live prices from Phoenix. The socket only ever exists in the browser. */
export function usePhoenixPrices(): PhoenixFeed {
  const [feed, setFeed] = useState<PhoenixFeed>({ state: "connecting" });

  useEffect(() => {
    if (typeof WebSocket === "undefined") {
      setFeed({ state: "down" });
      return;
    }
    return connectPhoenix({
      onPrices: (prices) =>
        setFeed({ state: "live", snapshot: { prices, source: "Phoenix", updatedAt: Date.now() } }),
      onDown: () =>
        setFeed((current) => (current.state === "down" ? current : { ...current, state: "down" })),
    });
  }, []);

  return feed;
}
