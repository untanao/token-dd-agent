import type { Chain } from "../types";

const DEXSCREENER_CHAIN: Record<Chain, string> = {
  ethereum: "ethereum",
  bsc: "bsc",
  base: "base",
  polygon: "polygon",
  arbitrum: "arbitrum",
  optimism: "optimism",
  avalanche: "avalanche",
};

export async function getMarketData(address: string, chain: Chain) {
  try {
    const url = `https://api.dexscreener.com/latest/dex/tokens/${address}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      return { error: `DexScreener HTTP ${res.status}` };
    }
    const data = await res.json();
    const allPairs: any[] = data?.pairs || [];

    const pairs = allPairs.filter(
      (p) => p.chainId === DEXSCREENER_CHAIN[chain]
    );

    if (pairs.length === 0) {
      return {
        address,
        chain,
        found: false,
        message: "No DEX pairs found for this token on the specified chain",
      };
    }

    pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
    const primary = pairs[0];

    const totalLiquidityUsd = pairs.reduce(
      (sum, p) => sum + (p.liquidity?.usd || 0),
      0
    );
    const totalVolume24h = pairs.reduce(
      (sum, p) => sum + (p.volume?.h24 || 0),
      0
    );

    const ageDays = primary.pairCreatedAt
      ? Math.floor((Date.now() - primary.pairCreatedAt) / 86_400_000)
      : null;

    return {
      address,
      chain,
      found: true,
      symbol: primary.baseToken?.symbol,
      name: primary.baseToken?.name,
      price_usd: primary.priceUsd ? Number(primary.priceUsd) : null,
      market_cap_usd: primary.marketCap || null,
      fdv_usd: primary.fdv || null,
      total_liquidity_usd: Math.round(totalLiquidityUsd),
      volume_24h_usd: Math.round(totalVolume24h),
      pair_count: pairs.length,
      primary_pair: {
        dex: primary.dexId,
        pair_address: primary.pairAddress,
        url: primary.url,
        quote_token: primary.quoteToken?.symbol,
        liquidity_usd: primary.liquidity?.usd || 0,
      },
      price_changes: {
        m5: primary.priceChange?.m5 ?? null,
        h1: primary.priceChange?.h1 ?? null,
        h6: primary.priceChange?.h6 ?? null,
        h24: primary.priceChange?.h24 ?? null,
      },
      txns_24h: {
        buys: primary.txns?.h24?.buys ?? null,
        sells: primary.txns?.h24?.sells ?? null,
      },
      pair_age_days: ageDays,
    };
  } catch (e: any) {
    return { error: `DexScreener fetch failed: ${e.message || String(e)}` };
  }
}
