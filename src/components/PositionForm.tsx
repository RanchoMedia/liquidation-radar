import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatUsd } from "@/lib/format";
import type { Prices } from "@/lib/prices";
import {
  ASSETS,
  MAX_LEVERAGE,
  MIN_LEVERAGE,
  liquidationPrice,
  type Asset,
  type Position,
  type Side,
} from "@/lib/risk";
import { cn } from "@/lib/utils";

interface Props {
  prices: Prices | undefined;
  onAdd: (position: Omit<Position, "id">) => void;
}

function Segment<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-secondary p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
            option.value === value
              ? "bg-brand text-primary-foreground shadow"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const ASSET_OPTIONS = ASSETS.map((asset) => ({ value: asset, label: asset }));
const SIDE_OPTIONS = [
  { value: "long", label: "Long" },
  { value: "short", label: "Short" },
] as const;

export function PositionForm({ prices, onAdd }: Props) {
  const [asset, setAsset] = useState<Asset>("SOL");
  const [side, setSide] = useState<Side>("long");
  const [entry, setEntry] = useState("");
  const [size, setSize] = useState("");
  const [leverage, setLeverage] = useState(5);
  const [error, setError] = useState<string | null>(null);

  const livePrice = prices?.[asset];
  const entryValue = Number(entry);
  const sizeValue = Number(size);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!(entryValue > 0)) return setError("Enter an entry price above 0.");
    if (!(sizeValue > 0)) return setError("Enter a position size above 0.");
    setError(null);
    onAdd({ asset, side, entry: entryValue, size: sizeValue, leverage });
    setEntry("");
    setSize("");
  };

  return (
    <form onSubmit={submit} className="glass grid gap-5 rounded-3xl p-5 sm:p-6" noValidate>
      <h2 className="text-lg font-semibold">Add position</h2>

      <div className="grid gap-2">
        <Label>Asset</Label>
        <Segment label="Asset" options={ASSET_OPTIONS} value={asset} onChange={setAsset} />
      </div>

      <div className="grid gap-2">
        <Label>Side</Label>
        <Segment label="Side" options={SIDE_OPTIONS} value={side} onChange={setSide} />
      </div>

      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="entry">Entry price (USD)</Label>
          {livePrice !== undefined && (
            <button
              type="button"
              onClick={() => setEntry(String(Number(livePrice.toFixed(2))))}
              className="text-xs font-medium text-primary hover:underline"
            >
              Use live price
            </button>
          )}
        </div>
        <Input
          id="entry"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          placeholder={livePrice !== undefined ? livePrice.toFixed(2) : "0.00"}
          value={entry}
          onChange={(event) => setEntry(event.target.value)}
          className="h-11 rounded-xl"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="size">Position size (USD)</Label>
        <Input
          id="size"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          placeholder="1000"
          value={size}
          onChange={(event) => setSize(event.target.value)}
          className="h-11 rounded-xl"
        />
      </div>

      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <Label id="leverage-label">Leverage</Label>
          <span className="text-sm font-semibold tabular-nums text-primary">{leverage}x</span>
        </div>
        <Slider
          aria-labelledby="leverage-label"
          min={MIN_LEVERAGE}
          max={MAX_LEVERAGE}
          step={1}
          value={[leverage]}
          onValueChange={([value]) => value !== undefined && setLeverage(value)}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{MIN_LEVERAGE}x</span>
          <span>{MAX_LEVERAGE}x</span>
        </div>
      </div>

      {entryValue > 0 && (
        <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
          Estimated liquidation at{" "}
          <span className="font-semibold tabular-nums text-foreground">
            {formatUsd(liquidationPrice(side, entryValue, leverage))}
          </span>
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-violet">
          {error}
        </p>
      )}

      <Button type="submit" className="h-11 rounded-xl bg-brand font-semibold hover:opacity-90">
        <Plus />
        Add position
      </Button>
    </form>
  );
}
