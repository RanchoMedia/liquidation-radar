import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatSignedPct, formatSignedUsd, formatUsd } from "@/lib/format";
import {
  distanceToLiquidation,
  liquidationPrice,
  pnlPercent,
  pnlUsd,
  riskLevel,
  simulatedPrice,
  type Position,
  type RiskLevel,
} from "@/lib/risk";
import { cn } from "@/lib/utils";

const RISK: Record<RiskLevel, { label: string; bar: string; text: string }> = {
  safe: { label: "Safe", bar: "bg-risk-safe", text: "text-risk-safe" },
  warn: { label: "Caution", bar: "bg-risk-warn", text: "text-risk-warn" },
  danger: { label: "Danger", bar: "bg-risk-danger", text: "text-risk-danger" },
};

/** The bar is full at 0% distance and empties out by 40%. */
const meterFill = (distance: number) => Math.min(100, Math.max(4, 100 - (distance / 40) * 100));

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

interface Props {
  position: Position;
  price: number | undefined;
  onDelete: (id: string) => void;
}

export function PositionCard({ position, price, onDelete }: Props) {
  const { asset, side, entry, size, leverage } = position;
  const [move, setMove] = useState(0);

  const liq = liquidationPrice(side, entry, leverage);
  const simulating = move !== 0;

  // Real numbers: always from the live price, never touched by the slider.
  const pnl = price === undefined ? undefined : pnlUsd(side, entry, size, price);
  const pnlPct = price === undefined ? undefined : pnlPercent(side, entry, leverage, price);
  const distance = price === undefined ? undefined : distanceToLiquidation(side, price, liq);
  const risk = distance === undefined ? undefined : RISK[riskLevel(distance)];
  const liquidated = distance === 0;

  // What-if numbers: only while the slider is off 0% and a live price exists.
  const sim =
    price === undefined || pnl === undefined || !simulating
      ? undefined
      : (() => {
          const simPrice = simulatedPrice(price, move);
          const simPnl = pnlUsd(side, entry, size, simPrice);
          const simDistance = distanceToLiquidation(side, simPrice, liq);
          return {
            price: simPrice,
            pnl: simPnl,
            pnlPct: pnlPercent(side, entry, leverage, simPrice),
            diff: simPnl - pnl,
            distance: simDistance,
            risk: RISK[riskLevel(simDistance)],
            liquidated: simDistance === 0,
          };
        })();

  // While simulating, the bar itself shows the scenario; a tick marks the real position.
  const shownDistance = sim ? sim.distance : distance;
  const shownRisk = sim ? sim.risk : risk;
  const nowFill = distance === undefined ? 0 : meterFill(distance);

  return (
    <article
      className="glass grid gap-5 rounded-3xl p-5 sm:p-6"
      aria-label={`${asset} ${side} ${leverage}x`}
    >
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-sm font-bold text-primary-foreground">
            {asset}
          </span>
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 font-semibold">
              <span className="truncate">{asset}-PERP</span>
              {position.example && (
                <span className="shrink-0 rounded-full border border-violet/60 bg-violet/10 px-2 py-0.5 text-[0.625rem] leading-none font-semibold tracking-wide text-violet uppercase">
                  Example
                </span>
              )}
            </h3>
            <p className="text-xs text-muted-foreground">
              <span
                className={cn(
                  "font-semibold uppercase",
                  side === "long" ? "text-primary" : "text-violet",
                )}
              >
                {side}
              </span>{" "}
              · {leverage}x · {formatUsd(size)}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 rounded-full text-muted-foreground hover:text-foreground"
          aria-label="Delete position"
          onClick={() => onDelete(position.id)}
        >
          <Trash2 />
        </Button>
      </header>

      <div className="grid gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Now</p>
          <p className="flex flex-wrap items-baseline gap-x-3" data-testid="pnl">
            <span
              className={cn(
                "text-3xl font-bold tabular-nums tracking-tight",
                pnl !== undefined && (pnl >= 0 ? "text-primary" : "text-violet"),
              )}
            >
              {pnl === undefined ? "—" : formatSignedUsd(pnl)}
            </span>
            {pnlPct !== undefined && (
              <span className="text-sm font-semibold tabular-nums text-muted-foreground">
                {formatSignedPct(pnlPct)} on margin
              </span>
            )}
          </p>
        </div>

        {sim && (
          <div
            data-testid="what-if"
            className="grid gap-1 rounded-2xl border border-dashed border-violet/60 bg-violet/10 p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-violet">What if</p>
            <p className="text-sm text-muted-foreground">
              {asset} moves {formatSignedPct(move, 1)} to{" "}
              <span className="font-semibold tabular-nums text-foreground">
                {formatUsd(sim.price)}
              </span>
            </p>
            <p className="flex flex-wrap items-baseline gap-x-3" data-testid="what-if-pnl">
              <span
                className={cn(
                  "text-xl font-bold tabular-nums tracking-tight",
                  sim.pnl >= 0 ? "text-primary" : "text-violet",
                )}
              >
                {formatSignedUsd(sim.pnl)}
              </span>
              <span className="text-sm font-semibold tabular-nums text-muted-foreground">
                {formatSignedPct(sim.pnlPct)} on margin
              </span>
            </p>
            <p className="text-xs tabular-nums text-muted-foreground" data-testid="what-if-diff">
              vs now: {formatSignedUsd(sim.diff)}
            </p>
          </div>
        )}
      </div>

      <dl className="grid grid-cols-3 gap-3 rounded-2xl bg-secondary p-4">
        <Stat label="Entry" value={formatUsd(entry)} />
        <Stat label="Current" value={price === undefined ? "—" : formatUsd(price)} />
        <Stat label="Liq. price" value={formatUsd(liq)} />
      </dl>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
          <span className="text-muted-foreground">Distance to liquidation</span>
          <span className="font-semibold tabular-nums" data-testid="distance">
            {distance === undefined || !risk ? (
              "—"
            ) : (
              <>
                <span className={risk.text}>
                  {sim && "Now "}
                  {liquidated ? "Liquidated" : `${distance.toFixed(1)}%`}
                  {!sim && !liquidated && ` · ${risk.label}`}
                </span>
                {sim && (
                  <>
                    <span className="text-muted-foreground"> · </span>
                    <span className={sim.risk.text} data-testid="what-if-distance">
                      {sim.liquidated
                        ? "Liquidated in this scenario"
                        : `What if ${sim.distance.toFixed(1)}% (${sim.risk.label})`}
                    </span>
                  </>
                )}
              </>
            )}
          </span>
        </div>
        <div className={cn("relative", sim && "pb-4")}>
          <div
            role="meter"
            aria-label="Danger meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={shownDistance === undefined ? 0 : Math.round(meterFill(shownDistance))}
            aria-valuetext={
              shownRisk
                ? sim
                  ? `What if: ${shownRisk.label}`
                  : shownRisk.label
                : "Waiting for price"
            }
            className="h-2.5 overflow-hidden rounded-full bg-secondary"
          >
            {shownDistance !== undefined && shownRisk && (
              <div
                data-testid="meter-fill"
                className={cn(
                  "h-full rounded-full transition-[width,background-color] duration-200",
                  shownRisk.bar,
                )}
                style={{ width: `${meterFill(shownDistance)}%` }}
              />
            )}
          </div>
          {sim && distance !== undefined && (
            <span
              data-testid="now-marker"
              title="Now: where the bar is without the what-if"
              className="pointer-events-none absolute -top-1 h-4.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
              style={{ left: `${nowFill}%` }}
            >
              <span
                className={cn(
                  "absolute top-full mt-0.5 text-[0.625rem] leading-none font-semibold text-muted-foreground",
                  nowFill > 90 ? "right-0" : nowFill < 10 ? "left-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                Now
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-3 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">What if price moves</span>
          <span className="flex items-center gap-2">
            <span className="font-semibold tabular-nums">{formatSignedPct(move, 1)}</span>
            {simulating && (
              <button
                type="button"
                onClick={() => setMove(0)}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <RotateCcw className="size-3" />
                Reset
              </button>
            )}
          </span>
        </div>
        <Slider
          aria-label="What-if price move"
          min={-30}
          max={30}
          step={0.5}
          value={[move]}
          onValueChange={([value]) => value !== undefined && setMove(value)}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>−30%</span>
          <span>0%</span>
          <span>+30%</span>
        </div>
      </div>
    </article>
  );
}
