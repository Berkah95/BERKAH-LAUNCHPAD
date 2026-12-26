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
export const FEE_POLICY = AMMORA_DEPLOYMENT.contracts.feePolicy;
export const GRADUATION_ADAPTER = AMMORA_DEPLOYMENT.contracts.graduationAdapter;
export const FIRST_BUY_EXECUTOR = giwaSepoliaAtomicLaunchTargets.firstBuyExecutor;
export const WETH = AMMORA_DEPLOYMENT.quoteAsset.token;

/**
 * Reviewed template #6 (currently disabled on GIWA Sepolia) used as the policy
 * reference. The console does not hardcode this id as the active template: it
 * scans the launch factory's config registry for an enabled Config with the
 * same policy and uses that id instead.
 */
export const TEMPLATE_ID = 6n;
export const TEMPLATE_HASH =
  "0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667" as const;

export const CHAIN_ID = 91342;

export function getPublicClient() {
  return createPublicClient({
    chain: giwaSepolia,
    // JSON-RPC batching keeps the template scan (one call per Config) fast on
    // the public GIWA RPC, which otherwise rate-limits sequential calls.
    transport: http("https://sepolia-rpc.giwa.io", { batch: true }),
  });
}