"use client";

import {
  Activity,
  CheckCircle2,
  XCircle,
  Loader2,
  Wrench,
  AlertTriangle,
} from "lucide-react";
import type { AgentEvent } from "@/lib/types";
import { useEffect, useRef } from "react";

interface Props {
  events: AgentEvent[];
  busy: boolean;
}

const TOOL_LABELS: Record<string, string> = {
  get_token_info: "On-chain Contract Info",
  get_market_data: "Market Data (DexScreener)",
  get_security_report: "Security Scan (GoPlus)",
  check_honeypot: "Honeypot Simulation",
  web_search: "Web Search",
  fetch_url: "Read URL",
};

export function ActivityStream({ events, busy }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events.length]);

  const items: AgentEvent[] = [];
  for (const e of events) {
    if (e.type === "final") continue;
    items.push(e);
  }

  if (items.length === 0 && !busy) {
    return (
      <div className="text-center py-12 text-gray-500 text-sm">
        <Activity className="w-8 h-8 mx-auto mb-3 opacity-30" />
        Agent activity will appear here
      </div>
    );
  }

  const resultsById = new Map<string, AgentEvent>();
  for (const e of items) {
    if (e.type === "tool_result") resultsById.set(e.id, e);
  }

  return (
    <div
      ref={scrollRef}
      className="space-y-2 overflow-y-auto pr-2"
      style={{ maxHeight: "calc(100vh - 320px)" }}
    >
      {items.map((e, i) => {
        if (e.type === "status") {
          return (
            <div
              key={i}
              className="flex items-center gap-2 text-xs text-gray-500 px-3 py-1.5"
            >
              <Loader2 className="w-3 h-3 animate-spin" />
              {e.message}
            </div>
          );
        }
        if (e.type === "tool_call") {
          const result = resultsById.get(e.id);
          const pending = !result;
          const ok = result?.type === "tool_result" && result.ok;
          const failed = result?.type === "tool_result" && !result.ok;
          return (
            <div
              key={i}
              className="bg-bg-card border border-border rounded-lg p-3 transition"
            >
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Wrench className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                  <span className="text-sm font-medium text-white truncate">
                    {TOOL_LABELS[e.name] || e.name}
                  </span>
                </div>
                <div className="flex-shrink-0">
                  {pending && (
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  )}
                  {ok && <CheckCircle2 className="w-4 h-4 text-risk-low" />}
                  {failed && <XCircle className="w-4 h-4 text-risk-high" />}
                </div>
              </div>
              <div className="text-xs text-gray-500 font-mono truncate">
                {formatArgs(e.args)}
              </div>
              {result && result.type === "tool_result" && (
                <div className="mt-2 text-xs text-gray-400 bg-bg-elev rounded p-2 font-mono break-words">
                  {result.preview}
                </div>
              )}
            </div>
          );
        }
        if (e.type === "tool_result") {
          return null;
        }
        if (e.type === "error") {
          return (
            <div
              key={i}
              className="flex items-start gap-2 bg-risk-high/10 border border-risk-high/30 rounded-lg p-3 text-xs text-risk-high"
            >
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{e.message}</span>
            </div>
          );
        }
        if (e.type === "done") {
          return (
            <div
              key={i}
              className="flex items-center gap-2 text-xs text-risk-low px-3 py-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Analysis complete
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

function formatArgs(args: unknown): string {
  try {
    const obj = args as any;
    if (obj?.address) {
      const short = `${obj.address.slice(0, 6)}\u2026${obj.address.slice(-4)}`;
      return obj.chain ? `${short} on ${obj.chain}` : short;
    }
    if (obj?.query) return `"${obj.query}"`;
    if (obj?.url)
      return obj.url.length > 60 ? obj.url.slice(0, 60) + "\u2026" : obj.url;
    return JSON.stringify(obj).slice(0, 100);
  } catch {
    return "";
  }
}
