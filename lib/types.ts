export type Chain =
  | "ethereum"
  | "bsc"
  | "base"
  | "polygon"
  | "arbitrum"
  | "optimism"
  | "avalanche";

export const CHAIN_IDS: Record<Chain, number> = {
  ethereum: 1,
  bsc: 56,
  base: 8453,
  polygon: 137,
  arbitrum: 42161,
  optimism: 10,
  avalanche: 43114,
};

export const CHAIN_LABELS: Record<Chain, string> = {
  ethereum: "Ethereum",
  bsc: "BNB Chain",
  base: "Base",
  polygon: "Polygon",
  arbitrum: "Arbitrum",
  optimism: "Optimism",
  avalanche: "Avalanche",
};

export type AgentEvent =
  | { type: "status"; message: string }
  | { type: "thinking"; delta: string }
  | { type: "tool_call"; id: string; name: string; args: unknown }
  | { type: "tool_result"; id: string; ok: boolean; preview: string }
  | { type: "final"; content: string }
  | { type: "error"; message: string }
  | { type: "done" };
