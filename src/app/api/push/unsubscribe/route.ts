import { NextRequest, NextResponse } from "next/server";
import { str } from "@/lib/office-guard";
import { mutateDB } from "@/lib/store";

// Removes a subscription by endpoint. Accepts {endpoint} or
// {subscription:{endpoint}} (the browser PushSubscription.toJSON() shape).
export async function POST(req: NextRequest) {
  let body: { endpoint?: unknown; subscription?: { endpoint?: unknown } };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const endpoint = str(body.endpoint, 2000) || str(body.subscription?.endpoint, 2000);
  if (!endpoint) return NextResponse.json({ error: "endpoint is required" }, { status: 400 });

  const removed = mutateDB((db) => {
    const before = db.pushSubscriptions.length;
    db.pushSubscriptions = db.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
    return before - db.pushSubscriptions.length;
  });

  return NextResponse.json({ ok: true, removed });
}
