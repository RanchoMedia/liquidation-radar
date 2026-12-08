import { useQuery } from "@tanstack/react-query";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Radar, Sparkles, Wallet } from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";

import { PositionCard } from "@/components/PositionCard";
import { PositionForm } from "@/components/PositionForm";
import { WalletBoundary } from "@/components/WalletBoundary";
import { Button } from "@/components/ui/button";
import { usePhoenixPrices } from "@/hooks/use-phoenix-prices";
import { buildExamplePositions } from "@/lib/examples";
import { formatUsd } from "@/lib/format";
import { createId } from "@/lib/id";
import { REFRESH_MS, fetchPrices, type Prices } from "@/lib/prices";
import { ASSETS, type Position } from "@/lib/risk";
import { readStorage, writeStorage } from "@/lib/storage";
import { cn } from "@/lib/utils";

const TITLE = "Liquidation Radar — Risk dashboard for Solana perps";
const DESCRIPTION =
  "Track your perps positions with live SOL, BTC and ETH prices, estimated liquidation levels and what-if price simulations.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// The wallet libraries only work in the browser, so they load after the page does.
const WalletConnect = lazy(() => import("@/components/WalletConnect"));

const STORAGE_KEY = "liquidation-radar:positions";

function isPosition(value: unknown): value is Position {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p["id"] === "string" &&
    ASSETS.some((asset) => asset === p["asset"]) &&
    (p["side"] === "long" || p["side"] === "short") &&
    typeof p["entry"] === "number" &&
    typeof p["size"] === "number" &&
    typeof p["leverage"] === "number" &&
    (p["example"] === undefined || p["example"] === true)
  );
}

function usePositions() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(readStorage(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setPositions(saved.filter(isPosition));
    } catch {
      // Unreadable saved data: start fresh.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) setSaved(writeStorage(STORAGE_KEY, JSON.stringify(positions)));
  }, [positions, loaded]);

  return {
    positions,
    loaded,
    saved,
    add: (position: Omit<Position, "id">) =>
      setPositions((current) => [{ ...position, id: createId() }, ...current]),
    remove: (id: string) => setPositions((current) => current.filter((p) => p.id !== id)),
    /** Replaces any earlier examples, so pressing the button twice never duplicates them. */
    loadExamples: (prices: Prices) =>
      setPositions((current) => [
        ...buildExamplePositions(prices).map((p) => ({ ...p, id: createId() })),
        ...current.filter((p) => !p.example),
      ]),
    clearExamples: () => setPositions((current) => current.filter((p) => !p.example)),
  };
}

function LoadExamplesButton({ ready, onLoad }: { ready: boolean; onLoad: () => void }) {
  return (
    <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
      <Button
        variant="outline"
        size="sm"
        className="rounded-full"
        disabled={!ready}
        onClick={onLoad}
      >
        <Sparkles />
        Load example positions
      </Button>
      {!ready && <span className="text-xs text-muted-foreground">Waiting for prices...</span>}
    </span>
  );
}

function WalletPlaceholder() {
  return (
    <Button
      variant="outline"
      className="glass rounded-full bg-card"
      disabled
      data-placeholder="true"
    >
      <Wallet />
      Connect wallet
    </Button>
  );
}

function Index() {
  const { positions, loaded, saved, add, remove, loadExamples, clearExamples } = usePositions();
  // Phoenix streams prices; polling only runs while Phoenix is down.
  const phoenix = usePhoenixPrices();
  const { data: polled, isError } = useQuery({
    queryKey: ["prices"],
    queryFn: fetchPrices,
    refetchInterval: (query) => REFRESH_MS[query.state.data?.source ?? "Pyth"],
    retry: false,
    enabled: phoenix.state === "down",
  });
  // While Phoenix is down, show whichever prices are newest until polling catches up.
  const data =
    phoenix.state === "live" || !polled || (phoenix.snapshot?.updatedAt ?? 0) > polled.updatedAt
      ? phoenix.snapshot
      : polled;
  const fresh = phoenix.state === "live" || (data === polled && !isError);

  const prices = data?.prices;
  const loadExamplesButton = (
    <LoadExamplesButton
      ready={prices !== undefined}
      onLoad={() => prices && loadExamples(prices)}
    />
  );
  const hasExamples = positions.some((p) => p.example);

  const status = !data
    ? isError
      ? "Prices unavailable"
      : "Connecting…"
    : fresh
      ? "Live"
      : "Delayed";

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div aria-hidden className="bg-glow pointer-events-none fixed inset-0 -z-10" />

      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand text-primary-foreground">
              <Radar className="size-5" />
            </span>
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">Liquidation Radar</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WalletBoundary>
              <ClientOnly fallback={<WalletPlaceholder />}>
                <Suspense fallback={<WalletPlaceholder />}>
                  <WalletConnect />
                </Suspense>
              </ClientOnly>
            </WalletBoundary>
            <Button asChild className="rounded-full bg-brand font-semibold hover:opacity-90">
              <a href="https://phoenix.trade" target="_blank" rel="noopener noreferrer">
                Trade on Phoenix
                <ArrowUpRight />
              </a>
            </Button>
          </div>
        </header>

        <section aria-label="Live prices" className="glass grid gap-4 rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
            <span className="relative flex size-2">
              {status === "Live" && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              )}
              <span
                className={cn(
                  "relative inline-flex size-2 rounded-full",
                  status === "Live" ? "bg-primary" : "bg-muted-foreground",
                )}
              />
            </span>
            <span className="font-semibold text-foreground">{status}</span>
            {data && (
              <span>
                · {data.source} · updated {new Date(data.updatedAt).toLocaleTimeString()}
              </span>
            )}
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {ASSETS.map((asset) => (
              <div key={asset} className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">{asset}</dt>
                <dd className="truncate text-base font-bold tabular-nums sm:text-2xl">
                  {data ? formatUsd(data.prices[asset]) : "—"}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <main className="grid flex-1 content-start items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-6">
            <PositionForm prices={data?.prices} onAdd={add} />
          </div>

          <section aria-label="Positions" className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h2 className="text-lg font-semibold">
                Positions{" "}
                <span className="text-sm font-medium text-muted-foreground">
                  ({positions.length})
                </span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {loadExamplesButton}
                {hasExamples && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-muted-foreground hover:text-foreground"
                    onClick={clearExamples}
                  >
                    Clear examples
                  </Button>
                )}
              </div>
            </div>
            {!saved && (
              <p role="alert" className="glass rounded-2xl px-4 py-3 text-sm text-muted-foreground">
                This browser is blocking storage, so positions will be lost when you close or reload
                the page.
              </p>
            )}
            {loaded && positions.length === 0 ? (
              <div className="glass rounded-3xl p-8 text-center">
                <p className="font-semibold">No positions yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add a position to see its PnL, liquidation price and risk in real time.
                </p>
                <div className="mt-4 flex justify-center">{loadExamplesButton}</div>
              </div>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {positions.map((position) => (
                  <PositionCard
                    key={position.id}
                    position={position}
                    price={data?.prices[position.asset]}
                    onDelete={remove}
                  />
                ))}
              </div>
            )}
          </section>
        </main>

        <footer className="pt-2 text-center text-xs text-muted-foreground">
          Estimates use a simplified isolated-margin model. Exchange formulas differ.
        </footer>
      </div>
    </div>
  );
}
