"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ConsoleHeader from "@/components/ConsoleHeader";
import TokenMarket from "@/components/TokenMarket";
import { useWallet } from "@/lib/useWallet";
import { switchOrAddChain } from "@/lib/wallet";
import { useSettings } from "@/lib/i18n";

export default function TokensConsole() {
  const { t } = useSettings();
  const { account, chainId, connect, disconnect } = useWallet();
  const [focusToken, setFocusToken] = useState<string | null>(null);
  const [initialMode, setInitialMode] = useState<"buy" | "sell">("buy");

  /* eslint-disable react-hooks/set-state-in-effect -- deep-link params are read once on mount */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (token) setFocusToken(token);
    const mode = params.get("mode");
    if (mode === "buy" || mode === "sell") setInitialMode(mode);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const wrongChain = chainId !== null && chainId !== 91342;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-canvas text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,rgba(52,211,153,0.12),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(34,211,238,0.08),transparent_42%)]" />
        <div className="grid-bg absolute inset-0 opacity-40" />
      </div>

      <ConsoleHeader account={account} onConnect={connect} onDisconnect={disconnect} />

      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/launchpad"
              className="inline-flex items-center gap-2 text-xs font-bold text-foreground-muted transition hover:text-accent-foreground"
            >
              ← {t("console.create.title")}
            </Link>
          </div>
          <Link
            href="/launchpad/onchain"
            className="inline-flex items-center gap-2 rounded-full border border-accent/40 px-4 py-2 text-xs font-bold text-accent-foreground transition hover:bg-accent/10"
          >
            {t("tokens.viewAllOnchain")}
          </Link>
        </div>

        {wrongChain ? (
          <div role="alert" className="rounded-2xl border border-warning/30 bg-warning/10 p-6 text-sm text-warning">
            <p>{t("console.wrongChain.body")}</p>
            <button
              type="button"
              onClick={() => void switchOrAddChain()}
              className="mt-4 rounded-full border border-warning/40 px-5 py-2.5 font-bold text-foreground transition hover:bg-warning/10"
            >
              {t("network.switch")}
            </button>
          </div>
        ) : (
          <TokenMarket
            key={account ?? "anonymous"}
            pageSize={6}
            focusToken={focusToken}
            initialMode={initialMode}
          />
        )}
      </div>
    </main>
  );
}