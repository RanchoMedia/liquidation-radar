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
  const mark = price === undefined ? undefined : price * (1 + move / 100);

  const pnl = mark === undefined ? undefined : pnlUsd(side, entry, size, mark);
  const pnlPct = mark === undefined ? undefined : pnlPercent(side, entry, leverage, mark);
  const distance = mark === undefined ? undefined : distanceToLiquidation(side, mark, liq);
  const risk = distance === undefined ? undefined : RISK[riskLevel(distance)];
  const liquidated = distance === 0;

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
            <h3 className="truncate font-semibold">{asset}-PERP</h3>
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

      <div>
        <p className="text-xs text-muted-foreground">{simulating ? "Simulated PnL" : "PnL"}</p>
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

      <dl className="grid grid-cols-3 gap-3 rounded-2xl bg-secondary p-4">
        <Stat label="Entry" value={formatUsd(entry)} />
        <Stat
          label={simulating ? "Simulated" : "Current"}
          value={mark === undefined ? "—" : formatUsd(mark)}
        />
        <Stat label="Liq. price" value={formatUsd(liq)} />
      </dl>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Distance to liquidation</span>
          <span className={cn("font-semibold tabular-nums", risk?.text)} data-testid="distance">
            {distance === undefined || !risk
              ? "—"
              : liquidated
                ? "Liquidated"
                : `${distance.toFixed(1)}% · ${risk.label}`}
          </span>
        </div>
        <div
          role="meter"
          aria-label="Danger meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={distance === undefined ? 0 : Math.round(meterFill(distance))}
          aria-valuetext={risk ? risk.label : "Waiting for price"}
          className="h-2.5 overflow-hidden rounded-full bg-secondary"
        >
          {distance !== undefined && risk && (
            <div
              className={cn("h-full rounded-full transition-[width] duration-200", risk.bar)}
              style={{ width: `${meterFill(distance)}%` }}
            />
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
