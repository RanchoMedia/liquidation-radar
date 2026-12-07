import { Wallet } from "lucide-react";
import { Component, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** Keeps any wallet failure (loading or runtime) from taking down the page. */
export class WalletBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error("Wallet unavailable:", error);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Button variant="outline" className="glass rounded-full bg-card" disabled>
        <Wallet />
        Wallet unavailable
      </Button>
    );
  }
}
