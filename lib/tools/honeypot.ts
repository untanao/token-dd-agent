import { CHAIN_IDS, type Chain } from "../types";

const SUPPORTED: Chain[] = ["ethereum", "bsc", "base"];

export async function checkHoneypot(address: string, chain: Chain) {
  if (!SUPPORTED.includes(chain)) {
    return {
      address,
      chain,
      supported: false,
      message: `Honeypot.is only supports: ${SUPPORTED.join(", ")}`,
    };
  }
  try {
    const chainId = CHAIN_IDS[chain];
    const url = `https://api.honeypot.is/v2/IsHoneypot?address=${address}&chainID=${chainId}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      return { error: `Honeypot.is HTTP ${res.status}` };
    }
    const data = await res.json();

    return {
      address,
      chain,
      supported: true,
      is_honeypot: data?.honeypotResult?.isHoneypot ?? null,
      honeypot_reason: data?.honeypotResult?.honeypotReason ?? null,
      simulation_success: data?.simulationSuccess ?? null,
      simulation_error: data?.simulationError ?? null,
      buy_tax: data?.simulationResult?.buyTax ?? null,
      sell_tax: data?.simulationResult?.sellTax ?? null,
      transfer_tax: data?.simulationResult?.transferTax ?? null,
      buy_gas: data?.simulationResult?.buyGas ?? null,
      sell_gas: data?.simulationResult?.sellGas ?? null,
      flags: data?.flags ?? [],
      contract_open_source: data?.contractCode?.openSource ?? null,
      pair_liquidity_usd: data?.pair?.liquidity ?? null,
    };
  } catch (e: any) {
    return { error: `Honeypot.is fetch failed: ${e.message || String(e)}` };
  }
}
