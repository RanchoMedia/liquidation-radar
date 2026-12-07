<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- No backend: positions live in the browser's localStorage and prices are fetched in the browser. Why: the user asked for a client-only app.
- Risk maths lives in `src/lib/risk.ts` as pure functions, tested in `src/test/risk.test.ts`. Why: one place for the formulas the cards and form share.
- Wallet code stays in `src/components/WalletConnect.tsx`, loaded with `React.lazy` behind `<ClientOnly>`. Why: the Solana wallet libraries are browser-only and break server rendering.
- Red, yellow and green (`--risk-*` tokens) are for liquidation risk only; use teal/violet for everything else, PnL and errors included. Why: user's design rule.
- Pin `@solana/web3.js` to 1.x. Why: the wallet adapter packages require it as a peer.
- The `browser-buffer` plugin in `vite.config.ts` resolves `buffer` to the npm package for the client build; keep it and the `buffer` dependency. Why: the Solana libraries need `Buffer`, and the browser build otherwise stubs it and the page crashes (dev does not show this — check with a production build).
- Browser storage goes through `src/lib/storage.ts` and IDs through `src/lib/id.ts`; never call `localStorage` or `crypto.randomUUID` directly. Why: phones with blocked storage or older browsers throw, which crashed the whole page.
- `<WalletConnect />` always renders inside `<WalletBoundary>`. Why: a wallet failure must only disable the wallet button.
