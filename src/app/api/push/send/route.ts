import { NextRequest, NextResponse } from "next/server";
import { requirePerm, str } from "@/lib/office-guard";
import { sendPushNotifications } from "@/lib/push";

// Admin/pastor-only announcement broadcast. RBAC is enforced server-side via
// the existing office guard (`push` permission: admin + pastor only —
// members/clerk/treasurer/elder get 403, unauthenticated gets 401).
export async function POST(req: NextRequest) {
  const gate = requirePerm(req, "push");
  if (gate instanceof NextResponse) return gate;

  let body: { title?: unknown; body?: unknown; url?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const title = str(body.title, 200);
  const text = str(body.body, 1000);
  if (!title || !text) return NextResponse.json({ error: "title and body are required" }, { status: 400 });

  const rawUrl = str(body.url, 500);
  const url = rawUrl && (rawUrl.startsWith("/") || rawUrl.startsWith("https://")) ? rawUrl : "/";

  const result = await sendPushNotifications({ title, body: text, url, icon: "/icons/icon-192.png" });
  return NextResponse.json({ ok: true, ...result });
}
