import type { Metadata } from "next";
import TokensConsole from "@/components/TokensConsole";

export const metadata: Metadata = {
  title: "Daftar Token | Berkah Launchpad",
  description:
    "Daftar token on-chain GIWA Sepolia (Chain ID 91342) dengan filter New Tokens, Almost Graduated, dan Graduated.",
};

export default function TokensPage() {
  return <TokensConsole />;
}