import { NextRequest } from "next/server";
import { getRoom, subscribe } from "@/lib/presenter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// SSE: sends current room state immediately, then every change, heartbeat 25s.
export async function GET(req: NextRequest) {
  const roomCode = req.nextUrl.searchParams.get("room") || "";
  const room = getRoom(roomCode);
  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch { /* closed */ }
      };
      send(room.state);
      unsubscribe = subscribe(roomCode, (s) => send(s));
      heartbeat = setInterval(() => send({ heartbeat: true, seq: room.state.seq }), 25000);
      req.signal.addEventListener("abort", () => {
        unsubscribe();
        if (heartbeat) clearInterval(heartbeat);
        try { controller.close(); } catch { /* already closed */ }
      });
    },
    cancel() {
      unsubscribe();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
