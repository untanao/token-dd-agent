import type OpenAI from "openai";
import { CHAIN_LABELS, type Chain } from "../types";
import { getTokenInfo } from "./tokenInfo";
import { getMarketData } from "./marketData";
import { getSecurityReport } from "./security";
import { checkHoneypot } from "./honeypot";
import { webSearch } from "./webSearch";
import { fetchUrl } from "./fetchUrl";

const CHAIN_ENUM = Object.keys(CHAIN_LABELS);

export const TOOL_SCHEMAS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_token_info",
      description:
        "Fetch on-chain contract metadata via Etherscan V2: contract verification status, name, compiler, proxy info, total supply, and a source-code excerpt. Use this first to confirm the contract is verified and inspect basic structure.",
      parameters: {
        type: "object",
        properties: {
          address: {
            type: "string",
            description: "The token contract address (0x...).",
          },
          chain: {
            type: "string",
            enum: CHAIN_ENUM,
            description: "The blockchain the token is on.",
          },
        },
        required: ["address", "chain"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_market_data",
      description:
        "Fetch live market data via DexScreener: price, market cap, FDV, liquidity, 24h volume, price changes, transaction counts, and pair age. Crucial for assessing liquidity health and trading activity.",
      parameters: {
        type: "object",
        properties: {
          address: { type: "string", description: "The token contract address." },
          chain: {
            type: "string",
            enum: CHAIN_ENUM,
            description: "The blockchain the token is on.",
          },
        },
        required: ["address", "chain"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_security_report",
      description:
        "Fetch comprehensive security analysis via GoPlus: ownership status, mintability, hidden owner, honeypot flag, transfer pause, blacklist/whitelist, taxes, anti-whale, top 10 token holders, and LP holders with lock status. The primary tool for rug-pull risk assessment.",
      parameters: {
        type: "object",
        properties: {
          address: { type: "string", description: "The token contract address." },
          chain: {
            type: "string",
            enum: CHAIN_ENUM,
            description: "The blockchain the token is on.",
          },
        },
        required: ["address", "chain"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_honeypot",
      description:
        "Run a live buy/sell simulation via Honeypot.is to detect honeypots and confirm actual buy/sell tax. Only supports Ethereum, BSC, and Base. Use this to corroborate GoPlus tax findings with a real swap simulation.",
      parameters: {
        type: "object",
        properties: {
          address: { type: "string", description: "The token contract address." },
          chain: {
            type: "string",
            enum: ["ethereum", "bsc", "base"],
            description: "The chain (only ethereum, bsc, base supported).",
          },
        },
        required: ["address", "chain"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "web_search",
      description:
        "Search the public web (DuckDuckGo) for off-chain information: project announcements, audit reports, team profiles, news, scam reports, social signals. Use targeted queries with the token name + 'audit', 'rug', 'team', 'twitter', etc.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Search query, e.g. 'TokenName audit report' or 'TokenName scam'.",
          },
          max_results: {
            type: "integer",
            description: "Max results (default 6).",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "fetch_url",
      description:
        "Fetch and read the text content of a specific URL (article, audit page, project site, GitHub README). HTML is stripped to plaintext and truncated to ~4000 chars. Use this after web_search to read the most relevant pages.",
      parameters: {
        type: "object",
        properties: {
          url: { type: "string", description: "The full URL to fetch." },
        },
        required: ["url"],
      },
    },
  },
];

export type ToolResult = { ok: boolean; data: unknown; preview: string };

export async function executeTool(
  name: string,
  args: any
): Promise<ToolResult> {
  try {
    let data: any;
    switch (name) {
      case "get_token_info":
        data = await getTokenInfo(args.address, args.chain as Chain);
        break;
      case "get_market_data":
        data = await getMarketData(args.address, args.chain as Chain);
        break;
      case "get_security_report":
        data = await getSecurityReport(args.address, args.chain as Chain);
        break;
      case "check_honeypot":
        data = await checkHoneypot(args.address, args.chain as Chain);
        break;
      case "web_search":
        data = await webSearch(args.query, args.max_results || 6);
        break;
      case "fetch_url":
        data = await fetchUrl(args.url);
        break;
      default:
        return {
          ok: false,
          data: { error: `Unknown tool: ${name}` },
          preview: `Unknown tool: ${name}`,
        };
    }
    const ok = !data?.error;
    return { ok, data, preview: summarize(name, data) };
  } catch (e: any) {
    return {
      ok: false,
      data: { error: e.message || String(e) },
      preview: `Error: ${e.message || String(e)}`,
    };
  }
}

function summarize(name: string, data: any): string {
  if (data?.error) return `Error: ${data.error}`;
  switch (name) {
    case "get_token_info":
      return `${data.contract_name || "(unnamed)"} \u2022 verified=${data.is_verified} \u2022 proxy=${data.proxy}`;
    case "get_market_data":
      if (!data.found) return "No DEX pairs found";
      return `${data.symbol} $${fmtNum(data.price_usd)} \u2022 LP $${fmtNum(data.total_liquidity_usd)} \u2022 Vol24h $${fmtNum(data.volume_24h_usd)} \u2022 ${data.pair_count} pair(s)`;
    case "get_security_report":
      if (!data.found) return "No GoPlus data";
      const flags: string[] = [];
      if (data.is_honeypot) flags.push("HONEYPOT");
      if (data.is_mintable) flags.push("mintable");
      if (data.hidden_owner) flags.push("hidden_owner");
      if (data.transfer_pausable) flags.push("pausable");
      if (data.can_take_back_ownership) flags.push("recoverable_ownership");
      return `holders=${data.holder_count ?? "?"} \u2022 buy_tax=${data.buy_tax_percent ?? "?"}% \u2022 sell_tax=${data.sell_tax_percent ?? "?"}% \u2022 flags=[${flags.join(", ") || "none"}]`;
    case "check_honeypot":
      if (data.supported === false) return data.message;
      return `honeypot=${data.is_honeypot} \u2022 buy_tax=${data.buy_tax ?? "?"} \u2022 sell_tax=${data.sell_tax ?? "?"}`;
    case "web_search":
      return `${(data.results || []).length} results from ${data.source || "none"} for "${data.query}"`;
    case "fetch_url":
      return `Fetched ${data.total_length || 0} chars from ${data.url}`;
    default:
      return JSON.stringify(data).slice(0, 200);
  }
}

function fmtNum(n: number | null | undefined): string {
  if (n === null || n === undefined) return "?";
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(2) + "K";
  if (n < 0.01 && n > 0) return n.toExponential(2);
  return n.toFixed(2);
}
