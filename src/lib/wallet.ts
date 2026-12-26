import { custom, createWalletClient } from "viem";
import type { Address } from "viem";
import { CHAIN_ID, giwaSepolia } from "./giwa";

export const GIWA_CHAIN_ID_HEX = "0x164ce";

export const GIWA_CHAIN_PARAMS = {
  chainId: GIWA_CHAIN_ID_HEX,
  chainName: "GIWA Sepolia",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: ["https://sepolia-rpc.giwa.io"],
  blockExplorerUrls: ["https://sepolia-explorer.giwa.io"],
};

export type EIP1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, callback: (event: unknown) => void) => void;
  removeListener?: (event: string, callback: (event: unknown) => void) => void;
};

export function getProvider(): EIP1193Provider | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { ethereum?: EIP1193Provider }).ethereum ?? null;
}

export function walletMissing(): boolean {
  return getProvider() === null;
}

export async function getCurrentChainId(): Promise<number | null> {
  const provider = getProvider();
  if (!provider) return null;
  const raw = await provider.request({ method: "eth_chainId" });
  const chainId = Number(raw);
  return Number.isFinite(chainId) ? chainId : null;
}

/**
 * Switch to GIWA Sepolia, adding it first when the wallet does not know the
 * chain (EIP-1193 error 4902). Throws a translated-friendly error otherwise.
 */
export async function switchOrAddChain(): Promise<"switched" | "added"> {
  const provider = getProvider();
  if (!provider) throw new Error("walletMissing");

  const current = Number(await provider.request({ method: "eth_chainId" }));
  if (current === CHAIN_ID) return "switched";

  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: GIWA_CHAIN_ID_HEX }],
    });
    return "switched";
  } catch (cause) {
    const code = (cause as { code?: number | string })?.code;
    if (code === 4902 || code === "4902") {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [GIWA_CHAIN_PARAMS],
      });
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: GIWA_CHAIN_ID_HEX }],
      });
      return "added";
    }
    throw cause;
  }
}

export async function connectWallet(): Promise<{ account: string; chainId: number }> {
  const provider = getProvider();
  if (!provider) throw new Error("walletNotFound");
  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  const chainId = Number(await provider.request({ method: "eth_chainId" }));
  return { account: accounts[0] ?? "", chainId };
}

export function makeWalletClient(account: Address, chain = giwaSepolia) {
  const provider = getProvider();
  if (!provider) throw new Error("walletMissing");
  return createWalletClient({
    chain,
    transport: custom(provider),
    account,
  });
}