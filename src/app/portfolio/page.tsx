import type { Metadata } from "next";
import PortfolioPageClient from "./PortfolioPageClient";

export const metadata: Metadata = {
  title: "Portfolio | Berkah Launchpad",
  description:
    "Token yang dibuat dan token yang dimiliki dompet Anda di GIWA Sepolia (Chain ID 91342).",
};

export default function PortfolioPage() {
  return <PortfolioPageClient />;
}