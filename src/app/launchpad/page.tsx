import type { Metadata } from "next";
import LaunchpadConsole from "@/components/LaunchpadConsole";

export const metadata: Metadata = {
  title: "Launchpad Console | Berkah Launchpad",
  description:
    "Create a token and buy the first token on GIWA Sepolia (Chain ID 91342) with the atomic Ammora flow.",
};

export default function LaunchpadPage() {
  return <LaunchpadConsole />;
}