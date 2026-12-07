const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatUsd = (value: number) => usd.format(value);

export const formatSignedUsd = (value: number) =>
  `${value >= 0 ? "+" : "−"}${usd.format(Math.abs(value))}`;

export const formatSignedPct = (value: number, digits = 2) =>
  `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(digits)}%`;
