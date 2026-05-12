import { NextRequest } from "next/server";
import { runAgent } from "@/lib/agent";
import type { AgentEvent, Chain } from "@/lib/types";
import { CHAIN_IDS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAddress(s: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(s);
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
    });
  }

  const address: string = (body.address || "").trim();
  const chain: Chain = body.chain;

  if (!isAddress(address)) {
    return new Response(
      JSON.stringify({ error: "Invalid contract address format" }),
      { status: 400 }
    );
  }
  if (!chain || !(chain in CHAIN_IDS)) {
    return new Response(JSON.stringify({ error: "Invalid chain" }), {
      status: 400,
    });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: AgentEvent) => {
        const payload = `data: ${JSON.stringify(e)}\n\n`;
        controller.enqueue(encoder.encode(payload));
      };

      try {
        await runAgent(address, chain, send);
      } catch (e: any) {
        send({
          type: "error",
          message: `Fatal: ${e.message || String(e)}`,
        });
        send({ type: "done" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
