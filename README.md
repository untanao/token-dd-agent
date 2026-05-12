# Token DD Agent

> AI-powered crypto due-diligence agent — paste any EVM token address, get a structured risk report in seconds.

Built with **Next.js 14** and a model-agnostic OpenAI-compatible LLM client. Works out of the box with **Kimi K2** (via Moonshot or Fireworks AI), **Xiaomi MiMo**, OpenAI, DeepSeek, or any other tool-calling LLM behind an OpenAI-style endpoint.

## What it does

You paste a contract address (ERC-20 on any supported EVM chain). An autonomous agent then:

1. Pulls on-chain contract metadata from **Etherscan V2** (verification status, proxy info, source excerpt).
2. Pulls live market data from **DexScreener** (price, liquidity, volume, age, tx counts).
3. Runs a full security scan via **GoPlus Security** (mintability, hidden owner, tax, holder concentration, LP locks, honeypot flags, ~20 more fields).
4. Runs a live buy/sell simulation via **Honeypot.is** (ETH / BSC / Base only).
5. Does targeted web searches (DuckDuckGo) for audit reports, team info, scam mentions.
6. Fetches the most relevant pages and reads them.
7. Produces a structured Markdown report with a 0–100 risk score and verdict.

Everything streams live to the UI via **Server-Sent Events**, so you see each tool call as the agent decides to make it.

## Example output (USDC on Ethereum)

```
TL;DR  : USDC is a fully reserved, regulated dollar-backed stablecoin
         issued by Circle; negligible rug-pull or honeypot risk.
Score  : 10/100  LOW
Red flags:
  1. Proxy upgradeability — Circle can change implementation
  2. Blacklist/freeze functionality (standard for regulated stables)
  3. Banking counterparty risk on reserves
  ...
```

## Example output (PEPE on Ethereum)

```
TL;DR  : Verified, renounced memecoin with zero taxes and deep liquidity,
         but contains dormant blacklist/anti-whale code.
Score  : 45/100  MEDIUM
```

## Supported chains

Ethereum · BNB Chain · Base · Polygon · Arbitrum · Optimism · Avalanche

(Honeypot simulation is ETH / BSC / Base only — all other features work on all chains.)

## Stack

- **Next.js 14** App Router + TypeScript
- **Tailwind CSS** for styling
- **OpenAI SDK** pointed at any OpenAI-compatible endpoint
- **Kimi K2** (`accounts/fireworks/models/kimi-k2p6` via Fireworks) as the default reasoning model — easily swappable to Xiaomi MiMo, OpenAI, DeepSeek, etc.
- **lucide-react** for icons, **react-markdown** for report rendering

## Setup

### 1. Clone & install

```bash
git clone https://github.com/untanao/token-dd-agent.git
cd token-dd-agent
npm install
```

### 2. Get API keys (both free)

- **LLM API key** from any provider:
  - Kimi (Moonshot): https://platform.moonshot.ai/console/api-keys
  - Kimi via Fireworks: https://fireworks.ai
  - Xiaomi MiMo: https://platform.xiaomimimo.com
  - OpenAI / DeepSeek / etc.
- **Etherscan V2 API key** (one key works for 50+ EVM chains) → https://etherscan.io/apis

### 3. Configure environment

```bash
cp .env.local.example .env.local
# edit .env.local — set LLM_API_KEY, LLM_BASE_URL, LLM_MODEL, ETHERSCAN_API_KEY
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable            | Required | Example                                          |
| ------------------- | -------- | ------------------------------------------------ |
| `LLM_API_KEY`       | yes      | `sk-...` or `fw_...`                             |
| `LLM_BASE_URL`      | yes      | `https://api.fireworks.ai/inference/v1`          |
| `LLM_MODEL`         | yes      | `accounts/fireworks/models/kimi-k2p6`            |
| `ETHERSCAN_API_KEY` | yes      | Free at etherscan.io/apis — 5 calls/sec, 100k/day |

GoPlus, DexScreener, Honeypot.is and DuckDuckGo all work without a key.

## Project structure

```
app/
  api/analyze/route.ts   # SSE streaming endpoint (agent loop)
  page.tsx               # Main UI
  layout.tsx
  globals.css
components/
  Header.tsx
  AnalyzeForm.tsx        # Address + chain input
  ActivityStream.tsx     # Live tool-call feed (left pane)
  ReportView.tsx         # Final DD report + risk badge
lib/
  llm.ts                 # OpenAI-compatible client
  agent.ts               # Agent loop + system prompt
  types.ts               # Chains + event types
  tools/
    index.ts             # Tool registry + JSON schemas + dispatcher
    tokenInfo.ts         # Etherscan V2
    marketData.ts        # DexScreener
    security.ts          # GoPlus
    honeypot.ts          # Honeypot.is
    webSearch.ts         # DuckDuckGo
    fetchUrl.ts          # Generic URL fetch → plaintext
```

## How the agent works

The agent loop lives in `lib/agent.ts`:

1. Start the conversation with a system prompt that defines methodology + required final report format.
2. Call the LLM chat completion with the 6 tools available and `tool_choice: "auto"`.
3. If the model returns tool calls, execute each tool (in parallel when the model batches them), append the result to the conversation, and loop.
4. If the model returns a plain message (no tool calls), that's the final report — stream it to the client and stop.
5. Hard cap at 12 iterations to prevent runaway loops.

Events streamed to the client (via SSE):
- `status` — progress message
- `tool_call` — tool name + args
- `tool_result` — success flag + short preview
- `final` — full Markdown report
- `error` — something broke
- `done` — stream closed

## Verified end-to-end with

- **USDC** (Ethereum) → 8 tool calls → `10/100 LOW`
- **PEPE** (Ethereum) → 15 tool calls → `45/100 MEDIUM`

## Deploy

### Vercel (recommended)

```bash
vercel --prod
```

Set the environment variables (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `ETHERSCAN_API_KEY`) in the Vercel dashboard.

The `/api/analyze` route is configured with `maxDuration = 300` so longer agent runs won't time out.

### Any Node host

```bash
npm run build
npm start
```

## Ideas for extending

- Multi-chain comparison (run DD on the same token across L2s)
- Persist reports to SQLite/Postgres and add a `/history` page
- Add Solana support (use Helius / Solscan + Solana GoPlus endpoint)
- Add Twitter sentiment via a third-party API
- Stream the final report token-by-token so the report types out live
- Cache tool results by `(tool, args)` hash for 10 minutes to cut API costs

## Disclaimer

This project is for research and educational use only. It is **not** financial advice. LLMs hallucinate, APIs return stale data, and on-chain forensics is hard — always verify before you ape.

## License

MIT
