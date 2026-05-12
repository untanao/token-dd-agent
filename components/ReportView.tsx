"use client";

import { useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, FileText, Sparkles, Loader2 } from "lucide-react";

interface Props {
  content: string | null;
  busy: boolean;
}

export function ReportView({ content, busy }: Props) {
  const [copied, setCopied] = useState(false);

  const riskInfo = useMemo(() => {
    if (!content) return null;
    const m = content.match(
      /Risk Score:\s*(\d+)\s*\/\s*100[^\n]*?(LOW|MEDIUM|HIGH|CRITICAL)/i
    );
    if (!m) return null;
    return { score: Number(m[1]), tier: m[2].toUpperCase() };
  }, [content]);

  const tierColor = (tier?: string) => {
    switch (tier) {
      case "LOW":
        return "text-risk-low border-risk-low/40 bg-risk-low/10";
      case "MEDIUM":
        return "text-risk-mid border-risk-mid/40 bg-risk-mid/10";
      case "HIGH":
      case "CRITICAL":
        return "text-risk-high border-risk-high/40 bg-risk-high/10";
      default:
        return "text-gray-400 border-border bg-bg-elev";
    }
  };

  const copy = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!content && !busy) {
    return (
      <div className="bg-bg-card border border-border rounded-xl p-12 text-center">
        <FileText className="w-12 h-12 mx-auto mb-4 text-gray-600 opacity-50" />
        <h3 className="text-lg font-semibold text-gray-300 mb-2">
          Final report will appear here
        </h3>
        <p className="text-sm text-gray-500 max-w-md mx-auto">
          Paste any token contract address above. The agent will gather on-chain
          data, security flags, market metrics, and off-chain signals \u2014 then
          produce a structured DD report.
        </p>
      </div>
    );
  }

  if (!content && busy) {
    return (
      <div className="bg-bg-card border border-border rounded-xl p-12 text-center">
        <div className="inline-flex items-center gap-3 text-accent">
          <Sparkles className="w-5 h-5 animate-pulse" />
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
        <h3 className="text-lg font-semibold text-gray-300 mt-4 mb-2">
          Agent is investigating\u2026
        </h3>
        <p className="text-sm text-gray-500">
          Watch the activity stream on the left to follow each step.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
      {riskInfo && (
        <div className="border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`px-3 py-1.5 rounded-lg border font-bold text-sm ${tierColor(
                riskInfo.tier
              )}`}
            >
              {riskInfo.tier} RISK
            </div>
            <div className="text-2xl font-bold text-white">
              {riskInfo.score}
              <span className="text-sm text-gray-500 font-normal">/100</span>
            </div>
          </div>
          <button
            onClick={copy}
            className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border hover:border-accent/40 hover:text-accent text-gray-400 transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy report
              </>
            )}
          </button>
        </div>
      )}

      <div className="p-6 markdown">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || ""}</ReactMarkdown>
      </div>
    </div>
  );
}
