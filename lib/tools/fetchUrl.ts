export async function fetchUrl(url: string, maxChars = 4000) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      return { error: `HTTP ${res.status}`, url };
    }
    const ctype = res.headers.get("content-type") || "";
    const raw = await res.text();

    let text: string;
    if (ctype.includes("application/json")) {
      text = raw;
    } else {
      text = htmlToText(raw);
    }

    const truncated = text.length > maxChars;
    return {
      url,
      content_type: ctype,
      text: text.slice(0, maxChars),
      truncated,
      total_length: text.length,
    };
  } catch (e: any) {
    return { error: `Fetch failed: ${e.message || String(e)}`, url };
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
