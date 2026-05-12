import { CHAIN_IDS, type Chain } from "../types";

const ETHERSCAN_V2 = "https://api.etherscan.io/v2/api";

export async function getTokenInfo(address: string, chain: Chain) {
  const apiKey = process.env.ETHERSCAN_API_KEY;
  if (!apiKey) {
    return { error: "ETHERSCAN_API_KEY not configured" };
  }
  const chainid = CHAIN_IDS[chain];

  try {
    const sourceUrl = `${ETHERSCAN_V2}?chainid=${chainid}&module=contract&action=getsourcecode&address=${address}&apikey=${apiKey}`;
    const supplyUrl = `${ETHERSCAN_V2}?chainid=${chainid}&module=stats&action=tokensupply&contractaddress=${address}&apikey=${apiKey}`;

    const [sourceRes, supplyRes] = await Promise.all([
      fetch(sourceUrl).then((r) => r.json()),
      fetch(supplyUrl).then((r) => r.json()),
    ]);

    const src = sourceRes?.result?.[0] || {};
    const sourceCode = src.SourceCode || "";
    const isVerified = !!sourceCode && sourceCode.length > 0;

    return {
      address,
      chain,
      contract_name: src.ContractName || null,
      compiler_version: src.CompilerVersion || null,
      is_verified: isVerified,
      proxy: src.Proxy === "1",
      implementation: src.Implementation || null,
      license: src.LicenseType || null,
      source_code_length: sourceCode.length,
      source_code_excerpt:
        isVerified && typeof sourceCode === "string"
          ? sourceCode.replace(/\s+/g, " ").slice(0, 1500)
          : null,
      total_supply_raw: supplyRes?.result || null,
    };
  } catch (e: any) {
    return { error: `Etherscan fetch failed: ${e.message || String(e)}` };
  }
}
