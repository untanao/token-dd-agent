type SearchHit = { title: string; url: string; snippet: string; source: string };

// Try multiple search backends until one returns results.
// Primary: DuckDuckGo HTML (may CAPTCHA).
// Fallback 1: Wikipedia OpenSearch (always reliable, no key, no captcha).
// Fallback 2: DuckDuckGo Instant Answer API (RelatedTopics).
export async function webSearch(query: string, maxResults = 6) {
  const errors: string[] = [];

  // 1. DuckDuckGo HTML scrape
  try {
    const ddg = await ddgScrape(query, maxResults);
    if (ddg.length > 0) {
      return { query, results: ddg, source: "duckduckgo" };
    }
    errors.push("DuckDuckGo: no results (likely CAPTCHA/rate-limit)");
  } catch (e: any) {
    errors.push(`DuckDuckGo: ${e.message || String(e)}`);
  }

  // 2. Wikipedia OpenSearch + page extracts
  try {
    const wiki = await wikipediaSearch(query, maxResults);
    if (wiki.length > 0) {
      return { query, results: wiki, source: "wikipedia" };
    }
    errors.push("Wikipedia: no matching articles");
  } catch (e: any) {
    errors.push(`Wikipedia: ${e.message || String(e)}`);
  }

  // 3. DuckDuckGo Instant Answer API
  try {
    const ia = await ddgInstantAnswer(query, maxResults);
    if (ia.length > 0) {
      return { query, results: ia, source: "duckduckgo_instant" };
    }
    errors.push("DDG IA: no related topics");
  } catch (e: any) {
    errors.push(`DDG IA: ${e.message || String(e)}`);
  }

  return {
    query,
    results: [],
    errors,
    message:
      "All search backends returned no results. The agent should rely on on-chain data and known URL fetches.",
  };
}

async function ddgScrape(query: string, max: number): Promise<SearchHit[]> {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "text/html",
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  if (/anomaly|captcha|bots use DuckDuckGo/i.test(html)) {
    return [];
  }
  const results: SearchHit[] = [];
  const itemRegex =
    /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  let m: RegExpExecArray | null;
  while ((m = itemRegex.exec(html)) !== null) {
    let rawUrl = m[1];
    const uddg = rawUrl.match(/uddg=([^&]+)/);
    const finalUrl = uddg ? decodeURIComponent(uddg[1]) : rawUrl;
    results.push({
      title: stripTags(m[2]).trim(),
      url: finalUrl,
      snippet: stripTags(m[3]).trim(),
      source: "duckduckgo",
    });
    if (results.length >= max) break;
  }
  return results;
}

async function wikipediaSearch(query: string, max: number): Promise<SearchHit[]> {
  // OpenSearch returns [query, titles[], descriptions[], urls[]]
  const url = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
    query
  )}&limit=${max}&namespace=0&format=json&origin=*`;
  const res = await fetch(url, {
    headers: { "User-Agent": "TokenDDAgent/1.0", Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: any = await res.json();
  const titles: string[] = data?.[1] || [];
  const descriptions: string[] = data?.[2] || [];
  const urls: string[] = data?.[3] || [];
  return titles.map((t, i) => ({
    title: t,
    url: urls[i] || "",
    snippet: descriptions[i] || "",
    source: "wikipedia",
  }));
}

async function ddgInstantAnswer(
  query: string,
  max: number
): Promise<SearchHit[]> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(
    query
  )}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "TokenDDAgent/1.0" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: any = await res.json();
  const hits: SearchHit[] = [];
  if (data.AbstractText && data.AbstractURL) {
    hits.push({
      title: data.Heading || query,
      url: data.AbstractURL,
      snippet: data.AbstractText,
      source: "duckduckgo_instant",
    });
  }
  for (const t of data.RelatedTopics || []) {
    if (hits.length >= max) break;
    if (t.FirstURL && t.Text) {
      hits.push({
        title: t.Text.split(" - ")[0] || t.Text,
        url: t.FirstURL,
        snippet: t.Text,
        source: "duckduckgo_instant",
      });
    }
  }
  return hits;
}

function stripTags(s: string): string {
  return s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}
