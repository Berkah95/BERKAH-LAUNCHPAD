import { createPublicClient, http, defineChain } from "viem";
import {
  giwaSepoliaAtomicLaunchDeployment,
  giwaSepoliaAtomicLaunchTargets,
} from "@ammora-protocol/sdk";

export const giwaSepolia = defineChain({
  id: 91342,
  name: "GIWA Sepolia",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://sepolia-rpc.giwa.io"] },
  },
  blockExplorers: {
    default: { name: "GIWA Sepolia Explorer", url: "https://sepolia-explorer.giwa.io" },
  },
});

/** Reviewed GIWA auto-route V4 deployment pinned by SDK 0.4.3. */
export const AMMORA_DEPLOYMENT = giwaSepoliaAtomicLaunchDeployment;

export const CONFIG_REGISTRY = AMMORA_DEPLOYMENT.contracts.configRegistry;
export const LAUNCH_FACTORY = AMMORA_DEPLOYMENT.contracts.launchFactory;
export const FIRST_BUY_EXECUTOR = giwaSepoliaAtomicLaunchTargets.firstBuyExecutor;
export const WETH = AMMORA_DEPLOYMENT.quoteAsset.token;

/** Reviewed managed template #6 for the GIWA auto-route registry. */
export const TEMPLATE_ID = 6n;
export const TEMPLATE_HASH =
  "0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667" as const;

export const CHAIN_ID = 91342;

export function getPublicClient() {
  return createPublicClient({
    chain: giwaSepolia,
    transport: http(),
  });
}