// DuckDuckGo HTML search - no API key required
export async function webSearch(query: string, maxResults = 6) {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
    });
    if (!res.ok) {
      return { error: `DuckDuckGo HTTP ${res.status}` };
    }
    const html = await res.text();

    const results: Array<{ title: string; url: string; snippet: string }> = [];
    const itemRegex =
      /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(html)) !== null) {
      let rawUrl = match[1];
      const uddgMatch = rawUrl.match(/uddg=([^&]+)/);
      const finalUrl = uddgMatch ? decodeURIComponent(uddgMatch[1]) : rawUrl;
      const title = stripTags(match[2]).trim();
      const snippet = stripTags(match[3]).trim();
      if (title && finalUrl) {
        results.push({ title, url: finalUrl, snippet });
      }
      if (results.length >= maxResults) break;
    }

    return { query, results };
  } catch (e: any) {
    return { error: `Web search failed: ${e.message || String(e)}` };
  }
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
