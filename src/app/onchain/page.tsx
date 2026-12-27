import type { Metadata } from "next";
import OnchainConsole from "@/components/OnchainConsole";

export const metadata: Metadata = {
  title: "Token Onchain | Berkah Launchpad",
  description:
    "Seluruh token on-chain dari factory launch Ammora di GIWA Sepolia (Chain ID 91342), dengan pencarian dan filter fase.",
};

export default function OnchainPage() {
  return <OnchainConsole />;
}