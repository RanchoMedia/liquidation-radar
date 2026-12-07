// Browser-only: load this module with React.lazy behind <ClientOnly> and <WalletBoundary>.
import "@/lib/buffer-polyfill";

import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { Check, Copy, LogOut, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const SUPPORTED = ["Phantom", "Solflare"];

const shorten = (address: string) => `${address.slice(0, 4)}…${address.slice(-4)}`;

function WalletButton({ error, clearError }: { error: string | null; clearError: () => void }) {
  const { wallets, wallet, publicKey, connected, connecting, select, connect, disconnect } =
    useWallet();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const options = SUPPORTED.flatMap((name) => {
    const match = wallets.find((w) => w.adapter.name === name);
    return match ? [match] : [];
  });

  useEffect(() => {
    if (connected) setOpen(false);
  }, [connected]);

  const choose = (name: WalletName, readyState: WalletReadyState, url: string) => {
    clearError();
    if (readyState !== WalletReadyState.Installed && readyState !== WalletReadyState.Loadable) {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    // Selecting a new wallet connects it (autoConnect); re-selecting the same one needs a nudge.
    if (wallet?.adapter.name === name) void connect().catch(() => undefined);
    else select(name);
  };

  if (connected && publicKey) {
    const address = publicKey.toBase58();
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="glass rounded-full bg-card hover:bg-accent">
            <span className="size-2 rounded-full bg-primary" aria-hidden />
            <span className="tabular-nums">{shorten(address)}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              // The clipboard is missing or refused in some mobile browsers; never let that throw.
              try {
                void navigator.clipboard
                  .writeText(address)
                  .then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  })
                  .catch(() => undefined);
              } catch {
                // nothing to copy to
              }
            }}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy address"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void disconnect().catch(() => undefined)}>
            <LogOut />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <>
      <Button
        variant="outline"
        className="glass rounded-full bg-card hover:bg-accent"
        onClick={() => {
          clearError();
          setOpen(true);
        }}
      >
        <Wallet />
        Connect wallet
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Connect a wallet</DialogTitle>
            <DialogDescription>
              Used to identify you only. Liquidation Radar never asks you to sign a transaction.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {options.map(({ adapter, readyState }) => {
              const ready =
                readyState === WalletReadyState.Installed ||
                readyState === WalletReadyState.Loadable;
              return (
                <button
                  key={adapter.name}
                  type="button"
                  disabled={connecting}
                  onClick={() => choose(adapter.name, readyState, adapter.url)}
                  className="flex items-center gap-3 rounded-xl border border-border bg-secondary px-4 py-3 text-left transition-colors hover:bg-accent disabled:opacity-60"
                >
                  <img src={adapter.icon} alt="" className="size-8 rounded-lg" />
                  <span className="min-w-0 flex-1 font-medium">{adapter.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {connecting && wallet?.adapter.name === adapter.name
                      ? "Connecting…"
                      : readyState === WalletReadyState.Installed
                        ? "Detected"
                        : ready
                          ? "Open"
                          : "Install"}
                  </span>
                </button>
              );
            })}
          </div>
          {error && (
            <p role="alert" className="text-sm text-violet">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function WalletConnect() {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);
  const [error, setError] = useState<string | null>(null);

  return (
    <WalletProvider
      wallets={wallets}
      autoConnect
      onError={(err) => setError(err.message || "Could not connect to the wallet.")}
    >
      <WalletButton error={error} clearError={() => setError(null)} />
    </WalletProvider>
  );
}
