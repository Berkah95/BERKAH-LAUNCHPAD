"use client";

import * as React from "react";
import PortfolioConsole from "@/components/PortfolioConsole";
import { useWallet } from "@/lib/useWallet";

export default function PortfolioPageClient() {
  const { account, connect } = useWallet();

  // Auto-connect wallet once on page load if not connected
  React.useEffect(() => {
    if (account) return; // Already connected

    const handleAutoConnect = async () => {
      try {
        await connect();
      } catch {
        // User cancelled or failed - do nothing, manual button will still show
      }
    };

    // Trigger once on mount
    handleAutoConnect();
  }, [account, connect]);

  return <PortfolioConsole />;
}