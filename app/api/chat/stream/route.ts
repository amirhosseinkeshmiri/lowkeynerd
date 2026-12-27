import type { NextRequest } from "next/server";
import { chatBus, type ChatEvent } from "@/lib/chat/bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const encoder = new TextEncoder();
  let cleanup = () => undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send = (value: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(value));
        } catch {
          cleanup();
        }
      };
      const onChat = (event: ChatEvent) => send(`event: chat\ndata: ${JSON.stringify(event)}\n\n`);
      const onShutdown = () => cleanup();
      const heartbeat = setInterval(() => send(`: heartbeat ${Date.now()}\n\n`), 15_000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        chatBus.off("chat", onChat);
        chatBus.off("shutdown", onShutdown);
        try { controller.close(); } catch { /* stream already closed */ }
      };

      chatBus.on("chat", onChat);
      chatBus.on("shutdown", onShutdown);
      request.signal.addEventListener("abort", cleanup, { once: true });
      send(`retry: 3000\nevent: ready\ndata: {"connected":true}\n\n`);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
