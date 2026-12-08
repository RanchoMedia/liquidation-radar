# Liquidation Radar

A risk dashboard for Solana perps traders. Add a position and see how close you are to liquidation, then drag a slider to test a price crash before it happens.

Live demo: https://solana-liquidation-radar.lovable.app

## The problem
Perps traders watch PnL but often miss how close they are to liquidation, especially at high leverage. Exchange screens show the numbers, but they don't let you ask "what if SOL drops 15%?" quickly.

## What it does
- Live SOL, BTC and ETH mark prices from Phoenix's public WebSocket, with CoinGecko as a fallback
- Position cards with PnL, estimated liquidation price and distance to liquidation
- Danger meter: green above 20% distance, yellow from 8 to 20%, red below 8%
- What-if slider (-30% to +30%): your real numbers stay fixed while a separate block shows the simulated PnL and risk
- "Load example positions" button to see all risk levels instantly
- Phantom and Solflare wallet connect (identity only, never asks for a transaction)
- Positions are saved in your browser, no account needed

## Why Solana
Prices come straight from Phoenix, a Solana perps exchange, and the wallet flow uses the standard Solana wallet adapter.

## Built during the hackathon
The whole project was built during this hackathon (started Dec 7, 2026). Built with Lovable and Claude, using React, TypeScript, Tailwind, and the open-source Solana wallet adapter.

## Limits
- Liquidation prices use a simplified isolated-margin model. Exchange formulas differ, so treat them as estimates.
- Positions are entered by hand. Importing real Phoenix positions from a connected wallet is the next step.

## Run locally
```
npm install
npm run dev
```
