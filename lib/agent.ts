import type OpenAI from "openai";
import { getLLM, KIMI_MODEL } from "./llm";
import { TOOL_SCHEMAS, executeTool } from "./tools";
import { CHAIN_LABELS, type AgentEvent, type Chain } from "./types";

const SYSTEM_PROMPT = `You are an elite crypto due-diligence analyst. Your job is to investigate a single token and produce a rigorous, no-bullshit risk report.

You have access to these tools:
- get_token_info        – on-chain contract metadata (Etherscan V2)
- get_market_data       – live DEX market data (DexScreener)
- get_security_report   – security flags + top holders + LP locks (GoPlus)
- check_honeypot        – buy/sell simulation (Honeypot.is, ETH/BSC/Base only)
- web_search            – DuckDuckGo web search for off-chain info
- fetch_url             – read a specific webpage

METHODOLOGY (follow this order):
1. Call get_security_report and get_market_data first - they give you the most signal.
2. Call get_token_info to confirm verification status and inspect proxy/source.
3. Call check_honeypot when supported (ETH/BSC/Base) to corroborate GoPlus tax findings.
4. Use web_search for off-chain context (audit reports, team, scam mentions, recent news). Do at least 1-2 targeted searches.
5. Call fetch_url to read the most relevant 1-2 pages from search results (e.g. official audit, project site).
6. Stop calling tools and write the final report.

RULES:
- Be efficient: 5-10 tool calls total is normal. Don't fetch redundant data.
- Always cross-check: GoPlus says one thing, Honeypot.is should agree. If they disagree, flag it.
- If a tool returns an error, note it and move on. Don't retry the same call.
- Never invent data. If something is unknown, say "unknown" or "not found".

FINAL REPORT FORMAT (use this exact Markdown structure):

## TL;DR
One sentence verdict + risk tier.

## Risk Score: <0-100>/100  —  <LOW | MEDIUM | HIGH | CRITICAL>

## Token Overview
- **Name / Symbol:** ...
- **Chain:** ...
- **Address:** \`0x...\`
- **Contract verified:** Yes/No
- **Age:** ... days
- **Holders:** ...

## Market Snapshot
- **Price:** $...
- **Market Cap / FDV:** $... / $...
- **Liquidity (total):** $...
- **24h Volume:** $...
- **Buy/Sell tax:** ...% / ...%

## Security Findings
A bullet list of every notable security flag. Use OK/CAUTION/DANGER prefixes.

## Holder Concentration
Comment on top holder %, LP lock status, owner balance.

## Off-chain Signals
What you found from web search (audits, team, news). Be specific with sources.

## Red Flags
Numbered list of anything concerning. If none, say "No major red flags identified."

## Green Flags
Numbered list of positive signals.

## Verdict
2-3 sentence honest recommendation. Don't shill, don't FUD. State what a reasonable degen would do.

---
**Disclaimer:** This is automated research, not financial advice. Always DYOR.

Begin.`;

const MAX_ITERATIONS = 12;

export async function runAgent(
  address: string,
  chain: Chain,
  emit: (e: AgentEvent) => void
) {
  const client = getLLM();

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Perform a full due-diligence on this token:\n\nAddress: ${address}\nChain: ${CHAIN_LABELS[chain]} (${chain})\n\nUse the tools to gather data, then produce the final report.`,
    },
  ];

  emit({ type: "status", message: "Agent started" });

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    emit({ type: "status", message: `Reasoning step ${iter + 1}\u2026` });

    let response: OpenAI.Chat.Completions.ChatCompletion;
    try {
      response = await client.chat.completions.create({
        model: KIMI_MODEL,
        messages,
        tools: TOOL_SCHEMAS,
        tool_choice: "auto",
        temperature: 0.3,
      });
    } catch (e: any) {
      emit({
        type: "error",
        message: `LLM call failed: ${e.message || String(e)}`,
      });
      return;
    }

    const choice = response.choices[0];
    const msg = choice.message;

    messages.push(msg as any);

    const toolCalls = msg.tool_calls || [];

    if (toolCalls.length === 0) {
      emit({ type: "final", content: msg.content || "(empty response)" });
      emit({ type: "done" });
      return;
    }

    for (const tc of toolCalls) {
      const fnName = tc.function.name;
      let args: any = {};
      try {
        args = JSON.parse(tc.function.arguments || "{}");
      } catch {
        args = {};
      }
      emit({ type: "tool_call", id: tc.id, name: fnName, args });

      const result = await executeTool(fnName, args);
      emit({
        type: "tool_result",
        id: tc.id,
        ok: result.ok,
        preview: result.preview,
      });

      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(result.data),
      });
    }
  }

  emit({
    type: "error",
    message: `Hit max iterations (${MAX_ITERATIONS}). Stopping.`,
  });
  emit({ type: "done" });
}
