import { CHAIN_IDS, type Chain } from "../types";

// GoPlus Security API - free, no key required, rate-limited
// Docs: https://docs.gopluslabs.io/reference/api-overview
export async function getSecurityReport(address: string, chain: Chain) {
  try {
    const chainId = CHAIN_IDS[chain];
    const url = `https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${address.toLowerCase()}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      return { error: `GoPlus HTTP ${res.status}` };
    }
    const data = await res.json();
    const result = data?.result?.[address.toLowerCase()];
    if (!result) {
      return {
        address,
        chain,
        found: false,
        message:
          "GoPlus has no data for this token (might be too new or unsupported chain)",
      };
    }

    const flag = (v: any): boolean | null => {
      if (v === "1") return true;
      if (v === "0") return false;
      return null;
    };

    const taxBuy =
      result.buy_tax !== undefined && result.buy_tax !== ""
        ? Number(result.buy_tax) * 100
        : null;
    const taxSell =
      result.sell_tax !== undefined && result.sell_tax !== ""
        ? Number(result.sell_tax) * 100
        : null;

    const topHolders = (result.holders || []).slice(0, 10).map((h: any) => ({
      address: h.address,
      tag: h.tag || null,
      is_contract: h.is_contract === 1,
      percent: h.percent ? Number(h.percent) * 100 : null,
      is_locked: h.is_locked === 1,
    }));

    const lpHolders = (result.lp_holders || []).slice(0, 10).map((h: any) => ({
      address: h.address,
      tag: h.tag || null,
      is_contract: h.is_contract === 1,
      percent: h.percent ? Number(h.percent) * 100 : null,
      is_locked: h.is_locked === 1,
      locked_detail: h.locked_detail || null,
    }));

    return {
      address,
      chain,
      found: true,
      token_name: result.token_name || null,
      token_symbol: result.token_symbol || null,
      total_supply: result.total_supply || null,
      holder_count: result.holder_count ? Number(result.holder_count) : null,
      lp_holder_count: result.lp_holder_count
        ? Number(result.lp_holder_count)
        : null,
      lp_total_supply: result.lp_total_supply || null,
      is_open_source: flag(result.is_open_source),
      is_proxy: flag(result.is_proxy),
      is_mintable: flag(result.is_mintable),
      can_take_back_ownership: flag(result.can_take_back_ownership),
      owner_change_balance: flag(result.owner_change_balance),
      hidden_owner: flag(result.hidden_owner),
      selfdestruct: flag(result.selfdestruct),
      external_call: flag(result.external_call),
      is_honeypot: flag(result.is_honeypot),
      transfer_pausable: flag(result.transfer_pausable),
      cannot_sell_all: flag(result.cannot_sell_all),
      cannot_buy: flag(result.cannot_buy),
      trading_cooldown: flag(result.trading_cooldown),
      is_blacklisted: flag(result.is_blacklisted),
      is_whitelisted: flag(result.is_whitelisted),
      is_anti_whale: flag(result.is_anti_whale),
      anti_whale_modifiable: flag(result.anti_whale_modifiable),
      slippage_modifiable: flag(result.slippage_modifiable),
      personal_slippage_modifiable: flag(result.personal_slippage_modifiable),
      is_in_dex: flag(result.is_in_dex),
      owner_address: result.owner_address || null,
      owner_balance: result.owner_balance || null,
      owner_percent: result.owner_percent
        ? Number(result.owner_percent) * 100
        : null,
      creator_address: result.creator_address || null,
      creator_balance: result.creator_balance || null,
      creator_percent: result.creator_percent
        ? Number(result.creator_percent) * 100
        : null,
      buy_tax_percent: taxBuy,
      sell_tax_percent: taxSell,
      top_holders: topHolders,
      lp_holders: lpHolders,
      trust_list: result.trust_list || null,
      other_potential_risks: result.other_potential_risks || null,
      note: result.note || null,
    };
  } catch (e: any) {
    return { error: `GoPlus fetch failed: ${e.message || String(e)}` };
  }
}
