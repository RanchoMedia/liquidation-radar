# Liquidation Radar

Build a web app called "Liquidation Radar", a risk dashboard for Solana perps traders.

CORE FEATURES
1. Add-position form: asset (SOL, BTC, ETH), side (long/short), entry price, position size in USD, leverage (1x to 50x).
2. Live prices: fetch SOL, BTC and ETH prices from the Pyth Hermes REST API and refresh every 5 seconds. If that fails, fall back to the CoinGecko free simple-price endpoint. Show a small "live" indicator with the last-updated time.
3. Position cards. For each saved position, show:
   - Current PnL in USD and %
   - Estimated liquidation price: long = entry * (1 - 1/leverage + 0.005), short = entry * (1 + 1/leverage - 0.005)
   - Distance to liquidation as a %
   - A danger meter bar: green when distance is above 20%, yellow from 8 to 20%, red below 8%
4. What-if slider on each card: drag to simulate a price move from -30% to +30% and see PnL and risk update instantly.
5. Wallet connect: add Solana wallet adapter with Phantom and Solflare. Show the shortened address when connected. The wallet is for identity only, no transactions.
6. A "Trade on Phoenix" button linking to https://phoenix.trade
7. Save positions in localStorage, with a delete button on each card.
8. Footer note: "Estimates use a simplified isolated-margin model. Exchange formulas differ."

DESIGN
Dark, modern, glassmorphic: frosted-glass cards, soft teal-to-violet gradient glow in the background, rounded corners, clean sans-serif type. Mobile-first and responsive. Use the red, yellow, green danger colors for risk only.

TECH
React + TypeScript + Tailwind. Keep the code simple and clean, with no backend.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/db594da9-bc38-4eed-9fa8-760a95a2608d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
