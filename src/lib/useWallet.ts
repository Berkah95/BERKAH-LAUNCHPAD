"use client";

import { useCallback, useEffect, useState } from "react";
import { CHAIN_ID } from "@/lib/giwa";
import { connectWallet, switchOrAddChain } from "@/lib/wallet";

/** Single wallet connection source for the console pages (header + data panels). */
export function useWallet() {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;

    let active = true;

    const sync = async () => {
      try {
        const [accounts, rawChain] = await Promise.all([
          eth.request({ method: "eth_accounts" }),
          eth.request({ method: "eth_chainId" }),
        ]);
        if (!active) return;
        setAccount(Array.isArray(accounts) && accounts[0] ? accounts[0] : null);
        setChainId(Number(rawChain));
      } catch {
        if (active) {
          setAccount(null);
          setChainId(null);
        }
      }
    };

    void sync();

    const onAccounts = (value: unknown) => {
      const accounts = value as string[];
      setAccount(Array.isArray(accounts) ? accounts[0] ?? null : null);
    };
    const onChain = (value: unknown) => {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) setChainId(parsed);
    };

    eth.on?.("accountsChanged", onAccounts);
    eth.on?.("chainChanged", onChain);

    return () => {
      active = false;
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  const connect = useCallback(async () => {
    await switchOrAddChain();
    const wallet = await connectWallet();
    setAccount(wallet.account);
    setChainId(CHAIN_ID);
    return wallet.account;
  }, []);

  const disconnect = useCallback(() => {
    setAccount(null);
    setChainId(null);
  }, []);

  return { account, chainId, connect, disconnect };
}