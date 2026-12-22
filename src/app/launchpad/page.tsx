import type { Metadata } from "next";
import LaunchpadConsole from "@/components/LaunchpadConsole";

export const metadata: Metadata = {
  title: "Launchpad Console | Berkah Launchpad",
  description:
    "Buat token dan beli token pertama di GIWA Sepolia (Chain ID 91342) dengan alur atomic Ammora.",
};

export default function LaunchpadPage() {
  return <LaunchpadConsole />;
}