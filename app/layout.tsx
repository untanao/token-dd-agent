import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Token DD Agent · AI-powered crypto due diligence",
  description:
    "Paste a token contract address and let an AI agent run a full due-diligence: on-chain, market, security, and off-chain signals.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-bg text-gray-200 min-h-screen bg-grid">
        {children}
      </body>
    </html>
  );
}
