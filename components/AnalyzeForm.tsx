"use client";

import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { CHAIN_LABELS, type Chain } from "@/lib/types";

interface Props {
  onAnalyze: (address: string, chain: Chain) => void;
  busy: boolean;
}

const EXAMPLES: { label: string; address: string; chain: Chain }[] = [
  {
    label: "USDC (Ethereum)",
    address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    chain: "ethereum",
  },
  {
    label: "PEPE (Ethereum)",
    address: "0x6982508145454Ce325dDbE47a25d4ec3d2311933",
    chain: "ethereum",
  },
  {
    label: "BRETT (Base)",
    address: "0x532f27101965dd16442E59d40670FaF5eBB142E4",
    chain: "base",
  },
];

export function AnalyzeForm({ onAnalyze, busy }: Props) {
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<Chain>("ethereum");

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    if (!/^0x[a-fA-F0-9]{40}$/.test(address.trim())) return;
    onAnalyze(address.trim(), chain);
  };

  const useExample = (a: string, c: Chain) => {
    setAddress(a);
    setChain(c);
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Paste token contract address (0x...)"
            disabled={busy}
            className="w-full bg-bg-card border border-border rounded-lg pl-10 pr-3 py-3 text-sm font-mono placeholder:text-gray-600 focus:outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/40 disabled:opacity-60"
          />
        </div>
        <select
          value={chain}
          onChange={(e) => setChain(e.target.value as Chain)}
          disabled={busy}
          className="bg-bg-card border border-border rounded-lg px-3 py-3 text-sm focus:outline-none focus:border-accent/60 disabled:opacity-60"
        >
          {Object.entries(CHAIN_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={busy || !address}
          className="bg-accent hover:bg-accent-dim disabled:bg-bg-elev disabled:text-gray-500 disabled:cursor-not-allowed text-bg font-semibold px-6 py-3 rounded-lg text-sm transition flex items-center justify-center gap-2 min-w-[120px]"
        >
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing
            </>
          ) : (
            "Analyze"
          )}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-gray-500">Try:</span>
        {EXAMPLES.map((ex) => (
          <button
            key={ex.address}
            type="button"
            onClick={() => useExample(ex.address, ex.chain)}
            disabled={busy}
            className="px-2.5 py-1 rounded-md bg-bg-card border border-border hover:border-accent/40 hover:text-accent text-gray-400 transition disabled:opacity-50"
          >
            {ex.label}
          </button>
        ))}
      </div>
    </form>
  );
}
