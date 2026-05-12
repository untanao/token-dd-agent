"use client";

import { useState, useCallback } from "react";
import { Header } from "@/components/Header";
import { AnalyzeForm } from "@/components/AnalyzeForm";
import { ActivityStream } from "@/components/ActivityStream";
import { ReportView } from "@/components/ReportView";
import type { AgentEvent, Chain } from "@/lib/types";

export default function Home() {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [report, setReport] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyze = useCallback(async (address: string, chain: Chain) => {
    setEvents([]);
    setReport(null);
    setError(null);
    setBusy(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, chain }),
      });
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        setError(`Request failed (${res.status}): ${text || "no body"}`);
        setBusy(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;
          const json = line.slice(5).trim();
          if (!json) continue;
          try {
            const evt: AgentEvent = JSON.parse(json);
            setEvents((prev) => [...prev, evt]);
            if (evt.type === "final") setReport(evt.content);
            if (evt.type === "error") setError(evt.message);
          } catch {
            // ignore malformed event
          }
        }
      }
    } catch (e: any) {
      setError(`Network error: ${e.message || String(e)}`);
    } finally {
      setBusy(false);
    }
  }, []);

  return (
    <main className="min-h-screen">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
            Run a full DD on any token, in seconds.
          </h2>
          <p className="text-gray-400 text-sm mb-6 max-w-2xl">
            An autonomous agent gathers on-chain data, security flags,
            liquidity health, holder concentration, and off-chain signals — then
            writes a structured risk report.
          </p>
          <AnalyzeForm onAnalyze={analyze} busy={busy} />
          {error && (
            <div className="mt-3 text-sm text-risk-high bg-risk-high/10 border border-risk-high/30 rounded-lg px-4 py-2">
              {error}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
          <aside className="bg-bg-card border border-border rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">
                Agent Activity
              </h3>
              <span className="text-xs text-gray-500">
                {events.filter((e) => e.type === "tool_call").length} tool calls
              </span>
            </div>
            <ActivityStream events={events} busy={busy} />
          </aside>

          <section>
            <ReportView content={report} busy={busy} />
          </section>
        </div>

        <footer className="mt-12 pt-6 border-t border-border text-xs text-gray-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            Data sources: Etherscan V2 · DexScreener · GoPlus · Honeypot.is ·
            DuckDuckGo
          </span>
          <span>Not financial advice. Always DYOR.</span>
        </footer>
      </div>
    </main>
  );
}
